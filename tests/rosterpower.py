import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    p=pw.chromium.launch(executable_path='/usr/bin/chromium').new_page(viewport={'width':360,'height':720})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(sys.argv[1])
    p.evaluate("""()=>{
      const check=(v,msg)=>{if(!v)throw Error(msg)}
      const base=stats(s),c=s.company,g=s.growth,i=45
      check(base.rosterPower===0,'new')
      c.shards[i]=100
      check(stats(s).power===base.power,'locked')
      c.copies[i]=1
      let old=base
      function increased(){
        const a=stats(s)
        check(a.attack===base.attack&&a.health===base.health,'reserve combat')
        check(a.power>old.power&&a.power===base.power+a.rosterPower,'reserve rating')
        old=a
      }
      increased()
      g.xp[i]=1000;increased()
      c.copies[i]++;increased()
      for(let j=0;j<3;j++){g.drills[i][j]++;increased()}
      s.war.levels[i]++;increased()
      c.bond[i]=5;increased()
      c.team=[i]
      const active=stats(s)
      check(active.power===old.power&&active.attack>base.attack&&active.health>base.health,'active')
      c.copies.fill(1)
      const all=stats(s)
      c.team=[0,1,2]
      check(all.power===stats(s).power&&all.attack!==stats(s).attack,'swap')
      check(stats(parseSave(JSON.stringify(s))).power===all.power,'save')
      hero()
      check(dialog.querySelector('.armoryEffects').textContent.includes(num(all.rosterPower)),'profile')
    }""")
    assert not errors,errors
