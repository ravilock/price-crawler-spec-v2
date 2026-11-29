# REST Contract — Catalog, Comparison and Operator Intake

These are planned JSON contracts under `/api/v1`. Add them to the existing generated Swagger contract. Keep existing profile and monitoring routes, errors and ownership enforcement. Use status and stable machine-readable codes for client recovery. The partner consumes this contract for the separate frontend workstream.

## Public reads

These endpoints accept anonymous requests without a profile lookup or a call to Keycloak. Responses use a public projection. Collection evidence, approval metadata, held observations, operational actor identities and private monitorings are excluded.

| Method and path | Result |
| --- | --- |
| `GET /catalog/products` | `200` with catalog items sorted by normalized title and ID. Each has `id`, `title`, `variant`, `packaging` and an optional brand/model when known. An empty catalog returns an empty collection. Visibility requires an approved offer with published history. |
| `GET /catalog/products/{productId}` | `200` with product identity, published offer summaries and `bestOfferIds`. List all tied minima. An empty best-offer list signifies no comparable current price. An offer summary has `id`, `store`, approved `url`, `price`, `availability`, `collectedAt`, `freshness`, and `eligible`. |
| `GET /catalog/products/{productId}/history` | `200` with published entries ordered by descending original collection time and observation ID. Each entry has `observationId`, `offerId`, `store`, `collectedAt`, `availability` and `price`. |

Products that do not exist or lack publication visibility return `404 product_not_found` on comparison or history. An invalid path ID or cursor returns `400 invalid_input`. Read failures return `503 temporarily_unavailable`, distinct from an empty result. Product and offer IDs are ObjectId hex strings. UTC timestamps use RFC 3339. Price is null when unavailable as a fact. Otherwise it carries `amountCents`, `currency: BRL` and `paymentCondition` such as Pix. Stock state is `available`, `unavailable` or `unknown`. Freshness is `current` or `expired`, based on original time. Freshness alone does not establish eligibility. Apply a no-store policy to time-sensitive comparison data so refresh reflects expiry.

List and history reads support an optional opaque cursor and `limit` with default 25 and maximum 100. Return `items` and `nextCursor`, null at the end. Reject a cursor used with a different route or product. Use a stable sort key and ID. Use the same pagination convention on operator lists.

## Operator reads and commands

Require a valid bearer token and an effective `manager` or `admin` role on each call. Derive the actor from the authenticated profile, use protected no-store responses, and share existing token validation and profile provisioning. Preserve the existing entrepreneur role and owner checks on monitoring. Source approvals are provisioned from a documented Admin decision outside the HTTP contract.

| Method and path | Request and result |
| --- | --- |
| `GET /operations/catalog/sources` | Active approved choices with identifier, display name and category. No policy editing. |
| `GET /operations/catalog/products` | Canonical product candidates for linking, including existing identities without published history. |
| `PUT /operations/catalog/products/{productId}` | Create-only using a client-generated random ObjectId-shaped ID retained across retries. Body has `title`, `variant.description`, `packaging.description`, `packaging.unitCount`, optional `brand`, `model`, `gtin`. New result `201`. Repeat with identical normalized values `200`. Existing ID with different values `409 product_conflict`. No update of an existing product. |
| `GET /operations/catalog/offers` | Private list of registered offers and link status. |
| `POST /operations/catalog/offers` | Accept `sourceId` and `url`. Return `201` with the offer and canonical detail location. If the normalized URL exists, return `409 duplicate_offer` with its existing offer ID. |
| `GET /operations/catalog/offers/{offerId}` | Saved source, normalized URL, link status and verified facts, and latest collection summary when present. |
| `PUT /operations/catalog/offers/{offerId}/link` | Accept `productId`, evidence method, matching identifier, observed variant and package, and corroborating evidence reference. Exact replay succeeds. An incompatible existing link is a conflict. Incomplete or conflicting evidence cannot create a link. |
| `POST /operations/catalog/offers/{offerId}/collections` | Empty body. Require a client-generated UUID `Idempotency-Key`. Run one bounded collection or reconcile this same key. Return a durable outcome when known. Replay does not send another store request. |
| `GET /operations/catalog/offers/{offerId}/collections/{requestId}` | Read status and safe outcome for the known UUID, scoped to the offer. Report an absent attempt as `404 collection_not_found`. Reading status causes no store traffic or writes. |

Collection responses include `requestId`, status, offer ID and, when available, original `collectedAt`, safe reason and `retryAt`. Status distinguishes `processing`, `published`, `held`, `failed` and `interrupted`. Use `200` for a durable completed result or known replay, `202` for an active request or incomplete finalization. After a lost response, the client checks status for the same ID. If the attempt remains incomplete and a valid observation exists, a same-key POST finishes the durable decision. If the key is absent, the client may submit the same key again. A never-finalized interrupted attempt without a stored observation may require a new explicit request after policy checks. Domain cooldown and source blocking supersede the retry action.

### Errors

Keep the `code` and safe `message` envelope. Catalog errors may add `fieldErrors` keyed by input field, `existingOfferId`, or `retryAt`. Strictly validate business rules and request shapes server-side. Provide field-specific correction for required, type, format and unit-count errors.

| Status | Representative outcome |
| --- | --- |
| `400` | `invalid_input`, `url_not_approved`, `identity_mismatch` |
| `401` | Missing, invalid or expired credential with Bearer challenge |
| `403` | Effective role lacks access |
| `404` | Product, offer or request does not exist in the requested scope |
| `409` | `duplicate_offer`, `offer_limit_reached`, `link_conflict`, `link_required`, `request_key_conflict`, `source_paused` |
| `429` | `source_cooldown` or source busy, with applicable retry guidance |
| `502` | First attempt encountered `source_unreachable` or `source_data_invalid` |
| `503` | `temporarily_unavailable` or uncertain durable result; check status by key before retrying |

A source admission denial makes no outbound request. Public and operator responses contain no exception dumps, raw page content, credentials or access tokens.

## Operational readiness

Preserve the existing combined MongoDB and identity `/readyz` contract. Add `/readyz/public` to probe MongoDB and the accessible catalog collections without Keycloak. Use the public probe for API Compose health and retain the documented realm verification for normal authenticated startup. API startup and HTTP verification require only the backend services. Public routes themselves use documented JSON responses when persistence is unavailable.
