#!/usr/bin/env bash
# Disposable stack for the host integration suite. Never use the developer project.
set -euo pipefail

repo_root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)
mode=${1:-full}
[[ $mode == full || $mode == e2e || $mode == bench ]] || { printf 'Unknown mode %s; use full, e2e, or bench\n' "$mode" >&2; exit 2; }

select_loopback_ports() {
  # Keep the sockets open while selecting distinct ports; Compose reports later conflicts.
  read -r MONGO_HOST_PORT KEYCLOAK_HOST_PORT API_HOST_PORT FRONTEND_HOST_PORT CATALOG_STORE_PORT RABBITMQ_HOST_PORT < <(python3 -c 'import socket
sockets = [socket.socket() for _ in range(6)]
for listener in sockets: listener.bind(("127.0.0.1", 0))
print(*(listener.getsockname()[1] for listener in sockets))')
  export MONGO_HOST_PORT KEYCLOAK_HOST_PORT API_HOST_PORT FRONTEND_HOST_PORT CATALOG_STORE_PORT RABBITMQ_HOST_PORT
}

configure_isolated_project() {
  backend_checkout_dir=$(bash "$repo_root/scripts/setup-local.sh" path api)
  test_workspace_dir=$(mktemp -d "${TMPDIR:-/tmp}/price-crawler-integration.XXXXXXXX")
  compose_project_name=price-crawler-integration-$(basename "$test_workspace_dir" | tr '[:upper:]' '[:lower:]' | tr -cd 'a-z0-9')
  export COMPOSE_PROJECT_NAME=$compose_project_name BACKEND_DIR=$backend_checkout_dir MONGO_BIND_ADDRESS=127.0.0.1
  export MONGO_INITDB_ROOT_USERNAME=local_admin MONGO_APP_USERNAME=price_crawler_app KEYCLOAK_ADMIN_USERNAME=local_identity_admin
  export MONGO_IMAGE
  MONGO_IMAGE=$(sed -n 's/^MONGO_IMAGE=//p' "$repo_root/.env.example")
  # The script owns the image tags for this run, so it never reuses or removes
  # an image built elsewhere. CI pre-builds the same run-owned tags.
  if [[ ${GITHUB_ACTIONS:-} == true ]]; then
    image_suffix="${GITHUB_RUN_ID:-run}-${GITHUB_RUN_ATTEMPT:-0}-${GITHUB_JOB:-job}"
  else
    image_suffix=$compose_project_name
  fi
  api_image="price-crawler-api:$image_suffix"
  worker_image="price-crawler-worker:$image_suffix"
  export API_IMAGE=$api_image WORKER_IMAGE=$worker_image
  select_loopback_ports
  compose_command=(docker compose --env-file "$test_workspace_dir/.env.example" --project-directory "$test_workspace_dir" -p "$compose_project_name" -f "$test_workspace_dir/docker-compose.yaml")
  if [[ $mode == e2e ]]; then
    compose_command+=(-f "$repo_root/tests/integration/docker-compose.e2e.yaml")
  fi
}

# Build one service image when it is absent. CI pre-builds this run's tags with a
# shared BuildKit cache; a local run builds with the Docker layer cache and owns
# the image for this run only.
build_service_image() {
  local service=$1 image=$2
  if docker image inspect "$image" >/dev/null 2>&1; then
    return 0
  fi
  "${compose_command[@]}" build "$service"
}

cleanup_isolated_project() {
  local test_exit_status=$?
  trap - EXIT
  if [[ -n ${catalog_store_pid:-} ]]; then kill "$catalog_store_pid" 2>/dev/null || true; wait "$catalog_store_pid" 2>/dev/null || true; fi
  if "${compose_command[@]}" down --volumes --remove-orphans; then
    # Remove only the images this run built; leave shared base images in place.
    for image in "$api_image" "$worker_image"; do
      docker image rm -f "$image" >/dev/null 2>&1 || true
    done
    rm -rf -- "$test_workspace_dir"
  else
    printf 'Cleanup failed for %s; retained %s\n' "$compose_project_name" "$test_workspace_dir" >&2
    test_exit_status=1
  fi
  exit "$test_exit_status"
}

prepare_test_workspace() {
  local secret_name keycloak_admin_password
  cp -R "$repo_root/infra" "$repo_root/scripts" "$repo_root/docker-compose.yaml" "$repo_root/.env.example" "$test_workspace_dir/"
  mkdir -m 700 "$test_workspace_dir/.secrets"
  for secret_name in mongo-root-password mongo-app-password identity-db-password keycloak-admin-password rabbitmq-password; do
    (umask 0333; openssl rand -hex 32 > "$test_workspace_dir/.secrets/$secret_name")
  done
  keycloak_admin_password=$(<"$test_workspace_dir/.secrets/keycloak-admin-password")
  (umask 077; printf '{"username":"local_identity_admin","password":"%s"}\n' "$keycloak_admin_password" > "$test_workspace_dir/admin.json")
}

start_test_stack() {
  go test "$repo_root/tests/integration/catalog-store.go" "$repo_root/tests/integration/catalog-store_test.go"
  go build -o "$test_workspace_dir/catalog-store" "$repo_root/tests/integration/catalog-store.go"
  "$test_workspace_dir/catalog-store" -address "127.0.0.1:$CATALOG_STORE_PORT" &
  catalog_store_pid=$!
  export INTEGRATION_TEST_CATALOG_STORE_URL="http://127.0.0.1:$CATALOG_STORE_PORT"
  export INTEGRATION_TEST_CATALOG_POLICY_FILE="$test_workspace_dir/catalog-policy.json"
  python3 "$repo_root/tests/integration/catalog-store-setup.py" \
    "$INTEGRATION_TEST_CATALOG_STORE_URL" "$INTEGRATION_TEST_CATALOG_POLICY_FILE"
  bash "$test_workspace_dir/scripts/db.sh" up
  bash "$test_workspace_dir/scripts/db.sh" init
  bash "$test_workspace_dir/scripts/db.sh" seed
  "${compose_command[@]}" up -d --wait --wait-timeout 300 keycloak
  build_service_image api "$API_IMAGE"
  "${compose_command[@]}" up -d --wait --wait-timeout 300 --no-build api
  if [[ $mode == e2e ]]; then
    start_collection_workers
  fi
}

start_collection_workers() {
  "${compose_command[@]}" up -d --wait --wait-timeout 300 rabbitmq
  build_service_image worker "$WORKER_IMAGE"
  "${compose_command[@]}" up -d --wait --wait-timeout 300 --no-build --scale worker=2 worker
  local running_workers
  running_workers=$("${compose_command[@]}" ps --status running -q worker | wc -l | tr -d '[:space:]')
  if [[ "$running_workers" != "2" ]]; then
    printf 'Expected two running worker replicas, found %s\n' "$running_workers" >&2
    "${compose_command[@]}" logs worker >&2 || true
    exit 1
  fi
}

export_integration_settings() {
  local mongo_app_password
  mongo_app_password=$(<"$test_workspace_dir/.secrets/mongo-app-password")
  export INTEGRATION_TEST_API_URL="http://127.0.0.1:$API_HOST_PORT"
  export INTEGRATION_TEST_KEYCLOAK_ISSUER="http://127.0.0.1:$KEYCLOAK_HOST_PORT/realms/price-crawler"
  export INTEGRATION_TEST_MONGO_URI="mongodb://price_crawler_app:$mongo_app_password@127.0.0.1:$MONGO_HOST_PORT/price_crawler?authSource=price_crawler"
  export INTEGRATION_TEST_OIDC_CLIENT_ID=price-crawler-spa
  export INTEGRATION_TEST_OIDC_REDIRECT_URI="http://127.0.0.1:$FRONTEND_HOST_PORT/"
  export INTEGRATION_TEST_KEYCLOAK_ADMIN_FILE="$test_workspace_dir/admin.json"
  export INTEGRATION_TEST_STACK_DIR="$test_workspace_dir"
}

run_monitoring_services_suite() {
  local output test_name
  # A missing or renamed test makes `go test` exit 0 with no tests. Fail the job
  # unless both monitoring services tests actually pass.
  if ! output=$(go test -count=1 -v -tags=integration ./internal/monitoring/services 2>&1); then
    printf '%s\n' "$output"
    printf 'The monitoring services integration tests failed.\n' >&2
    exit 1
  fi
  printf '%s\n' "$output"
  for test_name in TestMonitoringPublicationPipeline TestMonitoringRecovery TestMonitoringRetainedSprint5Recovery; do
    if ! grep -q -- "--- PASS: ${test_name}" <<<"$output"; then
      printf 'The monitoring services test %s did not run; failing the job.\n' "$test_name" >&2
      exit 1
    fi
  done
}

run_monitoring_repository_suite() {
  local output test_name
  # Run the whole monitoring repository package with verbose output, then assert
  # that the notification label tests actually ran. A missing or renamed test
  # makes `go test` exit 0 with no tests, so fail the job unless each one passed.
  if ! output=$(go test -count=1 -v -tags=integration ./internal/monitoring/repositories 2>&1); then
    printf '%s\n' "$output"
    printf 'The monitoring repository integration suite failed.\n' >&2
    exit 1
  fi
  printf '%s\n' "$output"
  for test_name in TestNotificationLabelLookups TestMarkReadSurvivesStoreRestart; do
    if ! grep -q -- "--- PASS: ${test_name}" <<<"$output"; then
      printf 'The monitoring repository test %s did not run; failing the job.\n' "$test_name" >&2
      exit 1
    fi
  done
}

run_host_integration_suite() {
  export_integration_settings
  cd "$backend_checkout_dir"
  local output test_name
  # Run the whole host integration package with verbose output, then assert that
  # the named tests actually ran. A missing or renamed test makes `go test` exit
  # 0 with no tests, so fail the job unless each one passed.
  if ! output=$(go test -count=1 -v -tags=integration ./tests/integration 2>&1); then
    printf '%s\n' "$output"
    printf 'The host integration suite failed.\n' >&2
    exit 1
  fi
  printf '%s\n' "$output"
  for test_name in TestPublicCatalogJourney TestPublicCatalogSearchAndFilters TestPublicCatalogBeyondTwoThousand TestCatalogDashboardAgreement TestCatalogChangeAuditRecovery TestJobListOrderAndFilters TestOfferSearchMatchesObservationTitleAndURL TestOfferCursorPagination TestLiveMonitorings TestLiveNotificationLabels TestReviewObservationPreview TestLiveOperationsReviewAuthorization; do
    if ! grep -q -- "--- PASS: ${test_name}" <<<"$output"; then
      printf 'The host integration test %s did not run; failing the job.\n' "$test_name" >&2
      exit 1
    fi
  done
  # Run each package, not a name allowlist, so new integration tests run.
  go test -count=1 -tags=integration ./internal/catalog/...
  run_monitoring_repository_suite
  run_monitoring_services_suite
}

# e2e_test_pattern lists the test names in the end-to-end build. The pattern
# runs every end-to-end test, so a new test file needs no script change.
e2e_test_pattern() {
  local files pattern
  files=$(grep -rl --include='*_test.go' 'go:build integration && e2e' tests/integration || true)
  pattern=$(printf '%s\n' "$files" | xargs -r grep -hoE '^func (Test[A-Za-z0-9_]+)' | awk '{print $2}' | paste -sd'|' - || true)
  if [[ -z $pattern ]]; then
    printf 'No end-to-end test files were found.\n' >&2
    exit 1
  fi
  printf '%s' "$pattern"
}

run_end_to_end_suite() {
  export_integration_settings
  cd "$backend_checkout_dir"
  local output pattern
  pattern=$(e2e_test_pattern)
  # A missing or renamed test makes `go test -run` exit 0 with no tests. Fail
  # the job unless every end-to-end test actually passes.
  if ! output=$(go test -count=1 -v -tags=integration,e2e ./tests/integration -run "^(${pattern})$" 2>&1); then
    printf '%s\n' "$output"
    printf 'The end-to-end tests failed.\n' >&2
    exit 1
  fi
  printf '%s\n' "$output"
  for test_name in TestControlledStackEndToEndCollection TestOperationsDashboardEndToEnd TestReviewObservationPreviewEndToEnd; do
    if ! grep -q -- "--- PASS: ${test_name}" <<<"$output"; then
      printf 'The end-to-end test %s did not run; failing the job.\n' "$test_name" >&2
      exit 1
    fi
  done
}

# run_scale_benchmarks measures the catalog list and history queries against a
# large fixture. It is a local measurement mode; CI runs full and e2e only.
run_scale_benchmarks() {
  export_integration_settings
  cd "$backend_checkout_dir"
  go test -count=1 -tags=integration -run '^$' -bench '^BenchmarkCatalogScaleQueries$' -benchtime 20x ./tests/integration
}

configure_isolated_project
trap cleanup_isolated_project EXIT
prepare_test_workspace
start_test_stack
bash "$repo_root/tests/integration/catalog-source-approval.sh" "$test_workspace_dir"
if [[ $mode == e2e ]]; then
  run_end_to_end_suite
elif [[ $mode == bench ]]; then
  run_scale_benchmarks
else
  run_host_integration_suite
fi
