# ADR-002: Device Caching Strategy with Local JSON File

## Status
ACCEPTED

## Context
The application needs to query devices from the iTrackSafe API to determine which devices to extract tracking data for. Each API call has latency and rate-limiting concerns. The system must:
- Support both dynamic device discovery from the API
- Allow static device configuration via environment variables
- Cache devices locally to reduce API calls
- Detect changes in device lists and update the cache

## Decision
Implement a **hybrid device management system** with three priority levels:
1. **Hardcoded DEVICE_IDS** (environment variable) - highest priority
2. **Cached devices** from local `devices.json` file
3. **Fresh fetch** from iTrackSafe API - lowest priority

The system will validate the cache against fresh API data and automatically update when differences are detected.

## Rationale
1. **Flexibility**: Supports both static and dynamic device configurations
2. **Performance**: Reduces unnecessary API calls by using local cache
3. **Reliability**: Hardcoded device list ensures critical devices are always processed
4. **Observability**: Logs track cache hits/misses and synchronization events
5. **Simplicity**: JSON file format is human-readable and debuggable

## Consequences
- **Positive**:
  - Reduced API calls and network latency
  - Offline operation possible for known devices
  - Simple to debug by inspecting devices.json
  - Configurable via environment variables
  
- **Negative**:
  - File I/O overhead for cache reads/writes
  - Cache invalidation complexity if devices are added/removed externally
  - Requires disk space for cache file

## Implementation Details
- Cache location: `src/devices/devices.json`
- Cache structure: `{ updatedAt: ISO8601, deviceIds: string[] }`
- Cache validation: Automatic on each scheduler run
- Manual refresh: Can be triggered via API endpoint if needed

## Related ADRs
- ADR-003: Concurrency Control with p-limit
- ADR-004: Track Data Filtering Strategy

## References
- DevicesService implementation: `src/devices/devices.service.ts`
- Environment variables: `DEVICE_IDS`, `DEVICE_CACHE_ENABLED`
