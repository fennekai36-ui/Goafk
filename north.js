const outposts = [
  {
    name: "Ольховая мельница", tab: "Мельница", stage: 0,
    bonus: n => "+" + n * 4 + "% здоровья",
    rate: n => "+" + num(n * 120) + " золота/ч",
  },
  {
    name: "Чёрная жила", tab: "Рудник", stage: 3,
    bonus: n => "+" + n * 3 + "% урона",
    rate: n => "+" + num(n * 6) + " металла/ч",
  },
  {
    name: "Волчий перевал", tab: "Башня", stage: 9,
    bonus: n => "+" + n + " п. п. к шансу крита",
    rate: n => "+" + num(n * 60) + " опыта/ч",
  },
];

function dutyLabel() {
  const { ranks, duty } = s.north;
  return ranks[duty] ? outposts[duty].tab + " · " + outposts[duty].rate(ranks[duty]) : "Северный тракт";
}


function receipt(r) {
  return `Добыча AFK · ${r.rare.books?"Учебник ×"+r.rare.books+" · ":""}${r.rare.dust?"Пыль ×"+r.rare.dust+" · ":""}${r.jewels.drops.length?"Камни ×"+r.jewels.drops.length+" · ":""}${r.seals ? "+" + r.seals + " печ. · "+talentBooks[r.studyPath]+" ×"+r.seals+" · " : ""}${r.gold} золота, ${r.xp} опыта` + (r.metal ? `, ${r.metal} металла` : "");
}

function project(i) {
  const site = outposts[i], rank = s.north.ranks[i];
  const gold = (80 + i * 120) * (rank + 1) ** 2;
  const metal = (rank + i) * (rank + 1) * 5;
  const locked = s.stage < site.stage;
  return { site, rank, gold, metal, locked, ready: !locked && s.gold >= gold && s.bag.metal >= metal };
}

const roadRoutes=[["Ближний брод",30,1],["Сосновый бор",120,3],["Ледяная гавань",480,10]];
const roadGoods=["Корм питомцев","Зелья опыта","Фрукты роста"];
const roadArt=i=>[relic(11),growthArt(1),growthArt(0)][i];
const roadSize=ranks=>3+Math.floor(Math.sqrt(ranks.reduce((a,b)=>a+b,0)/3));
const roadYield=(rank,i)=>rank?[3,5,1][i]*(1+Math.floor(rank/10)):0;
function readConvoy(c,ranks,check,int){
  if(c==null)return null;
  const route=int(c.route,2),end=int(c.end);
  check(Array.isArray(c.crates)&&c.crates.length===3&&Array.isArray(c.units)&&c.units.length===3);
  const crates=c.crates.map((q,i)=>int(q,ranks[i]?roadSize(ranks):0));
  const size=crates.reduce((a,b)=>a+b,0);
  check(size>=3&&size<=roadSize(ranks));
  const units=c.units.map((q,i)=>int(q,roadYield(ranks[i],i),crates[i]?1:0));
  return {route,end,crates,units};
}
function roadLabel(){
  const n=s.north;
  if(n.convoy)return n.convoy.end<=Date.now()?"Караван прибыл":"Караван в пути";
  return n.ranks.some(Boolean)?dutyLabel():"Восстановить мельницу";
}
function roadTime(c){return chestTime(Math.max(0,Math.ceil((c.end-Date.now())/1000)))}
const roadProgress=c=>Math.min(100,Math.max(0,100-(c.end-Date.now())/(roadRoutes[c.route][1]*600)));
function roadClock(){
  const c=s.north.convoy,clock=dialog.querySelector(".roadTimer");
  if(!clock||!c)return;
  if(c.end>Date.now()){
    clock.textContent=roadTime(c);
    const meter=dialog.querySelector(".wagon progress");
    if(meter)meter.value=roadProgress(c);
  }
  else if(dialog.querySelector(".roadMap"))north();
  else loadWagon();
}
function north(i){
  if(outposts[i])return roadPost(i);
  const {convoy:c,ranks,duty}=s.north;
  const pins=outposts.map((o,j)=>{
    const line=s.stage<o.stage?"После 1–"+o.stage:ranks[j]?"Ур. "+ranks[j]+(duty===j?" · Дозор":""):"Восстановить";
    return button("north:"+j,`<span>${o.name}<small>${line}</small></span>`,"roadPin pin"+j);
  });
  const ready=c&&c.end<=Date.now(),label=ready?"Забрать груз":c?"Караван в пути":"Снарядить караван";
  const detail=c&&!ready?`<small class="roadTimer">${roadTime(c)}</small>`:"";
  modal("Северный тракт",`<section class="roadMap">${pins.join("")}
    ${ranks.some(Boolean)?button("loadWagon",label+detail+icon("chevron-right"),"roadGate"):""}
    </section>`,"realm");
}
function roadPost(i){
  const {site,rank,gold,metal,locked,ready}=project(i);
  const active=rank&&s.north.duty===i;
  const cost=(pic,stock,needed)=>`<span class="${stock<needed?"short":""}">${pic} ${num(stock)} / ${num(needed)}</span>`;
  modal(site.name,`<section class="roadPost">
    <div class="roadScape" style="--pos:${i*50}%">
      <small>${rank?"Уровень "+rank:"Не восстановлено"}</small>
      <b>${rank?site.bonus(rank):site.bonus(1)}</b></div>
    <div class="roadBody">
      <div class="roadProduct">${roadArt(i)}<span>${roadGoods[i]}<small>За ящик · ${roadYield(rank||1,i)} · с ур. ${10*(1+Math.floor(rank/10))} → ${roadYield(10*(1+Math.floor(rank/10)),i)}</small></span></div>
      ${locked?`<p>Пройдите этап 1–${site.stage}</p>`:`
      ${rank?`<div class="roadDuty">${button("assign:"+i,active?"Дозор здесь":"Перевести дозор","",active?"disabled":"")}<small>${site.rate(rank)}</small></div>`:""}
      <div class="roadCost">${cost(coin,s.gold,gold)}${metal?cost(treasureArt(10),s.bag.metal,metal):""}</div>
      ${button("rebuild:"+i,rank?"Ур. "+(rank+1)+" · "+site.bonus(rank+1):"Восстановить","primary",ready?"":"disabled")}`}
      ${i===2?"<small>Выше 85% шанса крита растёт критический урон.</small>":""}
    </div></section>`,"north");
}
function changeDuty(i, build) {
  if (!outposts[i]) return;
  const { rank, ready, gold, metal } = project(i);
  const n = s.north;
  if (build ? !ready : !rank || n.duty === i) return;
  const first = !n.ranks.some(Boolean);
  const reward = (first || !build || n.duty === i) && collectIdle(s);
  if (build) {
    s.gold -= gold;
    s.bag.metal -= metal;
    n.ranks[i]++;
  }
  if (first || !build) n.duty = i;
  save();
  home();
  north(i);
  if (reward.minutes) notify(receipt(reward));
}
const rebuild = i => changeDuty(i, true);
const assign = i => changeDuty(i, false);

let roadDraft;
function loadWagon(){
  const {ranks,convoy}=s.north;
  if(!ranks.some(Boolean))return north();
  const crates=[0,0,0];
  crates[ranks.findIndex(Boolean)]=roadSize(ranks);
  roadDraft=convoy||{route:0,crates,units:ranks.map(roadYield)};
  drawWagon();
}
function roadRoute(i){
  if(s.north.convoy||!roadRoutes[i])return;
  roadDraft.route=i;drawWagon();
}
function roadLoad(code){
  const i=code%3,mode=Math.floor(code/3),crates=roadDraft.crates;
  if(s.north.convoy||!s.north.ranks[i])return;
  if(mode===0)crates.forEach((_,j)=>crates[j]=j===i?roadSize(s.north.ranks):0);
  else if(mode===1&&crates[i])crates[i]--;
  else if(mode===2){
    if(crates.reduce((a,b)=>a+b,0)>=roadSize(s.north.ranks)){
      const donor=crates.reduce((best,q,j)=>j!==i&&q>(crates[best]||0)?j:best,-1);
      if(donor<0)return;
      crates[donor]--;
    }
    crates[i]++;
  }
  drawWagon();
}
function roadAmount(c,i){return c.units[i]*c.crates[i]*roadRoutes[c.route][2]}
function drawWagon(){
  const {convoy:c,ranks}=s.north,draft=c||roadDraft;
  const [name,minutes,factor]=roadRoutes[draft.route],arrived=c&&Date.now()>=c.end;
  const used=draft.crates.reduce((a,b)=>a+b,0),size=roadSize(ranks);

  const rows=draft.crates.map((q,i)=>{
    if(c&&!q)return "";
    const amount=roadAmount(draft,i);
    const goods=roadArt(i)+`<span>${roadGoods[i]}<small>${ranks[i]?(c?q+" ящ. · ":"")+"×"+num(amount):outposts[i].tab+" · ур. 1"}</small></span>`;
    return `<div class="roadRow">${c||!ranks[i]?goods:button("roadLoad:"+i,goods,"roadFill",'aria-label="Загрузить всё · '+roadGoods[i]+'"')+
      tiny("roadLoad:"+(i+3),"minus","Убрать ящик")+"<b>"+q+"</b>"+tiny("roadLoad:"+(i+6),"plus","Добавить ящик")}</div>`;
  }).join("");
  modal("Караван",`<section class="wagon">
    <div class="roadScape"><small>${arrived?"Груз доставлен":c?"В пути":"Поставка ×"+factor}</small><b>${name}</b></div>
    <div class="roadBody">
      ${c?`<progress max="100" value="${roadProgress(c)}"></progress>`:`<div class="roadRoutes">${roadRoutes.map(([,t],j)=>button("roadRoute:"+j,t<60?t+" мин":t/60+" ч","",'aria-pressed="'+(j===draft.route)+'"')).join("")}</div>
      <div class="roadCapacity">Ящики · ${used} / ${size}<small>Следующий при сумме уровней ${3*(size-2)**2}</small></div>`}
      ${rows}
      ${c?(arrived?button("takeWagon","Забрать груз","primary"):`<div class="roadTimer">${roadTime(c)}</div>`):
        button("sendWagon","Отправить · "+(minutes<60?minutes+" мин":minutes/60+" ч"),"primary",used===size?"":"disabled")}
    </div></section>`,"north");
}
function sendWagon(){
  const n=s.north,d=roadDraft;
  if(n.convoy||!d||d.crates.reduce((a,b)=>a+b,0)!==roadSize(n.ranks))return;
  n.convoy={route:d.route,end:Date.now()+roadRoutes[d.route][1]*60000,crates:d.crates.slice(),units:n.ranks.map(roadYield)};
  save();drawWagon();
}
function takeWagon(){
  const c=s.north.convoy;
  if(!c||Date.now()<c.end)return;
  s.vault.stock[2]+=roadAmount(c,0);
  s.growth.potions+=roadAmount(c,1);
  s.growth.fruit+=roadAmount(c,2);
  s.north.convoy=null;
  update(north);
}
