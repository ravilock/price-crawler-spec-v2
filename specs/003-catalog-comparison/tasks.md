# Tasks for Sprint 4 Catalog and Comparison

This list covers the backend and coordination repositories. The partner owns frontend implementation and browser tests. Record the browser evidence as pending until the partner supplies it. [Plan](plan.md), [specification](spec.md), [frontend handoff](contracts/ui.md).

Use the [API contract](contracts/api.md) for request and response details. Use the [data model](data-model.md) for fields and permissions. Use the [quickstart](quickstart.md) for acceptance tests.

Paths start at the coordination checkout. Paths under `services/backend/` refer to the independent backend checkout. A task marked `[P]` can start with the other marked tasks in its listed group after their dependencies. Quote marks identify exact rules from the data model.

## Phase 1. Setup

- [X] T001 [P] Add `setup-api` and `build-api` in `Makefile` and `scripts/setup-local.sh`. Share setup steps with the full-stack targets. Use the pinned Go version and backend tools without a frontend checkout or Node.
- [X] T002 Add `test-api` in `Makefile`. Use the existing backend unit, lint, and Swagger commands without Node.
- [X] T003 [P] Record the actual coordination and backend revisions in `specs/003-catalog-comparison/delivery-evidence.md`. Record what the existing tests cover.
- [X] T004 [P] Add a controlled HTTP store for `tests/integration/stack-lifecycle.sh` in `tests/integration/catalog-store.go`. Give two offers for the same variant and package. Use an isolated test policy and no live source.

## Phase 2. Database and API Foundation

- [X] T005 [P] Define the source, admission, and offer validators in `infra/mongodb/schemas/catalog-source.js` and `infra/mongodb/schemas/catalog-offer.js`. Use the source and link fields in `specs/003-catalog-comparison/data-model.md`. Apply “The live system uses one real source and one category”. Apply “Each normalized host is unique”. Apply “This collection keeps one record per source”. Apply “A unique index prevents duplicate normalized URLs”.
- [X] T006 [P] Define the attempt and observation validators in `infra/mongodb/schemas/catalog-collection.js`. Use the attempt and observation fields in `specs/003-catalog-comparison/data-model.md`. Apply “The request ID is unique”. Apply “The application saves at most one observation per attempt”. Apply “The application does not change a saved observation”. Use the model rule “For available stock, the observation must include a valid public price and payment condition”. If a price is valid, store it for unavailable or unknown stock.
- [X] T007 [P] Define the decision and evidence validators in `infra/mongodb/schemas/catalog-publication.js`. Use the decision and evidence fields in `specs/003-catalog-comparison/data-model.md`. Apply “The initial decision is `published` or `held`”. Apply “The application adds at most one initial decision per observation”. Apply “It does not change that decision”. Apply “The TTL index uses the expiry date and `expireAfterSeconds: 0`”. Apply “The application sets the expiry date to 30 days after collection”.
- [X] T008 Add the model indexes and strict/error rules in `infra/mongodb/indexes.js`, `infra/mongodb/init.js`, and `infra/mongodb/verify.js`. Use the seven new collection definitions. Allow the planned evidence TTL index only. Keep the three existing collections, validators, indexes, and documents. Reject other differences in indexes or incompatible records.
- [X] T009 Add the role upgrade in `infra/mongodb/init-app-user.js`. Add the planned permissions only to an exact Sprint 3 role. Compare the result with the full Sprint 4 permissions. Keep the existing credentials and deny changes to source policy. Keep the existing restrictions on product updates and deletions.
- [X] T010 Add `make configure-catalog-sources SOURCE_FILE=<approved-local-file>` in `Makefile`, `scripts/db.sh`, and `infra/mongodb/configure-catalog-sources.js`. Restrict live writes to project Admins with local administrative access. Compare the proposed policy with the independent approval record. Use the procedure in `specs/003-catalog-comparison/research.md` for scope changes and block clearance. Add denial tests in `tests/integration/catalog-source-approval.sh`. Cover missing approval, scope mismatch, insufficient permissions, and block clearance without an Admin decision. Make sure that denied requests make no writes. Include these tests in `tests/integration/stack-lifecycle.sh`.
- [X] T011 [P] Add manager-or-admin permission checks in `services/backend/internal/identity/middleware.go` and `services/backend/internal/identity/middleware_test.go`. Reuse token and profile checks. Keep existing monitoring permissions and ownership.
- [X] T012 [P] Add catalog error responses in `services/backend/internal/httpapi/catalog_errors.go`. Use the existing `code` and `message` format. Add the field details, duplicate offer ID, and retry time from `specs/003-catalog-comparison/contracts/api.md`. Exclude credentials, private data, raw evidence, and internal errors.

Do T002 after T001. Do T008 after T005 through T007. Do T009 and T010 after T008. The story phases start after this foundation.

## Phase 3. User Story 1. Compare Prices and Read History (P1)

Goal. Give anonymous callers catalog, comparison, and published history data.

Independent test. Put two linked offers with saved publication decisions in the controlled database. Use the public API to get the lowest price, both IDs for a tie, and published history. Make sure that the API can start and serve public reads with Keycloak stopped.

### Tests

- [X] T013 [P] [US1] Add public HTTP contract tests in `services/backend/internal/httpapi/catalog_public_test.go`. Cover the three routes, paging, safe fields, unknown IDs, and storage errors.
- [X] T014 [P] [US1] Add the controlled public journey tests in `services/backend/tests/integration/catalog_public_test.go`. Use stored test observations and decisions. Cover ties, exact variants and packages, held results, and the change from available to unknown or unavailable. Cover an older result that arrives late.

### Implementation

- [X] T015 [US1] Add catalog, comparison, and history reads in `services/backend/internal/catalog/public_store.go`. Require “a `published` decision, the referenced observation, and an approved link”. Use original times and a stable ID order. Exclude private fields and apply the contract paging limits.
- [X] T016 [US1] Add comparison rules in `services/backend/internal/catalog/comparison.go`. Use the latest published observation per offer. Apply “The price expires at exactly 24 hours”. Compare exact cents for eligible offers of the same product. Return ties. If no price qualifies, return an empty list.
- [X] T017 [US1] Register the public routes in `services/backend/internal/httpapi/catalog_public.go` and `services/backend/cmd/api/main.go`. Serve them without identity lookups. Use the contract response fields and the no-store rule for time-sensitive data.
- [X] T018 [US1] Add `/readyz/public` in `services/backend/cmd/api/main.go` and `services/backend/internal/httpapi/server.go`. Use it for API health in `docker-compose.yaml`. Remove the API startup dependency on Keycloak from `docker-compose.yaml`. Keep the combined `/readyz` test. Start Keycloak explicitly for normal authenticated startup in `Makefile` and `tests/integration/stack-lifecycle.sh`.
- [X] T019 [US1] Test a cold API start with Keycloak stopped. Use the public journey in `specs/003-catalog-comparison/quickstart.md`. Record the results in `specs/003-catalog-comparison/delivery-evidence.md`.

## Phase 4. User Story 2. Prepare and Collect an Offer From a Real Store (P1)

Goal. Give a manager or admin the product, offer, link, and collection operations.

Independent test. Use a manager or admin token to register a product and link an offer. Collect an available price from an approved source. Read the outcome and saved publication. Use the controlled store for repeatable rule tests.

### Tests

- [X] T020 [P] [US2] Add operator HTTP contract tests in `services/backend/internal/httpapi/catalog_operator_test.go`. Cover the product, offer, link, and collection commands. Include invalid fields, duplicate offers, missing links, role denial, expired tokens, and safe response codes.
- [X] T021 [P] [US2] Add intake and source policy tests in `services/backend/tests/integration/catalog_intake_test.go`. Cover concurrent writes, scope, identity evidence, capacity, redirect denial, request intervals, and blocking. Use a controlled resolver and record connection attempts. Make sure that the transport refuses disallowed resolved addresses for initial requests and redirects before it connects. Make sure that denied calls leave no unintended records.
- [X] T022 [P] [US2] Add parser and price rule tests in `services/backend/internal/catalog/collection_test.go`. Cover public prices, payment limits, conflicting stock signals, error outcomes, even medians, and the exact 20% threshold. Cover missing or invalid source identifiers and conflicting available identity facts. Make sure that those errors leave the previous publication in place.

### Implementation

- [X] T023 [US2] Add product creation and the product list in `services/backend/internal/catalog/products.go`. Reuse the current validator and identifiers. Require a nonblank title, variant, and package description. Apply “It accepts unit counts in the existing positive BSON int32 range”. Apply “The brand, model, and GTIN are optional”. Reject blank brand or model values in the request. Accept only 8, 12, 13, or 14 GTIN digits. Apply “On a new write, it makes sure that the GTIN checksum is correct and keeps leading zeros”. Use the contract rules for the same ID.
- [X] T024 [US2] Add source and offer reads, registration, and link approval in `services/backend/internal/catalog/offers.go`. Accept only absolute HTTP(S) product URLs within the approved policy. Look for duplicate URLs before applying the source limit. Start with a limit of 100 active offers per source. Use the conditional link update for unlinked offers. Compare the GTIN or brand and model with the canonical product. Use the evidence fields and error codes in `specs/003-catalog-comparison/contracts/api.md`. Reject a reference without matching identifiers.
- [X] T025 [US2] Add request admission and URL policy in `services/backend/internal/catalog/source_requests.go`. Use one request at a time per domain and at least ten seconds between starts. Use stricter approved limits. Save the request admission before sending a request. Apply the destination rules before the initial connection and each permitted redirect. For a live request, connect only to the public address that passed the policy. Keep redirects off by default. Record the pause and retry time after a block. Require Admin assessment for an unresolved admission after restart.
- [X] T026 [US2] Add collection and publication in `services/backend/internal/catalog/collection.go` and `services/backend/internal/catalog/publications.go`. Record the attempt before collection. Make sure that the source identifier for the approved method matches the link. Compare other available identifiers with the known canonical values. Do not compare variant or package descriptions or unit counts. If required source identity is missing, invalid, or conflicting, record the contract error and leave publication in place. Use public payment prices, including Pix. Exclude freight, installments, coupons, memberships, subscriptions, and account-only prices. Apply “It stores prices as exact 64-bit integers within the safe range for JSON integers”. Write evidence, observation, then decision. Report success only after MongoDB reports that it saved the decision. Apply “The rule requires at least five prices”. Use up to seven strictly earlier valid published prices for the same offer. Apply “The API uses exact arithmetic to apply the 20% threshold, including a decrease of exactly 20%”. Exclude held and rejected prices and the candidate from the median. Hide held prices from public reads.
- [X] T027 [US2] Register operator routes in `services/backend/internal/httpapi/catalog_operator.go` and `services/backend/cmd/api/main.go`. Require manager or admin access for each route. Save the actor from the authenticated profile. Use stable outcomes and the contract errors.
- [X] T028 [US2] Add the approved source-specific HTML adapter in `services/backend/internal/catalog/source_adapter.go`. Require the documented Admin decision and exact offer identity evidence first. Record these in `specs/003-catalog-comparison/delivery-evidence.md`.
- [X] T029 [US2] Use the live API procedure in `specs/003-catalog-comparison/quickstart.md` after T028. Record the URL, approval, price, payment condition, stock, and original time in `specs/003-catalog-comparison/delivery-evidence.md`. Make sure that the public API returns the saved offer and history.

The Admin decision and selected offer evidence are in [delivery evidence](delivery-evidence.md#phase-4-controlled-collection). [Source prerequisites](research.md#r1-real-source-selection-and-approval).

## Phase 5. User Story 3. Return to Saved Catalog Data After Restart (P1)

Goal. Keep saved records available after restart and recover a collection by request key.

Independent test. Save two observations for one controlled offer. Restart the API stack with retained storage and use a new HTTP client. Make sure that the records and both owners' monitoring references remain. Interrupt a collection after the observation write and recover with the same key.

### Tests

- [X] T030 [P] [US3] Add status and replay contract tests in `services/backend/internal/httpapi/catalog_recovery_test.go`. Cover absent, active, held, published, failed, and interrupted attempts. Test `publication_pending` and `collection_interrupted` on read-only GET. Test a saved outcome with an old `processing` record. Include a key for a different offer and an uncertain result. Cover status reads and stored recovery during a pause and cooldown. Cover a denied new request and make sure that it leaves its key unused.
- [X] T031 [P] [US3] Add recovery and restart tests in `services/backend/tests/integration/catalog_lifecycle_test.go`. Use two observations with the same price. Cover interrupted writes and lost responses. Prepare two attempts that still say `processing`. Save an observation for only one attempt. Restart the API. Read both statuses during a source pause. Make sure that GET changes no records and makes no store request. Recover the saved observation with the same key without a store request. Compare IDs, times, links, and both owners' records before and after restart.
- [X] T032 [P] [US3] Add upgrade tests in `tests/integration/db-lifecycle.sh` and `tests/integration/catalog-upgrade.js`. Cover fresh and retained storage, partial initialization, unexpected indexes or role permissions, and unchanged credentials.

### Implementation

- [X] T033 [US3] Add recovery by key in `services/backend/internal/catalog/recovery.go` and connect it in `services/backend/internal/catalog/collection.go`. Track active keys in the current API process. Read the attempt for the same offer and key before applying source admission rules. Resolve incomplete attempts before admitting a new request for the same offer. During a pause or cooldown, recover a saved observation or return a saved decision without a store request. Report an interruption with no observation. Require a new key for another collection after that interruption. If writes conflict, read the stored result before writing again.
- [X] T034 [US3] Add the read-only collection status route in `services/backend/internal/httpapi/catalog_operator.go`. Use the saved outcome first. Use current process activity and the saved observation to apply the status rules in `specs/003-catalog-comparison/contracts/api.md`. Apply “Reading the status does not change records”. Keep authorized status reads available during a source pause or cooldown.
- [X] T035 [US3] Apply expiry to raw evidence in `services/backend/internal/catalog/collection.go` and `services/backend/internal/catalog/recovery.go`. If an excerpt expires, stop returning it. Keep the normalized observations and publication decisions.
- [X] T036 [US3] Do the retained-storage, partial upgrade, and recovery tests in `specs/003-catalog-comparison/quickstart.md`. Record results in `specs/003-catalog-comparison/delivery-evidence.md`. Use stored IDs before new sample data or collection.

## Phase 6. Integration and Delivery Evidence

- [X] T037 [P] Generate `services/backend/docs/swagger.json` from the endpoint annotations. Compare it with `specs/003-catalog-comparison/contracts/api.md` before the partner uses it.
- [X] T038 [P] Update `docs/local-development.md` and `specs/003-catalog-comparison/quickstart.md`. Give the actual API setup, source configuration, upgrade, and test steps without a frontend checkout.
- [X] T039 Use `make test-api`, `make test-db`, and `make test-integration` from the coordination checkout. Record results in `specs/003-catalog-comparison/delivery-evidence.md`. Include the order for code review, points that change state, and error paths. Record formatting, lint, analysis, and contract results for constitution Article VI.
- [X] T040 Record the results for all six obligations in `specs/003-catalog-comparison/delivery-evidence.md`. Include at least three commits from separate stages of development. Include their repository links, revisions, and test results. Keep credentials and private evidence out of the commits. Record the partner revision and browser evidence after the partner gives them.
- [X] T041 Give the partner `specs/003-catalog-comparison/contracts/api.md` and `specs/003-catalog-comparison/contracts/ui.md` for the integrated tests. Keep browser navigation and visible error evidence pending until the partner supplies the results.

## Dependencies and Order of Work

Setup comes before the database and API foundation. The foundation comes before each story. US1 uses saved controlled records, so it can finish before US2 collection. US2 intake and collection use their own tests. The live US2 walkthrough uses US1 public reads. US3 uses US2 controlled collection and US1 history. It does not require the live source. Phase 6 uses the available backend results and tracks the separate browser results.

| Story | Tasks that can start together after the required earlier work |
| --- | --- |
| US1 | T013 and T014 use separate test files. |
| US2 | T020, T021, and T022 use separate test files. |
| US3 | T030, T031, and T032 use separate test files. |

During setup, T001, T003, and T004 can start together. T002 follows T001 because both change the Makefile. During the foundation phase, T005 through T007, T011, and T012 use separate files. During Phase 6, T037 and T038 use separate files.

## Implementation Strategy

1. Deliver the public API with two controlled offers as the first testable backend increment.
2. Add protected intake and controlled collection to complete the first end-to-end test.
3. Add recovery and restart tests to show that saved records remain available.
4. Record a commit after each tested increment.
5. Record the live API and browser results separately for sprint acceptance.
