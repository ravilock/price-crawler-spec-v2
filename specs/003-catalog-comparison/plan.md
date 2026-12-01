# Implementation Plan for Sprint 4 Catalog and Comparison

Feature. `003-catalog-comparison`.

Checkout branch. `main`.

Plan date. 2026-11-28.

Input. [Sprint 4 specification](spec.md).

## Summary

Implement the backend and coordination infrastructure for the catalog and comparison module. A manager or admin registers an offer URL within an approved store category. The operator makes sure that the offer matches the canonical product and requests collection. MongoDB stores the observations and publication decisions in separate records. Public API clients can browse the catalog, compare eligible offers, and read published history without signing in.

The partner implements the frontend and does the browser tests. The plan and task list cover the backend and coordination repositories. Share the API contract with the partner. Full Sprint 4 acceptance requires navigation, visible error messages, and the browser demonstration. [API contract](contracts/api.md).

Sprint 5 adds automatic discovery within an approved category or across an approved store. It adds logs for discovery and product retrieval. It also adds queueing, recurring collection, automated matching, and review decisions. Sprint 4 keeps the verified links, original observations, and held results for that work. [Approved sequence](../../price-crawler.md#121-sprints-simuladas-e-critérios-de-aceite), [general requirements](../../requisitos.md), [Sprint 4 obligations](../../requisitos-por-sprint.md#entregas-obrigatórias---sprint-4).

## Technical Context

| Area | Plan |
| --- | --- |
| Language and dependencies | Use Go 1.26.11 with Echo, the Mongo Go driver, Swaggo, and the existing Keycloak integration. Use Go HTTP and an HTML parser with limits for the approved source. |
| Storage | Keep standalone MongoDB 7.0.48 and its existing volume, models, and application user. Extend the schema. Give the application only the permissions that it needs. Keep the existing Keycloak accounts and PostgreSQL storage. |
| Platform | Use the modular backend and local Docker Compose services. The backend and coordination checkouts suffice for development and tests. |
| Throughput limits | Use one active API instance and one request at a time per real domain. Allow at least ten seconds between request starts or use a longer interval under the approved policy. The initial limit is 100 active offers per source. Limit the collection time to leave time for storage and the response. Limit the size of list and history pages. |
| Tests | Reuse the backend unit tests, Swagger checks, `make test-db`, and `make test-integration`. Add API-only targets for setup, build, and tests without a frontend checkout or Node. Test with repeatable fixtures and the mock-store apart from the approved live API walkthrough. |
| Baseline | The original plan used coordination revision `4d5c8c5` and backend revision `a266d5d`. Reuse the connected database, hosted authentication, roles, and private monitoring. [Sprint 2 evidence](../../docs/sprints/sprint-02.md), [Sprint 3 evidence](../002-user-access-monitoring/delivery-evidence.md). |

## Constitution Check

The pre-design and post-design reviews apply to the backend scope. Full sprint acceptance still requires browser evidence from the partner and an approved live source. The review also applies the documentation rule in Article VII. [Constitution v1.2.0](../../.specify/memory/constitution.md).

| Principle | Design and tests |
| --- | --- |
| I. Working, persistent flows | Demonstrate protected intake, real collection, and stored publication. Read the results through the anonymous API. The partner tests the browser flow against the same API. |
| II. Verification proportionate to risk | Do live and controlled API tests. Include persistence, recovery, role, and ownership cases. Record what each test proves. |
| III. Security and ownership | Keep token and monitoring ownership boundaries. Protect operator actions. Use separate public responses. Enforce source approval and request limits. |
| IV. Reproducible operation | Use Compose with the backend checkout. Document fresh setup and the upgrade with retained storage. Keep the full-stack targets for integration. |
| V. Incremental, evidence-based delivery | Record tested increments in the backend and coordination repositories. Record source approval and browser evidence as pending until the team obtains them. |
| VI. Readable and maintainable code | Keep the request, service, and repository paths easy to trace. Record the entry point, error handling, and code checks at review. Resolve findings on readability or complexity. |
| VII. Documentation and specification language | Use strict ASD-STE100 for Spec Kit prose. Use at most 20 words for an instruction and 25 for a description. Keep code blocks, file paths, and identifiers unchanged. Operate the required linter for each file or report. For analysis, use a temporary report. Correct flagged prose until the linter reports zero violations. Examine instruction lengths and prose against the standard. If the linter is unavailable, report the error and leave the result pending. |

## Project Structure

### Documentation (this feature)

| Artifact | Purpose |
| --- | --- |
| [Research](research.md) | Phase 0 decisions and source prerequisites |
| [Data model](data-model.md) | Fields, indexes, state changes, upgrade, and permissions |
| [API contract](contracts/api.md) | Public and protected endpoints, errors, and recovery |
| [Frontend handoff](contracts/ui.md) | Integration and browser acceptance for the partner |
| [Quickstart](quickstart.md) | Backend setup, upgrade, tests, and evidence |
| `tasks.md` | Backend and coordination tasks from `$speckit-tasks` |

### Source Code (repository root)

| Checkout | Planned changes |
| --- | --- |
| Coordination | Extend the schema, indexes, and role upgrade in `infra/mongodb/`. Update `scripts/db.sh`, `scripts/setup-local.sh`, `Makefile`, and `docker-compose.yaml` for API provisioning and startup. Update `tests/integration/` and the local development instructions to cover the backend tests. |
| Backend | Register catalog routes in `cmd/api/main.go` and `internal/httpapi/`. Keep intake, collection, storage, and publication in the existing Go module. Reuse `internal/identity/` and preserve `internal/monitoring/`. Generate `docs/swagger.json` again and extend `tests/integration/`. |

[Repository inventory](../../docs/repositories.md), [implemented foundation model](../../docs/data-model.md).

## Implementation Sequence

1. Add the schema and indexes. Upgrade permissions on retained volumes. Set up the controlled store and source approval procedure.
2. Deliver the public catalog, comparison, and history API with two controlled offers as the first testable backend increment. Make sure that the API starts and serves public reads with Keycloak stopped.
3. Add protected operations for products, offers, and verified links. Add collection and publication with the controlled store. After source approval and exact offer identification, add the definitive adapter and do the live walkthrough.
4. Add status and recovery by request key. Test recovery during a source pause. Test restart with retained storage. Make sure that both owners retain access and that their monitoring references stay the same.
5. Give the API contract to the partner. Do final backend tests without a frontend checkout. Link at least three increments with independent test evidence. If the partner supplies browser evidence, record the results.

## Acceptance Traceability

| Sprint 4 obligation | Backend evidence and partner dependency |
| --- | --- |
| 1. First fully functional module | SC-001. Demonstrate approved live intake, collection, storage, and anonymous reads of the catalog, comparison, and history. Do a separate controlled comparison with two offers. The partner supplies browser evidence for full acceptance. |
| 2. Persistence | SC-002. Record the IDs, approved link, and at least two observations before and after an API restart without reseeding. Make sure that an existing monitoring still points to the original product. |
| 3. Validation | SC-003. Do API tests for fields, source rules, identity, expiry, anomalies, concurrent requests, roles, and ownership. Examine the stored state. The partner tests form feedback in the integrated application. |
| 4. Error messages | SC-004. Do tests for actionable API errors, corrected input, duplicate links, and recovery by request key. The partner tests the visible messages and recovery controls. |
| 5. Navigation | SC-005. Give the partner stable resource IDs and store destinations. The partner supplies evidence for browser navigation. |
| 6. Organized commits | SC-006. Link at least three substantive development increments. Record the accepted coordination and backend SHAs and the results of the applicable checks. The combined delivery records the partner's frontend revision and evidence. |

## Assumptions and Open Decisions

The plan uses explicit collection of one offer, catalog visibility based on publication, and one Sprint 4 API instance. Sprint 4 leaves source limits across multiple workers to later design.

The Admin must approve the source before work on the definitive adapter and live collection. The approval must give the domain, exact category, URLs, permitted data use, and limits. Make sure that the sample offer matches the exact variant and package. Select an offer that can give an available observation. RoboCore remains a candidate.

If RoboCore cannot meet the criteria, select another candidate. Make sure that the new candidate meets the same criteria. [Source decision](research.md#r1-real-source-selection-and-approval).

The backend team can develop, test, and give the API to the partner independently. Keep browser outcomes pending until the partner gives dated evidence.
