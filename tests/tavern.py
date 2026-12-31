"""Contracts, tavern games, saved dice and combat food."""
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':320,'height':660})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(sys.argv[1])
    p.set_default_timeout(4000)
    run=p.evaluate
    def click(a):
        p.locator('dialog [data-a="'+a+'"]').first.click()
    def snap(name):
        p.wait_for_timeout(450)
        assert run('dialog.scrollWidth<=dialog.clientWidth+1'),name
        p.screenshot(path='.tools/checks/inn-'+name+'.jpg')
    run('venue(0)')
    click('innStory:1')
    click('innStory:6')
    click('patron:6')
    snap('order')
    assert run('s.capital.patron===6')
    click('patron:6')
    click('cancelPatron')
    click('innDice')
    click('innRoll')
    click('innHold:2')
    value=run('s.inn.dice[2]')
    p.reload()
    run('innDice()')
    click('innRoll')
    assert run('s.inn.held===4 && s.inn.dice[2]')==value
    snap('dice')
    click('innRoll')
    click('innCash')
    assert run('s.inn.games===1&&!s.inn.roll&&s.inn.tokens>3')
    run('innKitchen(1)')
    snap('meal')
    click('innEat:1')
    assert run("""() => {
      const check=(v,k)=>{if(!v)throw Error(k)}
      const old=newGame();delete old.inn;old.capital.patron=2;old.capital.progress=2
      const migrated=parseSave(JSON.stringify(old))
      check(migrated.inn.tokens===3&&migrated.capital.progress===2,'migration')
      check(parseSave(JSON.stringify(s)).inn.left===6,'meal save')
      const g=s.inn,c=s.capital,coins=g.tokens
      innEat(0);innCash();check(g.tokens===coins,'double charge')
      start(0);clearInterval(loop)
      check(fight.a.attack===Math.ceil(stats(s).attack*1.15),'buff')
      finish(false);leave();check(g.left===6,'defeat')
      s.auto=false;start(0);clearInterval(loop);finish(true);leave()
      check(g.left===5,'victory')
      for(let j=0;j<5;j++)innWin()
      check(!g.left&&!g.meal,'expiry')
      for(let j=0;j<4;j++){innRoll();innCash()}
      check(g.games===3&&g.roll===0,'daily cap')
      g.day--;innRoll();check(g.games===1&&g.roll===1,'reset')
      const hands=['12346','11236','11223','11123','23456','11222','33334','55555']
      check(hands.every((v,i)=>handValue([...v].map(Number))===i),'hands')
      c.completed=4;patron(2)
      const seals=s.company.seals,token=g.tokens
      for(let j=0;j<3;j++)recordPatron({tower:true,e:{}})
      patron(2);check(s.company.seals===seals+2&&g.tokens===token+5&&innRank()===2,'rank')
      patron(4);s.growth.tickets=5;s.stage=1;sweep(1)
      check(c.progress===5,'raids');patron(4)
      patron(5);huntReward(0);check(c.progress===1,'hunt');patron(5)
      patron(6);recordPatron({trip:true,e:{}})
      return parseSave(JSON.stringify(s)).capital.progress===1
    }"""),errors
    assert not errors,errors
    browser.close()
