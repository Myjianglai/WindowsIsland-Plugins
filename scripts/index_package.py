"""Index an uploaded, verified generic package. Run after pack.py and remote verification."""
import hashlib
import json
from pathlib import Path
import sys
import zipfile

root = Path(__file__).resolve().parents[1]
archive = root / "artifacts" / Path(sys.argv[1]).name
with zipfile.ZipFile(archive) as z:
    manifest = json.loads(z.read("plugin.json"))
name, version = manifest["id"], manifest["version"]
if archive.name != f"{name}-{version}.island":
    raise ValueError("Package and manifest disagree")
path = root / "registry.json"
catalog = (json.loads(path.read_text("utf-8")) if path.exists()
           else {"schemaVersion": 1, "revision": 0, "plugins": [], "revoked": []})
entry = {k: manifest[k] for k in ("id", "version", "name", "description", "author", "apiVersion",
                                   "runtime", "platforms", "permissions", "network")}
entry.update(icon=manifest.get("icon"), category=manifest.get("category", "工具"), featured=True,
             size=archive.stat().st_size, sha256=hashlib.sha256(archive.read_bytes()).hexdigest())
items = {item["id"]: item for item in catalog["plugins"]}
if name in items:
    if items[name] == entry:
        sys.exit(0)
    if items[name]["sha256"] != entry["sha256"] and tuple(map(int, items[name]["version"].split("."))) >= tuple(map(int, version.split("."))):
        raise ValueError("Publish a higher version")
items[name] = entry
catalog["plugins"] = list(items.values())
catalog["revision"] += 1
path.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
