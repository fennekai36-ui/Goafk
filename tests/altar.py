import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    p=pw.chromium.launch(executable_path='/usr/bin/chromium').new_page(viewport={'width':320,'height':640})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(sys.argv[1])
    run=p.evaluate
    run("""()=>{
      const c=s.company;
      c.school=4;c.seals=100;
      const check=(v)=>{if(!v)throw Error('wrong prize')};
      company();school(4);dialog.querySelector('.altarLink').click()
      check(dialog.querySelector('.sanctuary')&&!dialog.querySelector('.orderSwitch'))
      odds()
      check(dialog.querySelectorAll('.oddsRow>div').length===allies.length)
      for(const row of pools(c)){
        check(new Set(row.ids.map(schoolOf)).size===schools.length)
      }
      check(pools(c).map(row=>row.percent).join()==='50,30,14,5,1')
      function roll(chance,amount){
        const rolls=[0,0,chance,amount];
        return drawCard(()=>rolls.shift());
      }
      check(roll(.05,0).shards===1&&roll(.99,.5).shards===2);
      check(!c.team.length&&c.shards[0]===3);
      check(roll(.04999).whole&&c.team[0]===0&&c.shards[0]===3);
      roll(0);roll(0);
      check(roll(0).shards===10&&c.shards[0]===13&&c.team.length===3);
      c.seals=11;
      altar();
    }""")
    assert not run('dialog.textContent.includes("95%")')
    run("""()=>{
      const original=drawCard;
      let j=0;
      drawCard=()=>original(()=>j++<3?0:.5);
      invoke(10);skipRite()
    }""")
    assert run('dialog.querySelectorAll(".drawn").length===10&&dialog.textContent.includes("Повтор +10")&&s.company.seals===1')
    run('altar();invoke(1);skipRite()')
    assert run('dialog.textContent.includes("+2 оск.")&&!s.company.seals&&drawCard()===null')
    p.reload()
    assert run('s.company.shards.reduce((a,b)=>a+b)===43&&s.company.team.length===3&&!s.company.seals')
    assert not errors,errors
