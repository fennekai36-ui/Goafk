"""Run against the local game on port 3000 or a supplied URL."""
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    p = browser.new_page(viewport={'width':320,'height':620})
    errors = []
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/')
    p.set_default_timeout(7000)
    def click(action):
        p.locator(("dialog " if p.locator("dialog").is_visible() else "")+'[data-a="'+action+'"]:visible').first.click()
    def snap(name):
        if '--snap' in sys.argv:
            p.wait_for_timeout(450)
            p.screenshot(path='/tmp/orb'+name+'.jpg')
    assert not p.locator('[data-a=showSphere]').count()
    click('treasury')
    click('trialPack:0')
    p.evaluate('s.profile.diamonds=0;save()')
    click('close')
    snap('home')
    click('showSphere')
    assert p.evaluate('!dialog.querySelector("[data-a=useSphere]")&&s.gifts.red===60')
    click('treasury')
    click('trialPack:2')
    p.evaluate('s.level=29;s.xp=needed(29)/2;s.profile.diamonds=42;save()')
    p.reload()
    click('showSphere')
    snap('view')
    click('useSphere')
    assert p.evaluate("""() => {
      useSphere()
      const g=parseSave(JSON.stringify(s)).gifts
      return s.level===30&&s.xp===Math.round(needed(29)*.6)-needed(29)/2&&
        s.profile.diamonds===0&&g.red===332&&g.sphereDay===today()
    }""")
    click('close')
    click('treasury')
    click('trialPack:2')
    p.reload()
    assert p.evaluate('!sphereReady()&&!$(".shortcuts .orbArt")')
    assert p.evaluate("""() => {
      s.gifts.sphereDay--;s.gifts.paidDay--
      if(sphereReady())return false
      trialPack(0);showSphere()
      s.gifts.paidDay--
      const red=s.gifts.red
      useSphere()
      if(s.gifts.red!==red)return false
      trialPack(0);s.profile.diamonds=105;showSphere();useSphere()
      return s.profile.diamonds===5&&s.gifts.red===red+60&&!sphereReady()
    }""")
    assert not errors,errors
    print("Sphere OK")
