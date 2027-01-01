import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    p=pw.chromium.launch(executable_path='/usr/bin/chromium').new_page(viewport={'width':390,'height':800})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(sys.argv[1])
    p.set_default_timeout(3500)
    run=p.evaluate
    def click(a):
        p.locator('dialog [data-a="'+a+'"]').first.click()
    def shot(name):
        p.wait_for_timeout(1050)
        p.screenshot(path='.tools/checks/'+name+'.jpg')
        assert run('dialog.scrollWidth<=dialog.clientWidth+1')
    run('tower()')
    shot('ascent')
    assert run('!canCollectTower()')
    click("climb")
    run('clearInterval(loop);finish(false)')
    assert run('s.capital.floor===0&&!s.growth.fruit')
    print(run("""()=>{
      const check=(v,msg)=>{if(!v)throw Error(msg)}
      const c=s.capital,g=s.growth,stats=[]
      for(let floor=1;floor<=50;floor++){
        const e=towerEnemy(),f={e};
        const before=[g.potions,g.fruit,s.profile.diamonds,s.gifts.red]
        finishTower(f,true);finishTower(f,true);
        check(g.potions===before[0]+50&&g.fruit===before[1]+10,'items')
        check(s.profile.diamonds===before[2]+(floor%10?0:50),'blue')
        check(s.gifts.red===before[3]+(floor%25?0:50),'red')
        check(c.floor===floor,'floor')
      }
      for(const boss of [false,true]){
        let last=null
        for(c.floor=0;c.floor<300;c.floor++){
          const e=towerEnemy()
          if(e.boss!==boss)continue
          check(!last||(e.health>last.health&&e.attack>last.attack),'scaling '+e.floor)
          last=e
        }
      }
      for(const floor of [1,10,25,50,100,200,300]){
        c.floor=floor-1;const e=towerEnemy();stats.push([floor,e.health,e.attack])
      }
      check(stats[0][1]===170&&stats[0][2]===15,'entry')
      check(stats[3][1]>380000&&stats[3][2]>5400,'floor 50')
      c.floor=49;tower();return stats
    }"""))
    p.set_viewport_size({'width':320,'height':640})
    shot('ascent50')
    run('s.capital.floor=50;tower()')
    click('towerClaim')
    p.reload()
    assert run('s.growth.fruit===550&&s.growth.potions===2750&&!canCollectTower()&&s.capital.floor===50')
    run('towerClaim();s.capital.daily--;towerClaim();towerClaim()')
    assert run('s.growth.fruit===600&&s.growth.potions===3000&&s.capital.floor===50')
    run('s.company.copies[0]=1;s.company.team=[0];schoolDesk(0)')
    shot('lesson')
    click('drinkMax:0')
    shot('needFruit')
    assert run('follower(s,0).level===19&&s.growth.pending[0]>0')
    p.reload()
    run('schoolDesk(0)')
    click('growAlly:0')
    assert run('follower(s,0).level===20&&s.growth.fruit===550')
    run("""()=>{
      const check=(x,k)=>{if(!x)throw Error(k)}
      const g=s.growth
      for(const [j,cost] of [50,100,200,400,800,1500,2000,3000,4000,5000,7500,10000,15000,20000,25000,30000].entries()){
        const goal=(j+1)*20,need=xpFloor(goal-1)
        g.xp[0]=need-20;g.books[2]=2;g.fruit=cost-1
        readBook(2);readBook(2);drink(0);growAlly(0)
        check(g.books[2]===1&&g.fruit===cost-1&&follower(s,0).level===goal-1,'locked '+goal)
        const copy=parseSave(JSON.stringify(s))
        check(copy.growth.pending[0]===1781,'saved surplus')
        g.fruit++
        if(goal>=140){
          growAlly(0)
          check(g.fruit===cost&&g.pending[0]===1781&&follower(s,0).level===goal-1,'stars '+goal)
          s.company.copies[0]++
        }
        growAlly(0);growAlly(0)
        check(!g.fruit&&g.xp[0]===need+1780&&!g.pending[0],'overflow '+goal)
      }
      const xp=g.xp[0],potions=g.potions
      s.company.copies[0]=1
      readBook(2);drink(0,true)
      check(g.books[2]===1&&g.potions===potions&&g.xp[0]===xp,'legacy level')
      s.company.copies[0]=11
      victory(s,0,0);collectIdle(s,s.idle+3600000);grantScroll(2)
      check(g.xp[0]===xp&&g.potions>potions,'passive')
      const gold=s.gold
      drill(0);check(gold===s.gold&&g.drills[0][0]===1,'drill')
      const old=JSON.parse(JSON.stringify(s))
      for(const k of ['pending','fruit','potions','essence'])delete old.growth[k]
      const save=parseSave(JSON.stringify(old))
      check(save.capital.floor===50&&save.growth.xp[0]===xp&&!save.growth.pending[0],'legacy')
      supplies()
    }""")
    click('pocket:4')
    shot('ascentBag')
    assert not errors,errors
