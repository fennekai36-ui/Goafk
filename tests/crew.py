import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    p=pw.chromium.launch(executable_path='/usr/bin/chromium').new_page(viewport={'width':360,'height':720})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(sys.argv[1])
    run=p.evaluate
    p.set_default_timeout(3000)
    def click(a):
        p.locator('dialog [data-a="'+a+'"]').first.click()
    run("s.company.copies.fill(1);s.company.team=[0,1,2];s.company.squads[1]=[6,7,8];s.company.bond[0]=10")
    for w in [360,320]:
        p.set_viewport_size({'width':w,'height':720})
        for screen in ['events','filters','squads']:
            run(screen+'()')
            p.wait_for_timeout(350)
            p.screenshot(path=f'.tools/checks/{screen}{w}.jpg')
            assert run('dialog.scrollWidth<=dialog.clientWidth+1'),screen
    click('inspectAlly:0')
    click('squads')
    click('storeTeam:0')
    click('lead:1')
    assert run('s.company.team[0]===1')
    click('pickCrew:2')
    click('crewEdit:14')
    assert run('s.company.team.join()==="1,0,3"')
    click('recall:0')
    assert run('s.company.team.join()==="0,1,2"')
    click('pickCrew:1')
    click('crewEdit:1')
    click('pickCrew:2')
    click('crewEdit:14')
    assert run('s.company.team.join()==="0,2,3"')
    run('bag()')
    click('filters')
    click('filter:3')
    assert run('s.filter===3&&!$(".packScore")')
    assert not errors,errors
