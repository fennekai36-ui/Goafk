import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    p=pw.chromium.launch(executable_path='/usr/bin/chromium').new_page(viewport={'width':390,'height':800})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(sys.argv[1])
    p.set_default_timeout(4000)
    run=p.evaluate
    print(run("""() => {
      const result=[]
      for(const j of [2,4,6,9,14,19,24]){
        const n=regions[j].start, e=opponent(n,0), x=newGame()
        x.level=5*(j+1)
        x.bag.equipped=itemTypes.map((_,k)=>makeGear(Math.ceil(j*1.48)+1,k,()=>.5))
        x.skills.fill(j);x.growth.arts.fill(j)
        const weak=stats(x)
        x.company.team=[0,1,2]
        for (const i of x.company.team){
          x.growth.xp[i]=xpFloor(j*3);x.company.copies[i]=3;x.growth.drills[i].fill(j)
        }
        x.growth.hero.fill(j*5);x.growth.slots.fill(j)
        const a=stats(x)
        const turns=v=>+(e.health/(v.attack*(1+v.crit*(v.critical-1)+(2+j*.43)/3))).toFixed(1)
        result.push([j+1,n,e.health,e.attack,weak.attack,turns(weak),turns(a),+(a.health/(e.attack*(1-a.block))).toFixed(1)])
      }
      return result
    }"""))
    def click(a):
        p.locator('dialog [data-a="'+a+'"]').first.click()
    run("""s.company.copies[0]=1;s.company.seals=148;s.growth.xp[0]=xpFloor(2);
      s.company.team=[0];s.stage=128;s.level=50;save();inspectAlly(0)""")
    for w,h in [(390,800),(320,640)]:
        p.set_viewport_size({'width':w,'height':h})
        p.wait_for_timeout(450)
        p.screenshot(path=f'.tools/checks/card-{w}.jpg')
        assert run('$(".gallery .allyFace").offsetWidth>dialog.clientWidth*.45&&dialog.scrollWidth<=dialog.clientWidth+1&&$(".starPanel .rise").offsetHeight<=48')
    assert run('$(".rise").disabled')
    click('shardTrade:0')
    click('shardTrade:0')
    click('ascend:0')
    assert run('s.company.copies[0]===2&&s.company.shards[0]===0')
    click('schoolDesk:0')
    click('inspectAlly:0')
    click('inspectAlly:8')
    run("inspectAlly(45)")
    p.wait_for_timeout(450)
    p.screenshot(path='.tools/checks/card-s.jpg')
    assert run('!!$(".gallery .q3 .lelia")')
    run("settings()")
    click('resetProgress')
    assert run('$("[data-a=startFresh]").disabled')
    click('settings')
    assert run('s.stage===128&&s.company.copies[0]===2')
    click('resetProgress')
    p.locator('#resetConsent').check()
    p.screenshot(path='.tools/checks/card-reset.jpg')
    with p.expect_navigation():
        click('startFresh')
    assert run('s.stage===0&&s.level===1&&s.company.team.length===0&&!s.company.copies[0]&&s.gold===120&&!s.bag.items.length')
    assert not errors,errors
    duels=run("""() => {
      const results=[]
      for(const trained of [false,true]){
        Object.assign(s,newGame(true))
        s.level=50;s.stage=regions[9].start;s.auto=true;s.sound=false
        s.bag.equipped=itemTypes.map((_,k)=>makeGear(15,k,()=>.5))
        s.skills.fill(9);s.growth.arts.fill(9)
        s.company.team=[0,1,2]
        for(const i of s.company.team){
          s.company.copies[i]=trained?3:1
          if(trained){s.growth.xp[i]=xpFloor(27);s.growth.drills[i].fill(9)}
        }
        if(trained){s.growth.hero.fill(45);s.growth.slots.fill(9)}
        start(s.stage);clearInterval(loop)
        const random=Math.random
        let roll=0
        try{
          Math.random=()=>[.12,.74,.39,.86][roll++%4]
          for(let t=0;t<80&&!fight.done;t++)tick()
          const r=s.growth.reports[0]
          results.push([r.win,r.turn,r.damage,r.taken])
        }finally{Math.random=random;leave()}
      }
      return results
    }""")
    print(duels)
    assert not duels[0][0] and duels[1][0] and duels[1][1]>2
    assert not errors,errors
