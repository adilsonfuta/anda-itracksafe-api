# ADR-005: Multiple Data Sink Architecture

## Status
ACCEPTED

## Context
The extracted tracking data must be exported to multiple destinations for different use cases:
- **CSV Files**: Local storage and downloads
- **Google Pub/Sub**: Real-time event streaming
- **Google BigQuery**: Data warehouse and analytics

Different teams need data in different formats and delivery mechanisms. The system must:
- Support flexible data export destinations
- Allow multiple sinks to receive the same data simultaneously
- Handle sink-specific data transformations
- Provide consistent error handling across sinks
- Allow adding new sinks without modifying core logic

## Decision
Implement a **plugin-based data sink architecture** using an interface-driven design pattern. Each sink implementation:
1. Implements the `TrackSink` interface
2. Handles its own data transformation and validation
3. Manages its own error handling and retry logic
4. Is instantiated as a module-scoped dependency

## Rationale
1. **Extensibility**: New sinks can be added without modifying existing code
2. **Separation of Concerns**: Each sink handles its own complexity
3. **Testability**: Each sink can be tested independently
4. **Flexibility**: Sinks can be enabled/disabled via configuration
5. **Maintainability**: Clear contracts via interfaces reduce coupling

## Current Implementations

### 1. CSV Sink (`CsvTrackSink`)
- **Purpose**: Local file storage and offline access
- **Format**: RFC 4180 CSV with proper quoting
- **Location**: `exports/{date}/{deviceId}.csv`
- **Batching**: Supports efficient batch writes
- **Validation**: Handles missing/null values gracefully

### 2. Pub/Sub Sink (`PubsubTrackSink`)
- **Purpose**: Real-time event streaming for analytics
- **Format**: JSON serialization with validation
- **Features**: Async publishing, error handling, exponential backoff
- **Configuration**: Topic name via `PUBSUB_TOPIC_NAME`

### 3. BigQuery Sink (`BigqueryTrackSink`)
- **Purpose**: Data warehouse for historical analysis
- **Features**: Batch loading, schema validation, error handling
- **Schema**: Defined in `schemas/bigquery-track-events.schema.json`

## Architecture Diagram
```
ItracksafeProcessor
    ↓
    ├─→ CsvTrackSink (exports/{date}/{deviceId}.csv)
    ├─→ PubsubTrackSink (GCP Pub/Sub Topic)
    └─→ BigqueryTrackSink (BigQuery Dataset.Table)
```

## Data Flow
```
Raw API Data
    ↓
Track Filtering (ADR-004)
    ↓
Data Enrichment (Direction, AccStatus normalization)
    ↓
Batch Accumulation (BATCH_SIZE = 1000)
    ↓
Distribution to Sinks
    ↓
Each Sink: Transform → Validate → Write
```

## TrackSink Interface
```typescript
interface TrackSink {
  writeBatch(context: BatchContext, data: TrackDTO[]): Promise<void>;
}

interface BatchContext {
  deviceId: string;
  dayStart: Date;
  dayEnd: Date;
}
```

## Consequences
- **Positive**:
  - Easy to add new export destinations
  - Each sink can optimize for its target system
  - Failed sink doesn't block other sinks
  - Clear separation of concerns
  - Testable with mock sinks
  
- **Negative**:
  - Adds architectural complexity
  - Each sink must handle its own errors
  - Data consistency across sinks is eventual
  - More code to maintain

## Error Handling Strategy
- **Per-Sink**: Each sink manages its own retry logic
- **Graceful Degradation**: Failed sink doesn't stop extraction
- **Logging**: All sink operations logged with device/date context
- **Monitoring**: Can track sink health separately

## Configuration
```
# Enable/disable sinks
EXPORT_CSV_ENABLED=true
EXPORT_PUBSUB_ENABLED=true
EXPORT_BIGQUERY_ENABLED=true

# Sink-specific configuration
PUBSUB_TOPIC_NAME=track-events
BIGQUERY_PROJECT_ID=my-project
BIGQUERY_DATASET_ID=tracking_data
BIGQUERY_TABLE_ID=events
```

## Alternatives Considered
- Single sink with hardcoded destination (inflexible)
- Pipeline pattern (more complex)
- Event-driven with RabbitMQ (adds infrastructure)
- Direct API calls (tight coupling)

## Future Sinks
- Elasticsearch (real-time search)
- Kafka (streaming platform)
- S3/Cloud Storage (backup)
- REST webhook (custom integrations)

## Related ADRs
- ADR-003: Concurrency Control with p-limit
- ADR-004: Track Data Filtering Strategy

## References
- Sink interface: `src/export/track-sink.interface.ts`
- CSV implementation: `src/export/csv-track-sink.service.ts`
- Pub/Sub implementation: `src/export/pubsub-track-sink.service.ts`
- BigQuery implementation: `src/export/bigquery-track-event.mapper.ts`
- Processor: `src/itracksafe/itracksafe.processor.ts`
