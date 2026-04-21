import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import pLimit from 'p-limit';
import { TrackDTO } from 'src/common/dto/track.dtos';
import { TRACK_SINK } from 'src/export/track-sink.interface';
import type { TrackSink } from 'src/export/track-sink.interface';
import { ItracksafeService } from './itracksafe.service';

@Injectable()
export class ItracksafeProcessor {
  private readonly logger = new Logger(ItracksafeProcessor.name);
  private readonly BATCH_SIZE = 1000;
  private readonly CONCURRENCY_LIMIT: number;
  private readonly MIN_MOVEMENT_DISTANCE_METERS: number;
  private readonly MOVING_MAX_INTERVAL_MS: number;
  private readonly STATIONARY_MAX_INTERVAL_MS: number;
  private readonly STATIONARY_RADIUS_METERS: number;
  private readonly MOVING_SPEED_THRESHOLD_KMH: number;
  private readonly DIRECTION_CHANGE_THRESHOLD_DEGREES: number;
  private readonly FILTER_RELEVANT_TRACKS: boolean;

  constructor(
    private readonly itracksafeservice: ItracksafeService,
    @Inject(TRACK_SINK) private readonly trackSink: TrackSink,
    private readonly configService: ConfigService,
  ) {
    this.CONCURRENCY_LIMIT = this.getNumberConfig(
      'ITRACKSAFE_CONCURRENCY_LIMIT',
      5,
    );
    this.MIN_MOVEMENT_DISTANCE_METERS = this.getNumberConfig(
      'ITRACKSAFE_MIN_MOVEMENT_DISTANCE_METERS',
      25,
    );
    this.MOVING_MAX_INTERVAL_MS =
      this.getNumberConfig('ITRACKSAFE_MOVING_MAX_INTERVAL_MINUTES', 5) *
      60 *
      1000;
    this.STATIONARY_MAX_INTERVAL_MS =
      this.getNumberConfig('ITRACKSAFE_STATIONARY_MAX_INTERVAL_MINUTES', 10) *
      60 *
      1000;
    this.STATIONARY_RADIUS_METERS = this.getNumberConfig(
      'ITRACKSAFE_STATIONARY_RADIUS_METERS',
      15,
    );
    this.MOVING_SPEED_THRESHOLD_KMH = this.getNumberConfig(
      'ITRACKSAFE_MOVING_SPEED_THRESHOLD_KMH',
      2,
    );
    this.DIRECTION_CHANGE_THRESHOLD_DEGREES = this.getNumberConfig(
      'ITRACKSAFE_DIRECTION_CHANGE_THRESHOLD_DEGREES',
      10,
    );
    this.FILTER_RELEVANT_TRACKS = this.getBooleanConfig(
      'ITRACKSAFE_FILTER_RELEVANT_TRACKS',
      false,
    );
  }

  async processExtrationForDevices(
    deviceIds: string[],
    startDate: Date,
    endDate: Date,
  ): Promise<void> {
    this.logger.log(
      `Iniciando extracao para ${deviceIds.length} dispositivo(s) de ${startDate.toISOString()} ate ${endDate.toISOString()}`,
    );
    this.logger.log(
      `Filtro de relevancia ${
        this.FILTER_RELEVANT_TRACKS ? 'ativado' : 'desativado'
      } | distanciaMin=${this.MIN_MOVEMENT_DISTANCE_METERS}m | intervaloMovel=${this.MOVING_MAX_INTERVAL_MS / 60000}min | intervaloParado=${this.STATIONARY_MAX_INTERVAL_MS / 60000}min`,
    );

    const limit = pLimit(this.CONCURRENCY_LIMIT);
    const tasks = deviceIds.map((deviceId) =>
      limit(() => this.processDeviceEXtraction(deviceId, startDate, endDate)),
    );

    const results = await Promise.allSettled(tasks);

    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        this.logger.error(`Falha no dispositivo ${deviceIds[index]}: ${result.reason}`);
      }
    });

    this.logger.log('Extracao concluida para todos os dispositivos');
  }

  async processDeviceEXtraction(
    deviceId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<void> {
    this.logger.log(
      `Iniciando processamento do dispositivo ${deviceId} no intervalo ${startDate.toISOString()} -> ${endDate.toISOString()}`,
    );

    const currentDate = new Date(startDate);
    while (currentDate <= endDate) {
      const dayStart = new Date(currentDate);
      dayStart.setHours(0, 0, 0, 0);

      const dayEnd = new Date(currentDate);
      dayEnd.setHours(23, 59, 59, 999);

      try {
        await this.processDeviceDayExtraction(deviceId, dayStart, dayEnd);
      } catch (error) {
        this.logger.error(
          `Erro no dia ${dayStart.toISOString().split('T')[0]} para o dispositivo ${deviceId}: ${error}`,
        );
      }

      currentDate.setDate(currentDate.getDate() + 1);
    }

    this.logger.log(`Processamento concluido para o dispositivo ${deviceId}`);
  }

  private async processDeviceDayExtraction(
    deviceId: string,
    dayStart: Date,
    dayEnd: Date,
  ): Promise<void> {
    const dateStr = dayStart.toISOString().split('T')[0];
    const startStr = `${dateStr} 00:00:00`;
    const endStr = `${dateStr} 23:59:59`;

    try {
      const tracks = await this.itracksafeservice.getTrackHistory(
        deviceId,
        startStr,
        endStr,
      );

      if (tracks.length === 0) {
        this.logger.log(`Nenhum dado encontrado para ${deviceId} em ${dateStr}`);
        return;
      }

      this.logger.log(
        `Processando ${tracks.length} registro(s) bruto(s) para ${deviceId} em ${dateStr}`,
      );

      const seen = new Set<string>();
      const recordsToPersist: TrackDTO[] = [];
      let lastSavedTrack: TrackDTO | null = null;
      let persistedCount = 0;
      let duplicateCount = 0;
      let filteredCount = 0;

      for (const track of tracks) {
        try {
          const key = `${track.latitude}_${track.longitude}_${track.updateTime}`;

          if (seen.has(key)) {
            duplicateCount += 1;
            continue;
          }

          seen.add(key);

          const enrichedTrack = {
            ...track,
            accStatus: this.normalizeAccStatus(track.accStatus),
            locType: track.locType || 'unknown',
            travelTime: track.travelTime || '',
          } as TrackDTO;

          if (
            this.FILTER_RELEVANT_TRACKS &&
            !this.shouldSaveTrack(enrichedTrack, lastSavedTrack)
          ) {
            filteredCount += 1;
            continue;
          }

          recordsToPersist.push(enrichedTrack);
          lastSavedTrack = enrichedTrack;

          if (recordsToPersist.length >= this.BATCH_SIZE) {
            await this.trackSink.writeBatch(
              { deviceId, dayStart, dayEnd },
              recordsToPersist,
            );
            persistedCount += recordsToPersist.length;
            recordsToPersist.length = 0;
          }
        } catch (error) {
          this.logger.error(`Erro ao processar registro do device ${deviceId}: ${error}`);
        }
      }

      if (recordsToPersist.length > 0) {
        await this.trackSink.writeBatch({ deviceId, dayStart, dayEnd }, recordsToPersist);
        persistedCount += recordsToPersist.length;
      }

      const reductionRate = (((tracks.length - persistedCount) / tracks.length) * 100).toFixed(
        2,
      );

      this.logger.log(
        `Resumo ${deviceId} ${dateStr}: bruto=${tracks.length}, salvos=${persistedCount}, duplicados=${duplicateCount}, filtrados=${filteredCount}, reducao=${reductionRate}%`,
      );
      this.logger.log(`Sink atualizado para ${deviceId} em ${dateStr}`);
    } catch (error) {
      this.logger.error(`Erro ao processar dia ${dateStr} para device ${deviceId}: ${error}`);
      throw error;
    }
  }

  private normalizeAccStatus(accStatus: string | undefined | null): string {
    if (!accStatus) return 'OFF';
    const normalized = accStatus.toUpperCase();
    if (normalized.includes('ON')) return 'ON';
    if (normalized.includes('OFF')) return 'OFF';
    return 'OFF';
  }

  private getNumberConfig(key: string, fallback: number): number {
    const rawValue = this.configService.get<string>(key);
    if (rawValue === undefined || rawValue === null || rawValue === '') {
      return fallback;
    }

    const parsed = Number(rawValue);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  private getBooleanConfig(key: string, fallback: boolean): boolean {
    const rawValue = this.configService.get<string>(key);
    if (rawValue === undefined || rawValue === null || rawValue === '') {
      return fallback;
    }

    const normalized = rawValue.trim().toLowerCase();
    if (['true', '1', 'yes', 'y', 'on'].includes(normalized)) {
      return true;
    }

    if (['false', '0', 'no', 'n', 'off'].includes(normalized)) {
      return false;
    }

    return fallback;
  }

  private shouldSaveTrack(
    currentTrack: TrackDTO,
    lastSavedTrack: TrackDTO | null,
  ): boolean {
    if (!lastSavedTrack) {
      return true;
    }

    const accChanged =
      this.normalizeAccStatus(currentTrack.accStatus) !==
      this.normalizeAccStatus(lastSavedTrack.accStatus);
    const currentTimestamp = this.getTimestamp(currentTrack.updateTime);
    const lastTimestamp = this.getTimestamp(lastSavedTrack.updateTime);
    const timeGap =
      (Number.isFinite(currentTimestamp) &&
        Number.isFinite(lastTimestamp) &&
        currentTimestamp - lastTimestamp) ||
      Number.NaN;

    if (accChanged) {
      return true;
    }

    const distance = this.distanceMeters(currentTrack, lastSavedTrack);
    const currentMoving = this.isMoving(currentTrack);
    const lastMoving = this.isMoving(lastSavedTrack);

    if (!currentMoving && !lastMoving) {
      return (
        distance > this.STATIONARY_RADIUS_METERS ||
        (Number.isFinite(timeGap) && timeGap >= this.STATIONARY_MAX_INTERVAL_MS)
      );
    }

    const directionChanged = this.hasSignificantDirectionChange(
      currentTrack.direction,
      lastSavedTrack.direction,
    );
    const speedBandChanged =
      this.getSpeedBand(currentTrack.speed) !== this.getSpeedBand(lastSavedTrack.speed);

    return (
      distance >= this.MIN_MOVEMENT_DISTANCE_METERS ||
      directionChanged ||
      speedBandChanged ||
      (Number.isFinite(timeGap) && timeGap >= this.MOVING_MAX_INTERVAL_MS)
    );
  }

  private getTimestamp(updateTime: string | undefined): number {
    if (!updateTime) {
      return Number.NaN;
    }

    return new Date(updateTime).getTime();
  }

  private distanceMeters(a: TrackDTO, b: TrackDTO): number {
    const lat1 = a.latitude;
    const lon1 = a.longitude;
    const lat2 = b.latitude;
    const lon2 = b.longitude;

    if (
      lat1 === undefined ||
      lon1 === undefined ||
      lat2 === undefined ||
      lon2 === undefined
    ) {
      return Number.POSITIVE_INFINITY;
    }

    const toRadians = (value: number) => (value * Math.PI) / 180;
    const earthRadius = 6371000;
    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);
    const originLat = toRadians(lat1);
    const destinationLat = toRadians(lat2);

    const haversine =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(originLat) *
        Math.cos(destinationLat) *
        Math.sin(dLon / 2) ** 2;

    return (
      2 *
      earthRadius *
      Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
    );
  }

  private isMoving(track: TrackDTO): boolean {
    return (track.speed ?? 0) >= this.MOVING_SPEED_THRESHOLD_KMH;
  }

  private getSpeedBand(speed: number | undefined): string {
    const safeSpeed = speed ?? 0;

    if (safeSpeed <= 0) return 'stopped';
    if (safeSpeed <= 10) return 'slow';
    if (safeSpeed <= 30) return 'urban';
    if (safeSpeed <= 60) return 'road';
    return 'highway';
  }

  private hasSignificantDirectionChange(
    currentDirection: string | undefined,
    previousDirection: string | undefined,
  ): boolean {
    const currentDegrees = this.extractDirectionDegrees(currentDirection);
    const previousDegrees = this.extractDirectionDegrees(previousDirection);

    if (currentDegrees === null || previousDegrees === null) {
      return false;
    }

    const delta = Math.abs(currentDegrees - previousDegrees) % 360;
    const shortestDelta = Math.min(delta, 360 - delta);
    return shortestDelta >= this.DIRECTION_CHANGE_THRESHOLD_DEGREES;
  }

  private extractDirectionDegrees(direction: string | undefined): number | null {
    if (!direction) {
      return null;
    }

    const match = direction.match(/(-?\d+(?:\.\d+)?)/);
    if (!match) {
      return null;
    }

    const value = Number(match[1]);
    return Number.isFinite(value) ? value : null;
  }
}
