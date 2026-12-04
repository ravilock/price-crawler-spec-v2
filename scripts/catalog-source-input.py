import datetime
import ipaddress
import json
import os
import re
import sys
from urllib.parse import parse_qsl, urlsplit

DEFAULT_MAX_ACTIVE_OFFER_LIMIT = 600


def max_active_offer_limit():
    try:
        value = int(os.environ.get("MAX_ACTIVE_OFFER_LIMIT", ""))
    except ValueError:
        value = DEFAULT_MAX_ACTIVE_OFFER_LIMIT
    return max(1, value)


def read_json(path):
    with open(path, encoding="utf-8") as stream:
        return json.load(stream, object_pairs_hook=unique_object)


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("duplicate field")
        result[key] = value
    return result


def nonblank(value):
    return isinstance(value, str) and bool(value.strip())


def valid_time(value):
    if not isinstance(value, str):
        return False
    try:
        timestamp = datetime.datetime.fromisoformat(value.replace("Z", "+00:00"))
        return timestamp.tzinfo is not None and timestamp <= datetime.datetime.now(datetime.timezone.utc)
    except ValueError:
        return False


def check_host(host):
    domain_pattern = r"[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+"
    if not isinstance(host, str) or not re.fullmatch(domain_pattern, host):
        raise ValueError("invalid host")
    try:
        ipaddress.ip_address(host)
    except ValueError:
        pass
    else:
        raise ValueError("invalid host")


def check_sample_urls(policy):
    for sample in policy["sample_urls"]:
        parsed = urlsplit(sample)
        if (parsed.scheme not in ("http", "https") or parsed.hostname != policy["host"]
                or parsed.port not in (None, 80 if parsed.scheme == "http" else 443)
                or parsed.username or parsed.password or parsed.fragment or "%" in parsed.path
                or not any(parsed.path.startswith(path) for path in policy["allowed_paths"])
                or any(key not in policy["allowed_query_parameters"] for key, _ in parse_qsl(parsed.query, keep_blank_values=True))):
            raise ValueError("sample URL outside approval")


def check_approved_url(policy, value):
    parsed = urlsplit(value)
    if (parsed.scheme not in ("http", "https") or parsed.hostname != policy["host"]
            or parsed.port not in (None, 80 if parsed.scheme == "http" else 443)
            or parsed.username or parsed.password or parsed.fragment or "%" in parsed.path
            or not any(parsed.path == path or parsed.path.startswith(path.rstrip("/") + "/")
                       for path in policy["allowed_paths"])
            or any(key not in policy["allowed_query_parameters"] for key, _ in parse_qsl(parsed.query, keep_blank_values=True))):
        raise ValueError("entry URL outside approval")
    return value


def check_discovery(policy):
    mode = policy.get("discovery_mode")
    entries = policy.get("entry_urls")
    if mode is None and entries is None:
        return
    if mode not in ("category", "store_wide"):
        raise ValueError("invalid discovery mode")
    if not isinstance(entries, list) or not entries or not all(nonblank(entry) for entry in entries):
        raise ValueError("invalid entry URLs")
    if len(set(entries)) != len(entries):
        raise ValueError("duplicate entry URL")
    for entry in entries:
        check_approved_url(policy, entry)


def check_policy(policy):
    required = {
        "_id", "scope", "host", "store_name", "category", "allowed_paths",
        "allowed_query_parameters", "sample_urls", "data_use", "retention_days",
        "block_policy", "active", "minimum_interval_seconds", "active_offer_limit",
        "redirect_hosts", "adapter_version", "approval_id",
    }
    optional = {"discovery_mode", "entry_urls"}
    if (not isinstance(policy, dict) or not required <= set(policy)
            or set(policy) - required - optional or policy["scope"] != "live"):
        raise ValueError("invalid policy")
    for key in ("_id", "store_name", "category", "data_use", "block_policy", "adapter_version", "approval_id"):
        if not nonblank(policy[key]):
            raise ValueError("invalid policy")
    check_host(policy["host"])
    for key in ("allowed_paths", "allowed_query_parameters", "sample_urls", "redirect_hosts"):
        if not isinstance(policy[key], list) or not all(nonblank(item) for item in policy[key]):
            raise ValueError("invalid policy")
    for redirect in policy["redirect_hosts"]:
        check_host(redirect)
    if not policy["allowed_paths"] or not policy["sample_urls"]:
        raise ValueError("invalid policy")
    if any(not path.startswith("/") or "%" in path or ".." in path for path in policy["allowed_paths"]):
        raise ValueError("invalid path")
    if type(policy["active"]) is not bool:
        raise ValueError("invalid policy")
    limits = (("minimum_interval_seconds", 10, 2147483647),
              ("active_offer_limit", 1, max_active_offer_limit()), ("retention_days", 30, 2147483647))
    for key, minimum, maximum in limits:
        if type(policy[key]) is not int or not minimum <= policy[key] <= maximum:
            raise ValueError("invalid policy")
    check_sample_urls(policy)
    check_discovery(policy)


def main(source_path, approval_path):
    if os.path.samefile(source_path, approval_path):
        raise ValueError("approval must use a separate file")
    proposed = read_json(source_path)
    approval = read_json(approval_path)
    if not isinstance(proposed, dict) or set(proposed) - {"policy", "clear_block"}:
        raise ValueError("invalid proposal")
    policy = proposed.get("policy")
    check_policy(policy)
    if (not isinstance(approval, dict)
            or json.dumps(approval.get("policy"), sort_keys=True) != json.dumps(policy, sort_keys=True)
            or approval.get("approval_id") != policy["approval_id"]
            or not nonblank(approval.get("admin")) or not valid_time(approval.get("decided_at"))):
        raise ValueError("approval does not match policy")
    clear = proposed.get("clear_block", False)
    if type(clear) is not bool:
        raise ValueError("invalid block decision")
    if clear:
        decision = approval.get("block_decision")
        if (not isinstance(decision, dict) or decision.get("source_id") != policy["_id"]
                or decision.get("action") != "clear" or not nonblank(decision.get("block_id"))
                or not nonblank(decision.get("admin")) or not valid_time(decision.get("decided_at"))):
            raise ValueError("missing block decision")
    print(json.dumps({
        "policy": policy,
        "clear_block": clear,
        "block_decision": approval.get("block_decision"),
        "approval": {"admin": approval["admin"], "decided_at": approval["decided_at"]},
    }))


if __name__ == "__main__":
    try:
        main(*sys.argv[1:])
    except (OSError, ValueError, TypeError, json.JSONDecodeError):
        print("catalog source: invalid proposal or approval", file=sys.stderr)
        sys.exit(1)
