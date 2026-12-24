"""Regression tests for the long campaign and the persistent idle systems."""
from playwright.sync_api import sync_playwright
import sys

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    p = browser.new_page(viewport={'width':390,'height':691})
    errors=[]
    p.on('pageerror',lambda error: errors.append(str(error)))
    url='http://127.0.0.1:3000/'
    if len(sys.argv)>1:
        if sys.argv[1].startswith('https://'):
            url=sys.argv[1]
        else:
            p.route('**/*',lambda route:route.fulfill(path=sys.argv[1],content_type='text/html') if route.request.resource_type=='document' else route.abort())
    p.goto(url)
    if len(sys.argv)==1 or url.startswith("https://"):
        p.evaluate("""async () => {
          for(const name of ["atlas","lords","disciplines"]){
            const img=new Image()
            img.src="art/"+name+".webp"
            await img.decode()
          }
        }""")
    p.set_default_timeout(9000)
    def click(action):
        parent="dialog " if p.locator("dialog").is_visible() else ""
        p.locator(f'{parent}[data-a="{action}"]').first.click()
    def check(code):
        assert p.evaluate(code),(code,errors)
    p.evaluate("""() => {
      const old=newGame()
      delete old.growth
      old.stage=48
      old.level=51
      old.gold=1000000
      old.bag.metal=100000
      old.company.copies.fill(3)
      old.company.team=[0,5,7]
      old.trip={step:2,seed:0,level:51,vitality:827,risks:1,choices:[1,2],path:0}
      const restored=parseSave(JSON.stringify(old))
      if(restored.stage!==61 || restored.trip.step!==2 || restored.trip.vitality!==827)throw Error('legacy import')
      localStorage.setItem(saveKey,JSON.stringify(old))
    }""")
    p.reload()
    p.reload()
    check('s.stage===61 && s.level===51 && s.company.team.join()==="0,5,7" && s.trip.step===2')
    click('hero')
    click('training')
    click('trainHero:0')
    click('slots')
    click('bulk:110')
    click('trainSlot:8')
    click('bulk:101')
    click('close')
    check('s.growth.hero[0]===1 && s.growth.slots[8]===10')
    click('skills')
    click('equipArt:1')
    click('trainArt:1')
    click('skillTab:1')
    click('equipArt:7')
    click('skillTab:3')
    click('saveArts:0')
    click('skillTab:0')
    click('equipArt:3')
    click('skillTab:3')
    click('loadArts:0')
    click('close')
    check('s.growth.equip.join()==="1,7" && s.growth.arts[1]===1')
    click('company')
    click('school:0')
    click('inspectAlly:0')
    click('schoolDesk:0')
    click('readBook:1')
    click('drill:0')
    click('ascend:0')
    click('scribe')
    click('bindBooks:0')
    click('errands')
    click('errands:0')
    click('sendScout:0')
    p.evaluate('retrieve()')
    check('s.growth.errand!==null && s.company.copies[0]===4')
    p.evaluate('s.growth.errand.until=0')
    click('errands')
    click('retrieve')
    click('close')
    check('s.growth.xp[0]===350 && s.growth.books[1]===1 && !s.growth.errand')
    p.evaluate("""() => {
      const verify=(ok,msg)=>{if(!ok)throw Error(msg)}
      const roundtrip=()=>parseSave(JSON.stringify(s))
      verify(chapters.length===25 && regions.length===25 && cycleSize===710,'size')
      for(let n=0;n<cycleSize*2;n++){
        const c=locate(n),r=regions[c.chapter],e=opponent(n,0)
        verify(r.start+c.index+c.cycle*cycleSize===n && !!e.name && traits[e.id],'bounds '+n)
        verify(e.boss===(c.index===r.length-1),'boss '+n)
      }
      verify(locate(710).chapter===0 && locate(709).boss,'cycle')
      const a=stats(s).attack
      s.bag.equipped[8]=generateItem(1)
      s.bag.equipped[8]=null
      verify(stats(s).attack===a && roundtrip().growth.slots[8]===10,'permanent')
      s.growth.slots.fill(10)
      verify(trainingStats(s,0)===5+160+60,'resonance')
      s.idle=0
      const amount=collectIdle(s,180*60000)
      verify(amount.units===3 && s.growth.tickets===5 && s.growth.xp[0]===350+amount.lesson,'idle')
      verify(!collectIdle(s,180*60000).minutes,'double collection')
      const before=s.stage
      sweep(1)
      verify(s.stage===before && s.growth.tickets===0,'sweeps')
      const gems=s.profile.diamonds
      payDaily(1);payDaily(1)
      verify(s.profile.diamonds===gems+5,'contract once')
      s.trip=null
      s.skills=[100,90,10]
      s.auto=true
      s.sound=false
      for(let map=0;map<3;map++){
        routePlan=map
        beginJourney()
        const len=tripLength(s.trip)
        for(let j=0;j<len;j++){
          const path=[0,1,2,3][j%4]
          march(path)
          verify(fight && s.trip.path===path,'path '+j)
          const food=s.trip.food
          verify(roundtrip().trip.food===food,'food')
          leave()
          march()
          verify(s.trip.food===food,'free retry')
          while(fight)tick()
          if(j<len-1) {
            verify(s.trip && s.trip.step===j+1,'trip '+map+' step '+j)
            bless([3,5,4,1,2][j%5])
            roundtrip()
          }
        }
        verify(!s.trip && s.trips===map+1,'trip finish')
      }
      for(let i=0;i<8;i++){
        s.growth.equip[i<4?0:1]=i
        start(50)
        fight.enemy=fight.e.health=1e8
        fight.a.health=100000
        fight.hp=50000
        fight.charge=0
        if(i<4)special(true);else guard()
        verify(i<4?fight.charge>0:fight.guard>0,'tech '+i)
        leave()
      }
      s.growth.equip=[0,4]
      s.stage=710
      for(let i=0;i<25;i++){
        const n=regions[i].end-1
        start(n)
        verify(fight.e.lord===i && fight.e.boss,'portrait')
        tick()
        leave()
      }
      s.stage=709
      start(709)
      fight.enemy=1
      tick()
      verify(s.stage===710,'cycle finish')
      leave()
      act('echoFight')
      fight.enemy=1
      tick()
      verify(s.growth.elite===1 && s.stage===710 && !fight,'echo')
      dialog.close()
      s.guild=5;s.profile.diamonds=100
      act('guild')
      verify(s.guild===6 && roundtrip().guild===6,'guild')
      dialog.close()
      s.company.tour=12
      enterMatch()
      verify(roundtrip().company.match.level===12,'tournament league')
      retireMatch()
      dialog.close()
      const target=today()%3, books=s.growth.books[2], tickets=s.growth.tickets
      for(const path of [['11220','1122010'],['112200','1102210'],['12100','2112000']][target]){
        track(target)
        for(const a of path)bolt(Number(a))
        verify(s.growth.books[2]===books+1 && s.growth.tickets===tickets+3 && roundtrip().growth.huntDay===today(),'daily hunt')
      }
      verify(s.hunts[target]===2,'second hunt')
      const bad=roundtrip()
      bad.growth.equip=[7,0]
      try{parseSave(JSON.stringify(bad))}catch(e){if(e.message==='Invalid save')return}
      throw Error('Bad build imported')
    }""")
    assert not errors,errors
    print('Progression OK')
