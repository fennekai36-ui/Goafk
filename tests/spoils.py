"""Mobile reward flow, item details, bag sorting, repeated grants and power."""
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page(viewport={"width":360,"height":700})
    errors = []
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.goto(sys.argv[1])
    page.set_default_timeout(4000)
    run = page.evaluate
    def snap(name):
        page.wait_for_timeout(650)
        page.screenshot(path=".tools/checks/"+name+".jpg")
    def click(action):
        page.locator('[data-a="'+action+'"]:visible').first.click()
    run("s.gifts.ms=7200000;onlinePanel()")
    page.locator('[data-inspect="5"]').click()
    assert "2 ч" in page.locator(".lootLens").inner_text()
    page.keyboard.press("Escape")
    click("onlineTake:10")
    snap("spoils")
    assert run('document.querySelectorAll(".spoilsRow button").length===6'),errors
    page.locator(".spoilsRow button").first.click()
    assert run('!!$(".lootLens[open]")')
    page.keyboard.press("Escape")
    page.locator(".rewardStrip h2").click()
    click("supplies")
    snap("stash")
    assert run('!!$(".stockTile em") && $(".pockets").offsetHeight>20')
    for w in [320,390]:
        page.set_viewport_size({"width":w,"height":680})
        assert run('dialog.scrollWidth<=dialog.clientWidth+1')
    click("pocket:1")
    click("stashSort")
    run('s.gifts.items[5]=7;supplies()')
    click("giftView:5")
    idle=run("s.idle")
    tickets=run("s.growth.tickets")
    click("openGift:25")
    assert run("s.gifts.items[5]===2") and run("s.idle")==idle and run("s.growth.tickets")==tickets+10,errors
    run("s.bag.items=[makeGear(1,2),makeGear(9,8)];bag()")
    click("gearSort")
    assert run('$(".grid [data-a]").dataset.a==="item:1"')
    click("item:1")
    click("equip:1")
    assert run("s.bag.equipped[8].set===9")
    run("training()")
    click("trainHero:0")
    snap("power")
    assert "Сила" in page.locator(".powerRise").inner_text()
    run("firstPay(1)")
    page.locator(".giftShow").click()
    assert "★10" in page.locator(".lootLens").inner_text()
    snap("lens")
    page.keyboard.press("Escape")
    assert run("""() => {
      for(const r of [...freeVIP,...specialVIP.map(x=>x[1]),...passGifts,...dayBundles.map(x=>x[1])])
        for(const k of Object.keys(r))if(!prizeRecord(k)?.info)throw Error(k)
      calendar()
      if(![...document.querySelectorAll(".dawns [data-inspect]")].every(el=>prizeRecord(el.dataset.inspect)))return false
      beginJourney();s.trip.step=1;act("bank")
      if(!$(".spoilsRow")||s.trip)return false
      den().trip={map:0,plan:0,time:0,ids:[0],roll:0,chance:100,end:Date.now()-1}
      trackLoot(()=>arrive(0))
      if(!$(".spoilsRow").innerText.includes("Корм"))return false
      trackLoot(()=>finishTower({e:{floor:s.capital.floor+1,gold:100,marks:5}},true))
      return $(".spoilsRow").innerText.includes("Знаки высоты")
    }""")
    assert not errors,errors
    browser.close()
