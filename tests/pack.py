import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':390,'height':750})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(sys.argv[1])
    p.set_default_timeout(4000)
    run=p.evaluate
    def click(a):
        p.locator('dialog [data-a="'+a+'"]').first.click()
    run("s.bag.items=Array.from({length:72},(_,i)=>makeGear(i%30,i%9));s.bag.items[8].pinned=true;bag()")
    p.wait_for_timeout(800)
    p.screenshot(path='.tools/checks/gear.jpg')
    for w in [390,320]:
        p.set_viewport_size({'width':w,'height':640})
        assert run('dialog.scrollWidth<=dialog.clientWidth+1&&$(".packScroll").scrollWidth<=$(".packScroll").clientWidth+1')
    click('packType:1')
    assert run('$(".grid").children.length===8')
    click('scrap')
    click('confirmScrap')
    assert run("s.magicDust>30")
    p.locator(".rewardStrip h2").click()
    assert run('s.bag.items.length===65&&s.bag.items.filter(it=>it.type===8).length===1&&s.bag.items[8].pinned')
    click('packType:0')
    click('supplies')
    run('$(".packScroll").scrollTop=220')
    p.wait_for_timeout(150)
    run('stockView(1)')
    click('supplies')
    assert run('$(".packScroll").scrollTop===220')
    run("s.bag.items=[makeGear(2,8),makeGear(9,8),makeGear(4,0)];s.bag.equipped[8]=makeGear(1,8);packFilter=1;bag()")
    assert not p.locator('.packRoom [data-a=best], .packRoom [data-a="packType:5"]').count()
    click("hero")
    p.wait_for_timeout(450)
    p.screenshot(path=".tools/checks/wear.jpg")
    click("best")
    assert run('s.bag.equipped[8].set===9 && s.bag.equipped[0].set===4 && !$(".wearBest") && s.bag.items.some(it=>it.set===1)')
    assert not errors,errors
    browser.close()
