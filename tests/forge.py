"""Equipment reforge, including batch safety and rank boundaries."""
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
        p.locator('dialog [data-a="'+a+'"]').last.click()
    def snap(name):
        p.wait_for_timeout(500)
        assert run('dialog.scrollWidth<=dialog.clientWidth+1&&dialog.scrollHeight<=dialog.clientHeight+1')
        p.screenshot(path='.tools/checks/forge-'+name+'.jpg')
    run('''s.bag.items=Array.from({length:24},(_,i)=>makeGear(i<13?8:i%4,i%9,()=>i/24));
    s.bag.items[0].pinned=true;bag()''')
    click('gearForge')
    snap('main')
    assert run('forgeRank===8&&ingredients[0]===s.bag.items[1]')
    click('chooseGear:4')
    assert run('ingredients[2]===s.bag.items[4]')
    click('craft')
    assert run('s.bag.items.length===22&&s.bag.items.at(-1).set===9')
    snap('out')
    click('gearForge:8')
    p.set_viewport_size({'width':320,'height':568})
    click('forgeBatch:2')
    click('forgeBatch:3')
    snap('batch')
    click('confirmForge')
    assert run('s.bag.items.length===16&&s.bag.items[0].pinned&&s.bag.items.slice(-3).every(it=>it.set===9)')
    run('confirmForge();craft()')
    assert run('s.bag.items.length===16')
    run('s.bag.items=[makeGear(lastRank,0)];gearForge()')
    assert run('$(".smithStrike").disabled')
    assert run("""() => {
      for(let r=0;r<lastRank;r++){
        const items=[0,1,2].map(i=>makeGear(r,i))
        s.bag.items=items;gearForge(r)
        items[0].pinned=true;craft()
        if(s.bag.items.length!==3)return false
        items[0].pinned=false;craft()
        if(s.bag.items.length!==1||s.bag.items[0].set!==r+1)return false
      }
      return true
    }""")
    assert not errors,errors
    browser.close()
