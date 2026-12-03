# Validation Guide for Sprint 6

All results in this guide stay pending until implementation finishes. Run these checks after the backend and database upgrade are in place.

## Prepare the Local Stack

1. Record the coordination and backend repository revisions.
2. Prepare local credentials and the backend checkout. See the [local setup guide](../../docs/local-development.md).
3. Use `make run-db` to start MongoDB.
4. Use `make init-db` on a fresh database or a retained Sprint 5 database. If the application password file exists, this command also provisions the application role.
5. Use `make build-api` to build the current backend revision. Start the API with `make run-api`. Start the worker with `docker compose --env-file .env.example --env-file .env up -d --build worker`.
6. Use `make test-api` and `make test-integration` from the coordination repository.
7. Use `make test-e2e` for the controlled collection flow. The runner starts the host store and creates its source policy. It also starts the workers.
8. Save the date, command, revision, expected result, and actual result for each test. Record the results for the publication and recovery tests separately.

The integration runner uses these commands to start the controlled store and create the policy file. Use `make test-e2e` to start the isolated stack. The end-to-end test seeds its own approved test source.

```sh
go build -o "$test_workspace_dir/catalog-store" tests/integration/catalog-store.go
"$test_workspace_dir/catalog-store" -address "127.0.0.1:$CATALOG_STORE_PORT" &
python3 tests/integration/catalog-store-setup.py \
  "$INTEGRATION_TEST_CATALOG_STORE_URL" "$INTEGRATION_TEST_CATALOG_POLICY_FILE"
```

Use the following command from the backend checkout within the host integration runner. The runner supplies the test database and credentials.

```sh
go test -count=1 -v -tags=integration ./internal/monitoring/services
```

## Controlled Validation Scenarios

| Scenario | Expected evidence |
| --- | --- |
| Target-price rule | Creating a rule at or above the current best price alerts immediately. The rule does not alert again until a valid price rises above the target. An absent or expired price does not re-arm the rule. |
| Any-drop rule and cooldown | The first valid price sets the reference with no alert. A strictly lower price alerts once. A second drop within six hours updates the reference and creates no alert. After six hours, a lower price alerts again. |
| Price gap and 24-hour boundary | Test strict `< 24h` expiry at `23h59m59s` (valid), `24h00m00s` (expired), and `24h00m01s` (expired). Test an offer becoming `unavailable` before 24 hours, and a second eligible offer maintaining product-level continuity past 24 hours. Show that gaps start a new reference with no drop alert and product-level eligibility keeps continuity. |
| Delayed ordered evaluation | Publish prices 100, 80, and 120 while the worker is stopped. Delete the event for 80 so only 120 exists in `alert_publication_events`. Start the worker. Show that product-scoped reconciliation restores 80 before evaluating 120, fires the alert for 80, and then updates state for 120. |
| Write after reconciliation | Let product reconciliation and evaluation finish for price 120. Insert an earlier observation for price 80 afterward. Show that FR-008 treats 80 as a late event. Show that it completes its event record with zero state change and zero alerts. |
| Approval-time visibility | Hold an anomaly at 10:00, publish another offer at 11:00, and approve the anomaly at 14:00 before the worker runs. Start the worker. Show that the 11:00 evaluation does not see the 14:00 approval. Show that the 14:00 approval triggers its own evaluation with 10:00 expiry. |
| Identity and anomaly approvals | Approve identity while the observation still needs anomaly review. Publish another offer. Approve the anomaly. Show that the earlier evaluation cannot use the anomaly price. Show one event with the publishing approval time in both scan orders. |
| History-only approval | Approve a `history_only` observation with a price below the target. Trigger evaluation with a later valid publication. Show that the historical observation creates no event and stays outside the eligible price set. |
| Equal effective-time ties | Publish two events with the same `visible_at` and `effective_at` but different `collected_at` or IDs (price 80 then 120). Show that `S(E)` for the first event hides the second event. Show that the three-part cursor evaluates both in order. |
| New rule creation boundary and recovery | Leave a pending event from 10:00 while creating a new target-price rule at 11:00 on an older monitoring. First show that the new rule ignores the 10:00 event. Second, with price 80 valid at 11:00, stop the API right after inserting a new rule. Publish price 120 at 11:05 or let 80 expire before starting the worker. Show that recovery reconstructs `S(11:00)` first, emits the creation-time alert for 80, and then processes 11:05 in order. |
| Extended downtime recovery | Publish a valid price drop while the worker is stopped. Advance the clock past 25 hours so the price expires at `now`. Start the worker. Show that live-rule floor reconciliation recovers the event and emits the alert that was valid at `effective_at`. |
| Incomplete approval repair | Finalize an approved review without `applyApproval` on a retained Sprint 5 database using the Sprint 6 application account. Run both scan orders. Show `offer_publications` stays insert-only, `history_only` triggers zero events, and both orders yield one event with canonical `visible_at`. |
| Lifecycle fence and crash safety | Test seven faults. Crash after `monitorings.active = false` before rule sync. Commit a notification, deactivate `monitorings` (bumping `lifecycle_version`), and crash before `visible`. Show recovery uses commit proof to flip it `visible`. Crash during reactivation or `deleting: true` before `visible`. Race single-rule deletion against commit. Pause after `staging` before commit. Race `POST /rules` against deactivation or deletion. Show preserved committed alerts and zero invalid visible alerts. |
| Monitoring deletion recovery | Stop after the committed notifications become visible and before the service stops the first rule. Repeat with a stop after the service stops one of two rules. Restart the worker after each stop. Show that it stops every rule and saves one audit entry per rule. Show that the monitoring disappears after those updates. |
| Visible notification recovery | Stop after the notification becomes visible and the service removes its commit ID. Leave `pending_notification` on the rule. Deactivate the monitoring. Restart the worker. Show the same visible notification and a cleared pending record. |
| Reactivation and inactive creation | Trigger an any-drop alert, then deactivate and reactivate inside six hours. Show cleared cooldown. Create a target-price rule while monitoring is inactive, then reactivate. Show it waits for the next valid price instead of creation-time price. |
| Tied lowest prices | Publish two offers at the same lowest price. Also create a new target-price rule for two tied offers. Show one notification with `bestPriceCents`, ascending `tiedOfferIds`, and deterministic `causeOfferId`. Use triggering offer on publication and lowest offer ID on creation. |
| Late events and idempotency | Reprocess one publication event twice and show one notification per satisfied rule. Use two satisfied rules. Show two notifications with the same event key and different rule IDs. Submit an older publication event and show zero state change and zero notifications. |
| Crash recovery | Test four faults. Write a direct publication without an alert event. Finalize an anomaly approval in `catalog_reviews` without an alert event while `offer_publications` stays `held`. Save an event with RabbitMQ stopped. Stop after staging `pending_notification` on `alert_rules` before flushing `alert_notifications`. Show one notification, zero duplicates, and converged rule state. |
| End-to-end anomaly approval | Collect a suspect price drop through the Sprint 5 flow. Show zero notifications while held. Approve the anomaly and show one notification. |
| Notification list order | Save an older notification after a newer one. List by event time and notification ID in descending order. Use a page boundary between two notifications with the same event time. Show that each record appears once across pages. |
| Notifications read state | Mark one notification as read. Submit a batch with own, missing, and cross-owner IDs. Show the expected `markedCount` and no disclosure. Use `unreadOnly=true` to list own unread notifications. Use `all: true` with own unread records, own read records, and records of a second owner. Show that only own unread records change. Repeat `all: true` and show a count of zero. Restart the API. Make sure that `readAt` persists. |
| Interest groups | Create, list, inspect, rename, add product, remove product, and delete a group. Reject a missing product with `404` and a duplicate product with `409`. Show that catalog links and history remain untouched. |
| Ownership, roles, and write errors | Test a visitor, `end_user`, `manager`, `admin`, and two `entrepreneur` accounts. Show `401` or `403` for unauthorized roles and `404` for cross-owner rules, notifications, and groups. Inject storage write errors on rule, notification, and group routes. Show safe `503` errors with zero secrets and no false success. |
| Audit recovery | Inspect `monitoring_audit` after rule creation, rule deletion, monitoring deletion, and group changes. Make two consecutive mutations before flushing `pending_audits` and run recovery. Show one recovered audit entry per change, including `rule_delete` for each rule on monitoring deletion. |

## Pre-Banca and Sprint 6 Acceptance

1. Record in the Sprint 6 delivery evidence that the team received no pre-banca feedback.
2. Record that UI improvements and navigation adjustments stay deferred to the frontend phase.
3. Map all evidence to SC-001 through SC-007 in [spec.md](spec.md#measurable-outcomes).
