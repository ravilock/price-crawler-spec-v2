# Foundation validation evidence

Date: 2026-11-18. Local Linux environment; MongoDB 7.0.48 image digest and Go/Node/npm versions are recorded in `.env.example`. Evidence is local, not an independent reproduction or proof of published revisions.

- `bash tests/integration/db-lifecycle.sh`: passed against a temporary project and isolated volume `pc-lifecycle-pricecrawlerlifecyclejuhpcxht_mongo_data`. Missing secret and stopped-database verification were rejected; partial initialization retained a sentinel; repeated initialization and seed preserved changed fixtures and timestamps; a run-specific snapshot survived `down`/`up` without init or seed; the volume name was unchanged. The harness cleaned up its test volume afterwards.
- `go build ./cmd/api ./cmd/worker` and `go vet ./...`: passed with Go 1.26.11 (using a writable temporary Go cache). The first attempt could not write the sandboxed default cache.
- Backend Docker API target: passed with `docker build --target api -t price-crawler-api-scaffold .`.
- The initial frontend lock attempt failed due to a TypeScript 7/typescript-eslint peer dependency conflict; TypeScript 6.0.3 and typescript-eslint 8.73.0 were selected for compatibility. Frontend validation results are recorded below as they become available.

Phase 4 provides the comprehensive negative and compatibility suite. T019 and SC-001 remain pending until T023 passes and a team member other than the setup author reproduces the documented setup from a clean checkout. No independent reproduction or remote publication is claimed.
- Backend Docker worker target: passed with `docker build --target worker -t price-crawler-worker-scaffold .`.
- Frontend `npm ci`, `npm run build`, and `npm run lint`: passed with Node 24.11.1/npm 11.19.1 after adding Vite's CSS import type declarations; the initial build failed without them and was corrected.
- `npm audit` reported 11 high-severity development dependency advisories in the `picomatch` dependency chain (GHSA-fc5q-39xc-vjpf); `npm audit --omit=dev --audit-level=high` reported zero production vulnerabilities. The suggested forced fix would downgrade Vite across a major version; this remains an explicit review item.
- Frontend Docker build: passed with `docker build -t price-crawler-frontend-scaffold .`; the Dockerfile installs the selected npm 11.19.1 because the Node 24.11.1 image bundles npm 11.6.2. An earlier build was canceled after the Dockerfile was updated to match the documented npm pin.
- The strengthened lifecycle harness passed again, comparing the entire partial-initialization sentinel and using isolated volume `pc-lifecycle-pricecrawlerlifecyclez8n3nrxn_mongo_data`, retained across recreation and removed during test cleanup.
