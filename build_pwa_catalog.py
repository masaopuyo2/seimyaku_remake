"""Run from the site folder after editing game or PWA files and commit the result."""
from hashlib import sha256
import json
from pathlib import Path

TEXT = {".html", ".js", ".css", ".webmanifest", ".txt"}
CORE = {
    "index.html", "manifest.webmanifest", "pwa/pwa.js", "pwa/pwa.css",
    "pwa/icon-192.png", "pwa/icon-512.png",
}


def canonical(path, data):
    return data.replace(b"\r\n", b"\n") if path.suffix in TEXT else data


def generate(root):
    paths = [root / name for name in CORE]
    for folder in ("assets", "css", "js"):
        paths += [p for p in (root / folder).rglob("*") if p.is_file()]
    rows, size = [], 0
    for path in sorted(paths, key=lambda p: p.relative_to(root).as_posix()):
        data = path.read_bytes()
        size += len(data)
        name = path.relative_to(root).as_posix()
        rows.append((name, sha256(canonical(path, data)).hexdigest()))
    payload = json.dumps(rows, ensure_ascii=False, separators=(",", ":"))
    worker = root / "sw.js"
    release = sha256(payload.encode("utf8") + canonical(worker, worker.read_bytes())).hexdigest()[:20]
    (root / "pwa/offline-assets.js").write_bytes(
        f'const OFFLINE_RELEASE="{release}";\nconst OFFLINE_BYTES={size};\nconst OFFLINE_ASSETS={payload};\n'.encode("utf8")
    )
    return release, len(rows), size


if __name__ == "__main__":
    print(*generate(Path(__file__).resolve().parent))
