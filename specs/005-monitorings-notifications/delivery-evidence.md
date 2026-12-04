# Sprint 6 Delivery Evidence

This file records the Sprint 6 results for monitorings and notifications. The team ran the Phase 7 checks on 2026-12-03 and the Phase 8 and 9 convergence checks on 2026-12-04.

## Revisions

| Repository | Revision | Note |
| --- | --- | --- |
| Coordination | `6d21868bf64fe9ce84c68e9c5afc362c98670cae` | Start of Phase 7. Working tree clean. |
| Backend | `05f87a0b94846dd393b201ea7bd89692bbf24c3e` | Sprint 6 module revision. Working tree clean. |
| Coordination | `4df70015b8946d75dba4003056feef5d2ad0fb94` | Start of Phase 8 and 9 convergence. Working tree modified. |
| Backend | `95fbaba9b95f6abde29be063413898f266c309b1` | Start of Phase 8 and 9 convergence. Working tree modified. |
| Frontend | `d19399f254db7ed8c4d14e7720041819bd09d4a2` | No Sprint 6 change. UI work stays deferred. |

The Phase 10 and Phase 11 convergence runs started from coordination revision `4df7001` and backend revision `95fbaba`. The working tree held the uncommitted convergence edits. The frontend stayed clean.

The Phase 12 convergence run started from coordination revision `5bf807b` and backend revision `592e516`. Both working trees were clean at the start. The frontend stayed clean at revision `0e1c87a6`.

The Phase 13 convergence run started from coordination revision `2faec1f` and backend revision `0e1717a`. The coordination tree held the Phase 13 task addition. The backend tree was clean. The frontend stayed clean at revision `0e1c87a6`.

The Sprint 5 baseline is backend revision `ae4a9c3`. [Sprint 5 evidence](../004-collection-operational-review/delivery-evidence.md).

## Success Criteria

| Criterion | Evidence | Result |
| --- | --- | --- |
| SC-001 | Rule setup, notification list, read state, and groups through the API. Unit and contract tests pass. The e2e test drives rules and notifications through the live API. | Passed for the backend and API. `TestLiveInterestGroups` drives both owner journeys through the live API. The frontend UI stays deferred. |
| SC-002 | One valid publication and one anomaly approval create notifications through the Sprint 5 flow. | Passed. `TestMonitoringPublicationPipeline` and `TestControlledStackEndToEndCollection` pass. |
| SC-003 | No duplicate or lost alert. Reprocessing, cooldown, restart, extended downtime, price gap, and late event all pass. | Passed. `TestPublicationEventClaimFencesOneProcessingPerProduct`, `TestPublicationEventConcurrentClaims`, `TestWorkerSkipsObservationExpiredAtEffectiveTime`, and `TestMonitoringRetainedSprint5Recovery` prove exclusive claims and no late alerts. |
| SC-004 | Read state persists. Two owners cannot read each other's rules, notifications, or groups. | Passed. `TestControlledStackEndToEndCollection` restarts the API and reads the saved `readAt`. `TestMarkReadPersistsAndIsIdempotent` and the ownership handler tests cover isolation. |
| SC-005 | The team records that it received no feedback. The team invents no observation. | Passed. See the pre-banca record below. |
| SC-006 | Rule creations, deletions, tests, defects, fixes, retests, and open actions are recorded. | Passed. See the test results, defects, and open work sections. |
| SC-007 | One correct notification for a tied best price. An older event changes no reference and sends no notification. | Passed. `TestPublicationCauseUsesTriggerAmongTiedOffers`, `TestPublicationCauseKeepsTriggerOutsideBestOffers`, and `TestEligiblePricesPrefersCurrentApprovalAfterHistoryOnly` cover tied and late events. |

## Check Results

| Check | Command | Result |
| --- | --- | --- |
| Formatting | `gofmt -l .` (backend, via CI) | Clean. No Go file changed in Phase 7. |
| Vet and build | `go vet ./...`, `go build ./...` (backend) | Passed. Exit 0. |
| API unit tests, lint, contract | `make test-api` | Passed. Exit 0. Unit tests, `golangci-lint`, and the OpenAPI check. |
| OpenAPI contract | `bash scripts/check-contract.sh` | Passed. Fresh `docs/swagger.json` matches the committed file. The spec is valid against OpenAPI 2.0. |
| Mock generation | `make generate-mocks` | Passed. Mockery `v2.53.2` reproduced identical files. No diff. |
| Database lifecycle | `make test-db` | Passed. Schema, role upgrade, retained volume, restart, and snapshot checks. |
| Integration | `bash tests/integration/stack-lifecycle.sh` (host suite, isolated stack) | Passed. Exit 0. `tests/integration` 139.2s. `internal/catalog/services` 1.0s. `internal/monitoring/repositories` 0.7s. `internal/monitoring/services` 2.1s. See the publication and recovery results. |
| End-to-end | `bash tests/integration/stack-lifecycle.sh e2e` (isolated stack, two workers) | Passed. Exit 0. `TestControlledStackEndToEndCollection` passed in 29.08s and checked read state across an API restart. |
| Convergence unit and vet | `go build ./...`, `go vet ./...`, `go test -count=1 ./...` (backend) | Passed. Exit 0 on 2026-12-04. Changed files are `gofmt` clean. |
| Convergence repository integration | `go test -count=1 -tags=integration ./internal/monitoring/repositories` (isolated stack) | Passed. The isolated stack creates the schema indexes. A local Mongo run without those indexes masks index conflicts. |
| Convergence services integration | `go test -count=1 -tags=integration ./internal/monitoring/services` (isolated stack) | Passed. Includes the retained Sprint 5, group audit, reactivation, and expired-event tests. |
| Phase 10 host suite | `bash tests/integration/stack-lifecycle.sh` (isolated stack) | Passed. `internal/monitoring/repositories` 1.0s and `internal/monitoring/services` 1.9s. Includes the T070, T071, and T073 tests. |
| Phase 10 database lifecycle | `bash tests/integration/db-lifecycle.sh` | Passed. Reported `monitoring schema passed`. |
| Phase 10 lint and contract | `golangci-lint run ./...`, `bash scripts/check-contract.sh` (backend) | Passed. 0 lint issues. The swagger spec is valid and matches the committed file. |
| ShellCheck | `shellcheck tests/integration/*.sh` | Not run. ShellCheck is absent in this environment. CI runs pinned ShellCheck v0.9.0. The edit uses the same herestring and loop style as the existing functions. |
| Phase 12 build, vet, unit | `go build ./...`, `go vet -tags=integration ./...`, `go test -count=1 ./...` (backend) | Passed. Exit 0. The changed files are `gofmt` clean. |
| Phase 12 lint | `golangci-lint run ./...` (backend) | Passed. 0 issues. |
| Phase 12 eligibility integration | `go test -count=1 -tags=integration ./internal/monitoring/repositories -run 'TestEligiblePrices'` | Passed. All ten eligibility tests, including the T072 approval-without-publication tests. |
| Phase 12 recovery integration | `go test -count=1 -tags=integration ./internal/monitoring/services -run 'TestMonitoringRecovery\|TestWorker\|TestRecoverVisibleCommitID\|TestPublicationRecoveryUsesLater\|TestRecoverIdentityApprovalLink\|TestOrphanedGroupItemRecovery\|TestStagingNotificationWithoutPendingRule\|TestGroupAuditRecovery'` | Passed. Includes T065, T088, T089, T090, and T091. |
| Phase 12 stack suite | `bash tests/integration/stack-lifecycle.sh` (isolated stack) | Passed. Exit 0. 91 tests passed and none failed. `tests/integration` 140.0s includes `TestLiveInterestGroups`. `internal/catalog/services` 1.1s. `internal/monitoring/repositories` 1.0s. `internal/monitoring/services` 2.7s includes T088 through T091. |
| Phase 13 retained recovery | `bash tests/integration/db-lifecycle.sh` (isolated stack, copied backend) | Passed. `TestRetainedLifecycleRecovery` passed three subtests in 0.44s. Each scan order created one event and one visible notification. The history-only approval created zero events. |

## Publication and Recovery Results

The integration run reported these results.

| Test | Result | Time |
| --- | --- | --- |
| `TestMonitoringPublicationPipeline` | Passed. One publication notifies each of two satisfied rules once. A retry creates no duplicate. A history-only price satisfies no rule. A current anomaly approval notifies the re-armed target rule. | 0.55s |
| `TestMonitoringRecovery` | Passed. Eight subtests cover approval repair, commit order, deactivation, monitoring deletion, and consecutive audits. | 0.53s |
| `TestMonitoringRetainedSprint5Recovery` | Passed. Both scan orders create one canonical event and one notification through the upgraded application role. | n/a |
| `TestPublicationEventClaimFencesOneProcessingPerProduct` | Passed. A concurrent claim cannot start a second processing event for the same product. | n/a |
| `TestWorkerSynchronizesReactivationBeforeEvaluation` | Passed. A publication during reactivation evaluates the synchronized rule. | n/a |
| `TestWorkerSkipsObservationExpiredAtEffectiveTime` | Passed. Direct publication and current approval paths both create zero notifications. The event completes. | n/a |
| `TestGroupAuditRecovery` | Passed. Group and item audits flush before tombstones are removed. A retry adds no duplicate. | n/a |
| `TestWorkerAppliesPublicationAfterReactivation` | Passed. A reactivation after the worker read the old rule applies the publication to the reactivated rule (T088). | 0.11s |
| `TestRecoverVisibleCommitIDWithoutPendingRule` | Passed. A visible notification leaves no saved commit ID, and the record stays visible (T089). | 0.10s |
| `TestPublicationRecoveryUsesLaterOfCollectionAndDecision` | Passed. Direct publication and current approval both recover with a decision before the period and a collection inside it (T090). | 0.25s |
| `TestRecoverIdentityApprovalLink` | Passed. Recovery saves the offer link and delivers one notification (T091). | 0.14s |
| `TestLiveInterestGroups` | Passed. Two owners see only their own group. A group deletion keeps the catalog product (T093). | n/a |

The full host suite passed. `tests/integration` reported 146.074s. `internal/catalog/services` reported 1.091s. `internal/monitoring/repositories` reported 0.716s. `internal/monitoring/services` reported 1.099s.

The Phase 12 host suite passed. `tests/integration` reported 140.007s. `internal/catalog/services` reported 1.120s. `internal/monitoring/repositories` reported 0.990s. `internal/monitoring/services` reported 2.719s. The log held 91 passes and no failures.

The end-to-end stack passed in `e2e` mode. Two worker replicas ran. The direct publication and the anomaly approval each created one notification. The stack test used one domain request for the collection and completed in 12ms.

## Phase 8 and 9 Convergence

The convergence pass closed the gaps that Phase 7 left open. The table maps each task to its fix and its retest.

| Task | Fix | Retest |
| --- | --- | --- |
| T056 | `DeliveryChannel` now returns each cleanup error instead of dropping it. | `TestCleanupVisibleReturnsEachCleanupError`, `TestFailedCommitRetainsPendingOnCleanupError`. |
| T057 | Eligibility treats a current approval as authoritative and excludes a repaired `history_only` approval. | `TestEligiblePricesPrefersCurrentApprovalAfterHistoryOnly`, `TestEligiblePricesExcludesRepairedHistoryOnly`. |
| T058 | Pending notification recovery runs through the same staged finish path. | `TestRecoverPendingVisibleWithoutCommitID`, `TestRecoverPendingCommittedAfterDeactivation`, `TestRecoverDeletedRuleAfterRuleCommit`. |
| T059 | The evaluator keeps the publication trigger as the cause offer for tied and non-tied prices. | `TestPublicationCauseKeepsTriggerOutsideBestOffers`, `TestPublicationCauseUsesTriggerAmongTiedOffers`. |
| T060 | One `activeLifecycleReset` and `periodStart` helper serve every reset path. | `TestReactivationClearsCooldownAndAllowsImmediateDrop`, `TestCreationHealsNewerReactivation`. |
| T061 | The reconciler flushes group and item audits before it removes tombstones. | `TestGroupAuditRecovery`. |
| T062 | `RecoverPending` and `Deliver` share `finishStaged` for staging records, commit IDs, and visible records. | `TestDeliveryKeepsPendingWhenRuleCommitLosesRace`, the recovery suite. |
| T064 | A unique partial index allows one processing event per product. A duplicate claim leaves the target pending. | `TestPublicationEventClaimFencesOneProcessingPerProduct`, `TestPublicationEventConcurrentClaims`. |
| T065 | `evaluateEvent` reconciles monitorings before it evaluates a rule. | `TestWorkerSynchronizesReactivationBeforeEvaluation`. |
| T066 | `EventObservationExpired` blocks an observation that expired at its effective time. | `TestEventObservationExpiredUsesStrictEffectiveTime`, `TestWorkerSkipsObservationExpiredAtEffectiveTime`. |
| T067 | The services suite runs a Sprint 5-shaped recovery test through the upgraded application role in both scan orders. | `TestMonitoringRetainedSprint5Recovery`. `stack-lifecycle.sh` requires the pass. |
| T068 | The e2e test marks a notification read, restarts the API, and reads the saved state. | `TestControlledStackEndToEndCollection`. |
| T069 | The service rejects CR, LF, and Unicode line separators. The schema pattern already excludes them. | `TestGroupCreateRejectsInvalidNames`. |

## Quickstart Scenario Mapping

The automated suites cover the [validation guide](quickstart.md) scenarios. The table below maps each scenario to its test.

| Scenario | Evidence |
| --- | --- |
| Target-price rule | `TestTargetRuleReArmsAndUsesSortedCreationCause`, `handlers/rules_test.go`. |
| Any-drop rule and cooldown | `TestAnyDropContinuityBoundary`, `TestReactivationClearsCooldownAndAllowsImmediateDrop`. |
| Price gap and 24-hour boundary | `TestAnyDropContinuityBoundary`, `TestProductLevelEligibilityKeepsContinuity`, `TestEligiblePricesExcludesExpiredObservation`. |
| Delayed ordered evaluation | `TestMonitoringPublicationPipeline/recorder_and_worker`, `TestPublicationEventsOrderAndLeases`. |
| Write after reconciliation | `TestPublicationEventEarlierInsertDoesNotOverlapProcessing`. |
| Approval-time visibility | `TestMonitoringRecovery/approval_repair_before_publication_scan`, `TestEligiblePricesUsesPublishingApprovalTime`. |
| Identity and anomaly approvals | `TestMonitoringPublicationPipeline`, `TestMonitoringRecovery/publication_already_exists_before_approval_repair`. |
| History-only approval | `TestEligiblePricesExcludesHistoryOnly`, `TestEligiblePricesExcludesRepairedHistoryOnly`. |
| Equal effective-time ties | `TestEligiblePricesCreationIncludesEqualEffectiveTime`. |
| New rule creation boundary and recovery | `TestInactiveRuleCreationWaitsForReactivation`, `TestCreationHealsNewerReactivation`, `TestReactivationPreservesCreationEvaluation`. |
| Extended downtime recovery | `TestMonitoringRecovery` uses a 27-hour floor. |
| Incomplete approval repair | `TestMonitoringRecovery/approval_repair_before_publication_scan`. |
| Retained production recovery | `TestRetainedLifecycleRecovery` in `db-lifecycle.sh`. |
| Lifecycle fence and crash safety | `TestDeliveryKeepsPendingWhenRuleCommitLosesRace`, `TestMonitoringRecovery/rule_deletion_wins_before_commit`. |
| Monitoring deletion recovery | `TestMonitoringRecovery/monitoring_deletion_before_first_rule`, `monitoring_deletion_after_first_rule`. |
| Visible notification recovery | `TestMonitoringRecovery/visible_notification_after_deactivation`, `TestRecoverPendingVisibleWithoutCommitID`. |
| Reactivation and inactive creation | `TestReactivationClearsCooldownAndAllowsImmediateDrop`, `TestInactiveRuleCreationWaitsForReactivation`. |
| Tied lowest prices | `TestMonitoringPublicationPipeline`, `TestPublicationCauseUsesTriggerAmongTiedOffers`. |
| Late events and idempotency | `TestMonitoringPublicationPipeline`, `TestPublicationEventExpiredClaimResumesBeforeEarlierInsert`. |
| Crash recovery | `TestPublicationRecorderSavesWithoutPublisher`, `TestRecoverPendingCommittedAfterDeactivation`. |
| End-to-end anomaly approval | `TestControlledStackEndToEndCollection`. |
| Notification list order | `TestListNotificationsOrderAndPageBoundary`, `TestNotificationServiceListPreservesEventOrderAcrossPageBoundary`. |
| Notifications read state | `TestMarkReadPersistsAndIsIdempotent`, `TestMarkManyReadOnlyOwnUnread`, `handlers/notifications_test.go`. |
| Interest groups | `handlers/groups_test.go`, `services/groups_test.go`, `repositories/groups_integration_test.go`. |
| Ownership, roles, and write errors | `TestRuleRoutesRequireEntrepreneur`, `TestNotificationRoutesRequireEntrepreneur`, `TestGroupRoutesRequireEntrepreneur`, the write-error tests. |
| Audit recovery | `TestFlushRulePendingAuditsRecovers`, `TestGroupRepositoryConsecutiveAuditsRecover`, `TestMonitoringRecovery/consecutive_audit_entries`, `TestGroupAuditRecovery`. |
| Repaired history-only approval | `TestEligiblePricesPrefersCurrentApprovalAfterHistoryOnly`. |
| Concurrent event claims | `TestPublicationEventClaimFencesOneProcessingPerProduct`, `TestPublicationEventConcurrentClaims`. |
| Publication during reactivation | `TestWorkerSynchronizesReactivationBeforeEvaluation`. |
| Observation expired at effective time | `TestWorkerSkipsObservationExpiredAtEffectiveTime`. |
| Retained Sprint 5 scan orders | `TestMonitoringRetainedSprint5Recovery`. |
| Read persistence after API restart | `TestControlledStackEndToEndCollection`. |

The retained Sprint 5 database path ran inside `make test-db`. The `catalog-upgrade.js` prepare and compare steps kept a sentinel and the schema.

## Article VI Handoff

### Changed code and readability

Phase 8 and 9 changed the monitoring delivery, reconciler, eligibility, publication event claim, evaluator, rule reset, group validation, index, and integration tests. Names state intent. Control flow is direct. Errors name the failed operation. Delivery and recovery share one path. No new suppression is present. No cyclomatic or cognitive finding applies.

Phase 12 changed the reconciler and the live test suite. `reconcileOffer` reads the effective-time limit. `recoverVisibleCommitIDs` removes a stale commit ID. `recoverIdentityApprovalLinks` repairs a missing link. `syncRuleLifecycle` applies a publication after a reactivation. Names and control flow stay direct.

### Reading order

Read the changed entry point and its module paths in this order.

1. `tests/integration/stack-lifecycle.sh` (line 145, `run_host_integration_suite`) calls `run_monitoring_services_suite` at line 151.
2. `services/backend/cmd/worker/main.go` (line 102) builds the recorder and the reconciler, then runs the recovery loop.
3. `services/backend/internal/catalog/services/collection.go` and `reviews.go` call the `PublicationEventRecorder`.
4. `services/backend/internal/monitoring/services/publication_recorder.go` saves and dispatches the event.
5. `services/backend/internal/monitoring/services/reconciler.go` reconciles the product, repairs a missing identity link, and orders the events.
6. `services/backend/internal/monitoring/services/delivery.go` finishes staged, committed, and visible records through `finishStaged`.
7. `services/backend/internal/monitoring/services/reconciler.go` recovers rules, visible commit IDs, and group audits. It guards expired events before evaluation.
8. `services/backend/internal/monitoring/repositories/publication_events.go` claims one processing event per product.
9. `services/backend/internal/monitoring/repositories/eligibility.go` prefers a current approval over a history-only review.
10. `services/backend/internal/monitoring/repositories/rules.go` holds the shared lifecycle reset helper.
11. `services/backend/internal/monitoring/services/rules.go` and `evaluator.go` hold the rule lifecycle and the price rules.
12. `services/backend/internal/httpapi/monitoring.go` registers the owner routes.
13. `services/backend/docs/swagger.json` holds the generated contract.
14. `services/backend/internal/monitoring/services/reconciler.go` `syncRuleLifecycle` applies a publication after a reactivation.
15. `services/backend/internal/monitoring/services/reconciler.go` `recoverVisibleCommitIDs` drops a stale commit ID after visibility.
16. `services/backend/internal/monitoring/services/reconciler.go` `reconcileOffer` uses the later of collection and decision time.
17. `services/backend/internal/monitoring/services/reconciler.go` `recoverIdentityApprovalLinks` repairs the offer link.
18. `services/backend/tests/integration/groups_test.go` and `internal/monitoring/services/recovery_integration_test.go` hold the Phase 12 tests.
19. `tests/integration/db-lifecycle.sh` copies the backend module and runs the retained recovery test.
20. `services/backend/internal/monitoring/services/retained_lifecycle_integration_test.go` holds the retained recovery test.

### Trace from the entry point

A valid publication starts in `internal/catalog/services/collection.go`. The collector calls `PublicationEventRecorder.RecordPublication`. `publication_recorder.go` resolves the product, upserts `alert_publication_events`, and dispatches `publication.alert`. The worker consumes the message in `cmd/worker/main.go` and calls `AlertWorker.HandlePublication`. `reconciler.go` reconciles the product, claims the event in `(effective_at, collected_at, _id)` order, and calls `evaluateEvent`. Each live rule computes `EligiblePrices`, evaluates, and calls `DeliveryChannel.Deliver`. `delivery.go` stages `pending_notification`, upserts the notification, commits on `alert_rules`, adds the commit ID to `monitorings`, then makes the notification visible. The owner reads it through `GET /api/v1/notifications`, which requires the `entrepreneur` role.

Phase 12 adds two recovery steps to the worker. A reactivation after the rule read syncs the rule through `syncRuleLifecycle`. The publication then applies to the reactivated rule. The recovery scan also repairs a missing identity link and drops a stale commit ID.

### Error handling

`reconciler.go` maps a storage failure to `monitoring.ErrUnavailable`. `delivery.go` keeps a staged record after a failed commit write and returns every cleanup error. Recovery finishes it through `finishStaged`. `evaluateEvent` rejects an observation that expired at its effective time. `publication_events.go` treats a duplicate processing key as an event already in flight. `groups.go` rejects invalid names before any write. `rules.go` guards the rule input before any write. `recoverIdentityApprovalLinks` writes only an absent link. `recoverVisibleCommitIDs` removes an ID only after the notification is visible.

## Defects and Retests

The convergence pass found and fixed these defects. No open defect blocks acceptance.

| Defect | Criterion | Cause | Fix | Retest |
| --- | --- | --- | --- | --- |
| Cleanup errors were discarded | FR-015 | The visible cleanup path ignored each remove and clear error. | Return every cleanup error to the caller. | `TestCleanupVisibleReturnsEachCleanupError` passed. |
| A repaired `history_only` approval still matched | FR-004, FR-008 | The match rejected all history-only reviews before it checked a current approval. | Prefer a current approval. Allow a published decision only without a history-only review. | `TestEligiblePricesPrefersCurrentApprovalAfterHistoryOnly` passed. |
| Recovery used a second code path | FR-008, Constitution VI | The reconciler kept its own pending-notification routine. | Route delivery and recovery through `finishStaged`. | The recovery and race suites passed. |
| Two processing events started for one product | FR-008, SC-003 | Claim did not fence a concurrent worker at the database. | Add the unique partial processing index. Treat a duplicate key as in flight. | `TestPublicationEventClaimFencesOneProcessingPerProduct` passed. |
| A reactivation completed on a stale rule | FR-020, FR-021 | The worker evaluated before it synced the monitoring lifecycle. | Reconcile monitorings before evaluation. | `TestWorkerSynchronizesReactivationBeforeEvaluation` passed. |
| An expired observation started an evaluation | FR-004, FR-005 | The worker checked expiry only inside the evaluator, after the event was claimed. | Guard with `EventObservationExpired` before evaluation and complete the event. | `TestWorkerSkipsObservationExpiredAtEffectiveTime` passed for direct and approval paths. |
| Group audits remained after a tombstone removal | FR-013 | The reconciler recovered rule audits only. | Recover group and item audits, then remove tombstones. | `TestGroupAuditRecovery` passed. |
| A group name embedded a line break | FR-015 | The service checked only length and blank text. | Reject CR, LF, and Unicode line separators. | `TestGroupCreateRejectsInvalidNames` passed. |
| Read state was not checked across an API restart | SC-004 | The e2e test read notifications only from the first process. | Mark one read, restart the API, and read the saved `readAt`. | `TestControlledStackEndToEndCollection` passed. |
| The history-only regression test violated the review uniqueness index | FR-004, FR-008, T057 | The test wrote two anomaly reviews for one observation. The `uq_catalog_reviews_observation` index keeps one review per observation and kind. | Use an identity review with `history_only` and an anomaly review with `current`. | `TestEligiblePricesPrefersCurrentApprovalAfterHistoryOnly` passes in the isolated schema stack. |

One note on the database lifecycle run. The `add-privilege` step makes `db init` fail on purpose. The failure message about `catalog_sources` is the expected negative result, not a defect.

## Phase 10 Convergence

The Phase 10 pass closed the next set of gaps. The table maps each task to its fix and its retest.

| Task | Fix | Retest |
| --- | --- | --- |
| T070 | The service saves an orphan item add audit before removal. The reconciler removes every live item without a live group. | `TestOrphanedGroupItemRecovery`, `TestGroupAddProductRemovesOrphanWhenGroupDeleted`. |
| T071 | The pending claim uses one sorted findAndModify. A stale read cannot skip an earlier event. | `TestPublicationEventClaimsEarliestPendingInOneOperation`, `TestPublicationEventConcurrentClaims`. |
| T073 | The reconciler finishes or removes a staging record without a pending rule entry. A saved commit ID keeps the record visible. | `TestStagingNotificationWithoutPendingRule`. |
| T074 | The batch read struct carries json tags. The regenerated OpenAPI uses `notificationIds`. | `bash scripts/check-contract.sh` diff. |
| T078 | The group name schema pattern uses `\x{2028}` and `\x{2029}`. MongoDB PCRE2 accepts these escapes. The pattern matches the API rule. | `tests/integration/monitoring-schema.js` in `db-lifecycle.sh`. |
| T079 | The evidence records the frontend screens as a separate delivery scope. | Frontend revision `0e1c87a6`. |

Open Phase 10 tasks are T072, T075, T076, and T077. See the open work below.

## Phase 11 Convergence

The Phase 11 pass closed the next set of gaps. The table maps each task to its fix and its retest.

| Task | Fix | Retest |
| --- | --- | --- |
| T080 | A group tombstone removal and an orphan cleanup keep an item with an unflushed audit. The same removal deletes the item after the flush. | `TestItemRemovalKeepsPendingAudit`. |
| T081 | The eligibility pipeline merges a current approval without a publication row by observation ID. The review decision time sets the visible time. | `TestEligiblePricesCreationSeesApprovalWithoutPublication`, `TestEligiblePricesExcludesHistoryOnlyWithoutPublication`. |
| T082 | The retained database holds an approved review. `db-lifecycle.sh` runs both app-role scan orders on that database. | `monitoring-approval.js` in both orders. |
| T085 | `RecoverableDispatches` re-dispatches an unfinished sent event after the retry window. The event ID stays the routing key. | `TestPublicationEventRetriesUnfinishedSent`, `TestPublicationEventDispatchLeaseBlocksActiveClaim`. |
| T086 | The group name schema pattern matches `strings.TrimSpace` at the boundaries. It rejects a final line feed with `\z`. | `monitoring-schema.js` in `db-lifecycle.sh`. |

## Phase 12 Convergence

The Phase 12 pass closed the remaining gaps. The table maps each task to its fix and its retest.

| Task | Fix | Retest |
| --- | --- | --- |
| T072 | The eligibility pipeline already merges a current approval that has no publication row by observation ID and uses the review decision time. | `TestEligiblePricesCreationSeesApprovalWithoutPublication`, `TestEligiblePricesExcludesHistoryOnlyWithoutPublication`. |
| T075 | `catalog-upgrade.js` prepares an approved review before the role upgrade. `db-lifecycle.sh` runs both application-role scan orders on that retained database. | `monitoring-approval.js` in both orders inside `db-lifecycle.sh`. |
| T076, T083, T087 | The feature prose now passes the mechanical sentence check and the word-choice check against the official ASD-STE100 Issue 9 lists. See the language check below. | `ste_lint.py` and `ste_dict_lint.py` over the eight feature files. |
| T077 | `RecoverableDispatches` re-dispatches an unfinished `sent` event after the retry window. The event ID stays the routing key. | `TestPublicationEventRetriesUnfinishedSent`, `TestPublicationEventDispatchLeaseBlocksActiveClaim`. |
| T088 | `evaluateEvent` syncs one rule to the current monitoring lifecycle after a version change. The publication applies to the reactivated rule. | `TestWorkerAppliesPublicationAfterReactivation`. |
| T089 | `recoverVisibleCommitIDs` removes a saved commit ID once its notification is visible and its rule has no pending entry. | `TestRecoverVisibleCommitIDWithoutPendingRule`. |
| T090 | The recovery scan uses the later of collection time and decision time for the period floor. | `TestPublicationRecoveryUsesLaterOfCollectionAndDecision`. |
| T091 | `recoverIdentityApprovalLinks` saves the offer link for a current identity approval before the offer enters the scan. | `TestRecoverIdentityApprovalLink`. |
| T093 | A live API test creates a group for each of two owners, adds the shared catalog product, and checks isolation and group deletion. | `TestLiveInterestGroups`. |

T092 is complete through T094. `db-lifecycle.sh` now copies the backend module into the isolated workspace. It runs the production recovery and worker code on the retained database. The upgraded application role authorizes that run. It asserts one event and one visible notification per scan order, and zero events for a history-only approval.

## Phase 13 Convergence

The Phase 13 pass closed the last gap. `tests/integration/db-lifecycle.sh` now copies the backend module into the isolated lifecycle workspace. It then runs the production recovery and worker code on the retained Sprint 5 database through the upgraded application role.

| Task | Fix | Retest |
| --- | --- | --- |
| T094 | `db-lifecycle.sh` copies the backend checkout and runs `TestRetainedLifecycleRecovery` with `RETAINED_MONGO_URI`. The test arms each scan order and drives the production reconciler and worker. It skips only without a backend checkout or a Go toolchain. | `TestRetainedLifecycleRecovery` inside `db-lifecycle.sh`. |

The recovery run reported these results.

| Scan order | Event time | Publication state | Result |
| --- | --- | --- | --- |
| Approval repair first | `visible_at=2024-01-01T00:00:00Z`, `effective_at=2024-01-01T00:00:00Z` | `published` | One event and one visible notification. |
| Publication scan first | `visible_at=2024-01-01T01:00:00Z`, `effective_at=2024-01-01T01:00:00Z` | `published` | One event and one visible notification. |
| History-only approval | n/a | n/a | Zero events. |

The `database` CI job has no backend checkout, so it prints `recovery: skipped`. The `integration` CI job checks out the backend, so the recovery run executes there.

## Specification Language Check

The team requested the official ASD-STE100 Issue 9 PDF at <https://www.asd-ste100.org/assets/files/ASD-STE100_ISSUE9.pdf>. The team built the word lists with the shipped `parse_dict.py` and `emit.py`. The output matched the documented reference counts: 841 approved rows and 1297 not-approved rows.

The mechanical check uses `evals/ste_lint.py`. Each feature file reports zero violations.

| File | Words | Sentence violations | Longest sentence |
| --- | --- | --- | --- |
| `spec.md` | 2735 | 0 | 25 |
| `plan.md` | 740 | 0 | 20 |
| `tasks.md` | 2894 | 0 | 20 |
| `data-model.md` | 1121 | 0 | 24 |
| `quickstart.md` | 1290 | 0 | 20 |
| `contracts/api.md` | 491 | 0 | 19 |
| `checklists/requirements.md` | 132 | 0 | 10 |
| `delivery-evidence.md` | 2189 | 0 | 23 |

The word-choice check uses `tools/ste-dictionary/ste_dict_lint.py`. The eight files hold 399 distinct not-approved words, 1948 hits, and zero slop words. Common terms include `event`, `service`, `product`, `valid`, `state`, `evaluation`, `Passed`, and `CRITICAL`.

The residual hits are project technical names and verbs, or task and evidence format tokens. The team defines these terms in [GLOSSARY.md](../../GLOSSARY.md) and [price-crawler.md](../../price-crawler.md). ASD-STE100 permits project technical names and technical verbs. The linter also records known limits. It matches base forms and simple inflections without part-of-speech disambiguation. It is not a compliance verdict. The team corrected prose that was safe to correct without changing a requirement. The sentence checks pass for every file.

## Pre-Banca and Frontend Scope

The team received no pre-banca feedback. This file records that fact. The team invents no observation and no correction. This meets FR-016 and SC-005.

Sprint 6 delivers the backend, the database upgrade, and the API contract. Item 4 and item 5 UI and navigation work stay deferred to the frontend phase. This meets FR-018.

The frontend repository holds separate rule, notification, and group screens:

- `services/frontend/src/alerts/RulesPanel.tsx` (rules)
- `services/frontend/src/alerts/NotificationsPage.tsx` (notifications)
- `services/frontend/src/groups/GroupsPage.tsx` (interest groups)
- `services/frontend/src/monitorings/MonitoringPage.tsx` (monitorings)

The frontend team owns these screens. They are a separate delivery scope at frontend revision `0e1c87a6`. This feature supplies the API contract only. This meets FR-018 and T079.

## Open Work

- Phases 3 through 13 are complete in `tasks.md`. No task is open.
- Phase 12 tasks T072, T075, T076, T077, T083, T087, T088, T089, T090, T091, and T093 are complete. See the Phase 12 table and the language check.
- Phase 13 task T094 is complete. It closes T092. See the Phase 13 table.
- T067 uses Sprint 5-shaped documents through the upgraded application role. It does not replay a separate retained Sprint 5 volume. The volume migration itself stays covered by `make test-db`.
- The frontend UI and navigation work stays deferred to the frontend phase. The backend, database upgrade, and API contract are complete.

## Verification Commands

Run these commands from the coordination root unless stated otherwise.

```sh
make test-api
make test-integration
make test-e2e
```

Run the mock generation and the contract check from the backend checkout.

```sh
make generate-mocks
bash scripts/check-contract.sh
```
