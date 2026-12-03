# Design Decisions for Monitorings and Notifications

Date 2026-12-03. Feature 005, Sprint 6.

## Extend Existing Monitoring Module

- Decision: Extend `internal/monitoring` in the backend repository with rules, notifications, interest groups, audit records, and rule evaluation.
- Rationale: Sprint 3 already delivers the monitoring CRUD, owner isolation, and HTTP middleware. Extending this module keeps one owner boundary and avoids duplicate code.
- Alternatives considered: Create a separate notifications module. A separate module splits monitoring lifecycle hooks, such as delete and reactivation, across two packages.

## Unbounded Live-Rule Reconciliation and Canonical Approval Time

- Decision. Reconcile direct publications and current approvals. Exclude `history_only` observations from event recording and price evaluation. Scan every ten seconds from the earliest live rule `period_started_at`. Reconcile the product before a claim. Repair the review that published the observation before saving its event. Use `decided_at` from that review for `visible_at`. An identity approval with `publication_effect == "none"` cannot supply that time. Keep `offer_publications` insert-only. Upsert `alert_publication_events` and dispatch `publication.alert` through RabbitMQ on `crawler.jobs`.
- Rationale: Scanning from the earliest live rule boundary preserves valid alerts even after downtime longer than 24 hours and recovers any paused writer. Keeping `offer_publications` insert-only respects Sprint 5 role grants and preserves retained data. Using `catalog_reviews.decided_at` as the canonical `visible_at` guarantees identical event timestamps regardless of which scan runs first.
- Alternatives considered: Update `offer_publications` during repair, allow `history_only` approvals to trigger alerts, or use a 25-hour window. Those choices violate insert-only grants, trigger alerts on stale history, or lose alerts after extended downtime.

## Full-Tuple Historical Evaluation and Rule Creation Boundary

- Decision. Use the time of the publishing decision for `visible_at`. Set `effective_at` to the later of `collected_at` and `visible_at`. Reconcile the product before the worker claims the next pending event. Use ascending `(effective_at, collected_at, observation_id)` order. Limit `S(E)` to observations with `(O.effective_at, O.collected_at, O.observation_id) <= (E.effective_at, E.collected_at, E.observation_id)`. Require `E.effective_at < O.collected_at + 24h`. Store the same three-part cursor `(last_effective_at, last_collected_at, last_event_id)` on `alert_rules`. Set `rule.period_started_at = now` on creation. The new rule ignores earlier pending events.
- Rationale: Strict `< 24h` expiry matches `public.go` comparison rules so alerts never fire on prices that public views treat as expired. Bounding `S(E)` by the full three-part tuple prevents a later event with the same `visible_at` from leaking into an earlier evaluation. Setting `rule.period_started_at` to the rule creation time stops a new rule from firing on events from before it existed.
- Alternatives considered: Accept prices at exactly 24 hours (`<= 24h`), filter `S(E)` by `visible_at` alone, or copy an older `period_started_at` from the monitoring. Those choices diverge from public comparison or allow out-of-range events.

## Exact Eligibility Continuity and Cooldown

- Decision: Track `eligible_until` on each rule as the maximum `collected_at + 24h` across all eligible offers of the product in `S(E)`. When `S(E)` is empty, clear `eligible_until` and clear the any-drop reference without re-arming target rules. Product-level continuity holds only while `eligible_until` exists and `E.effective_at < eligible_until`. During the six-hour cooldown, update the reference and create no notification. Reactivation clears any remaining six-hour cooldown.
- Rationale: A simple 24-hour check fails in two cases. An offer can become unavailable early, or another eligible offer can keep the product valid. Using strict `< eligible_until` matches public price expiry. Clearing the cooldown on reactivation starts a clean evaluation period.
- Alternatives considered: Compare only `event_time - reference_at <= 24h`, tie continuity to one offer, or keep cooldown across reactivation.

## Fenced Monitoring Lifecycle, Rule Deletion Commit, and Recoverable Audit

- Decision. Use `monitorings` as the authority for lifecycle state. Commit each notification through the rule and monitoring conditions in the data model. Use `visible` or a saved commit ID as proof of a completed commit. Remove commit IDs only after their notifications become visible. Return only visible notifications from the API. On deletion, mark the monitoring as `deleting`. Make its committed notifications visible. Stop each rule and save its pending audit entry before removing the monitoring. Append pending audit entries on rules, groups, and items. Remove each pending audit entry after its upsert succeeds.
- Rationale: Checking saved commit proof first prevents a retry after deactivation from deleting an already-committed notification. Committing on `alert_rules` with `deleted_at: nil` closes the race with single-rule deletion. Appending to a `pending_audits` array prevents consecutive changes from overwriting an unflushed audit entry.
- Alternatives considered: Re-check `lifecycle_version` during recovery, overwrite a single `pending_audit` field, or omit `rule_delete` audits during monitoring deletion. Each alternative can lose committed notifications or audit records.

## Creation-Time Rule Evaluation and Recovery

- Decision: On rule creation for an active monitoring, insert `alert_rules` with `period_started_at = created_at` and `initial_eval_pending = true`. For an inactive monitoring, set `initial_eval_pending = false`. On monitoring reactivation, clear `initial_eval_pending = false` on all live rules so each rule evaluates on the next valid price. Both the API fast path and worker recovery reconstruct `S(rule.created_at)` from immutable `offer_publications`, `catalog_reviews`, and `price_observations` using `O.effective_at <= rule.created_at` and `rule.created_at < O.collected_at + 24h`. On tied lowest offers at creation time, sort `tied_offer_ids` ascending and pick the first as `cause_offer_id`. Before evaluating any later event `E` on a rule with `initial_eval_pending == true`, run the creation-time evaluation at `rule.created_at` first.
- Rationale: Clearing `initial_eval_pending` for inactive monitorings and on reactivation matches FR-021 so reactivation never fires on an old creation-time price. Reconstructing `S(rule.created_at)` for active rules preserves the exact creation-time alert and orders it before later events.
- Alternatives considered: Keep `initial_eval_pending = true` across reactivation or evaluate pending initial rules against `S(now)`. Those choices fire stale alerts after reactivation or lose creation-time alerts.

## Rule Immutability and Tied Lowest Prices

- Decision: Allow many immutable rules of one type per monitoring. Delete stops a rule. Store `best_price_cents`, `cause_offer_id`, and `tied_offer_ids` on each notification. Place notification persistence behind a `DeliveryChannel` interface in `internal/monitoring/services` with only the internal MongoDB channel in Sprint 6.
- Rationale: Immutable rules simplify audit and prevent ambiguity around edited targets. Storing all tied offers matches the public comparison rule. Separating business rules from delivery lets future sprints add e-mail without changing rule evaluation.
- Alternatives considered: Support in-place target edits, store one arbitrary offer ID, or write directly to the notification repository inside the evaluator.

## Pre-Banca and Frontend Scope

- Decision: Deliver only the backend, database upgrade, and API contract in Feature 005. Defer Sprint 6 UI and navigation work to the frontend phase. Record that the team received no pre-banca feedback.
- Rationale: The user requested a backend-first delivery and truthful reporting of the missing pre-banca session.
- Alternatives considered: Include frontend tasks in this plan. Including UI work violates the authorized scope for this feature.
