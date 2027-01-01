"""Run tools/check.py economy. JSON results stay in .tools/checks."""
from pathlib import Path
import sys,json,os
from playwright.sync_api import sync_playwright
source=Path(__file__).with_suffix('.js').read_text()
runs={}
scenarios={'base':{},'once':{'visits':1},'p99':{'pack':0},'p499':{'pack':2},'p999':{'pack':3},
           'active':{'online':120},'proposal':{'proposal':True}}
scenarios.update({part:{'omit':part} for part in ('slots','pet','skills','raids','gems','chest','talents','hero','drills','party')})
scenarios['scaling']={'proposal':'scaling'}
if os.getenv('SIM_ONLY'):
    scenarios={key:scenarios[key] for key in os.environ['SIM_ONLY'].split(',')}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page()
    p.goto(sys.argv[1])
    for name,options in scenarios.items():
        results=runs[name]=[]
        for seed in range(42,42+int(os.getenv('SIM_SEEDS','5'))):
            result=p.evaluate(source,dict({'visits':3,'seed':seed},**options))
            assert result['stage']<=710 and result['cleared']==len(result['rows'])
            assert all(row['gold']>=0 and row['metal']>=0 and row['level']>=row['levelRequired'] for row in result['rows'])
            results.append(result)
        print(name,[(r['stage'],r['rows'][-1]['hours'] if r['rows'] else None,r['totals']['loss']) for r in results],flush=True)
        Path('.tools/checks/'+('sample' if os.getenv('SIM_ONLY') else 'economy')+'.json').write_text(json.dumps(runs))
