"""Summarise the 90 isolated runs from tools/check.py economy for the audit page."""
from pathlib import Path
from statistics import median
import json,re
root=Path(__file__).resolve().parents[1]
runs=json.loads((root/'.tools/checks/economy.json').read_text())
assert len(runs)==18 and all(len(v)==5 for v in runs.values())
names=re.findall(r'name: "([^"]+)"',(root/'engine.js').read_text())[:3]
names+=re.findall(r'^  \["([^"]+)",', (root/'campaign.js').read_text(),re.M)[:22]
assert len(names)==25
fields="hours entry level turns waits losses power ally hero slot skill pet chest stars slotGain5 slotPrice5 slotShare gearShare heroShare gemShare partyShare rare epic".split()
summary={}
for key,group in runs.items():
    def middle(f):
        return median(f(r) for r in group)
    reached=min(len(r['rows']) for r in group)
    rows=[[middle(lambda r:r['rows'][i][field]) for field in fields] for i in range(reached)]
    times=[r['rows'][-1]['hours'] for r in group if r['stage']==710]
    summary[key]=dict(rows=rows,completed=len(times),range=[min(times),max(times)] if times else [],
        totals={k:middle(lambda r:r['totals'][k]) for k in group[0]['totals']})
(root/'economy/results.js').write_text('const audit='+json.dumps(dict(names=names,fields=fields,groups=summary),ensure_ascii=False,separators=(',',':'))+';\n')
