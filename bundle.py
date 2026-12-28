"""Produce a double-clickable, offline copy of the static viewer."""
from pathlib import Path
from base64 import b64encode
import re
import json

root = Path(__file__).parent
html = (root / "index.html").read_text()
html = re.sub(r'<link rel="stylesheet" href="style\.css(?:\?[^"]*)?">',
              lambda _: '<style>' + (root / "style.css").read_text() + '</style>', html)
scripts = re.findall(r'<script defer src="(.*?)"></script>', html)
html = re.sub(r'<script defer src=".*?"></script>', '', html)
code = '\n'.join((root / path.partition("?")[0]).read_text() for path in scripts)
# Local files cannot reliably start an external worker. Package the
# same scripts in a blob, keeping large map data in the main bundle.
worker = (root / "land-worker.js").read_text()
def dependencies(match):
    paths = re.findall(r"'([^'?]+)(?:\?[^']*)?'", match[1])
    return "\n".join((root / path).read_text() for path in paths)


worker = re.sub(r"importScripts\((.*?)\);", dependencies, worker)
url = "URL.createObjectURL(new Blob([" + json.dumps(worker) + "],{type:'text/javascript'}))"
code = re.sub(r"'land-worker.js\?v=\d+'", lambda _: url, code)
assets = ["epidermis-preview.webp", "relief.webp", "tissue.webp"]
assets.extend(str(p.relative_to(root)) for p in (root / "earth").glob("*.webp"))


# Match all original names in one pass. Re-scanning the accumulated
# base64 after every image makes build time grow with the number of views.
def inline_image(match):
    name = match[1]
    mime = Path(name).suffix[1:]
    data = b64encode((root / name).read_bytes()).decode()
    return f"'data:image/{mime};base64,{data}'"


names = "|".join(re.escape(name) for name in assets)
code = re.sub(rf"'({names})(?:\?v=\d+)?'", inline_image, code)
(root / "atlas.html").write_text(html.replace("</body>", "<script>\n" + code + "\n</script></body>"))
