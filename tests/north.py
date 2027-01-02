import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    p=pw.chromium.launch(executable_path='/usr/bin/chromium').new_page(viewport={'width':360,'height':720})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(sys.argv[1])
    run=p.evaluate
    p.set_default_timeout(4000)
    def click(a):
        p.locator('dialog [data-a="'+a+'"]').first.click()
    def photo(name):
        p.wait_for_timeout(450)
        assert run('dialog.scrollWidth<=dialog.clientWidth+1')
        p.screenshot(path='.tools/checks/'+name+'.jpg')
    run('north()')
    click('north:1')
    assert not p.locator('[data-a="rebuild:1"]').count()
    click('north')
    click('north:0')
    click('rebuild:0')
    assert run('goldPerMinute(s)===3')
    click('north')
    run('s.stage=9;s.gold=1000000;s.bag.metal=100000')
    click('north:1')
    click('rebuild:1')
    run('s.idle=Date.now()-600000')
    click('assign:1')
    assert run('s.bag.metal===100005&&s.north.duty===1')
    click('north')
    click('north:2')
    click('rebuild:2')
    click('north')
    photo('road')
    click('north:1')
    photo('post')
    click('north')
    click('loadWagon')
    click('roadLoad:7')
    click('roadLoad:8')
    click('roadRoute:2')
    p.set_viewport_size({'width':320,'height':640})
    photo('wagon')
    click('sendWagon')
    run('takeWagon();for(let i=0;i<9;i++)rebuild(0);save()')
    p.reload()
    run("""()=>{
      const n=s.north,c=n.convoy
      if(c.crates.join()!=='2,1,1'||roadAmount(c,0)!==60||n.duty!==1||n.ranks[0]!==10)throw Error('load')
      const clone=parseSave(JSON.stringify(s))
      delete clone.north.convoy
      if(parseSave(JSON.stringify(clone)).north.convoy!==null)throw Error('legacy')
      loadWagon();c.end=Date.now()-1;roadClock()
      window.before=[s.vault.stock[2],s.growth.potions,s.growth.fruit]
    }""")
    click('takeWagon')
    assert run('takeWagon();!s.north.convoy&&s.vault.stock[2]===before[0]+60&&s.growth.potions===before[1]+50&&s.growth.fruit===before[2]+10')
    assert not errors,errors
