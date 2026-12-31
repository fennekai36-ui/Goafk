"""Run against the local game on port 3000 or a supplied URL."""
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    p = browser.new_page(viewport={'width':320,'height':620})
    errors = []
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/')
    p.set_default_timeout(12000)
    def click(action):
        parent="dialog " if p.locator("dialog").is_visible() else ""
        p.locator(parent+'[data-a="'+action+'"]').first.click()
    def snap(i):
        if '--snap' in sys.argv:
            p.wait_for_timeout(850)
            p.screenshot(path='/tmp/vip%d.jpg'%i)
    print(errors,flush=True)
    click('treasury')
    snap(0)
    click('trialPack:6')
    click('close')
    snap(1)
    click('vipHall')
    snap(2)
    click('rankClaim:6')
    click('rankClaim:26')
    p.reload()
    assert p.evaluate('vip()===7&&s.star.free===64&&s.star.paid===64&&s.gifts.red===8000&&s.profile.diamonds===9000')
    p.evaluate('vipHall(20)')
    snap(3)
    p.evaluate('premiumPage(2)')
    snap(4)
    p.evaluate("""() => {
      const verify=(x,msg)=>{if(!x)throw Error(msg)}
      const v=s.star
      const old=newGame();delete old.star
      verify(parseSave(JSON.stringify(old)).star.total===0,'legacy')
      const round=()=>parseSave(JSON.stringify(s))
      rankClaim(26);rankClaim(6)
      verify(v.total===9990&&s.gifts.red===8000,'repeat rank')
      buyTest(6)
      verify(s.profile.diamonds===9000&&v.total===19980,'no repeat bonus')
      for(let i=7;i<=10;i++)buyTest(i)
      const total=v.total
      buyTest(9);buyTest(10)
      verify(v.total===total&&v.funds===3&&sphereReady(),'funds')
      const blue=s.profile.diamonds
      passClaim(0);passClaim(1);passClaim(1)
      verify(s.profile.diamonds===blue+200&&v.until[1]===today()+30,'passes')
      s.level=150;s.stage=710
      const seals=s.company.seals
      trackTake(399);trackTake(399);trackTake(499);trackTake(499)
      verify(s.profile.diamonds===blue+15200&&s.company.seals===seals+225,'tracks')
      trackTake(599);trackTake(599)
      verify(v.daily===127&&v.growth===2**30-1&&v.conquest===2**25-1,'mask')
      for(let i=1;i<=20;i++){
        v.total=vipRanks[i][0]-1;verify(vip()===i-1,'before '+i)
        v.total++;verify(vip()===i,'level '+i)
        vipHall(i)
      }
      s.gifts.red=99999
      for(let i=0;i<40;i++)rankClaim(i)
      verify(v.paid===1048575&&v.free===v.paid,'all chests')
      takeRoyal(0);takeRoyal(1);takeRoyal(2);takeRoyal(2)
      verify(v.choices[4]===1&&v.weekly===crownWeek(),'weekly')
      for(let i=0;i<5;i++){
        const j=i===2||i===3?0:quality.indexOf(i===0?3:4)
        const n=v.choices[i];vipChoice(i);vipPick(i*100+j)
        verify(n>0&&v.choices[i]===n-1,'choice '+i)
      }
      verify(chestLimit(s)===1680&&capacity(s)===120&&stoneFee(5)===21250,'perks')
      verify(jobList(s.vault).length===5,'jobs')
      verify(priceOf('slots',0)===255 && combatStudy(s,100)===110,'training')
      const secret=shopOffers(1)[0].name
      s.capital.sold.fill(1);refreshSecret()
      verify(secret!==shopOffers(1)[0].name&&!s.capital.sold[4]&&s.capital.sold[0],'refresh')
      s.capital.sold[4]=1;refreshSecret()
      verify(s.capital.sold[4],'refresh cap')
      s.chase.stamp=today();verify(chaseReady(),'hunt');v.chase=today()
      verify(!chaseReady(),'hunt cap')
      const trip=extendTrip({level:20,risks:0,choices:[],step:0})
      trip.step=tripLength(trip)
      verify(haul(trip).gold===Math.floor(haul(trip,false).gold*1.2),'expedition')
      s.vault.stock[2]=s.vault.stock[3]=5000
      petTrain(0,7)
      verify(s.vault.levels[0]===8&&v.feed[0]===5,'pet bonus')
      const purchased=v.total;v.total=0;verify(capacity(s)===90,'base capacity');v.total=purchased
      s.vault.counts.fill(99)
      const epoch=s.vault.epoch
      for(let i=0;i<5;i++)claim(i<3?epoch*3+i:-(epoch*5+i))
      verify(s.vault.taken.every(Boolean),'5 jobs')
      const base=idleReward({...s,star:newStar()},s.idle+3600000),r=idleReward(s,s.idle+3600000)
      verify(r.gold===base.gold*2&&r.xp===Math.floor(60*(1+s.stage*.17+s.stage**2/130)*1.75)&&r.metal===Math.floor(base.metal*1.7),'boost')
      verify(round().star.total===320000&&round().vault.taken.length===5,'save')
      v.day--;payDay();verify(!v.daily&&!v.spent&&v.total===320000,'rollover')
      for(let k=0;k<7;k++){
        premiumPage(k)
        verify(dialog.scrollWidth===dialog.clientWidth,'overflow '+k)
      }
    }""")
    p.evaluate("rollbackInfo();rollbackTest()")
    assert p.evaluate("vip()===0&&s.level===150&&s.stage===710&&!s.gifts.red&&parseSave(JSON.stringify(s)).star.total===0")
    assert not errors,errors
    print('VIP OK')
