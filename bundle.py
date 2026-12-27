"""Produce a double-clickable, offline copy of the static viewer."""
from pathlib import Path
from base64 import b64encode
import re

root = Path(__file__).parent
html = (root / "index.html").read_text()
html = re.sub(r'<link rel="stylesheet" href="style\.css(?:\?[^"]*)?">',
              lambda _: '<style>' + (root / "style.css").read_text() + '</style>', html)
scripts = re.findall(r'<script defer src="(.*?)"></script>', html)
html = re.sub(r'<script defer src=".*?"></script>', '', html)
code = '\n'.join((root / path.partition("?")[0]).read_text() for path in scripts)
data = b64encode((root / "coast.png").read_bytes()).decode()
code = code.replace("'coast.png'", "'data:image/png;base64," + data + "'")
(root / "atlas.html").write_text(html.replace("</body>", "<script>\n" + code + "\n</script></body>"))
