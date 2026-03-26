import { Injectable, Logger } from "@nestjs/common";
import { ItracksafeService } from "./itracksafe.service";
import { ExportService } from "src/export/export.service";
import pLimit from 'p-limit';
import { TrackDTO } from "src/common/dto/track.dtos";
import  {plainToInstance} from 'class-transformer'
import {validate } from 'class-validator'

@Injectable()
export class ItracksafeProcessor{
    private readonly logger = new Logger(ItracksafeProcessor.name);
    private readonly BATCH_SIZE = 1000;
    private readonly CONCURRENCY_LIMIT = 5;

constructor(
    private readonly itracksafeservice: ItracksafeService,
     private readonly exportService: ExportService){
}

async processExtrationForDevices(deviceIds: string[], startDate: Date, endDate: Date): Promise<void>{
    this.logger.log(`iniciando a extraçao para ${deviceIds.length} dispositivos`);
    const limit = pLimit(this.CONCURRENCY_LIMIT);
    const tasks = deviceIds.map(
        deviceId => limit(() => this.processDeviceEXtraction(deviceId,startDate,endDate))
    );

    const results = await Promise.allSettled(tasks);

    results.forEach((results, index) => {
        if(results.status === 'rejected'){
            this.logger.error(`Falha no dispositivo ${deviceIds[index]}: ${results.reason}`);
        }
    });

    this.logger.log('Extraçao concluida para todos dispositivos');

}

async processDeviceEXtraction(deviceId: string, startDate: Date, endDate: Date): Promise<void>{
this.logger.log(`Processando Dispositivo ${deviceId}`);

let currentDate = new Date(startDate);
while (currentDate <= endDate) {
    const dayStart = new Date(currentDate);
    dayStart.setHours(0,0,0,0);

    const dayEnd = new Date(currentDate);
    dayEnd.setHours(23,59,59,999);

    try {
        await this.processDeviceDayExtraction(deviceId,dayStart,dayEnd);
    } catch (error) {
        this.logger.error(`\n erro no dia ${dayStart.toISOString().split('T')[0]}
         para o dispositivo ${deviceId} : ${error.message}`);
    }

    currentDate.setDate(currentDate.getDate()+1);
}
    this.logger.log(`\n Processamento concluido para dispositivo ${deviceId} `);
}


async processDeviceDayExtraction_old(deviceId: string, dayStart: Date, dayEnd: Date): Promise<void>{

    const dateStr = dayStart.toISOString().split('T')[0];
    const startStr = `${dateStr} 00:00:00`;
    const endStr = `${dateStr} 23:59:59`;
   
    this.logger.debug(`\n Processar dispositivo ${deviceId} para data ${dateStr}`);

    const filePath = this.exportService.getFilePath(deviceId, dayStart);
    const tracks = await this.itracksafeservice.getTrackHistory(deviceId,startStr,endStr);

    if (tracks.length === 0) {
        this.logger.debug(`\n Nenhum dado para ${deviceId} em ${dateStr}`);
        return ;
    }

    const seen = new Set<string>();
    const validTracks: TrackDTO[] = [];

    for(const track of tracks){
       const dtoInstance = plainToInstance(TrackDTO, track);
       const errors = await validate(dtoInstance);

       if (errors.length > 0) {
            this.logger.warn(`Registro invalido ignorado: ${errors}`);
            continue;
       }

       const key = dtoInstance.getUniqueKey();
       if(seen.has(key)){
          this.logger.debug(`Registro duplicado ignorado: ${key}`);
          continue;
       }

       seen.add(key);
       validTracks.push(dtoInstance);

       if (validTracks.length >= this.BATCH_SIZE ) {
        await this.exportService.writeBatch(filePath,validTracks)
        validTracks.length = 0;
       }

       if(validTracks.length > 0){
        await this.exportService.writeBatch(filePath,validTracks);
       }
    
       this.logger.debug(`\n Processados ${tracks.length} para o ${deviceId} em ${dateStr}`);
    }
}


private async processDeviceDayExtraction(
  deviceId: string,
  dayStart: Date,
  dayEnd: Date,
): Promise<void> {
  const dateStr = dayStart.toISOString().split('T')[0];
  this.logger.debug(`Processando dispositivo ${deviceId} para data ${dateStr}`);

  const startStr = `${dateStr} 00:00:00`;
  const endStr = `${dateStr} 23:59:59`;

  const filePath = this.exportService.getFilePath(deviceId, dayStart);
  
  try {
    const tracks = await this.itracksafeservice.getTrackHistory(deviceId, startStr, endStr);

    if (tracks.length === 0) {
      this.logger.debug(`Nenhum dado para ${deviceId} em ${dateStr}`);
      return;
    }

    this.logger.log(`Processando ${tracks.length} registros para ${deviceId} em ${dateStr}`);

    // Deduplicação baseada em coordenadas + timestamp
    const seen = new Set<string>();
    const validTracks: TrackDTO[] = [];
    let lastSavedTrack: TrackDTO | null = null;

    for (const track of tracks) {
      try {
        // Criar chave única baseada nos dados reais
        const key = `${track.latitude}_${track.longitude}_${track.updateTime}`;
        
        if (seen.has(key)) {
          this.logger.debug(`Registro duplicado ignorado: ${key}`);
          continue;
        }
        
        seen.add(key);
        
        // Garantir valores padrão
        const enrichedTrack = {
          ...track,
          accStatus: this.normalizeAccStatus(track.accStatus),
          locType: track.locType || 'unknown',
          travelTime: track.travelTime || '',
        };

        if (!this.shouldSaveTrack(enrichedTrack as TrackDTO, lastSavedTrack)) {
          continue;
        }

        validTracks.push(enrichedTrack as TrackDTO);
        lastSavedTrack = enrichedTrack as TrackDTO;

        // Escrever em batches
        if (validTracks.length >= this.BATCH_SIZE) {
          await this.exportService.writeBatch(filePath, validTracks);
          validTracks.length = 0;
        }
      } catch (error) {
        this.logger.error(`Erro ao processar registro: ${error.message}`);
      }
    }

    // Escrever registros restantes
    if (validTracks.length > 0) {
      await this.exportService.writeBatch(filePath, validTracks);
    }

    this.logger.log(`✅ Processados ${validTracks.length} registros válidos para ${deviceId} em ${dateStr}`);
  } catch (error) {
    this.logger.error(`Erro ao processar dia ${dateStr} para device ${deviceId}: ${error.message}`);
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

private shouldSaveTrack(currentTrack: TrackDTO, lastSavedTrack: TrackDTO | null): boolean {
  if (!lastSavedTrack) {
    return true;
  }

  const moved = this.distanceMeters(currentTrack, lastSavedTrack) > 30;
  const accChanged =
    this.normalizeAccStatus(currentTrack.accStatus) !==
    this.normalizeAccStatus(lastSavedTrack.accStatus);
  const currentTimestamp = this.getTimestamp(currentTrack.updateTime);
  const lastTimestamp = this.getTimestamp(lastSavedTrack.updateTime);
  const timeGap =
    Number.isFinite(currentTimestamp) &&
    Number.isFinite(lastTimestamp) &&
    currentTimestamp - lastTimestamp > 300000;

  return moved || accChanged || timeGap;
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

}
