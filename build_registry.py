#!/usr/bin/env python3
"""Scan tools/*/tool.json and generate core/registry.json.

Run this after adding/removing a tool folder:
    python build_registry.py
"""
from pathlib import Path
import json, re, sys

ROOT = Path(__file__).resolve().parent
TOOLS = ROOT / "tools"
CORE = ROOT / "core"
manifest_paths = sorted(TOOLS.glob("*/tool.json"))
if not manifest_paths:
    raise SystemExit("No tools found in tools/*/tool.json")

seen_ids = set()
entries = []
category_map = {}
for manifest_path in manifest_paths:
    data = json.loads(manifest_path.read_text(encoding="utf-8"))
    rel = manifest_path.relative_to(ROOT).as_posix()
    required = ("id", "name", "shortDescription", "category", "entry", "status", "thumbnail")
    missing = [key for key in required if not data.get(key)]
    if missing:
        raise SystemExit(f"{rel}: missing required fields: {', '.join(missing)}")
    tool_id = data["id"]
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", tool_id):
        raise SystemExit(f"{rel}: invalid id {tool_id!r}")
    if tool_id in seen_ids:
        raise SystemExit(f"Duplicate tool id: {tool_id}")
    seen_ids.add(tool_id)
    if data["status"] != "published":
        print(f"Skipping unpublished tool: {rel}")
        continue
    if data.get("processing", {}).get("fileUpload") is not False:
        raise SystemExit(f"{rel}: processing.fileUpload must be false")
    folder = manifest_path.parent
    for local in (data["entry"], data["thumbnail"]):
        if Path(local).is_absolute() or ".." in Path(local).parts:
            raise SystemExit(f"{rel}: unsafe local path {local!r}")
        if not (folder / local).is_file():
            raise SystemExit(f"{rel}: missing file {local!r}")
    entries.append(rel)
    cat = data["category"]
    category_map[cat["id"]] = {"id": cat["id"], "name": cat["name"], "icon": cat.get("icon", "•"), "order": cat.get("order", 99)}

# Keep curated empty categories (PDF, Text, etc.) and merge categories used by tools.
categories_file = CORE / "categories.json"
existing = json.loads(categories_file.read_text(encoding="utf-8")) if categories_file.exists() else {"categories": []}
merged = {c["id"]: c for c in existing.get("categories", [])}
for cid, category in category_map.items():
    if cid in merged:
        merged[cid]["name"] = category["name"]
    else:
        merged[cid] = category
categories = sorted(merged.values(), key=lambda c: c.get("order", 99))

(CORE / "registry.json").write_text(json.dumps({"schemaVersion": 1, "tools": entries}, indent=2) + "\n", encoding="utf-8")
categories_file.write_text(json.dumps({"categories": categories}, indent=2) + "\n", encoding="utf-8")
print(f"MicroKit registry updated: {len(entries)} published tools discovered.")
for path in entries:
    print("  +", path)
