import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PubSub, Topic } from '@google-cloud/pubsub';
import { TrackDTO } from 'src/common/dto/track.dtos';
import { BigQueryTrackEventMapper } from './bigquery-track-event.mapper';
import type { PubSubTrackEvent } from 'src/common/interface/ipubsub-track-event.interface';
import { PubSubTrackEventValidator } from './pubsub-track-event.validator';
import { TrackBatchContext, TrackSink } from './track-sink.interface';

@Injectable()
export class PubSubTrackSinkService implements TrackSink {
  private readonly logger = new Logger(PubSubTrackSinkService.name);
  private readonly topicName?: string;
  private readonly topic?: Topic;

  constructor(
    private readonly configService: ConfigService,
    private readonly validator: PubSubTrackEventValidator,
    private readonly mapper: BigQueryTrackEventMapper,
  ) {
    this.topicName = this.configService.get<string>('PUBSUB_TOPIC_NAME');
    if (!this.topicName) {
      return;
    }
    const projectId = this.configService.get<string>('GCP_PROJECT_ID');
    const pubsub = new PubSub(projectId ? { projectId } : undefined);
    this.topic = pubsub.topic(this.topicName);
  }

  async writeBatch(
    context: TrackBatchContext,
    dataBatch: TrackDTO[],
  ): Promise<void> {
    if (dataBatch.length === 0) {
      return;
    }

    if (!this.topic) {
      throw new Error('PUBSUB_TOPIC_NAME nao configurado para TRACK_SINK=pubsub');
    }

    const messages = dataBatch.map((track) => {
      const payload: PubSubTrackEvent = {
        schemaVersion: '1.0',
        source: 'itracksafe',
        emittedAt: new Date().toISOString(),
        deviceId: context.deviceId,
        dayStart: context.dayStart.toISOString(),
        dayEnd: context.dayEnd.toISOString(),
        track,
      };

      this.validator.assertValid(payload);
      const flatRow = this.mapper.toRow(payload);

      return {
        data: Buffer.from(JSON.stringify(payload)),
        attributes: {
          schemaVersion: payload.schemaVersion,
          source: 'itracksafe',
          deviceId: context.deviceId,
          updateTime: track.updateTime ?? '',
          emittedAt: payload.emittedAt,
          flatRow: JSON.stringify(flatRow),
        },
      };
    });

    await Promise.all(messages.map((message) => this.topic!.publishMessage(message)));
    this.logger.debug(
      `Batch de ${dataBatch.length} eventos publicado no Pub/Sub para ${context.deviceId}`,
    );
  }
}
