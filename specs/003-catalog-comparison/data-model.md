# Sprint 4 Data Model for Catalog and Comparison

This plan uses the existing `price_crawler` database and application user. This document describes MongoDB fields. The API contract describes the HTTP fields. [Current model](../../docs/data-model.md), [API contract](contracts/api.md), [publication decision record](../../docs/adr/0001-separar-observacao-e-publicacao.md).

## Collections and Relationships

A collection is a group of MongoDB records. An index helps MongoDB find records. A validator makes sure that a record has the correct structure.

### `product_identities`

The canonical product identifies the exact variant and package. The collection keeps the existing ObjectId, normalized title, variant description, package description, unit count, and creation and update dates. A normalized title follows the same format across records. The brand, model, and GTIN are optional. A GTIN is a global product identifier.

The API reuses the current validator and identifiers. It uses the same title format as the tool that writes sample data. On a new write, it makes sure that the GTIN checksum is correct and keeps leading zeros. A checksum is a value that helps detect input errors. The API reads existing products under the current rules. Monitorings keep their product references.

### `catalog_sources`

This collection stores the source ID, approved host, store name, category, and rules for URL paths and queries. It also stores the active flag, minimum request interval, limit on active offers, and redirect policy. It stores the adapter version and approval record reference. An adapter reads data from a specific source.

The live system uses one real source and one category. Each normalized host is unique. A project Admin with administrative access applies the source policy. The approval record defines the scope that the Admin can apply. The application reads the policy. [Source approval procedure](research.md#apply-a-source-approval).

### `source_request_state`

This collection keeps one record per source. The record stores the source ID, next permitted start time, current request admission marker, and update time. The marker identifies a request that the application permitted to start. The record can include the block reason and the earliest permitted retry time.

The application uses a conditional write to reserve a request before it contacts the source. The application can restrict a source after a block. The Admin must record a decision under the source policy before the application can clear a block.

### `catalog_offers`

An offer identifies a store page for a product. The record stores an ObjectId, source ID, normalized URL, active flag, dates, and an optional verified link. A verified link connects the offer to its canonical product. It records the product ObjectId, evidence method, evidence reference, actor profile ID, and verification time. It also records the identifiers that the server compared. Existing links can retain variant and package fields. [Offer identity evidence](contracts/api.md#offer-identity-evidence).

A unique index prevents duplicate normalized URLs. One index uses the source and active flag to count active offers. Another index uses the linked product for public reads. The application keeps unlinked offers private. In Sprint 4, an operator can approve a link for an unlinked offer or submit the same decision again. Link reassignment and removal belong to future work.

### `collection_attempts`

A collection attempt records a request for data from one offer. It stores the request UUID, offer ID, source ID, actor profile ID, start time, and state. It can include a safe error code, a retry time, and a completion time. A UUID identifies a request.

The request ID is unique. The index uses the offer, start time, and status to find attempts and resolve interrupted attempts. If a different offer uses the same key, the API returns a conflict. A new collection uses a new key.

### `price_observations`

An observation is a record of facts from one collection. It uses the collection UUID as its ID. It stores the offer ID, original collection time in UTC, adapter version, and normalized evidence for identity and stock. It also stores availability and can include a positive price in BRL cents and a payment condition.

The application saves at most one observation per attempt. The application does not change a saved observation. For available stock, the observation must include a valid public price and payment condition.

For unavailable or unknown stock, a price is optional. The application stores only valid prices. If the transfer or parser fails, the application writes no valid observation. A parser reads facts from the source page.

### `offer_publications`

A publication decision controls access to an observation in public reads. The record uses the observation UUID as its ID. It stores the offer ID, original collection time, decision time, and a stable reason. The initial decision is `published` or `held`.

The application adds at most one initial decision per observation. It does not change that decision. The index uses the offer, decision, original collection time, and observation ID for current prices, median prices, and history. The application copies the original time from the observation for lookup only. A future review can add its own records.

### `collection_evidence`

This collection stores the collection UUID and a short excerpt for evidence or debugging. It also stores the time of capture and the expiry date. The application removes sensitive data from the excerpt. The application restricts access to this collection.

TTL means time to live. The TTL index uses the expiry date and `expireAfterSeconds: 0`. The application sets the expiry date to 30 days after collection. If an excerpt expires, the application stops returning it. The application keeps normalized facts and publication decisions.

### Rules for New Records

The new collections use strict/error validators. The API makes sure that referenced records exist before it writes new records. It stores prices as exact 64-bit integers within the safe range for JSON integers. It accepts unit counts in the existing positive BSON int32 range. The API uses BSON dates and compares times with the original collection time in UTC.

The adapter reports success only for valid data from the source. If reliable stock data disagree, the adapter records unknown stock.

## State Transitions and Recovery

### Register an Offer

The API registers the offer with its normalized URL and approved source. The single Sprint 4 API process examines registrations for each source one at a time. It looks for a duplicate before it applies the limit on active offers. If it finds a duplicate, it directs the operator to the existing offer. At the limit, it rejects new offers and can still collect existing offers. If writes occur at the same time, the unique index prevents a duplicate.

The API compares the GTIN or the brand and model in the evidence with the canonical product. It does not compare variant or package descriptions or unit counts. It uses a conditional update to add the verified link only while the offer has no link.

### Start a Collection

The single API process claims the UUID for the collection and processes one collection at a time for each source. It resolves a previous incomplete attempt for the offer before it permits a new attempt. It makes sure that the source and link have approval. It saves the attempt and the request admission marker before it contacts the source.

The API initially saves a next start time that includes the request time limit and the required interval. If collection ends normally, the API uses the actual start time and the approved interval. It applies the same policy separately to each approved redirect. After a block, the API records the pause and the applicable retry time.

If a marker remains after restart, the API stops live collection from that source. Keep live collection stopped until the Admin records a decision under the source policy. The API can recover saved observations without contacting the source. A pause or cooldown denies only new store requests. If a new request fails admission, its key stays unused.

### Save the Result

For valid data, the API writes the evidence it retains, then the observation. It writes the publication decision next and waits for MongoDB to report that it saved the decision. For an error, the API records a safe result for the operator. A missing or conflicting source identity produces no new publication.

Public reads require a `published` decision, the referenced observation, and an approved link. A saved decision proves the result. An interruption during the attempt status update does not change that result. The API must find the saved decision before it reports success.

### Read Collection Status

The single API process tracks active collection and recovery keys in memory. It marks a key active before it saves a new attempt. It clears the key after the work ends. A restart clears this memory. The API uses saved outcomes first and uses current process activity to report `processing`. [Status rules](contracts/api.md#read-collection-status).

If a saved attempt is inactive, the status read uses the observation to report the type of interruption. If it finds a saved observation without a decision, the API returns `publication_pending`. If no observation exists, the API returns `collection_interrupted`. The status read changes no records and makes no store request.

### Recover an Attempt

If the request key identifies a saved decision, the API returns that result. If the key identifies only an observation, the API writes the missing decision without contacting the source. If an interrupted attempt has no observation, the API reports the interruption. If the source policy permits a new collection, the operator can start it with a new key.

The application keeps evidence without an observation private until the evidence expires. Reading the status does not change records. If MongoDB gives no clear answer to a write, the API reads by key before it writes again. If writes conflict, the API reads the record that MongoDB saved.

### Compare Published Prices

For each offer, the API selects the latest published observation by its original collection time. If times match, the API uses a stable identifier to select one observation. The API then examines availability, price, and age. The price expires at exactly 24 hours.

A newer published observation with unknown or unavailable stock replaces an earlier one with available stock. A held or failed attempt leaves the published state in place. The API compares eligible offers for the same canonical product and includes ties. The public catalog includes a product only after an approved linked offer enters the published history.

### Hold a Price Anomaly

An anomaly is an unusual price change. The median is the middle value of a set in order. For two middle values, the median is their exact average.

The API uses up to seven earlier valid published prices for the same offer. The rule requires at least five prices. It excludes held records, rejected records, and the candidate observation. The API uses exact arithmetic to apply the 20% threshold, including a decrease of exactly 20%. It records a held decision privately.

The public history uses the original observations and the same publication records. A published observation with unavailable or unknown stock can have no price.

## Existing Installation Upgrade

### Collections and Indexes

In `make init-db`, use the existing initialization process to add the new collections, strict validators, and indexes. Keep the definitions, documents, IDs, sample data behavior, and indexes for all three existing collections. Accept the planned TTL index for evidence and reject other differences in TTL or indexes.

If the data or metadata are incompatible, give a safe error message. If initialization stops after some changes, use the same process again without a reset or new sample data.

### Application Role

If the application role is absent, create it. If its permissions exactly match Sprint 3, add the new permissions in one administrative operation. Compare the result with the full set of permissions for Sprint 4. On subsequent use, accept an exact match and reject other differences. Keep existing passwords and identity data. Keep the existing restrictions, including the ban on product updates and deletions.

### Application Permissions

Give the application permission to add a product. Give it permission to read source configuration. For source request state, offers, and attempts, give it the read, add, and update permissions that it needs. Give it only read and add permissions for observations, decisions, and retained evidence.

Deny changes to Admin source policy and deletion of catalog or history records. Keep the administrative procedure that sets these permissions separate from application startup and application credentials.

### Upgrade Tests

Do tests for a new installation and for retained Sprint 3 data with two owners. Do tests for repeated initialization, a partial upgrade, and unexpected differences in role permissions or indexes. Make sure that the existing application credentials still work. Use stored identifiers to examine the upgrade and restart before you add sample data. [Quickstart](quickstart.md).
