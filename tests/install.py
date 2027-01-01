import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    ctx=pw.chromium.launch_persistent_context('',executable_path='/usr/bin/chromium',viewport={'width':360,'height':740},is_mobile=True)
    p=ctx.pages[0]
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.set_default_timeout(6000)
    url=sys.argv[1]
    p.goto(url+'#install')
    p.wait_for_selector('.installGuide')
    p.wait_for_function('navigator.serviceWorker.getRegistration().then(r=>r?.active?.state==="activated")')
    session=p.context.new_cdp_session(p)
    session.send("Page.enable")
    manifest=session.send("Page.getAppManifest")
    assert not manifest["errors"],manifest["errors"]
    issues=session.send("Page.getInstallabilityErrors")["installabilityErrors"]
    assert not issues,issues
    p.evaluate('s.profile.nickname="Проверка";save()')
    p.goto(url+'?launch')
    assert p.evaluate('!!navigator.serviceWorker.controller && s.profile.nickname==="Проверка"')
    p.locator('[data-a=settings]').click()
    p.locator('[data-a=installGuide]').click()
    p.evaluate("""()=>{
      const e=new Event('beforeinstallprompt',{cancelable:true})
      e.prompt=async()=>window.testPrompt=true
      dispatchEvent(e)
    }""")
    p.locator('[data-a=installApp]').click()
    assert p.evaluate('window.testPrompt')
    p.evaluate('dispatchEvent(new Event("appinstalled"));settings()')
    assert not p.locator('[data-a=installGuide]').count()
    assert not errors,errors
    ctx.close()
