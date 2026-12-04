# Tasks: Monitorings and Notifications

**Input**: Design documents from `/specs/005-monitorings-notifications/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/api.md`, `quickstart.md`

**Tests**: Required by Constitution Article II and `quickstart.md` for rules, ownership, persistence, recovery, and integration.

**Organization**: This file groups tasks by user story so the team builds and tests each story alone.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel on different files with no incomplete dependencies.
- **[Story]**: Maps the task to a user story (`US1`, `US2`, `US3`, `US4`).

## Path Conventions

- Coordination database scripts live under `infra/mongodb/`.
- Backend Go code lives under `services/backend/`.

---

## Phase 1: Setup (Database and Shared Errors)

**Purpose**: Prepare MongoDB schemas, indexes, role grants, readiness probes, and shared monitoring errors.

- [x] T001 Add optional fields in `infra/mongodb/schemas/monitoring.js`. Use `period_started_at` (date), `lifecycle_version` (int64), `deleting` (bool), and `committed_notification_ids` (array of objectId).
- [x] T002 [P] Create validators for the six collections in `infra/mongodb/schemas/monitoring-alerts.js`. Use the fields and constraints in `specs/005-monitorings-notifications/data-model.md`. Use optional `pending_audits` arrays, optional `deleted_at` dates, and nonblank `event_key`.
- [x] T003 Register the six collections in `infra/mongodb/init.js`. Add the Sprint 6 indexes in `infra/mongodb/indexes.js`. Use unique `(rule_id, event_key)` for notifications. Use unique `event_key` for audits and unique `_id` for publication events. Add `ix_offer_publications_decided` and `ix_catalog_reviews_approved_decided`. Use descending `occurred_at` and `_id` in the notification list indexes.
- [x] T004 Upgrade `price_crawler_application` grants from Sprint 5 to Sprint 6 in `infra/mongodb/init-app-user.js`. Keep `offer_publications` insert-only.
- [x] T005 [P] Add validation, conflict, and group errors in `services/backend/internal/monitoring/errors.go`
- [x] T006 Update the API readiness probe for the new collections in `services/backend/cmd/api/main.go`

---

## Phase 2: Foundational (Core Models, Shared Stores, and Lifecycle)

**Purpose**: Build shared models, audit storage, lifecycle repository helpers, and fenced monitoring mutations before user stories start.

**CRITICAL**: Complete Phase 2 before any user story phase.

- [x] T007 Update `models.Record` with optional `PeriodStartedAt`, `LifecycleVersion`, `Deleting`, and `CommittedNotificationIDs` in `services/backend/internal/monitoring/models/monitoring.go`
- [x] T008 [P] Create `Rule`, `PendingNotification`, `PendingAudit`, and `RuleType` in `services/backend/internal/monitoring/models/rule.go`. Use `type` (`target_price` or `any_drop`). Use positive int64 `target_price_cents` for `target_price`. Include the optional pending notification, pending audits, and cursor fields from the data model.
- [x] T009 [P] Create `Notification` and `PublicationEvent` in `services/backend/internal/monitoring/models/notification.go`. Use notification `status` (`staging` or `visible`). Use nonblank `event_key`, optional `observation_id`, nonempty `tied_offer_ids`, and optional `read_at`. Use positive int64 `best_price_cents` and optional `target_price_cents` and `previous_price_cents`. Use string UUID `_id` for publication events. Use event `status` (`pending`, `processing`, or `completed`). Use `dispatch_state` (`pending`, `claiming`, or `sent`). Include the event time and optional lease fields from the data model.
- [x] T010 [P] Create `AuditRecord` in `services/backend/internal/monitoring/models/audit.go`. Use unique nonblank `event_key` and optional `before` and `after` objects. Use the rule and group action values in the data model.
- [x] T011 Implement idempotent `AuditRepository` (`$setOnInsert` on unique `event_key`) in `services/backend/internal/monitoring/repositories/audit.go`
- [x] T012 Implement rule lifecycle sync and reset in `services/backend/internal/monitoring/repositories/rules.go`. Stop each live rule and append its `rule_delete` pending audit entry in one update.
- [x] T013 Implement the change from `staging` to `visible` in `services/backend/internal/monitoring/repositories/notifications.go`
- [x] T014 Extend `MonitoringRepository` in `services/backend/internal/monitoring/repositories/monitorings.go`. Keep `committed_notification_ids` across `SetActive`. Mark `deleting: true` before deletion. Remove each commit ID after its notification becomes visible.
- [x] T015 Extend `MonitoringService` in `services/backend/internal/monitoring/services/monitoring.go`. Clear cooldown and `initial_eval_pending` on reactivation. Keep the `deleting` record until all committed notifications are visible. Before removal, stop the live rules and save their pending audit entries.

**Checkpoint**: Database upgrade, models, shared lifecycle stores, and fenced monitoring mutations are ready.

---

## Phase 3: User Story 1 - Configure rules over the lowest valid price (Priority: P1) MVP

**Goal**: Allow entrepreneurs to create, list, inspect, and delete immutable alert rules over the lowest valid price.

**Independent Test**: Create rules on a monitored product and drive prices with a controlled clock. Test re-arm, expiry, continuity, cooldown, creation boundary, and fences.

### Tests for User Story 1

- [X] T016 [P] [US1] Add unit tests in `services/backend/internal/monitoring/services/evaluator_test.go`. Test re-arm, `< 24h` boundaries (`23h59m59s`, `24h00m00s`, `24h00m01s`), and product-level `eligible_until`. Also test cooldown clear on reactivation, inactive rule creation, tied `causeOfferId`, and `pending_audits` recovery.
- [X] T017 [P] [US1] Add HTTP contract, ownership, and write-error (`503`, zero secrets) tests in `services/backend/internal/monitoring/handlers/rules_test.go`

### Implementation for User Story 1

- [X] T018 [P] [US1] Add rule CRUD, atomic `pending_notification` staging, atomic `rule_committed` commit, and healing queries in `services/backend/internal/monitoring/repositories/rules.go`
- [X] T019 [P] [US1] Implement the full-tuple eligibility reader `S(E)` in `services/backend/internal/monitoring/repositories/eligibility.go`. Apply strict `< 24h` expiry. Exclude `history_only` observations from event and creation-time evaluation.
- [X] T020 [US1] Implement `DeliveryChannel` in `services/backend/internal/monitoring/services/delivery.go` after T018. Use a visible record or a saved commit ID as proof of completion. Remove the commit ID after the notification becomes visible. Clear only the matching pending notification. Apply the rule and monitoring commit conditions in the data model.
- [X] T021 [US1] Implement `Evaluator` in `services/backend/internal/monitoring/services/evaluator.go`. Support controlled clock, `S(rule.created_at)` reconstruction, sorted tied `causeOfferId`, `< 24h` continuity, three-part cursor, and commit recovery.
- [X] T022 [US1] Implement `RuleService` in `services/backend/internal/monitoring/services/rules.go`. Set `initial_eval_pending = monitoring.active`. Read the monitoring again after insert. Save and write pending audit entries for creation and deletion. Evaluate a new rule immediately for an active monitoring. Wait for the first valid price after reactivation for an inactive monitoring.
- [X] T023 [P] [US1] Create typed rule request structs (`CreateRule`, path binding) in `services/backend/internal/monitoring/requests/rules.go`. Require positive integer `targetPriceCents` on `target_price` and reject it on `any_drop`.
- [X] T024 [P] [US1] Create rule response structs and assemblers in `services/backend/internal/monitoring/responses/rules.go` and `services/backend/internal/monitoring/assemblers/rules.go`
- [X] T025 [US1] Implement `RuleHandler` (`List`, `Create`, `Detail`, `Delete`, `no-store`, Swagger) in `services/backend/internal/monitoring/handlers/rules.go`
- [X] T026 [US1] Register `/api/v1/monitorings/:id/rules` in `services/backend/internal/httpapi/monitoring.go` and wire `RuleHandler` in `services/backend/cmd/api/main.go`

**Checkpoint**: Phase 3 demonstrates rule CRUD, creation-time evaluation, and owner isolation through the live API.

---

## Phase 4: User Story 2 - Receive and read notifications (Priority: P1)

**Goal**: Allow entrepreneurs to list, inspect, and mark own internal notifications as read with owner isolation and persistence.

**Independent Test**: List notifications by descending event time and ID across pages. Use `unreadOnly`. Use mixed-ID and all-read requests. Restart the API and make sure that read state persists. Make sure that cross-owner access returns `404`.

### Tests for User Story 2

- [X] T027 [P] [US2] Add tests in `services/backend/internal/monitoring/services/notifications_test.go`. Cover event time order, equal-time page boundaries, and late record creation. Cover single, mixed-ID, and all-read requests. Make sure that a read preserves rule state.
- [X] T028 [P] [US2] Add contract and write-error tests in `services/backend/internal/monitoring/handlers/notifications_test.go`. Cover `unreadOnly`, mixed IDs, and `all: true`. Include own unread records, own read records, and a second owner's records. Make sure that only own unread records change. Make sure that the errors return `503` with zero secrets.

### Implementation for User Story 2

- [X] T029 [P] [US2] Add visible-only listing in `services/backend/internal/monitoring/repositories/notifications.go`. Sort and page by `occurred_at` and `_id` in descending order. Add `unreadOnly` and idempotent updates to `read_at`.
- [X] T030 [US2] Implement `NotificationService` (list, get, mark one read, mark several or all read) in `services/backend/internal/monitoring/services/notifications.go`
- [X] T031 [P] [US2] Create notification requests, responses, and assemblers in `services/backend/internal/monitoring/requests/notifications.go`, `services/backend/internal/monitoring/responses/notifications.go`, and `services/backend/internal/monitoring/assemblers/notifications.go`
- [X] T032 [US2] Implement `NotificationHandler` (`List`, `Detail`, `MarkRead`, `MarkManyRead`, `no-store`, Swagger) in `services/backend/internal/monitoring/handlers/notifications.go`
- [X] T033 [US2] Register `/api/v1/notifications` in `services/backend/internal/httpapi/monitoring.go` and wire `NotificationHandler` in `services/backend/cmd/api/main.go`

**Checkpoint**: Phase 4 demonstrates notification reads, mixed-ID batch read, and owner isolation through the live API.

---

## Phase 5: User Story 4 - Trigger notifications end to end (Priority: P1)

**Goal**: Connect valid publications and current approved anomalies from Sprint 5 to rule evaluation and durable recovery.

**Independent Test**: Run a valid publication and a current anomaly approval through Sprint 5. Simulate crashes and races and test exact alert counts.

**Post-convergence work**: Complete T035, T036, and T040 after Phase 8. Keep these tasks open until their tests pass.

### Tests for User Story 4

- [X] T034 [P] [US4] Add `TestMonitoringPublicationPipeline` with the `integration` tag in `services/backend/internal/monitoring/services/pipeline_integration_test.go`. Cover direct publication, current approval, reprocessing, ties, visibility, and `100 -> 80 -> 120`. Make sure that one publication can create one notification for each of two satisfied rules. Publish a valid price after a `history_only` approval. Make sure that the historical price cannot satisfy a rule. Cover identity approval with effect `none` before the anomaly approval that publishes the same observation. Extend `services/backend/tests/integration/collection_stack_e2e_test.go` to show both publication paths create notifications through the live API.
- [x] T035 [P] [US4] Add `TestMonitoringRecovery` with the `integration` tag in `services/backend/internal/monitoring/services/recovery_integration_test.go`. Cover restart after deactivation and the single-rule deletion race. Cover both scan orders on retained Sprint 5 data. Stop after commit ID removal with a visible notification and a matching pending record. Stop monitoring deletion after committed notifications become visible and before rule deletion. Repeat with one of two rules stopped. Make sure that recovery preserves alerts and saves one deletion audit entry per rule. Cover extended downtime and consecutive pending audit entries.

### Implementation for User Story 4

- [X] T036 [P] [US4] Implement `PublicationEventRepository` in `services/backend/internal/monitoring/repositories/publication_events.go`. Support idempotent upserts, dispatch acknowledgment, lease recovery, and completion. Claim by `(effective_at, collected_at, _id)` after product reconciliation. If an earlier event for the product is pending or processing, block the claim.
- [X] T037 [P] [US4] Bind routing key `publication.alert` on `crawler.jobs` and `crawler.work` in `services/backend/internal/catalog/services/job_transport.go`
- [X] T038 [US4] Add publishing approval repair in `services/backend/internal/catalog/services/reviews.go`. Pass `review.DecidedAt` from the publishing approval on insert. Keep `offer_publications` insert-only.
- [X] T039 [US4] Call `PublicationEventRecorder` in `services/backend/internal/catalog/services/collection.go`, `services/backend/internal/catalog/services/collection_service.go`, and `services/backend/internal/catalog/services/reviews.go`. Exclude `history_only` approvals. Use the decision that published the observation for `visible_at`.
- [x] T040 [US4] Implement `AlertReconciler` and `AlertWorker` in `services/backend/internal/monitoring/services/reconciler.go`. Scan periodically from the earliest live rule period. Reconcile the product before each claim. Repair the publishing approval and use its time for `visible_at`. Resume monitoring deletion and stop orphaned rules with pending deletion audits. Recover staged and visible notifications with pending records. Recover pending audit entries.
- [X] T041 [US4] Wire `PublicationEventRecorder` and `JobTransport` dispatch in `services/backend/cmd/api/main.go`
- [X] T042 [US4] Wire `PublicationEventRecorder` into worker `collectionService`, plus `publication.alert` consumer and ten-second `AlertReconciler` loop, in `services/backend/cmd/worker/main.go`

**Checkpoint**: Phase 5 demonstrates end-to-end Sprint 5 publication and approval triggers plus full crash recovery.

---

## Phase 6: User Story 3 - Organize private interest groups (Priority: P2)

**Goal**: Allow entrepreneurs to create, list, inspect, rename, delete, and manage catalog products inside private interest groups.

**Independent Test**: Create groups for two owners, manage products, rename, and delete. Test `404` isolation, `409` duplicate, and untouched catalog records.

### Tests for User Story 3

- [X] T043 [P] [US3] Add unit tests in `services/backend/internal/monitoring/services/groups_test.go`. Cover CRUD, product checks, duplicate rejection, consecutive `pending_audits` recovery, and untouched catalog records.
- [X] T044 [P] [US3] Add HTTP contract, ownership, and write-error (`503`, zero secrets) tests in `services/backend/internal/monitoring/handlers/groups_test.go`

### Implementation for User Story 3

- [X] T045 [P] [US3] Create `Group` and `GroupItem` models in `services/backend/internal/monitoring/models/group.go`. Include trimmed `name` (1 to 100 chars), `deleted_at`, and `pending_audits`.
- [X] T046 [US3] Implement `GroupRepository` in `services/backend/internal/monitoring/repositories/groups.go`. Filter `deleted_at: nil`. Apply partial unique `(group_id, product_id)`. Append pending audit entries and remove completed deletion records.
- [X] T047 [US3] Implement `GroupService` (CRUD, product add/remove, and `pending_audits` flush) in `services/backend/internal/monitoring/services/groups.go`
- [X] T048 [P] [US3] Create group requests, responses, and assemblers in `services/backend/internal/monitoring/requests/groups.go`, `services/backend/internal/monitoring/responses/groups.go`, and `services/backend/internal/monitoring/assemblers/groups.go`
- [X] T049 [US3] Implement `GroupHandler` for group CRUD and product add/remove (`no-store`, Swagger) in `services/backend/internal/monitoring/handlers/groups.go`
- [X] T050 [US3] Register `/api/v1/interest-groups` in `services/backend/internal/httpapi/monitoring.go` and wire `GroupHandler` in `services/backend/cmd/api/main.go`

**Checkpoint**: Phase 6 demonstrates private interest groups and owner isolation through the live API.

---

## Phase 7: Polish and Cross-Cutting Concerns

**Purpose**: Regenerate OpenAPI, run full verification, and record Sprint 6 delivery evidence and Article VI handoff.

- [x] T051 Regenerate `services/backend/docs/swagger.json` and update mocks with pinned Mockery `v2.53.2`
- [x] T052 Add `go test -count=1 -v -tags=integration ./internal/monitoring/services` to `tests/integration/stack-lifecycle.sh`. Require a pass from `TestMonitoringPublicationPipeline` and `TestMonitoringRecovery`.
- [x] T053 Use the `make test-api`, `make test-integration`, and `make test-e2e` targets in `Makefile`. Record the publication and recovery test results separately.
- [x] T054 Do the scenarios in `specs/005-monitorings-notifications/quickstart.md`. Use `make init-db` for the database and application role. Include a retained Sprint 5 database.
- [x] T055 Record Sprint 6 delivery evidence and Article VI handoff in `specs/005-monitorings-notifications/delivery-evidence.md`. Map SC-001 through SC-007 to results. Record revisions, check status, readability findings, reading order, defects, frontend scope, and the absence of pre-banca feedback.

---

## Dependencies and Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies. Start immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1. Blocks all user stories.
- **Phase 3 (US1)**: Depends on Phase 2.
- **Phase 4 (US2)**: Depends on Phase 3 for shared API files.
- **Phase 5 (US4)**: Depends on Phase 3 for rule evaluation and Phase 4 for notification API tests.
- **Phase 6 (US3)**: Depends on Phase 5 for shared API files.
- **Phase 7 (Polish)**: Depends on Phases 3 through 6.

Complete the shared API edits in order: T026, T033, T041, then T050. Complete T018 before T020.

### Parallel Opportunities

- Phase 1: `T002` and `T005` can run in parallel with `T001`.
- Phase 2: `T008`, `T009`, and `T010` can run in parallel.
- Phase 3 (US1): Write `T016` and `T017` in parallel. Then complete `T018`, `T019`, `T023`, and `T024` in parallel.
- Phase 4 (US2): Write `T027` and `T028` in parallel. Then complete `T029` and `T031` in parallel.
- Phase 5 (US4): Write `T034` and `T035` in parallel. Then complete `T036` and `T037` in parallel.
- Phase 6 (US3): Write `T043` and `T044` in parallel. Complete `T045` before `T046` and `T048`. Then complete `T046` and `T048` in parallel.

---

## Implementation Strategy

### MVP First (User Story 1)

1. Complete Phase 1 (Setup) and Phase 2 (Foundational).
2. Complete Phase 3 (US1: rules and evaluator).
3. Stop and test US1 independently through the live API.

### Incremental Delivery

1. Deliver Phase 3 (US1: rules and evaluation engine).
2. Deliver Phase 4 (US2: persisted notifications and read state).
3. Deliver Phase 5 (US4: end-to-end Sprint 5 trigger and crash recovery).
4. Deliver Phase 6 (US3: private interest groups).
5. Complete Phase 7 (OpenAPI, integration validation, and Sprint 6 delivery evidence).


## Phase 8: Convergence

- [x] T056 CRITICAL: Return cleanup errors in `services/backend/internal/monitoring/services/delivery.go`. Add failure and recovery tests. Trace to Constitution VI and FR-015 (partial).
- [x] T057 CRITICAL: Exclude repaired `history_only` approvals from `services/backend/internal/monitoring/repositories/eligibility.go`. Use the publishing review time. Add MongoDB regression tests. Trace to FR-004 and FR-008 (contradicts).
- [x] T058 Add pending notification recovery to `services/backend/internal/monitoring/services/delivery.go`. Test each commit and cleanup boundary. Trace to FR-008 and T021 (partial).
- [x] T059 Set the publication trigger as the cause offer in `services/backend/internal/monitoring/services/evaluator.go`. Test tied and non-tied triggers. Trace to FR-006 and SC-007 (partial).
- [x] T060 Review the repeated lifecycle reset fields in `services/backend/internal/monitoring/repositories/rules.go`. Keep all reset paths consistent. Trace to Constitution VI (partial).

## Phase 9: Convergence

- [x] T061 CRITICAL. Recover pending group and item audits in `services/backend/internal/monitoring/services/reconciler.go`. Remove deleted records after audit recovery. Add interruption tests per Constitution I, FR-013, and T040 (missing).
- [x] T062 CRITICAL. Use one recovery path in `services/backend/internal/monitoring/services/delivery.go` for pending notifications, staging records, and commit IDs. Add tests for interruptions and concurrent retries per Constitution I and VI, FR-008, and T058 (partial).
- [x] T063 CRITICAL. Record the defects, fixes, retest results, and open actions in `specs/005-monitorings-notifications/delivery-evidence.md`. Cite the tests for each acceptance result per Constitution V, FR-017, and T055 (partial).
- [x] T064 CRITICAL. Make event claims exclusive for each product in `services/backend/internal/monitoring/repositories/publication_events.go`. Add tests for concurrent claims and late events per FR-008, SC-003, and T036 (contradicts).
- [x] T065 CRITICAL. Synchronize live rules with the active monitoring before the worker completes a publication in `services/backend/internal/monitoring/services/reconciler.go`. Add a test for a publication during reactivation per FR-020, FR-021, and T012 (contradicts).
- [x] T066 CRITICAL. Prevent an observation that expired at its effective time from starting an evaluation in `services/backend/internal/monitoring/services`. Add direct publication and approval tests per FR-004, FR-005, and T039 (contradicts).
- [x] T067 Add a retained Sprint 5 database to the approval recovery tests in `tests/integration/stack-lifecycle.sh`. Use the upgraded application role. Do both scan orders per T004, T035, and T054 (partial).
- [x] T068 Add an API restart to `services/backend/tests/integration/collection_stack_e2e_test.go` after the owner marks a notification as read. Make sure that the API returns the saved read state per US2/AC1 and SC-004 (partial).
- [x] T069 Use the same group name rules in `infra/mongodb/schemas/monitoring-alerts.js` and `services/backend/internal/monitoring/services/groups.go`. Add a test with an embedded line break per FR-015, T002, and T045 (partial).


## Phase 10: Convergence

- [x] T070 CRITICAL. Preserve item audits during concurrent product addition and group deletion. Recover items without a live group in `services/backend/internal/monitoring/services/reconciler.go`. Add interruption tests per Constitution I, FR-011, FR-013, and T061 (contradicts).
- [x] T071 CRITICAL. Claim the earliest pending event in one operation in `services/backend/internal/monitoring/repositories/publication_events.go`. Add a test with an earlier event during a claim per Constitution I, FR-008, and T036 (contradicts).
- [x] T072 CRITICAL. Include current approvals without a publication row in `services/backend/internal/monitoring/repositories/eligibility.go`. Add a test for rule creation before publication recovery per Constitution I, FR-004, FR-020, and T019 (partial).
- [x] T073 CRITICAL. Recover staging records without a pending rule entry in `services/backend/internal/monitoring/services/reconciler.go`. Preserve committed notifications during concurrent cleanup. Add an interruption test per Constitution I, FR-008, T058, and T062 (partial).
- [x] T074 CRITICAL. Use `notificationIds` for the batch request in `services/backend/docs/swagger.json`. Make sure that the generated request matches the API per Constitution IV, FR-007, and T051 (contradicts).
- [x] T075 CRITICAL. Add approved reviews to the retained Sprint 5 database before the role upgrade in `tests/integration/db-lifecycle.sh`. Use the upgraded application role to do both publication scan orders on that database. Record both results per Constitution II, T035, T054, and T067 (partial).
- [x] T076 CRITICAL. Use the official ASD-STE100 dictionary for the prose in `specs/005-monitorings-notifications/`. Preserve the requirements and task IDs. Do the vocabulary and sentence checks per Constitution VII (contradicts).
- [x] T077 Resume unfinished publication events with `dispatch_state: sent` and missing queue references. Add a test for pending events and expired processing claims per SC-003, T036, and T040 (partial).
- [x] T078 Match the group name rule in `infra/mongodb/schemas/monitoring-alerts.js` to the API. Add database tests for embedded carriage returns and Unicode line separators per FR-015 and T069 (partial).
- [x] T079 Review the rule, notification, and interest group screens in `services/frontend/src/`. Record their separate delivery scope or remove them from this feature per FR-018 and the plan scope (unrequested).


## Phase 11: Convergence

- [x] T080 CRITICAL. Keep items with pending audits during deletion in `services/backend/internal/monitoring/repositories/groups.go`. Add a test for item removal during orphan cleanup per Constitution I, FR-013, and T070 (contradicts).
- [x] T081 CRITICAL. Merge current approvals from `catalog_reviews` with publication rows by observation ID in `services/backend/internal/monitoring/repositories/eligibility.go`. Use the review decision time for eligibility. Add a test for rule creation before publication repair per Constitution I, FR-004, FR-020, and T072 (partial).
- [x] T082 CRITICAL. Add approved reviews to the retained database before `db init` in `tests/integration/db-lifecycle.sh`. Do each scan first in a separate test with the upgraded application role. Record both results per Constitution II, T035, and T075 (partial).
- [x] T083 CRITICAL. Use the ASD-STE100 Issue 9 dictionary to correct the feature prose. Preserve the requirements and task IDs. Record the vocabulary and sentence checks per Constitution VII and T076 (contradicts). [Official dictionary](https://www.asd-ste100.org/assets/files/ASD-STE100_ISSUE9.pdf)
- [x] T084 CRITICAL. Correct the completion status in `specs/005-monitorings-notifications/delivery-evidence.md`. Record the open backend tasks and the next actions per Constitution V, FR-017, and T063 (contradicts).
- [x] T085 Use the stored time and lease to retry unfinished `sent` events in `services/backend/internal/monitoring/repositories/publication_events.go`. Keep the event order and the notification key. Add tests for pending events and expired or active claims per SC-003 and T077 (partial).
- [x] T086 Match the database name rule to `strings.TrimSpace` in `infra/mongodb/schemas/monitoring-alerts.js`. Add tests for final line feeds and Unicode whitespace at name boundaries per FR-015 and T078 (partial).

## Phase 12: Convergence

- [x] T087 CRITICAL. Use the ASD-STE100 Issue 9 dictionary for the feature prose. Keep the requirements and task IDs. Record the vocabulary and sentence checks per Constitution VII, T076, and T083 (contradicts).
- [x] T088 CRITICAL. Apply the publication to the rule after a concurrent reactivation in `services/backend/internal/monitoring/services/reconciler.go`. Add a test that reactivates the monitoring after the worker reads the old state. Make sure that the worker sends one notification per Constitution I, FR-020, FR-021, and T065 (contradicts).
- [x] T089 CRITICAL. Remove saved commit IDs for visible notifications without pending rule entries in `services/backend/internal/monitoring/services/reconciler.go`. Add a test that stops a second delivery after it saves the same commit ID. Keep the visible notification per Constitution I, FR-008, and T062 (partial).
- [x] T090 CRITICAL. Use the later of collection time and decision time for the publication recovery limit in `services/backend/internal/monitoring/services/reconciler.go`. Add tests for a direct publication and an approval. Use a decision time before the rule period. Use a collection time inside the rule period per Constitution I, FR-008, and T040 (contradicts).
- [x] T091 CRITICAL. Recover the offer link and publication for a current identity approval in `services/backend/internal/monitoring/services/reconciler.go`. Add a test that stops the service before it saves the link. Make sure that recovery saves the link and creates one notification per Constitution I, FR-019, and plan item 4 (partial).
- [x] T092 CRITICAL. Use the upgraded application role to do both recovery scan orders on retained Sprint 5 data in `tests/integration/db-lifecycle.sh`. Make sure that the production recovery code creates one event and one notification in each order. Make sure that a history-only approval creates zero events. Record the event time and the publication state per Constitution II, T035, T075, and T082 (partial).
- [x] T093 Add a live API test for interest groups in `services/backend/tests/integration/`. Use two owners. Add a catalog product to each group. Make sure that each owner can see only their own group. Make sure that group deletion keeps the catalog records per US3/AC1, US3/AC2, and SC-001 (partial).

## Phase 13: Convergence

- [x] T094 CRITICAL. Copy the backend module into the isolated lifecycle workspace. Run the production recovery and worker code on the retained Sprint 5 database in `tests/integration/db-lifecycle.sh`. Do both scan orders with the upgraded application role. Assert one event and one visible notification for the current approval. Assert zero events for a history-only approval. Record the event time and publication state per Constitution II, T092, FR-008, and FR-019 (partial).
