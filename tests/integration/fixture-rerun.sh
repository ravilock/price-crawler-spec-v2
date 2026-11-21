#!/usr/bin/env bash
# The test uses run-scoped records in the existing database; it never alters demo fixtures.
set -euo pipefail
root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)
bash "$root/scripts/db.sh" status >/dev/null
config=$root/.env.example
[[ ! -f $root/.env ]] || config=$root/.env
image=$(sed -n 's/^MONGO_IMAGE=//p' "$config")
username=$(sed -n 's/^MONGO_INITDB_ROOT_USERNAME=//p' "$config")
export MONGO_IMAGE=$image MONGO_INITDB_ROOT_USERNAME=$username
docker compose --env-file /dev/null --project-directory "$root" -p price-crawler-v2 -f "$root/docker-compose.yaml" exec -T mongodb mongosh --nodb --quiet --file /dev/stdin < "$root/tests/integration/fixture-rerun.js"
