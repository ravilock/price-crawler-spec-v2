#!/usr/bin/env bash
# Seed the controlled T061 anomaly review into the running local database.
set -euo pipefail
root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
[[ -r "$root/.secrets/mongo-root-password" ]] || { printf 'missing %s\n' "$root/.secrets/mongo-root-password" >&2; exit 1; }
password=$(<"$root/.secrets/mongo-root-password")
compose=(docker compose --env-file "$root/.env.example" -f "$root/docker-compose.yaml")
[[ ! -f "$root/.env" ]] || compose+=(--env-file "$root/.env")
"${compose[@]}" exec -T mongodb mongosh \
  "mongodb://127.0.0.1:27017/price_crawler?authSource=admin" \
  -u local_admin -p "$password" --quiet --file /dev/stdin \
  < "$root/scripts/seed-t061-controlled.js"
