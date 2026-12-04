# Delivery Evidence for Operations and Acceptance

This file records the tested revisions and results. Complete it during Sprint 7 and Sprint 8 acceptance. Final consolidation happens in T066.

## Baseline Revisions

Recorded on 2026-12-04 before Sprint 7 and Sprint 8 implementation.

| Repository | Baseline revision | Branch |
| --- | --- | --- |
| Coordination (`ravilock/price-crawler-spec-v2`) | `7f1e4cc` | `main` |
| Backend (`ravilock/price-crawler-v2-backend`) | `268e012` | `main` |
| Frontend (`ravilock/price-crawler-v2-frontend`) | `0e1c87a` | `main` |

The baseline revision is the last commit before the feature work. Update this table with the final tested revisions during acceptance.

## Phase 1 Evidence (T001-T010)

Task T010 requires a clean baseline revision record. The table above gives that record.

The database lifecycle test in `tests/integration/db-lifecycle.sh` covers the Phase 1 work. Run it with `make test-db`.

| Check | Result |
| --- | --- |
| Fresh and retained double initialization | Pass |
| New validators accept legacy records | Pass |
| Five new indexes exist | Pass |
| Legacy keys and links stay valid | Pass |
| Catalog backfill records one audit per repair | Pass |
| A repeat init and seed keeps the audit count | Pass |

## Phase 4 Evidence (T029-T046)

Recorded on 2026-12-04. Phase 4 is User Story 2: the operations dashboard, the
offer, product, and job lists, catalog change audit coverage, and canonical
request and worker logs.

| Check | Command | Result |
| --- | --- | --- |
| Unit tests | `go test ./...` | Pass |
| Lint | `golangci-lint run ./...` | Pass, 0 issues |
| OpenAPI contract | `bash scripts/check-contract.sh` | Pass |
| Integration and e2e compile | `go vet -tags=integration ./...` and `go vet -tags=integration,e2e ./...` | Pass |
| Dashboard and audit stack | `TestCatalogDashboardAgreement`, `TestCatalogChangeAuditRecovery`, `TestJobListOrderAndFilters`, `TestOfferSearchMatchesObservationTitleAndURL`, `TestOfferCursorPagination` | Runs in CI through `make test-integration` |
| Policy audit recovery | `tests/integration/catalog-source-approval.sh` | Runs in CI through `make test-integration` |
| Live dashboard and jobs | `TestOperationsDashboardEndToEnd` | Runs in CI through `make test-e2e` |

### FR-708 Export Decision

The MVP uses in-app queries and reports. The team excludes PDF, XLSX, and CSV
export from the MVP. The dashboard and the offer, product, job, and review lists
give the operations reads that the workflows need. The decision is final for
Sprint 7. See [FR-708](spec.md).

### Sprint 7 Handoff

The OpenAPI contract adds `GET /api/v1/operations/catalog/dashboard` and
`GET /api/v1/operations/catalog/jobs`. It adds `q`, `domain`, `status`, and
`freshness` to the offer list, `q` to the product list, `domain` to each source,
and `domain` to the review list. Response examples are in
[contracts/api.md](contracts/api.md).

## Phase 5 Evidence (T047-T052)

Recorded on 2026-12-04. Phase 5 is User Story 3: the notification product and
store labels, with the visitor and entrepreneur journey review.

The notification list and detail responses add optional `productTitle` and
`storeName`. The service resolves the labels after the owner and visibility
filters, so a label never widens the result set. The product title uses the
display title first and falls back to the normalized title. The store name
resolves from the source of `causeOfferId`, which can differ from the tied best
offers. An absent or blank reference omits only its label. A label lookup error
returns the normal storage error, so the handler returns
`503 temporarily_unavailable`. A read update keeps its existing response and
state.

| Check | Command | Result |
| --- | --- | --- |
| Unit tests | `go test ./...` | Pass |
| Lint | `golangci-lint run ./...` | Pass, 0 issues |
| OpenAPI contract | `bash scripts/check-contract.sh` | Pass after regenerating `docs/swagger.json` |
| Notification label unit tests | `go test ./internal/monitoring/services ./internal/monitoring/handlers -run '^TestNotification'` | Asserts in CI through the `unit` job |
| Repository labels and store restart | `TestNotificationLabelLookups`, `TestMarkReadSurvivesStoreRestart` | Asserts in CI through `make test-integration` |
| Host labels, ownership, and reads | `TestLiveNotificationLabels`, `TestLiveMonitorings` | Asserts in CI through `make test-integration` |
| End-to-end labels, restart, ownership | `TestControlledStackEndToEndCollection` | Asserts in CI through `make test-e2e` |

### FR-804 Review

The team reviewed price validity, alert delivery, recovery, and ownership in
`services/backend/internal/monitoring/`. The label change reads each page after
the owner and visibility filters. It does not change cursors, order, read
updates, delivery, or recovery. The existing monitoring service, repository, and
end-to-end suites still cover alert delivery, restart recovery, and cross-owner
isolation. No difference required a correction.

### Sprint 8 Notification Handoff

The notification contract adds optional `productTitle` and `storeName` to
`GET /api/v1/notifications` and `GET /api/v1/notifications/{notificationId}`.
[The API contract](contracts/api.md) gives the example. The integrated frontend
revision is `0e1c87a`; it does not yet read the two labels. T053 and T054 remain
open.

## Open Items

- Sprint 7 results: Phase 4 backend checks pass; browser acceptance is pending.
- Sprint 8 results: Phase 5 backend checks pass; T053 frontend labels and T054 browser journeys are pending.
- Frontend revision for acceptance: `0e1c87a`; notification labels are not yet applied.
