# Delivery evidence

The coordination baseline is `e8f54099a51d08220f034a85eaaf4266a787ad75`.
The backend baseline is `a266d5dd4db9e66e8fdc514b80ac6d8d80f276c0`.
The backend unit tests cover identity, HTTP handlers, and monitoring operations.
The backend integration tests cover authentication, profiles, monitoring, and retained data.
Catalog behavior and the live source remain pending.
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

The test used saved observations to simulate interrupted writes. A separate recovery test made sure that status reads and recovery did not create a store client. The publication test simulated a lost database response after a decision write. T030 and T031 remain open for their full test coverage. They include a lost HTTP response.
