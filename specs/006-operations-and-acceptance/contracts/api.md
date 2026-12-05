# API Contract for the Frontend Handoff

Use the `/api/v1` prefix for the paths in this contract. Use JSON and the published error envelope. Apply these additions to the Sprint 4, Sprint 5, and Sprint 6 contracts. [Catalog API](../../003-catalog-comparison/contracts/api.md) · [Operations API](../../004-collection-operational-review/contracts/api.md) · [Monitoring API](../../005-monitorings-notifications/contracts/api.md)

## Access and Paging

| Area | Access |
| --- | --- |
| Catalog and history | Anonymous access. Do not call Keycloak or look up a profile. |
| Operations | Require a bearer token and the `manager` or `admin` role. |
| Notifications | Require a bearer token and the `entrepreneur` role. Select visible records of the authenticated owner. An admin has no ownership override. |
| Policy and audit | Use the existing administrator procedure. Profile promotion stays in Keycloak. |

Send `Cache-Control: no-store` on the reads. Use `400 invalid_input` for invalid parameters or a cursor for a different query. Use `401` with a Bearer challenge for missing or invalid credentials on protected routes. Use `403` for a role denial. Use `404` for an absent or cross-owner personal record. Use `503 temporarily_unavailable` for a storage error.

Catalog and operations lists use `items` and `nextCursor`. The final page gives a null cursor. Accept `limit` from 1 to 100. The default is 25. Keep the notification paging rules from Sprint 6. If a request finds no matching records, return `200` with an empty list.

Use opaque cursors. Bind new cursors to the route, normalized filters, and sort order. If the route selects a product, bind its ID too. Keep the existing cursor format readable for unchanged default queries. For new freshness and status queries, carry the first query time in the cursor. This fixes the time comparison across pages. Concurrent writes can still change the data. If filters or sort order change, start without a cursor.

## Public Catalog and Report

| Path | New query parameters |
| --- | --- |
| `GET /catalog/products` | `q`, `brand`, `store`, `availability`, and `sort`. |
| `GET /catalog/stores` | `cursor` and `limit`. Return stores with public offer history. Each item gives `id` and `name`. Sort by name and then ID. |
| `GET /catalog/products/{productId}/history` | `offerId`, `from`, `to`, `store`, and `availability`. |

Use `q` for a case-insensitive and accent-insensitive substring of title, brand, or model. Match a full GTIN as a string. Preserve leading zeros. For `brand`, use a literal substring after case, accent, and space normalization. Use one store ID from `/catalog/stores` for `store`. Accept `available`, `unavailable`, and `unknown` for `availability`.

Use `sort=title` by default. Sort by the existing normalized title and product ID. Use `sort=best_price` for increasing best price, then normalized title and ID. Put products without an eligible price last. If both offer filters are present, match both on the same public offer. Apply filters before selecting a page.

Add these fields to each product list item. Keep the existing product fields.

| Field | Format |
| --- | --- |
| `bestPrice` | The existing price object or null. The price uses BRL cents and gives the payment condition. Use the lowest offer ID to select the price object for a tie. |
| `eligibleOfferCount` | Integer count of offers with an eligible price for the product. |
| `offerCount` | Integer count of distinct publicly visible offers for the product. |

The product summary always uses all public offers for the product. Use the comparison rules for current price eligibility.

History uses the existing descending order by collection time and observation ID. Accept `from` inclusive and `to` exclusive as RFC 3339 times. If both are present, require `from < to`. Use `offerId` to select one offer. Apply store, availability, and time filters to the historical entries. Keep the existing response fields and add `storeId` to help select a store.

If the product lacks public history or does not exist, return `404 product_not_found`. If a valid product history has no match, return `200` and an empty list. A well-formed filter ID without a match also gives an empty list.

Example query and list item fragment.

```http
GET /api/v1/catalog/products?q=filamento&store=robocore&availability=available&sort=best_price&limit=25
```

```json
{
  "bestPrice": {"amountCents": 7990, "currency": "BRL", "paymentCondition": "pix"},
  "eligibleOfferCount": 1,
  "offerCount": 2
}
```

## Operations Dashboard and Lists

All paths in this section start with `/operations/catalog`. Use `domain` as the exact source host after case normalization. Use the existing source list and its added `domain` field for domain choices.

| Path | Additions |
| --- | --- |
| `GET /dashboard` | Accept `domain` and `status`. Give `asOf` and four count entries. Each entry gives `count` and `detailPath`. |
| `GET /sources` | Add `domain` to each source. Keep the other source fields. |
| `GET /offers` | Accept `q`, `domain`, `status`, and `freshness`. Match the observed or linked title and the normalized offer URL. Use `active`, `inactive`, or `paused` for status. Use `current` or `expired` for freshness. Preserve the existing list order. |
| `GET /products` | Accept `q` for title, brand, model, or a full GTIN. Preserve the existing list order. |
| `GET /jobs` | Accept `domain`, `status`, and `operation`. Give the job detail fields and `listedAt`. List the newest order time first, then job ID descending. |
| `GET /reviews` | Add `domain`. Keep `kind` and `status` and the existing order. |
| `GET /reviews/{reviewId}` | Add the optional `observationPreview` object to the existing detail. |

Apply the same text matching to operator titles, brands, and models as in the public catalog. For URL search, use a literal substring of the saved URL. Treat paused offers as `paused`. For the remaining offers, use the saved active flag for `active` or `inactive`.

Dashboard status choices are `current`, `expired`, `failed`, and `pending`. If a request selects one status, return its count entry alone. Without status, return all four entries.

| Count key | Detail path under `/operations/catalog` |
| --- | --- |
| `freshOffers` | `/offers?freshness=current` |
| `expiredOffers` | `/offers?freshness=expired` |
| `failedCollections` | `/jobs?operation=product_retrieval&status=failed` |
| `pendingReviews` | `/reviews?status=pending` |

Include the selected domain in each detail path. A detail path includes the full API prefix. The frontend uses its own page route and passes the same query to the API. Use the same count and list predicates. The counts represent data at `asOf`. A later list read can reflect new records or expiry.

```json
{
  "asOf": "2026-12-04T12:00:00Z",
  "failedCollections": {
    "count": 2,
    "detailPath": "/api/v1/operations/catalog/jobs?operation=product_retrieval&status=failed&domain=store.example"
  }
}
```

Jobs use the existing safe fields and operation names. Accept `category_discovery`, `store_wide_discovery`, and `product_retrieval` for operation. Accept `pending`, `processing`, `retry_wait`, `completed`, and `failed` for status. `listedAt` is the order time. It can be an estimate for a retained job. Use the saved job ID with `GET /jobs/{jobId}`.

The review preview gives only available fields. The preview can include `identity.title`, `identity.gtin`, `identity.brand`, `identity.model`, `identity.variant`, and `identity.packaging`. Packaging can have `description` and `unitCount`. The preview can include `collectedAt`, `availability`, and `price`. Use the existing price object with its payment condition. Exclude identifiers for actors, raw data, and credentials from the preview.

```json
{
  "observationPreview": {
    "identity": {"brand": "Marca", "model": "PLA-1KG"},
    "collectedAt": "2026-12-04T09:00:00Z",
    "availability": "available",
    "price": {"amountCents": 7990, "currency": "BRL", "paymentCondition": "pix"}
  }
}
```

## Notification Labels

Extend `GET /notifications` and `GET /notifications/{notificationId}` with optional string fields `productTitle` and `storeName`. Keep the existing identifiers, order, cursors, and read state. Use the source of `causeOfferId` for the store. If a label source is missing or blank, omit its label.

```json
{
  "productTitle": "Filamento PLA 1 kg",
  "storeName": "Loja exemplo"
}
```

Use the available labels in the list and detail. If a label is absent, show a plain description for the missing label. Keep the ownership error and the existing read update responses. Use the saved read state after refresh.

## Operational Log Summaries

Write one JSON line with event name `canonical_request` for each completed API request. Include `request_id`, `method`, a registered route pattern, the numeric `status`, and `duration_ms`. For unmatched routes, use a fixed route label. Use a server-generated request ID. If the outcome gives an approved error code or context fields, include them.

Write one JSON line with event name `canonical_job_attempt` for each completed worker attempt. Include a unique attempt ID, the operation, the outcome, and `duration_ms`. If the job ID is valid, include it. If the attempt has a source, offer, or domain, include the applicable values. Distinguish completed work, retry, terminal failure, skipped work, and error. Use the actual work result before mapping it to a RabbitMQ acknowledgement.

Keep the detailed store log events. Use allow-listed error reasons and identifiers in new summaries. Exclude credentials, tokens, raw paths and bodies, sensitive query values, and raw errors. Use the existing API and worker log output. The frontend does not read these logs.

## Frontend Acceptance

Open dashboard details with the selected domain and status. Reset pagination after query changes. Show loading, empty, and error states. Use the labels, price rules, and role restrictions in this contract.

Generate OpenAPI from the implemented routes. Include tests that compare the generated contract with the checked-in contract. Give the frontend response examples for success, empty results, and access errors. [Validation guide](../quickstart.md)
