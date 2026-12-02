# Data Model

Reuse Sprint 4 collections where their meaning stays the same. Add fields and indexes with an upgrade that preserves old records. The prefix `infra/mongodb/` refers to the coordination repository.

| Record | Fields and constraints |
| --- | --- |
| Source policy | Keep `scope` as `live` or `test`. Require `discovery_mode` with value `category` or `store_wide` for enabled discovery. Require at least one approved entry URL for enabled discovery. An absent mode disables discovery. Keep the approval reference, host, paths, queries, redirects, adapter version, and configured limits. |
| Domain admission | Use one record per normalized domain. Save the owner token, lease expiry, last request start, earliest next start, and block ID. Use a shared atomic claim. Set the request deadline before lease expiry. Prevent an expired claim from clearing a newer claim or a block. Save source clearance separately from offer reactivation. |
| Offer | Keep the unique normalized URL and link. Add next due time, consecutive failed cycle count, and pause state. The initial count is zero. Increment once per failed cycle. Reset on valid collection. Pause at five consecutive failed cycles. |
| Match decision | Require an offer, method, evidence, decision, and decision time. If the product candidate is known, include it. Require an actor and nonblank reason for manual decisions. Keep at most one current approved link per offer. Enforce exact variant and package agreement. |
| Collection intent | Require a cycle UUID and a target. The target is a source for discovery or an offer for retrieval. Keep at most one open intent per operation and target. Save due time, request origins, dispatch state, claim token, lease expiry, attempt count, retry time, and outcome. |
| Request key | Require a UUID and an offer. The UUID identifies one offer and one cycle. Keep aliases for manual keys that refer to the same open cycle. |
| Observation | Use the cycle UUID as the observation ID. Keep the original collection time immutable. Store optional price in BRL integer cents and stock as `available`, `unavailable`, or `unknown`. Raw evidence expires after 30 days. |
| Review | Require an observation or match target, status, and reason. Only an authorized operator can make a final manual decision. Require actor, time, and nonblank reason for a final manual decision. Allow at most one final decision for a review. |
| Publication | Use the observation ID as the unique reference. Keep the original collection time. Public reads sort by collection time and observation ID. Only an approved link and a published decision permit a public result. |
| Audit record | Save actor, action, entity, time, and before and after values. Keep audit records after raw evidence expires. |

## State and recovery

An intent starts as pending. When the intent is due, a worker claims it. A retry saves a later due time. The next request must obey backoff with jitter, `Retry-After`, and domain admission. A source block takes precedence over a saved retry time. A final attempt saves the outcome. Only the worker with the current claim token can write the outcome. The worker scans at startup and every ten seconds. It can send an unsent job, send a due retry, or reclaim a job with an expired lease. It completes stored results without another store request.

Use stable IDs for each persisted effect. If a worker stops between writes, recovery finishes missing effects from saved facts. Acknowledge after the durable outcome or retry state exists. Tests must include an interrupted write and a lost broker confirmation. Public reads never recover or start work.

Price expiry uses the original observation time. At equal collection times, use the observation ID as the stable order. Public reads use saved publication records.

## Dispatch

Store dispatch state on the intent. Claim dispatch atomically before sending. Use a claim with an expiry so that recovery can send after a publisher stops. Send the job UUID as the message body. Use the routing key for the saved operation.

Mark dispatch complete only after a positive publisher confirmation with no return. If a send fails or its confirmation is lost, keep the job eligible for recovery. A late confirmation must apply only to the same dispatch claim. It cannot replace the current result or retry state. A retry prepares a new dispatch on the same job. If a delivery is invalid, reject it without requeue. If the job is closed, active, or due later, acknowledge the duplicate. A duplicate causes no store request.

## Due selection

Keep discovery timing in a separate runtime record keyed by source ID. Save the approval reference and mode on each discovery intent. Reject stale intent scope before store access. Keep source policy read-only for the runtime account. A new enabled source is due immediately. Set the next discovery time to 24 hours after the prior cycle starts.

Keep offer timing on the offer. A newly discovered offer has no prior collection time and is due immediately. Discovery saves one offer for each accepted normalized URL. Rediscovery preserves its collection schedule. For an existing offer without a saved due time, use the latest cycle start plus six hours. If no earlier cycle exists, make the offer due immediately. Set the next recurring due time to six hours after the cycle starts. A manual cycle uses the same rule.

Find only due targets with active approval and no pause. Keep one open intent for each source discovery or offer retrieval. If a cycle remains open at its next due time, keep its intent. The worker owns recovery. Create one overdue intent after downtime. Before it creates an intent, the service must use the current due time and approval. Reject stale results from a prior scan. Keep retry timing on that intent. A retry does not change the recurring due time. A review or publication decision does not change it.

Advance due time only with a durable cycle start. If a start write stops partway, finish it from the saved intent. Use the same stable cycle ID on recovery. Preserve original observation times for price expiry and history.

## Shared writes and upgrade

Use one recoverable capacity reservation per source. Count active offers and in-flight registrations against the limit. Apply the current limit to new registrations and reactivation. If the active count exceeds a lower limit, keep existing offers active. Deny admission at or above the current limit. Recover reservations after restart. If the operation finds the existing normalized URL, release the reservation.

If published history exists, keep the link on its current product. Preserve the Sprint 4 link until review records the new evidence. A manager can reject an uncertain match without changing history.

Keep the initial publication decision immutable. Append a review with its publication result. A public result can use an initial publication or a held decision with approval for publication. The median uses the same publication rule. Use the same order for comparison and history. Expired approvals and rejected reviews cannot participate.

Keep unique host and normalized URL indexes. Replace the unique environment scope index to permit multiple controlled domains. Extend the role migration to accept the exact Sprint 4 grants. Stop on custom grants and report the differences.

If an observation requires identity review, complete that review first. Apply the anomaly rule before the observation can enter public views.

Recheck the active approval before each network request. If a policy change removes permission, end the old job without a store request.
