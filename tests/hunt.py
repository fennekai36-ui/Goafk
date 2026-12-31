"""Run against the local game on port 3000 or a supplied URL."""
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    p = browser.new_page(viewport={'width':320,'height':620})
    errors = []
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/')
    p.click('.shortcuts [data-a=hunts]')
    p.click('[data-a=chaseBrief]')
    p.click('[data-a=chaseStart]')
    p.click('[data-a="scoutMove:2"]')
    assert p.evaluate('s.trailRun.history==="" && dialog.scrollWidth===dialog.clientWidth')
    p.click('[data-a="bolt:3"]')
    p.reload()
    p.click('.shortcuts [data-a=hunts]')
    p.evaluate("""() => {
      function check(ok,msg){if(!ok)throw Error(msg)}
      const restore=()=>parseSave(JSON.stringify(s))
      check(restore().trailRun.history==='3','resume')
      bolt(3)
      check(s.trailRun.history==='3','trap spent')
      abandon()
      const old=JSON.parse(JSON.stringify(s))
      delete old.chase
      old.trailRun={i:0,history:"11"}
      check(parseSave(JSON.stringify(old)).trailRun.history==='11','legacy')
      const paths=["00020110304021221000062212213010","0002210103422021120004011202000",
        "020201300040112020040212210110","0021104200121000041210220300",
        "20002101104121022020040021102230","02002113004002110042021210110",
        "00020121304011200004211201210","001201123042112002004011200200","201201213040112000401120110"]
      for(let day=0;day<9;day++){
        const run={day,i:day%3,history:paths[day]}
        const h=readHunt(run,s.hunts)
        check(h&&h.wave===2&&!h.hp,'route '+day)
        check(!readHunt({...run,history:run.history+'0'},s.hunts),'extra move')
      }
      const d=s.vault.den,egg=d.eggs[2],heart=d.stock[1]
      for(let n=0;n<2;n++){
        chaseStart()
        const route=paths[s.trailRun.day%9]
        for(const a of route){
          if(a>=4)check(readHunt(restore().trailRun,s.hunts).camp,'camp restore')
          bolt(Number(a))
        }
        check(!s.trailRun&&s.chase.wins===n+1&&restore().chase.best===route.length-2,'record')
        check(d.eggs[2]===egg+1&&d.stock[1]===heart+1,'daily only')
      }
      const normal=[['11220','1122010','1021100'],['112200','1102210','21102100'],['12100','2112000','12021120']]
      const seals=s.company.seals,books=s.growth.books[2]
      normal.forEach((levels,i)=>levels.forEach((route,k)=>{
        track(i)
        for(const a of route)bolt(Number(a))
        check(s.hunts[i]===k+1,'classic')
      }))
      check(s.company.seals===seals+9&&s.growth.books[2]===books+1,'classic drops')
    }""")
    assert not errors,errors
    print('Hunt OK')
