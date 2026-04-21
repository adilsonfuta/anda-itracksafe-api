import { TrackDTO } from 'src/common/dto/track.dtos';

export interface PubSubTrackEvent {
  schemaVersion: '1.0';
  source: 'itracksafe';
  emittedAt: string;
  deviceId: string;
  dayStart: string;
  dayEnd: string;
  track: TrackDTO;
}
