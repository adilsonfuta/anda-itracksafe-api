# ADR-006: Scheduled Data Extraction with Daily Cron

## Status
ACCEPTED

## Context
The application needs to automatically extract tracking data on a regular schedule without manual intervention. The extraction process:
- Must run reliably every day
- Should process a full day's worth of data (typically the previous day)
- Should handle failures gracefully and allow retries
- Must be configurable for different deployment environments
- Should allow both scheduled and manual extraction

## Decision
Implement **scheduled extraction using NestJS @nestjs/schedule with daily cron job** that:
1. Triggers automatically every day at 1:00 AM
2. Processes the previous day's worth of data
3. Can be optionally triggered at application startup
4. Supports manual historical extraction via API

## Rationale
1. **Simplicity**: @nestjs/schedule is built into NestJS ecosystem
2. **Reliability**: Cron-based scheduling is well-understood and reliable
3. **Timezone Support**: Can be configured per environment
4. **Observability**: All operations are logged with timestamps
5. **Flexibility**: Supports both scheduled and on-demand extraction

## Consequences
- **Positive**:
  - Automatic data extraction without external schedulers
  - Integrated with application lifecycle
  - Easy to test and mock
  - Configurable via environment variables
  
- **Negative**:
  - Only works with single-instance deployments (no cluster support)
  - No persistence if application is restarted during extraction
  - Limited retry logic compared to dedicated job queue

## Configuration

### Schedule Timing
```
# Default: Every day at 1:00 AM
SCHEDULER_ENABLED=true                    # Enable/disable scheduler
RUN_EXTRACTION_ON_BOOT=true               # Run extraction on startup
```

### Data Range
- **Standard Extraction**: Previous day (yesterday) 00:00:00 to 23:59:59
- **Historical Extraction**: Configurable date range via manual API

## Implementation Details

### Daily Extraction Flow
```
1. Scheduler triggers @ 1:00 AM
   ↓
2. Load device list from cache/API
   ↓
3. Calculate date range (previous day)
   ↓
4. For each device (parallel with concurrency limit):
   a. Fetch raw tracks from iTrackSafe API
   b. Filter/enrich tracks (ADR-004)
   c. Batch and export to sinks (ADR-005)
   ↓
5. Log summary statistics
```

### Manual Historical Extraction
```
POST /extract/history
{
  "deviceIds": ["device1", "device2"],
  "startDate": "2024-01-01",
  "endDate": "2024-01-31"
}

↓ Response includes job status endpoint
```

## Time Considerations

### Timezone Handling
- Cron uses server timezone (usually UTC in cloud)
- Schedule: `CronExpression.EVERY_DAY_AT_1AM` (always UTC)
- Recommendation: Schedule after peak usage hours (1 AM UTC)

### Data Freshness
- Previous day data is available within 1-2 hours of daily extraction
- No real-time data extraction (batch-based approach)
- Acceptable for tracking/analytics use cases

## Error Handling Strategy

### Transient Failures
- Individual device failures don't block other devices
- Failed devices are logged but don't halt entire extraction
- Manual rerun available for failed extractions

### Service Outages
- If API is down at scheduled time, extraction skips (nothing to extract)
- Manual extraction can be triggered when service recovers
- No exponential backoff (would delay entire schedule)

### Data Consistency
- CSV files are append-only (safe for concurrent writes)
- Pub/Sub messages may be duplicated on retry (idempotent consumers expected)
- BigQuery handles duplicates via unique record IDs

## Monitoring and Alerting

### Metrics to Track
- `extraction_duration_ms`: How long extraction takes
- `extraction_records_processed`: Rows extracted per device
- `extraction_errors`: Number of failed devices
- `cache_sync_duration_ms`: Device list fetch time

### Recommended Alerts
- Extraction takes longer than 1 hour
- More than 20% of devices fail
- No extraction runs for 48+ hours
- API response times exceed 5 seconds

## Alternatives Considered
- External cron service (Airflow, AWS EventBridge) - adds infrastructure
- Message queue (RabbitMQ, SQS) - overkill for current scale
- Kubernetes CronJob - excellent but requires K8s infrastructure
- Manual extraction only - not user-friendly

## Future Enhancements
- Multiple cron schedules (e.g., hourly for near-real-time)
- Distributed scheduling for multi-instance deployments
- Backoff and retry logic for failed devices
- Webhook notifications on extraction completion
- Web UI for manual extraction and status tracking

## Related ADRs
- ADR-001: Use NestJS as the Application Framework
- ADR-002: Device Caching Strategy
- ADR-003: Concurrency Control with p-limit
- ADR-004: Track Data Filtering Strategy
- ADR-005: Multiple Data Sink Architecture

## References
- Scheduler service: `src/scheduler/scheduler.service.ts`
- Processor: `src/itracksafe/itracksafe.processor.ts`
- NestJS Schedule docs: https://docs.nestjs.com/techniques/task-scheduling
- Configuration: `SCHEDULER_ENABLED`, `RUN_EXTRACTION_ON_BOOT`
