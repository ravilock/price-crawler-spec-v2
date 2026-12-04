#!/usr/bin/env bash
set -euo pipefail

root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
action=${1:-}
shift || true

invalid() { printf 'db: %s\n' "$*" >&2; exit 2; }
failed() { printf 'db: %s\n' "$*" >&2; exit 1; }

case "$action" in
  up|status|init|seed|verify|stop|start|down) (($# == 0)) || invalid "unexpected arguments for $action" ;;
  snapshot|assert-snapshot) (($# == 1)) || invalid "one snapshot path is required" ;;
  configure-catalog-sources) (($# == 1)) || invalid 'one source policy path is required' ;;
  reset) if (($# != 2)) || [[ $1 != --confirm || $2 != price_crawler ]]; then invalid 'reset requires --confirm price_crawler'; fi ;;
  *) invalid 'usage: db.sh {up|status|init|seed|verify|configure-catalog-sources PATH|snapshot PATH|assert-snapshot PATH|stop|start|down|reset --confirm price_crawler}' ;;
esac

# Read literal KEY=value pairs only; never source or evaluate local configuration.
config=$root/.env
[[ -f $config ]] || config=$root/.env.example
[[ -r $config ]] || invalid 'missing .env and .env.example configuration'
image='' username=local_admin database=price_crawler app_username=price_crawler_app project=price-crawler-v2 max_offer_limit=''
while IFS= read -r line || [[ -n $line ]]; do
  [[ -z $line || $line =~ ^[[:space:]]*# ]] && continue
  [[ $line =~ ^([A-Za-z_][A-Za-z0-9_]*)=([A-Za-z0-9_./:@+-]+)$ ]] || invalid 'configuration must contain literal KEY=value lines'
  key=${BASH_REMATCH[1]} value=${BASH_REMATCH[2]}
  case $key in
    MONGO_IMAGE) image=$value ;;
    MONGO_INITDB_ROOT_USERNAME) username=$value ;;
    MONGO_DATABASE) database=$value ;;
    MONGO_APP_USERNAME) app_username=$value ;;
    COMPOSE_PROJECT_NAME) project=$value ;;
    MAX_ACTIVE_OFFER_LIMIT) max_offer_limit=$value ;;
  esac
done < "$config"
export MAX_ACTIVE_OFFER_LIMIT="${MAX_ACTIVE_OFFER_LIMIT:-${max_offer_limit:-600}}"
image=${MONGO_IMAGE:-$image}
username=${MONGO_INITDB_ROOT_USERNAME:-$username}
[[ $image =~ ^mongo:7\.0\.[0-9]+$ ]] || invalid 'MONGO_IMAGE must specify a MongoDB 7.0 tag'
[[ $database == price_crawler ]] || invalid 'MONGO_DATABASE must be price_crawler'
[[ $username =~ ^[A-Za-z0-9_.-]+$ ]] || invalid 'invalid MongoDB username'
export MONGO_IMAGE=$image MONGO_INITDB_ROOT_USERNAME=$username
app_username=${MONGO_APP_USERNAME:-$app_username}
project=${COMPOSE_PROJECT_NAME:-$project}
[[ $project =~ ^[a-z0-9][a-z0-9_-]*$ ]] || invalid 'invalid COMPOSE_PROJECT_NAME'

command -v docker >/dev/null 2>&1 || invalid 'Docker Compose is required'
docker compose version >/dev/null 2>&1 || invalid 'Docker Compose is required'
compose=(docker compose --env-file "$root/.env.example")
[[ ! -f $root/.env ]] || compose+=(--env-file "$root/.env")
compose+=(--project-directory "$root" -p "$project" -f "$root/docker-compose.yaml")

require_secret() {
  [[ -s $root/.secrets/mongo-root-password && -r $root/.secrets/mongo-root-password ]] || invalid 'create a nonempty readable .secrets/mongo-root-password first'
}

wait_ready() {
  local id state deadline=$((SECONDS + 120))
  id=$("${compose[@]}" ps --all -q mongodb) || failed 'cannot inspect MongoDB container'
  [[ -n $id ]] || failed 'MongoDB container does not exist'
  while ((SECONDS < deadline)); do
    state=$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$id") || failed 'cannot inspect MongoDB readiness'
    case $state in healthy) return 0 ;; exited|dead|unhealthy) failed 'MongoDB is not ready; inspect container status and credentials' ;; esac
    sleep 2
  done
  failed 'MongoDB did not become ready within 120 seconds'
}

printf 'db: %s\n' "$action"
case $action in
  up)
    require_secret
    "${compose[@]}" up -d --wait --wait-timeout 120 mongodb || failed 'MongoDB failed to start or authenticate within 120 seconds'
    ;;
  start)
    require_secret
    "${compose[@]}" start mongodb || failed 'could not start existing MongoDB container'
    wait_ready
    ;;
  status)
    require_secret
    wait_ready
    "${compose[@]}" ps mongodb || failed 'could not inspect MongoDB status'
    docker compose version || failed 'could not inspect Compose version'
    "${compose[@]}" exec -T mongodb mongosh --version || failed 'could not inspect mongosh version'
    "${compose[@]}" exec -T mongodb mongosh --nodb --quiet --eval 'load("/opt/price-crawler/mongodb/bootstrap.js"); try { print("MongoDB server: " + authenticatedDatabase().version()); } catch (_) { print("MongoDB version check failed"); quit(1); }' || failed 'could not inspect MongoDB version'
    ;;
  init)
    require_secret
    wait_ready
    "${compose[@]}" exec -T mongodb mongosh --nodb --quiet --file /opt/price-crawler/mongodb/init.js || failed 'initialization failed; existing data was not removed'
    app_secret=$root/.secrets/mongo-app-password
    if [[ -e $app_secret || -L $app_secret ]]; then
      [[ $app_username =~ ^[A-Za-z0-9_.-]+$ && $app_username != "$username" ]] || invalid 'choose a distinct MongoDB application username'
      [[ -f $app_secret && -s $app_secret && -r $app_secret ]] || invalid 'MongoDB application password file must be nonempty and readable'
      "${compose[@]}" exec -T -e "MONGO_APP_USERNAME=$app_username" mongodb mongosh --nodb --quiet --file /opt/price-crawler/mongodb/init-app-user.js < "$app_secret" || failed 'MongoDB application-account provisioning failed'
    else
      printf 'db: application-account provisioning skipped (database-only mode)\n'
    fi
    ;;
  configure-catalog-sources)
    require_secret
    wait_ready
    approval=$root/.secrets/catalog-source-approval.json
    [[ -f $1 && -r $1 && -f $approval && -r $approval ]] || invalid 'source policy and approval files are required'
    python3 "$root/scripts/catalog-source-input.py" "$1" "$approval" |
      "${compose[@]}" exec -T mongodb mongosh --nodb --quiet --file /opt/price-crawler/mongodb/configure-catalog-sources.js || failed 'catalog source configuration failed'
    ;;
  seed|verify)
    require_secret
    wait_ready
    "${compose[@]}" exec -T mongodb mongosh --nodb --quiet --file "/opt/price-crawler/mongodb/$action.js" || failed "$action failed"
    ;;
  snapshot|assert-snapshot)
    require_secret
    wait_ready
    mkdir -p "$root/artifacts"
    snapshot_dir=$(realpath -m -- "$(dirname -- "$1")")
    [[ $snapshot_dir == "$root/artifacts" || $snapshot_dir == "$root/artifacts/"* ]] || invalid 'snapshot path must be under artifacts/'
    path=$snapshot_dir/$(basename -- "$1")
    if [[ $action == snapshot ]]; then
      [[ ! -e $path && ! -L $path ]] || invalid 'snapshot path already exists'
      [[ -d $snapshot_dir ]] || invalid 'snapshot parent directory does not exist'
      ( set -o noclobber; umask 077; : > "$path" ) 2>/dev/null || invalid 'cannot create new snapshot path'
      if ! "${compose[@]}" exec -T -e PERSISTENCE_MODE=snapshot mongodb mongosh --nodb --quiet --file /opt/price-crawler/mongodb/persistence.js > "$path"; then
        rm -f -- "$path"
        failed 'snapshot failed; witness insertion may be incomplete'
      fi
    else
      [[ -f $path && -r $path && ! -L $path ]] || invalid 'snapshot path must be a readable regular file'
      "${compose[@]}" exec -T -e PERSISTENCE_MODE=assert mongodb mongosh --nodb --quiet --file /opt/price-crawler/mongodb/persistence.js < "$path" || failed 'snapshot comparison failed'
    fi
    ;;
  stop) "${compose[@]}" stop mongodb || failed 'could not stop MongoDB' ;;
  down|reset)
    "${compose[@]}" stop mongodb || failed 'could not stop MongoDB container'
    "${compose[@]}" rm --force mongodb || failed 'could not remove MongoDB container'
    if [[ $action == reset ]]; then
      volume=${project}_mongo_data
      existing=$(docker volume ls --filter "name=^${volume}$" --format '{{.Name}}') || failed 'could not inspect MongoDB volume'
      if [[ $existing == "$volume" ]]; then
        docker volume rm "$volume" || failed 'could not remove MongoDB volume'
      fi
    fi
    ;;
esac
printf 'db: %s completed\n' "$action"
