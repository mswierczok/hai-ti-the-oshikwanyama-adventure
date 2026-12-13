"""Generate a content-hashed precache manifest for the static application."""
from pathlib import Path
import hashlib
import json

root = Path('.')
files = [root / name for name in ('index.html', 'styles.css', 'manifest.json')]
for folder in ('src','assets','data'):
    files.extend(path for path in (root / folder).rglob('*') if path.is_file() and
                 path.suffix in ('.js','.png','.jpg','.wav','.woff2','.ttf','.pdf') and
                 not path.name.startswith('reference-'))
files.sort()
digest = hashlib.sha256()
for path in files:
    digest.update(str(path).encode())
    digest.update(path.read_bytes())
assets = ['./'] + ['./'+path.as_posix() for path in files]
worker = Path('scripts/worker-template.js').read_text()
Path('sw.js').write_text(worker.replace('%%VERSION%%',digest.hexdigest()[:14])
                         .replace('%%APP_FILES%%',json.dumps(assets,indent=2)))
