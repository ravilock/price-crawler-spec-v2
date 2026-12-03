# Feature Specification for Monitorings and Notifications

Sprint 6 draft. Date 2026-12-03. Coordination branch `main`.

## Baseline and Existing Behavior

The behavior below already exists. This specification does not re-scope it.

- Sprint 3 supplies the monitoring CRUD. An entrepreneur creates, lists, gets, activates, deactivates, and deletes an own monitoring. Owner isolation applies. The `monitorings` collection stores the records.
- Sprint 5 supplies the integration flow. The flow runs from discovery to queue to collection to review or publication to comparison.
- The team received no pre-banca feedback. This specification records that fact. It invents no observations and no corrections.

## Clarifications

### Session 2026-12-03

- Q: How many rules of one type can a monitoring hold? → A: Many. Rules are immutable. Delete stops a rule.
- Q: Does reactivation start a new evaluation period? → A: Yes. The service starts a new period for all rules.
- Q: How does the service detect a price gap? → A: A publication tests that the product kept at least one eligible offer strictly under 24 hours.
- Q: Which offer does a tied-price notification identify? → A: The record holds the best price and all tied offers. The service marks the cause offer.
- Q: How does a late event affect the current rule state? → A: The service applies only a newer event. The order uses effective time, collection time, and observation ID. Effective time is the later of collection time and publication or approval time.
- Q: Does Sprint 6 include a way to list only unread notifications? → A: Yes. The notification list accepts `unreadOnly`.
- Q: When recovery saves an older notification after a newer one, which notification does the list show first? → A: Show the notification for the newer event first.

## User Scenarios & Testing

### User Story 1. Configure rules over the lowest valid price (P1)

An entrepreneur configures alert rules on an own monitoring. The rules evaluate the lowest valid price of the monitored canonical product.

1. Set a target price at or above the current best price. The service alerts on the first evaluation with a valid price. The service re-arms the rule only after a valid price rises above the target.
2. Set a target price below the current best price. The service sends no alert. The service alerts only after a valid price falls to the target.
3. Set an any-drop rule with a previous valid reference price. A best price strictly lower than the reference causes an alert.
4. Trigger two drops inside six hours. The service alerts once. During the cooldown it updates the reference. It queues no later notification.
5. Interrupt the eligible price for one interval and restore it. The service starts a new reference. It does not compare the two periods. It sends no drop alert for the gap.
6. Expire the price or lose the offer. The service sends no drop alert. The event does not re-arm a target price.
7. Create two target-price rules with different targets. The service evaluates each rule alone. Delete one rule. The service stops only that rule.

**Why this priority**: Rules are the core of the module. The rules control the creation of a notification.

**Independent Test**: Configure each rule type on a monitored product. Change the published price with a controlled clock. Inspect the alerts and the rule state.

**Acceptance Scenarios**:

1. **Given** a target-price rule with a valid price at or below the target, **When** the service evaluates the rule, **Then** it creates one notification.
2. **Given** a target-price rule that sent an alert, **When** a valid price rises above the target, **Then** the rule re-arms for the next qualifying fall.
3. **Given** an any-drop rule with a reference and a lower best price, **When** the service evaluates the rule, **Then** it creates one notification.
4. **Given** a drop alert inside the six-hour cooldown, **When** another lower price publishes, **Then** the service updates the reference and creates no notification.

---

### User Story 2. Receive and read notifications (P1)

An entrepreneur reads own notifications and marks them as read. Each notification shows the event that caused it, the best price, the tied offers, and the cause offer.

1. Open the notification list. The service shows only the notifications of the owner in descending event time.
2. Mark one notification as read. The state persists. The rule state and the price data do not change.
3. Ask for another owner's notification. The service denies the request. It reveals no content.

**Why this priority**: A rule has no value without a persisted, readable notification.

**Independent Test**: Create a notification. List and read it. Restart the service. Confirm that the read state persists. Confirm that a second owner receives a denial.

**Acceptance Scenarios**:

1. **Given** one unread notification for an owner, **When** the owner marks it as read, **Then** the record shows the read state after a restart.
2. **Given** a notification of one owner, **When** another owner requests it, **Then** the service denies the request and returns no content.
3. **Given** recovery saves an older notification after a newer one, **When** the owner lists notifications, **Then** the newer event appears first.

---

### User Story 3. Organize private interest groups (P2)

An entrepreneur groups catalog products of interest. A group is private. A group does not change catalog links, history, or matching.

1. Create a group and add catalog products. The service saves the group for the owner only.
2. Rename or delete the group. The service changes no product, link, or price record.
3. Remove one product from the group. The service keeps the product and all monitorings.
4. Add an item that is not a catalog product. The service denies the item.

**Why this priority**: Groups organize personal interest. They are not a condition for a rule and not a price basket.

**Independent Test**: Create one group for each of two entrepreneurs. Add products. Confirm isolation, rename, delete, and the untouched catalog records.

**Acceptance Scenarios**:

1. **Given** an entrepreneur, **When** the owner adds a catalog product to a group, **Then** the group holds the product and no other owner sees it.
2. **Given** a group with a product, **When** the owner deletes the group, **Then** the product, its links, and its price records remain.

---

### User Story 4. Trigger notifications end to end (P1)

A valid publication or an approved anomaly changes the best price. The service evaluates the rules and creates the notifications.

1. Publish a valid observation through the Sprint 5 flow. The service recomputes the best price and evaluates the rules.
2. Approve a held anomaly. The service applies the same rules to the approved price.
3. Reprocess the same publication event twice. The service creates no duplicate notification.
4. Delete the monitoring. The service stops new notifications. Issued notifications and audit records remain.
5. Deactivate the monitoring. The service creates no new notification for its rules.

**Why this priority**: The end-to-end flow is the Sprint 6 integration obligation.

**Independent Test**: Publish one valid price and approve one anomaly. Confirm the notifications, the missing duplicates, and the behavior after delete or deactivate.

**Acceptance Scenarios**:

1. **Given** a rule and a valid publication that meets the rule, **When** the service evaluates the rules, **Then** it creates one notification.
2. **Given** the same publication event, **When** the service processes it again, **Then** it creates no second notification.
3. **Given** a deleted monitoring, **When** a valid price publishes, **Then** the service creates no new notification and keeps the issued records.

---

### Edge Cases

- A new rule with no eligible price waits. It does not alert on an empty or expired price.
- A price stays equal to the reference. The service treats it as no drop.
- A rule alerts, then the price rises above the target. The target rule re-arms. The drop rule uses the higher price as its reference.
- The service restarts between the publication and the notification. Recovery creates one notification from the saved facts. This rule applies even after downtime longer than 24 hours, for an observation valid at its effective time.
- A tie between two offers meets the best price. The service uses the tie value as the best price.
- An inactive monitoring keeps its history. It produces no new notification.
- A monitoring with many rules of one type evaluates each rule alone.
- A late publication older than the rule state changes no reference and sends no notification. An approved anomaly enters evaluation at its approval time while keeping its original collection time for 24-hour expiry.
- A reactivated monitoring starts a new period. Each rule resets its reference and re-arm state.

## Requirements

A monitoring belongs to one entrepreneur and one canonical product. A rule belongs to one monitoring. A notification belongs to one rule and one recipient. An interest group belongs to one entrepreneur.

### Functional Requirements

- FR-001. The service must evaluate alert rules over the lowest valid price of the monitored canonical product. A rule must not target one store or the sum of a group.
- FR-002. The service must alert on the first evaluation with a valid price. The evaluation applies to a target-price rule. The condition is a price at or below the target. This evaluation includes the creation of the rule. The service must re-arm the rule only after a valid price rises above the target. An absent price must not re-arm the rule.
- FR-003. The service must require a previous valid reference price for an any-drop rule. A best price strictly lower than the reference causes an alert. The service must apply a six-hour cooldown for each rule. During the cooldown the service must update the reference and must queue no notification for later.
- FR-004. The service must recompute the best price after each valid publication. The service must apply the same rules to a current approved anomaly. A held, rejected, expired, or `history_only` observation must not start an evaluation or satisfy a rule.
- FR-005. After an interval without an eligible price the service must start a new reference for an any-drop rule. The service must compare prices only inside one continuous period. Continuity applies at the product level while at least one eligible offer stays valid strictly under 24 hours. A broken chain must start a new reference and must send no drop alert. An absent price, an expired price at or past 24 hours, or a missing offer must not count as a drop.
- FR-006. The service must persist each notification as an internal record. The record must keep the rule and the recipient. It must keep the event that caused it, the best price, the tied eligible offers, and the cause offer. On rule creation with tied offers, the service must sort tied offer IDs ascending and pick the first as the cause offer. The record must keep the read state and the event time. The event time is the effective time of the publication or the creation time of the rule. A notification must remain private to its owner.
- FR-007. The owner must list own notifications and mark one, several, or all as read. The service must sort by event time, then by notification ID, both in descending order. The owner can use `unreadOnly` to list only unread notifications. A batch read with mixed IDs must update only own unread notifications, ignore absent or other owners' IDs, and return the marked count. The read state must persist. A read must not change rule state, price data, or the record identity.
- FR-008. One publication event must create at most one notification for each satisfied rule. This rule includes reprocessing and redelivery. The service must use a stable idempotency key. The service must order evaluations by effective time, collection time, and observation ID. Effective time is the later of collection time and publication or approval time. Original collection time still governs the 24-hour price expiry. The service must apply only an event that is newer than the current rule state. An older event must complete its event idempotency record without changing rule state or sending a notification.
- FR-009. Deletion of a monitoring must stop its rules under FR-012. Issued notifications, their identity, and their audit records must remain. A recreation must start new rules and new evaluation state.
- FR-010. An interest group must be private to one entrepreneur and must contain catalog products. A group item must not change links, history, or matching. A group must not sum prices or compare different packages by unit.
- FR-011. The owner must create, list, inspect, rename, and delete own groups. The owner must add and remove catalog products. Every group operation must enforce ownership.
- FR-012. The service must notify only for an active monitoring and a live rule. An inactive or deleted monitoring or a deleted rule must produce no new notification.
- FR-013. The service must record an audit entry for each rule creation and deletion and each group change. The entry must hold the actor, action, entity, time, and before and after values.
- FR-014. The service must enforce roles and ownership for rules, notifications, and groups on every protected operation. Personal data of one entrepreneur must remain inaccessible to another.
- FR-015. The service must return clear errors for invalid input, missing references, and unauthorized requests. It must not expose secrets or report a failed write as success.
- FR-016. The team must record that the team received no pre-banca feedback. The team must not invent observations or corrections.
- FR-017. The team must record rule changes, functional tests, defects, fixes, retests, and actions for open defects.
- FR-018. The backend and API must deliver this module. User-interface and navigation work must remain out of scope and deferred to the frontend.
- FR-019. The service must connect a valid publication and a current approved anomaly to notification creation through the existing discovery, collection, review, publication, and comparison flow.
- FR-020. The owner must create and delete own rules. A monitoring holds many rules of one type. A rule is immutable after creation. For an active monitoring, the service must evaluate a new rule immediately. For an inactive monitoring, the service must wait for the first valid price after reactivation. A new rule must not evaluate earlier pending events from before its creation. A deletion must stop the rule under FR-012.
- FR-021. A reactivation of a monitoring must start a new evaluation period for all its rules and clear any pending initial evaluation. The target rule must evaluate the next valid price. The any-drop rule must set a new reference and clear any remaining six-hour cooldown.

### Key Entities

| Entity | Purpose |
| --- | --- |
| Alert rule | Owner condition on the best price of one monitored product. A monitoring holds many rules of one type. A rule is immutable. Delete stops it. |
| Notification | Persisted internal alert for one rule and recipient, with a read state. It records the best price, the tied eligible offers, and the cause offer |
| Interest group | Private list of catalog products for one entrepreneur |
| Interest group item | Reference from one group to one catalog product |

## Success Criteria

### Measurable Outcomes

| Criterion | Sprint 6 obligation | Acceptance evidence | Result |
| --- | --- | --- | --- |
| SC-001 | Third module implemented | Show the rule setup, the notification list, the read state, and the groups through the API. | Pending |
| SC-002 | Integration between modules | Show one valid publication and one anomaly approval that create notifications through the Sprint 5 flow. | Pending |
| SC-003 | No duplicate or lost alerts | Show one notification after reprocessing. Show one notification across two drops during cooldown. Show one notification after restart or extended downtime. Show zero notifications for a price gap or late event. | Pending |
| SC-004 | Persistence and ownership | Show that the read state persists and that two entrepreneurs cannot read each other's rules, notifications, or groups. | Pending |
| SC-005 | Pre-banca record | Record that the team received no feedback, without invented observations. | Pending |
| SC-006 | Tests and defect record | Record rule creations and deletions, test results, defects, fixes, retests, and open actions. | Pending |
| SC-007 | Tied prices and late events | Show one correct notification for a tied best price. Show that an older event changes no reference and sends no notification. | Pending |

## Scope Boundaries

In scope:

- The backend and the API for rules, notifications, groups, and the end-to-end trigger. The notification list includes `unreadOnly`.

Deferred to the frontend:

- The user-interface improvements and the navigation adjustments in Sprint 6 items 4 and 5.

Out of scope:

- External channels, such as e-mail.
- Dashboards, reports, catalog search, and filters for queries, reports, or dashboards. These belong to Sprint 7.
- A third personal alert type for an anomaly. An anomaly stays an operational signal for the Manager and the Admin.

## Assumptions

- The Sprint 3 monitoring CRUD and the Sprint 5 integration flow stay as the baseline.
- A rule evaluates the lowest valid published price at the canonical product level.
- A monitoring holds many rules of one type. Rules are immutable after creation.
- The service uses a controlled clock in tests for the six-hour cooldown.
- The initial delivery uses internal notifications only. The design separates the rule from the delivery channel.
- The service preserves issued notifications and audit records after the deletion of a monitoring.
- The frontend partner owns the browser flow. This feature supplies the API contract.
- Source: [price-crawler.md](../../price-crawler.md) sections 2.1, 6, 9, 10 and [section 12.1](../../price-crawler.md#121-sprints-simuladas-e-critérios-de-aceite).
- Source: [requisitos-por-sprint.md](../../requisitos-por-sprint.md#entregas-obrigatórias---sprint-6).
- Source: [GLOSSARY.md](../../GLOSSARY.md) and the [constitution](../../.specify/memory/constitution.md).
