import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    p=pw.chromium.launch(executable_path='/usr/bin/chromium').new_page(viewport={'width':360,'height':740})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(sys.argv[1])
    run=p.evaluate
    run("""()=>{
      const old=newGame()
      old.gold=100;old.bag.metal=0;old.chest.level=2
      old.idle=Date.now()-600*60000
      const migrated=parseSave(JSON.stringify(old))
      if(migrated.gold!==11500+2376||migrated.bag.metal!==570+540||migrated.growth.tickets!==old.growth.tickets+9)throw Error('refund '+migrated.gold+' '+migrated.bag.metal)
      localStorage.setItem(saveKey,JSON.stringify(old))
    }""")
    for _ in range(2):
        p.reload()
        assert run('s.gold===13876&&s.bag.metal===1110&&!Object.hasOwn(s.chest,"level")&&chestLimit(s)===480')
    run('s.idle=Date.now()-600*60000;idle()')
    assert run('idleReward(s).minutes===480&&idleReward(s).gold===1920&&dialog.querySelectorAll(".afkLink").length===1')
    p.locator('[data-a="chestLog"]').click()
    assert run('dialog.querySelectorAll("tbody tr").length===8')
    run('idle()')
    p.locator('[data-a="collect"]').click()
    assert run('s.gold===15796&&idleReward(s).minutes===0')
    assert not errors,errors
