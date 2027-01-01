import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    p=pw.chromium.launch(executable_path='/usr/bin/chromium').new_page(viewport={'width':320,'height':640})
    p.goto(sys.argv[1])
    print(p.evaluate("""()=>{
      const check=(ok,name)=>{if(!ok)throw Error(name)};
      check(needed(100)===100000000&&needed(150)===800000000,"targets");
      for(let i=1;i<=1000;i++){
        check(needed(i+1)>needed(i)&&Number.isSafeInteger(needed(i)),"growth "+i);
        if(i<=30)check(needed(i)===fourthCurve(i),"early");
      }
      for(const level of [30,50,100,125,150,300]){
        const v4=Object.assign(newGame(true),{level,progression:4,xp:fourthCurve(level)/2});
        const migrated=parseSave(JSON.stringify(v4));
        check(migrated.level===level&&migrated.xp===Math.floor(needed(level)/2),"import");
        check(migrated.progression===5&&parseSave(JSON.stringify(migrated)).xp===migrated.xp,"round trip");
        addXP(migrated,needed(level)-migrated.xp-1);
        check(migrated.level===level,"below threshold");
        addXP(migrated,2);
        check(migrated.level===level+1&&migrated.xp===1,"carry");
      }
      Object.assign(s,{level:150,progression:4,xp:fourthCurve(150)/2});save();
      return [30,40,50,75,100,125,150,175].map(n=>[n,needed(n)]);
    }"""))
    p.reload()
    assert p.evaluate("s.level===150&&s.xp===400000000&&sphereXP()===480000000")
    p.reload()
    assert p.evaluate("s.xp===400000000&&s.progression===5")
    p.evaluate("hero()")
    assert p.evaluate("dialog.scrollWidth<=dialog.clientWidth+1&&$('.heroExperience').textContent.replace(/\\s/g,'').includes('400000000/800000000')")
