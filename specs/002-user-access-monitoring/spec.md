# Feature Specification: Sprint 3 User Access and Monitoring

**Feature Branch**: Not specified

**Created**: 2026-11-19

**Status**: Draft

**Input**: Sprint 3 requirements and approved project specification, building on the Sprint 2 database and repository foundation.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Register and sign in (Priority: P1)

A new person registers and signs in to access the application with a consumer account. Their identity is linked to a persistent local profile; returning users can sign in without creating another profile.

**Why this priority**: Real identity and persistent profiles are prerequisites for protected personal flows.

**Independent Test**: Register a new account, sign in, restart the application and sign in again; inspect that one linked profile persists.

**Acceptance Scenarios**:

1. **Given** a person is unregistered, **When** they complete valid registration and sign in, **Then** they receive consumer access and one local profile linked to their identity.
2. **Given** an existing user, **When** they sign in again, **Then** the same local profile is used without a duplicate.
3. **Given** invalid credentials or incomplete registration, **When** access is attempted, **Then** access is denied and a useful message is shown.

### User Story 2 - Protect access by role and owner (Priority: P1)

An administrator assigns authorized roles through the identity administration console. An entrepreneur can access only their own monitoring records; consumers, visitors and other entrepreneurs cannot use that access to view or change another owner's records.

**Why this priority**: Protected data and privileged roles must be trustworthy before personal monitoring is usable.

**Independent Test**: Exercise allowed and denied operations with a visitor, consumer, two entrepreneurs, manager and administrator, including direct requests for another owner's record.

**Acceptance Scenarios**:

1. **Given** a self-registered consumer, **When** they try to manage monitorings or grant themselves a privileged role, **Then** the operation is denied.
2. **Given** an administrator has promoted a user to entrepreneur, **When** that user signs in with the effective role, **Then** they can manage their own monitorings.
3. **Given** two entrepreneurs with separate monitorings, **When** either attempts to read, change or delete the other's record, **Then** access is denied and the record remains unchanged.
4. **Given** a missing, invalid or expired identity credential, **When** a protected operation is requested, **Then** access is denied.

### User Story 3 - Manage personal monitorings (Priority: P1)

An entrepreneur tracks an existing canonical product, sees their own monitorings, changes activation and deletes a monitoring. The changes persist and do not alter shared catalog products or another person's data.

**Why this priority**: Monitoring is the approved main CRUD and delivers the required real, persisted Sprint 3 flow.

**Independent Test**: As an entrepreneur, create, list, inspect, deactivate, reactivate and delete a monitoring through the application; verify each result and persistence after restart.

**Acceptance Scenarios**:

1. **Given** an existing canonical product and an entrepreneur without a monitoring for it, **When** they create one, **Then** it is saved for that entrepreneur and appears in their list and detail.
2. **Given** a monitoring, **When** its owner changes activation, **Then** the new state persists and is visible after reopening the application.
3. **Given** an existing monitoring, **When** its owner deletes it, **Then** it is absent from their active records and its product and other owners' records remain available.
4. **Given** an existing owner/product pair, including an inactive monitoring, **When** the same owner tries to create it again, **Then** no duplicate is created; another entrepreneur may monitor the same product.
5. **Given** an authenticated entrepreneur's first application request and an existing product, **When** they submit a valid create request, **Then** the application provisions one profile and creates the monitoring for that profile.
6. **Given** a valid product ID with no matching canonical product, **When** an entrepreneur submits a create request, **Then** the application reports that the product was not found and creates no monitoring.
7. **Given** a dependency outage prevents first-access profile provisioning, **When** an authenticated entrepreneur submits a create request, **Then** the application reports a temporary outage and creates no monitoring.

### User Story 4 - Demonstrate the connected local system (Priority: P2)

A team member follows the project instructions to start the local application and demonstrate real communication with the Sprint 2 data foundation, including persisted registration and monitoring changes.

**Why this priority**: A reproducible local deployment and working data connection are mandatory deliverables.

**Independent Test**: Follow the setup from clean checkouts and storage, perform a monitoring change, restart, and retrieve it without reseeding.

**Acceptance Scenarios**:

1. **Given** documented prerequisites and configuration, **When** a team member starts the local system, **Then** the application connects to the initialized data store and supports the Sprint 3 flows.
2. **Given** a persisted profile and monitoring, **When** the application is stopped and restarted without resetting storage, **Then** the same data remains available to its owner.
3. **Given** the data store or identity service is unavailable, **When** a dependent operation is attempted, **Then** it fails clearly without reporting an unsaved change as successful.

### Edge Cases

- Duplicate or invalid registration details are rejected by the identity service without creating a second local profile; credentials and sensitive details are not exposed in errors.
- Concurrent attempts to create the same owner/product monitoring yield at most one record, including when the existing record is inactive.
- A user cannot select another owner or gain permissions by changing client-supplied data; roles and identity are verified for protected operations.
- Missing or deleted product references and unavailable dependencies cause a clear failure. Retry must not create duplicate profiles or monitorings.
- Deletion preserves the shared product and price history; future associated rules terminate, issued notifications and audit remain identifiable, and recreation starts with a new monitoring and new rule/evaluation state.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The application MUST connect to the Sprint 2 persistent data foundation and demonstrate real reads and writes through the application, with data retained across a normal restart.
- **FR-002**: People MUST be able to register and sign in through the approved identity provider using its required account details. Self-registration MUST grant only the consumer role.
- **FR-003**: On first authenticated access the system MUST create a local profile associated uniquely with the identity subject, containing the approved name and email; later access MUST reuse that profile. The application MUST NOT store passwords.
- **FR-004**: Only an administrator may promote roles through the identity administration console; the application MUST NOT provide self-promotion. Visitor is an unauthenticated access condition, not an account role.
- **FR-005**: The system MUST validate identity credentials for protected operations, including authenticity, issuer, intended recipient and expiration, and enforce effective roles and ownership on the server for every protected operation.
- **FR-006**: Authenticated users with a project role may read their own profile. The Sprint 3 product selector and monitoring operations require the entrepreneur role, and monitorings are private to their owner. Consumer, manager and administrator roles alone grant no monitoring access. Public catalog consultation remains an MVP entitlement delivered in Sprint 4. Privileged catalog and source capabilities remain governed by the approved project specification.
- **FR-007**: An entrepreneur MUST be able through the application interface and service to create a monitoring for an existing canonical product, list and inspect their own records, change activation and delete their own monitoring, with each change persisted.
- **FR-008**: Each monitoring MUST have one existing owner and one existing canonical product. The system MUST enforce one monitoring per owner/product pair regardless of activation, while allowing different owners to monitor the same product.
- **FR-009**: The owner MUST be derived from the authenticated identity, and attempts to read or modify another owner's monitoring MUST be denied without revealing its contents or changing it.
- **FR-010**: Deleting a monitoring MUST leave its owner, canonical product, offers and price history intact. Associated rules must cease to produce new notifications; previously issued notifications and audit must remain identifiable. Recreating it MUST start a new monitoring identity and new rule/evaluation state. These future-dependent effects apply where those records exist; implementing alerts, notifications or audit is not required in this sprint.
- **FR-011**: The system MUST reject invalid input, duplicate monitoring pairs, missing references and unauthorized requests, and present clear outcomes without exposing secrets or claiming failed writes succeeded.
- **FR-012**: The local delivery MUST include instructions for obtaining the separate repositories, prerequisites, configuration without committed secrets, starting the required services, preparing demonstration identities and catalog data, and verifying the connection and end-to-end flows.
- **FR-013**: Sprint evidence MUST map all six Sprint 3 academic obligations to actual results, including allowed and denied access, persistence and local execution; record dates, revisions, test outcomes, failures and unresolved limitations without presenting planned work as completed.

### Key Entities *(include if feature involves data)*

- **Identity and role**: An account managed by the approved identity provider, with a stable subject and roles assigned under administrator control. Credentials remain with that provider.
- **User profile**: Persistent local identifier, unique identity subject, name and email; associated with personal monitorings.
- **Canonical product**: Shared product identity, including variant and packaging; available before a monitoring can refer to it.
- **Monitoring**: One entrepreneur's tracking of one canonical product, with its own identity and activation state; unique for that owner and product.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new user can complete registration and first sign-in in under 5 minutes with valid details, and repeat sign-in yields exactly one local profile.
- **SC-002**: In a recorded matrix, each project role can read its own profile with valid credentials. Visitors and requests with invalid credentials are denied all protected operations. Consumer, manager and administrator roles alone are denied selector and monitoring operations. Entrepreneurs can use the selector and manage their own records. Cross-owner attempts reveal no private data and cause no unauthorized changes.
- **SC-003**: An entrepreneur completes all four monitoring operations through the application, including both activation states; a second owner can track the same product, while duplicate owner/product creation is rejected in every tested attempt.
- **SC-004**: One profile and one changed monitoring are retrieved unchanged after a normal stop and restart without reseeding; a deleted monitoring remains absent and its shared product remains available.
- **SC-005**: A team member can follow the documented local setup and demonstrate a real connected registration and monitoring flow without undocumented steps; record the actual result and any corrections.
- **SC-006**: All six academic Sprint 3 obligations have evidence-backed outcomes or explicitly recorded outstanding work, with no unperformed verification marked as passed.

## Assumptions

- Sources: [approved project specification](../../price-crawler.md), especially sections 2, 6, 8, 9 and 12; [Sprint requirements](../../requisitos-por-sprint.md); [constitution](../../.specify/memory/constitution.md); [Sprint 2 model](../../docs/data-model.md) and [delivery assessment](../../docs/sprints/sprint-02.md).
- Sprint 2 provides initial profiles, products, monitorings and separate repository foundations. Its assessment records incomplete acceptance evidence; Sprint 3 must verify its dependencies and must not represent those outstanding items as resolved merely by using the foundation.
- Keycloak owns registration, login, password recovery, role assignment and credentials; the application links identity to its local profile. Password recovery is an existing identity-provider responsibility, not a new application-managed flow in this sprint.
- Minimal canonical product data may be prepared by the operation for demonstration. Entrepreneurs do not create canonical products or store URLs. Full catalog management, collection, alert rules, notifications, dashboards and reports are outside this sprint unless needed as existing dependencies; no crawler or public catalog completion is implied.
- The approved separate backend and frontend repositories, shared coordination setup, approved stack and local Compose execution remain binding. Exact implementation and identity-provider configuration belong to planning. Reproducible demonstration accounts must not expose committed secrets.
- Shared runtime and test tooling uses capability-based names so later increments can extend the same configuration, scripts and suites. Feature specifications and their evidence carry the milestone labels.
- Academic and product delivery require actual implementation and evidence after this specification; authoring this document alone is not Sprint 3 acceptance.
