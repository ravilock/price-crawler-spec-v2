"""Check the local realm before starting application services."""
import json
import sys
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode, urlsplit
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener


class NoRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def check_realm(config):
    env = config["services"]["keycloak"]["environment"]
    origin = env["KC_HOSTNAME"]
    frontend = env["FRONTEND_ORIGIN"]
    if any(urlsplit(endpoint).hostname != "127.0.0.1" for endpoint in (origin, frontend)):
        raise ValueError("local identity URLs must use loopback")
    opener = build_opener(ProxyHandler({}), NoRedirects())

    def fetch(path, *, form=None, token=None):
        headers = {"Accept": "application/json"}
        if token:
            headers["Authorization"] = "Bearer " + token
        data = urlencode(form).encode() if form else None
        request = Request(origin + path, data=data, headers=headers)
        with opener.open(request, timeout=5) as response:
            return json.load(response)

    try:
        token = fetch("/realms/master/protocol/openid-connect/token", form={
            "client_id": "admin-cli",
            "grant_type": "password",
            "username": env["KC_BOOTSTRAP_ADMIN_USERNAME"],
            "password": Path(".secrets/keycloak-admin-password").read_text().rstrip("\n"),
        })["access_token"]
    except HTTPError as exc:
        raise ValueError("Keycloak console administrator credentials were rejected") from exc

    realm_path = "/admin/realms/price-crawler"

    def realm_get(path=""):
        return fetch(realm_path + path, token=token)

    expected_roles = {"end_user", "entrepreneur", "manager", "admin"}
    mismatches = []
    realm = realm_get()
    if not (realm.get("enabled") and realm.get("registrationAllowed") and
            realm.get("registrationEmailAsUsername") and not realm.get("duplicateEmailsAllowed") and
            realm.get("defaultSignatureAlgorithm") == "RS256"):
        mismatches.append("realm registration and signing settings")
    clients = {client["clientId"]: client for client in realm_get("/clients")}
    spa, api = clients.get("price-crawler-spa", {}), clients.get("price-crawler-api", {})
    if not (spa.get("enabled") and spa.get("publicClient") and spa.get("fullScopeAllowed") and
            spa.get("standardFlowEnabled") and
            not spa.get("directAccessGrantsEnabled") and not spa.get("implicitFlowEnabled") and
            not spa.get("serviceAccountsEnabled") and
            spa.get("attributes", {}).get("pkce.code.challenge.method") == "S256" and
            spa.get("redirectUris") == [frontend + "/"] and spa.get("webOrigins") == [frontend]):
        mismatches.append("SPA client flow, PKCE, redirect, or origin")
    if not (api.get("enabled") and api.get("bearerOnly") and not api.get("publicClient") and
            not api.get("standardFlowEnabled") and not api.get("directAccessGrantsEnabled") and
            not api.get("implicitFlowEnabled") and not api.get("serviceAccountsEnabled")):
        mismatches.append("bearer-only API client")
    if spa:
        spa_path = "/clients/" + spa["id"]
        scopes = {scope["name"]: scope["id"] for scope in realm_get(spa_path + "/default-client-scopes")}
        mappers = realm_get(spa_path + "/protocol-mappers/models")
        if not any(mapper["protocolMapper"] == "oidc-audience-mapper" and
                   mapper["config"].get("included.client.audience") == "price-crawler-api" and
                   mapper["config"].get("access.token.claim") == "true"
                   for mapper in mappers):
            mismatches.append("API audience mapper on SPA access tokens")
        for scope, mapper_types, claims in (
            ("basic", {"oidc-sub-mapper"}, {}),
            ("profile", {"oidc-full-name-mapper"}, {}),
            ("email", {"oidc-usermodel-attribute-mapper", "oidc-usermodel-property-mapper"},
             {"claim.name": "email", "user.attribute": "email"}),
            ("roles", {"oidc-usermodel-client-role-mapper"}, {"claim.name": "resource_access.${client_id}.roles"}),
        ):
            if scope not in scopes or not any(
                mapper["protocolMapper"] in mapper_types and
                mapper["config"].get("access.token.claim") == "true" and
                all(mapper["config"].get(key) == value for key, value in claims.items())
                for mapper in realm_get("/client-scopes/" + scopes[scope] + "/protocol-mappers/models")
            ):
                mismatches.append(scope + " access token mapper")
    else:
        mismatches.append("default basic, profile, email and roles scopes")
    if api and expected_roles != {role["name"] for role in realm_get("/clients/" + api["id"] + "/roles")}:
        mismatches.append("API client roles")
    default_role = realm.get("defaultRole", {}).get("id")
    if default_role:
        composites = realm_get("/roles-by-id/" + default_role + "/composites")
        built_in_roles = {(realm["id"], name) for name in ("offline_access", "uma_authorization")}
        account_client = clients.get("account", {}).get("id")
        built_in_roles.update((account_client, name) for name in ("manage-account", "view-profile"))
        additional_roles = {(role["containerId"], role["name"]) for role in composites} - built_in_roles
        consumer = (api.get("id"), "end_user")
        if additional_roles != {consumer} or any(role.get("composite") and
                (role["containerId"], role["name"]) == consumer for role in composites):
            mismatches.append("consumer-only default role")
    else:
        mismatches.append("consumer-only default role")
    if realm_get("/default-groups"):
        mismatches.append("unexpected default groups")
    attributes = realm_get("/users/profile")["attributes"]
    required_fields = {field["name"] for field in attributes if "user" in field.get("required", {}).get("roles", [])}
    if not {"firstName", "lastName", "email"} <= required_fields:
        mismatches.append("required registration profile fields")
    if mismatches:
        raise ValueError("realm configuration differs: " + ", ".join(mismatches))


if __name__ == "__main__":
    try:
        check_realm(json.load(sys.stdin))
        print("Keycloak realm configuration verified")
    except HTTPError as exc:
        sys.exit(f"Keycloak realm inspection failed (HTTP {exc.code}). See docs/local-development.md.")
    except (URLError, OSError, KeyError, json.JSONDecodeError):
        sys.exit("Keycloak realm inspection failed. See docs/local-development.md.")
    except ValueError as exc:
        sys.exit(f"{exc}. See docs/local-development.md.")
