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
    run('echoes();echoFight()')
    assert run('!fight&&dialog.querySelector(".primary").disabled')
    run('s.stage=cycleSize;s.level=125;echoes()')
    click('echoPick:2')
    p.wait_for_timeout(800)
    p.screenshot(path='.tools/checks/echo.jpg')
    p.set_viewport_size({'width':320,'height':640})
    run('echoPick(24)')
    p.screenshot(path='.tools/checks/echo24.jpg')
    assert run('dialog.scrollWidth<=dialog.clientWidth+1&&$(".echoRail").scrollLeft>0')
    run('echoPick(0)')
    click('echoFight')
    run("""()=>{
      clearInterval(loop);s.auto=false
      const f=fight
      f.hp=f.a.health=100000;f.enemy=f.e.health=100000;f.e.attack=1
      for(let j=0;j<3;j++)tick()
      guard();tick()
      if(!f.breakdown[5]||f.breakdown[5]!==Math.floor((f.dealt-f.breakdown[5])/2))throw Error('echo')
      const last=f.breakdown[5]
      for(let j=0;j<4;j++)tick()
      if(f.breakdown[5]!==last)throw Error('missed guard')
      finish(false)
      if(s.growth.elite)throw Error('loss')
    }""")
    run("""()=>{
      const g=s.growth,food=s.vault.stock[2],d=s.profile.diamonds,fruit=g.fruit,books=g.books[2]
      for(const i of [0,0,0,0,0,2]){
        echoPick(i);echoFight();clearInterval(loop)
        const hp=fight.e.health
        finish(true)
        if(echoEnemy(i).health<=hp)throw Error('difficulty')
      }
      if(g.fruit!==fruit+14||s.vault.stock[2]!==food+5||s.profile.diamonds!==d+30||g.books[2]!==books+6||s.stage!==cycleSize)throw Error('prizes')
      const clone=parseSave(JSON.stringify(s))
      if(clone.growth.echoRanks.slice(0,3).join()!=='5,0,1')throw Error('save')
      delete clone.growth.echoRanks;clone.growth.elite=27
      if(parseSave(JSON.stringify(clone)).growth.echoRanks.slice(0,3).join()!=='2,2,1')throw Error('old save')
    }""")
    assert not errors,errors
