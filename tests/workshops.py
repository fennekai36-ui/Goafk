"""Chained crafting, training bonuses, hatchery and item affixes."""
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':360,'height':720})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(sys.argv[1])
    p.set_default_timeout(4000)
    run=p.evaluate
    def click(a):
        p.locator('dialog [data-a="'+a+'"]').first.click()
    def snap(name):
        p.wait_for_timeout(600)
        p.screenshot(path='.tools/checks/ws-'+name+'.jpg')
        assert run('dialog.scrollWidth<=dialog.clientWidth+1'),name
    run("""s.bag.items=Array.from({length:14},(_,j)=>makeGear(j<12?0:1,0));s.bag.items[0].pinned=true;
        s.bag.equipped[0]=makeGear(6,0);gearForge()""")
    click('chainForge')
    p.select_option('#chainLimit','2')
    snap('chain')
    assert run('chainPreview.outputs.join()==="2"&&chainPreview.spent.length===9')
    click('chainCommit')
    assert run("s.collection.some(k=>Math.floor(k/9)===1)")
    assert run('s.bag.items.length===6&&s.bag.items[0].pinned&&s.bag.items.at(-1).set===2')
    run('s.growth.hero[0]=9;s.gold=1000000;training()')
    snap('gym')
    strength=run('stats(s).attributes[0]')
    click('trainHero:0')
    assert run('stats(s).attributes[0]')==strength+30
    click('bulk:10')
    click('trainHero:0')
    assert run('stats(s).attributes[0]')==strength+105
    run('den().eggs.fill(2);den().stock[5]=1;den().nests=[null,null,null];nest(0)')
    click('wild:nest:0:0:0:0:2')
    click('wild:nest:0:0:0:1:2')
    snap('nest')
    click('wild:forecast:0:0:0:1:2:1')
    click('wild:nest:0:0:0:1:2')
    click('wild:incubate:0:0:0:1:2')
    assert run('den().nests[2].boost===1&&!den().stock[5]&&den().eggs[0]===1')
    run('den().nests[2].roll=1999;den().nests[2].end=0;nest(0)')
    click('wild:hatch:2')
    assert run('s.vault.levels[2]===1&&!den().nests[2]')
    run('s.magicDust=200;enchantList()')
    click('enchant:0')
    old=run('stats(s).attributes.reduce((a,b)=>a+b)')
    click('rollRune:0')
    assert run('stats(s).attributes.reduce((a,b)=>a+b)')>old
    click('lockRune:0')
    click('lockRune:1')
    snap('rune')
    before=run('s.magicDust')
    cost=run('runeCost(s.bag.equipped[0])')
    click('rollRune:0')
    snap('preview')
    assert run('s.magicDust')==before-cost
    assert run("""() => {
      const t=parseSave(JSON.stringify(s)),it=t.bag.equipped[0]
      return it.runes[0]===it.offer[0]&&it.runes[1]===it.offer[1]&&it.locks===3&&it.pinned&&t.magicDust===s.magicDust
    }""")
    click('decideRune:1')
    assert run('!s.bag.equipped[0].offer')
    for w in [320,390]:
        p.set_viewport_size({'width':w,'height':640})
        for screen in ['training()','nest(0)','enchant(0)','enchantList()','gearForge()','chainForge()']:
            run(screen)
            assert run('dialog.scrollWidth<=dialog.clientWidth+1'),(w,screen)
    assert run("""() => {
      const old=newGame();delete old.magicDust
      if(parseSave(JSON.stringify(old)).magicDust!==30)return false
      const it=s.bag.equipped[0],dust=s.magicDust
      rollRune(0);decideRune(0)
      if(it.offer||s.magicDust!==dust-runeCost(it))return false
      it.runes=[0,39,41]
      try{parseSave(JSON.stringify(s))}catch{return true}
      return false
    }""")
    assert not errors,errors
    browser.close()
