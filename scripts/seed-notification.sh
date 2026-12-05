#!/usr/bin/env bash
set -euo pipefail

root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
if [[ $# -lt 1 || $# -gt 2 || $1 == --help || $1 == -h ]]; then
  printf 'Usage: bash scripts/seed-notification.sh EMAIL [MONITORING_ID]\n'
  printf 'Without MONITORING_ID, list the matching profile and its monitorings.\n'
  [[ $# -eq 1 && ( $1 == --help || $1 == -h ) ]] && exit 0
  exit 2
fi
if [[ $# -eq 2 && ! $2 =~ ^[[:xdigit:]]{24}$ ]]; then
  printf 'MONITORING_ID must contain 24 hexadecimal characters.\n' >&2
  exit 2
fi

compose=(docker compose --env-file "$root/.env.example")
[[ ! -f $root/.env ]] || compose+=(--env-file "$root/.env")
compose+=(--project-directory "$root" -f "$root/docker-compose.yaml")
"${compose[@]}" exec -T -e "FIXTURE_EMAIL=$1" -e "FIXTURE_MONITORING_ID=${2:-}" mongodb \
  sh -ec 'exec mongosh "mongodb://127.0.0.1:27017/price_crawler?authSource=admin" -u "$MONGO_INITDB_ROOT_USERNAME" -p "$(cat /run/secrets/mongo_root_password)" --quiet --file /dev/stdin' \
  < "$root/scripts/seed-notification.js"
