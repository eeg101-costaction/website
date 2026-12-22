"""Write the grants platform's public call status to _data/grants_live.json.

Usage: python3 scripts/write_grants_live.py status.json _data/grants_live.json

Keeps only the public fields /grants/ uses, so the file changes (and the site
redeploys) only when the call status really changes. Refuses anything that does
not look like the platform's status reply, leaving the old file in place.
"""
import json
import sys

FIELDS = ("id", "name", "schemes", "deadlineText", "periodEndText")


def main(source, target):
    with open(source, encoding="utf-8") as f:
        live = json.load(f)
    if not isinstance(live, dict) or not isinstance(live.get("open"), bool) or not isinstance(live.get("schemes"), list):
        sys.exit("The grants platform's reply is not a call status; leaving the old file.")
    calls = []
    for call in live.get("calls") or []:
        if not isinstance(call, dict) or not isinstance(call.get("schemes"), list):
            sys.exit("A call in the reply has no schemes; leaving the old file.")
        calls.append({k: call.get(k, "") for k in FIELDS})
    out = {
        "open": live["open"],
        "schemes": sorted(str(s) for s in live["schemes"]),
        "calls": sorted(calls, key=lambda c: str(c["id"])),
    }
    with open(target, "w", encoding="utf-8") as f:
        json.dump(out, f, indent=2, ensure_ascii=False)
        f.write("\n")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
