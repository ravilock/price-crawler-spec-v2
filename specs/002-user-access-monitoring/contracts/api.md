# Sprint 3 REST and Authorization Contract

Base path `/api/v1`, JSON request/response bodies. This design guides the generated Swaggo contract. Document every route, request, response and authentication requirement in that generated contract and validate it in CI.

## Authentication and access

Protected operations accept a Keycloak access token in the `Authorization: Bearer` header. Validate the configured realm's signature, issuer, API audience and expiration before reading roles or resolving a subject. Map only the four approved roles from the API client's trusted claims. An invalid token returns `401` with a Bearer challenge. A valid identity lacking the required role returns `403`. Treat inaccessible IDs as absent for private monitoring detail and mutations. Use the same response for both cases.

| Caller | Profile | Product selector and monitoring CRUD | Promotion |
| --- | --- | --- | --- |
| Visitor | Denied | Denied | Denied |
| `end_user` | Own | Denied | Denied |
| `entrepreneur` | Own | Selector and own monitorings | Denied |
| `manager` only | Own | Denied | Denied |
| `admin` only | Own | Denied | Keycloak console with separately granted console authority |

For multiple explicitly granted roles, apply only the capabilities granted by those roles. Any entrepreneur access remains owner-scoped. Console promotion is outside the application API.

## Routes

| Method and route | Request | Success |
| --- | --- | --- |
| GET `/me` | Valid identity with a project role. Load or provision profile from the verified subject. | `200` profile `{id, name, email, roles}`; roles reflect this token. |
| GET `/monitoring-products` | Entrepreneur. Read-only selector over the prepared product set. | `200` array of `{id, title, variant, packaging}`, ordered by title then ID. Variant and packaging are display descriptions. |
| POST `/monitorings` | Entrepreneur. Body `{productId}`; verify the canonical product exists. | `201` monitoring and `Location` header for its detail. New record is active. |
| GET `/monitorings` | Entrepreneur. Scope by authenticated owner. | `200` array of monitorings ordered by creation date descending with ID as tie-breaker, including inactive records. Empty list is `[]`. |
| GET `/monitorings/{id}` | Entrepreneur. Owner-scoped ID. | `200` monitoring. |
| PATCH `/monitorings/{id}` | Entrepreneur. Body `{active}` with a required boolean. | `200` updated monitoring. |
| DELETE `/monitorings/{id}` | Entrepreneur. Owner-scoped ID. | `204` with empty body. |

Monitoring response fields are `id`, `productId`, `active`, `createdAt` and `updatedAt`. Product selection and monitoring lists cover the small demonstration dataset without paging. Browser code can resolve product labels from the selector. Authenticate and authorize first. Provision the profile idempotently on the first authorized application request, including direct access to an entrepreneur route.

A valid first create request can provision the profile and then create the monitoring. If the requested product does not exist, return `404`. If a dependency outage prevents profile provisioning, return `503` before writing any monitoring.

## Errors and readiness

- `400` for invalid IDs, missing fields, malformed JSON, incorrect types or other request fields. Owner and role fields are never accepted.
- `401` for missing or invalid access credentials. `403` for insufficient roles or unusable identity claims required for profile provisioning.
- `404` for missing product on creation or missing/inaccessible monitoring on detail, update or deletion.
- `409` for a duplicate owner/product pair, including an inactive pair or a concurrent duplicate.
- `503` for required dependencies that cannot serve the operation. A lost response can leave a write outcome uncertain. Refresh the list or detail before retrying. If Keycloak is temporarily down, previously obtained trusted keys can still validate unexpired access tokens. Fail closed if the signing key cannot be established.
- `500` for unexpected internal errors. Error responses use `{code, message}` with stable codes and safe text. Log actionable operational detail without credentials, tokens, personal profile fields or database internals in user responses.

Expose a separate `GET /readyz` for local Compose readiness with `200` once the API can reach the initialized database and has usable identity verification configuration, and `503` when a required startup dependency is unavailable. Neither status reveals connection details.
