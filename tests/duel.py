import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':390,'height':800})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(sys.argv[1])
    p.set_default_timeout(3000)
    run=p.evaluate
    run("""s.auto=false;s.company.team=[0,1,45];s.company.team.forEach(i=>s.company.copies[i]=1);
      s.growth.equip=[1,7];s.inn.left=5;s.inn.meal=2;
      start(0);clearInterval(loop);fight.enemy=fight.e.health=100000;
      fight.charge=0;fight.e.attack=4;fight.burn=2;fight.freeze=1;renderFight('Бой начался')""")
    for w,h in [(390,800),(320,640)]:
        p.set_viewport_size({'width':w,'height':h})
        p.wait_for_timeout(450)
        p.screenshot(path=f'.tools/checks/duel-{w}.jpg')
        assert run('document.documentElement.scrollWidth<=innerWidth+1')
    def click(a):
        p.locator('.battle [data-a="'+a+'"]').click()
    click("pause")
    assert run('fight.paused')
    click("pause")
    run('clearInterval(loop)')
    click('strike')
    click('guard')
    click('playAlly:0')
    run("fight.freeze=0;tick()")
    p.wait_for_timeout(220)
    p.screenshot(path='.tools/checks/duel-action.jpg')
    run("fight.enemy=1;tick()")
    assert run("""(()=>{const r=parseSave(JSON.stringify(s)).growth.reports[0],d=r.detail;
      return r.win&&d.slice(0,10).reduce((a,b)=>a+b,0)===r.damage&&d[1]&&d[2]&&d[7]&&d[10]&&d[11]})()""")
    run("document.querySelector('.lootCurtain')?.click();document.querySelector('.battleReport').open=true")
    p.wait_for_timeout(450)
    p.screenshot(path='.tools/checks/duel-result.jpg',full_page=True)
    run('leave();s.company.team=[];start(0);clearInterval(loop);fight.hp=1;fight.e.attack=100;fight.enemy=9000;tick()')
    assert run('fight.done&&!s.growth.reports[0].win')
    run("leave();s.stage=9;s.auto=true;start(9);clearInterval(loop);fight.turn=3;renderFight('Приготовьтесь')")
    p.wait_for_timeout(450)
    p.screenshot(path='.tools/checks/duel-boss.jpg')
    assert run("document.querySelector('[data-a=strike]').offsetWidth>90")
    assert not errors,errors
