import { Injectable, Logger } from '@nestjs/common';
import { TrackDTO } from 'src/common/dto/track.dtos';
import { createObjectCsvWriter as creatCsvWriter } from 'csv-writer'
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class ExportService {
    private readonly logger = new Logger(ExportService.name);
    private readonly baseExportPath = path.join(process.cwd(), 'exports');

    constructor() {
        if (!fs.existsSync(this.baseExportPath)) {
            fs.mkdirSync(this.baseExportPath, { recursive: true })
        }
    }

    getFilePath(deviceId: string, date: Date): string {
        const deviceFolder = path.join(this.baseExportPath, `device_${deviceId}`);
        if (!fs.existsSync(deviceFolder)) {
            fs.mkdirSync(deviceFolder, { recursive: true })
        }

        const fileName = `${date.toISOString().split('T')[0]}.csv`;
        return path.join(deviceFolder, fileName);
    }

    async writeBatch_old(filePath: string, dataBatch: TrackDTO[]): Promise<void> {

        if (dataBatch.length === 0) return;

        const fileExist = fs.existsSync(filePath);

        const csvWriter = creatCsvWriter({
            path: filePath,
            header: [
                { id: 'updateTime', title: 'updateTime' },
                { id: 'speed', title: 'speed_kmh' },
                { id: 'totalMileage', title: 'totalMileage_km' },
                { id: 'travelTime', title: 'travelTime' },
                { id: 'accStatus', title: 'accStatus' },
                { id: 'address', title: 'address' },
                { id: 'alarm', title: 'alarm' },
                { id: 'status', title: 'status' },
                { id: 'locType', title: 'locType' },
                { id: 'longitude', title: 'longitude' },
                { id: 'latitude', title: 'latitude' },
                { id: 'direction', title: 'direction' },
                { id: 'startTime', title: 'startTime' },
                { id: 'endTime', title: 'endTime' },
            ],
            append: fileExist,
            alwaysQuote: true,
        });

        try {
            await csvWriter.writeRecords(dataBatch);
            this.logger.debug(`\n Batch de ${dataBatch.length} registro em ${filePath}`);
        } catch (error) {
            this.logger.debug(`\n Erro ao escrever track ${error.message}`);
            throw error;
        }
}


// src/export/export.service.ts
async writeBatch(filePath: string, dataBatch: TrackDTO[]): Promise<void> {
  if (dataBatch.length === 0) return;

  const fileExists = fs.existsSync(filePath);

  // Mapear dados com valores padrão seguros baseados na estrutura real da API
  const safeData = dataBatch.map(item => ({
    updateTime: item.getSafeUpdateTime ? item.getSafeUpdateTime() : (item.updateTime || ''),
    speed_kmh: item.getSafeSpeed ? item.getSafeSpeed() : (item.speed || 0),
    totalMileage_km: item.getSafeTotalMileage ? item.getSafeTotalMileage() : (item.totalMileage || 0),
    travelTime: item.travelTime || '',
    accStatus: item.getSafeAccStatus ? item.getSafeAccStatus() : (item.accStatus || 'OFF'),
    address: item.address || '',
    alarm: item.alarm || '',
    status: item.status || '',
    locType: item.getSafeLocType ? item.getSafeLocType() : (item.locType || ''),
    longitude: item.getSafeLongitude ? item.getSafeLongitude() : (item.longitude || 0),
    latitude: item.getSafeLatitude ? item.getSafeLatitude() : (item.latitude || 0),
    direction: item.getSafeDirection ? item.getSafeDirection() : (item.direction || ''),
    startTime: item.startTime || '',
    endTime: item.endTime || '',
  }));

  const csvWriter = creatCsvWriter({
    path: filePath,
    header: [
      { id: 'updateTime', title: 'updateTime' },
      { id: 'speed_kmh', title: 'speed_kmh' },
      { id: 'totalMileage_km', title: 'totalMileage_km' },
      { id: 'travelTime', title: 'travelTime' },
      { id: 'accStatus', title: 'accStatus' },
      { id: 'address', title: 'address' },
      { id: 'alarm', title: 'alarm' },
      { id: 'status', title: 'status' },
      { id: 'locType', title: 'locType' },
      { id: 'longitude', title: 'longitude' },
      { id: 'latitude', title: 'latitude' },
      { id: 'direction', title: 'direction' },
      { id: 'startTime', title: 'startTime' },
      { id: 'endTime', title: 'endTime' },
    ],
    append: fileExists,
    alwaysQuote: true,
  });

  try {
    await csvWriter.writeRecords(safeData);
    this.logger.debug(`Batch de ${safeData.length} registros escrito em ${filePath}`);
  } catch (error) {
    this.logger.error(`Erro ao escrever batch: ${error.message}`);
    throw error;
  }
}

async getDeviceStats(deviceId:string): Promise<{totalFiles: number, totalSize: number}>{
    const deviceFolder = path.join(this.baseExportPath, `device_${deviceId}`);
    
    if (!fs.existsSync(deviceFolder)) {
        return {totalFiles:0, totalSize: 0};
    }

    const files = fs.readdirSync(deviceFolder);
    let totalSize = 0;

    for( const file of files){
        if (file.endsWith('.csv')) {
            const stats = fs.statSync(path.join(deviceFolder, file));
            totalSize +=stats.size;
        }
    }

    return {
        totalFiles: files.length,
        totalSize
    }
}

}
