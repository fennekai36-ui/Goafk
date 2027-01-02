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
      delete m.cleared;delete m.season;m.stance=2
      guild(5);hallSweep(0)
      if(m.daily.counts[1]||m.books)throw Error('locked')
    }""")
    click('hallFight:0')
    run("""()=>{
      clearInterval(loop)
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
    p.wait_for_timeout(1200)
    boss = p.locator('.hallBoss summary').first
    boss.click()
    assert p.locator('.hallBoss details small').first.is_visible()
    boss.click()
    p.screenshot(path='.tools/checks/huntweek.jpg')
    click('hallFight:-1')
    run("""()=>{
      clearInterval(loop)
      fight.enemy=1600;finish(false)
      if(s.hall.member.season.score!==1)throw Error('partial')
    }""")
    p.reload()
    run("""()=>{
      const {shared:h,member:m}=s.hall
      const check=(ok,k)=>{if(!ok)throw Error(k)}
      guild(6);hallFight(-1);clearInterval(loop);fight.enemy=1;tick()
      check(m.season.score===4&&m.books===12,'weekly payout')
      check(!h.damage[0],'respawn')
      const a=stats(s);start(0);clearInterval(loop)
      check(fight.a.attack===a.attack&&fight.a.health===a.health,'campaign')
      leave()
      h.points=16;m.daily.counts=[1,5,5,1,2]
      const seals=s.company.seals
      guild();hallAction("claim",4);hallAction("claim",4)
      check(m.daily.claimed===15&&s.company.seals===seals+3,'all')
      const clone=parseSave(JSON.stringify(s)).hall
      check(clone.member.cleared[0]===0&&clone.member.season.score===4,'save')
      const monday=hallWeek(today())*7+4
      hallReset(clone,monday)
      check(!clone.member.season.score&&clone.member.cleared.length===1,'new week')
      for(let j=2;j<10;j++){
        hallFight(-1);clearInterval(loop);check(fight.enemy===2200,'full hp')
        fight.enemy=1;tick()
      }
      hallFight(-1);check(!fight&&m.daily.counts[4]===10&&m.season.score===36&&m.books===56,'10 fights')
      const nextSeals=s.company.seals
      hallReset(s.hall,monday)
      for(let day=0;day<7;day++){
        hallReset(s.hall,monday+day)
        for(let i=0;i<3;i++)hallTrophies(h,m,i,hallEnemy(6,i,h.huntLevel).health)
      }
      check(m.season.score===84&&s.company.seals===nextSeals+7,'seven days')
    }""")
    assert not errors,errors
