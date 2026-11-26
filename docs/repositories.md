# Repository inventory

Checked on 2026-11-18 by Codex using authenticated SSH `git ls-remote origin refs/heads/main`; results and limitations are in [repository evidence](sprints/evidence/sprint-02/repositories.md). These are previously reviewed implementation revisions; the report was published subsequently at coordination commit `8405a1476255b4c333973259202a0b711ab4c922`. The coordination Phase 7 changes are uncommitted at report preparation and remote CI is pending. Access for other users remains untested.

| Responsibility | Fetch URL | Published `main` and reviewed local revision |
| --- | --- | --- |
| Coordination, Compose, model and evidence | `git@github.com:ravilock/price-crawler-spec-v2.git` | `fa886233ef35873b4bfd3f4e480a0de32ed43447` |
| Backend API and worker, one Go module | `git@github.com:ravilock/price-crawler-v2-backend.git` | `dd99550ed620b88948ce12e9be0dc8e3d8f86dbf` |
| Frontend scaffold | `git@github.com:ravilock/price-crawler-v2-frontend.git` | `f016654015788b34d7cf025b843398d11099c92f` |

Clone the coordination origin, then follow [local development](local-development.md) to configure the database independently and clone the service origins into ignored `services/`. Check out the listed immutable revisions to reproduce the reviewed scaffolds. These are separate Git roots, not submodules. The Phase 7 changes require their own reviewed publication and must not be attributed to these earlier SHAs.

Phase 7 component changes were committed and pushed on 2026-11-19: backend `607d705ce614662e93f94d3336ec4ca026a4ca0e` and frontend `7afb661a28a585a3fbcec18bb22fb1b08524e348`. The table retains the earlier independently checked scaffold baseline; the new component revisions include their workflows and documentation. The coordination Phase 7 revision must be identified after this report is committed.

## Current local checkouts

Clone the backend and frontend origins above into `services/backend` and `services/frontend`, respectively. These are independent Git repositories, not submodules; update and review each checkout separately. Override `BACKEND_DIR` and `FRONTEND_DIR` in `.env` for other locations. The immutable revisions above document earlier foundation evidence; use the revisions recorded in the current [delivery evidence](../specs/002-user-access-monitoring/delivery-evidence.md) when reproducing current acceptance results.
