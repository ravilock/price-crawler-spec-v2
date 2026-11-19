# Repository inventory

Checked on 2026-11-18 by Codex using authenticated SSH `git ls-remote origin refs/heads/main`; results and limitations are in [repository evidence](sprints/evidence/sprint-02/repositories.md). These are implementation revisions, not a claim that this uncommitted report is published. Access for other users remains untested.

| Responsibility | Fetch URL | Published `main` and reviewed local revision |
| --- | --- | --- |
| Coordination, Compose, model and evidence | `git@github.com:ravilock/price-crawler-spec-v2.git` | `fa886233ef35873b4bfd3f4e480a0de32ed43447` |
| Backend API and worker, one Go module | `git@github.com:ravilock/price-crawler-v2-backend.git` | `dd99550ed620b88948ce12e9be0dc8e3d8f86dbf` |
| Frontend scaffold | `git@github.com:ravilock/price-crawler-v2-frontend.git` | `f016654015788b34d7cf025b843398d11099c92f` |

Clone the coordination origin, then follow [local development](local-development.md) to configure the database independently and clone the service origins into ignored `services/`. Check out the listed immutable revisions to reproduce the reviewed scaffolds. These are separate Git roots, not submodules. The report and later changes require their own reviewed publication and must not be attributed to the coordination base SHA.
