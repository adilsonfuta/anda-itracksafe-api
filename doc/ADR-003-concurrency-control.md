# ADR-003: Concurrency Control using p-limit

## Status
ACCEPTED

## Context
The application processes tracking data for multiple devices simultaneously. Without proper concurrency control:
- Risk of overwhelming the iTrackSafe API with too many requests
- Potential memory exhaustion from loading too many datasets
- Unpredictable performance and resource consumption
- Rate-limiting issues from backend services

The system needs to:
- Process multiple devices in parallel for performance
- Enforce reasonable limits on concurrent operations
- Handle failures gracefully without affecting other parallel tasks
- Support configurable concurrency levels

## Decision
Use the **p-limit** library to enforce a configurable concurrency limit when processing multiple devices.

## Rationale
1. **Proven Solution**: p-limit is a widely-used, battle-tested library
2. **Minimal Overhead**: Lightweight with no external dependencies (except yocto-queue)
3. **Simple API**: Easy to understand and implement
4. **Promise-Based**: Integrates seamlessly with async/await
5. **Configurable**: Allows tuning concurrency based on infrastructure capacity

## Consequences
- **Positive**:
  - Prevents resource exhaustion
  - Predictable performance characteristics
  - Graceful degradation under load
  - Easy to test and monitor
  
- **Negative**:
  - Adds external dependency
  - Requires tuning ITRACKSAFE_CONCURRENCY_LIMIT for optimal performance
  - Limited control over individual task priorities

## Implementation Details
- Configuration: `ITRACKSAFE_CONCURRENCY_LIMIT` environment variable (default: 5)
- Usage location: `ItracksafeProcessor.processExtrationForDevices()`
- Error handling: Individual device failures don't block other devices

## Configuration Recommendations
- Development: 2-3 concurrent requests
- Production: 5-10 concurrent requests (depends on API rate limits)
- Monitoring: Track task queue depth and duration

## Alternatives Considered
- Manual Promise.all() with batching (would need custom logic)
- Bull/BullMQ queue (too heavy for this use case)
- RxJS operators (adds complexity)

## Related ADRs
- ADR-004: Track Data Filtering Strategy
- ADR-005: Multiple Data Sink Architecture

## References
- p-limit library: https://www.npmjs.com/package/p-limit
- Implementation: `src/itracksafe/itracksafe.processor.ts`
- Configuration: `ITRACKSAFE_CONCURRENCY_LIMIT`
