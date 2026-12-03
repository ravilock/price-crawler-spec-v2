# Sprint 5 Delivery Evidence

The Sprint 5 team must record actual results in this file. The coordination baseline is `7c58f51`. The agreed Sprint 4 backend baseline is `5776d65d4f47b0099a99cd45c3884a2469994b90`. It includes the catalog changes. Sprint 4 results remain in the baseline record. [Sprint 4 evidence](../003-catalog-comparison/delivery-evidence.md).

| Criterion | Evidence to record | Result |
| --- | --- | --- |
| SC-001 | Controlled discovery in both modes, the separate approved live walkthrough, the browser flow, and all three revisions | Pending |
| SC-002 | Create, read, and update through the module, retained data after restart, and zero duplicate observations | Pending |
| SC-003 | Approval reference, prior rule, new rule, reason, and test result | Pending |
| SC-004 | Tests for main flows, persistence, roles, ownership, validation, faults, public reads, privacy, and browser use | Pending |
| SC-005 | Defects, causes, fixes, retests, and open actions | Pending |

## Rules and tests

The [specification](spec.md#baseline-and-rule-changes) gives approved rule changes and their reasons. Add the reference for each later approval. Record the date, environment, command or steps, expected result, actual result, revision, and evidence location for each test.

### Approved decisions

The user selected these rules in the Sprint 5 decision reviews. The approval covers the rules. Implementation results stay pending.

| Rule | Prior behavior or open case | Approved behavior | Reason | Evidence |
| --- | --- | --- | --- | --- |
| Store responses | Sprint 4 paused on HTTP 429 and on HTTP 503 with `Retry-After`. | Retry temporary errors under FR-006. Pause for HTTP 403, CAPTCHA, an explicit block, or a stricter source policy. | Temporary errors can clear after the required wait. Blocks require Admin review. | Pending. T018 and T022. |
| Lower offer limit | The Sprint 5 draft gave no rule for a lower limit with too many active offers. | Apply the new limit immediately. Keep existing offers active. Deny registrations and reactivations at or above the new limit. | The limit controls admission and preserves collection for existing active offers. | Pending. T013 and T015. |
| Scheduling and recovery | The prior design used an internal Go timer and scanned at startup. | Use two cron commands on five-minute boundaries. Use one shared queue with two routing keys. Recover saved jobs in the worker every ten seconds. | Compose and Kubernetes can use the same commands. Retries do not wait for cron. | Pending. T018 through T021. |

## Defects and retests

Defect review stays pending. For each defect, record the affected criterion, reproduction, cause, fix revision, and retest result. If a defect stays open, record the owner and next action.

## Refactor results

On 2026-12-02, the backend checkout used baseline `5776d65d4f47b0099a99cd45c3884a2469994b90`. Backend revision `35fba10` contains the refactor.
The `make test-api` command passed from the coordination checkout. It operated Go tests, lint, and the Swagger check.
The `make test-integration` command passed in a disposable Docker stack. It covered the database, access, catalog, and recovery cases.
The `make generate-mocks` command used Mockery `v2.53.2` in the backend checkout. Two operations produced identical file hashes.
Backend revision `35fba10` contains the generated mocks and the refactor.

## Setup results

On 2026-12-02, the API, worker, and cron images built with Trixie image tags. The worker image uses user `65532:65532`.
The frontend image also built with image tags. Frontend revision `d19399f` contains the image change.
The broker passed readiness and authentication tests in a disposable Docker stack. The cron image contains two five-minute UTC entries.
The controlled store tests passed, including the race test. They cover category and store listings, offer changes, faults, request counts, and control access.
The full integration test passed after the image and store changes. One earlier stack startup failed, but its output was truncated. The repeated test passed.
The worker scaffold from setup now has the Phase 4 job transport, scans, and dispatch. The earlier "worker remains a scaffold" note applied before T019 through T021; see the collection job results below.

## Collection job results

Phase 4 (US2, T018 through T023) adds the durable collection path.

The backend adds these files. `services/job_transport.go` owns the durable `crawler.jobs` exchange, the `crawler.work` queue, both routing keys, mandatory routing, publisher confirmation, and recovery dispatch. `services/scheduler.go` runs the one-shot `scan-discovery` and `scan-offers` commands over bounded due batches. `services/job_failures.go` holds the FR-006 retry budget and the FR-007 pause rules. `services/collection.go` holds the worker dispatch. `handlers/jobs.go` holds the manual job, status, and reactivation routes.

`cmd/worker/main.go` runs the long worker and both scan commands. `cmd/api/main.go` bridges the legacy collection routes through the same intent path. It also publishes manual jobs when the broker is present.

The additive storage change extends the strict validation for three collections. `discovery_schedules` accepts `approval_id` and `updated_at`. `catalog_jobs` accepts `reason`, `redirect_url`, `collected_at`, `started_at`, and `request_count`. `catalog_offers` accepts `paused`, `last_failed_cycle`, `last_reactivation_reason`, and `reactivated_at`. The offer failure count uses the existing `failed_cycles` field.

The due time advances only forward from a durable cycle start. A scan excludes offers and sources that already have an open cycle, so open jobs cannot fill the bounded batch. An offer with no due time or cycle is due immediately; a closed cycle uses its latest start plus six hours. The FR-006 retry budget counts only store requests, so admission deferrals and redirects do not exhaust it, and every worker claim uses a unique token. The API job routes use typed request binders and a typed reactivation result.

On 2026-12-02 the backend checkout passed `go build`, `go vet`, `go vet -tags=integration`, `go test`, and `golangci-lint`. `scripts/check-contract.sh` regenerated `docs/swagger.json` and validated it against OpenAPI 2.0. The OpenAPI lists the three new job routes.

`tests/integration/collection_jobs_test.go` covers the collection path. It covers both scan commands and both routing keys. It covers first retrieval, six-hour refresh, coalescing, and redelivery. It covers the retry budget and retry times for HTTP 429 and 503. It covers the `Retry-After` header, HTTP 403 pause, and operator clearance. It covers the five-failure pause and a stricter policy before store access. It covers broker outage, recovery, stale claims, interrupted writes, future retries, and invalid messages. It covers the legacy-route bridge and the HTTP contract and roles. Unit tests in `services/job_failures_test.go` cover the classification, the retry budget, and the job view.

Integration result: on 2026-12-02 `make test-integration` passed in a disposable Docker stack (exit 0). It ran the host suite in `tests/integration` (128.7s) and the service tests in `internal/catalog/services` (1.1s). The `make test-api` command also passed (exit 0) with unit tests, `golangci-lint` (0 issues), and the OpenAPI contract check. The controlled store, the broker image, and the retained-volume tests also passed.

## Review results

Phase 5 (US3, T024 through T029) adds two reviews. An identity review examines the offered
product identity. An anomaly review examines a suspect price.

The backend adds these files. `internal/catalog/models/reviews.go` holds the review records.
`internal/catalog/review_contract.go` holds the API types.
`internal/catalog/repositories/reviews.go` reads and writes the review storage.
`internal/catalog/services/offers.go` matches identity. `internal/catalog/services/reviews.go`
applies the review rules.

The backend also extends these files. `internal/catalog/handlers/reviews.go` holds the routes.
`internal/catalog/repositories/public_store.go` and
`internal/catalog/repositories/publication.go` apply the public rule.
`internal/catalog/services/collection.go` opens a review for a saved observation. The
controlled and RoboCore adapters read variant and package facts.

A pending review saves an observation and a match target. The match target is the identity or
the price that needs a decision. The first manual decision is immutable. The review stores the
actor, the time, the before and after audit values, and the original collection time.

An identity approval stores the current approved link with exact variant and package evidence.
An anomaly approval applies the FR-010 threshold. A public result uses a published decision or
a held decision with an approved review that still applies. An expired approval records the
decision without a current publication.

The coordination repo adds `infra/mongodb/schemas/catalog-review.js` with `catalog_reviews` and
`catalog_review_audit`. It adds the related indexes and the exact Sprint 5 grants. It adds the
schema tests in `tests/integration/catalog-schema.js` and
`tests/integration/catalog-role-check.js`.

`services/backend/tests/integration/catalog_review_test.go` covers exact identity, variant and
package conflicts, and insufficient evidence. It covers anomaly approval and rejection, expiry,
an older approval, lowest-price ties, and public privacy.
`internal/catalog/services/offers_test.go` covers the identity rules.
`internal/catalog/services/collection_test.go` keeps the anomaly threshold cases.

Review findings and fixes:

- The worker attaches the review service. Scheduled and manual cycles open reviews.
- The review decision is recorded before any public-data write. A competing decision cannot
  apply side effects after the review closes.
- An identity approval applies the FR-010 anomaly rule. A suspect price stays held and opens an
  anomaly review.
- The decision path binds a typed request and converts it to the service input. The repository
  returns records. The service assembles the response page.
- A failed review write leaves the cycle open, so recovery saves the review from the observation.
- The audit uses the review ID and an insert-only write. It needs no update grant. A repeated
  decision repairs a missing audit, and a saved audit never changes.
- Each review keeps a `pending` snapshot of its original reason, product candidate, and
  collection time. The audit records the saved decision actor and time and the exact pending
  before state. A repaired audit still shows the original change.

Test results on 2026-12-03 (`main`):

- `make test-db` passed the schema, role, upgrade, and retained-volume lifecycle. It made sure
  that `catalog_reviews` and `catalog_review_audit` exist.
- `make test-integration` passed in a disposable Docker stack. It ran the backend suite
  (`go test -tags=integration ./tests/integration`, 125.5s) and the catalog service tests (1.0s).
- `make test-api` passed `go test ./...`, `golangci-lint` (0 issues), and the OpenAPI contract
  test. The OpenAPI lists the three review routes.

## Handoff

The backend gives the partner the OpenAPI and [API handoff](contracts/api.md). The partner supplies the frontend revision and browser evidence. The team records the code review order and Article VI results. Record the agreed backend baseline and the refactor regression results. Record the result of the second mock generation. The [validation guide](quickstart.md) gives the steps for each evidence source.
