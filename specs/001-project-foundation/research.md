# Sprint 2 Technical Design Research

Date: 2026-11-17. Scope: decisions needed to plan the approved increment. Official technical documentation was consulted; no containers, application builds or real-store extraction probes were executed. Research was split between database/Compose and application-structure investigations and consolidated here.

## 1. Initial persistence and deployment

**Decision**: MongoDB 7.0 standalone, three collections and a named persistent volume. On 2026-11-18 the user selected 7.0 after the chosen 8.0 image refused to run on Linux kernel 6.19.14. Pin an exact patch and immutable digest and record actual server/mongosh versions; see `docs/local-development.md` for verification. The previous 8.0 decision is superseded.

**Rationale**: MongoDB is already approved; this increment needs document persistence and constraints, not distributed transactions. The published lifecycle supports the baseline. Named volumes outlive container replacement. [MongoDB lifecycle](https://www.mongodb.com/legal/support-policy/lifecycles), [Docker volumes](https://docs.docker.com/engine/storage/volumes/).

**Alternatives considered**: Switching to relational persistence contradicts the approved decision. A replica set, full final Compose stack or database-per-service topology adds work unrelated to Sprint 2.

## 2. Validators and constraint boundaries

**Decision**: Use `$jsonSchema` with explicit required fields and BSON types, `validationLevel: strict`, `validationAction: error`. Declare all permitted properties, including `_id`, with `additionalProperties: false`. Updates to the initial schema are explicit version-controlled changes.

**Rationale**: Validators reject malformed inserts/updates but do not provide application ownership checks. Changing a validator does not retroactively establish that all existing documents are valid; verification must inspect existing samples too. [MongoDB JSON Schema](https://www.mongodb.com/docs/v8.0/core/schema-validation/specify-json-schema/), [validation levels](https://www.mongodb.com/docs/v8.0/core/schema-validation/specify-validation-level/).

**Alternatives considered**: A warning-only validator would not meet rejection acceptance. Arbitrary extra fields weaken the initial contract. Cross-document foreign-key emulation is excluded by clarification; sample references are checked by verification and future application operations enforce integrity.

## 3. Uniqueness and useful indexes

**Decision**: Unique subject index on profiles; unique compound `(owner_id, product_id)` on monitorings; nonunique `product_id` reverse-reference index on monitorings. Retain built-in `_id` indexes. No unique email, GTIN or product title index.

**Rationale**: The compound key enforces one monitoring per pair regardless of activation and also supports owner-prefix queries. Unique indexes cannot be created over conflicting existing data; initialization must report this rather than delete records. [Unique indexes](https://www.mongodb.com/docs/manual/core/index-unique/), [compound index prefixes](https://www.mongodb.com/docs/v8.0/core/indexes/index-types/index-compound/).

**Alternatives considered**: Including activation in the unique key permits forbidden duplicates. Additional identity uniqueness or catalogue search indexes have no Sprint 2 requirement.

## 4. Explicit initialization and separate fixtures

**Decision**: A rerunnable authenticated mongosh command creates missing collections, reconciles validators and ensures expected indexes. Separate fixture insertion uses fixed ObjectIds and `$setOnInsert`; verification never invokes seed implicitly. The data model fixes manifest identity/reference fields while allowing schema-valid descriptive/activation edits and preserving timestamps; incompatible manifest records or reserved-key collisions fail preflight without repair. Initialization fails on incompatible existing structure/data with remediation guidance, without dropping records or indexes automatically.

**Rationale**: The official image's first-run initialization is skipped for existing database storage. Explicit operations are needed to reproduce and verify schema setup independently of first container creation. Insert-only upserts preserve existing fixture state. [Official mongo image](https://hub.docker.com/_/mongo), [official entrypoint source](https://raw.githubusercontent.com/docker-library/mongo/master/docker-entrypoint.sh), [$setOnInsert](https://www.mongodb.com/docs/v8.0/reference/operator/update/setoninsert/).

**Alternatives considered**: Depending exclusively on `docker-entrypoint-initdb.d`, destructive recreation or unconditional fixture replacement would hide initialization/persistence defects. This initial increment does not introduce a general migration framework.

## 5. Readiness, credentials and recovery

**Decision**: MongoDB healthcheck plus bounded readiness wait; initially no host-published port; the user later added host port 27017 publication. Use an ignored local root-password file mounted through Compose secrets and official-image `_FILE` configuration. Database shell helpers read the mounted credential without logging it. Root is used only for local administration/verification, not as a proposed application account. Changing a file does not rotate an existing database credential.

**Rationale**: Running containers are not necessarily ready; secret files avoid copying credentials into tracked files and ordinary command output. [Compose readiness](https://docs.docker.com/compose/how-tos/startup-order/), [Compose secrets](https://docs.docker.com/compose/how-tos/use-secrets/).

**Alternatives considered**: Unauthenticated network-exposed MongoDB and committed passwords are unnecessary. Adding Keycloak login to this increment expands scope. A local infrastructure credential does not implement end-user authentication.

**Persistence decision**: Create a run-specific sample witness, save its full Extended JSON snapshot outside the database, remove/recreate the container while retaining the volume, then compare before any initialization or seed command. `down` preserves volumes unless explicitly asked to remove them. [Compose down](https://docs.docker.com/reference/cli/docker/compose/down/). This proves recoverability more convincingly than reseeding deterministic data after restart.

## 6. Repository and application scaffold boundaries

**Decision**: Independent named application repositories under ignored `services/`; one backend Go module, `cmd/api`, `cmd/worker` and shared private `internal/`. The current repository owns Compose/database tooling and coordinates revisions. Defer actual package hierarchies until behavior requires them.

**Rationale**: The Go module layout guide supports server commands with shared internal packages. This also follows all accepted repository clarifications. Derive the Go module path only from the confirmed backend location. [Go module layout](https://go.dev/doc/modules/layout).

**Alternatives considered**: Separate API/crawler modules contradict the approved shared-module boundary. A monorepo with tracked application source or Git submodules contradicts the user's ignored local checkout decision. Moving orchestration to backend contradicts its agreed ownership.

## 7. Scaffold versions and build checks

**Decision**: Go 1.26.11 and Node 24 LTS are the selected toolchain baselines. Resolve and record an available exact Node patch. Use React/React DOM 19.3.1, Vite 8.3.8, TypeScript 7.0.2 and plugin-react 6.3.0 as the examined official starter baseline; lock all resolved dependencies. If a baseline is unavailable in the execution environment, record and review the compatible adjustment rather than silently substituting a floating version.

**Rationale**: The Go release history identifies the selected patch; Node lists the chosen LTS line. Vite documents Node requirements and the React TypeScript starter. [Go release history](https://go.dev/doc/devel/release), [Node releases](https://nodejs.org/en/about/previous-releases), [Vite guide](https://vite.dev/guide/), [official react-ts manifest](https://raw.githubusercontent.com/vitejs/vite/main/packages/create-vite/template-react-ts/package.json), [Vite releases](https://vite.dev/releases).

**Alternatives considered**: `@latest` for reproduction makes checkout results time-dependent. Installing every eventual service dependency or building feature screens adds no evidence of the initial foundation. Verify the backend scaffold with build/vet and frontend with locked install/build/lint, without bespoke tests of placeholder content.

## 8. Real-source investigation is a separate deliverable

**Decision**: During implementation, begin with one candidate category from project §3.1 or a documented alternative, assess policies first, then conduct minimal sequential HTTP probes. Preserve actual outcomes for every feasibility dimension, including failures or unresolved checks. No candidate is approved here.

**Rationale**: The [approved project specification](../../price-crawler.md) requires early investigation and later real integration; accepted clarification permits incomplete feasibility in Sprint 2 with evidence-backed risks, ownership and next actions. Technical documentation research is not collection evidence.

**Alternatives considered**: Claiming viability from a browser view, treating the candidate table as approval, using mock fixtures as proof of a real collection, or building a definitive adapter before feasibility contradicts the approved scope/policy.

## Remaining delivery inputs

No unresolved design choice blocks task generation. Implementation must resolve actual service URLs/access and immutable revisions, exact executable version pins, contributor identities and investigation/Admin attribution. These inputs may block delivery evidence, but they are not fabricated to make a plan appear complete. No actual source verdict or test result is implied by this document.
