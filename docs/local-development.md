# Local development inputs

The repository selects Go 1.26.11 and Node 24.11.1 with asdf via `.tool-versions`. Install them with `asdf install`; Node's bundled npm reports 11.19.1. Go 1.26.11 was installed with asdf and its download checksum verified. These versions have not yet been tested against application builds.

The selected MongoDB image is `mongo:7.0.48@sha256:884c055bff8b7144ca44830d01826facd3083b33c4dea44b94a1476c62de3c32`. On 2026-11-18, registry metadata identified the exact version and multi-platform index digest. The user selected MongoDB 7 after the previously selected 8.0.38 refused to start on Linux 6.19.14 due to the [MongoDB kernel incompatibility](https://jira.mongodb.org/browse/SERVER-121912). On that kernel an isolated Compose project started 7.0.48, passed the authenticated healthcheck, and rejected a healthcheck using an invalid username. This is not yet verification of the full database lifecycle or initialization.

On 2026-11-18, a temporary copy of the lifecycle script using a separate Compose project passed `up`, `status`, `stop`, `start`, and `down`/`up`; a test witness survived container recreation. Status failed while stopped, and an explicitly confirmed reset removed only the isolated test volume. Shell checks also covered rejected reset arguments, a missing secret, an alternate database name, and a configuration injection attempt. Initialization, fixtures, and the later lifecycle acceptance suite remain unverified.

The researched Go and Node major baselines need no compatibility adjustment at this stage. See [repository inventory](repositories.md) for the independent checkouts. Database setup instructions will be added with the later implementation phases. `.env.example` contains no secrets.
