"""Run against the local game on port 3000 or a supplied URL."""
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    p = browser.new_page(viewport={'width':320,'height':620})
    errors = []
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/')
    p.set_default_timeout(5000)
    def click(action):
        p.locator('[data-a="'+action+'"]:visible').first.click()
    def check(code):
        assert p.evaluate(code), (code,errors)
    def snap(i):
        if '--snap' in sys.argv:
            p.wait_for_timeout(750)
            p.screenshot(path='/tmp/reward%d.jpg'%i)
    check("""() => {
      const ms=s.gifts.ms
      counting=false;sessionMark=performance.now()-10000;onlineTick()
      if(s.gifts.ms!==ms)return false
      counting=true;sessionMark=performance.now()-10000;onlineTick()
      return s.gifts.ms-ms>=9999
    }""")
    snap(0)
    click('events')
    click('onlinePanel')
    snap(1)
    check('!onlineReady().length')
    p.evaluate('s.gifts.ms=300000;onlinePanel()')
    click('onlineTake:0')
    check('s.gold===10120')
    p.evaluate('s.gifts.ms=7200000;onlinePanel()')
    click('onlineTake:10')
    check('s.profile.diamonds===250 && s.company.seals===12 && s.gifts.items[0]===5 && s.gifts.items[5]===1 && s.gifts.mask===1023')
    p.reload()
    check('onlineTake(10);s.company.seals===12 && s.gifts.mask===1023')
    click('treasury')
    snap(2)
    click('trialPack:0')
    click('redOffer:0')
    click('redBuy:0')
    click('openGift:10')
    snap(3)
    check('s.company.shards.reduce((a,b)=>a+b)===6&&s.gifts.red===50&&s.profile.diamonds===310')
    click('supplies')
    click('giftView:5')
    click('openGift:5')
    snap(4)
    check('s.company.seals===13 && !s.gifts.items[5]')
    check("""() => {
      const verify=(ok,msg)=>{if(!ok)throw Error(msg)}
      const g=s.gifts
      verify(!spendDiamonds(51,true)&&!spendDiamonds(361),'underflow')
      verify(spendDiamonds(320)&&g.red===40&&!s.profile.diamonds,'mixed')
      const old=newGame();delete old.gifts
      verify(parseSave(JSON.stringify(old)).gifts.red===0,'legacy balance')
      const stock=s.vault.stock[2]
      g.day--;onlineTick()
      verify(g.mask===0&&g.ms<5000&&g.red===40,'reset')
      g.ms=7200000;onlineTake(10)
      verify(s.vault.stock[2]===stock+25,'food')
      s.stage=regions[10].start;s.level=65
      s.jewels.windows=[[60,9]]
      const at=s.idle+7200000,preview=JSON.stringify(idleReward(s,at)),idle=s.idle
      for(const h of lootHours){
        const gold=s.gold,tickets=s.growth.tickets
        const r=grantScroll(h)
        verify(r.minutes===h*60&&r.gold===s.gold-gold&&s.growth.tickets===tickets+h&&r.jewels.drops.length>=h,'scroll '+h)
      }
      verify(s.idle===idle&&preview===JSON.stringify(idleReward(s,at)),'idle chest changed')
      for(let i=0;i<5;i++){
        const before=s.company.shards.slice()
        g.items[i]=20;openGift(10+i)
        const sum=s.company.shards.reduce((a,n,id)=>a+(quality[id]===i?n-before[id]:0),0)
        verify(sum===20,'rank '+i)
      }
      const c=s.company.seals
      s.jewels.windows=[];s.stage=2;victory(s,2,0)
      verify(s.company.seals===c,'battle seal')
      return parseSave(JSON.stringify(s)).gifts.red===g.red
    }""")
    assert not errors,errors
    print('Rewards OK')
