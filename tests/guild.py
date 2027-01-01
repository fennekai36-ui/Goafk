import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    p=pw.chromium.launch(executable_path='/usr/bin/chromium').new_page(viewport={'width':360,'height':750})
    p.set_default_timeout(5000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(sys.argv[1])
    run=p.evaluate
    def click(a):
        p.locator('dialog [data-a="'+a+'"]').first.click()
    def shot(n):
        p.wait_for_timeout(800)
        p.screenshot(path='.tools/checks/hall'+str(n)+'.jpg')
    run('s.gold=1050000;s.profile.diamonds=3000;s.gifts.red=2000;city()')
    click('venue:4')
    p.wait_for_selector('.guildRoom')
    shot(0)
    click('guild:8')
    p.fill('#hallName','Стражи')
    p.fill('#hallNotice','<b>Вперёд!</b>')
    click('hallEdit')
    assert run('s.hall.shared.name==="Стражи"&&!dialog.querySelector(".guildNotice b")')
    click('guild:1')
    shot(1)
    click('hallPay:0')
    click('hallPay:1')
    click('hallPay:2')
    run('hallAction("pay",0)')
    assert run('s.gold===1030000&&s.profile.diamonds===1000&&!s.gifts.red&&s.hall.shared.xp===800&&s.hall.member.tokens===1920')
    for n in range(3): click('hallClaim:'+str(n))
    p.reload()
    run('guild(4)')
    shot(4)
    click('hallBuy:0')
    run('hallAction("buy",0)')
    assert run('s.hall.member.books===10&&s.hall.member.daily.counts[2]===1')
    run('guild(2)')
    shot(2)
    click('hallTrain:8')
    assert run('s.hall.member.books===1&&s.hall.member.skills.join()==="1,1,1,0,0,0,0,0"')
    run('guild(5)')
    shot(5)
    run('s.company.copies[0]=1;s.company.squads[0]=[0];guild(5)')
    p.locator('.hallFormation summary').click()
    click('hallTeam:50')
    assert run('s.company.team[0]===0')
    click('hallFight:0')
    run('clearInterval(loop);fight.enemy=1;tick()')
    assert run('!fight&&s.hall.member.books===2&&s.hall.shared.xp===900&&s.stage===0')
    run('guild(6)')
    shot(6)
    run("""()=>{
      const check=(v,msg)=>{if(!v)throw Error(msg)}
      const {shared:h,member:m}=s.hall
      hallFight(-1);clearInterval(loop);fight.enemy-=120;finish(false)
      check(h.damage[0]===120,'hunt damage')
      hallFight(-1);clearInterval(loop);check(fight.enemy===2080,'hp')
      fight.enemy=1;tick()
      hallFight(-1);check(!fight&&m.daily.counts[4]===2&&h.damage[0]===2200,'duplicate hunt')
      for(let j=0;j<4;j++){hallFight(0);act('leave')}
      hallFight(0);check(!fight&&m.daily.counts[1]===5,'dungeon attempts')
      m.wood=1;h.xp=4800;hallAction('wood')
      check(h.level===2&&h.xp===600&&s.guild===1&&!m.wood,'wood')
      m.tokens=5000;hallAction('buy',6);hallAction('buy',2)
      check(m.daily.stock===4&&m.daily.refresh===1&&guildActivity(m.daily)===120,'activity')
      const books=m.books
      hallAction('claim',3);hallAction('claim',3)
      check(m.books===books+3&&h.xp===1100,'claim')
      h.day--;m.daily.day--;hallAction('pay',0)
      check(!m.daily.paid&&!h.points&&!h.damage[0]&&!m.daily.claimed&&m.daily.stock===0,'reset')
      const clone=parseSave(JSON.stringify(s))
      check(clone.hall.shared.id===h.id&&clone.hall.member.tokens===m.tokens,'reload')
      const old=JSON.parse(JSON.stringify(s));delete old.hall;old.guild=8
      const migrated=parseSave(JSON.stringify(old))
      check(migrated.hall.shared.level===8&&migrated.guild===8,'legacy')
      const test=newGame(true)
      for(const [j,x] of [5000,10000,15000,20000,30000,45000,60000,75000,100000,125000].entries()){
        hallEarn(test,x-1,0,'test')
        check(test.hall.shared.level===j+1,'early')
        hallEarn(test,1,0,'test')
        check(test.hall.shared.level===j+2&&test.hall.shared.xp===0,'upgrade')
      }
      const a=stats(s);m.skills.fill(5);const b=stats(s)
      check(a.health<b.health&&a.attack<b.attack&&a.crit<b.crit&&a.block<b.block&&a.power<b.power,'skills')
    }""")
    p.set_viewport_size({'width':320,'height':640})
    for i in range(10):
        assert run('guild('+str(i)+');dialog.scrollWidth<=dialog.clientWidth+1'),i
    assert not errors,errors
