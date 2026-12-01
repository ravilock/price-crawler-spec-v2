# Sprint 4 Phase 0 Research for Catalog and Comparison

The plan uses the local checkouts and the existing source records. The planning team made no requests to RoboCore.

## R1. Real source selection and approval

First, build the collection path without a live source. Use a controlled test source that gives repeatable results. An adapter reads data from a specific source. The work on the final adapter and live tests requires an Admin decision.

The decision gives the domain, product category, permitted paths, and sample URL. It also identifies the applicable rules for robots and terms of use. It gives the limits for data use, retention, redirects, request rate, and action after a block. The application keeps live collection off until the approval record is in place. The research record names Ravi Menezes as the contact for source policy. The Admin selects RoboCore or another source that meets the same requirements.

### Apply a source approval

Only a project Admin with administrative access to the selected deployment can apply or change a live source policy. Use the existing local MongoDB administrator path. Give access to that path and its credentials only to the Admins who operate the deployment. Keep source writes outside the operator API. The runtime account can read the policy only.

The Admin keeps the approval record in `.secrets/catalog-source-approval.json` in the selected coordination checkout. Keep this record separate from the proposed configuration in `SOURCE_FILE`. Reject a `SOURCE_FILE` that points to the approval record. The record gives the approval ID, Admin identity, decision date, and approved scope. The procedure must not accept an approver name from `SOURCE_FILE` as proof of approval.

Before a policy write, compare the proposed configuration with the independent approval record. Match the approval ID, normalized domain, category, permitted paths and URL queries, and approved sample URLs. Also match data use, retention, redirect destinations, request limits, and the policy for blocks. Reject a missing record or a difference in scope without a write. Apply the same rule to changes in approved scope or limits.

To clear a block, require a record of the Admin decision for that block and obey the recorded retry time.

Use a separate policy for controlled tests. The controlled policy cannot authorize live collection.

The RoboCore kits test recorded a Pix price and a stock signal at the time of the test. The user approved use for academic work. The records give no approval for operational use or license from the source owner.

The check digit for the TriceraBOT identifier is correct. A check digit helps detect errors in an identifier. The identity evidence still needs to connect the identifier to the exact kit and package. The Creality filament test gives stronger evidence for the identifier. Its package weight is still in question, and it is in a different category.

Packaging, the manufacturer, or an official product record can give the identity evidence. Evidence from multiple sources can also establish the exact variant and package. The Admin makes the decision before the team selects the source. Test data alone cannot meet the real-source requirement. [Feasibility](../../docs/research/real-source-feasibility.md), [access policy](../../docs/research/evidence/sprint-02/access-policy.md), [kit extraction](../../docs/research/evidence/sprint-02/http-extraction.md), [filament identity](../../docs/research/evidence/sprint-02/filament-identity.md).

## R2. Collection entry point and network guard

If an operator requests collection, the backend collects one page within the API request. It uses the Go HTTP client, a source-specific HTML parser, and the existing API entry point. A parser reads facts from the page. The collection has a time limit. The API does not retry automatically. During the interval before the next permitted request, it rejects new store requests and gives the next start time.

The plan uses one active API instance. The application saves source request permissions and blocks across restart.

The API disables redirects by default. A redirect sends a request to a different URL. If the Admin approves redirects, the API applies the source rules and request limits to each redirect. If a redirect requires a wait longer than the request limit, the API stops and gives a recovery action. The controlled source uses a test policy in a separate Compose project.

The existing authorization layer gives the request handler seven seconds. The backend HTTP server has a ten-second write timeout. The API uses a shorter limit for collection so that it has time to record the result. During a source pause or cooldown, the API refuses new store requests. It still reads saved status and recovers saved results without store access.

For RoboCore, the plan keeps the recorded 30-second interval and the rule to stop and review blocks. Other sources use at least ten seconds between request starts. If the policy requires a longer interval, use that interval.

For live collection, the API limits the URL authority, paths, and query parameters. It disallows embedded credentials and ports outside the source rules. It makes sure that the resolved address is an approved public address before it connects. It connects to that same address. It applies this rule to the initial request and each approved redirect.

It limits request time and response size. It sends no application credentials or ambient cookies to stores.

The API normalizes host case and default ports and removes the browser fragment. After normalization, it makes sure that the URL is within the approved category. It keeps path case and approved query values that identify the product or variant. A URL in page metadata gives no proof of equivalence or permission to make a request. The approved adapter determines the exact URL forms in use.

A background queue or scheduler adds work from Sprint 5. Automatic browser rendering goes beyond the approved method. A rate limit in process memory loses its state at restart. [Project policy](../../price-crawler.md#32-política-de-coleta), [API timeouts](../../services/backend/cmd/api/main.go), [middleware](../../services/backend/internal/identity/middleware.go).

## R3. Identity intake and public projection

The application keeps canonical products in the existing collection. A canonical product identifies a variant and package. Operators can register an offer privately before they approve its product link. The application stores evidence from a matching GTIN or normalized brand and model or MPN. It does not compare variant or package descriptions or unit counts. A brand and model match can link different variants or packages.

A GTIN is a global product identifier. An MPN is a manufacturer part number.

At collection, the application examines source identity again. If an identifier for the approved method is missing or invalid, collection fails. If an available identity fact conflicts, collection fails. Neither result changes the previous publication. [Offer identity evidence](contracts/api.md#offer-identity-evidence).

The API uses accepted publication decisions for current prices and published history. It orders them by the original collection time.

Canonical products already support private monitoring. The application uses one approved link per offer and a separate publication decision for each observation. An observation is a record of facts from one collection. This separation supports comparison and future review. The application keeps separate collections of the same price as separate observations.

An offer for a different variant cannot win. A pending price or an expired or unavailable offer cannot win. The API compares exact integer cents. If the number of prices is even, the API uses exact arithmetic for the median threshold.

A title match or store SKU alone cannot establish product identity. A SKU is a stock identifier for a store. Data from the latest raw collection can disclose pending data or show a false price. A separate read model duplicates publication state and requires recovery. [Implemented model](../../docs/data-model.md), [publication decision record](../../docs/adr/0001-separar-observacao-e-publicacao.md), [comparison rules](../../price-crawler.md#5-observações-publicação-e-comparação).

### Query analysis and future read model

On 2026-11-30 in America/Recife, a disposable MongoDB 7.0.48 container supplied the query results. The data used 10 products, 30 offers, and 600 observations. It included 570 published decisions and 30 held decisions. The test used the indexes in `infra/mongodb/indexes.js`. The sample used only query fields and did not use collection validators. It did not use live data.

The first catalog query scanned 10 product records. Its joins passed 570 published observations to the grouping step. The query returned six rows for a page size of five. The extra row determines whether another page exists. A later catalog query also scanned 10 product records and passed 285 observations to grouping.

The comparison query found one product through its ID index. Its joins passed 57 published observations to the sort. The grouping step returned three offers. The history query also found one product through its ID index. It passed 57 observations to the sort and returned six rows. A later history query passed 30 of those observations to the sort.

The offer join used `ix_catalog_offers_product`. The publication join used `ix_offer_publications_history`. The source and observation joins used their `_id_` indexes. MongoDB combined the final sort and limit in the list and history queries. The sample is small and does not establish a performance limit. [Delivery evidence](delivery-evidence.md#phase-3-query-analysis).

The desired future design keeps a separate read model for each product. A read model stores data prepared for public reads. A saved observation and a new published decision each request a rebuild for the affected product. The rebuild reads approved links, published decisions, and their observations. An observation without a published decision cannot enter the public model.

The rebuild must preserve the latest published observation by its original time and stable ID. A held result cannot change the public model. A newer unknown or unavailable result replaces the older published state. When the API reads the model, it must calculate expiry from the original time. The process must retry failed rebuilds and recover missed work. It must prevent an older concurrent rebuild from replacing a newer result.

This read model is a future design. Sprint 4 continues to read the source records directly.

## R4. Persistence and upgrade on standalone MongoDB

The plan keeps the current standalone MongoDB 7.0.48 and its volume. The application uses single-document writes and waits for MongoDB to report the result. Each collection request has a unique key. The application writes the attempt, the evidence, the observation, and the separate publication decision in that order. It does not change a saved observation. It uses saved records to recover an interrupted attempt before the next collection for that offer.

The application stores raw evidence in a separate collection with a TTL index. TTL means time to live. If raw evidence expires, the application stops returning it. MongoDB can remove the record later.

The new initialization process adds only the necessary privileges to the exact Sprint 3 application role. It rejects unexpected differences and keeps the existing user and password. The current initialization process rejects differences in privileges and indexes. This includes an unexpected TTL index.

A public request needs a saved publication record that points to an existing observation. If a collection stops before the decision, the application can recover the attempt without another source request.

A replica set extends the upgrade to the database configuration. A single document for all offer history increases in size and ties observations to decisions. Without the role comparison, the restrictions on privileges become weaker. [MongoDB atomicity and transactions](https://www.mongodb.com/docs/v7.0/core/transactions/), [MongoDB TTL behavior](https://www.mongodb.com/docs/manual/core/index-ttl/), [role grants](https://www.mongodb.com/docs/manual/reference/command/grantprivilegestorole/), [existing initialization](../../infra/mongodb/init.js), [application role](../../infra/mongodb/init-app-user.js).

## R5. API-only development and partner evidence

The public catalog accepts anonymous API requests. Operator endpoints use existing token verification and require the manager or admin role. An endpoint is an address for an API operation. The API keeps the identity test in `/readyz`.

Compose uses a MongoDB-only readiness test for API startup. Remove the API startup dependency on Keycloak in Compose. Start Keycloak explicitly for normal authenticated startup. The API can start while Keycloak stays stopped. Normal authenticated startup still includes `make check-realm`.

The partner uses the public and operator contracts for the frontend. Browser evidence remains a requirement for integrated acceptance.

The current `make setup`, `make build`, and `make test` commands use the frontend. The plan adds commands that operate on the API and share logic with the existing commands. The existing commands remain available for both components. The integration test suite already starts the backend and uses Keycloak authorization code flow with a test client. The test suite can use protected API endpoints without a frontend process. Existing monitoring tests make sure that earlier behavior still works.

If backend tests require a frontend checkout, the two parts cannot proceed independently. A profile lookup on public routes makes the catalog depend on identity services. A shared response format for public and operator requests makes it harder to examine access and data disclosure. [API wiring](../../services/backend/cmd/api/main.go), [Makefile](../../Makefile), [isolated integration runner](../../tests/integration/stack-lifecycle.sh), [Compose](../../docker-compose.yaml).
