---
description: "Task list for Operations and Acceptance (Sprint 7 and Sprint 8)"
---

# Tasks: Operations and Acceptance

**Input**: Design documents from `/specs/006-operations-and-acceptance/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/api.md`, `quickstart.md`

**Tests**: Required by Constitution Article II, `plan.md`, and `quickstart.md`. Cover query rules, permissions, persistence, recovery, and integration.

**Organization**: Group tasks by user story so the team builds and tests each story alone.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Runs in parallel on different files with no incomplete dependencies.
- **[Story]**: Maps the task to a user story (`US1`, `US2`, `US3`, `US4`).

## Path Conventions

- Coordination database scripts live in `infra/mongodb/`.
- Coordination integration tests live in `tests/integration/`.
- Backend Go code lives in `services/backend/`.

---

## Phase 1: Setup (Database Schemas, Indexes, and Upgrade)

**Purpose**: Prepare MongoDB validators, indexes, app role grants, and safe upgrade scripts for retained volumes.

- [x] T001 Add optional `display_title`, `display_variant`, `display_packaging`, `search`, and `pending_audit` fields in `infra/mongodb/schemas/product-identity.js`.
- [x] T002 [P] Add optional `pending_audit` field in `infra/mongodb/schemas/catalog-offer.js`.
- [x] T003 [P] Add optional `identity_evidence.title` and `identity_evidence.title_search` fields in `infra/mongodb/schemas/catalog-collection.js`.
- [x] T004 [P] Add optional `listed_at` BSON date field in `infra/mongodb/schemas/catalog-jobs.js`.
- [x] T005 [P] Add optional `pending_audit` field for source policy and request-state documents in `infra/mongodb/schemas/catalog-source.js`.
- [x] T006 [P] Create the insert-only `catalog_change_audit` validator in `infra/mongodb/schemas/catalog-change-audit.js`. Require string `_id`, actor, action, entity type, entity ID, time, and allowed `before` and `after` objects.
- [x] T007 Register `catalog_change_audit` in `infra/mongodb/init.js` and add new indexes in `infra/mongodb/indexes.js`. Add `(listed_at: -1, _id: -1)`, `(offer_id: 1, collected_at: -1, _id: -1)`, pending audit ID indexes, and a time index on `catalog_change_audit`.
- [x] T008 Update `price_crawler_application` grants in `infra/mongodb/init-app-user.js`. Give insert access to `catalog_change_audit` and minimum recovery reads. Keep policy updates and audit reads with admin.
- [x] T009 Add idempotent backfills and guarded display repair in `infra/mongodb/bootstrap.js`, `infra/mongodb/seed.js`, and `infra/mongodb/fixture-seed.js`. Backfill missing `listed_at` from `started_at` or `due_at`. Backfill missing `search` keys. Repair `Standard` to `Padrão` and `One unit` to `Uma unidade` on missing display fields. Support an optional local manifest (product ID, expected old title, new `display_title`) for retained corrupted titles. Update `search` keys and record each repair in `catalog_change_audit`.
- [x] T010 Update `infra/mongodb/verify.js`, `tests/integration/catalog-upgrade.js`, and `tests/integration/catalog-upgrade-check.js`. Record clean baseline revisions for all three repositories. Test double initialization on fresh and retained volumes. Make sure that indexes, legacy keys, links, and audit counts stay valid.

---

## Phase 2: Foundational (Shared Search, Eligibility, and Cursor Helpers)

**Purpose**: Build shared search folding, current-price eligibility, cursor binding, and readiness checks before user stories start.

**CRITICAL**: Complete Phase 2 before any user story phase.

- [X] T011 [P] Implement folded text normalization and literal search helpers in `services/backend/internal/catalog/text_search.go`. Use Unicode NFD, remove combining marks, convert to lowercase, and normalize whitespace. Keep GTIN as an exact string with leading zeros.
- [X] T012 [P] Add unit tests for folded text, accents, literal characters, and GTIN matching in `services/backend/internal/catalog/text_search_test.go`.
- [X] T013 Implement shared current-price eligibility rules in `services/backend/internal/catalog/repositories/comparison.go`. Select the latest current observation per offer by `collected_at` and `_id`. Exclude `history_only` without a current approval. Require available, non-null price, non-future time, and `< 24h` age. Break ties by lowest offer ID.
- [X] T014 Implement opaque cursor binding in `services/backend/internal/catalog/requests/page.go`. Bind route, normalized filters, sort order, product ID, and fixed `asOf` time for freshness or status queries. Keep legacy cursors valid for unchanged default queries. Reject mismatched cursors with `400 invalid_input`.
- [X] T015 [P] Add unit tests for cursor binding, legacy cursor compatibility, and `400 invalid_input` rejection in `services/backend/internal/catalog/requests/page_test.go`.
- [X] T016 Update the API readiness check for `catalog_change_audit` in `services/backend/cmd/api/main.go`.

**Checkpoint**: Database upgrade, folded search, shared current-price rules, and cursor binding are ready.

---

## Phase 3: User Story 1 - Find an offer and read price history (Priority: P1, Sprint 7) MVP

**Goal**: Give visitors full-catalog search, filters, best-price order, summary price fields, filtered history, and valid Portuguese display text.

**Independent Test**: Use offers with fresh, expired, unavailable, unpublished, and `history_only` observations plus a match beyond 2,000 products. Check search, filters, best-price order, tie-breaking, history filters, and Portuguese accents.

### Tests for User Story 1

- [X] T017 [P] [US1] Add HTML decoding tests in `services/backend/internal/catalog/services/source_adapter_test.go`. Cover UTF-8, legacy encodings, Portuguese accents, and byte limits.
- [X] T018 [P] [US1] Add product display tests in `services/backend/internal/catalog/services/products_test.go`. Cover `Padrão`, `Uma unidade`, and display fallback.
- [X] T019 [P] [US1] Add public catalog tests in `services/backend/internal/catalog/services/public_test.go`. Cover search, filters, `sort=best_price`, counts, stores, and history.
- [X] T020 [P] [US1] Add HTTP contract tests for `/catalog/products`, `/catalog/stores`, and `/catalog/products/{productId}/history` in `services/backend/internal/httpapi/catalog_public_test.go`. Cover `200`, `400 invalid_input`, `404 product_not_found`, `503 temporarily_unavailable`, `Cache-Control: no-store`, and anonymous access.
- [X] T021 [P] [US1] Add integration tests in `services/backend/tests/integration/catalog_public_test.go`. Cover >2,000 products, combined `store` and `availability`, ties, expired and `history_only` rows, and Portuguese text.

### Implementation for User Story 1

- [X] T022 [P] [US1] Add a bounded HTML decoder in `services/backend/internal/catalog/services/source_adapter.go`. Preserve valid UTF-8, decode approved legacy encodings, and keep the byte limit on API and worker paths.
- [X] T023 [P] [US1] Update product and observation models in `services/backend/internal/catalog/models/records.go` and `services/backend/internal/catalog/models/collection.go`. Add optional `DisplayTitle`, `DisplayVariant`, `DisplayPackaging`, `Search`, `Title`, and `TitleSearch` fields.
- [X] T024 [US1] Update product and observation writers in `services/backend/internal/catalog/products.go`, `services/backend/internal/catalog/repositories/products.go`, and `services/backend/internal/catalog/repositories/collection.go`. Save folded search keys and use `Padrão` and `Uma unidade` for generated display defaults. Keep normalized identity keys unchanged.
- [X] T025 [US1] Extend `services/backend/internal/catalog/repositories/public_store.go` for catalog search, filters, and sorting. Support `q`, `brand`, `store`, and `availability` (`available`, `unavailable`, `unknown`). Support `sort=title` and `sort=best_price` with no-price last. Match `store` and `availability` on the same offer. Return `bestPrice`, `eligibleOfferCount`, and `offerCount` from all public offers.
- [X] T026 [US1] Add paged `GET /catalog/stores` and filtered history queries in `services/backend/internal/catalog/repositories/public_store.go`. Sort stores by name then ID. Support `offerId`, RFC 3339 `from` (inclusive) and `to` (exclusive, `from < to`), `store`, and `availability`. Include `storeId` on history entries.
- [X] T027 [US1] Update public types, assemblers, and service in `services/backend/internal/catalog/public_types.go`, `services/backend/internal/catalog/assemblers/comparison.go`, and `services/backend/internal/catalog/services/public.go`.
- [X] T028 [US1] Update public handlers in `services/backend/internal/catalog/handlers/public.go` and register `GET /api/v1/catalog/stores` in `services/backend/internal/httpapi/catalog.go`. Enforce `limit` 1..100 (default 25), `Cache-Control: no-store`, and Swagger annotations.

**Checkpoint**: User Story 1 delivers full-catalog search, sorting, summary prices, filtered history, and Portuguese text.

---

## Phase 4: User Story 2 - Find and diagnose an operations problem (Priority: P1, Sprint 7)

**Goal**: Give operators the dashboard, filtered lists, saved jobs list, full audit coverage, and canonical logs.

**Independent Test**: Save offers, jobs, and reviews for two domains beyond one page. Check dashboard counts against linked lists, operator search, job list across sessions, audit records, and canonical JSON logs without secrets.

### Tests for User Story 2

- [ ] T029 [P] [US2] Add operator service tests in `services/backend/internal/catalog/services/operator_test.go`. Cover dashboard counts, offer and product search, and `domain` filters.
- [ ] T030 [P] [US2] Add unit tests for `listed_at` insert, retry stability, and paged job queries in `services/backend/internal/catalog/repositories/jobs_test.go`.
- [ ] T031 [P] [US2] Add `canonical_request` log tests in `services/backend/internal/httpapi/canonical_log_test.go`. Cover success, denial, error, unmatched route, and zero secrets.
- [ ] T032 [P] [US2] Add `canonical_job_attempt` log tests in `services/backend/cmd/worker/main_test.go`. Cover completed, retry, terminal failure, skipped, error, and zero secrets.
- [ ] T033 [P] [US2] Add HTTP contract and role tests in `services/backend/internal/httpapi/catalog_operator_test.go`. Cover `/operations/catalog/dashboard`, `/sources`, `/offers`, `/products`, `/jobs`, and `/reviews`.
- [ ] T034 [P] [US2] Add integration tests in `services/backend/tests/integration/catalog_lifecycle_test.go`, `services/backend/tests/integration/collection_jobs_test.go`, and `tests/integration/catalog-source-approval.sh`. Cover dashboard agreement, job retries, catalog audit recovery, policy audit recovery, and `monitoring_audit` alert rule changes.

### Implementation for User Story 2

- [ ] T035 [P] [US2] Update job models and contract in `services/backend/internal/catalog/models/jobs.go` and `services/backend/internal/catalog/jobs_contract.go` to add `listed_at` and `listedAt`.
- [ ] T036 [US2] Update `services/backend/internal/catalog/repositories/jobs.go`, `services/backend/internal/catalog/services/job_service.go`, and `services/backend/internal/catalog/services/job_view.go`. Set `listed_at` on insert and keep it on retry. List jobs by descending `listed_at` and `_id` with `domain`, `status`, and `operation` filters.
- [ ] T037 [US2] Extend `services/backend/internal/catalog/repositories/source.go`, `services/backend/internal/catalog/repositories/offers.go`, `services/backend/internal/catalog/repositories/products.go`, and `services/backend/internal/catalog/repositories/reviews.go`. Add `domain` on sources and reviews. On offers, match `q` against latest observation title, linked product title, and literal URL substring. Add `domain` and `status` (`active`, `inactive`, `paused`) on offers. Add `freshness` (`current`, `expired`) on offers and `q` on products.
- [ ] T038 [US2] Implement dashboard count queries and detail paths in `services/backend/internal/catalog/services/operator.go`. Support `domain` and `status` (`current`, `expired`, `failed`, `pending`). Return `asOf` and count entries (`freshOffers`, `expiredOffers`, `failedCollections`, `pendingReviews`) with matching API `detailPath` values.
- [ ] T039 [US2] Add dashboard and jobs handlers in `services/backend/internal/catalog/handlers/operator.go` and `services/backend/internal/catalog/handlers/jobs.go`, and register routes in `services/backend/internal/httpapi/catalog.go`. Require `manager` or `admin`, send `Cache-Control: no-store`, and add Swagger annotations.
- [ ] T040 [P] [US2] Create `catalog_change_audit` model and idempotent repository in `services/backend/internal/catalog/models/audit.go` and `services/backend/internal/catalog/repositories/change_audit.go`.
- [ ] T041 [US2] Stage `pending_audit` in `services/backend/internal/catalog/repositories/` (`products.go`, `offers.go`, `offer_intake.go`, `offer_lifecycle.go`, `reviews.go`). Flush any prior entry before the next change. Cover product creation, offer creation, links, reactivation, and review publication facts.
- [ ] T042 [US2] Add pending catalog audit recovery to the worker recovery loop in `services/backend/internal/catalog/services/recovery.go`. Clear each `pending_audit` only after its audit ID exists.
- [ ] T043 [US2] Update `infra/mongodb/configure-catalog-sources.js` to stage and flush `pending_audit` on policy changes. Cover block clears and exclude secrets or URL queries.
- [ ] T044 [P] [US2] Implement `canonical_request` JSON log middleware in `services/backend/internal/httpapi/canonical_log.go` and wire it in `services/backend/internal/httpapi/server.go`. Log `request_id`, `method`, route pattern, `status`, `duration_ms`, and safe error codes without credentials or raw bodies.
- [ ] T045 [P] [US2] Implement `canonical_job_attempt` JSON log summaries in `services/backend/internal/catalog/services/job_transport.go` and `services/backend/cmd/worker/main.go`. Log attempt ID, `operation`, actual `outcome` before RabbitMQ ack, `duration_ms`, and safe IDs without credentials or raw errors.
- [ ] T046 [US2] Regenerate OpenAPI and pass `scripts/check-contract.sh` in `services/backend/`. Publish Sprint 7 handoff examples and record the FR-708 export decision in `specs/006-operations-and-acceptance/delivery-evidence.md`.

**Checkpoint**: Sprint 7 backend delivery and frontend handoff contract are complete and tested.

---

## Phase 5: User Story 3 - Complete the visitor and entrepreneur journeys (Priority: P1, Sprint 8)

**Goal**: Add `productTitle` and `storeName` labels to notifications and check the integrated visitor and entrepreneur journeys.

**Independent Test**: Use two entrepreneur accounts and controlled observations. Check catalog flows, monitoring setup, alert labels, read persistence after restart, and `404` cross-owner denial.

### Tests for User Story 3

- [ ] T047 [P] [US3] Add label unit tests in `services/backend/internal/monitoring/services/notifications_test.go`. Cover `productTitle`, `storeName`, `causeOfferId` ties, missing-label omission, and `503` errors.
- [ ] T048 [P] [US3] Add HTTP contract tests for `productTitle` and `storeName` on `/notifications` and `/notifications/{notificationId}` in `services/backend/internal/monitoring/handlers/notifications_test.go`.
- [ ] T049 [P] [US3] Add integration tests in `services/backend/internal/monitoring/repositories/notifications_integration_test.go` and `services/backend/tests/integration/monitoring_test.go`. Cover notification labels, read persistence after restart, and cross-owner `404` denial.

### Implementation for User Story 3

- [ ] T050 [US3] Add post-pagination title and store lookups in `services/backend/internal/monitoring/repositories/notifications.go`. Run lookups after owner and visibility filters. Use display title first and resolve store from `cause_offer_id`.
- [ ] T051 [US3] Extend `services/backend/internal/monitoring/models/notification.go`, `services/backend/internal/monitoring/services/notifications.go`, `services/backend/internal/monitoring/responses/notifications.go`, `services/backend/internal/monitoring/assemblers/notifications.go`, and `services/backend/internal/monitoring/handlers/notifications.go`. Return optional `productTitle` and `storeName` while keeping cursors, order, and read updates unchanged.
- [ ] T052 [US3] Review price validity, alert delivery, recovery, and ownership rules (FR-804) in `services/backend/internal/monitoring/`. Fix any differences and record retests in `specs/006-operations-and-acceptance/delivery-evidence.md`.
- [ ] T053 [US3] Check that the integrated frontend applies the Sprint 7 and Sprint 8 handoff contract. Record the frontend revision in `specs/006-operations-and-acceptance/delivery-evidence.md`.
- [ ] T054 [US3] Run the visitor and entrepreneur browser journeys, including Sprint 6 UI fixes and missing-label text. Record evidence in `specs/006-operations-and-acceptance/delivery-evidence.md`.

**Checkpoint**: User Story 3 passes API, restart, isolation, and browser journey checks.

---

## Phase 6: User Story 4 - Complete the manager and admin journeys (Priority: P1, Sprint 8)

**Goal**: Add `observationPreview` to review details, check the role matrix, and test manager and admin journeys.

**Independent Test**: Use one approved live source for discovery and collection. Use controlled data for identity and anomaly reviews (including missing evidence) and role denials across all five roles.

### Tests for User Story 4

- [ ] T055 [P] [US4] Add `observationPreview` unit tests in `services/backend/internal/catalog/services/reviews_repair_test.go`. Cover available fields, missing observation fallback, zero raw content or credentials, and `503` errors.
- [ ] T056 [P] [US4] Add HTTP contract and role tests in `services/backend/internal/httpapi/catalog_operator_test.go` and `services/backend/internal/httpapi/authorization_test.go`. Cover `GET /operations/catalog/reviews/{reviewId}` and admin-only actions.
- [ ] T057 [P] [US4] Add integration tests in `services/backend/tests/integration/catalog_review_test.go` and `services/backend/tests/integration/authorization_test.go`. Cover review previews, incomplete evidence, and role denials across all five roles.

### Implementation for User Story 4

- [ ] T058 [US4] Add bounded observation lookup by `(observation_id, offer_id)` in `services/backend/internal/catalog/repositories/reviews.go` and `services/backend/internal/catalog/models/reviews.go`. Exclude raw evidence reads.
- [ ] T059 [US4] Add optional `observationPreview` in `services/backend/internal/catalog/services/reviews.go`, `services/backend/internal/catalog/review_contract.go`, `services/backend/internal/catalog/assemblers/reviews.go`, and `services/backend/internal/catalog/handlers/reviews.go`. Include `identity`, `collectedAt`, `availability`, and `price`. Keep missing observations accessible and omit unavailable fields.
- [ ] T060 [US4] Review identity, collection, publication, and review rules (FR-804) in `services/backend/internal/catalog/`. Fix any differences and record retests in `specs/006-operations-and-acceptance/delivery-evidence.md`.
- [ ] T061 [US4] Run manager and admin browser journeys and the approved live source walkthrough separately from controlled tests. Record results in `specs/006-operations-and-acceptance/delivery-evidence.md`.

**Checkpoint**: All four Sprint 7 and Sprint 8 user stories pass independent and integrated acceptance.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Check the final OpenAPI contract, full test suites, >2,000-product query scale, code readability, and sprint evidence.

- [ ] T062 Regenerate OpenAPI docs and run `make test-api` (unit tests, `golangci-lint`, and `scripts/check-contract.sh`) in `services/backend/`.
- [ ] T063 Run `make test-db`, `make test-integration`, and `make test-e2e` against fresh and retained databases per `specs/006-operations-and-acceptance/quickstart.md`.
- [ ] T064 Measure catalog list and history queries with a >2,000-product fixture. Check one paged query with bounded lookups and record results in `specs/006-operations-and-acceptance/delivery-evidence.md`.
- [ ] T065 Inspect changed code against Constitution Article VI (names, control flow, failure paths, lint). Record check results in `specs/006-operations-and-acceptance/delivery-evidence.md`.
- [ ] T066 Finalize `specs/006-operations-and-acceptance/delivery-evidence.md` with date, three repository revisions, test results, live source record, defects, corrections, and gaps.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies. Start immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1. Blocks all user stories.
- **Phase 3 (US1 - Sprint 7)** and **Phase 4 (US2 - Sprint 7)**: Depend on Phase 2. Both can run in parallel.
- **Phase 5 (US3 - Sprint 8)** and **Phase 6 (US4 - Sprint 8)**: Depend on Phase 2 for backend work. Browser acceptance depends on Sprint 7 frontend handoff integration.
- **Phase 7 (Polish)**: Depends on all user stories.

### User Story Dependencies

- **US1 (P1, Sprint 7)**: Starts after Phase 2. No dependency on US2, US3, or US4.
- **US2 (P1, Sprint 7)**: Starts after Phase 2. Shares current-price eligibility from Phase 2 with US1.
- **US3 (P1, Sprint 8)**: Backend starts after Phase 2. Browser acceptance needs integrated frontend.
- **US4 (P1, Sprint 8)**: Backend starts after Phase 2. Browser acceptance needs integrated frontend and approved live source.

### Within Each User Story

- Write tests first and check that they fail before implementation.
- Update models before repositories.
- Update repositories before services.
- Update services before handlers and routes.

---

## Parallel Examples

### Phase 1 Setup

```text
T002 infra/mongodb/schemas/catalog-offer.js
T003 infra/mongodb/schemas/catalog-collection.js
T004 infra/mongodb/schemas/catalog-jobs.js
T005 infra/mongodb/schemas/catalog-source.js
T006 infra/mongodb/schemas/catalog-change-audit.js
```

### User Story 1 (Sprint 7)

```text
T017 services/backend/internal/catalog/services/source_adapter_test.go
T018 services/backend/internal/catalog/services/products_test.go
T019 services/backend/internal/catalog/services/public_test.go
T020 services/backend/internal/httpapi/catalog_public_test.go
T022 services/backend/internal/catalog/services/source_adapter.go
T023 services/backend/internal/catalog/models/records.go + collection.go
```

### User Story 2 (Sprint 7)

```text
T029 services/backend/internal/catalog/services/operator_test.go
T030 services/backend/internal/catalog/repositories/jobs_test.go
T031 services/backend/internal/httpapi/canonical_log_test.go
T032 services/backend/cmd/worker/main_test.go
T044 services/backend/internal/httpapi/canonical_log.go
T045 services/backend/internal/catalog/services/job_transport.go
```

---

## Implementation Strategy

### MVP First (Sprint 7 - User Story 1)

1. Complete Phase 1 (Setup) and Phase 2 (Foundational).
2. Complete Phase 3 (US1).
3. Check US1 independently against `quickstart.md` catalog and history scenarios.

### Incremental Delivery

1. Deliver Phase 1 + Phase 2 + Phase 3 (US1) + Phase 4 (US2) for Sprint 7 backend handoff.
2. Hand off OpenAPI and response examples to the frontend team.
3. Deliver Phase 5 (US3) and Phase 6 (US4) backend additions for Sprint 8.
4. Run integrated browser journeys, live source walkthrough, and Phase 7 final checks.

---

## Notes

- Tasks with `[P]` touch different files and have no incomplete dependencies.
- Keep `services/backend/` changes in the backend repository and `infra/mongodb/` changes in the coordination repository.
- Stop the API, worker, and scheduler before running retained-data backfills.
- Record live source results separately from controlled test results.
