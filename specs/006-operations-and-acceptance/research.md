# Design Research for Operations and Acceptance

The coordination branch is `sprint-7-planning`. The source review used the sibling backend at `95fbaba` and frontend at `47de3e8`. Both contained local changes. [Sprint 7 and Sprint 8 specification](spec.md)

## R1. Public reads and publication

Decision. Extend the existing public repository, handlers, and services. Use MongoDB queries over saved offers, observations, publication decisions, and reviews. Use the same current price rules for catalog, comparison, and operations.

Reason. The catalog already joins the published history. The comparison already measures freshness from the original collection time. History can include an approval with a `history_only` effect. Current prices must exclude that effect. Select one current observation per offer before the product price calculation. Keep historical visibility independent of current price eligibility.

Other approach. A separate read model needs synchronization, recovery, and a migration. The existing joins support the queries for this sprint. Measure them with the controlled catalog before adding indexes beyond those in the design. [Sprint 4 query design](../003-catalog-comparison/research.md) · [Sprint 5 publication contract](../004-collection-operational-review/contracts/api.md)

## R2. Operations lists and metrics

Decision. Compute dashboard counts and list results with the same query predicates. Resolve the domain from the saved source. Use the current job view for status. Save an immutable list order time for each job.

Reason. A failed discovery must stay out of the failed collection count. Job retry times can change. The existing `due_at` and `started_at` fields cannot give a stable ordering for retries. A one-time fallback can put retained jobs in order without claiming a creation time.

Other approach. Browser counts from existing pages can miss records. A browser job history also loses records between sessions. Use saved records for both views. [Sprint 5 API](../004-collection-operational-review/contracts/api.md)

## R3. Notification labels and review evidence

Decision. Resolve labels after the personal notification read selects records by owner and visibility. Use the cause offer for the store name. Read normalized review evidence by observation ID and offer ID after the operator role check.

Reason. The monitoring repository already filters by owner. The app account can read the product, offer, and source facts. A publication trigger can come from an offer outside the set of tied best offers. The saved review observation gives the evidence that existed at collection time.

Other approach. Saving notification labels in the delivery path needs recovery changes and a backfill for older alerts. Read enrichment preserves the current delivery path. Raw store content can contain unrelated data. Use the normalized observation. [Sprint 6 notification contract](../005-monitorings-notifications/contracts/api.md)

## R4. Catalog changes and audit

Decision. Keep policy, review, and monitoring audit records. Add missing change coverage with a saved audit entry on the same document write as the change. Flush that entry to the applicable audit collection with a stable identifier.

Reason. Compose uses standalone MongoDB. The monitoring module already saves pending audit entries and retries them. Use the same recovery pattern for missing catalog actions. Keep source policy recovery in the administrator procedure.

Other approach. A log message cannot prove that the database saved a change. Separate writes without recovery can lose audit entries after a process stops. A replica set for transactions requires a change to the approved stack. [Source policy procedure](../../docs/catalog-source-policy.md) · [Sprint 6 audit design](../005-monitorings-notifications/data-model.md)

## R5. Request and worker summaries

Decision. Add one summary at request completion and one at worker attempt completion. Use the existing JSON logger and approved fields. Keep the existing detailed store request logs.

Reason. The API error handler sets the final response status. The worker can acknowledge a message after it requeues a job. Its return value alone cannot distinguish success from retry.

Other approach. Logs from individual handlers miss failures that occur before a handler. An extra log service adds infrastructure. Use the existing process logs. [Stripe engineering article](https://stripe.com/blog/canonical-log-lines)

## R6. Portuguese source text

Decision. Decode supported response encodings at the adapter boundary. Keep normalized identity keys. Give user-visible product text its own value. Use Portuguese for generated defaults and correct retained values only from known evidence.

Reason. Matching uses normalized fields. A display correction must preserve links and identifiers. The current generator writes English labels for missing variant and package descriptions. Retained text with unknown origin cannot support a reliable repair.

Other approach. A global string replacement can change valid user input or identity fields. Use a guarded correction for each known record. [Frontend critique](../005-monitorings-notifications/frontend-ux-critique.md)
