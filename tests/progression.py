"""Regression tests for the long campaign and the persistent idle systems."""
from playwright.sync_api import sync_playwright
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path
from tempfile import TemporaryDirectory
from shutil import copyfile
import sys

with TemporaryDirectory() as offline, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    p = browser.new_page(viewport={'width':390,'height':691})
    errors=[]
    p.on('pageerror',lambda error: errors.append(str(error)))
    url='http://127.0.0.1:3000/'
    standalone = len(sys.argv)>1 and not sys.argv[1].startswith(('https://','http://127.0.0.1:'))
    if len(sys.argv)>1:
        if not standalone:
            url=sys.argv[1]
        else:
            p.set_default_navigation_timeout(90000)
            # Test the actual standalone file in an empty directory without network access.
            bundle=Path(offline)/"Goafk.html"
            copyfile(sys.argv[1],bundle)
            server=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=offline))
            Thread(target=server.serve_forever,daemon=True).start()
            url=f"http://127.0.0.1:{server.server_port}/Goafk.html"
            p.route("**/*",lambda route:route.continue_() if route.request.url==url else route.abort())
    p.goto(url)
    if not standalone:
        p.evaluate("""async () => {
          for(const name of ["evo0","evo1","evo2","evo3","groves","kennel","campaign-icons","chapter-gifts","battle-banner","afk-open","afk-shut","afk-loot","atlas","lords","disciplines","tide","frost","lelia","dune","relics","familiars","altar","gilt","card-back","blade","bastion","huntress","capital","spire","venues","halls","gem-cuts","titans","heirlooms","battlecourt","heroes",...Array.from({length:5},(_,i)=>"battlers"+i),...Array.from({length:9},(_,i)=>"gear-"+i)]){
            const img=new Image()
            img.src="art/"+name+".webp"
            await img.decode()
          }
        }""")
    p.set_default_timeout(9000)
    p.set_default_navigation_timeout(60000)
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
      old.company.shards[0]=60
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
    click('hero')
    click('socket:8')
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
    check('dialog.querySelectorAll(".folio .relicCard").length===9')
    check('dialog.querySelectorAll(".folio .crewMark").length===3')
    click('inspectAlly:0')
    click('inspectAlly:8')
    check('!!dialog.querySelector(".gallery .q3") && dialog.querySelectorAll(".cardAttrs b").length===3')
    click('inspectAlly:0')
    check('dialog.querySelector(".gallery strong").textContent==="Руна"')
    click('schoolDesk:0')
    click('readBook:1')
    p.evaluate('s.growth.potions=1')
    click('drill:0')
    click('inspectAlly:0')
    click('ascend:0')
    click('schoolDesk:0')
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
    check('s.growth.xp[0]===300 && s.growth.books[1]===1 && !s.growth.errand')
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
      verify(amount.units===3 && s.growth.tickets===5 && s.growth.xp[0]===300 && s.growth.potions>=amount.potions,'idle')
      verify(!collectIdle(s,180*60000).minutes,'double collection')
      const before=s.stage
      sweep(1)
      verify(s.stage===before && s.growth.tickets===0,'sweeps')
      const gems=s.profile.diamonds
      s.vault.counts.fill(100)
      claim(s.vault.epoch*3);claim(s.vault.epoch*3)
      verify(s.profile.diamonds===gems+3,'contract once')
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
      s.stage=710;s.level=125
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
      verify(s.guild===5 && roundtrip().guild===5 && dialog.querySelector('.guildRoom'),'guild')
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
    # Previously published profile, including a companion ascended past awakening.
    p.evaluate("""() => {
      const old=newGame(),c=old.company
      c.copies.length=c.bond.length=old.growth.xp.length=old.growth.drills.length=18
      delete c.shards
      c.copies[17]=7;c.team=[17];c.bond[17]=91
      old.growth.xp[17]=500;old.growth.drills[17]=[2,3,4]
      const raw=JSON.stringify(old)
      const imported=parseSave(raw)
      if(imported.company.copies.length!==46||imported.company.copies[17]!==7||
        imported.growth.drills[17][2]!==4||imported.growth.drills[44][2]!==0)throw Error('Legacy import 18')
      localStorage.setItem(saveKey,raw)
    }""")
    p.reload()
    check('s.company.shards.length===46 && s.company.bond[17]===91 && s.growth.xp[17]===500 && s.growth.xp[44]===0')
    p.evaluate("""() => {
      Object.assign(s,newGame(),{sound:false})
      s.company.seals=12
      s.bag.items.push(generateItem(40,()=>.4))
      s.bag.metal=399
      home()
    }""")
    slot=p.evaluate('s.bag.items[0].type')
    click('hero')
    click('socket:'+str(slot))
    click('trainSlot:'+str(slot))
    click('fit:0')
    check('s.bag.metal===99 && s.bag.items.length===0')
    click('remove:'+str(slot))
    check(f's.bag.items.length===1 && s.growth.slots[{slot}]===1')
    click('close')
    click('company')
    click('school:4')
    p.evaluate('window.normalDraw=drawCard;drawCard=()=>window.normalDraw(()=>0)')
    for _ in range(3):
        click('altar')
        click('invoke:1')
        click('company')
    p.evaluate('drawCard=window.normalDraw')
    check('s.company.team.length===3 && s.company.team.join()==="0,1,2"')
    who=str(p.evaluate('s.company.team[0]'))
    click('inspectAlly:'+who)
    click('shardTrade:'+who)
    check('document.querySelector(".rise").disabled')
    click('shardTrade:'+who)
    click('ascend:'+who)
    check('s.company.shards.every(n=>n===0) && s.company.seals===7 && s.company.copies[s.company.team[0]]===2')
    p.reload()
    p.evaluate("""() => {
      function assert(ok,name){if(!ok)throw Error(name)}
      const c=s.company
      assert(c.copies[c.team[0]]===2,'stored star')
      c.copies.fill(1)
      s.idle=0
      collectIdle(s,3600000)
      assert(c.shards.every((n,i)=>n===Number(c.team.includes(i))),'idle shards')
      c.team=[36,37,44]
      enterMatch()
      assert(parseSave(JSON.stringify(s)).company.match.ids[2]===44,'winter tournament')
      retireMatch()
      for(let i=0;i<46;i++){
        c.shards[i]=40
        ascend(i)
        ascend(i)
        ascend(i)
        assert(c.copies[i]===3&&c.shards[i]===0&&awakened(i),'stars '+i)
      }
      assert(new Set(allies.map(a=>a[0])).size===46,'unique heroes')
      for(let i=18;i<46;i++)for(const rank of [1,3]){
        c.team=[i];c.copies[i]=rank
        start(0)
        clearInterval(loop)
        const f=fight
        f.hp=100;f.a.health=200;f.a.attack=100
        f.enemy=8000;f.e.health=10000
        f.mark=true;f.freeze=1;f.regen=1;f.poison=3;f.burn=2;f.barrier=40;f.chain=1
        playAlly(i)
        assert(f.used.has(i)&&[f.enemy,f.hp,f.barrier,f.burn,f.freeze,f.chain].every(Number.isFinite),'cast '+i)
        const prev=f.enemy
        playAlly(i)
        assert(prev===f.enemy,'double cast '+i)
        leave()
      }
      c.team=[37,36,44]
      start(0)
      clearInterval(loop)
      fight.a.attack=100;fight.enemy=fight.e.health=10000;fight.mark=true
      s.growth.xp.fill(0)
      autoPlay(fight,false)
      assert(fight.enemy===9210&&fight.freeze===1,'ice combo '+fight.enemy)
      fight.enemy=1;tick();leave()
      assert(parseSave(JSON.stringify(s)).growth.reports[0].cards.includes(44),'legend log')
    }""")
    p.evaluate("""() => {
      Object.assign(s,newGame(),{sound:false})
      s.company.seals=10
      const old=JSON.parse(JSON.stringify(s))
      delete old.vault
      if(parseSave(JSON.stringify(old)).vault.active!==-1)throw Error('Missing vault migration')
      home()
    }""")
    click('company')
    click('altar')
    click('odds')
    check('document.querySelectorAll(".oddsRow").length===5')
    click('altar')
    p.evaluate('window.normalDraw=drawCard;drawCard=()=>window.normalDraw(()=>.5)')
    click('invoke:10')
    check('document.querySelectorAll(".drawn .pulled").length===10 && !s.company.seals')
    click('skipRite')
    check('!!document.querySelector(".instant")')
    p.reload()
    check('!s.company.copies.some(Boolean)&&s.company.shards.reduce((a,b)=>a+b)===20')
    click('hero')
    check('!dialog.querySelector("[data-a=bag],[data-a=settings]") && !!dialog.querySelector(".heroTitle")')
    click('pets')
    click('petTrain:0')
    check('s.vault.active===0 && s.vault.levels[0]===1 && s.vault.stock[2]===0')
    click('pets:15')
    click('attune:3')
    click('close')
    click('bag')
    click('supplies')
    check('dialog.querySelectorAll(".lootGrid button").length>=15')
    click('close')
    p.evaluate("""() => {
      function assert(ok,msg){if(!ok)throw Error(msg)}
      const v=s.vault,c=s.company
      c.copies.fill(1)
      for(let j=0;j<5;j++){
        c.school=j
        assert(pools(c).map(p=>p.percent).join()==='50,30,14,5,1','odds')
        for(const [k,n] of [0,.5,.8,.94,.99].entries()){
          c.seals=1
          assert(quality[drawCard(()=>n).i]===k,'grade '+k)
        }
      }
      assert(follower(s,7).force>follower(s,0).force,'rarity scaling')
      const before=v.stock[6]
      s.idle=0
      collectIdle(s,7200000)
      assert(v.stock[6]===before+2 && v.stock[2]===6 && v.stock[0]===3,'hourly pet resources')
      const gold=s.gold
      s.skills[1]=4;v.stock[0]=5;v.stock[1]=0;batchSize=1
      trainBook('skills',1)
      assert(s.skills[1]===4&&v.stock[0]===5,'requires codex')
      v.stock[1]=1;trainBook('skills',1)
      assert(s.skills[1]===5&&!v.stock[1]&&!v.stock[0]&&s.gold===gold,'books only')
      batchSize=10
      assert(bookCost('arts',0).join()==='55,3','ten levels')
      v.stock[0]=55;v.stock[1]=3
      trainBook('arts',0)
      assert(!v.stock[0]&&!v.stock[1]&&s.growth.arts[0]===10&&s.gold===gold,'bulk books')
      batchSize=1
      const oldEpoch=v.epoch
      v.counts.fill(99)
      for(let i=0;i<3;i++){claim(oldEpoch*3+i);claim(oldEpoch*3+i)}
      assert(v.stock[0]===3&&v.stock[1]===1,'all quests bonus')
      const names=jobList(v).map(r=>r[0]).join()
      const now=Date.now
      try{
        Date.now=()=>(oldEpoch+1)*period
        clock()
        assert(jobList(v).map(r=>r[0]).join()!==names && !v.taken.some(Boolean)&&!v.counts.some(Boolean),'quest change')
        claim(oldEpoch*3)
        assert(v.stock[0]===3,'expired')
      }finally{Date.now=now}
      for(let t=0;t<100;t++){
        const a=jobList({...v,epoch:t}),b=jobList({...v,epoch:t+1})
        assert(a.every((j,k)=>j!==b[k]),'repeat quest')
      }
      v.stock.fill(50000)
      c.team=[]
      for(let i=0;i<20;i++){
        for(let k=v.levels[i];k<5;k++)petTrain(i)
        petStance(i+20)
        if(v.active!==i)petEquip(i)
        start(0)
        clearInterval(loop)
        const f=fight
        f.enemy=f.e.health=100000
        f.a.attack=100
        petTurn(f)
        assert(f.enemy<100000&&f.barrier>0&&f.petLog.includes(petNames[i]),'pet turn '+i)
        const hp=f.enemy
        f.turn=1;petTurn(f)
        assert(f.enemy===hp,'pet cooldown')
        leave()
      }
      const restored=parseSave(JSON.stringify(s))
      assert(restored.vault.levels.every(n=>n===5)&&restored.vault.active===19,'pet import')
      restored.vault.stock[1]=-1
      try{parseSave(JSON.stringify(restored))}catch(e){if(e.message==='Invalid save')return}
      throw Error('Invalid resources')
    }""")
    p.evaluate('dialog.close();Object.assign(s,newGame(),{level:90,sound:false});s.talentBooks.fill(100);leave()')
    click('hero')
    click('mastery')
    click('invest:0')
    click('mastery:1')
    click('invest:1')
    check('s.mastery[1]===1 && s.talentBooks[0]===99 && unspent(s)===28')
    click('mastery:0')
    click('undoTalent:0')
    check('s.mastery[0]===1')
    click('mastery:8')
    click('libraryOf:8')
    click('collectTome:8')
    click('close')
    p.reload()
    check('s.studyPath===1 && s.mastery[1]===1')
    p.evaluate("""() => {
      const assert=(ok,msg)=>{if(!ok)throw Error(msg)}
      const old=newGame()
      old.mastery=[2,3,4];old.level=30
      delete old.talentBooks
      delete old.studyPath
      const migrated=parseSave(JSON.stringify(old))
      assert([0,8,16].map(i=>migrated.mastery[i]).join()==='2,3,4'&&unspent(migrated)===1,'migration')
      Object.assign(s,newGame(),{level:300,sound:false})
      s.talentBooks.fill(100)
      for(let b=0;b<3;b++){
        invest(8*b+7)
        assert(!s.mastery[8*b+7],'locked')
        for(const j of [0,1,2,3,3,4,4,5,6,7])invest(8*b+j)
        assert(branchTotal(b).join()==='11,25'&&s.talentBooks[b]===75,'cost')
      }
      assert(unspent(parseSave(JSON.stringify(s)))===67,'points')
      const f={a:{health:100,attack:100},e:{health:5000},hp:100,enemy:5000,turn:2,burn:0,barrier:0}
      assert(talentStrike(f,100,false)===220&&f.burn===2,'roar')
      f.turn++
      assert(talentStrike(f,100,false)>100,'hunt')
      f.hp=0;revivePhoenix(f)
      assert(f.hp===25,'phoenix')
      f.hp=0;revivePhoenix(f)
      assert(f.hp===0,'second death')
      for(let i=0;i<5;i++)invest(1)
      undoTalent(1)
      assert(branchTotal(0).join()==='16,39','increasing costs')
      clearBranch(0)
      assert(unspent(s)===78&&s.talentBooks.join()==='100,75,75','refund')
      s.idle=0;s.studyPath=2;collectIdle(s,120*60000)
      assert(s.talentBooks.join()==='100,75,76','AFK book')
      s.stage=9;victory(s,9,0);victory(s,9,0)
      assert(s.talentBooks.join()==='102,77,78','boss books')
      s.mastery[8]=0
      try{parseSave(JSON.stringify(s))}catch(e){if(e.message==='Invalid save')return}
      throw Error('Orphan talent accepted')
    }""")
    # City navigation, spending, migration and tower combat.
    p.evaluate('dialog.close();Object.assign(s,newGame(),{sound:false});leave()')
    # Chapter VII on the mobile home screen.
    p.evaluate('s.level=35;s.stage=regions[6].start+3;leave()')
    check('document.querySelectorAll(".shortcuts .campaignIcon").length===5')
    check('$(".chapterPath b").textContent==="Этап 4 / 17" && $(".battleBanner").getBoundingClientRect().right<=$(".chest").getBoundingClientRect().left')
    click('story')
    check('dialog.querySelectorAll(".stageGrid button").length===17 && dialog.querySelectorAll(".stageGrid button:enabled").length===4')
    click('node:2')
    check('dialog.querySelector("button.primary").dataset.a==="start:"+(s.stage-1)')
    click('close')
    p.evaluate('s.level=1;s.stage=0;leave()')
    check('!document.querySelector("nav [data-a=quests]")')
    p.locator('.shortcuts [data-a=quests]').click()
    check('document.querySelectorAll(".job").length===3')
    click('close')
    click('city')
    # Roofs, façades and signs all lead to the same actions; streets remain empty.
    check("""() => {
      const map=document.querySelector('.cityMap').getBoundingClientRect()
      const at=(x,y)=>document.elementFromPoint(map.x+x*map.width/660,map.y+y*map.height/990)
        ?.closest('.cityPin')?.dataset.a
      const points=[[332,52,'tower'],[138,272,'altar'],[539,244,'venue:3'],
        [333,504,'venue:4'],[103,545,'venue:0'],[543,613,'venue:1'],
        [190,786,'venue:2'],[587,924,'venue:5'],[331,365],[331,625],[75,510,'venue:0']]
      return points.every(([x,y,a])=>at(x,y)===a) &&
        [...document.querySelectorAll('.cityPin span')].every(label=>{
          const r=label.getBoundingClientRect()
          return label.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        })
    }""")
    check('document.querySelectorAll(".cityPin").length===8')
    click('venue:0')
    click('patron:2')
    click('city')
    click('tower')
    p.evaluate('s.forge=500')
    click('climb')
    p.evaluate('clearInterval(loop);while(fight)tick()')
    check('s.stage===0&&s.capital.floor===1&&s.capital.progress===1&&s.capital.marks===8')
    click('towerClaim')
    p.reload()
    p.evaluate("""() => {
      const assert=(ok,msg)=>{if(!ok)throw Error(msg)}
      const c=s.capital,old=newGame()
      delete old.capital
      assert(parseSave(JSON.stringify(old)).capital.floor===0,'migration')
      tower();towerClaim()
      assert(c.floor===1&&c.marks===13,'daily tower claim')
      const next=JSON.stringify(towerEnemy())
      climb();clearInterval(loop);finish(false)
      assert(!fight&&c.floor===1&&next===JSON.stringify(towerEnemy()),'retry')
      c.floor=9
      const boss=towerEnemy(),id=boss.banned*9
      assert(boss.boss&&boss.lord===0,'boss')
      s.company.copies[id]=1;s.company.team=[id];climb()
      assert(!fight,'school ban')
      towerBench();climb();clearInterval(loop);finish(true)
      assert(s.stage===0&&c.floor===10&&s.company.seals===3&&c.progress===2,'first boss')
      c.floor=49;climb();clearInterval(loop);finish(true)
      assert(towerEnemy().zone===1&&c.progress===3,'district')
      patron(2)
      assert(c.completed===1&&!c.patron&&s.company.seals===5,'contract')
      s.gold=10000;s.bag.metal=100
      buildDistrict(3);transcribe(1)
      assert(s.talentBooks.join()==='1,5,3'&&s.gold===8250&&s.bag.metal===70,'academy')
      s.vault.stock[3]=1;smelt(0);smelt(0)
      assert(!s.vault.stock[3]&&s.bag.metal===80,'smelting')
      const food=s.vault.stock[2]
      buyCity(today()*20);buyCity(today()*20)
      assert(s.vault.stock[2]===food+12&&s.gold===7600,'daily stock')
      const marks=c.marks,stock=s.vault.stock[0]
      buyCity(today()*20+8)
      assert(c.marks===marks-40&&s.vault.stock[0]===stock+5,'tower shop')
      takeGift();takeGift()
      assert(c.visits===1&&s.vault.stock[2]===food+18,'calendar')
      takeLetter();takeLetter()
      assert(c.mail===2&&s.company.seals===8,'post')
      const snapshot=parseSave(JSON.stringify(s))
      assert(snapshot.capital.seed===c.seed&&snapshot.capital.sold[0]===1&&snapshot.capital.floor===50,'export')
      snapshot.capital.marks=-1
      try{parseSave(JSON.stringify(snapshot))}catch(e){if(e.message==='Invalid save')return}
      throw Error('Invalid tower marks accepted')
    }""")
    # Socket thresholds, typed inventory, preservation, fusion and combat effects.
    p.evaluate("""() => {
      dialog.close()
      Object.assign(s,newGame(),{level:49,sound:false,gold:10000})
      leave()
      s.jewels.bag[0]=4;s.jewels.bag[10]=3
      jewelSwap(0,0)
      if(s.jewels.bag[0]!==4)throw Error('locked socket')
      s.level=50;jewelSwap(0,10)
      if(s.jewels.slots[0])throw Error('wrong kind')
    }""")
    click('hero')
    click('socket:0')
    check('dialog.querySelectorAll(".nests button:disabled").length===2')
    click('jewelPick:0')
    click('jewelFit:0')
    check('s.jewels.slots[0]===1&&s.jewels.bag[0]===3')
    click('close')
    click('bag')
    click('forge')
    click('jewelForge')
    check("""() => {
      const icons=document.createElement("div")
      icons.innerHTML=jewelTypes.map((_,i)=>jewelScale.slice(1).map((_,k)=>jewelIcon(i,k+1)).join("")).join("")
      dialog.append(icons)
      const cuts=new Set([...icons.querySelectorAll(".jewel")].map(el=>getComputedStyle(el).backgroundPosition))
      icons.remove()
      return cuts.size===90
    }""")
    click('fuseJewel:0')
    check('s.jewels.bag[0]===0&&s.jewels.bag[1]===1&&s.gold===0&&s.jewels.slots[0]===1')
    p.reload()
    p.evaluate("""() => {
      const verify=(ok,msg)=>{if(!ok)throw Error(msg)}
      const j=s.jewels
      verify(j.slots[0]===1&&j.bag[1]===1,'restore')
      jewelSwap(0,1);verify(j.bag[0]===1&&j.slots[0]===2,'replace')
      jewelSwap(0,null);verify(!j.slots[0]&&j.bag[1]===1,'remove')
      for(const level of [49,50,99,100,149,150]){
        s.level=level
        verify(socketLevels.filter((_,k)=>socketOpen(s,0,k)).length===Math.floor(level/50),'threshold')
      }
      const fields=['attack','crit','critical','health','crit','health','block','block','attack']
      for(let i=0;i<9;i++){
        const a=stats(s),id=i*10+9
        j.bag[id]=3
        for(let k=0;k<3;k++)jewelSwap(i*3+k,id)
        const b=stats(s)
        verify(b[fields[i]]>a[fields[i]]&&b.power>a.power,'stat '+i)
      }
      verify(parseSave(JSON.stringify(s)).jewels.slots.every(l=>l===10),'all sockets')
      const bad=JSON.parse(JSON.stringify(s));bad.level=149
      let rejected=false
      try{parseSave(JSON.stringify(bad))}catch(e){rejected=e.message==='Invalid save'}
      verify(rejected,'locked import')
      j.bag[8]=3;s.gold=49999;fuseJewel(8)
      verify(j.bag[8]===3&&s.gold===49999,'short gold')
      s.gold=50000;fuseJewel(8)
      verify(s.gold===0&&j.bag[9]===1&&!j.bag[8],'top cost')
      j.bag[9]=3;s.gold=100000;fuseJewel(9)
      verify(j.bag[9]===3&&s.gold===100000,'max level')
      const old=newGame();delete old.jewels
      const t=parseSave(JSON.stringify(old))
      t.idle=0;t.stage=regions[8].end-1
      verify(!idleReward(t,480*60000).jewels.drops.length,'before X')
      recordJewelWindow(t,120*60000);t.stage++
      verify(collectIdle(t,179*60000).jewels.drops.length===0,'no retroactive')
      const preview=idleReward(t,180*60000).jewels.drops
      verify(preview.length===1&&preview[0]%10===0,'chapter X')
      const backup=parseSave(JSON.stringify(t))
      verify(collectIdle(t,180*60000).jewels.drops.join()===preview.join()&&t.jewels.bag[preview[0]]===1,'stable')
      verify(!collectIdle(t,180*60000).jewels.drops.length,'duplicate')
      collectIdle(t,600*60000);collectIdle(backup,600*60000)
      verify(t.jewels.bag.join()===backup.jewels.bag.join(),'split')
      for(const [chapter,min,max,lo,hi] of [[11,1,1,1,2],[12,1,2,1,2],[25,3,8,4,9]]){
        t.stage=regions[chapter-1].start
        const drops=jewelLoot(t,60).drops
        verify(drops.length>=lo&&drops.length<=hi&&drops.every(id=>id%10+1>=min&&id%10+1<=max),'rate '+chapter)
      }
      t.stage=cycleSize
      verify(jewelChapter(t)===25,'cycle')
      verify(idleReward(t,1500*60000).jewels.drops.join()===jewelLoot(t,480).drops.join(),'cap')
    }""")
    p.evaluate("""() => {
      const verify=(ok,msg)=>{if(!ok)throw Error(msg)}
      verify(itemSets.length===42 && [8,19,30,41].map(i=>itemSets[i].star).join()==='5,10,10,10','stars')
      const sprites=new Set()
      for(let r=0;r<=lastRank;r++){
        for(let i=0;i<9;i++)sprites.add(art(makeGear(r,i)))
        if(r===lastRank)break
        const safe={...makeGear(r,1),pinned:true}
        const wrong=makeGear(r+1,2)
        const worn=makeGear(r,3)
        s.bag.equipped[3]=worn
        s.bag.items=[safe,wrong,...[1,2,8].map(i=>makeGear(r,i,()=>.999))]
        gearForge(r)
        verify(ingredients.length===3&&ingredients.every(it=>it.set===r&&!it.pinned),'selection')
        const valid=[...ingredients]
        for(const invalid of [safe,wrong,worn,valid[1]]){
          ingredients[0]=invalid
          craft()
          verify(s.bag.items.length===5,'invalid merge')
        }
        ingredients=valid
        craft()
        craft()
        const out=s.bag.items.at(-1)
        verify(s.bag.items.length===3&&s.bag.items[0]===safe&&s.bag.items[1]===wrong,'protected')
        verify(out.set===r+1&&isValidItem(out)&&out.rolls.every(n=>n>itemSets[r].max),'upgrade '+r)
        verify(s.collection.includes(out.set*9+out.type),'collection')
      }
      verify(sprites.size===378&&!forgeable(makeGear(lastRank,0)),'art or cap')
      const old=newGame()
      delete old.gearVersion
      old.collection=Array.from({length:72},(_,i)=>i)
      old.bag.items=[{set:7,type:1,rarity:7,rolls:[400,399,385,370],pinned:true}]
      const migrated=parseSave(JSON.stringify(old)),it=migrated.bag.items[0]
      verify(it.pinned&&it.rolls[0]>=1040&&trophies(migrated)>=8&&isValidItem(it),'legacy')
      verify(parseSave(JSON.stringify(migrated)).bag.items[0].set===it.set,'reload')
      const full=newGame()
      full.bag.items=Array.from({length:inventoryCapacity},()=>makeGear(0,0))
      const metal=full.bag.metal
      verify(loot(full)===null&&full.bag.metal>metal,'overflow')
      let previous=-1
      for(let n=0;n<cycleSize*2;n++){
        const odds=gearOdds(n)
        verify(Math.abs(odds.reduce((v,[,p])=>v+p,0)-100)<1e-6,'odds')
        if(locate(n).boss)continue
        const mean=odds.reduce((v,[r,p])=>v+r*p,0)
        verify(mean>=previous,'loot curve')
        previous=mean
      }
      album(41)
      verify(dialog.querySelectorAll('.collection .item-art').length===9&&dialog.scrollWidth<=dialog.clientWidth,'album')
    }""")
    p.evaluate("""() => {
      const verify=(ok,msg)=>{if(!ok)throw Error(msg)}
      const old=newGame(),c=old.company
      c.school=4
      for(const row of [c.copies,c.bond,c.shards,old.growth.xp,old.growth.drills])row.length=45
      c.copies[44]=3;c.shards[44]=27;c.team=[44];old.growth.xp[44]=600
      for(const t of [parseSave(JSON.stringify(old)),migrate(old)]){
        verify(t.company.shards.length===46&&t.company.shards[44]===27&&!t.company.shards[45],'legacy shards')
        verify(t.growth.xp[44]===600&&t.growth.drills[45].join()==='0,0,0','legacy progress')
      }
      Object.assign(s,newGame(),{auto:false,sound:false})
      s.company.school=4
      const pool=pools(s.company)[3]
      verify(pool.ids.join()==='8,12,19,33,43,45'&&pool.percent===5,'S pool')
      const drawLelia=()=>{const rolls=[.96,.96,0];return drawCard(()=>rolls.shift()).i}
      verify(drawLelia()===45&&s.company.team.includes(45),'summon')
      verify(towerBlocked({banned:4}).includes(45),'tower')
      s.company.copies[36]=s.company.copies[37]=1
      verify(drawLelia()===45&&s.company.shards[45]===10,'duplicate')
      for(const rank of [1,3]){
        s.company.copies[45]=rank
        start(0);clearInterval(loop)
        const f=fight
        f.enemy=f.e.health=50000;f.a.attack=100;f.a.crit=0;f.e.attack=10;f.hp=1000
        autoPlay(f,false)
        verify(f.blizzard.cold===1&&f.enemy===49860,'storm')
        tick()
        const hp=f.hp
        verify(f.blizzard.cold===2,'second charge')
        tick()
        verify(f.blizzard.cold===3&&f.hp===hp,'freeze')
        const before=f.enemy
        tick()
        verify(!f.blizzard&&before-f.enemy===(rank===3?380:280),'shatter '+(before-f.enemy))
        leave()
      }
      company()
      school(4)
      verify(dialog.querySelectorAll('.folio').length===10,'winter roster')
    }""")
    click('inspectAlly:45')
    check('dialog.querySelector(".gallery .q3 .lelia") && dialog.innerText.includes("Сердце метели")')
    click('inspectAlly:36')
    click('inspectAlly:45')
    click('schoolDesk:45')
    check('dialog.innerText.includes("Лёлия")')
    # League, daily rift, migration and all 46 personal relics.
    p.evaluate("""() => {
      const old=newGame()
      delete old.war
      Object.assign(s,parseSave(JSON.stringify(old)))
      s.company.copies[45]=1
      dialog.close()
      home()
    }""")
    click('realm')
    click('warHall')
    click('warSet:1')
    click('warPick:0')
    click('warSwap:45')
    check('s.war.sets[1][0]===45 && new Set(s.war.sets[1]).size===5 && s.war.sets[0][0]!==45')
    click('warStart:0')
    click('warTarget:1')
    click('warHold:0')
    click('warStep')
    check('s.war.battle.turn===1 && s.war.battle.hold[0] && s.war.battle.target===1')
    click('close')
    click('realm')
    click('warHall')
    click('warAuto')
    p.wait_for_function('!s.war.battle', timeout=45000)
    click('warHall')
    click('worldBoss')
    click('raidBook')
    check('dialog.querySelectorAll(".raidEntry").length===7')
    click('worldBoss')
    click('warStart:1')
    click('warStep')
    p.evaluate("""() => {
      const verify=(ok,msg)=>{if(!ok)throw Error(msg)}
      const roundtrip=()=>parseSave(JSON.stringify(s))
      const w=s.war
      w.battle=roundtrip().war.battle
      const first=w.battle
      while(!warRound(first)){}
      warResult(first)
      const reward=w.dust
      warResult(first)
      verify(w.dust===reward&&w.cores>=1&&w.day.total===warTotal(first),'boss rewards')
      for(let j=0;j<2;j++){warStart(1);warResult(w.battle)}
      warStart(1)
      verify(!w.battle&&w.day.tries===3&&w.dust===reward,'attempt cap')
      w.day.date=today()-1;resetRaid()
      verify(!w.day.total&&!w.day.tries,'daily reset')
      for(let id=0;id<7;id++){
        w.day.date=today()+((id+7-today()%7)%7);w.day.tries=0
        warStart(1)
        const b=w.battle
        verify(b.boss===id,'schedule')
        while(!warRound(b))roundtrip()
        verify(b.turn>4&&warTotal(b)>500,'raid '+id)
        warResult(b)
      }
      w.day=warDay()
      s.company.copies.fill(1)
      verify(new Set(signatures.map(row=>row[0])).size===46,'unique heirlooms')
      w.dust=8;w.cores=0;forgeHeir(45);forgeHeir(45)
      verify(w.levels[45]===1&&w.dust===0,'forge price')
      w.dust=10000;forgeHeir(45);forgeHeir(45)
      verify(w.levels[45]===2,'core required')
      w.cores=1;forgeHeir(45)
      verify(roundtrip().war.levels[45]===3&&w.cores===0,'forge save')
      for(let i=0;i<46;i++){
        w.levels[i]=1
        const hero={a:{health:1000,attack:100},hp:500,barrier:0,chain:0,charge:5,burn:0,freeze:0,regen:0}
        verify(heroHeir(hero,i)===6,'campaign '+i)
        const b={boss:-1,us:[warUnit(i)],foes:warEnemies(7),hold:[true],log:[],target:-1}
        b.us[0].energy=100;b.us[0].hp=70
        warMove(b,true,0)
        verify(b.us[0].casts===0,'hold')
        b.hold[0]=false
        warMove(b,true,0)
        verify(b.us[0].casts===1&&b.us.concat(b.foes).every(u=>Number.isFinite(u.hp)&&u.hp>=0&&u.hp<=u.max),'signature '+i)
      }
      w.sets[0]=[1,3,45,2,5];w.slot=0;w.stage=0
      warStart(0)
      const b=w.battle
      while(!warRound(b)){}
      warResult(b)
      verify(w.stage===1&&s.growth.xp[45]===0 && (s.growth.potions||s.growth.essence),'league victory')
      const broken=roundtrip()
      broken.war.sets[0][0]=3
      let rejected=false
      try{parseSave(JSON.stringify(broken))}catch(e){rejected=true}
      verify(rejected,'duplicate in rank')
    }""")
    click('heirloom:45')
    check('dialog.innerText.includes("Сердце вечной мерзлоты")')
    # An old cosmetic override must not affect equipment or either portrait.
    p.evaluate("""() => {
      const verify=(ok,msg)=>{if(!ok)throw Error(msg)}
      const old=newGame()
      old.bag.equipped=itemTypes.map((_,i)=>makeGear(20,i))
      old.bag.equipped.forEach(it=>discover(old,it))
      old.look={hidden:true,locked:Array(9).fill(20)}
      const power=stats(old).power
      for(const loaded of [parseSave(JSON.stringify(old)),migrate(old)]){
        verify(!("look" in loaded)&&stats(loaded).power===power,"legacy appearance")
        verify(loaded.bag.equipped.every(it=>it.set===20),"equipment")
      }
      Object.assign(s,old)
      const positions=new Set()
      for(const gender of ["male","female"]){
        s.profile.gender=gender
        hero()
        const doll=dialog.querySelector(".doll")
        positions.add(getComputedStyle(doll).backgroundPosition)
        verify(getComputedStyle(doll).backgroundImage.includes("url("),"portrait")
        verify(!dialog.querySelector(".outfit,[data-a=dressing]"),"no dressing room")
        verify(doll.querySelectorAll("[data-a^='socket:']").length===9&&doll.querySelector(".familiar"),"slots")
      }
      verify(positions.size===2,"distinct portraits")
      verify(new Set(allies.map((_,i)=>miniature(i))).size===46,'sprites')
      s.company.copies.fill(1)
      s.war.sets[0]=[1,3,45,2,5]
      warStart(0)
      const b=s.war.battle
      b.us[2].energy=100;b.foes[0].dot=5;b.foes[0].ticks=2
      const sim=structuredClone(b),frames=[]
      warRound(sim,frames)
      verify(frames.some(f=>f.ultimate&&f.actor===2)&&frames.some(f=>f.tick),'timeline')
      verify(sim.foes.reduce((v,u)=>v+u.taken,0)===warTotal(sim),'damage report')
      verify(parseSave(JSON.stringify(s)).war.battle.us[0].taken===0,'round trip')
      verify(dialog.querySelectorAll('.court .combatant').length===10,'formation')
    }""")
    click('warStep')
    click('pauseVolley')
    check('volley.paused')
    click('skipVolley')
    check('!volley&&s.war.battle.turn===1&&dialog.querySelector(".frozen")!==null')
    click('warExit')
    click('warRetreat')
    check('dialog.querySelectorAll(".scoreTable").length===2')
    p.evaluate("""() => {
      dialog.close()
      Object.assign(s,newGame())
      s.gold=10000;s.bag.metal=500;s.idle=Date.now()-481*60000
      s.chest.seed=1
      home()
      const old=JSON.parse(JSON.stringify(s))
      delete old.chest
      if(chestLimit(parseSave(JSON.stringify(old)))!==480)throw Error('Legacy chest')
      if(document.querySelectorAll('[data-a="idle"]').length!==1)throw Error('Duplicate chest')
    }""")
    click('idle')
    check('document.querySelector("#afkPercent").textContent==="Полон" && dialog.scrollWidth<=dialog.clientWidth')
    click('chestLog')
    check('dialog.querySelectorAll("tbody tr").length===8')
    click('idle')
    check('!dialog.querySelector("[data-a=chestWorkshop]")')
    p.evaluate('window.preview=idleReward(s)')
    click('collect')
    click('idle')
    check('idleReward(s).minutes===0 && s.gold===10000+preview.gold && s.bag.metal===500+preview.metal')
    check('s.war.dust===preview.rare.dust && s.chest.seed===preview.rare.seed && s.growth.books[1]===1+preview.rare.books')
    check('chestLimit(parseSave(JSON.stringify(s)))===480 && idleReward(s,s.idle+600*60000).minutes===480')
    check('document.querySelector("[data-a=collect]").disabled')
    # Sanctuary. Exercise legacy import, families, upgrades and one-time rewards.
    p.evaluate("""() => {
      const verify=(ok,msg)=>{if(!ok)throw Error(msg)}
      dialog.close();Object.assign(s,newGame(),{level:160,sound:false});leave()
      const v=s.vault,d=den()
      v.levels.fill(49);v.stock.fill(5000);v.active=0
      const old=JSON.parse(JSON.stringify(s));delete old.vault.den
      verify(parseSave(JSON.stringify(old)).vault.levels[0]===49,'migration')
      petTrain(0);verify(v.levels[0]===49,'requires hearts')
      d.stock.fill(200);petTrain(0,10)
      verify(v.levels[0]===50&&d.stock[1]===198,'evolution')
      animal(0).shards=10;wildActions.raise(0)
      verify(animal(0).rank===1&&animal(0).shards===5,'rank')
      growTree(0,1);verify(animal(0).tree[1]===0,'tree order')
      growTree(0,0);growTree(0,1);wildActions.learn(0,2)
      verify(animal(0).tree[1]===1&&animal(0).skills[2]===1,'skills')
      d.bag[0]=3;consumeKit(0,0,true);swapGear(0,0,3)
      verify(!d.bag[0]&&!d.bag[3]&&animal(0).gear[0]===3,'merge')
      assignPet(0,1,10);assignPet(0,2,15);wildActions.remember(0,0)
      verify(packLinks(packIds(s)).join()==='0,5','links')
      incubate(0,0,0,1);hatch(0);verify(d.nests[0]&&!d.eggs[0],'early egg')
      sendBeasts(0,0,0,0,1,2,3);arrive(0)
      verify(d.trip&&parseSave(JSON.stringify(s)).vault.den.trip.ids.join()==='1,2,3','trip')
      assignPet(0,1,1);verify(d.support[0]===10,'busy')
      d.nests[0].roll=9999;d.nests[0].end=0;hatch(0);hatch(0)
      verify(animal(0).shards===10&&!d.nests[0],'egg once')
      d.trip.roll=0;d.trip.end=0;arrive(0);arrive(0)
      verify(d.marks[0]===1&&d.runs===1&&d.log,'settle')
      const stageBefore=s.stage
      wildActions.challenge(0);clearInterval(loop);fight.enemy=1;tick()
      verify(!fight&&d.wins[0]===1&&!d.marks[0]&&s.stage===stageBefore,'primal')
      d.support=[-1,-1]
      for(let i=0;i<20;i++){
        v.active=i;start(0);clearInterval(loop)
        const f=fight;f.enemy=f.e.health=1e8
        for(let turn=0;turn<8;turn++){f.turn=turn;petTurn(f)}
        verify(f.pack.casts>=1&&Number.isFinite(f.enemy),'finisher '+i)
        leave()
      }
      verify(parseSave(JSON.stringify(s)).vault.den.wins[0]===1,'den import')
      d.bag[0]=-1
      try{parseSave(JSON.stringify(s))}catch(e){return}
      throw Error('invalid kit')
    }""")
    if standalone:
        server.shutdown()
        server.server_close()
    assert not errors,errors
    print('Progression OK')
