# ADR-004: Track Data Filtering and Compression Strategy

## Status
ACCEPTED

## Context
The iTrackSafe API returns raw GPS position records for each device. Without filtering:
- Storage costs increase dramatically from redundant position records
- API response times are slow for large datasets
- Network bandwidth is wasted transmitting similar consecutive positions
- Difficult to identify meaningful movement patterns

The system needs to:
- Reduce data volume while preserving important movement events
- Support both raw and filtered data extraction modes
- Detect stationary vs. moving states
- Identify significant direction and speed changes
- Maintain configurable thresholds for different use cases

## Decision
Implement a **configurable track filtering system** that intelligently removes redundant position records based on:
1. **Movement State**: Distinguish between moving and stationary
2. **Distance Threshold**: Only save positions if movement exceeds minimum distance
3. **Time Intervals**: Save positions periodically even without movement
4. **Direction Changes**: Detect and save significant direction changes
5. **Speed Band Changes**: Save when speed transitions between bands
6. **ACC Status Changes**: Always capture ACC on/off events

## Rationale
1. **Smart Data Reduction**: 80-95% reduction in stored records while preserving critical events
2. **Business Value**: Captures movement patterns, stops, and status changes
3. **Configurable**: Different use cases can tune thresholds
4. **Deterministic**: Clear rules make results predictable and debuggable
5. **Geolocation-Aware**: Uses proper Haversine formula for distance calculations

## Consequences
- **Positive**:
  - Significantly reduced storage and bandwidth costs
  - Faster processing and API responses
  - Cleaner datasets for analysis
  - Tunable for different accuracy/cost tradeoffs
  
- **Negative**:
  - Slight processing overhead on data extraction
  - Requires tuning thresholds for optimal results
  - May lose fine-grained movement details
  - Adds configuration complexity

## Configuration Parameters
```
ITRACKSAFE_FILTER_RELEVANT_TRACKS=true           # Enable/disable filtering
ITRACKSAFE_MIN_MOVEMENT_DISTANCE_METERS=25       # Min movement for save
ITRACKSAFE_MOVING_MAX_INTERVAL_MINUTES=5         # Save interval when moving
ITRACKSAFE_STATIONARY_MAX_INTERVAL_MINUTES=10    # Save interval when stopped
ITRACKSAFE_STATIONARY_RADIUS_METERS=15           # Radius for stationary detection
ITRACKSAFE_MOVING_SPEED_THRESHOLD_KMH=2          # Speed threshold for moving
ITRACKSAFE_DIRECTION_CHANGE_THRESHOLD_DEGREES=10 # Direction change threshold
```

## Speed Bands
- Stopped: <= 0 km/h
- Slow: 0 < speed <= 10 km/h
- Urban: 10 < speed <= 30 km/h
- Road: 30 < speed <= 60 km/h
- Highway: > 60 km/h

## Events Always Captured
- ACC status changes (ON -> OFF, OFF -> ON)
- Device coming to complete stop
- Device beginning movement
- Direction changes > threshold
- Speed band transitions

## Alternatives Considered
- No filtering - simple but costly
- Time-based sampling - loses important events
- Distance-only filtering - misses direction/speed changes
- Machine Learning - complex and hard to tune

## Related ADRs
- ADR-003: Concurrency Control with p-limit
- ADR-005: Multiple Data Sink Architecture

## References
- Implementation: `src/itracksafe/itracksafe.processor.ts` - `shouldSaveTrack()` method
- Distance calculation: Haversine formula in `distanceMeters()` method
- Configuration file: `.env` or deployment config
