"""Run against the local game on port 3000 or a supplied URL."""
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    p = browser.new_page(viewport={'width':320,'height':620})
    errors = []
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/')
    p.set_default_timeout(7000)
    p.evaluate("""() => {
      const verify=(ok,msg)=>{if(!ok)throw Error(msg)}
      const old=newGame()
      delete old.chapterClaims
      Object.assign(old,{progression:3,stage:regions[5].start,level:29,xp:legacyNeeded(29)/2})
      Object.assign(s,parseSave(JSON.stringify(old)))
      verify(s.level===29&&s.xp===needed(29)/2&&s.stage===old.stage,'save')
      for(let i=0;i<25;i++){
        const stage=regions[i].start,level=i<5?1:5*(i+1)
        verify(canPlayStage({level,stage},stage)&&!canPlayStage({level,stage:stage-1},stage),'entry '+i)
        if(i<5)continue
        verify(!canPlayStage({level:level-1,stage},stage),'gate '+i)
        const base=opponent(stage,0,false),enemy=opponent(stage,0)
        verify(enemy.health>base.health*1.77&&enemy.attack>base.attack*1.47,'scale '+i)
      }
      s.stage++;s.growth.tickets=2
      sweep((s.stage-1)*3)
      start(s.stage)
      verify(!fight&&s.growth.tickets===2,'bypass')
      dialog.close();s.stage--;leave()
    }""")
    p.click('[data-a="chapterLock:5"]')
    p.click('[data-a="select:4"]')
    p.click('.shortcuts [data-a=events]')
    p.click('[data-a=chapterGifts]')
    assert p.evaluate('pendingChapters().length===5&&dialog.scrollWidth===dialog.clientWidth')
    seals=p.evaluate('s.company.seals')
    p.click('[data-a="claimChapter:0"]')
    assert p.evaluate('s.company.seals')==seals+10
    p.click('[data-a="claimChapter:25"]')
    p.reload()
    assert p.evaluate('claimChapter(25);s.company.seals')==seals+50
    assert p.evaluate('s.chapterClaims===31&&pendingChapters().length===0')
    p.evaluate('altar();invoke(10)')
    assert p.evaluate('s.company.seals')==seals+40
    assert p.evaluate("""() => {
      dialog.close()
      addXP(s,needed(29)-s.xp)
      start(s.stage);clearInterval(loop)
      if(!fight||s.level!==30)return false
      leave()
      s.stage=cycleSize;s.level=125
      claimChapter(25)
      s.stage+=cycleSize
      return s.chapterClaims===2**25-1&&!pendingChapters().length
    }""")
    assert not errors,errors
    print('Chapter gates, migration, rewards and summons passed')
