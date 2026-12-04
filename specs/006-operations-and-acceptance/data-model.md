# Data Model for Operations and Acceptance

Use the existing MongoDB collections for reads. A projection is a selected set of fields for a response. Build the catalog summary, dashboard, notification labels, and review preview as projections.

## Catalog and Published History

| Record | Fields and relationships |
| --- | --- |
| `product_identities` | Keep `_id`, `title_normalized`, brand, model, GTIN, variant, and packaging. Add optional `display_title`, `display_variant`, and `display_packaging` strings. If a display value is absent, use its existing value. |
| `catalog_offers` | Use `source_id` and `link.product_id` to connect an offer to its source and product. Keep `normalized_url`, `active`, `paused`, and the existing image. |
| `catalog_sources` | Use `_id` for store filters, `host` for domain filters, and `store_name` for display labels. |
| `price_observations` | Keep `offer_id`, `collected_at`, availability, price cents, and payment condition. Add optional `identity_evidence.title` for new observations. Keep the identity evidence from that collection. |
| `offer_publications` and `catalog_reviews` | Join decisions and reviews to the observation ID. Match an approved status and publication effect in the same review entry. Use offer and observation IDs together for review previews. |

Use one published row per observation in history. Include an initial published decision or a valid current or history-only approval under the existing publication path. Exclude pending and rejected observations. For current reads, a completed current approval takes precedence over a history-only approval on the same observation. If a publication has only a history-only approval, exclude it from current selection even if its saved decision says `published`.

Select the latest current observation per offer by original collection time and observation ID. Then apply freshness, availability, and price rules. The latest observation can remove an older price from comparison. An eligible price is available, non-null, and less than 24 hours old. An observation from the future has no eligible price. The catalog best price uses the same evaluation as comparison for the same time. If prices tie, use the offer with the lowest ID for the summary price object.

Count distinct publicly visible offers for `offerCount`. Count only offers with a currently eligible price for `eligibleOfferCount`. The catalog filter can select an offer from the latest visible public rows. If a request combines store and availability, both must match that same offer. Calculate summary values from the entire product. History applies its filters to each historical observation.

Add a bounded lookup for the latest saved observation title on operator offer search. Also search the linked product title and normalized offer URL. Keep display fields out of matching and uniqueness keys. Match catalog text by both its normalized identity title and its display title.

Store folded search keys for product titles, brand, and model in `search`. A folded key removes case and accent differences. Use Unicode NFD, remove combining marks, convert to lowercase, and normalize whitespace. Use the same steps on queries. Store `identity_evidence.title_search` with new observation titles. Keep GTIN as its existing string. Treat search characters as literal text.

Use one bounded HTML decoder for the API and worker adapter paths. Keep the byte limit at the source boundary. Preserve declared and valid UTF-8 text. Test legacy encodings with known source fixtures. Use `Padrão` and `Uma unidade` for the generated display defaults that correspond to `Standard` and `One unit`.

## Operations Counts and Jobs

| Read | Stored basis |
| --- | --- |
| Fresh and expired offers | Use one current observation per public offer. Use the same freshness definition in the dashboard and offer list. An offer without a current observation belongs to neither count. |
| Failed collections | Use `catalog_jobs` with internal operation `offer.collection` and the safe status `failed`. Apply the job view status rules at the same evaluation time. |
| Pending reviews | Use `catalog_reviews.status = pending`. Apply the same source and review predicates as in the review list. |
| Domain | Join offer jobs and reviews through `catalog_offers.source_id`. Join discovery jobs through their source target. Compare the host from the source. |

Add `catalog_jobs.listed_at` as an optional BSON date in the validator. Set it at insertion for new jobs. Retried work keeps the same value. Use descending `listed_at` and job ID for the list order. Populate missing values once from saved `started_at` or `due_at`, in that order. The legacy value gives an order and does not claim a creation date. Stop the API, worker, and scheduler before applying the backfill. Do not change retry, claim, or dispatch fields.

The job view continues to map open and terminal states to its existing public status values. A future retry time gives `retry_wait`. An open job with attempts and no future retry gives `processing`. An open job with zero attempts gives `pending`. A closed job gives `completed` or `failed` from its outcome.

## Notification Labels and Review Preview

Keep the `alert_notifications` document and its indexes. Select the owner and visible status before listing, sorting, or enriching the results. Resolve labels after pagination. Fetch the product title by `product_id`. Use the display title first. Fetch the store name through `cause_offer_id` and `source_id`. The cause offer can differ from the best offers.

An absent or blank reference omits only its corresponding label. A reference read error on list or detail returns the normal storage error. Keep the response for the existing read update. Keep existing monitoring, rule, group, notification, and publication states.

Join the review to its observation by both IDs. Give only the saved identity fields, time, availability, and price with payment condition. A missing observation gives a review without a preview. A storage error returns the normal storage error. The preview never reads the raw evidence collection.

## Audit and Log Records

Keep the existing structures in `catalog_policy_audit`, `catalog_review_audit`, and `monitoring_audit`. Cover approved source and limit changes through the administrator procedure. If the procedure clears a block, record the actual request-state change.

Add an insert-only `catalog_change_audit` collection for catalog changes. Give each entry a stable string `_id`, actor, action, entity type and ID, time, and allowed before and after values. Use the authenticated local profile for manual changes. Use the existing system actor for automatic changes. Cover product and offer creation, manual and automatic links, reactivation, and known display corrections. For review decisions, use the existing audit and include the changed link or publication facts as applicable.

Save one optional `pending_audit` on the changed product or offer as part of the same conditional write. Flush a prior pending entry before accepting another change to that record. The worker scans pending entries through the existing recovery loop. If the audit exists with the same event ID, clear the pending entry by that ID. If an audit write fails, keep the pending entry. Return a safe error for an uncertain result. Preserve the original before and after values on retries.

Use administrator recovery for pending source policy audit entries. Persist the policy change and its pending entry together. For a block clear, stage the entry on the request-state document that changes. Flush pending entries before the next policy operation. Use one stable identifier for each changed document. Do not put raw evidence, credentials, or URL query values in audit snapshots.

Canonical log lines use the existing process JSON logs. They are separate from saved audit records. Add no log collection. [Log fields](contracts/api.md#operational-log-summaries)

## Indexes, Validators, and Retained Data

- Retain the publication, review, source, offer, ownership, and alert event indexes. Use their existing join and ordering keys.
- Add `(listed_at descending, _id descending)` for recent jobs. Add `(offer_id, collected_at descending, _id descending)` for recent observation lookup.
- Index pending audit identifiers on changed product and offer records. Give `catalog_change_audit` a time index and keep its unique event identifier.
- Update validators before using new fields. Keep the app grants narrow. Give the app insert access to the new audit collection and the minimum reads that recovery needs. Keep policy updates and audit inspection with the administrator.
- Backfill job order and product search keys only for missing values. Generate the same search keys in the product writers and seed paths. Repair English defaults (`Standard` to `Padrão`, `One unit` to `Uma unidade`) on missing display fields. Support an optional local repair manifest (product ID, expected old title, new `display_title`) for retained corrupted titles. Update search keys on the same write. Record each repair as a catalog change. Keep existing keys, links, observations, and timestamps.
- Operate schema initialization twice with retained data. Verify index consistency, unchanged legacy keys, and no duplicate audit records. [Validation guide](quickstart.md)
