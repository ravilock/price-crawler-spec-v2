# Repository provenance evidence

On 2026-11-18 Codex inspected each local Git root, origin, clean status and `HEAD`, then ran `git ls-remote origin refs/heads/main` using authenticated SSH with an eight-second connection timeout. The resulting remote heads matched the local revisions:

| Repository | Remote main / local HEAD |
| --- | --- |
| `git@github.com:ravilock/price-crawler-spec-v2.git` | `fa886233ef35873b4bfd3f4e480a0de32ed43447` |
| `git@github.com:ravilock/price-crawler-v2-backend.git` | `dd99550ed620b88948ce12e9be0dc8e3d8f86dbf` |
| `git@github.com:ravilock/price-crawler-v2-frontend.git` | `f016654015788b34d7cf025b843398d11099c92f` |

The authenticated connection could read each main ref; this does not establish public visibility, another teammate's access, or an independent clone/build. A separate GitHub API commit lookup returned 404 for each in its current access context; that response does not establish that repositories or commits do not exist. The initial sandboxed SSH attempt failed DNS resolution; the successful checks ran with network access. SSH's host-key acceptance was temporary and did not modify the user's known-hosts file.

The coordination revision identifies the implementation and prior evidence reviewed before the present report. The present report, repository inventory and task changes are working-tree changes and are not contained in that SHA. Their eventual commit and publication require separate verification; recording a commit inside itself would be circular. Phase 7 can change reviewed revisions further.

On 2026-11-19 the project user confirmed that their GitHub evidence check was successful. The underlying evidence was not provided in this repository.
