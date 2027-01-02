import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    p=pw.chromium.launch(executable_path='/usr/bin/chromium').new_page(viewport={'width':360,'height':760})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(sys.argv[1])
    run=p.evaluate
    p.set_default_timeout(5000)
    def click(a):
        p.locator('dialog [data-a="'+a+'"]').first.click()
    run("""()=>{
      const m=s.hall.member
      delete m.cleared;delete m.season;delete m.stance
      guild(5);hallSweep(0)
      if(m.daily.counts[1]||m.books)throw Error('locked')
    }""")
    click('hallStance:51')
    click('hallFight:0')
    run("""()=>{
      clearInterval(loop)
      if(fight.a.attack!==Math.round(stats(s).attack*1.25)||fight.a.health!==Math.round(stats(s).health*.8))throw Error('attack stance')
      fight.enemy=1;tick()
    }""")
    p.reload()
    run('guild(5)')
    click('hallSweep:0')
    run("""()=>{
      hallSweep(0)
      const m=s.hall.member
      if(m.daily.counts[1]!==5||m.books!==5||m.tokens!==250||s.hall.shared.xp!==500)throw Error('blitz')
      guild(6)
    }""")
    click('hallStance:62')
    p.wait_for_timeout(1200)
    boss = p.locator('.hallBoss summary').first
    boss.click()
    assert p.locator('.hallBoss details small').first.is_visible()
    boss.click()
    p.screenshot(path='.tools/checks/huntweek.jpg')
    click('hallFight:-1')
    run("""()=>{
      clearInterval(loop)
      if(fight.a.health!==Math.round(stats(s).health*1.3))throw Error('defence')
      fight.enemy=1600;finish(false)
      if(s.hall.member.season.score!==1)throw Error('partial')
    }""")
    p.reload()
    run("""()=>{
      const {shared:h,member:m}=s.hall
      const check=(ok,k)=>{if(!ok)throw Error(k)}
      guild(6);hallFight(-1);clearInterval(loop);fight.enemy=1;tick()
      check(m.season.score===4&&m.books===12,'weekly payout')
      hallFight(-1);check(!fight&&m.books===12,'repeat')
      const a=stats(s);start(0);clearInterval(loop)
      check(fight.a.attack===a.attack&&fight.a.health===a.health,'campaign')
      leave()
      h.points=16;m.daily.counts=[1,5,5,1,2]
      const seals=s.company.seals
      guild();hallAction("claim",4);hallAction("claim",4)
      check(m.daily.claimed===15&&s.company.seals===seals+3,'all')
      const clone=parseSave(JSON.stringify(s)).hall
      check(clone.member.stance===2&&clone.member.cleared[0]===0&&clone.member.season.score===4,'save')
      const monday=hallWeek(today())*7+4
      hallReset(clone,monday)
      check(!clone.member.season.score&&clone.member.cleared.length===1,'new week')
      hallReset(s.hall,monday)
      for(let day=0;day<7;day++){
        hallReset(s.hall,monday+day)
        for(let i=0;i<3;i++)hallTrophies(h,m,i,hallEnemy(6,i,h.huntLevel).health)
      }
      check(m.season.score===84&&s.company.seals===seals+10,'seven days')
    }""")
    assert not errors,errors
