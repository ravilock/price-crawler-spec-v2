#!/usr/bin/env bash
# Run only against a temporary copy with its own Compose project and volume.
set -euo pipefail
root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)
tmp=$(mktemp -d "${TMPDIR:-/tmp}/price-crawler-lifecycle.XXXXXXXX")
project=pc-lifecycle-$(basename "$tmp" | tr '[:upper:]' '[:lower:]' | tr -cd 'a-z0-9')
export COMPOSE_PROJECT_NAME=$project MONGO_BIND_ADDRESS=127.0.0.1 MONGO_HOST_PORT=0
export MONGO_IMAGE MONGO_INITDB_ROOT_USERNAME=local_admin
MONGO_IMAGE=$(sed -n 's/^MONGO_IMAGE=//p' "$root/.env.example")
compose=(docker compose --env-file "$tmp/.env.example" --project-directory "$tmp" -f "$tmp/docker-compose.yaml")
cleanup() {
  if [[ ${KEEP_LIFECYCLE_ENV:-0} != 1 ]]; then
    if "${compose[@]}" down --volumes >/dev/null; then
      rm -rf -- "$tmp"
    else
      printf 'Cleanup failed for %s. Workspace retained at %s\n' "$project" "$tmp" >&2
      return 1
    fi
  else
    printf 'Isolated environment retained: %s (project %s)\n' "$tmp" "$project"
  fi
}
trap cleanup EXIT
cp -R "$root/infra" "$root/scripts" "$root/docker-compose.yaml" "$root/.env.example" "$tmp/"
cp -R "$root/tests" "$tmp/"
mkdir -p "$tmp/.secrets" "$tmp/artifacts"
if bash "$tmp/scripts/db.sh" up; then echo 'missing secret unexpectedly accepted' >&2; exit 1; fi
umask 077
openssl rand -hex 32 > "$tmp/.secrets/mongo-root-password"
chmod 444 "$tmp/.secrets/mongo-root-password"
db() { bash "$tmp/scripts/db.sh" "$@"; }
db up
# Create a valid sentinel in one collection, then let init complete the rest.
"${compose[@]}" exec -T mongodb mongosh --nodb --quiet --eval 'load("/opt/price-crawler/mongodb/bootstrap.js"); const d=authenticatedDatabase(); d.createCollection("user_profiles"); d.user_profiles.insertOne({_id:ObjectId("650000000000000000000099"),keycloak_subject:"test:sentinel",name:"Sentinel",email:"sentinel@example.com",created_at:new Date("2024-01-01"),updated_at:new Date("2024-01-01")});'
"${compose[@]}" exec -T -e CATALOG_UPGRADE_DATA=prepare mongodb mongosh --nodb --quiet --file /dev/stdin < "$tmp/tests/integration/catalog-upgrade.js"
printf '%s\n' 'isolated-test-password' > "$tmp/.secrets/mongo-app-password"
"${compose[@]}" exec -T mongodb mongosh --nodb --quiet --file /dev/stdin < "$tmp/tests/integration/catalog-role-setup.js"
db init
db init
"${compose[@]}" exec -T -e CATALOG_UPGRADE_DATA=compare mongodb mongosh --nodb --quiet --file /dev/stdin < "$tmp/tests/integration/catalog-upgrade.js"
upgrade_check() {
  "${compose[@]}" exec -T -e "CATALOG_UPGRADE_ACTION=$1" mongodb mongosh --nodb --quiet --file /dev/stdin < "$tmp/tests/integration/catalog-upgrade-check.js"
}
upgrade_check add-index >/dev/null
if db init; then echo 'unexpected index was accepted' >&2; exit 1; fi
upgrade_check drop-index >/dev/null
upgrade_check add-privilege >/dev/null
role_before=$(upgrade_check role-snapshot)
if db init; then echo 'unexpected role privileges were accepted' >&2; exit 1; fi
role_after=$(upgrade_check role-snapshot)
[[ $role_before == "$role_after" ]] || { echo 'a denied role upgrade changed privileges' >&2; exit 1; }
upgrade_check drop-privilege >/dev/null
db init
"${compose[@]}" exec -T mongodb mongosh --nodb --quiet --file /dev/stdin < "$tmp/tests/integration/catalog-schema.js"
"${compose[@]}" exec -T mongodb mongosh --nodb --quiet --file /dev/stdin < "$tmp/tests/integration/monitoring-schema.js"
"${compose[@]}" exec -T -e CATALOG_APPROVAL_ORDER=approval mongodb mongosh --nodb --quiet --file /dev/stdin < "$tmp/tests/integration/monitoring-approval.js"
"${compose[@]}" exec -T -e CATALOG_APPROVAL_ORDER=publication mongodb mongosh --nodb --quiet --file /dev/stdin < "$tmp/tests/integration/monitoring-approval.js"
"${compose[@]}" exec -T mongodb mongosh --nodb --quiet --file /dev/stdin < "$tmp/tests/integration/catalog-role-check.js"
db seed
db verify
bash "$tmp/tests/integration/fixture-rerun.sh"
# The new Sprint 7 indexes must exist after a double initialization.
index_snapshot=$(upgrade_check index-snapshot)
for expected_index in ix_catalog_change_audit_time ix_product_identities_pending_audit ix_catalog_offers_pending_audit ix_price_observations_offer_time ix_catalog_jobs_listed; do
  grep -q -- "$expected_index" <<<"$index_snapshot" || { echo "missing index $expected_index" >&2; exit 1; }
done
# The $set expressions belong to the MongoDB script.
# shellcheck disable=SC2016
"${compose[@]}" exec -T mongodb mongosh --nodb --quiet --eval 'load("/opt/price-crawler/mongodb/bootstrap.js"); const d=authenticatedDatabase(); const sentinel=d.user_profiles.findOne({_id:ObjectId("650000000000000000000099")}); const original={_id:ObjectId("650000000000000000000099"),keycloak_subject:"test:sentinel",name:"Sentinel",email:"sentinel@example.com",created_at:new Date("2024-01-01"),updated_at:new Date("2024-01-01")}; if(EJSON.stringify(sentinel,{relaxed:false})!==EJSON.stringify(original,{relaxed:false})) quit(1); d.user_profiles.updateOne({_id:ObjectId("650000000000000000000001")},{$set:{name:"Changed fixture"}}); d.monitorings.updateOne({_id:ObjectId("670000000000000000000001")},{$set:{active:false}});'
db snapshot "$tmp/artifacts/rerun.json"
audit_count_before=$(upgrade_check audit-count)
db init
db seed
db assert-snapshot "$tmp/artifacts/rerun.json"
audit_count_after=$(upgrade_check audit-count)
[[ $audit_count_before =~ ^[0-9]+$ && $audit_count_before -gt 0 ]] || { echo 'the catalog backfill recorded no audit' >&2; exit 1; }
[[ $audit_count_before == "$audit_count_after" ]] || { echo 'a repeat init and seed changed the catalog change audit count' >&2; exit 1; }
db snapshot "$tmp/artifacts/restart.json"
volume=$(docker volume inspect "${project}_mongo_data" --format '{{.Name}}')
db down
db up
db assert-snapshot "$tmp/artifacts/restart.json"
"${compose[@]}" exec -T -e CATALOG_UPGRADE_DATA=compare mongodb mongosh --nodb --quiet --file /dev/stdin < "$tmp/tests/integration/catalog-upgrade.js"
"${compose[@]}" exec -T mongodb mongosh --nodb --quiet --file /dev/stdin < "$tmp/tests/integration/catalog-role-check.js"
[[ $(docker volume inspect "${project}_mongo_data" --format '{{.Name}}') == "$volume" ]]
db verify
db stop
if db verify; then echo 'stopped database unexpectedly verified' >&2; exit 1; fi
db start
db verify
# Run the production recovery and worker code on the retained database. The
# database-only environment has no backend checkout, so skip the recovery run.
if backend_dir=$(bash "$root/scripts/setup-local.sh" path api 2>/dev/null) && command -v go >/dev/null 2>&1; then
  mkdir -p "$tmp/backend"
  cp -R "$backend_dir/." "$tmp/backend/"
  rm -rf "$tmp/backend/.git"
  app_user=$(sed -n 's/^MONGO_APP_USERNAME=//p' "$tmp/.env.example")
  app_password=$(<"$tmp/.secrets/mongo-app-password")
  binding=$("${compose[@]}" port mongodb 27017)
  retained_mongo_uri="mongodb://${app_user}:${app_password}@127.0.0.1:${binding##*:}/price_crawler?authSource=price_crawler"
  printf 'recovery: running the production recovery on the retained database\n'
  if ! backend_output=$(RETAINED_MONGO_URI="$retained_mongo_uri" go -C "$tmp/backend" test -count=1 -v -tags=integration ./internal/monitoring/services -run '^TestRetainedLifecycleRecovery$' 2>&1); then
    printf '%s\n' "$backend_output"
    printf 'The retained recovery test failed.\n' >&2
    exit 1
  fi
  printf '%s\n' "$backend_output"
  if ! grep -q -- '--- PASS: TestRetainedLifecycleRecovery' <<<"$backend_output"; then
    printf 'The retained recovery test did not run; failing the job.\n' >&2
    exit 1
  fi
else
  printf 'recovery: skipped (no backend checkout or Go toolchain)\n'
fi
printf 'Lifecycle passed; retained volume: %s\n' "$volume"
