import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    p=pw.chromium.launch(executable_path='/usr/bin/chromium').new_page()
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(sys.argv[1])
    run=p.evaluate
    p.set_default_timeout(4000)
    for w,h in [(390,780),(320,620),(360,700),(768,850)]:
        p.set_viewport_size(dict(width=w,height=h))
        if w==320:
            run("""()=>{
                s.profile.nickname='Странник с севера';s.level=125;s.xp=12345678;s.gold=987654321;
                s.star.total=99999;s.gifts.paidDay=today();s.gifts.red=99999;s.profile.diamonds=1024555;
                s.idle=Date.now()-19000000;s.stage=regions[15].start+8;selected=15
            }""")
        run('home();$(".powerRise")?.remove()')
        p.wait_for_timeout(650)
        p.screenshot(path=f'.tools/checks/home{w}.jpg')
        assert run("""()=>{
          const rect=q=>$(q).getBoundingClientRect();
          const items=[...document.querySelectorAll('.shortcuts button')];
          return rect('.profile').right<=rect('.wallet').left&&$('.profile').scrollWidth<=$('.profile').clientWidth+1&&
            rect('.wallet').right<=innerWidth&&rect('.battleBanner').right<=rect('.chest').left&&
            items.every(el=>el.getBoundingClientRect().right<=innerWidth&&el.scrollWidth<=el.clientWidth+1)
        }"""),w
        if w==360:
            for a in ('quests','events','mailbox','calendar','hunts','showSphere','firstPay'):
                p.locator('.shortcuts [data-a="'+a+'"]').click()
                assert run('dialog.open'),a
                run('dialog.close();home()')
    assert not errors,errors
