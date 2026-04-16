import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { ItracksafeService } from 'src/itracksafe/itracksafe.service';

interface StoredDevicesFile {
  updatedAt: string;
  deviceIds: string[];
}

@Injectable()
export class DevicesService {
  private readonly logger = new Logger(DevicesService.name);
  private readonly devicesDirectory = path.join(process.cwd(), 'src', 'devices');
  private readonly devicesFilePath = path.join(this.devicesDirectory, 'devices.json');

  constructor(private readonly itracksafeService: ItracksafeService) {}

  async getDeviceIds(username: string): Promise<string[]> {
    const staticDeviceIds = this.getConfiguredDeviceIds();
    if (staticDeviceIds.length > 0) {
      this.logger.log(
        `Usando ${staticDeviceIds.length} device(s) definidos em DEVICE_IDS`,
      );
      return staticDeviceIds;
    }

    const cacheEnabled = this.isCacheEnabled();
    if (!cacheEnabled) {
      const latestDeviceIds = await this.fetchDeviceIdsFromApi(username);
      this.logger.log(
        `Cache local desativado. Usando ${latestDeviceIds.length} device(s) diretamente da API`,
      );
      return latestDeviceIds;
    }

    const storedDeviceIds = this.readStoredDeviceIds();
    const latestDeviceIds = await this.fetchDeviceIdsFromApi(username);

    if (!this.areSameDeviceLists(storedDeviceIds, latestDeviceIds)) {
      this.writeDeviceIds(latestDeviceIds);
      this.logger.log(
        `devices.json atualizado com ${latestDeviceIds.length} dispositivos`,
      );
      return latestDeviceIds;
    }

    this.logger.log(
      `Nenhuma alteracao nos dispositivos. Usando devices.json com ${storedDeviceIds.length} dispositivos`,
    );
    return storedDeviceIds;
  }

  private getConfiguredDeviceIds(): string[] {
    const rawDeviceIds = process.env.DEVICE_IDS ?? '';
    return rawDeviceIds
      .split(',')
      .map((deviceId) => deviceId.trim())
      .filter((deviceId) => deviceId.length > 0)
      .sort();
  }

  private isCacheEnabled(): boolean {
    const rawValue = (process.env.DEVICE_CACHE_ENABLED ?? 'true').trim().toLowerCase();
    return !['false', '0', 'no', 'off'].includes(rawValue);
  }

  private async fetchDeviceIdsFromApi(username: string): Promise<string[]> {
    const devices = await this.itracksafeService.getDevices(username);
    return devices
      .map((device) => device.deviceid?.trim())
      .filter((deviceId): deviceId is string => Boolean(deviceId))
      .sort();
  }

  private readStoredDeviceIds(): string[] {
    if (!fs.existsSync(this.devicesFilePath)) {
      return [];
    }

    try {
      const fileContent = fs.readFileSync(this.devicesFilePath, 'utf-8');
      const parsed = JSON.parse(fileContent) as Partial<StoredDevicesFile>;

      if (!Array.isArray(parsed.deviceIds)) {
        this.logger.warn('devices.json invalido. Recriando arquivo a partir da API');
        return [];
      }

      return parsed.deviceIds
        .map((deviceId) => String(deviceId).trim())
        .filter((deviceId) => deviceId.length > 0)
        .sort();
    } catch (error) {
      this.logger.warn(`Falha ao ler devices.json: ${error}`);
      return [];
    }
  }

  private writeDeviceIds(deviceIds: string[]): void {
    if (!fs.existsSync(this.devicesDirectory)) {
      fs.mkdirSync(this.devicesDirectory, { recursive: true });
    }

    const payload: StoredDevicesFile = {
      updatedAt: new Date().toISOString(),
      deviceIds,
    };

    fs.writeFileSync(this.devicesFilePath, JSON.stringify(payload, null, 2));
  }

  private areSameDeviceLists(current: string[], next: string[]): boolean {
    if (current.length !== next.length) {
      return false;
    }

    return current.every((deviceId, index) => deviceId === next[index]);
  }
}
