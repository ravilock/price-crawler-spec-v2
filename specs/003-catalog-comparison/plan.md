# Implementation Plan — Sprint 4 Catalog and Comparison

**Feature** `003-catalog-comparison` · **Checkout branch** `main` · **Updated** 2026-11-28

**Input** [Sprint 4 specification](spec.md)

## Summary

Implement the **backend and supporting coordination infrastructure** for the first module. A manager or admin can use the API to register an offer URL in an approved store category, verify its canonical product link, and request a bounded live collection. MongoDB retains validated observations and separate publication decisions. Public API consumers can browse the catalog, compare eligible offers and read published history without signing in.

The project partner owns frontend implementation and browser verification. This plan and its downstream task list cover the backend and coordination repositories. The [API contract](contracts/api.md) is the handoff. The project-level Sprint 4 criteria for navigation, visible errors and the integrated browser demonstration still apply to the combined delivery.

Sprint 5 delivers the second module, collection and operational review. It adds automatic store discovery, queueing, recurring scheduling, automated matching and review decisions. Sprint 4 preserves verified links, original observations and held outcomes for that work. [Approved sequence](../../price-crawler.md#121-sprints-simuladas-e-critérios-de-aceite), [general requirements](../../requisitos.md), [Sprint 4 obligations](../../requisitos-por-sprint.md#entregas-obrigatórias---sprint-4).

## Technical Context

| Area | Plan |
| --- | --- |
| Language and dependencies | Go 1.26.11 with the existing Echo, Mongo Go driver, Swaggo and Keycloak integration. Use Go HTTP and a bounded HTML parser for the approved source. |
| Storage | Keep standalone MongoDB 7.0.48 and the existing volume, models and application user. Extend the schema and grant only needed actions. Keep the existing Keycloak accounts and PostgreSQL storage. |
| Platform | Modular backend and local Docker Compose services. The independent backend and coordination checkouts are sufficient for development and verification. |
| Throughput constraints | One active API instance, one in-flight request per real domain, approved spacing with a ten-second floor and an initial cap of 100 active offers per source. Bound fetch time and leave room for persistence and response. Use bounded list and history pages. |
| Verification | Reuse backend unit and Swagger checks, `make test-db` and `make test-integration`. Provide API-only setup, build and test targets so verification works without frontend checkout or Node tooling. Exercise deterministic fixtures and mock-store separately from the approved live API run. |
| Baseline | Coordination `4d5c8c5` and backend `a266d5d` were inspected for the original plan. Reuse the connected database, hosted auth, roles and private monitoring. [Sprint 2 evidence](../../docs/sprints/sprint-02.md), [Sprint 3 evidence](../002-user-access-monitoring/delivery-evidence.md). |

## Constitution Check

The pre-design and post-design checks pass for the backend workstream. Full sprint acceptance depends on the partner's integrated browser evidence and the approved live source.

| Principle | Design and verification |
| --- | --- |
| I. Working, persistent flows | Verify authenticated intake through real collection and durable publication to anonymous API reads. The partner verifies the browser flow against those endpoints. |
| II. Verification proportionate to risk | Run live and controlled API scenarios, persistence and recovery checks, and role and owner regressions. Record each outcome at its actual verification level. |
| III. Security and ownership | Preserve token and monitoring ownership boundaries. Protect operator actions, use distinct public responses and enforce source approval and request limits. |
| IV. Reproducible operation | Use Compose with the backend checkout alone and document both fresh setup and an additive upgrade of retained storage. Keep existing full-stack targets for integration. |
| V. Incremental delivery | Record verified backend and coordination increments throughout development. Keep unresolved source and partner acceptance visible. |
| VI. Readability and maintainability | Keep the request, service and repository paths traceable. At review, point to the entry point and failure handling, record changed-code checks and resolve material readability or complexity findings. |

[Constitution v1.1.0](../../.specify/memory/constitution.md)

## Project Structure

### Documentation (this feature)

| Artifact | Purpose |
| --- | --- |
| [Research](research.md) | Phase 0 decisions and source prerequisites |
| [Data model](data-model.md) | Fields, indexes, state transitions, migration and grants |
| [API contract](contracts/api.md) | Public and protected endpoints, errors and request recovery |
| [Frontend handoff](contracts/ui.md) | Partner-owned integration and browser acceptance |
| [Quickstart](quickstart.md) | Backend-only setup, upgrade, validation and evidence |
| `tasks.md` | Next-phase artifact generated by `$speckit-tasks` for backend and coordination implementation only |

### Source Code (repository root)

| Checkout | Planned integration points |
| --- | --- |
| Coordination | Extend `infra/mongodb/` schema, indexes and role upgrade. Update `scripts/db.sh`, `scripts/setup-local.sh`, `Makefile`, `docker-compose.yaml`, `tests/integration/` and local development instructions where API provisioning, startup and integration verification require it. |
| Backend | Register catalog routes in `cmd/api/main.go` and `internal/httpapi/`. Keep catalog intake, collection, storage and publication in the existing Go module. Reuse `internal/identity/`, preserve `internal/monitoring/`, regenerate `docs/swagger.json` and extend `tests/integration/`. |

[Repository inventory](../../docs/repositories.md), [implemented foundation model](../../docs/data-model.md).

## Implementation Sequence

1. **Compatible persistence and protected intake.** Add schema and indexes, upgrade grants on retained volumes, and expose role-checked product, offer and verified-link operations. Verify both owners' existing access and unchanged references.
2. **Collection and publication.** Connect source policy, parsing, request identity and durable recovery. Verify with the controlled HTTP source. Add the definitive live adapter after the Admin approval and exact sample identity checks.
3. **Public catalog API and handoff.** Finish comparison and history responses, stable errors and recovery status. Verify public reads during a Keycloak outage and document the contract for the partner.
4. **Backend verification and delivery evidence.** Run API rehearsals without a frontend checkout. Link at least three substantive, independently verifiable development increments. Record the partner's integrated browser evidence when available.

## Acceptance Traceability

| Sprint 4 obligation | Backend evidence and partner dependency |
| --- | --- |
| 1. First fully functional module | SC-001. Prove approved live intake, collection, persistence and anonymous catalog, comparison and history reads through the API. Also run a controlled two-offer comparison. The complete module sign-off requires the partner's corresponding browser evidence. |
| 2. Persistence | SC-002. Record identifiers, approved link and at least two observations before and after an API stack restart without reseeding. Verify that an existing monitoring still refers to the original product. |
| 3. Validation | SC-003. Exercise field, source, identity, expiry, anomaly, concurrency, role and ownership cases by API and inspect durable state. The partner verifies form feedback in the integrated UI. |
| 4. Error messages | SC-004. Verify actionable API error details, corrected input, duplicate links and recovery by request key. The partner verifies that the displayed messages and recovery controls work. |
| 5. Navigation | SC-005. Provide stable resource IDs and store destinations. Track the browser navigation demonstration as partner-owned integrated evidence. |
| 6. Organized commits | SC-006. Link at least three substantive development increments and record the accepted coordination and backend SHAs with applicable checks. The combined delivery records the partner's frontend acceptance revision and evidence. |

## Assumptions and Open Decisions

- Planning adopts explicit single-offer collection, publication-based catalog visibility and a single Sprint 4 API instance. Multi-worker source budgeting belongs to later design.
- **Open before the definitive adapter and live collection.** The Admin must select and approve the domain, exact category, URLs, data-use scope and limits. Verify the sample offer's exact variant and package and select an offer that can provide an available observation. RoboCore remains a candidate. [Source decision](research.md#r1-real-source-selection-and-approval)
- **Partner dependency.** Track the integrated browser outcomes as pending until the partner supplies dated evidence. The backend can be developed, verified and handed off independently.
