"""All five egg icons must stay distinct across pet paths and the nest."""
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={"width":390,"height":740})
    p.goto(sys.argv[1])
    p.evaluate('den().eggs.fill(2);pocket=3;supplies()')
    p.wait_for_timeout(500)
    p.locator('.lootGrid').screenshot(path='.tools/checks/eggs.png')
    assert p.evaluate("""() => {
      const icons=()=>[...document.querySelectorAll('.stockTile[data-stock$="яйцо"] i')].map(e=>getComputedStyle(e).background)
      const first=icons()
      if(new Set(first).size!==5)return false
      for(let j=0;j<4;j++){
        s.vault.path=j;supplies()
        if(String(icons())!==String(first))return false
      }
      return true
    }""")
    p.set_viewport_size({"width":320,"height":700})
    p.locator('[data-stock="denНебесное яйцо"]').click()
    p.locator('dialog .primary').last.click()
    assert p.evaluate('!!$(".eggChoices .on .celestialEgg") && dialog.scrollWidth<=dialog.clientWidth+1')
    browser.close()
