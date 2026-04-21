# Architectural Decision Records (ADRs)

This directory contains Architectural Decision Records (ADRs) for the iTrackSafe Extractor API project.

## What is an ADR?

An ADR is a document that captures an important architectural decision made by the development team. It includes the:
- **Context**: Why the decision was needed
- **Decision**: What was decided
- **Rationale**: Why this decision was chosen
- **Consequences**: Trade-offs and implications
- **Alternatives**: Other options considered

ADRs provide a historical record of architectural decisions and help onboard new team members.

## Format

Each ADR follows this structure:
```
# ADR-NNN: Title

## Status
[PROPOSED | ACCEPTED | DEPRECATED | SUPERSEDED BY ADR-XXX]

## Context
Problem and requirements that led to the decision...

## Decision
The chosen approach...

## Rationale
Why this was chosen over alternatives...

## Consequences
Positive and negative impacts...

## Alternatives Considered
Other options evaluated...

## Related ADRs
Links to related decisions...

## References
Links to implementation, docs, etc...
```

## Current ADRs

| ID | Title | Status |
|---|---|---|
| [ADR-001](./ADR-001-nestjs-framework.md) | Use NestJS as the Application Framework | ACCEPTED |
| [ADR-002](./ADR-002-device-caching.md) | Device Caching Strategy with Local JSON File | ACCEPTED |
| [ADR-003](./ADR-003-concurrency-control.md) | Concurrency Control using p-limit | ACCEPTED |
| [ADR-004](./ADR-004-track-filtering.md) | Track Data Filtering and Compression Strategy | ACCEPTED |
| [ADR-005](./ADR-005-multiple-sinks.md) | Multiple Data Sink Architecture | ACCEPTED |
| [ADR-006](./ADR-006-scheduled-extraction.md) | Scheduled Data Extraction with Daily Cron | ACCEPTED |

## Creating a New ADR

When you need to make an architectural decision:

1. Check existing ADRs to understand current decisions
2. Create a new file: `ADR-NNN-short-title.md`
3. Use the next sequential number
4. Follow the format above
5. Set status to PROPOSED initially
6. Get team approval before changing to ACCEPTED
7. Link related ADRs in the "Related ADRs" section
8. Update this README with the new ADR

## Decision Process

### Proposing
1. Create ADR with PROPOSED status
2. Share in team discussion/PR
3. Gather feedback

### Accepting
1. Team consensus reached
2. Change status to ACCEPTED
3. Merge to main branch

### Superseding
When a decision is superseded:
1. Change old ADR status to "SUPERSEDED BY ADR-XXX"
2. Reference the new ADR in "Related ADRs"
3. Create new ADR with reference to what it replaces

## Guidelines

- **Be concise**: ADRs should be readable in 10-15 minutes
- **Be specific**: Include configuration, file paths, and concrete examples
- **Include consequences**: Both positive and negative impacts matter
- **Consider alternatives**: Show why this was chosen
- **Link related decisions**: Help team see the big picture
- **Update when needed**: If implementation differs, update the ADR

## Team Responsibilities

- **Architects**: Drive architectural decisions and write ADRs
- **Tech Leads**: Review and approve ADRs before accepting
- **Developers**: Read relevant ADRs before implementing
- **DevOps**: Participate in infrastructure-related decisions

## References

- Original ADR concept: https://adr.github.io/
- ADR GitHub template: https://github.com/joelparkerhenderson/architecture_decision_record
- NestJS docs: https://docs.nestjs.com/
- Project documentation: See `../doc/` directory
