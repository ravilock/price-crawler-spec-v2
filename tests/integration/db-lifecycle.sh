#!/usr/bin/env bash
# Run only against a temporary copy with its own Compose project and volume.
set -euo pipefail
root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)
tmp=$(mktemp -d "${TMPDIR:-/tmp}/price-crawler-lifecycle.XXXXXXXX")
project=pc-lifecycle-$(basename "$tmp" | tr '[:upper:]' '[:lower:]' | tr -cd 'a-z0-9')
cleanup() {
  if [[ ${KEEP_LIFECYCLE_ENV:-0} != 1 ]]; then
    MONGO_IMAGE=$(sed -n 's/^MONGO_IMAGE=//p' "$tmp/.env.example") MONGO_INITDB_ROOT_USERNAME=local_admin docker compose --env-file /dev/null --project-directory "$tmp" -p "$project" -f "$tmp/docker-compose.yaml" down --volumes >/dev/null 2>&1 || true
    rm -rf -- "$tmp"
  else
    printf 'Isolated environment retained: %s (project %s)\n' "$tmp" "$project"
  fi
}
trap cleanup EXIT
cp -R "$root/infra" "$root/scripts" "$root/docker-compose.yaml" "$root/.env.example" "$tmp/"
cp -R "$root/tests" "$tmp/"
# The test never needs a host port; avoid colliding with a developer's database.
sed -i '/^    ports:$/,+1d' "$tmp/docker-compose.yaml"
sed -i "s/-p price-crawler-v2/-p $project/" "$tmp/scripts/db.sh"
sed -i "s/-p price-crawler-v2/-p $project/" "$tmp/tests/integration/fixture-rerun.sh"
MONGO_IMAGE=$(sed -n 's/^MONGO_IMAGE=//p' "$tmp/.env.example")
export MONGO_IMAGE MONGO_INITDB_ROOT_USERNAME=local_admin
mkdir -p "$tmp/.secrets" "$tmp/artifacts"
if bash "$tmp/scripts/db.sh" up; then echo 'missing secret unexpectedly accepted' >&2; exit 1; fi
umask 077
openssl rand -hex 32 > "$tmp/.secrets/mongo-root-password"
chmod 444 "$tmp/.secrets/mongo-root-password"
db() { bash "$tmp/scripts/db.sh" "$@"; }
db up
# Create a valid sentinel in one collection, then let init complete the rest.
docker compose --env-file /dev/null --project-directory "$tmp" -p "$project" -f "$tmp/docker-compose.yaml" exec -T mongodb mongosh --nodb --quiet --eval 'load("/opt/price-crawler/mongodb/bootstrap.js"); const d=authenticatedDatabase(); d.createCollection("user_profiles"); d.user_profiles.insertOne({_id:ObjectId("650000000000000000000099"),keycloak_subject:"test:sentinel",name:"Sentinel",email:"sentinel@example.com",created_at:new Date("2024-01-01"),updated_at:new Date("2024-01-01")});'
db init
db init
db seed
db verify
bash "$tmp/tests/integration/fixture-rerun.sh"
docker compose --env-file /dev/null --project-directory "$tmp" -p "$project" -f "$tmp/docker-compose.yaml" exec -T mongodb mongosh --nodb --quiet --eval 'load("/opt/price-crawler/mongodb/bootstrap.js"); const d=authenticatedDatabase(); const sentinel=d.user_profiles.findOne({_id:ObjectId("650000000000000000000099")}); const original={_id:ObjectId("650000000000000000000099"),keycloak_subject:"test:sentinel",name:"Sentinel",email:"sentinel@example.com",created_at:new Date("2024-01-01"),updated_at:new Date("2024-01-01")}; if(EJSON.stringify(sentinel,{relaxed:false})!==EJSON.stringify(original,{relaxed:false})) quit(1); d.user_profiles.updateOne({_id:ObjectId("650000000000000000000001")},{$set:{name:"Changed fixture"}}); d.monitorings.updateOne({_id:ObjectId("670000000000000000000001")},{$set:{active:false}});'
db snapshot "$tmp/artifacts/rerun.json"
db init
db seed
db assert-snapshot "$tmp/artifacts/rerun.json"
db snapshot "$tmp/artifacts/restart.json"
volume=$(docker volume inspect "${project}_mongo_data" --format '{{.Name}}')
db down
db up
db assert-snapshot "$tmp/artifacts/restart.json"
[[ $(docker volume inspect "${project}_mongo_data" --format '{{.Name}}') == "$volume" ]]
db verify
db stop
if db verify; then echo 'stopped database unexpectedly verified' >&2; exit 1; fi
db start
db verify
printf 'Lifecycle passed; retained volume: %s\n' "$volume"
