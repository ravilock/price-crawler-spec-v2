#!/usr/bin/env python3
"""Create the T061 test accounts in the local Keycloak realm.

The script is idempotent: it reuses an existing account and only ensures the
password and the application role. Run it from the coordination checkout with
the local stack up. It never prints the passwords.
"""

import json
import pathlib
import sys
import urllib.error
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
KEYCLOAK_URL = "http://127.0.0.1:8081"
REALM = "price-crawler"
API_CLIENT = "price-crawler-api"
ADMIN_USERNAME = "local_identity_admin"

# email, application role, first name, last name
ACCOUNTS = [
    ("t061.manager@example.com", "manager", "T061", "Manager"),
    ("t061.admin@example.com", "admin", "T061", "Admin"),
    ("t061.consumer@example.com", "end_user", "T061", "Consumer"),
    ("t061.entrepreneur@example.com", "entrepreneur", "T061", "Entrepreneur"),
]

PASSWORDS = {
    "t061.manager@example.com": "T061-manager-pass",
    "t061.admin@example.com": "T061-admin-pass",
    "t061.consumer@example.com": "T061-consumer-pass",
    "t061.entrepreneur@example.com": "T061-entrepreneur-pass",
}


def request(method, url, token=None, payload=None):
    data = None if payload is None else json.dumps(payload).encode()
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req) as response:
            body = response.read()
            return response.status, (json.loads(body) if body else None)
    except urllib.error.HTTPError as error:
        return error.code, error.read().decode()


def admin_password():
    return (ROOT / ".secrets" / "keycloak-admin-password").read_text().strip()


def admin_token():
    form = urllib.parse.urlencode({
        "grant_type": "password", "client_id": "admin-cli",
        "username": ADMIN_USERNAME, "password": admin_password(),
    }).encode()
    request_obj = urllib.request.Request(
        KEYCLOAK_URL + "/realms/master/protocol/openid-connect/token", data=form)
    with urllib.request.urlopen(request_obj) as response:
        return json.load(response)["access_token"]


def existing_user(token, email):
    query = urllib.parse.urlencode({"username": email, "exact": "true"})
    status, users = request("GET", f"{KEYCLOAK_URL}/admin/realms/{REALM}/users?{query}", token)
    if status != 200 or not users:
        return None
    return users[0]["id"]


def main():
    token = admin_token()
    status, clients = request(
        "GET", f"{KEYCLOAK_URL}/admin/realms/{REALM}/clients?clientId={API_CLIENT}", token)
    if status != 200 or not clients:
        sys.exit("cannot read the price-crawler-api client")
    client_uuid = clients[0]["id"]
    status, roles = request(
        "GET", f"{KEYCLOAK_URL}/admin/realms/{REALM}/clients/{client_uuid}/roles", token)
    role_ids = {role["name"]: role for role in roles}

    for email, role, first, last in ACCOUNTS:
        user_id = existing_user(token, email)
        body = {
            "username": email, "email": email, "firstName": first, "lastName": last,
            "enabled": True, "emailVerified": True,
            "credentials": [{"type": "password", "value": PASSWORDS[email], "temporary": False}],
        }
        if user_id:
            status, _ = request("PUT", f"{KEYCLOAK_URL}/admin/realms/{REALM}/users/{user_id}", token, body)
            if status not in (204, 200):
                sys.exit(f"cannot update {email}: {status}")
        else:
            status, _ = request("POST", f"{KEYCLOAK_URL}/admin/realms/{REALM}/users", token, body)
            if status not in (201, 204):
                sys.exit(f"cannot create {email}: {status}")
            user_id = existing_user(token, email)
        if role not in role_ids:
            sys.exit(f"missing client role {role}")
        status, _ = request(
            "POST", f"{KEYCLOAK_URL}/admin/realms/{REALM}/users/{user_id}/role-mappings/clients/{client_uuid}",
            token, [role_ids[role]])
        if status not in (204, 200):
            sys.exit(f"cannot assign {role} to {email}: {status}")
        print(f"ready: {email} -> {role}")


if __name__ == "__main__":
    main()
