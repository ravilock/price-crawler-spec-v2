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
The worker remains a scaffold. T019 through T021 will add job transport, scans, and worker dispatch.

## Handoff

The backend gives the partner the OpenAPI and [API handoff](contracts/api.md). The partner supplies the frontend revision and browser evidence. The team records the code review order and Article VI results. Record the agreed backend baseline and the refactor regression results. Record the result of the second mock generation. The [validation guide](quickstart.md) gives the steps for each evidence source.
