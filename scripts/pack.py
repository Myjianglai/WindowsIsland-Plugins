"""Build a deterministic island-card/1 archive using only the Python standard library."""
import hashlib
import json
import sys
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
source = root / "plugins" / sys.argv[1]
manifest = json.loads((source / "plugin.json").read_text(encoding="utf-8"))
if manifest["id"] != source.name or manifest["runtime"] != "island-card/1":
    raise ValueError("Unexpected plugin ID or runtime")
target = root / "artifacts" / f"{source.name}-{manifest['version']}.island"
target.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(target, "w") as archive:
    for name in ("plugin.json", "src/index.js", "sample.json"):
        data = (source / name).read_text(encoding="utf-8").encode("utf-8")
        if not 0 < len(data) <= 65536:
            raise ValueError(name)
        archive.writestr(zipfile.ZipInfo(name.replace("src/", "dist/")), data)
print(target)
print(hashlib.sha256(target.read_bytes()).hexdigest())
