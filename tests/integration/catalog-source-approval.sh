#!/usr/bin/env bash
set -euo pipefail
root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)
workspace=$1
[[ ${COMPOSE_PROJECT_NAME:-} == price-crawler-integration-* ]] || {
  printf 'Run this test in the isolated stack.\n' >&2
  exit 2
}
compose=(docker compose --env-file "$workspace/.env.example" --project-directory "$workspace" -p "$COMPOSE_PROJECT_NAME" -f "$workspace/docker-compose.yaml")
state() {
  "${compose[@]}" exec -T -e "CATALOG_TEST_ACTION=$1" mongodb mongosh --nodb --quiet --file /dev/stdin < "$root/tests/integration/catalog-source-state.js"
}
configure() { bash "$workspace/scripts/db.sh" configure-catalog-sources "$workspace/catalog-source.json"; }
fixture() { python3 "$root/tests/integration/catalog-source-fixtures.py" "$workspace" "$1"; }
denied_without_write() {
  local before after
  before=$(state snapshot)
  if configure; then printf 'An unapproved request succeeded.\n' >&2; exit 1; fi
  after=$(state snapshot)
  [[ $before == "$after" ]] || { printf 'A denied request changed records.\n' >&2; exit 1; }
}

trap 'state cleanup >/dev/null' EXIT
fixture create
mv "$workspace/.secrets/catalog-source-approval.json" "$workspace/approval-held.json"
denied_without_write
mv "$workspace/approval-held.json" "$workspace/.secrets/catalog-source-approval.json"
fixture mismatch
denied_without_write
fixture discovery-missing-entries
denied_without_write
fixture discovery-outside
denied_without_write
fixture discovery-invalid-mode
denied_without_write
fixture create
configure
before=$(state snapshot)
# The $set expression belongs to the MongoDB script.
# shellcheck disable=SC2016
"${compose[@]}" exec -T mongodb mongosh --nodb --quiet --eval '
  const password = require("fs").readFileSync(0, "utf8").trim();
  const app = new Mongo("mongodb://127.0.0.1:27017/").getDB("price_crawler");
  if (!app.auth("price_crawler_app", password)) throw new Error("authentication failed");
  try { app.catalog_sources.updateOne({ _id: "approval-test" }, { $set: { active: false } }); throw new Error("write accepted"); }
  catch (error) { if (error.code !== 13) throw error; }
' < "$workspace/.secrets/mongo-app-password"
after=$(state snapshot)
[[ $before == "$after" ]] || { printf 'An unauthorized request changed records.\n' >&2; exit 1; }
state block >/dev/null
fixture clear
denied_without_write
fixture approve-clear
denied_without_write
state allow-retry >/dev/null
configure
state assert-clear
state assert-audit
state assert-recovered
printf 'Catalog source approval tests passed.\n'
