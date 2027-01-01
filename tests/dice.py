"""Dice layout and daily purchases using the game's shared diamond wallet."""
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':320,'height':568})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(sys.argv[1])
    p.set_default_timeout(4000)
    run=p.evaluate
    def click(action):
        p.locator('dialog [data-a="'+action+'"]').first.click()
    run("s.inn.games=3;s.inn.day=today();s.profile.diamonds=7;s.gifts.red=0;innDice()")
    p.wait_for_timeout(1000)
    assert run('dialog.scrollHeight<=dialog.clientHeight+1 && dialog.scrollWidth<=dialog.clientWidth+1')
    p.screenshot(path='.tools/checks/paid.jpg')
    click('innRules')
    assert run('dialog.scrollWidth<=dialog.clientWidth+1 && document.querySelectorAll(".ivoryLine .ivory").length===6')
    click('innDice')
    click('innRoll')
    assert run('!$(".wolfOffer [data-a^=innBuy]") && s.inn.games===3')
    run("s.gifts.red=328;innDice()")
    click('innRoll')
    click('innDice')
    assert run('diamondBalance()===335')
    click('innRoll')
    click('innBuy:10')
    assert run('s.profile.diamonds===0&&s.gifts.red===325&&s.inn.roll===1')
    p.reload()
    run('innDice()')
    click('innRoll')
    assert run('s.inn.games===4&&s.inn.roll===2&&diamondBalance()===325')
    assert run("""() => {
      const g=s.inn
      innCash()
      for(const price of [25,50,100,150]){
        const before=diamondBalance()
        innRoll()
        if(!document.querySelector('[data-a="innBuy:'+price+'"]'))return false
        innBuy(price);innBuy(price);innRoll();innRoll()
        if(diamondBalance()!==before-price||g.roll!==3)return false
        innCash()
      }
      innRoll()
      if(g.roll||g.games!==8||diamondBalance()!==0||parseSave(JSON.stringify(s)).inn.games!==8)return false
      g.day--;innRoll()
      return g.games===1&&g.roll===1
    }""")
    assert not errors,errors
    browser.close()
