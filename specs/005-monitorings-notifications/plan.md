# Implementation Plan for Monitorings and Notifications

**Branch**: `005-monitorings-notifications` | **Date**: 2026-12-03 | **Spec**: [spec.md](spec.md)

## Summary

Extend the existing Go backend and MongoDB data layer to complete the monitorings and notifications module for Sprint 6. Keep the Sprint 3 monitoring CRUD and Sprint 5 collection and review flow intact. Add immutable alert rules over the lowest valid price and persisted internal notifications with read state. Add private interest groups, audit records, and a durable trigger from valid publications and approved anomalies. UI and navigation work stay deferred to the frontend. The specification records that the team received no pre-banca feedback.

## Technical Context

| Area | Design |
| --- | --- |
| Language and runtime | Go 1.26, Echo v5, Swaggo OpenAPI, and Keycloak OIDC |
| Storage | MongoDB 7 with strict JSON Schema validation and additive role upgrade |
| Transport | RabbitMQ AMQP 0-9-1 on existing `crawler.jobs` exchange and `crawler.work` queue |
| Deployment | Docker Compose with API, worker, cron, MongoDB, RabbitMQ, and Keycloak. The integration runner starts the controlled store on the host. |
| Testing | Go unit tests with controlled clock, HTTP contract tests, and Docker Compose integration tests |
| Scope | Backend, data layer, and API contract only. Frontend UI and navigation stay deferred. |
| Constraints | Strict owner isolation (`entrepreneur` role), integer BRL cents, zero duplicate alerts on reprocessing |

## Constitution Check

| Article | Before design | After design |
| --- | --- | --- |
| I. Working, Persistent Flows | Require real end-to-end persistence and module integration. | Durable publication events connect Sprint 5 publications and anomaly approvals to rules and persisted notifications. |
| II. Verification Proportionate to Risk | Require automated tests for rules, ownership, persistence, and failures. | Quickstart covers cooldown, continuity gaps, ties, late events, crash recovery, ownership, and restart persistence. |
| III. Security and Ownership | Enforce identity, roles, and owner isolation on every protected route. | All personal routes require `entrepreneur`, derive owner from profile, and return `404` on cross-owner access. |
| IV. Reproducible Operation | Keep local Docker Compose setup and updated OpenAPI contract. | Additive MongoDB init scripts, role upgrade, and Swaggo contract keep local operation reproducible. |
| V. Incremental Delivery | Keep work within the Sprint 6 backend scope. | Sprint 6 includes `unreadOnly` for notifications. Sprint 7 covers dashboards, reports, catalog search, and filters for queries, reports, or dashboards. The frontend phase covers UI and navigation. |
| VI. Readable and Maintainable Code | Keep direct control flow and match backend standards. | Follows `internal/monitoring` package layout (`handlers`, `requests`, `services`, `repositories`, `models`, `responses`, `assemblers`). |
| VII. Specification Language | Apply strict ASD-STE100. Operate `ste_lint.py`. | Examine each instruction against the 20-word limit. Record the linter results for each changed document. |

## Project Structure

### Documentation (this feature)

```text
specs/005-monitorings-notifications/
├── spec.md              # Feature specification
├── plan.md              # This file
├── research.md          # Phase 0 design decisions
├── data-model.md        # Phase 1 collections, indexes, and state rules
├── quickstart.md        # Phase 1 validation guide
├── contracts/
│   └── api.md           # Phase 1 API contract for the deferred frontend
└── checklists/
    └── requirements.md  # Specification quality checklist
```

### Source Code (repository paths)

```text
infra/mongodb/
├── schemas/
│   └── monitoring-alerts.js     # New schemas for rules, notifications, events, groups, audit
├── init.js                      # Register new collections
├── indexes.js                   # Register new indexes
└── init-app-user.js             # Upgrade price_crawler_application grants from Sprint 5

services/backend/
├── cmd/
│   ├── api/main.go              # Wire rule, notification, group handlers, and publication trigger
│   └── worker/main.go           # Subscribe to publication.alert and recover pending alert events
├── internal/
│   ├── catalog/services/
│   │   ├── collection.go        # Enqueue alert_publication_events on valid publication
│   │   ├── collection_service.go# Enqueue alert_publication_events on legacy valid publication
│   │   ├── job_transport.go     # Bind routing key publication.alert to crawler.work
│   │   └── reviews.go           # Enqueue alert_publication_events on approved publication
│   ├── httpapi/
│   │   └── monitoring.go        # Register rule, notification, and interest-group endpoints
│   └── monitoring/
│       ├── errors.go            # Add validation and group duplicate errors
│       ├── models/              # Rule, Notification, PublicationEvent, Group, GroupItem, Audit
│       ├── repositories/        # MongoDB stores for rules, notifications, events, groups, audit
│       ├── services/            # RuleService, Evaluator, DeliveryChannel, NotificationService, GroupService
│       ├── requests/            # Typed Echo v5 request structs and validation
│       ├── responses/           # JSON response structs for Swaggo
│       ├── assemblers/          # Model-to-response assemblers
│       └── handlers/            # Rules, notifications, and interest-group handlers
└── docs/
    └── swagger.json             # Regenerated OpenAPI specification
```

**Structure Decision**: Reuse the existing single Go backend module and coordination MongoDB scripts. Keep all personal monitoring, rule, notification, and group logic inside `internal/monitoring`. Connect `internal/catalog/services` to `internal/monitoring` through a narrow `PublicationEventRecorder` interface wired in `cmd/api` and `cmd/worker`.

## Phase 0 and Phase 1 Design Summary

1. **Data layer**: Add six collections. Add optional `period_started_at`, `lifecycle_version`, `deleting`, and `committed_notification_ids` on `monitorings`. Add indexes on `offer_publications` and `catalog_reviews`. Apply strict schemas, unique idempotency indexes (including `monitoring_audit.event_key`), and an additive role migration. See [data-model.md](data-model.md).
2. **Monitoring lifecycle and audit recovery**. Use `monitorings` as the authority for `active`, `deleting`, `period_started_at`, `lifecycle_version`, and `committed_notification_ids`. Commit each notification through the rule and monitoring conditions in [data-model.md](data-model.md). Use notification visibility or a saved commit ID as proof of a completed commit. Clear the matching pending notification during recovery. Keep the `deleting` record until all committed notifications are visible and the service stops all rules. Save each rule deletion and its pending audit entry in one update. Append pending audit entries on rules, groups, and items.
3. **Rule evaluation engine**: Implement `Evaluator` in `internal/monitoring/services` with a clock interface and full-tuple point-in-time queries using strict `< 24h` expiry matching `public.go`. Set `initial_eval_pending = true` only for active monitorings and clear it on reactivation. If initial evaluation stops early, reconstruct `S(rule.created_at)` before any later event. Sort tied offers ascending and pick the first as `cause_offer_id` on rule creation. Track product-level `eligible_until`, clear cooldown on reactivation, and persist through a `DeliveryChannel` interface.
4. **Publication trigger and recovery**. Wire `PublicationEventRecorder` in the API and worker. Exclude `history_only` observations from event recording and the eligible price set. Use the time of the decision that publishes the observation as `visible_at`. Keep `offer_publications` insert-only. Scan direct publications and current approvals every ten seconds from the earliest live rule `period_started_at`. Reconcile the product before the worker claims its next event. Recover staged notifications, `deleting: true` monitorings, `initial_eval_pending` rules, and `pending_audits` entries.
5. **API and OpenAPI**. Add entrepreneur-only, owner-scoped routes for rules, notifications, and interest groups in `internal/httpapi/monitoring.go`. Include mixed-ID batch reads and `unreadOnly`. Sort notifications and page cursors by event time and notification ID in descending order. Regenerate Swagger. Record the API handoff in [contracts/api.md](contracts/api.md).
6. **Validation**. Use [quickstart.md](quickstart.md) for the test commands and acceptance scenarios. Add `go test -count=1 -v -tags=integration ./internal/monitoring/services` to the host integration suite in `tests/integration/stack-lifecycle.sh`. Make sure that the runner reports results for the publication and recovery tests. Use the controlled store and workers in `make test-e2e` for the full collection flow.

## Complexity Tracking

This design requires zero constitutional exceptions. Reusing `internal/monitoring`, `PublicStore`, and `JobTransport` avoids extra services and keeps failure recovery traceable.
