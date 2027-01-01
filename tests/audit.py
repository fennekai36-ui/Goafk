from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(viewport={'width':360,'height':800})
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto(sys.argv[1]+"economy/")
 p.screenshot(path='.tools/checks/report.jpg')
 assert p.locator('#plot button').count()==25
 for w in [320,390,1024]:
  p.set_viewport_size(dict(width=w,height=760))
  for opt in p.locator('#scenario option').all():
   p.select_option('#scenario',value=opt.get_attribute('value'))
   p.locator('#plot button:enabled').last.click()
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
 p.select_option('#metric',value='slotGain5')
 p.click('[data-sim=base]')
 p.click('[data-n="25"]')
 assert '0,181%' in p.inner_text('#chapter')
 assert not errors,errors
 print('report OK')
 with p.expect_download() as downloaded:
  p.click('#export')
 data=downloaded.value.path().read_text(encoding="utf-8-sig").splitlines()
 assert len(data)==26 and all(len(row.split(';'))==25 for row in data)
