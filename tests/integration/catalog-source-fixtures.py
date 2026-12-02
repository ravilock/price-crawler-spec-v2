import json
import pathlib
import sys


workspace = pathlib.Path(sys.argv[1])
action = sys.argv[2]
proposal_path = workspace / "catalog-source.json"
approval_path = workspace / ".secrets/catalog-source-approval.json"


def policy():
    return {
        "_id": "approval-test", "scope": "live", "host": "example.com",
        "store_name": "Test", "category": "test", "allowed_paths": ["/products/"],
        "allowed_query_parameters": [], "sample_urls": ["https://example.com/products/1"],
        "data_use": "test", "retention_days": 30, "block_policy": "stop",
        "active": True, "minimum_interval_seconds": 10, "active_offer_limit": 100,
        "redirect_hosts": [], "adapter_version": "test", "approval_id": "test-approval",
        "discovery_mode": "category", "entry_urls": ["https://example.com/products/"],
    }


def write_policy(value):
    proposal = {"policy": value}
    approval = {"policy": value, "approval_id": "test-approval", "admin": "test-admin", "decided_at": "2024-01-01T00:00:00Z"}
    proposal_path.write_text(json.dumps(proposal), encoding="utf-8")
    approval_path.write_text(json.dumps(approval), encoding="utf-8")


if action == "create":
    write_policy(policy())
elif action == "discovery-missing-entries":
    value = policy()
    del value["entry_urls"]
    write_policy(value)
elif action == "discovery-outside":
    value = policy()
    value["entry_urls"] = ["https://example.com/private/"]
    write_policy(value)
elif action == "discovery-invalid-mode":
    value = policy()
    value["discovery_mode"] = "whole_store"
    write_policy(value)
elif action == "mismatch":
    proposal = json.loads(proposal_path.read_text(encoding="utf-8"))
    proposal["policy"]["category"] = "other"
    proposal_path.write_text(json.dumps(proposal), encoding="utf-8")
elif action == "clear":
    proposal = json.loads(proposal_path.read_text(encoding="utf-8"))
    proposal["clear_block"] = True
    proposal_path.write_text(json.dumps(proposal), encoding="utf-8")
elif action == "approve-clear":
    approval = json.loads(approval_path.read_text(encoding="utf-8"))
    approval["block_decision"] = {"source_id": "approval-test", "block_id": "block-1", "action": "clear", "admin": "test-admin", "decided_at": "2024-01-01T00:00:00Z"}
    approval_path.write_text(json.dumps(approval), encoding="utf-8")
else:
    raise SystemExit("Invalid test action")
