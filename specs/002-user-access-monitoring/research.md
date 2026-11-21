# Sprint 3 Research Decisions

## Identity and API trust

- **Decision:** Use Keycloak's hosted forms and browser Authorization Code flow with PKCE S256. Use a public SPA client with exact redirect URIs and web origins. Disable direct access grants and the implicit flow. Keep tokens in memory and use the access token for the API. Require a dedicated API audience in that access token. Validate the configured realm issuer, audience, signature against trusted realm keys, expiry and any not-before claim before granting access. Use only the configured signing algorithm and the resource client role claim. Source: [Keycloak JavaScript adapter](https://www.keycloak.org/securing-apps/javascript-adapter), [Keycloak administration guide](https://www.keycloak.org/docs/latest/server_admin/).
- **Rationale:** Keeps registration, sign-in and credentials inside the approved identity provider and makes authorization independently verifiable by the API.
- **Alternatives considered:** A confidential backend session client would add session lifecycle work. Direct password flows break the hosted identity boundary. Keycloak Authorization Services is excluded by the approved architecture.

## Roles and profile identity

- **Decision:** Provision the four approved application roles as client roles for the API. Use the realm's default role mapping to grant `end_user` on registration. Only delegated identity administration accounts controlled by the Admin may assign privileged roles in the console. Grant the app role and console administration independently. Treat claims from a newly issued valid token as the access decision. Provision the local profile on first authenticated application access using the verified subject as the sole identity key.
- **Rationale:** Application roles and ownership have different purposes. Promotion affects banner/navigation and allowed actions after reauthentication, while the owner and profile remain stable.
- **Alternatives considered:** Persisted role copies introduce synchronization and stale access. Email matching risks merging distinct subjects.

## Local connectivity and persistence

- **Decision:** Use one coordination `docker-compose.yaml` and select services through the root Makefile. Preserve the existing Compose project name, MongoDB service, volume key, image and administrator credential file. Keep test project names, ports and volumes separate. Make owns simple recipes and delegates complex validation, credential bootstrap and test cleanup to focused helpers.
- **Rationale:** One manifest keeps database-only and application runs on the same configuration and lets existing MongoDB storage carry forward. The Makefile provides a consistent interface for local development and CI.
- **Alternatives considered:** A separate overlay would add a second topology and require every caller to select the right file combination. A shell dispatcher for every command would add indirection to simple operations.
- **Identity networking and storage:** Publish the frontend and Keycloak on loopback. Use a canonical browser-facing issuer and a fixed internal JWKS endpoint for the same trusted realm. Use dedicated persistent PostgreSQL and bootstrap the realm on fresh storage. Supply distinct administrator, database and application credentials through local configuration. Sources: [Keycloak hostname configuration](https://www.keycloak.org/server/hostname), [Keycloak database configuration](https://www.keycloak.org/server/db).
- **Realm startup:** Prepare the complete realm before the first application run. Import on fresh storage and preserve the existing realm on restart. Check existing realm configuration as part of startup validation. Report missing requirements and direct the administrator to the documented console corrections.

## MongoDB behavior and minimal product access

- **Decision:** Reuse all three existing collections and both unique domain indexes. Look up the verified subject and insert if absent. If another request inserted it first, re-read on the duplicate-subject error. This lets the API use only read and insert privileges for profiles. Map duplicate owner/product writes to a conflict. Use the authenticated profile ID in every monitoring filter. Restrict a minimal read-only product selector to the monitoring flow. Use the existing canonical product fixtures with actual Keycloak identities and newly created monitorings. Sources: [implemented Sprint 2 model](../../docs/data-model.md), [MongoDB unique indexes](https://www.mongodb.com/docs/manual/core/index-unique/).
- **Rationale:** Indexed writes and filters address concurrency and isolation without schema changes. No Sprint 3 operation deletes a referenced owner or product.
- **Alternatives considered:** Check-then-insert without duplicate recovery is race prone. A public catalog module or product administration interface would expand Sprint 3 beyond its CRUD dependency.

## REST contract and evidence

- **Decision:** Implement versioned JSON routes in Echo and generate the machine-readable contract with the selected Swaggo release. Validate the generated document and check for drift in backend CI. Use a local browser demonstration and container integration tests against real Keycloak and MongoDB. Track test results and read/write/restart evidence separately from the plan.
- **Rationale:** Server behavior can be checked without the UI, and interface coverage can still demonstrate all four operations through the normal entry point.
- **Alternatives considered:** Mock-only tests cannot show login or persistence. A handwritten contract as the sole deliverable would omit the approved generation step. Sources: [Swaggo](https://github.com/swaggo/swag), [project specification](../../price-crawler.md).

## Integration sign-in

- **Decision:** Run Go HTTP tests against ready API, Keycloak and MongoDB services in an isolated Compose project. Prepare disposable users and roles through that project's Keycloak Admin API with credentials available only to the fixture setup. The Go test client uses a cookie jar for hosted sign-in, stops at the configured SPA callback before fetching it, validates OAuth state and exchanges the code with its S256 PKCE verifier. Keep tokens in memory and exclude credentials and tokens from logs and evidence.
- **Rationale:** Real user tokens exercise API authentication, role mapping and owner isolation through the same grant used by the SPA. Go tests can also assert persistence and business rules through the running API. Manual browser acceptance covers self-registration, console promotion and frontend CRUD.
- **Alternatives considered:** Browser automation would add a browser runtime to the backend suite. A separate password grant would exercise a different sign-in flow.
- **Runner decision:** Use the host Go toolchain and isolated loopback service bindings. Use the shared `stack-lifecycle.sh` helper and pass per-run connections through the [runner contract](plan.md#go-integration-runner) under `INTEGRATION_TEST_`. Later features add cases and settings to the same harness. Set the canonical test issuer before realm bootstrap so the runner and API agree on the issuer with the frontend stopped. A Compose test-runner service would add a build and service definition to a workflow that already requires Go on the host.
