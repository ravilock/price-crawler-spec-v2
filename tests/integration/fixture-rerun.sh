#!/usr/bin/env bash
# Run only inside the isolated database lifecycle project.
set -euo pipefail
root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)
[[ ${COMPOSE_PROJECT_NAME:-} == pc-lifecycle-* ]] || {
  printf 'Run this check through make test-db.\n' >&2
  exit 2
}
docker compose --env-file "$root/.env.example" --project-directory "$root" \
  -f "$root/docker-compose.yaml" exec -T mongodb mongosh --nodb --quiet \
  --file /dev/stdin < "$root/tests/integration/fixture-rerun.js"
