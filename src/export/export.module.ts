import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BigQueryTrackEventMapper } from './bigquery-track-event.mapper';
import { CsvTrackSinkService } from './csv-track-sink.service';
import { ExportService } from './export.service';
import { PubSubTrackEventValidator } from './pubsub-track-event.validator';
import { PubSubTrackSinkService } from './pubsub-track-sink.service';
import { TRACK_SINK } from './track-sink.interface';

@Module({
  imports: [],
  controllers: [],
  exports: [ExportService, TRACK_SINK],
  providers: [
    ExportService,
    BigQueryTrackEventMapper,
    CsvTrackSinkService,
    PubSubTrackEventValidator,
    PubSubTrackSinkService,
    {
      provide: TRACK_SINK,
      inject: [ConfigService, CsvTrackSinkService, PubSubTrackSinkService],
      useFactory: (
        configService: ConfigService,
        csvTrackSinkService: CsvTrackSinkService,
        pubSubTrackSinkService: PubSubTrackSinkService,
      ) => {
        const sink = configService.get<string>('TRACK_SINK', 'csv').toLowerCase();
        return sink === 'pubsub' ? pubSubTrackSinkService : csvTrackSinkService;
      },
    },
  ],
})
export class ExportModule {}
