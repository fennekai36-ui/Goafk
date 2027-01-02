import os,sys,json,subprocess
from playwright.sync_api import sync_playwright
worker=os.getenv("BLACKFOX_TEST_WORKER")
proc=subprocess.Popen(["node",worker],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True) if worker else None
messages=[]
def route(r):
    req=r.request
    data=req.post_data
    secret=req.headers.get('x-fox','')
    if proc:
        proc.stdin.write(json.dumps(dict(body=data,key=secret))+'\n')
        proc.stdin.flush()
        result=json.loads(proc.stdout.readline())
    else:
        import hashlib
        author=hashlib.sha256(secret.encode()).hexdigest()[:32]
        value=messages
        if data:
            m=json.loads(data)
            if 'remove' in m:
                messages[:]=[v for v in messages if v['id']!=m['remove'] or v['author']!=author]
                value={'ok':True}
            else:
                value=dict(m,id=len(messages)+1,author=author,team=json.dumps(m['team']),at=1800000000000)
                messages.append(value)
        result=dict(status=200,body=json.dumps(value))
    r.fulfill(**result,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'})
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    errors=[]
    def create(name,w):
        p=browser.new_page(viewport=dict(width=w,height=700))
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.route('**/chat',route)
        p.set_default_timeout(6500)
        p.goto(sys.argv[1])
        p.evaluate("nick=>{s.profile.nickname=nick;s.company.copies.fill(1);s.company.team=[0,5,45];home()}",name)
        p.wait_for_timeout(550)
        p.screenshot(path=f'.tools/checks/bell{w}.jpg')
        p.click('.foxBell')
        p.wait_for_selector('.foxState:has-text("виден всем")')
        return p
    a=create("Север",360)
    a.fill('.foxText','Как вам отряд для башни?')
    a.click('[data-talk=team]')
    a.click('.foxSend')
    a.wait_for_selector('.mine .foxTeam')
    b=create("Лиса",320)
    b.click('[data-talk="pick:1"]')
    b.click('[data-talk="reply:1"]')
    b.fill('.foxText','Попробуй Лёлию в командиры ❄️')
    b.click('.foxSend')
    b.wait_for_selector('.mine')
    b.screenshot(path='.tools/checks/chat320.jpg')
    a.wait_for_selector('[data-msg="2"]')
    a.fill('.foxText','<img src=x onerror=alert()> '+'я'*290)
    a.click('.foxSend')
    a.wait_for_selector('[data-msg="3"]')
    a.set_viewport_size(dict(width=360,height=425))
    assert a.evaluate('$(".foxLog").scrollWidth<=$(".foxLog").clientWidth && $(".foxSend").getBoundingClientRect().bottom<=innerHeight')
    a.click('[data-talk="pick:3"]')
    a.click('[data-talk="remove:3"]')
    a.wait_for_selector('[data-msg="3"]',state="detached")
    b.click('[data-talk="pick:1"]')
    b.click('[data-talk="mute:1"]')
    assert b.locator('article').count()==1
    b.click('[data-talk=search]')
    b.click('[data-talk^="restore:"]')
    assert b.locator('article').count()==2
    b.fill('.foxSearch','башни')
    assert b.locator('article').count()==1
    b.fill('.foxText','черновик')
    b.click('dialog [data-a=close]')
    b.click('.foxBell')
    assert b.input_value('.foxText')=='черновик'
    assert not errors,errors
    browser.close()
if proc:proc.terminate()
