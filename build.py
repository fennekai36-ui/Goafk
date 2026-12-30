"""Bundle Goafk into one portable HTML file. No external dependencies."""
from pathlib import Path
from base64 import b64encode
import json
import re
import sys

def embed(path):
    path = Path(path)
    mime = {'.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp'}[path.suffix]
    return f'data:{mime};base64,' + b64encode(path.read_bytes()).decode()

def bundle():
    page = Path('index.html').read_text()
    css = re.sub(r'url\((art/[^)]+)\)',lambda m:'url('+embed(m[1])+')',Path('game.css').read_text())
    page = re.sub(r'<link[^>]+game.css[^>]*>',lambda m:'<style>'+css+'</style>',page)
    assets = {str(f):embed(f) for f in Path('art').glob('set-*/*.webp')}
    def script(match):
        name = match[1].split('?', 1)[0]
        js = Path(name).read_text()
        if name=='avatar.js':
            js = 'const sprites='+json.dumps(assets)+';\n'+js.replace('icon.src = `./art/set-${item.set}/${item.type}.webp?v=3`','icon.src = sprites[`art/set-${item.set}/${item.type}.webp`]')
        js = re.sub(r'(?:\./)?art/(?:capital.webp|portrait-\d.webp|crest.svg|chest.svg)',lambda m:embed(m[0]),js)
        return '<script>'+js+'</script>'
    page = re.sub(r'<script src="([^"]+)"></script>',script,page)
    licenses = '\n'.join(f.read_text() for f in Path('art').rglob('*LICENSE'))
    return page+'\n<!--\n'+licenses+'\n-->'
if __name__=='__main__':
    Path(sys.argv[1]).write_text(bundle())
