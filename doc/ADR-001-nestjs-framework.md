# ADR-001: Use NestJS as the Application Framework

## Status
ACCEPTED

## Context
The project requires building a robust API server for extracting and processing GPS tracking data from the iTrackSafe API. The application needs to handle:
- HTTP endpoints for health checks and data extraction
- Scheduled tasks for automated data extraction
- Multiple data sink integrations (CSV, Pub/Sub, BigQuery)
- Dependency injection and modular architecture
- TypeScript support with strong typing

## Decision
Adopt **NestJS** as the primary application framework for building the iTrackSafe Extractor API.

## Rationale
1. **Built-in DI Container**: NestJS provides out-of-the-box dependency injection, making the codebase more testable and maintainable
2. **TypeScript-First**: Full TypeScript support with compile-time type checking
3. **Modular Architecture**: NestJS modules encourage separation of concerns and code organization
4. **Decorator-Based Configuration**: Clear and concise API configuration through decorators
5. **Integrated Scheduling**: @nestjs/schedule provides built-in cron scheduling capabilities
6. **Large Ecosystem**: Rich set of official packages for common needs (Config, HTTP, Testing, etc.)
7. **Community Support**: Strong community with extensive documentation and third-party libraries

## Consequences
- **Positive**:
  - Enforced structure prevents architectural drift
  - Easy to scale with modular design
  - Excellent testing support with @nestjs/testing
  - Great for team collaboration with clear patterns
  
- **Negative**:
  - Learning curve for developers unfamiliar with NestJS
  - Slight performance overhead compared to raw Express
  - Dependency on NestJS CLI tools for scaffolding

## Alternatives Considered
- Express.js (too lightweight for this use case)
- Fastify (good alternative, but less ecosystem)
- Spring Boot (requires Java, not preferred for this team)

## Related ADRs
- ADR-002: Device Caching Strategy
- ADR-003: Concurrency Control with p-limit
