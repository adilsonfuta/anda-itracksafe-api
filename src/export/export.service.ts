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

    async writeBatch(filePath: string, dataBatch: TrackDTO[]): Promise<void> {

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
