"""Compare evidence from two isolated Projects recovery environments. No network or DB writes."""
import argparse
import json
import re
from pathlib import Path


def require(ok, message):
    if not ok:
        raise ValueError(message)


def validate(report):
    for field in ("host_attestation", "bundle_sha256", "backup_sha256", "objects_sha256"):
        require(re.fullmatch("[a-f0-9]{64}", str(report.get(field, ""))), field)
    require(re.fullmatch("[a-f0-9]{40}", str(report.get("commit", ""))), "commit")
    require(type(report.get("objects")) is int and report["objects"] > 0, "empty object set")
    tables = report["tables"]
    for name in ("projects.Workspaces", "projects.Changes", "audit.AuditRecords", "files.FileAssets"):
        require(name in tables and tables[name]["count"] > 0, "missing fixture in " + name)
    for name, row in tables.items():
        require(type(row["count"]) is int and row["count"] >= 0, "invalid count")
        require(re.fullmatch("[a-f0-9]{64}", row["sha256"]), "invalid table digest")


def compare(before, after):
    validate(before)
    validate(after)
    require(before["host_attestation"] != after["host_attestation"], "same host evidence")
    for key in ("commit", "bundle_sha256", "backup_sha256", "objects_sha256", "objects", "tables"):
        require(before[key] == after[key], "mismatch in " + key)
    for test in ("owner_hash", "foreign_tenant_denied", "revoked_unit_denied",
                 "runtime_ddl_denied", "audit_chain", "new_write", "restart_read", "source_unchanged"):
        require(after["checks"].get(test) is True, "missing or failed " + test)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    try:
        compare(*(json.loads(path.read_text(encoding="utf-8-sig")) for path in (args.source, args.destination)))
    except (ValueError, KeyError, TypeError, AttributeError, OSError) as exc:
        raise SystemExit("Recovery comparison failed: " + type(exc).__name__ + " (check local evidence)") from None
    print("Evidence agrees. Physical independence and signed operator records still require review.")
