# Feature 004 backend standards

Use this document as input for the Speckit specification and plan for feature 004. Apply the standards to the catalog, monitoring, and profile modules in `services/backend`. Use monitoring as the starting point and Goduit as the reference for package layout and interfaces.

Use the agreed feature 003 revision as the implementation baseline. Record that revision before the refactor. Include pending catalog work when it enters the baseline. Preserve routes, successful responses, business rules, MongoDB data, and authorization behavior. Feature 004 requires no database migration.

## Module packages

Goduit puts each module under `internal`. Its article and profile modules use the same seven layer packages. Its follower module uses five. Goduit constructs repositories, services, and handlers in its server setup. [Goduit server setup](../../goduit/internal/api/server.go)

Price Crawler monitoring uses all seven packages. Catalog keeps MongoDB access and business rules in the same package. Its public and operator handlers live in `httpapi`. Profile puts its model and store in one package. The profile handler builds the response in `httpapi`. [Monitoring setup](../services/backend/cmd/api/main.go) · [Catalog store](../services/backend/internal/catalog/public_store.go) · [Profile store](../services/backend/internal/profile/store.go)

| Package | Responsibility |
| --- | --- |
| `handlers` | Receive Echo requests, call services, map errors, and send responses. |
| `requests` | Define HTTP input structs, bind input, validate fields, and convert input for services. |
| `services` | Apply business rules, construct records, and call repositories. |
| `repositories` | Read and write MongoDB data and map known database errors. |
| `models` | Define records and other data types that services and repositories share. |
| `responses` | Define the JSON fields for successful responses. |
| `assemblers` | Convert service results to response structs. |

Use these package names where a module has code for that responsibility. Move catalog handlers into the catalog module. Separate catalog business rules from MongoDB access. Give profile a service for profile lookup and creation. Give profile a handler and an assembler for `GET /api/v1/me`.

Keep Echo setup, route registration, and authentication middleware in shared packages. Construct and connect concrete components in `cmd/api`. Let identity middleware call the profile service through an interface. Get the authenticated identity from the context that the middleware supplies. Preserve the order of role checks and profile creation.

## Request binding and validation

Goduit usually uses Echo v4 binders for specific input sources. Its login and registration handlers use `c.Bind`. Request structs use `go-playground/validator` tags. Request methods call the shared validator, which registers the custom `notblank` rule. Most request methods return the first field error through `validators.ToHTTP`. [Goduit article handler](../../goduit/internal/articlePublisher/handlers/writeArticle.go) · [Goduit registration handler](../../goduit/internal/profileManager/handlers/register.go) · [Goduit shared validator](../../goduit/api/validators/common.go)

Price Crawler monitoring uses Echo v5 body and path binders, then calls `c.Validate`. Its request types enforce exact JSON field names. Catalog handlers use JSON decoders and read path and query values directly. Catalog also checks rules about product identity and offers in its store. [Monitoring requests](../services/backend/internal/monitoring/requests/monitoring.go) · [Catalog operator handlers](../services/backend/internal/httpapi/catalog_operator.go) · [Catalog public handlers](../services/backend/internal/httpapi/catalog_public.go)

1. Define a typed request struct in `requests` for each input source the operation uses.
2. Use the corresponding Echo v5 binder with the rules for that endpoint.
3. Call `c.Validate` with the bound request.
4. Convert the validated request to typed service arguments or models.
5. Pass the converted input and the request context to the service.

Use validator tags for rules about individual fields. Use shared custom rules for field checks that tags cannot express. Keep rules that depend on other records or business state in services. Keep the existing limits and rules for media types, JSON fields, and query values. Use request-specific decoding where the default Echo binder cannot preserve those rules.

## Request and response conversion

Goduit uses methods such as `WriteArticleRequest.Model` to construct a model before the handler calls the service. Its assemblers build response structs from models. In Price Crawler, the monitoring handler parses IDs, the service makes the record, and an assembler formats the response. Catalog converts product input to a MongoDB document in the store. The profile handler builds its response directly. [Goduit article request](../../goduit/internal/articlePublisher/requests/writeArticle.go) · [Goduit article assembler](../../goduit/internal/articlePublisher/assemblers/article.go) · [Monitoring service](../services/backend/internal/monitoring/services/monitoring.go) · [Monitoring assembler](../services/backend/internal/monitoring/assemblers/monitoring.go) · [Catalog product conversion](../services/backend/internal/catalog/products.go) · [Profile handler](../services/backend/internal/httpapi/profile.go)

Use request methods for input conversion, such as parsing a MongoDB ID. Let services construct records and set values that business rules control. Use assemblers for successful responses. Keep public and operator response fields distinct where the API contract gives them different fields. Preserve field names, ID formats, UTC timestamps, empty arrays, and pagination values.

## Error types and HTTP responses

Goduit defines `AppError` in `internal/app` and HTTP errors in `api/errors.go`. Repositories map known MongoDB errors to `AppError`. Handlers use `errors.As` and switch on the application error code. [Goduit application errors](../../goduit/internal/app/errors.go) · [Goduit article repository](../../goduit/internal/articlePublisher/repositories/articles.go) · [Goduit HTTP errors](../../goduit/api/errors.go)

Price Crawler monitoring maps MongoDB errors to module errors. Its handler uses `errors.Is`, then Echo writes a generic response with an `http_NNN` code. Catalog uses `errors.Is` and `errors.As` and writes its own HTTP error response. Catalog also limits the field details that clients can receive. [Monitoring repository](../services/backend/internal/monitoring/repositories/monitorings.go) · [Monitoring handler](../services/backend/internal/monitoring/handlers/monitoring.go) · [Echo error handler](../services/backend/internal/httpapi/server.go) · [Catalog error writer](../services/backend/internal/httpapi/catalog_errors.go)

1. Put named errors and error types for business rules and storage results in each module.
2. Map known MongoDB errors to module errors in repositories.
3. Use `errors.Is` or `errors.As` in handlers to select the HTTP status, code, and safe details.
4. Return the mapped error to the shared Echo error handler.
5. Write the JSON response through the shared handler.

Give all HTTP error responses the same shape. Include `code` and `message` in each response. Keep published codes, including `http_NNN`, and preserve HTTP statuses and headers. Apply the common response to readiness errors, middleware errors, route errors, and module errors.

Include `fieldErrors` when validation supplies a safe correction for a known request field. Keep `existingOfferId` for duplicate offers and `retryAt` for the catalog cases that already supply it. Keep the current rules for which details each code can include. Keep raw input, credentials, and database errors out of response messages and details. [Catalog API error contract](../specs/003-catalog-comparison/contracts/api.md#errors)

## Interfaces and mocks

Goduit handlers define the service methods they call. Its services define the repository methods they call. The article write operation uses one method in each interface. [Goduit article handler](../../goduit/internal/articlePublisher/handlers/writeArticle.go) · [Goduit article service](../../goduit/internal/articlePublisher/services/writeArticle.go)

Goduit uses `make generate-mocks` to call `mockery --all`. Its Mockery configuration puts mocks in the same package and gives them Testify `EXPECT()` methods. The generated files record Mockery version `v2.53.2`. [Goduit Mockery configuration](../../goduit/.mockery.yml) · [Goduit generation command](../../goduit/Makefile) · [Goduit generated mock](../../goduit/internal/articlePublisher/handlers/mock_articleWriter.go)

Price Crawler monitoring puts its interfaces in handlers and services, with more methods per interface. Catalog puts the interfaces for HTTP consumers in `httpapi`. Identity middleware defines the interface for profile access. Current backend unit tests use handwritten stubs. [Monitoring service](../services/backend/internal/monitoring/services/monitoring.go) · [Identity middleware](../services/backend/internal/identity/middleware.go) · [Catalog operator tests](../services/backend/internal/httpapi/catalog_operator_test.go)

Define interfaces in the packages that use them. Include only the methods each consumer calls. Group methods when the same component uses them together. Use concrete repositories in the API setup.

Add one mock generation command for interfaces in the affected handler and service packages. Pin Mockery to `v2.53.2` in that command. Generate mocks in the packages that define the interfaces and enable `EXPECT()`. Commit the generated files and use them in the affected handler and service unit tests.

## Acceptance criteria

- Make sure that each route keeps its current methods, access rules, status codes, headers, and successful response bodies.
- Cover existing input rules in request tests. Include explicit `false`, duplicate fields, query limits, and null fields where applicable.
- Make sure that repository and handler tests cover missing records, duplicate records, unavailable storage, and wrapped errors.
- Make sure that all error responses use the common shape. Cover catalog details and the removal of unsafe details.
- Make sure that tests cover role checks, profile creation, and access to records by their owner.
- Generate the mocks twice. Make sure that the second generation makes no changes.
- Update the backend Swagger contract and the feature 004 API contract. Update client code only where it depends on an affected response. [Backend Swagger contract](../services/backend/docs/swagger.json)
- Use `make test-api` for backend tests, lint, and the Swagger contract. Use `make test-integration` for database and stack tests.
