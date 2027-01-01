"""Bundle BlackFox into one portable HTML file. No external dependencies."""
from pathlib import Path
from base64 import b64encode
import re
import sys
from release import stylesheet

def embed(path):
    path = Path(path)
    mime = {'.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp'}[path.suffix]
    return f'data:{mime};base64,' + b64encode(path.read_bytes()).decode()

def bundle():
    page = Path('index.html').read_text()
    page = page.replace('<link rel="manifest" href="manifest.webmanifest" />','')
    page = re.sub(r'art/blackfox(?:-icon|-192)?\.png',lambda m:embed(m[0]),page)
    css = re.sub(r'url\((art/[^)]+)\)',lambda m:'url('+embed(m[1])+')',stylesheet())
    page = re.sub(r'<link[^>]+game.css[^>]*>',lambda m:'<style>'+css+'</style>',page)
    def script(match):
        name = match[1].split('?', 1)[0]
        js = Path(name).read_text()
        js = re.sub(r'(?:\./)?art/(?:capital.webp|portrait-\d.webp|blackfox.png|chest.svg)',lambda m:embed(m[0]),js)
        return '<script>'+js+'</script>'
    page = re.sub(r'<script src="([^"]+)"></script>',script,page)
    licenses = '\n'.join(f.read_text() for f in Path('art').rglob('*LICENSE'))
    return page+'\n<!--\n'+licenses+'\n-->'
if __name__=='__main__':
    Path(sys.argv[1]).write_text(bundle())
