# Implementation Plan for Operations and Acceptance

Git branch `sprint-7-planning`. Spec Kit feature `006-operations-and-acceptance`. Date 2026-12-04. [Feature specification](spec.md)

## Summary

Sprint 7 extends the existing catalog and operations reads. It adds the operations dashboard, query filters, audit coverage, and log summaries. Sprint 8 adds notification labels and review previews. The deferred frontend uses the handoff contract for both milestones. Browser and live source evidence remain Sprint 8 acceptance gates.

Sprint 6 uses the same monitoring module and the Sprint 5 publication path. The Sprint 6 specification records that the team received no pre-banca feedback. The newer shared record reports completion of the convergence tasks. Record the tested revision set before acceptance. [Sprint 6 specification](../005-monitorings-notifications/spec.md) · [Sprint 6 dependency](spec.md#dependencies)

## Technical Context

| Area | Design input |
| --- | --- |
| Backend | One modular Go 1.26.11 module for the API, worker, and existing scheduler. Echo v5 serves the API. |
| Data and messages | MongoDB 7.0.48 stores records. RabbitMQ 4.0.3 carries the existing job and alert messages. |
| Identity | Keycloak 26.8.2 supplies tokens and roles. The API uses the local profile for ownership. |
| Local platform | Docker Compose operates the API, worker, frontend, database, broker, and identity provider. |
| API format | JSON under `/api/v1`. Swaggo generates the existing OpenAPI contract. |
| Evidence | Go unit, contract, integration, and end-to-end suites. Browser demonstrations and an approved live collection complete Sprint 8 evidence. |
| Query scope | Apply filters and ordering before pagination. Keep public reads independent of Keycloak. Limit each page with the existing page size rules. |
| Performance | Use one paged query per list and bounded lookups for page data and product visibility. Measure against the existing fixture and a catalog beyond 2,000 products. The specification gives no new latency target. |

## Constitution Check

| Article | Before research and after design |
| --- | --- |
| I. Persistent flows | Reads use saved records. Verify the dashboard and report against those records. Preserve notification persistence and recovery. |
| II. Evidence | Use fresh and retained databases. Cover query semantics, permissions, failures, and recovery. Use an approved live source as separate evidence. |
| III. Ownership | Keep anonymous catalog reads and owner-scoped monitoring reads. Enforce operator roles. Serialize only the fields that each audience can see. |
| IV. Local operation | Use the existing Compose stack and database setup. Reconcile validators and indexes on retained volumes. |
| V. Milestones | Record Sprint 7 backend results and the frontend handoff. Record Sprint 8 acceptance after the integrated flows pass. |
| VI. Readability | Extend existing handlers, services, and repositories. Keep result mapping, failure handling, and audit recovery traceable from their entry points. |
| VII. Language | Use strict ASD-STE100 for each planning artifact. Operate the repository STE linter. Read each instruction for the 20-word limit. |

The design passes both constitution gates. [Constitution](../../.specify/memory/constitution.md)

## Project Structure

```text
specs/006-operations-and-acceptance/
├── plan.md
├── research.md
├── data-model.md
├── contracts/
│   └── api.md
└── quickstart.md

services/backend/
├── cmd/api/
├── cmd/worker/
├── internal/httpapi/
├── internal/catalog/
├── internal/monitoring/
└── tests/integration/

infra/mongodb/
tests/integration/
```

The backend and frontend have separate Git repositories. The coordination repository owns Compose setup, MongoDB validators, and cross-repository tests. The frontend receives the API contract before it integrates the screens. [Repository setup](../../docs/local-development.md)

## Implementation Sequence

### Phase 0. Resolve design choices

Use the existing publication selection, job view, and monitoring ownership rules. Use additive API fields and routes. Use durable audit recovery and process logs for their different purposes. [Research](research.md)

### Phase 1. Design and frontend handoff

Document retained data, indexes, audit retry rules, and safe projections. Give route parameters, status values, pagination rules, response fields, and errors to the frontend. Give examples for the new query and read paths. [Data model](data-model.md) · [API contract](contracts/api.md) · [Validation guide](quickstart.md)

### Sprint 7. Backend delivery

1. Record clean baseline revisions across the three repositories. Add compatible schema fields and indexes. Test initialization twice on a retained volume before using the new fields.
2. Extend public list and history reads. Share the current price rules with comparison. Correct known catalog text through the guarded default and manifest repair.
3. Add operations queries and dashboard counts. Use the same filters for counts and linked lists.
4. Complete audit coverage and add log summaries at the API and worker boundaries. Preserve existing store logs and RabbitMQ work handling.
5. Generate OpenAPI and test compatibility. Give the frontend the contract and sample responses. Record the export decision.

### Sprint 8. Backend delivery and acceptance

1. Add notification labels in `internal/monitoring` after the owner and visibility query. Preserve the existing monitoring CRUD, rule evaluation, and read updates.
2. Add restricted review previews from saved observations. Keep the existing Sprint 5 publication recorder and `publication.alert` route.
3. Do the retained data, role, ownership, publication, retry, and restart tests. Record any business rule corrections and results.
4. Verify that the integrated frontend applies the Sprint 7 and Sprint 8 handoff contract. Then do the four browser journeys. Record the approved live discovery and collection separately from controlled tests.
5. Record the coordination, backend, and frontend revisions in the sprint evidence. Include defects, corrections, and remaining gaps.

## Rollout and Acceptance

Stop the API, worker, and scheduler before the retained data upgrade. Apply validators and indexes before the backfill. Operate initialization and verification on fresh and retained data. Start the updated backend with the existing API clients before testing the frontend integration.

The backend handoff requires the updated OpenAPI, passing tests, and safe response examples. Sprint 7 and Sprint 8 each use the evidence criteria in the feature specification. [Acceptance criteria](spec.md#measurable-outcomes)
