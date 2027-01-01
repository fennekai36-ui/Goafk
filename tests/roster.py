import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    p=pw.chromium.launch(executable_path='/usr/bin/chromium').new_page(viewport={'width':320,'height':700})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(sys.argv[1])
    run=p.evaluate
    p.set_default_timeout(4000)
    def click(a):
        p.locator('dialog [data-a="'+a+'"]').first.click()
    run("""()=>{
      const c=s.company;
      c.school=1;c.copies[0]=1;c.copies[45]=2;c.copies[9]=3;
      s.growth.xp[0]=2000;s.growth.xp[45]=s.growth.xp[9]=500;
      c.shards[36]=12;company()
    }""")
    ids='Array.from(dialog.querySelectorAll(".folio"),b=>+b.dataset.a.split(":")[1])'
    assert run(ids+'.length===46') and run(ids+'.slice(0,4)')==[0,9,45,36]
    p.wait_for_timeout(900)
    p.screenshot(path='.tools/checks/roster.jpg')
    assert run('dialog.scrollWidth<=dialog.clientWidth+1')
    click('inspectAlly:0')
    p.locator('.gallery button').last.click()
    assert run('dialog.querySelector(".gallery").dataset.ally==="9"')
    click('company')
    click('school:4')
    assert run(ids+'.length===10&&s.company.school===1') and run(ids+'.slice(0,2)')==[45,36]
    click('inspectAlly:45')
    click('company')
    assert run(ids+'.length===10')
    click('school:5')
    assert run(ids+'.length===46')
    click('school:0')
    click('close')
    run('company()')
    assert run(ids+'.length===46')
    assert not errors,errors
