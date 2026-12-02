# API Handoff for Collection and Operational Review

This contract proposes a Sprint 5 addition to the [Sprint 4 API](../../003-catalog-comparison/contracts/api.md). The implementation must give the partner the generated OpenAPI and a sample response for each outcome.

## Access and routes

Use JSON under `/api/v1`. Require a valid bearer token and a `manager` or `admin` role on `/operations/catalog`. Keep the Sprint 4 public routes anonymous. Keep existing monitoring permissions and ownership. Use no-store responses for operational reads.

| Method and path under `/operations/catalog` | Input and result |
| --- | --- |
| `GET /sources` | Keep existing fields. Add `discoveryMode`, `activeOfferLimit`, and `state`. Use `category`, `store_wide`, or null for the mode. Use `active` or `blocked` for the state. |
| `POST /sources/{sourceId}/discoveries` | Accept an empty body and a UUID in `Idempotency-Key`. Use the selected policy. Return `202` for new or pending work. Return `200` for a saved final outcome. |
| `POST /offers/{offerId}/jobs` | Accept an empty body and a UUID in `Idempotency-Key`. Return `202` for new or pending work. Return `200` with the saved outcome for completed work. |
| `GET /jobs/{jobId}` | Return the current job and safe retry guidance. A read causes zero writes and zero store requests. |
| `GET /reviews` | Return private identity and anomaly reviews. Accept `kind`, `status`, `cursor`, and `limit`. Apply Sprint 4 paging rules. |
| `GET /reviews/{reviewId}` | Return the review, permitted evidence, and decision. If the collection time is known, include it. |
| `PUT /reviews/{reviewId}/decision` | Accept `decision` and a nonblank `reason`. Accept `approve` or `reject`. For identity approval, require the identity fields in this contract. Return `200` for a repeated identical decision. Return `409 review_conflict` for a different final decision. |
| `PUT /offers/{offerId}/reactivation` | Accept a nonblank `reason`. Return `200` for an active offer or successful reactivation. At or above the current limit, deny reactivation of an inactive offer. Leave source blocks in effect. |

Only the Admin applies and clears source policy with the [coordination procedure](../../../docs/catalog-source-policy.md). The browser shows the selected mode and state. The browser shows the coordination procedure for policy changes. The API accepts discovery requests only for the current approved mode.

## Job and review responses

A job response gives `id`, `operation`, `sourceId`, `status`, and `attemptCount`. If applicable, include `offerId`, `collectedAt`, `retryAt`, and a safe `reason`. Operations are `category_discovery`, `store_wide_discovery`, and `product_retrieval`. Status values are `pending`, `processing`, `retry_wait`, `completed`, and `failed`. A completed discovery gives the counts of new, duplicate, and denied URLs. A completed collection gives an outcome of `published`, `held`, or `identity_review`.

A review response gives `id`, `kind`, `offerId`, `status`, and `reason`. Kinds are `identity` and `anomaly`. Status values are `pending`, `approved`, and `rejected`. If applicable, include `productId`, `observationId`, `collectedAt`, `decidedAt`, and `publicationEffect`. Use `current`, `history_only`, or `none` for the publication effect at decision time.

For identity approval, require `productId`, `evidenceMethod`, and a nonblank `evidenceReference`. Use `observedGtin` for `gtin`. Use `observedBrand` and `observedModel` for `brand_model`. Require nonblank `observedVariant` and `observedPackaging.description`. Require a positive whole number in `observedPackaging.unitCount`. Compare the identity and package facts with the canonical product. If the evidence conflicts, return `400 identity_mismatch`.

## Sprint 4 compatibility

Keep the legacy collection routes and saved request keys. Route new legacy collection work through the same intent path. Keep its link requirement and response shape. Use its existing `202 processing` outcome for queued work. Map pending and retry waits to `processing`. Map `identity_review` to `held`. Preserve terminal `published` and `failed` values. New links and new publications need Sprint 5 identity evidence. Use the review route for new detailed outcomes.

Keep public identifiers, paging, sort order, error format, and response fields. An approved current result can change comparison immediately. An older approved result that remains valid can enter history alone. An expired approval needs a new collection. [Public API](../../003-catalog-comparison/contracts/api.md#public-reads).

## Errors and browser flow

Use one error shape with `code` and `message` for readiness, middleware, route, and module errors. Preserve published codes and headers. Include only permitted details. Keep `fieldErrors`, `existingOfferId`, and `retryAt` for the documented cases.

Use the Sprint 4 error envelope. Include field errors for invalid input. Return `401` for invalid credentials and `403` for a role denial. Return `404` for absent records. Use `409` for a conflicting key, final decision, block, or offer limit. Use `429` with retry guidance for temporary admission denial. If storage cannot determine the outcome, use `503`.

After a lost response, use the same key and target. For saved work, use the returned job ID to read status. Show empty and error states, safe reasons, and retry times. Show active pauses and approved results with their original collection time. Keep operational records private.
