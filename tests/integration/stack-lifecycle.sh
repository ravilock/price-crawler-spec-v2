#!/usr/bin/env bash
# Disposable stack for the host integration suite. Never use the developer project.
set -euo pipefail

repo_root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)
mode=${1:-full}
[[ $mode == full || $mode == e2e ]] || { printf 'Unknown mode %s; use full or e2e\n' "$mode" >&2; exit 2; }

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
  select_loopback_ports
  compose_command=(docker compose --env-file "$test_workspace_dir/.env.example" --project-directory "$test_workspace_dir" -p "$compose_project_name" -f "$test_workspace_dir/docker-compose.yaml")
  if [[ $mode == e2e ]]; then
    compose_command+=(-f "$repo_root/tests/integration/docker-compose.e2e.yaml")
  fi
}

cleanup_isolated_project() {
  local test_exit_status=$?
  trap - EXIT
  if [[ -n ${catalog_store_pid:-} ]]; then kill "$catalog_store_pid" 2>/dev/null || true; wait "$catalog_store_pid" 2>/dev/null || true; fi
  if "${compose_command[@]}" down --volumes --remove-orphans --rmi local; then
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
  "${compose_command[@]}" up -d --wait --wait-timeout 300 --build api
  if [[ $mode == e2e ]]; then
    start_collection_workers
  fi
}

start_collection_workers() {
  "${compose_command[@]}" up -d --wait --wait-timeout 300 rabbitmq
  "${compose_command[@]}" up -d --wait --wait-timeout 300 --build --scale worker=2 worker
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

run_host_integration_suite() {
  export_integration_settings
  cd "$backend_checkout_dir"
  go test -count=1 -tags=integration ./tests/integration
  go test -count=1 -tags=integration ./internal/catalog/services -run '^Test(DomainAdmissionClaims|DomainAdmissionConcurrentClaims|JobRepositoryCycle|JobRepositoryDispatch|SourceGatePersistence|SourceClientStopsRedirect|PublicationDecisions|ControlledCollection|SavedOutcomeSurvivesWriteErrors|RecoveryFromSavedObservation)$'
  go test -count=1 -tags=integration ./internal/monitoring/repositories
}

run_end_to_end_suite() {
  export_integration_settings
  cd "$backend_checkout_dir"
  local output
  # A missing or renamed test makes `go test -run` exit 0 with no tests. Fail
  # the job unless the named test actually passes.
  if ! output=$(go test -count=1 -v -tags=integration,e2e ./tests/integration -run '^TestControlledStackEndToEndCollection$' 2>&1); then
    printf '%s\n' "$output"
    printf 'The end-to-end test failed.\n' >&2
    exit 1
  fi
  printf '%s\n' "$output"
  if ! grep -q -- '--- PASS: TestControlledStackEndToEndCollection' <<<"$output"; then
    printf 'The end-to-end test did not run; failing the job.\n' >&2
    exit 1
  fi
}

configure_isolated_project
trap cleanup_isolated_project EXIT
prepare_test_workspace
start_test_stack
bash "$repo_root/tests/integration/catalog-source-approval.sh" "$test_workspace_dir"
if [[ $mode == e2e ]]; then
  run_end_to_end_suite
else
  run_host_integration_suite
fi
