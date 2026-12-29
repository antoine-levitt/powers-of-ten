"""Refresh the static site's cache keys and build the standalone atlas."""
from base64 import b64encode
from hashlib import sha256
from pathlib import Path
import argparse
import json
import re
import shutil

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


def build(site=None):
    """Use one source list for the offline viewer and the production site."""
    html = index.read_text()
    html = re.sub(r'<link rel="stylesheet" href="src/ui/style\.css(?:\?[^"]*)?">',
                  lambda _: '<style>' + (root / 'src/ui/style.css').read_text() + '</style>', html)
    scripts = [root / path.partition('?')[0] for path in re.findall(r'<script defer src="(.*?)"></script>', html)]
    html = re.sub(r' *<script defer src=".*?"></script>\n', '', html)
    if site:
        # A fresh directory prevents accidental publication of unrelated files.
        site.mkdir(parents=True, exist_ok=False)
        # Native-scale satellite tiles stream only on the hosted site.
        shutil.copytree(root / 'assets/earth/detail', site / 'assets/earth/detail')

    def dependencies(match):
        return '\n'.join((worker_path.parent / m['path']).read_text() for m in url.finditer(match[1]))

    def emit(name, code):
        digest = sha256(code.encode()).hexdigest()[:12]
        path = f'{name}-{digest}.js'
        (site / path).write_text(code)
        return path

    worker = imports.sub(dependencies, worker_path.read_text())
    worker_url = (json.dumps(emit('terrain', worker)) if site else
                  "URL.createObjectURL(new Blob([" + json.dumps(worker) + "],{type:'text/javascript'}))")

    def rewrite(match):
        name = match['path']
        if name == 'src/earth/land-worker.js':
            return worker_url
        if name.startswith('assets/') and name.endswith('.webp'):
            if site and name not in ('assets/earth/overview.webp', 'assets/leaf/thumbnail.webp'):
                (site / name).parent.mkdir(exist_ok=True, parents=True)
                shutil.copyfile(root / name, site / name)
            else:
                data = b64encode((root / name).read_bytes()).decode()
                return f"'data:image/webp;base64,{data}'"
        return match[0]

    def combine(paths):
        return url.sub(rewrite, '\n;\n'.join(p.read_text() for p in paths))

    if site:
        # Generated map tables change much less often than the viewer.
        tables = [p for p in scripts if p.parent == root / 'assets/earth']
        paths = [emit('land', combine(tables)), emit('atlas', combine(p for p in scripts if p not in tables))]
        plan = (root / 'docs/anatomy.html').read_text()
        (site / 'anatomy.html').write_text(plan.replace('ATLAS_VERSION', paths[1][6:-3]))
        tags = ''.join(f'  <script defer src="{p}"></script>\n' for p in paths)
        (site / 'index.html').write_text(html.replace('</head>', tags + '</head>'))
    else:
        code = combine(scripts)
        (root / 'atlas.html').write_text(html.replace('</body>', '<script>\n' + code + '\n</script></body>'))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='check cache keys without writing files')
    parser.add_argument('--site', type=Path, help='build the hosted site in a new directory')
    args = parser.parse_args()
    refresh(args.check or bool(args.site))
    if not args.check:
        build(args.site)
