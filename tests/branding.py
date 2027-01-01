import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    p=pw.chromium.launch(executable_path='/usr/bin/chromium').new_page(viewport={'width':360,'height':740})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(sys.argv[1])
    assert p.title()=='BlackFox'
    assert p.evaluate('!document.querySelector("#brandLoad") && localStorage.getItem("goafk.adventure.v2")!==null')
    p.evaluate('settings()')
    p.evaluate('document.querySelector(".brandSeal img").decode()')
    p.wait_for_timeout(1200)
    p.screenshot(path='.tools/checks/brand.jpg')
    with p.expect_download() as save:
        p.evaluate('downloadSave()')
    assert save.value.suggested_filename.startswith('BlackFox-')
    p.evaluate('dialog.close()')
    for w in [901,1051,1366]:
        p.set_viewport_size({'width':w,'height':768})
        assert p.evaluate("""()=>{
          const box=s=>document.querySelector(s).getBoundingClientRect()
          return box('.logo').width>0&&box('.logo').right<=box('.wallet').left&&box('.logo').left>=box('.profile').right
        }"""),w
    assert not errors,errors
