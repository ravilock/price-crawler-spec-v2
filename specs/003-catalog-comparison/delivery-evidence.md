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
