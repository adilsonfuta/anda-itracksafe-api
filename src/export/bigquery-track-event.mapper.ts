import { Injectable } from '@nestjs/common';
import type { BigQueryTrackEventRow } from 'src/common/interface/ibigquery-track-event-row.interface';
import type { PubSubTrackEvent } from 'src/common/interface/ipubsub-track-event.interface';

@Injectable()
export class BigQueryTrackEventMapper {
  toRow(event: PubSubTrackEvent): BigQueryTrackEventRow {
    return {
      schema_version: event.schemaVersion,
      source: event.source,
      emitted_at: event.emittedAt,
      device_id: event.deviceId,
      day_start: event.dayStart,
      day_end: event.dayEnd,
      track_update_time: event.track.updateTime ?? null,
      track_speed: event.track.speed ?? null,
      track_total_mileage: event.track.totalMileage ?? null,
      track_travel_time: event.track.travelTime ?? null,
      track_acc_status: event.track.accStatus ?? null,
      track_address: event.track.address ?? null,
      track_alarm: event.track.alarm ?? null,
      track_status: event.track.status ?? null,
      track_loc_type: event.track.locType ?? null,
      track_longitude: event.track.longitude ?? null,
      track_latitude: event.track.latitude ?? null,
      track_direction: event.track.direction ?? null,
      track_start_time: event.track.startTime ?? null,
      track_end_time: event.track.endTime ?? null,
    };
  }
}
