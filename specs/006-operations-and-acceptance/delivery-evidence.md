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
[The API contract](contracts/api.md) gives the example. The frontend shows the
product title and the store name in the list and detail, falls back to a plain
missing-label description, and preserves both labels after a read update.

### T053 Frontend Contract Check

The frontend applies the Sprint 7 and Sprint 8 handoff contract at frontend
revision `7ad085f` (on the `0e1c87a` baseline).

- Catalog: `GET /catalog/products` uses the server-side `q`, `brand`, `store`,
  `availability`, and `sort` parameters and shows `bestPrice`,
  `eligibleOfferCount`, and `offerCount`. `GET /catalog/stores` backs the store
  filter. The product history read uses `offerId`, `from`, `to`, `store`, and
  `availability`.
- Operations: `GET /operations/catalog/dashboard` gives the four counts with
  their detail links and page controls for `domain` and `status`.
  `GET /operations/catalog/jobs` gives the paged job list with `operation`,
  `status`, and `domain` filters. The offer list uses `q`, `domain`, `status`,
  and `freshness`; the product list uses `q`; the source and review lists show
  and filter `domain`.
- The notification list and detail show the available `productTitle` and
  `storeName`, show a plain description for a missing label, and keep the labels
  across a read update.

The frontend is checked with `npm run lint` and `npm run build`.

### T054 Browser Acceptance

Recorded on 2026-12-04 on the local Compose stack. Coordination `b2ec5ff`,
backend `cdaa02f`, frontend `7ad085f`.

| Check | Result |
| --- | --- |
| Visitor catalog: server-side search, brand and store filters, availability, best-price sort, price and offer counts | Pass |
| Visitor detail: comparison, offers, and filtered price history | Pass |
| Entrepreneur alerts: list and detail show `productTitle` and the cause-offer `storeName` | Pass |
| Notification label: the cause offer differs from the tied offer and the store label matches the cause store | Pass |
| Missing-label text: an alert with a missing store reference keeps the product title and shows the missing-store description | Pass |
| Read persistence: a marked alert stays read after an API restart | Pass |

## Phase 6 Evidence (T055-T060)

Recorded on 2026-12-04. Phase 6 is User Story 4: the restricted review
observation preview and the manager and admin role check.

The restricted review detail adds an optional `observationPreview` object to
`GET /api/v1/operations/catalog/reviews/{reviewId}`. The preview reads a
bounded observation projection by `(observation_id, offer_id)` and never the
raw evidence collection. It gives the saved identity, collection time,
availability, and price with its payment condition. It omits actor
identifiers, raw evidence, and credentials. A missing observation keeps the
review accessible without a preview. A storage error returns the normal
`503 temporarily_unavailable` response. The list, order, cursors, and
decision behavior stay unchanged.

| Check | Command | Result |
| --- | --- | --- |
| Unit tests | `go test ./...` | Pass |
| Lint | `golangci-lint run ./...` | Pass, 0 issues |
| OpenAPI contract | `bash scripts/check-contract.sh` | Pass after regenerating `docs/swagger.json` |
| Integration and e2e compile | `go vet -tags=integration ./...` and `go vet -tags=integration,e2e ./...` | Pass |
| Review preview unit tests | `go test ./internal/catalog/services ./internal/httpapi -run 'TestReviewPreview\|TestReviewDetailObservationPreview\|TestCatalogOperatorRoleAuthorization'` | Pass; asserts in CI through the `unit` job |
| Review preview and role integration | `TestReviewObservationPreview`, `TestLiveOperationsReviewAuthorization` | Pass in a local `make test-integration` run; asserted in CI through `make test-integration` |
| Review preview end-to-end | `TestReviewObservationPreviewEndToEnd` | Pass in a local `make test-e2e` run; asserted in CI through `make test-e2e` |

### FR-804 Review

The team reviewed identity, collection, publication, and review rules in
`services/backend/internal/catalog/`. The preview change is read-only. It adds
one bounded observation read to the review detail. It does not change identity
matching, the publication window, the anomaly hold rule, the review decision
gate, or the audit recovery. The identity rule still requires a valid GTIN or
an exact normalized brand and model with exact variant and package agreement.
The publication rule still uses the 24-hour window and the seven-price anomaly
threshold. The review decision still records the final decision before its
public side effects. No difference required a correction.

### Sprint 8 Review Handoff

The review contract adds the optional `observationPreview` to
`GET /api/v1/operations/catalog/reviews/{reviewId}`. [The API contract](contracts/api.md)
gives the example. The handoff is a backend contract change. The frontend
integration is pending: the review screen must render the available identity,
price, availability, and collection time, omit missing fields, and keep the
review visible when the preview is absent. The frontend has no
`observationPreview` reference yet. `services/frontend` was not changed in this
phase.

### T061 Manager and Admin Acceptance

The controlled checks run in CI through `make test-integration` and
`make test-e2e`. The manager and admin browser journeys and the approved live
source walkthrough in `quickstart.md` are a manual acceptance step. Run them
on the local Compose stack with an approved live source. Record the source,
the result, and the frontend revision.

| Check | Result |
| --- | --- |
| Manager registers an offer URL and reads the resulting job | Pending manual run |
| Manager reads an identity review and an anomaly review with the observation preview | Pending manual run |
| A review with incomplete saved evidence stays accessible and shows the available fields | Pending manual run |
| Admin applies source policy and limits and starts discovery and collection | Pending manual run |
| Manager is denied admin-only source, limit, and audit actions | Pending manual run |
| Visitor, consumer, and entrepreneur are denied the operations review route | Pending manual run |
| The live source discovery and collection record the source, result, and revisions | Pending manual run |

## Open Items

- Sprint 7 results: Phase 4 backend checks pass; browser acceptance is pending.
- Sprint 8 results: Phase 5 backend, frontend, and contract checks pass,
  including the T054 visitor and entrepreneur browser journeys. Phase 6 backend
  and contract checks pass. The `observationPreview` change is a backend
  handoff; the frontend integration is pending. The manager and admin browser
  journeys and the live source walkthrough (T061) remain a manual acceptance
  step.
- Frontend revision for acceptance: `7ad085f` (on the `0e1c87a` baseline).
