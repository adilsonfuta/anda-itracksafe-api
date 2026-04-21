import { Injectable } from '@nestjs/common';
import { TrackDTO } from 'src/common/dto/track.dtos';
import { ExportService } from './export.service';
import { TrackBatchContext, TrackSink } from './track-sink.interface';

@Injectable()
export class CsvTrackSinkService implements TrackSink {
  constructor(private readonly exportService: ExportService) {}

  async writeBatch(
    context: TrackBatchContext,
    dataBatch: TrackDTO[],
  ): Promise<void> {
    const filePath = this.exportService.getFilePath(context.deviceId, context.dayStart);
    await this.exportService.writeBatch(filePath, dataBatch);
  }
}
