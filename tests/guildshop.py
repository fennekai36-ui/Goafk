import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    p=pw.chromium.launch(executable_path='/usr/bin/chromium').new_page(viewport={'width':320,'height':720})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(sys.argv[1])
    run=p.evaluate
    run("""()=>{
      const {shared:h,member:m}=s.hall,d=m.daily
      m.tokens=5000;s.gold=1000000;s.profile.diamonds=800;s.gifts.red=500
      const ranks=new Set(),goods=new Set(),currencies=new Set()
      for(let refresh=0;refresh<512;refresh++){
        const items=hallStock(h,{...d,refresh})
        for(const i of [0,3]){
          if(items[i].gold!==100000||items[i].n!==10)throw Error('books')
          const it=items[i+2].gear
          if(!isValidItem(it)||it.set>8)throw Error('gear')
          const offer=items[i+1]
          if(!!offer.red===!!offer.blue)throw Error('one price')
          currencies.add(offer.name+!!offer.red)
          ranks.add(it.set);goods.add(items[i+1].name)
        }
        if(items[1].name===items[4].name||items[2].gear.type===items[5].gear.type)throw Error('repeat')
      }
      if(ranks.size!==9||goods.size!==6||currencies.size!==12)throw Error('variety')
      for(let j=0;j<10000;j++){
        h.id="test"+j
        const a=hallStock(h,d)
        if(a[1].name==="Учебник тактики"&&a[1].blue===300&&a[4].red)break
      }
      save();guild(4)
    }""")
    p.wait_for_timeout(1100)
    p.screenshot(path='.tools/checks/guildshop.jpg')
    assert run('dialog.scrollWidth<=dialog.clientWidth+1&&dialog.querySelectorAll(".guildMarket article").length===6')
    stock='JSON.stringify(hallStock(s.hall.shared,s.hall.member.daily))'
    offers=run(stock)
    assert run('Array.from(dialog.querySelectorAll(".guildMarket article")).every(a=>a.querySelectorAll("button").length===1)')
    run('hallAction("buy",11);hallAction("buy",14)')
    assert run('!s.hall.member.daily.stock')
    for i in [0,3,1,4,2,5]:
        p.locator('[data-a="hallBuy:'+str(i)+'"]').click(timeout=4000)
    assert run("""()=>{
      const {shared:h,member:m}=s.hall,a=hallStock(h,m.daily)
      return m.tokens===5000&&m.books===20&&s.growth.books[1]===11&&s.profile.diamonds===500&&s.gifts.red===500-a[4].red&&s.gold===800000-a[2].gold-a[5].gold&&s.bag.items.length===2&&m.daily.stock===63
    }""")
    p.reload()
    assert run(stock)==offers
    run("""()=>{
      const check=(v,msg)=>{if(!v)throw Error(msg)}
      const {shared:h,member:m}=s.hall,d=m.daily
      guild(4);hallAction("buy",1)
      check(s.growth.books[1]===11,'double')
      for(let i=1;i<=4;i++){
        const was=m.tokens
        hallAction("buy",6)
        check(m.tokens===was-500*i&&d.refresh===i&&!d.stock,'refresh')
      }
      hallAction("buy",6)
      check(!m.tokens&&d.refresh===4&&parseSave(JSON.stringify(s)).hall.member.daily.refresh===4,'limit')
      const gold=s.gold
      s.bag.items=Array.from({length:capacity(s)},()=>makeGear(0,0))
      hallAction("buy",2)
      check(s.gold===gold&&!d.stock,'full')
      d.refresh=0
      s.gifts.red=0
      hallAction("buy",4)
      check(!d.stock,'red only')
      s.profile.diamonds=0;s.gifts.red=400
      hallAction("buy",1)
      check(d.stock===2&&s.gifts.red===400-hallStock(h,d)[1].blue,'substitution')
      hallReset(s.hall,today()+1)
      check(hallRefreshPrice(m.daily)===500&&!m.daily.stock,'day')
    }""")
    assert not errors,errors
