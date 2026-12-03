# Sprint 6 Delivery Evidence

This file records the Sprint 6 results for monitorings and notifications. The team ran the checks on 2026-12-03.

## Revisions

| Repository | Revision | Note |
| --- | --- | --- |
| Coordination | `6d21868bf64fe9ce84c68e9c5afc362c98670cae` | Start of Phase 7. Working tree clean. |
| Backend | `05f87a0b94846dd393b201ea7bd89692bbf24c3e` | Sprint 6 module revision. Working tree clean. |
| Frontend | `d19399f254db7ed8c4d14e7720041819bd09d4a2` | No Sprint 6 change. UI work stays deferred. |

The Sprint 5 baseline is backend revision `ae4a9c3`. [Sprint 5 evidence](../004-collection-operational-review/delivery-evidence.md).

## Success Criteria

| Criterion | Evidence | Result |
| --- | --- | --- |
| SC-001 | Rule setup, notification list, read state, and groups through the API. Unit and contract tests pass. The e2e test drives rules and notifications through the live API. | Passed for the backend and API. The frontend UI stays deferred. |
| SC-002 | One valid publication and one anomaly approval create notifications through the Sprint 5 flow. | Passed. `TestMonitoringPublicationPipeline` and `TestControlledStackEndToEndCollection` pass. |
| SC-003 | No duplicate or lost alert. Reprocessing, cooldown, restart, extended downtime, price gap, and late event all pass. | Passed. See the publication and recovery results. |
| SC-004 | Read state persists. Two owners cannot read each other's rules, notifications, or groups. | Passed. Repository, service, and handler tests cover persistence and ownership. |
| SC-005 | The team records that it received no feedback. The team invents no observation. | Passed. See the pre-banca record below. |
| SC-006 | Rule creations, deletions, tests, defects, fixes, retests, and open actions are recorded. | Passed. See the test results, defects, and open work sections. |
| SC-007 | One correct notification for a tied best price. An older event changes no reference and sends no notification. | Passed. Tied and late-event cases pass in the pipeline, evaluator, and eligibility tests. |

## Check Results

| Check | Command | Result |
| --- | --- | --- |
| Formatting | `gofmt -l .` (backend, via CI) | Clean. No Go file changed in Phase 7. |
| Vet and build | `go vet ./...`, `go build ./...` (backend) | Passed. Exit 0. |
| API unit tests, lint, contract | `make test-api` | Passed. Exit 0. Unit tests, `golangci-lint`, and the OpenAPI check. |
| OpenAPI contract | `bash scripts/check-contract.sh` | Passed. Fresh `docs/swagger.json` matches the committed file. The spec is valid against OpenAPI 2.0. |
| Mock generation | `make generate-mocks` | Passed. Mockery `v2.53.2` reproduced identical files. No diff. |
| Database lifecycle | `make test-db` | Passed. Schema, role upgrade, retained volume, restart, and snapshot checks. |
| Integration | `make test-integration` | Passed. Exit 0. See the publication and recovery results. |
| End-to-end | `make test-e2e` | Passed. Exit 0. `TestControlledStackEndToEndCollection` passed in 27.10s. |
| ShellCheck | `shellcheck tests/integration/*.sh` | Not run. ShellCheck is absent in this environment. CI runs pinned ShellCheck v0.9.0. The edit uses the same herestring and loop style as the existing functions. |

## Publication and Recovery Results

The integration run reported these results.

| Test | Result | Time |
| --- | --- | --- |
| `TestMonitoringPublicationPipeline` | Passed. One publication notifies each of two satisfied rules once. A retry creates no duplicate. A history-only price satisfies no rule. A current anomaly approval notifies the re-armed target rule. | 0.55s |
| `TestMonitoringRecovery` | Passed. Eight subtests cover approval repair, commit order, deactivation, monitoring deletion, and consecutive audits. | 0.53s |

The full host suite passed. `tests/integration` reported 146.074s. `internal/catalog/services` reported 1.091s. `internal/monitoring/repositories` reported 0.716s. `internal/monitoring/services` reported 1.099s.

The end-to-end stack passed in `e2e` mode. Two worker replicas ran. The direct publication and the anomaly approval each created one notification. The stack test used one domain request for the collection and completed in 12ms.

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
| Audit recovery | `TestFlushRulePendingAuditsRecovers`, `TestGroupRepositoryConsecutiveAuditsRecover`, `TestMonitoringRecovery/consecutive_audit_entries`. |

The retained Sprint 5 database path ran inside `make test-db`. The `catalog-upgrade.js` prepare and compare steps kept a sentinel and the schema.

## Article VI Handoff

### Changed code and readability

Phase 7 changed one code file. `tests/integration/stack-lifecycle.sh` adds `run_monitoring_services_suite`. The function runs the monitoring services integration tests. A missing or failing named test fails the job. Names are clear. Control flow is direct. Error messages are specific. No new suppression is present. No cyclomatic or cognitive finding applies.

### Reading order

Read the changed entry point and its module paths in this order.

1. `tests/integration/stack-lifecycle.sh` (line 145, `run_host_integration_suite`) calls `run_monitoring_services_suite` at line 151.
2. `services/backend/cmd/worker/main.go` (line 102) builds the recorder and the reconciler, then runs the recovery loop.
3. `services/backend/internal/catalog/services/collection.go` and `reviews.go` call the `PublicationEventRecorder`.
4. `services/backend/internal/monitoring/services/publication_recorder.go` saves and dispatches the event.
5. `services/backend/internal/monitoring/services/reconciler.go` reconciles the product and orders the events.
6. `services/backend/internal/monitoring/services/delivery.go` commits the notification through the fences.
7. `services/backend/internal/monitoring/services/rules.go` and `evaluator.go` hold the rule lifecycle and the price rules.
8. `services/backend/internal/httpapi/monitoring.go` registers the owner routes.
9. `services/backend/docs/swagger.json` holds the generated contract.

### Trace from the entry point

A valid publication starts in `internal/catalog/services/collection.go`. The collector calls `PublicationEventRecorder.RecordPublication`. `publication_recorder.go` resolves the product, upserts `alert_publication_events`, and dispatches `publication.alert`. The worker consumes the message in `cmd/worker/main.go` and calls `AlertWorker.HandlePublication`. `reconciler.go` reconciles the product, claims the event in `(effective_at, collected_at, _id)` order, and calls `evaluateEvent`. Each live rule computes `EligiblePrices`, evaluates, and calls `DeliveryChannel.Deliver`. `delivery.go` stages `pending_notification`, upserts the notification, commits on `alert_rules`, adds the commit ID to `monitorings`, then makes the notification visible. The owner reads it through `GET /api/v1/notifications`, which requires the `entrepreneur` role.

### Error handling

`reconciler.go` maps a storage failure to `monitoring.ErrUnavailable`. `delivery.go` keeps a staged record after a failed commit write. Recovery then finishes it. `rules.go` guards the rule input before any write.

## Defects and Retests

No open defect blocks acceptance.

| Defect | Criterion | Cause | Fix or action | Retest |
| --- | --- | --- | --- | --- |
| None open | SC-006 | Not applicable | Not applicable | Not applicable |

One note on the database lifecycle run. The `add-privilege` step makes `db init` fail on purpose. The failure message about `catalog_sources` is the expected negative result, not a defect.

## Pre-Banca and Frontend Scope

The team received no pre-banca feedback. This file records that fact. The team invents no observation and no correction. This meets FR-016 and SC-005.

Sprint 6 delivers the backend, the database upgrade, and the API contract. Item 4 and item 5 UI and navigation work stay deferred to the frontend phase. This meets FR-018.

## Open Work

- Phase 8 (Convergence) tasks T056 through T060 stay open. They cover cleanup errors, repaired history-only approvals, pending-notification recovery, the publication cause offer, and the repeated lifecycle reset.
- Tasks T035 and T040 stay open in `tasks.md`. The records exist (`recovery_integration_test.go`, `reconciler.go`), and their tests pass in this run. Their checkboxes are outside the Phase 7 scope.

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
