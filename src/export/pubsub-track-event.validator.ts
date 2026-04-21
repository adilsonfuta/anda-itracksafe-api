import { Injectable } from '@nestjs/common';
import Ajv, { type ErrorObject, type ValidateFunction } from 'ajv';
import addFormats from 'ajv-formats';
import type { PubSubTrackEvent } from 'src/common/interface/ipubsub-track-event.interface';

const pubSubTrackEventSchema = {
  type: 'object',
  additionalProperties: false,
  required: [
    'schemaVersion',
    'source',
    'emittedAt',
    'deviceId',
    'dayStart',
    'dayEnd',
    'track',
  ],
  properties: {
    schemaVersion: { type: 'string', const: '1.0' },
    source: { type: 'string', const: 'itracksafe' },
    emittedAt: { type: 'string', format: 'date-time' },
    deviceId: { type: 'string', minLength: 1 },
    dayStart: { type: 'string', format: 'date-time' },
    dayEnd: { type: 'string', format: 'date-time' },
    track: {
      type: 'object',
      additionalProperties: false,
      required: [],
      properties: {
        updateTime: { type: 'string', nullable: true, format: 'date-time' },
        speed: { type: 'number', nullable: true },
        totalMileage: { type: 'number', nullable: true },
        travelTime: { type: 'string', nullable: true },
        accStatus: { type: 'string', nullable: true },
        address: { type: 'string', nullable: true },
        alarm: { type: 'string', nullable: true },
        status: { type: 'string', nullable: true },
        locType: { type: 'string', nullable: true },
        longitude: { type: 'number', nullable: true },
        latitude: { type: 'number', nullable: true },
        direction: { type: 'string', nullable: true },
        startTime: { type: 'string', nullable: true, format: 'date-time' },
        endTime: { type: 'string', nullable: true, format: 'date-time' },
      },
    },
  },
} as const;

@Injectable()
export class PubSubTrackEventValidator {
  private readonly validate: ValidateFunction<PubSubTrackEvent>;

  constructor() {
    const ajv = new Ajv({ allErrors: true, strict: false });
    addFormats(ajv);
    this.validate = ajv.compile<PubSubTrackEvent>(pubSubTrackEventSchema);
  }

  assertValid(payload: PubSubTrackEvent): void {
    const isValid = this.validate(payload);
    if (isValid) {
      return;
    }

    const errorText = ((this.validate.errors ?? []) as ErrorObject[])
      .map((error) => `${error.instancePath || '/'} ${error.message}`)
      .join('; ');

    throw new Error(`Payload Pub/Sub invalido: ${errorText}`);
  }
}
