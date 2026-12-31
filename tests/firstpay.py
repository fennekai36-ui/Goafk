"""Run against the local game on port 3000 or a supplied URL."""
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    p = browser.new_page(viewport={'width':320,'height':620})
    errors = []
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/')
    p.set_default_timeout(10000)
    def snap(name):
        if '--snap' in sys.argv:
            p.wait_for_timeout(500)
            p.screenshot(path='/tmp/pay-'+name+'.jpg')
    def click(action):
        root = p.locator('dialog') if p.locator('dialog').is_visible() else p
        root.locator(f'[data-a="{action}"]').first.click()
    snap('home')
    click('firstPay')
    assert p.evaluate('[...document.querySelectorAll(".giftDay")].length===3 && new Set([...document.querySelectorAll(".giftDay")].map(b=>b.offsetTop)).size===1')
    click("previewFirst:2")
    assert "клинка" in p.locator(".giftName").inner_text().lower()
    click('treasury')
    click('trialPack:3')
    click('firstPay')
    click('firstTake:0')
    click('firstPay:1')
    snap('sword')
    click('firstTake:3')
    click('firstPay:2')
    snap('helm')
    click("previewFirst:8")
    assert "Аурия" in p.locator(".giftName").inner_text()
    click("previewFirst:6")
    click('firstTake:6')
    p.reload()
    p.evaluate("""() => {
      const check=(ok,name)=>{if(!ok)throw Error(name)}
      const v=s.star,c=s.company
      const snow=allies.findIndex(a=>a[0]==='Снежа'),sun=allies.findIndex(a=>a[0]==='Аурия')
      check(c.copies[snow]===1&&v.welcomeTaken===73&&s.bag.items.length===2,'first day')
      firstTake(0);firstTake(1)
      check(!c.shards[snow]&&v.welcomeTaken===73,'repeat or early')
      for(const [type,rarity,star] of [[8,4,10],[0,5,1]]){
        const it=s.bag.items.find(a=>a.type===type)
        check(it.pinned&&it.rarity===rarity&&itemSets[it.set].star===star&&found(s,it.set),'gear')
      }
      const seals=c.seals,books=s.talentBooks[0],scrolls=s.gifts.items[7]
      v.welcome.fill(today()-1)
      for(const id of [1,4,7,8])firstTake(id)
      check(c.seals===seals+60&&!c.copies[sun],'day two')
      v.welcome.fill(today()-5)
      for(let i=0;i<9;i++)firstTake(i)
      check(s.talentBooks[0]===books+10&&s.gifts.items[7]===scrolls+3&&c.copies[sun]===1,'day three')
      check(!firstPayIcon()&&parseSave(JSON.stringify(s)).star.welcomeTaken===511,'all')
      const old=newGame()
      delete old.star.welcome;delete old.star.welcomeTaken
      old.star.total=598;old.star.log=[[Date.now(),2],[Date.now()-3*86400000,0]]
      const restored=parseSave(JSON.stringify(old))
      check(restored.star.welcome.join()===[today()-3,today(),0].join(),'legacy receipts')
      Object.assign(s,restored)
      s.company.copies[snow]=1;firstTake(0)
      check(s.company.shards[snow]===10,'duplicate')
      s.bag.items=Array(capacity(s)).fill(makeGear(0,0));firstPay(1);firstTake(3)
      check(firstReady(3),'full inventory')
      s.bag.items=[];firstTake(3)
      check(!firstReady(3)&&s.bag.items.length===1,'space freed')
    }""")
    assert not errors,errors
    print('First payment OK')
