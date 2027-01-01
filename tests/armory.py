import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':390,'height':800})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(sys.argv[1])
    p.set_default_timeout(3000)
    run=p.evaluate
    run("hero()")
    assert not p.locator('.wearBest').count()
    run("""s.level=55;s.bag.items=[makeGear(30,0)];s.bag.equipped=itemTypes.map((_,i)=>makeGear(10,i));
        s.growth.slots.fill(10);s.inn.meal=2;s.inn.left=6;s.jewels.slots[0]=1;hero()""")
    for w,h in [(390,800),(320,640)]:
        p.set_viewport_size({'width':w,'height':h})
        p.wait_for_timeout(500)
        p.screenshot(path=f'.tools/checks/armory-{w}.jpg')
        assert run('dialog.scrollWidth<=dialog.clientWidth+1')
        p.locator('.armoryEffects summary').click()
        assert 'Урон +15%' in p.locator('.armoryEffects').inner_text()
        p.locator('.armoryEffects summary').click()
        run("s.profile.gender='female';hero()")
    p.locator('.wearBest').click()
    assert not p.locator('.wearBest,.gearArrow').count()
    p.locator('[data-a="socket:0"]').click()
    p.wait_for_timeout(350)
    p.screenshot(path='.tools/checks/armory-slot.jpg')
    assert p.locator('.socketPanel').is_visible()
    p.locator('dialog [data-a="hero"]').first.click()
    assert not errors,errors
