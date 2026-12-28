"""Refresh the static site's cache keys and build the standalone atlas."""
from base64 import b64encode
from hashlib import sha256
from pathlib import Path
import argparse
import json
import re

root = Path(__file__).resolve().parent
worker_path = root / 'src/earth/land-worker.js'
index = root / 'index.html'
# The worker imports relative to its script. All other URLs are page-relative.
url = re.compile(r"""(?P<quote>['"])(?P<path>[\w./-]+\.(?:js|css|webp))(?:\?v=[\w.-]+)?(?P=quote)""")
imports = re.compile(r'importScripts\((.*?)\);', re.S)


def refresh(check):
    # Visit dependencies first so a change to the sampler updates both
    # its page URL and the URL used to launch the background worker.
    versions = {}
    changed = {}
    visiting = set()

    def visit(path):
        if path in versions:
            return versions[path]
        if path in visiting:
            raise ValueError(f'Circular dependency at {path.relative_to(root)}')
        visiting.add(path)
        data = path.read_bytes()
        if path == index or (path.suffix == '.js' and path.is_relative_to(root / 'src')):
            base = path.parent if path == worker_path else root

            def stamp(match):
                name, quote = match['path'], match['quote']
                if path != worker_path and not name.startswith(('src/', 'assets/')):
                    return match[0]
                key = visit((base / name).resolve())
                return f'{quote}{name}?v={key}{quote}'

            updated = url.sub(stamp, data.decode()).encode()
            if updated != data:
                changed[path] = updated
                data = updated
        visiting.remove(path)
        versions[path] = sha256(data).hexdigest()[:12]
        return versions[path]

    visit(index)
    if check and changed:
        paths = ', '.join(str(p.relative_to(root)) for p in changed)
        raise SystemExit(f'Stale cache keys in {paths}. Run python3 bundle.py')
    for path, data in changed.items():
        path.write_bytes(data)


def standalone():
    html = index.read_text()
    html = re.sub(r'<link rel="stylesheet" href="src/ui/style\.css(?:\?[^"]*)?">',
                  lambda _: '<style>' + (root / 'src/ui/style.css').read_text() + '</style>', html)
    scripts = re.findall(r'<script defer src="(.*?)"></script>', html)
    html = re.sub(r'<script defer src=".*?"></script>', '', html)
    code = '\n'.join((root / path.partition('?')[0]).read_text() for path in scripts)

    def dependencies(match):
        return '\n'.join((worker_path.parent / m['path']).read_text() for m in url.finditer(match[1]))

    worker = imports.sub(dependencies, worker_path.read_text())
    blob = "URL.createObjectURL(new Blob([" + json.dumps(worker) + "],{type:'text/javascript'}))"

    def inline(match):
        name = match['path']
        if name == 'src/earth/land-worker.js':
            return blob
        if name.startswith('assets/') and name.endswith('.webp'):
            data = b64encode((root / name).read_bytes()).decode()
            return f"'data:image/webp;base64,{data}'"
        return match[0]

    code = url.sub(inline, code)
    (root / 'atlas.html').write_text(html.replace('</body>', '<script>\n' + code + '\n</script></body>'))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='check cache keys without writing files')
    args = parser.parse_args()
    refresh(args.check)
    if not args.check:
        standalone()
