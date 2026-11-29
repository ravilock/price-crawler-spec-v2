# REST Contract for Catalog, Comparison, and Operator Intake

The API uses JSON under `/api/v1`. Add these endpoints to the generated Swagger contract. Keep the existing profile and monitoring routes, errors, and ownership rules. Use HTTP status and stable error codes for recovery. The partner uses this contract for the frontend.

## Public reads

The public endpoints accept anonymous requests without a profile lookup or a call to Keycloak. They exclude collection evidence, approval metadata, held observations, actor identities, and private monitorings.

| Method and path | Result |
| --- | --- |
| `GET /catalog/products` | Return `200` with items in order by normalized title and ID. Each item has `id`, `title`, `variant`, and `packaging`. If the brand or model is known, include it. For an empty catalog, return an empty collection. Include a product only after an approved offer enters the published history. |
| `GET /catalog/products/{productId}` | Return `200` with the product identity, published offer summaries, and `bestOfferIds`. Include all offers that tie for the minimum. If no price qualifies, return an empty list of best offer IDs. Each summary identifies the offer with `id`, `store`, and the approved `url`. It gives `price`, `availability`, `collectedAt`, `freshness`, and `eligible`. |
| `GET /catalog/products/{productId}/history` | Return `200` with published entries in descending order by original collection time and observation ID. Each entry has `observationId`, `offerId`, `store`, `collectedAt`, `availability`, and `price`. |

If a product does not exist or has no public history, comparison and history return `404 product_not_found`. For an invalid path ID or cursor, return `400 invalid_input`. A read error returns `503 temporarily_unavailable`. The response for an empty list is `200`. Product and offer IDs use ObjectId hex strings. Timestamps use UTC and RFC 3339.

If the observation has no price, return null. Otherwise, the price includes `amountCents`, `currency: BRL`, and `paymentCondition`. Pix is a payment condition. Stock state is `available`, `unavailable`, or `unknown`. Freshness is `current` or `expired` and uses the original collection time. Freshness alone cannot qualify a price.

Use a no-store policy for comparison data. A refresh then uses the current time to calculate expiry.

List and history reads accept an optional opaque cursor and a `limit`. A cursor identifies the start of the next page. The default limit is 25 and the maximum is 100. Return `items` and `nextCursor`. Use null for `nextCursor` at the end. Reject a cursor for a different route or product. Use a stable sort key and ID. Apply the same paging rules to operator lists.

## Operator reads and commands

Each call requires a valid bearer token and an effective `manager` or `admin` role. Get the actor from the authenticated profile. Use no-store responses. Reuse token validation and profile provisioning. Keep the entrepreneur role and ownership checks for monitoring.

Apply source approvals outside the HTTP API. [Source approval procedure](../research.md#r1-real-source-selection-and-approval).

| Method and path | Request and result |
| --- | --- |
| `GET /operations/catalog/sources` | Return active approved sources with their IDs, names, and categories. This endpoint reads source policy. |
| `GET /operations/catalog/products` | Return products that the operator can link. Include products without published history. |
| `PUT /operations/catalog/products/{productId}` | Create the product with a random ObjectId-shaped ID from the client. Keep that ID across retries. Accept `title`, `variant.description`, `packaging.description`, and `packaging.unitCount`. Accept optional `brand`, `model`, and `gtin`. Return `201` for a new product. If the normalized values match, return `200`. Otherwise, return `409 product_conflict`. This endpoint does not update products. |
| `GET /operations/catalog/offers` | Return the private list of offers and their link status. |
| `POST /operations/catalog/offers` | Accept `sourceId` and `url`. Return `201` with the offer and its detail location. If the normalized URL exists, return `409 duplicate_offer` with the existing offer ID. |
| `GET /operations/catalog/offers/{offerId}` | Return the source, normalized URL, link status, and verified facts. If the last collection summary exists, include it. |
| `PUT /operations/catalog/offers/{offerId}/link` | Use the required identity evidence. Return success for the same link and evidence. Return `409 link_conflict` for an incompatible existing link. [Offer identity evidence](#offer-identity-evidence). |
| `POST /operations/catalog/offers/{offerId}/collections` | Require an empty body and a client-generated UUID in `Idempotency-Key`. Use the collection rules for new requests and retries. [Collection outcomes and recovery](#collection-outcomes-and-recovery). |
| `GET /operations/catalog/offers/{offerId}/collections/{requestId}` | Use the status rules for that offer and UUID. Reading status causes no store requests or database writes. [Read collection status](#read-collection-status). |

### Offer identity evidence

The link request requires `productId`, `evidenceMethod`, `observedVariant.description`, `observedPackaging.description`, `observedPackaging.unitCount`, and `evidenceReference`. The operator supplies a nonblank reference to evidence for the exact variant and package. The server records the reference and compares the fields. An evidence reference alone cannot establish identity.

| Evidence method | Required identifier fields | Server comparison |
| --- | --- | --- |
| `gtin` | `observedGtin` | Require a valid GTIN format and check digit on both values. Keep leading zeros. Require equality with the canonical GTIN. |
| `brand_model` | `observedBrand` and `observedModel` | Require nonblank brand and model or MPN. Require equality with the canonical brand and model after normalization. |

For both methods, normalize the descriptions by trimming, collapsing whitespace, and converting to lowercase. Apply the same rule to brand and model. Require exact variant and package descriptions after normalization. Require the same positive whole-number unit count.

Reject a missing canonical product as `404 product_not_found`. Reject missing or malformed fields as `400 invalid_input`. Reject conflicting values as `400 identity_mismatch`.

During collection, the adapter must supply the identifier fields for the approved method. The server compares them with the saved link. It also compares other available identifiers with the known canonical values. It compares variant and package facts that the source gives.

If a required identifier is missing or invalid, record a failed attempt with `source_data_invalid` and reason `identity_missing`. If an available identity fact conflicts, record a failed attempt with `source_data_invalid` and reason `identity_mismatch`. Both results leave the last publication unchanged. If the source omits variant or package facts, the recorded link evidence supplies those facts.

### Collection outcomes and recovery

A response gives `requestId`, the offer ID, and the status. If available, it adds the original `collectedAt`, a safe reason, and `retryAt`. The status is `processing`, `published`, `held`, `failed`, or `interrupted`. A key belongs to one offer. If a request uses that key for a different offer, return `409 request_key_conflict`.

| State for this offer and key | Result of a POST |
| --- | --- |
| No attempt | Apply source approval, pause, and cooldown rules before admitting a store request. If the source permits it, start one collection. If it denies the request, return the policy error and leave the key unused. |
| Active attempt | Return `202 processing` without a second store request. |
| Inactive attempt with a saved observation and no decision | Complete the missing decision from the saved observation without a store request. Return `200` after the decision exists. If the API cannot determine the result, return `503`. |
| Saved outcome | Return `200` with the same outcome. Make no store request. |
| Interrupted attempt without an observation | Return `200` with status `interrupted` and reason `collection_interrupted`. If the operator needs another collection, use a new key under the current source rules. |

Read an existing attempt for the offer and key before applying policy for new store requests. Source pauses and cooldowns restrict new store requests. They do not restrict authorized status reads or recovery that uses only stored data. After a lost response, read status for the same key before sending another POST. If the key is absent, the client can submit it again under the source rules.

### Read collection status

Use the first matching row for the requested offer and key. A saved publication decision takes precedence over the attempt record. A persisted `processing` state alone does not show that the current API process is doing the work. If storage cannot supply the status, return `503 temporarily_unavailable`.

| Condition | GET response | Client action |
| --- | --- | --- |
| No attempt exists for the requested pair | Return `404 collection_not_found`. | If necessary, submit the same key under the current source rules. |
| A saved outcome exists | Return `200` with the saved outcome. | Use that outcome. |
| The current API process has active work for this key | Return `200` with status `processing`. | Read status again later. |
| The attempt is inactive and has an observation without a decision | Return `200` with status `interrupted`, reason `publication_pending`, and the original `collectedAt`. | Submit the same key with POST to complete the decision without a store request. |
| The attempt is inactive and has no observation | Return `200` with status `interrupted` and reason `collection_interrupted`. | If necessary, start collection with a new key under the current source rules. |

### Errors

Use the existing `code` and safe `message` fields. A catalog error can include `fieldErrors`, `existingOfferId`, or `retryAt`. Use the input field name as the key in `fieldErrors`. Give field-specific corrections for missing fields, types, formats, and unit counts.

| Status | Representative outcome |
| --- | --- |
| `400` | `invalid_input`, `url_not_approved`, or `identity_mismatch`. |
| `401` | Missing, invalid, or expired credential. Include the Bearer challenge. |
| `403` | The role lacks access. |
| `404` | The product, offer, or request does not exist in the requested scope. |
| `409` | `duplicate_offer`, `offer_limit_reached`, `link_conflict`, `link_required`, `request_key_conflict`, or `source_paused`. |
| `429` | `source_cooldown` or a busy source. Include the applicable retry guidance. |
| `502` | The first attempt returns `source_unreachable` or `source_data_invalid`. |
| `503` | `temporarily_unavailable` or an uncertain result. Read the status by key before trying again. |

A source admission denial causes no store request. The public and operator responses exclude internal error details, raw page content, credentials, and access tokens.

## Operational readiness

Keep the combined MongoDB and identity contract at `/readyz`. Add `/readyz/public` to examine MongoDB and the accessible catalog collections without Keycloak. Use the public probe for API health in Compose. Remove the API startup dependency on Keycloak. Start Keycloak explicitly and retain `make check-realm` for normal authenticated startup. If storage is unavailable, the public endpoints give documented JSON errors.
