"""Run with python tests/smoke.py against the local server on port 3000."""
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    p = browser.new_page(viewport={'width':390,'height':844})
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.set_default_timeout(8000)
    p.set_default_navigation_timeout(30000)
    from pathlib import Path
    import sys
    if len(sys.argv)>1:
        p.route('**/*',lambda route:route.fulfill(path=sys.argv[1],content_type='text/html') if route.request.resource_type=='document' else route.abort())
    p.goto('http://127.0.0.1:3000/')
    def click(a):
        if a in ('arena','journey','north') and not p.locator('dialog').is_visible():
            click('realm')
        parent = 'dialog ' if p.locator('dialog').is_visible() else ''
        p.locator(f'{parent}[data-a="{a}"]').first.click()
    def check(code):
        assert p.evaluate(code), (code, errors)
    click('map')
    click('select:1')
    click('return')
    # Route commitment, rest, cash-out and defeat must not advance campaign.
    click('journey')
    click('begin')
    p.evaluate('s.auto=true;s.trip.seed=0;save()')
    check('parseSave(JSON.stringify(s)).trip.seed===0')
    click('route:0')
    click('leave')
    p.reload()
    click('journey')
    click('march')
    p.evaluate('while(fight)tick()')
    check('s.trip.step===1&&s.trip.vitality<1000&&s.stage===0')
    click('bless:1')
    check('journeyStats(s.trip).attack>stats(s).attack')
    click('bank')
    check('s.trip===null&&s.gold===163&&s.bag.metal===25')
    click('close')
    click('journey')
    click('begin')
    click('route:1')
    p.evaluate('fight.hp=1;tick()')
    check('!s.trip&&s.gold===163&&s.bag.metal===25')
    click('close')
    p.evaluate("""() => {
        s.skills=[8,8,2]
        beginJourney()
        for(let i=0;i<3;i++){
            march(1)
            while(fight)tick()
            if(i<2)bless(2)
        }
        bank()
    }""")
    check('s.trips===1&&!s.trip&&s.stage===0&&s.profile.diamonds===14&&s.gold===421')
    p.evaluate("localStorage.clear()")
    p.reload()
    click('quests')
    click('claim:0')
    click('close')
    click('skills')
    click('learn:0')
    click('close')
    click('battle')
    click('pause')
    check('fight.paused')
    click('speed')
    click('auto')
    click('pause')
    p.wait_for_selector('.result',timeout=9000)
    check('s.stage===1&&s.level===2')
    click('resultBag')
    click('item:0')
    check('document.querySelector("dialog .item-art").naturalWidth>0')
    click('equip:0')
    click('close')
    p.reload()
    check('s.level===2 && s.bag.equipped.filter(Boolean).length===1 && s.skills[0]===1')
    click('hero')
    click('close')
    click('arena')
    click('duel')
    click('leave')
    click('settings')
    p.fill('input','Ветер <i>')
    p.select_option('select','female')
    p.click('form button')
    check("s.profile.nickname==='Ветер <i>'&&s.profile.gender==='female'")
    p.evaluate('s.idle-=60000*500')
    click('idle')
    check('idleReward(s).minutes===480')
    click('collect')
    check('idleReward(s).minutes===0')
    p.evaluate("""localStorage.clear();
        localStorage.setItem(playerSettingsKey,JSON.stringify({nickname:'Старый',diamonds:42,gender:'female'}));
        localStorage.setItem(inventorySaveKey,JSON.stringify({metal:99,items:[generateItem(1),{type:9}],equipped:[]}))""")
    p.reload()
    check("s.profile.nickname==='Старый'&&s.profile.diamonds===42&&s.bag.metal===99&&s.bag.items.length===1")
    click('settings')
    with p.expect_download() as downloaded:
        click('download')
    backup = downloaded.value.path().read_bytes()
    p.set_input_files('#loadFile',{'name':'bad.json','mimeType':'application/json','buffer':b'{}'})
    p.wait_for_selector('#warning')
    click('close')
    click('bag')
    click('scrap')
    click('confirmScrap')
    click('forge')
    click('upgrade')
    check('s.forge===1')
    click('close')
    click('settings')
    p.set_input_files('#loadFile',{'name':'backup.json','mimeType':'application/json','buffer':backup})
    p.wait_for_selector('[data-a=restore]')
    click('restore')
    check('s.forge===0&&s.bag.items.length===1')
    p.evaluate("""() => {
        Object.assign(s,newGame(),{auto:true,sound:false,forge:0});
        Math.random=()=>.44;
        for(let i=0;i<27;i++){
            start(i);
            while(!fight.done)tick();
            if(s.stage!==i+1)throw Error('Defeat at '+i);
            leave();
            act('best',0);dialog.close()
            if(i%2===0){act('learn',0);dialog.close()}
        }
        if(s.level!==23||s.xp!==442)throw Error('Campaign XP');
        for(let i=1;i<=8;i++){
            start(0,i);
            while(!fight.done)tick();
            if(s.arena!==i)throw Error('Arena '+i);
            leave();
        }
    }""")
    check('s.stage===27&&s.arena===8&&s.bag.items.length===25&&s.bag.metal>0')
    check('s.kills.every(n=>n>0)&&s.level>23')
    check('parseSave(JSON.stringify(s)).kills.every(n=>n>0)')
    check('battleXP(s,0)===34&&needed(2)===124')
    p.evaluate("""() => {
        localStorage.clear()
        const old=newGame()
        delete old.progression
        old.level=10
        old.xp=50
        old.bag.metal=3000
        localStorage.setItem(saveKey,JSON.stringify(old))
    }""")
    p.reload()
    check('s.level===10&&s.xp===needed(10)/2')
    click('hero')
    click('mastery')
    click('invest:0')
    check('s.mastery[0]===1&&unspent(s)===2')
    click('respec')
    check('unspent(s)===3')
    click('close')
    click('bag')
    click('filters')
    click('filter:3')
    click('album')
    click('album:0')
    click('pattern:8')
    click('craft:8')
    click('pin:0')
    check('parseSave(JSON.stringify(s)).bag.items[0].pinned')
    click('bag')
    click('scrap')
    click('confirmScrap')
    check('s.bag.items.length===1&&s.filter===3&&s.bag.metal===2850')
    click('close')
    p.evaluate("""() => {
       for(let i=0;i<8;i++)craft(i)
       dialog.close()
       const sample=newGame()
       sample.filter=4
       sample.bag.equipped[3]=generateItem(40,()=>.4)
       Math.random=()=>.4
       if(loot(sample)!==null||sample.bag.metal===0)throw Error('Filter')
       sample.bag.equipped[3]=null
       if(!loot(sample))throw Error('Upgrade')
    }""")
    check('trophies(s)===1&&s.collection.length===9&&stats(s).attack>stats({...s,collection:[]}).attack')
    click('map')
    click('journal:0')
    check('document.querySelectorAll("dialog .foe").length===6')
    click('close')
    p.evaluate('Object.assign(s,newGame());home()')
    click('north')
    click('rebuild:0')
    check('s.gold===40 && s.north.ranks[0]===1 && goldPerMinute(s)===3')
    click('north:1')
    assert p.locator('[data-a="rebuild:1"]').count()==0
    p.evaluate('s.stage=9;s.gold=100000;s.bag.metal=5000')
    click('north:1')
    click('rebuild:1')
    p.evaluate('s.idle=Date.now()-600000')
    click('assign:1')
    check('s.gold===99840 && s.north.duty===1 && s.bag.metal===4995')
    p.reload()
    check('s.north.ranks.join() === "1,1,0" && s.north.duty===1')
    p.evaluate("""() => {
      s.idle=0
      collectIdle(s,9*60000)
      if(s.north.ore!==9 || collectIdle(s,10*60000).metal!==1) throw Error('Ore')
      if(collectIdle(s,10*60000).metal) throw Error('Duplicate')
      const old = {...s}
      delete old.north
      if(parseSave(JSON.stringify(old)).north.ranks.some(Boolean)) throw Error('Migration')
      for(let i=0;i<3;i++) for(let j=0;j<6;j++) rebuild(i)
      const copy=parseSave(JSON.stringify(s))
      if(copy.north.ranks.join()!=='5,5,5') throw Error('Cap')
      if(idleReward({...copy,idle:0},600*60000).metal!==240) throw Error('Limit')
      copy.north.ranks[2]=6
      try { parseSave(JSON.stringify(copy)) } catch { return }
      throw Error('Invalid rank')
    }""")
    click('assign:2')
    check('s.north.duty===2 && idleReward({...s,idle:0},60000).xp===7')
    click('close')
    p.evaluate('Object.assign(s,newGame());home()')
    click('company')
    for _ in range(3):
        click('summon')
    click('close')
    p.reload()
    check('s.company.copies.filter(Boolean).length===3 && s.company.team.length===2')
    check('parseSave(JSON.stringify(s)).company.team.length===2')
    p.evaluate("""() => {
      const old = {...s}
      delete old.company
      if(parseSave(JSON.stringify(old)).company.seals!==3) throw Error('Legacy cards')
      s.idle=0
      collectIdle(s,119*60000)
      if(s.company.seals || collectIdle(s,120*60000).seals!==1) throw Error('Seal')
      grantSeals(s.company,100)
      for(let j=0;j<24;j++) summon()
      if(s.company.copies.some(n=>n!==3) || s.company.seals) throw Error('Pool')
      const setup = (...team) => {
        s.auto=false
        s.company.team=team
        start(0)
        clearInterval(loop)
        fight.enemy=fight.e.health=10000
        fight.a.attack=100
        fight.a.crit=0
        fight.e.attack=10
        fight.hp=fight.a.health=200
      }
      setup(0,3)
      playAlly(0);playAlly(3);playAlly(3)
      if(fight.enemy!==9550 || !fight.mark) throw Error('Mark')
      setup(1,2)
      playAlly(2);playAlly(1);tick()
      if(fight.barrier!==60 || fight.hp!==200 || fight.enemy!==9890) throw Error('Reflect')
      setup(5,6)
      s.auto=true;tick()
      if(fight.enemy!==9340 || fight.freeze!==1 || fight.hp!==200) throw Error('Ice')
      setup(7,8)
      playAlly(7);playAlly(8)
      if(fight.hp!==100 || fight.barrier!==100) throw Error('Blood')
      fight.e.attack=900;tick()
      if(fight.hp!==50 || fight.used.has(8) || !fight.used.has(7)) throw Error('Revive')
      setup(4)
      fight.enemy=2000
      playAlly(4)
      if(!fight.done || fight.enemy) throw Error('Execute')
      leave()
    }""")
    p.evaluate('Object.assign(s,newGame());home()')
    check('document.querySelectorAll("nav button").length===6')
    click('realm')
    click('hunts')
    click('track:0')
    click('bolt:1')
    p.reload()
    check('parseSave(JSON.stringify(s)).trailRun.history==="1"')
    click('realm')
    click('hunts')
    for action in "1220":
        click("bolt:"+action)
    check('s.hunts[0]===1 && s.company.seals===4 && s.profile.diamonds===10')
    p.evaluate("""() => {
      const paths=[['11220','1122010','1021100'],['112200','1102210','21102100'],['12100','2112000','12021120']]
      for(let i=0;i<3;i++)for(let level=0;level<3;level++){
        if(i===0 && !level)continue
        track(i)
        for(const a of paths[i][level])bolt(Number(a))
        if(s.hunts[i]!==level+1)throw Error('Hunt '+i+' '+level)
      }
      track(2)
      for(const a of paths[2][2])bolt(Number(a))
      if(s.profile.diamonds!==90)throw Error('Repeated trophy')
      track(0)
      for(const a of '0000')bolt(Number(a))
      if(s.trailRun || s.profile.diamonds!==90)throw Error('Hunt loss')
      badge(1)
      if(parseSave(JSON.stringify(s)).badge!==1)throw Error('Badge')
    }""")
    assert not errors,errors
    print('OK')
