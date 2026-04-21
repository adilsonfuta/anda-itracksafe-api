export interface BigQueryTrackEventRow {
  schema_version: string;
  source: string;
  emitted_at: string;
  device_id: string;
  day_start: string;
  day_end: string;
  track_update_time: string | null;
  track_speed: number | null;
  track_total_mileage: number | null;
  track_travel_time: string | null;
  track_acc_status: string | null;
  track_address: string | null;
  track_alarm: string | null;
  track_status: string | null;
  track_loc_type: string | null;
  track_longitude: number | null;
  track_latitude: number | null;
  track_direction: string | null;
  track_start_time: string | null;
  track_end_time: string | null;
}
