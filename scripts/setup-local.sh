#!/usr/bin/env bash
set -euo pipefail

root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
cd "$root"
compose=(docker compose --env-file .env.example)
[[ ! -f .env ]] || compose+=(--env-file .env)
compose+=(-f docker-compose.yaml)

die() { printf 'setup: %s\n' "$*" >&2; exit 1; }

checkout() {
  local service=$1 path git_root
  path=$("${compose[@]}" config --format json | python3 -c \
    'import json, sys; print(json.load(sys.stdin)["services"][sys.argv[1]]["build"]["context"])' "$service")
  [[ -f $path/Dockerfile ]] || die "checkout for $service is missing at $path (see docs/local-development.md)"
  git_root=$(git -C "$path" rev-parse --show-toplevel 2>/dev/null) ||
    die "checkout for $service must be an independent Git root"
  [[ $git_root == "$(cd -- "$path" && pwd -P)" ]] || die "checkout for $service must be an independent Git root"
  printf '%s\n' "$path"
}

require_secret() {
  [[ -f $1 && -s $1 && -r $1 ]] || die "missing or unreadable $1 (use make setup for a fresh workspace)"
}

create_secret() {
  local path=$1 value
  if [[ ! -e $path && ! -L $path ]]; then
    value=$(openssl rand -hex 32)
    # Compose file-backed secrets retain host modes. Protect the parent while allowing container UIDs to read.
    (umask 0333; set -o noclobber; printf '%s\n' "$value" > "$path") || die "could not create $path"
  fi
  require_secret "$path"
}

require_retained_credentials() {
  local volume=$1 existing
  shift
  existing=$(docker volume ls --filter "name=^${volume}$" --format '{{.Name}}')
  if [[ $existing == "$volume" ]]; then
    for secret in "$@"; do
      [[ -s .secrets/$secret ]] || die "restore .secrets/$secret for the existing $volume volume"
    done
  fi
}

case "${1:-}" in
  path)
    checkout "$2"
    ;;
  prepare|prepare-api)
    for tool in git go make docker openssl python3; do
      command -v "$tool" >/dev/null || die "missing prerequisite $tool"
    done
    "${compose[@]}" config --services >/dev/null
    docker info --format '{{.ServerVersion}}' >/dev/null || die 'cannot access the Docker daemon'
    go_version=$(awk '$1 == "golang" {print $2}' .tool-versions)
    [[ $(go env GOVERSION) == "go$go_version" ]] || die "select Go $go_version"
    checkout api >/dev/null
    if [[ $1 == prepare ]]; then
      for tool in node npm; do command -v "$tool" >/dev/null || die "missing prerequisite $tool"; done
      node_version=$(awk '$1 == "nodejs" {print $2}' .tool-versions)
      npm_version=$(sed -n 's/^NPM_VERSION=//p' .env.example)
      [[ $(node --version) == "v$node_version" ]] || die "select Node $node_version"
      [[ $(npm --version) == "$npm_version" ]] || die "select npm $npm_version"
      checkout frontend >/dev/null
    fi
    if [[ ! -e .env && ! -L .env ]]; then
      (umask 077; set -o noclobber; cat .env.example > .env)
    fi
    mkdir -p -m 700 .secrets
    [[ ! -L .secrets ]] || die '.secrets must be a local directory'
    chmod 700 .secrets
    project=$("${compose[@]}" config --format json | python3 -c 'import json, sys; print(json.load(sys.stdin)["name"])')
    require_retained_credentials "${project}_mongo_data" mongo-root-password
    require_retained_credentials "${project}_identity_data" identity-db-password keycloak-admin-password
    require_retained_credentials "${project}_rabbitmq_data" rabbitmq-password
    for name in mongo-root-password mongo-app-password identity-db-password keycloak-admin-password rabbitmq-password; do
      create_secret ".secrets/$name"
    done
    ;;
  check)
    checkout api >/dev/null
    if [[ $2 == frontend ]]; then checkout frontend >/dev/null; fi
    for name in mongo-root-password mongo-app-password identity-db-password keycloak-admin-password; do
      require_secret ".secrets/$name"
    done
    ;;
  *)
    die 'usage: setup-local.sh {prepare|path api|path frontend|check api|check frontend}'
    ;;
esac
