.PHONY: setup setup-api build build-api build-images run-db init-db seed-db verify-db configure-catalog-sources run-api run-frontend run-all stop-all test test-api test-db test-integration test-e2e check-realm
export SOURCE_FILE

compose = docker compose --env-file .env.example $(if $(wildcard .env),--env-file .env) -f docker-compose.yaml
setup_local = bash scripts/setup-local.sh
db = bash scripts/db.sh
tools_dir = $(CURDIR)/artifacts/bin
golangci_version = v2.15.0
swagger_version = v0.36.8

setup-api:
	$(setup_local) prepare-api
	dir=$$($(setup_local) path api) && cd "$$dir" && go mod download && go tool swag --version
	GOBIN="$(tools_dir)" go install github.com/golangci/golangci-lint/v2/cmd/golangci-lint@$(golangci_version)
	GOBIN="$(tools_dir)" go install github.com/go-swagger/go-swagger/cmd/swagger@$(swagger_version)
	$(compose) pull mongodb identity-db keycloak
	@set -e; for service in api; do \
		dir=$$($(setup_local) path "$$service"); \
		for image in $$(awk '$$1 == "FROM" && $$2 != "scratch" && $$2 ~ /[.:@\/]/ {print $$2}' "$$dir/Dockerfile"); do docker pull "$$image"; done; \
	done

setup: setup-api
	$(setup_local) prepare
	dir=$$($(setup_local) path frontend) && cd "$$dir" && npm ci
	@dir=$$($(setup_local) path frontend); for image in $$(awk '$$1 == "FROM" && $$2 != "scratch" {print $$2}' "$$dir/Dockerfile"); do docker pull "$$image"; done

build-api:
	$(compose) build api

# Build the shared api, worker, and cron images once. Integration and e2e runs
# reuse these images, so repeat runs skip the build.
build-images:
	$(compose) build api worker cron

build:
	$(compose) build api frontend

run-db:
	$(db) up

init-db:
	$(db) init

seed-db:
	$(db) seed

verify-db:
	$(db) verify

configure-catalog-sources:
	$(db) configure-catalog-sources "$${SOURCE_FILE}"

check-realm:
	@set -e; config=$$($(compose) config --format json); printf '%s\n' "$$config" | python3 scripts/check-local-realm.py

run-api:
	$(setup_local) check api
	$(compose) up -d --wait --wait-timeout 300 keycloak
	$(MAKE) check-realm
	$(compose) up -d --wait --wait-timeout 120 api || { echo 'API startup failed. Check service logs and make sure make init-db completed.' >&2; exit 1; }

run-frontend run-all:
	$(setup_local) check frontend
	$(compose) up -d --wait --wait-timeout 300 keycloak
	$(MAKE) check-realm
	$(compose) up -d --wait --wait-timeout 120 frontend || { echo 'Application startup failed. Check service logs and make sure make init-db completed.' >&2; exit 1; }
	@binding=$$($(compose) port frontend 80) && printf 'Frontend available at http://%s\n' "$$binding"

stop-all:
	$(compose) stop

test-db:
	bash tests/integration/db-lifecycle.sh

test-integration: test-db
	bash tests/integration/stack-lifecycle.sh

test-e2e:
	bash tests/integration/stack-lifecycle.sh e2e

test-api:
	dir=$$($(setup_local) path api) && cd "$$dir" && go test ./... && "$(tools_dir)/golangci-lint" run ./... && SWAGGER_BIN="$(tools_dir)/swagger" bash scripts/check-contract.sh

test: test-api
	dir=$$($(setup_local) path frontend) && cd "$$dir" && npm run lint && npm run build
