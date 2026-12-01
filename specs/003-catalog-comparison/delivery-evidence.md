# Delivery evidence

The coordination baseline is `e8f54099a51d08220f034a85eaaf4266a787ad75`.
The backend baseline is `a266d5dd4db9e66e8fdc514b80ac6d8d80f276c0`.
The backend unit tests cover identity, HTTP handlers, and monitoring operations.
The backend integration tests cover authentication, profiles, monitoring, retained data, and catalog behavior.
The catalog routes, public reads, controlled collection, and the live source are complete.
The partner must supply browser evidence.

## Phase 2

The database lifecycle test passed in a disposable Docker project.
It covered retained records, role upgrades, catalog validators, and rejected index changes.
The source approval tests passed in a separate disposable stack.
They covered missing approval, scope differences, access denial, and block clearance.
The backend unit tests, integration tests, lint, and Swagger validation passed.
At Phase 2, the catalog routes and live source adapter remained pending.

## Phase 3

The controlled public journey passed on 2026-11-30.
The coordination baseline is `57e8f60` and the backend baseline is `e8f0732`.
The test used a disposable Docker project and controlled records.
It covered ties, variants, packages, held results, stock changes, and late observations.
The API started with Keycloak stopped and returned comparison and history.
The public readiness endpoint returned success and the combined endpoint returned an error.
The test made sure that Keycloak stayed stopped and protected access remained in effect.
The live source and browser evidence remain pending.

### Phase 3 query analysis

On 2026-11-30 in America/Recife, the team used `explain("executionStats")` in a disposable MongoDB 7.0.48 container. The container had no network connection to other services. The test used 10 products, 30 offers, and 600 observations. It included 570 published decisions and 30 held decisions. The team removed the container after the test. [Query results](research.md#query-analysis-and-future-read-model).

## Phase 4 controlled collection

The controlled tests passed on 2026-12-01 in America/Recife. The coordination baseline is `d2d048e`. The backend baseline is `bdc3fb5`. The tests used a disposable MongoDB stack and a loopback store. An earlier stack run used the prior schema and failed the new identity error test. The team repeated the test with the updated schema.

The `make test-api` and `make test-integration` commands passed. The API check included Go tests, lint, and Swagger validation. The focused MongoDB tests also passed. They covered denied connections, source blocks, retry times, identity errors, and decision write errors. The tests made sure that the prior publication remained after an error. The controlled HTTP test read the saved price through public comparison.

Review the code in this order:

1. Read `services/backend/internal/httpapi/catalog_operator.go`. Examine the collection route, role checks, actor, and safe errors.
2. Read `services/backend/internal/catalog/collection_service.go`. Trace the attempt, source request, evidence, observation, and decision writes.
3. Read `services/backend/internal/catalog/source_requests.go`. Examine admission, destination checks, redirects, blocks, and retry times.
4. Read `services/backend/internal/catalog/controlled_adapter.go` and `services/backend/internal/catalog/collection.go`. Examine price, stock, and identity rules.
5. Read `services/backend/internal/catalog/publications.go`. Examine earlier published prices, the threshold, and write errors.
6. Read the collection and source tests. Examine denied connections, unchanged records, and the HTTP journey.

The read-only collection status route remains in Phase 5. Swagger generation for the catalog routes remains in Phase 6. The controlled adapter cannot authorize a live source.

The review retest covers failure writes, lost responses, and admission cleanup errors. It also covers an unresolved admission with a saved retry time. An approved redirect resumes after the source interval. A revoked redirect cannot make a connection. The controlled store gives conflicting stock signals. The public HTTP route returns unknown availability for that observation.

On 2026-12-01, Admin Ravi Menezes Silva Leal approved academic price comparison for the RoboCore 3D printing category. The decision permits a ten-second minimum interval and same-domain redirects. The local approval record uses 30 days for evidence retention and requires Admin review after a block. The source policy includes the 206 product URLs found on the category page. It limits active offers to 100.

The selected green Hyper PETG listing identifies GTIN `6971636402305`, brand Creality, model Hyper PETG, and a 1 kg green filament spool. The Admin supplied the product URL and identity details. The store page supplied the GTIN and product details. The saved response contained an available Pix price of R$113.05. The adapter read those facts from the saved response.

On 2026-12-01, Ravi ran the live API walkthrough on the local stack. The approval reference was `robocore-3d-2026-12-01`. The [RoboCore offer](https://www.robocore.net/filamentos-impressao-3d-petg/filamento-hyper-petg-creality-verde) returned a published observation. Its original collection time was `2026-12-01T15:16:28.22Z`. The price was R$113.05 with Pix. The stock state was available.

The product ID was `d243d26eb5c507445ce9fdf2`. The offer ID was `6b0ee49b3b0cd04eea2b9e84`. The observation and request ID was `12a435b0-4ef4-446e-9919-b240b23a1390`. The public comparison returned that offer as eligible and listed it as the best offer. The public history returned the same observation, price, stock state, and original time. The supplied transcript does not establish that the walkthrough used a separate demonstration project.

## Phase 5 progress

On 2026-12-01, the integration tests passed in a disposable Docker project. The coordination baseline was `0f3c797`. The backend baseline was `47e9fb5`. Both checkouts also contained the Phase 5 changes.

`make test-api` passed the Go tests, lint, and Swagger format test. `make test-integration` passed the database and API integration tests. A later `make test-db` passed with two owner records prepared before initialization. The upgrade kept those records and the existing application credentials.

The restart test kept two published observations with equal prices. It read two interrupted attempts during a source pause. It recovered the saved observation with its original time. The status reads did not add publication decisions or change attempt states. The test kept the product references for two owners.

Raw evidence expires after 30 days. The API has no route that returns the excerpt. Observations and publication decisions have no expiry rule.

## Phase 5 retained storage and recovery

On 2026-12-01, Codex operated `make test-integration` in a temporary Compose project. The coordination revision was `686305b5c243d29dcd17033b74a8e9b3f972f68f`. The backend revision was `50c4cd6d273c5cd9689adda74b97c71ea1570702`. The backend checkout also had the test changes for this report.

The upgrade test prepared retained records before initialization. The product ID was `660000000000000000000099`. The owner IDs were `650000000000000000000097` and `650000000000000000000098`. The monitoring IDs were `670000000000000000000097` and `670000000000000000000098`. The test compared the saved records after two initialization operations and before sample data writes. The records matched. The existing application credentials worked after the role upgrade.

The database test also started with a partial collection setup. It rejected an unexpected index and extra role permission. A second initialization succeeded after the test removed those differences. The retained volume and its records survived a database restart.

The API restart test used controlled records. The product ID was `6b0ef310332a2b8b621cb24f`. The offer ID was `6b0ef310332a2b8b621cb250`. The offer link pointed to that product. The monitoring IDs were `6b0ef310332a2b8b621cb252` and `6b0ef310332a2b8b621cb253`. Their owner IDs were `650000000000000000000001` and `650000000000000000000002`.

The published observation IDs ended in `0001` and `0002`. Their full IDs were `90000000-0000-4000-8000-000000000001` and `90000000-0000-4000-8000-000000000002`. Their collection times were `2026-12-01T16:17:20.474Z` and `2026-12-01T16:17:21.474Z`. Both prices were 100 cents. The history count was two. A new HTTP client returned the same history after the API restart. The offer record and both monitoring records also matched. The test made no sample data writes or new collection between these reads.

The source was paused during recovery. Request `90000000-0000-4000-8000-000000000003` returned `publication_pending`. Its saved observation retained time `2026-12-01T16:17:22.474Z`. Request `90000000-0000-4000-8000-000000000004` returned `collection_interrupted`. The status reads left the saved attempts and source state unchanged. The test submitted the first key again. The API returned `published` with the original time.

The test used saved observations to simulate interrupted writes. A separate recovery test made sure that status reads and recovery did not create a store client. The publication test simulated a lost database response after a decision write. T030 and T031 later added the full status, replay, and restart coverage. The Phase 6 section records the final run.

## Phase 6 integration and delivery evidence

On 2026-12-01 in America/Recife, the Phase 6 checks passed with these baselines.
The coordination revision was `f45744749f1881d0cf5cb59a7f0789694fb993ee`.
The backend revision was `c3f7e799d409d2b32395b57bad72a84d27d3b705`.
Both checkouts also contained the Phase 5 test changes and the Phase 6 changes.
The checks used the coordination checkout and the backend checkout. The checks used no frontend checkout.

### Commands and results

| Command | Result |
| --- | --- |
| `make test-api` | Passed. The Go unit tests passed. `golangci-lint` v2.15.0 reported 0 issues. The Swagger diff was clean and `swagger validate` accepted version 2.0. |
| `make test-db` | Passed. The lifecycle test covered retained records, role upgrades, catalog validators, and rejected index changes. |
| `make test-integration` | Passed. The database lifecycle passed. The backend integration suite passed in 104.865s. The catalog package integration tests passed in 0.710s. The source approval tests passed. The runner removed its temporary project. |

T030 added the status and replay contract tests.
They cover absent, active, held, published, failed, and interrupted attempts.
They cover `publication_pending`, `collection_interrupted`, and a saved outcome with an old `processing` record.
They cover a key for a different offer, an uncertain result, and a denied new request with an unused key.
They cover status reads and stored recovery during a pause and cooldown.

T031 extended the restart and recovery integration test.
It uses two observations with the same price.
It covers interrupted writes, lost responses, and saved-outcome replay.
It prepares two `processing` attempts and saves an observation for only one.
It restarts the API and reads both statuses during a source pause.
It makes sure that GET leaves the source state, attempts, observations, and publications unchanged.
It recovers the saved observation with the same key and makes no second write.
It compares IDs, times, links, and both owners' records before and after restart.

The Article VI checks passed.
`gofmt -l .` reported no files.
`go vet ./...` reported no findings.
`go build ./cmd/api ./cmd/worker` passed.
`golangci-lint run ./...` reported 0 issues.
The generated contract had 16 paths. Eleven paths belong to the catalog module.
The three public routes and the eight operator paths match [the API contract](contracts/api.md).

### Code review order

1. Read `services/backend/internal/httpapi/catalog_public.go`. Examine the public route registration, the paging limits, and the safe read errors. The handlers are now named methods so `swag` can parse them.
2. Read `services/backend/internal/httpapi/catalog_operator.go`. Examine the protected route registration and the role middleware. The methods `registerOffer`, `approveLink`, `createProduct`, and `collect` change state. The methods `listSources`, `listOffers`, `getOffer`, `listProducts`, and `status` read state.
3. Examine the error paths in both files. `catalogReadError` maps storage failures to `503 temporarily_unavailable`. `writeCatalogError` maps catalog failures to stable codes and safe messages. The collection error path adds a retry time and a failed outcome.
4. Read `services/backend/internal/httpapi/catalog_recovery_test.go`. Examine the status table, the replay test, the key-conflict and uncertain-result cases, and the pause/cooldown denials. Make sure that a status read never starts a collection.
5. Read `services/backend/tests/integration/catalog_lifecycle_test.go`. Trace the seeded attempts, the API restart, the read-only status checks, the saved recovery, and the lost-response replays.
6. Read `services/backend/cmd/api/main.go`. Only the API description changed.
7. Read `services/backend/docs/swagger.json`. This file is generated. Compare it with [the API contract](contracts/api.md).
8. Read `docs/local-development.md`. Examine the API-only setup, source configuration, and upgrade steps.
9. Read `specs/003-catalog-comparison/quickstart.md`. Examine the source configuration and upgrade commands.
10. Read `specs/003-catalog-comparison/tasks.md` and this file. These files record the task state and evidence.

The state-changing points are `POST /offers`, `PUT /products/{productId}`, `PUT /offers/{offerId}/link`, and `POST /offers/{offerId}/collections`.
The read-only points are the public reads and `GET` operator reads.
`GET /offers/{offerId}/collections/{requestId}` makes no store request and no database write.

### Six Sprint 4 obligations

| Obligation | Result |
| --- | --- |
| 1. First fully functional module | The live walkthrough and the controlled two-offer comparison passed. The public API returned the catalog, comparison, ties, and history. Browser evidence stays pending with the partner. |
| 2. Persistence | The retained-storage test kept two published observations, both monitoring references, and the application credentials across restart. |
| 3. Validation | The Phase 2 to Phase 6 tests covered fields, source rules, identity, expiry, anomalies, concurrency, roles, and ownership. The final commands above passed. |
| 4. Error messages | The API returns stable codes and field errors from [the contract](contracts/api.md). Recovery by request key passed. Visible browser messages stay pending with the partner. |
| 5. Navigation | The API returns stable product and offer IDs and the approved store URL. Browser navigation and Back evidence stay pending with the partner. |
| 6. Organized commits | The table below gives commits from separate stages. The Phase 6 commit follows review and approval. The partner revision stays pending. |

| Stage | Repository and revision | Test result |
| --- | --- | --- |
| Public API | [backend `9a3643b`](https://github.com/ravilock/price-crawler-v2-backend/commit/9a3643b) | Phase 3 controlled public journey passed. |
| Protected intake and link approval | [backend `b3cd5fe`](https://github.com/ravilock/price-crawler-v2-backend/commit/b3cd5fe) | Phase 4 operator contract tests passed. |
| Controlled collection | [backend `827119c`](https://github.com/ravilock/price-crawler-v2-backend/commit/827119c) | Phase 4 controlled collection tests passed. |
| Recovery and status | [backend `50c4cd6`](https://github.com/ravilock/price-crawler-v2-backend/commit/50c4cd6) | Phase 5 restart and recovery test passed. |
| Catalog upgrades | [coordination `686305b`](https://github.com/ravilock/price-crawler-spec-v2/commit/686305b) | Phase 5 upgrade and partial-initialization tests passed. |
| Retained-storage evidence | [coordination `f457447`](https://github.com/ravilock/price-crawler-spec-v2/commit/f457447) | Phase 5 retained-storage and recovery test passed. |

The commits exclude credentials, access tokens, and private evidence.

### Partner handoff

The [API contract](contracts/api.md) and the [frontend handoff](contracts/ui.md) are ready for the partner.
The generated Swagger contract matches the API contract.
Browser navigation, Back behavior, deep links, refresh, and visible error evidence remain pending.
The partner must supply the frontend revision and the browser evidence for sprint acceptance.
T030 and T031 now pass their full status, replay, and restart coverage.
