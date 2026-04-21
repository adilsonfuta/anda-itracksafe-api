import { TrackDTO } from 'src/common/dto/track.dtos';

export interface TrackBatchContext {
  deviceId: string;
  dayStart: Date;
  dayEnd: Date;
}

export interface TrackSink {
  writeBatch(context: TrackBatchContext, dataBatch: TrackDTO[]): Promise<void>;
}

export const TRACK_SINK = 'TRACK_SINK';
