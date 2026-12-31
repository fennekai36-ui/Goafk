"""Stamp local web assets or verify a published GitHub Pages release."""
import hashlib
from pathlib import Path
import re
import sys
import time
from urllib.request import urlopen

SITE = 'https://fennekai36-ui.github.io/Goafk/'
INDEX = Path('index.html')
ASSET = re.compile(r'((?:src|href)=")([\w.-]+\.(?:js|css))(?:\?v=[\da-f]+)?(")')


def stylesheet():
    parts = sorted(Path('styles').glob('*.css'))
    if not parts:
        raise FileNotFoundError("Missing styles/*.css")
    return ''.join(part.read_text() for part in parts)


def stamp(match):
    name = match[2]
    version = hashlib.sha256(Path(name).read_bytes()).hexdigest()[:12]
    return f'{match[1]}{name}?v={version}"'


def verify(page):
    version = hashlib.sha256(page.encode()).hexdigest()[:12]
    files = {'?v=' + version: page.encode()}
    for url in re.findall(r'(?:src|href)="([^"]+\?v=[\da-f]+)"', page):
        files[url] = Path(url.split('?')[0]).read_bytes()
    for attempt in range(25):
        try:
            for url, expected in files.items():
                with urlopen(SITE + url, timeout=15) as response:
                    if response.read() != expected:
                        raise ValueError(f'Content mismatch for {url}')
            print('Verified', len(files), 'files at', SITE + '?v=' + version)
            return
        except (OSError, ValueError) as error:
            print(error, flush=True)
            if attempt == 24:
                raise
            time.sleep(8)


if __name__ == '__main__':
    css = Path('game.css')
    merged = stylesheet()
    if not css.exists() or css.read_text() != merged:
        if sys.argv[1:] == ['--verify']:
            sys.exit('Run python3 release.py before publishing')
        css.write_text(merged)
    source = INDEX.read_text()
    stamped = ASSET.sub(stamp, source)
    if sys.argv[1:] == ['--verify']:
        if stamped != source:
            sys.exit('Run python3 release.py before publishing')
        verify(source)
    else:
        INDEX.write_text(stamped)
