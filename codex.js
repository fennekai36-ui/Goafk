function xpBar() {
  const target = needed(s.level);
  return `<div class="xpRow"><b>Уровень ${s.level}</b><span>${num(s.xp)} / ${num(target)} опыта</span></div><div class="exp"><i style="width:${(100 * s.xp) / target}%"></i></div>`;
}
function filters() {
  const ranks=itemRarities.slice(0,-1).map(({color,name},j)=>{
    const set=itemSets.find(it=>it.rarity===j).rank;
    return button("filter:"+(j+1),art({set,type:8})+name+(s.filter===j+1?icon("check"):""),"",
      `style="--tone:${color}" aria-pressed="${s.filter===j+1}"`);
  });
  modal("Авторазбор",`<section class="autoRules">
    <p>Разбирать новую добычу до выбранной редкости включительно.</p>
    <div>${ranks.join("")}</div>
    ${button("filter:0",s.filter?"Выключить":icon("check")+"Выключен","line")}
    <small>Пока есть место, вещи сильнее надетых сохраняются. В полном рюкзаке любая новая вещь идёт на металл.</small>
    </section>`,"bag");
}
function pin(i) {
  const it = s.bag.items[i];
  it.pinned = !it.pinned;
  update(() => item(i, false));
}
function journal(i) {
  const ids = [0, 9, 1, 10, 11, 2].map((n) => n + (i%3) * 3);
  modal(
    "Бестиарий",
    `<div class="albumTop">${button("journal:" + ((i+24)%25), icon("chevron-left"), "tiny", 'aria-label="Назад"')}<h3>${chapters[i].name}</h3>${button("journal:" + ((i+1)%25), icon("chevron-right"), "tiny", 'aria-label="Далее"')}</div>` +
      `<div class="row"><i class="lordPic" style="--region:${atlasPos(i)}"></i><div>${chapters[i].lord}<p>${traits[campaignStage(regions[i].end-1).id][1]}</p></div></div>`+
      ids
        .map(
          (id) =>
            `<div class="row"><div class="foe" style="${mob(id)}"></div><div><b>${beasts[id]} · ${s.kills[id]}</b><p>${traits[id][1]}</p></div></div>`,
        )
        .join("") +
      "<p>Счётчик побед в кампании и походах ведётся с открытия бестиария.</p>",
    "map",
  );
}

function gearStar(it){
  const n=it&&itemSets[it.set].star;
  return n?`<small class="gearStar">★${n}</small>`:"";
}
function album(index){
  const id=Number.isInteger(index)?index:Math.max(0,...s.collection.map(k=>Math.floor(k/9)));
  const set=itemSets[id];
  const jumps=itemSets.filter(e=>!e.star).map(e=>button("album:"+e.rank,
    art({set:e.rank,type:0}),e.rarity===set.rarity?"on":"",`aria-label="${e.label}"`)).join("");
  modal("Оружейная",`<div class="gearJumps">${jumps}</div>
    <div class="albumTop">${button("album:"+(id-1),icon("chevron-left"),"tiny",id?"": "disabled")}
    <div><small>${id+1} / ${itemSets.length} · ${set.label}</small><h3 style="color:${set.color}">${set.name}</h3></div>
    ${button("album:"+(id+1),icon("chevron-right"),"tiny",id===lastRank?"disabled":"")}</div>
    <div class="collection">${itemTypes.map(({name},type)=>{
      const key=id*9+type;
      return button("pattern:"+key,art({set:id,type})+name+(s.collection.includes(key)?icon("circle-check"):""),"slot");
    }).join("")}</div>
    <div class="row"><b>Найдено ${found(s,id)} / 9</b><span>Всего ${s.collection.length} / ${itemSets.length*9}</span></div>
    <p>Каждый полный комплект навсегда даёт +4% к урону и здоровью. Сейчас +${trophies(s)*4}%.</p>
    ${button("gearRates","Шансы выпадения","line")}`,"bag");
}
function pattern(key){
  const set=Math.floor(key/9),type=key%9,e=itemSets[set];
  modal(itemName({set,type}),`<div class="center">${art({set,type})}
    <h3 style="color:${e.color}">${e.label}</h3>${s.collection.includes(key)?"В коллекции":"Ещё не найдено"}
    <p>Сила, выносливость, защита и ловкость · каждая от +${e.min} до +${e.max}.</p>
    ${set?button("gearForge:"+(set-1),"Крафт из трёх · "+itemSets[set-1].label,"line")+"<p>Тип результата случаен. Шанс получить именно эту вещь — 1 из 9.</p>":"Добывается в боях первой главы."}
    ${set<lastRank?button("pattern:"+(key+9),"Следующая ступень "+icon("chevron-right"),"line"):"Высшая ступень"}</div>`,"album:"+set);
}
function gearRates(){
  const {chapter,index,boss}=locate(s.stage);
  modal("Добыча · "+(chapter+1)+"–"+(index+1),`<p>${boss?"Босс · на одну ступень выше":"Текущий этап кампании"} · все типы вещей равновероятны.</p>
    ${gearOdds(s.stage).map(([rank,chance])=>`<div class="row"><span style="color:${itemSets[rank].color}">${itemSets[rank].label}</span><b>${+chance.toFixed(2)}%</b></div><div class="exp"><i style="width:${chance}%"></i></div>`).join("")}
    <p>В рейдах и повторных боях шансы зависят от выбранного этапа. На арене — от текущего этапа кампании.</p>`,"bag");
}
function forgeable(it){return it&&!it.pinned&&it.set<lastRank&&!s.bag.equipped.includes(it)}
function gearGroups(){
  const counts=itemSets.map(()=>0);
  for(const it of s.bag.items)if(forgeable(it))counts[it.set]++;
  return counts;
}
function mergeCount(){return gearGroups().reduce((n,count)=>n+Math.floor(count/3),0)}
let ingredients=[],forgeRank=0;
function fromGear(i){
  const it=s.bag.items[i];
  if(forgeable(it))gearForge(it.set,it);
}
function gearForge(rank,first){
  const counts=gearGroups(),ready=counts.findLastIndex(n=>n>=3);
  forgeRank=Number.isInteger(rank)&&rank>=0&&rank<lastRank?rank:
    ready>=0?ready:Math.max(0,counts.findLastIndex(Boolean));
  ingredients=first?[first]:[];
  fillForge();
}
function candidates(){
  return s.bag.items.filter(it=>forgeable(it)&&it.set===forgeRank).sort((a,b)=>totalItemStats(a)-totalItemStats(b));
}
function fillForge(){
  const pool=candidates();
  ingredients=ingredients.filter(it=>pool.includes(it));
  for(const it of pool)if(ingredients.length<3&&!ingredients.includes(it))ingredients.push(it);
  showForge();
}
function chooseGear(i){
  const it=s.bag.items[i];
  if(!candidates().includes(it))return;
  const scroll=$(".smithScroll")?.scrollTop||0;
  if(ingredients.includes(it))ingredients=ingredients.filter(x=>x!==it);
  else{
    if(ingredients.length===3)ingredients.pop();
    ingredients.push(it);
  }
  showForge();
  $(".smithScroll").scrollTop=scroll;
}
function smithCard(it,mode="pool"){
  const chosen=ingredients.indexOf(it),i=s.bag.items.indexOf(it),result=mode==="out";
  const tag=chosen>=0&&mode==="pool"?"<em>"+(chosen+1)+"</em>":"";
  const worth=gearBetter(it)?icon("chevrons-up"):"";
  return button((result?"item:":"chooseGear:")+i,art(it)+tag+worth+
    (mode==="in"?"":`<small>${itemTypes[it.type].name}${result?" · "+itemSets[it.set].label:""}</small>`)+`<b>${num(totalItemStats(it))}</b>`,
    "smithCard "+mode+(chosen>=0?" smithChosen":""),
    color(it)+` aria-label="${itemName(it)} · ${totalItemStats(it)}"`+(result?"":` aria-pressed="${chosen>=0}"`));
}
function smithRanks(){
  const counts=gearGroups();
  const ids=counts.map((n,r)=>r).filter(r=>counts[r]||r===forgeRank);
  ids.sort((a,b)=>Number(counts[b]>=3)-Number(counts[a]>=3)||b-a);
  return `<div class="smithRanks">${ids.map(r=>{
    const e=itemSets[r],n=counts[r];
    return button("gearForge:"+r,`<b style="color:${e.color}">${e.label}</b><small>${n} шт.${n>=3?" · "+icon("anvil")+Math.floor(n/3):""}</small>`,
     (r===forgeRank?"current ":"")+(n>=3?"possible":""),`aria-pressed="${r===forgeRank}"`);
  }).join("")}</div>`;
}
function smithHelp(){
  modal("Правила перековки",`<div class="smithGuide">
   <h3>Три вещи одного ранга</h3><p>Можно сочетать разные типы снаряжения. Число под вещью — сумма её характеристик. Зелёные стрелки отмечают улучшение для героя.</p>
   <p>Автоподбор начинает с самых слабых вещей. Коснитесь выбранной вещи, чтобы убрать её. При заполненной наковальне новая вещь заменит третью.</p>
   <p>При перековке выбранные вещи исчезнут. У каждого из девяти типов результата одинаковый шанс. Надетые, защищённые и божественные ★10 остаются у вас.</p>
   <p>«Несколько» обрабатывает один ранг. «Все ранги» объединяет тройки до выбранного предела и использует новые вещи на следующих этапах.</p>
   ${button("resumeForge","К наковальне","primary")}${button("gearRates","Шансы выпадения в кампании","line")}</div>`,"resumeForge");
}
function smithComparison(it){
  const old=s.bag.equipped[it.type],index=s.bag.items.indexOf(it);
  const stats=itemStatNames.map((name,i)=>{
    const v=itemStatValue(it,it.rolls[i],i),delta=old?v-itemStatValue(old,old.rolls[i],i):0;
    return `<div><small>${name}</small><b>${num(v)}</b>${delta?`<span style="color:${delta>0?"#95e8a4":"#fa9885"}">${delta>0?"+":""}${num(delta)}</span>`:""}</div>`;
  }).join("");
  return `<section class="smithCompare"><p>${old?"Сравнение с надетой вещью":"Слот свободен"} · ${itemTypes[it.type].name}</p>
   <div>${stats}</div>${button("item:"+index,"Осмотреть "+icon("chevron-right"),"innPlain")}</section>`;
}
function showForge(results=[]){
  const e=itemSets[forgeRank],next=itemSets[forgeRank+1],pool=candidates(),done=results.length>0;
  const top=done?results.reduce((a,b)=>totalItemStats(a)>=totalItemStats(b)?a:b):null;
  const display=done?button("item:"+s.bag.items.indexOf(top),art(top),"smithReveal",`aria-label="Осмотреть · ${itemName(top)}"`):
    Array.from({length:3},(_,i)=>ingredients[i]?smithCard(ingredients[i],"in"):'<span class="smithGap">+</span>').join("");
  const heading=done?(results.length>1?"Перековано · "+results.length:itemName(top)):next.label;
  const note=done?(results.length>1?"Нажмите на вещь для осмотра":next.label+" · "+num(totalItemStats(top))):"Случайная вещь · каждая характеристика +"+next.min+"…"+next.max;
  const empty=mergeCount()?"Выберите ранг, в котором есть три вещи.":"Нужны три вещи одного ранга без защиты. Снаряжение можно добыть в кампании.";
  const more=pool.length>=3,ready=mergeCount()>0;
  const primary=done?button(more?"gearForge:"+forgeRank:ready?"gearForge":"bag",more?"Ещё из этого ранга":ready?"Следующая тройка":"В рюкзак","smithStrike"):
    button("craft",icon("anvil")+" Перековать · "+ingredients.length+" / 3","smithStrike",ingredients.length===3?"":"disabled");
  modal("Перековка",`<section class="smithRoom">
   ${forgeTabs(3)}
   <div class="smithScene"><div class="smithTray">${display}</div>
    <div class="smithCaption"><strong style="color:${next.color}">${heading}</strong><small>${note}</small></div>
   </div>
   <div class="smithBar">${!done?button("chainForge","Все ранги","innPlain"):""}<b>${done?"Получено":"Вещей · "+pool.length}</b>
    ${done?button("gearForge:"+forgeRank,"К материалам","innPlain"):button("smithFill",ingredients.length?"Сброс":"Автоподбор","innPlain",pool.length?"":"disabled")}
    ${tiny("smithHelp","circle-help","Правила перековки")}</div>
   ${done?"":smithRanks()}
   <div class="smithScroll">${results.length===1?smithComparison(top):done||pool.length?`<div class="smithPool">${(done?results:pool).map(it=>smithCard(it,done?"out":"pool")).join("")}</div>`:`<div class="smithEmpty">${icon("anvil")}<p>${empty}</p>${button("story","К кампании","innPlain")}</div>`}</div>
   <div class="smithBottom">${!done&&pool.length>=6?button("forgeBatch:2","Несколько","smithMulti"):""}${primary}</div>
  </section>`,"bag");
  dialog.classList.add("forgeRoom");
  const rail=$(".smithRanks"),active=rail?.querySelector(".current");
  if(active)rail.scrollLeft=active.offsetLeft-(rail.clientWidth-active.offsetWidth)/2;
}
function smithFill(){
  if(!ingredients.length)return fillForge();
  ingredients=[];showForge();
}
let batchPieces=[];
function forgeBatch(n){
  const pool=candidates(),max=Math.floor(pool.length/3);
  if(!Number.isInteger(n)||n<2||n>max)return;
  batchPieces=[...ingredients,...pool.filter(it=>!ingredients.includes(it))].slice(0,n*3);
  const next=itemSets[forgeRank+1],better=batchPieces.filter(gearBetter).length;
  modal("За один раз",`<section class="smithBatch">
   <h3 style="color:${next.color}">${next.label} ×${n}</h3>
   <p>Будет потрачено · ${itemSets[forgeRank].label} ×${n*3}</p>
   <div class="smithCount">${button("forgeBatch:"+(n-1),"−","",n===2?"disabled":"")}<b>${n} / ${max}</b>${button("forgeBatch:"+(n+1),"+","",n===max?"disabled":"")}${button("forgeBatch:"+max,"Макс.")}</div>
   <p>${better?"Сильнее надетых или для пустых слотов · "+better:"Улучшения героя не затронуты"}</p>
   <div class="smithScroll"><div class="smithPool">${batchPieces.map(it=>`<div class="smithCard" ${color(it)}>${art(it)}${gearBetter(it)?icon("chevrons-up"):""}<small>${itemTypes[it.type].name}</small><b>${num(totalItemStats(it))}</b></div>`).join("")}</div></div>
   <div class="smithBottom">${button("resumeForge","Назад","smithMulti")}${button("confirmForge","Перековать ×"+n,"smithStrike")}</div>
  </section>`,"resumeForge");
  dialog.classList.add("forgeRoom");
}
function confirmForge(){
  if(!dialog.open||!$(".smithBatch")||batchPieces.length<6)return;
  const selected=batchPieces;
  batchPieces=[];
  mergeGear(selected);
}
function craft(){
  if(ingredients.length===3)mergeGear(ingredients);
}
function mergeGear(selected){
  const pool=candidates(),used=new Set(selected);
  if(!selected.length||selected.length%3||used.size!==selected.length||!selected.every(it=>pool.includes(it)))return;
  const before=beforeLoot();
  const results=Array.from({length:selected.length/3},()=>makeGear(forgeRank+1,Math.floor(Math.random()*itemTypes.length)));
  s.bag.items=s.bag.items.filter(it=>!used.has(it));
  for(const it of results){s.bag.items.push(it);discover(s,it)}
  ingredients=[];batchPieces=[];
  update(()=>showForge(results));
  receivedLoot(before,false);
}

// Feed newly forged pieces into the next rank first. Only the exact original
// items shown in the preview are consumed, even when intermediate rolls vary.
function chainPlan(limit,keep){
 const bins=itemSets.map(()=>[]),spent=[],steps=[],outputs=[];
 for(const it of s.bag.items)if(forgeable(it)&&it.set<limit&&(!keep||!gearBetter(it)))bins[it.set].push(it);
 let carry=0;
 for(let r=0;r<=limit;r++){
   const pool=bins[r].sort((a,b)=>totalItemStats(a)-totalItemStats(b));
   const made=Math.floor((carry+pool.length)/3);
   const fromBag=Math.max(0,3*made-carry);
   for(let j=0;j<carry-3*made;j++)outputs.push(r);
   if(made){
     spent.push(...pool.slice(0,fromBag));
     steps.push({r,made,fromBag,used:Math.min(carry,3*made)});
   }
   carry=made;
 }
 return {spent,steps,outputs,limit,keep};
}
let chainPreview;
function chainForge(code){
 const limit=Number.isInteger(code)?code%100:lastRank,keep=!Number.isInteger(code)||code>=100;
 if(limit<1||limit>lastRank)return;
 const plan=chainPreview=chainPlan(limit,keep);
 const {spent,steps,outputs}=plan;
 const gains=outputs.filter(r=>r===limit).length;
 const options=itemSets.slice(1).map(e=>`<option value="${e.rank}" ${limit===e.rank?"selected":""}>${e.label}</option>`).join("");
 modal("Массовая перековка",`<section class="smithBatch chainView">
 <label>До ранга <select id="chainLimit">${options}</select></label>
 ${button("chainForge:"+(keep?limit:limit+100),icon(keep?"circle-check":"shield")+" Сохранить улучшения",keep?"chainSafe on":"chainSafe",`aria-pressed="${keep}"`)}
 <div class="smithScroll"><div class="chainScene"><small>Расход → получено</small><strong>${spent.length} → ${outputs.length}</strong><b>Освободится мест · ${spent.length-outputs.length}</b></div>
 ${outputs.length?`<p>${gains?"Достигнут предел · ×"+gains:"До цели не хватает троек. Высший результат — "+itemSets[outputs.at(-1)].label}</p>
 <div class="chainPrizes">${[...new Set(outputs)].map(r=>`<div style="color:${itemSets[r].color}">${art({type:1,set:r})}<small>${itemSets[r].label} ×${outputs.filter(v=>v===r).length}</small></div>`).join("")}</div>
 <small>Тип каждой вещи случаен. Промежуточные вещи идут в следующую тройку.</small>
 <details><summary>Посмотреть этапы · ${steps.length}</summary>${steps.map(({r,made,used})=>`<p>${itemSets[r].label} ×${made*3} → ${itemSets[r+1].label} ×${made}${used?" · из них новых в расходе "+used:""}</p>`).join("")}</details>
 <details ${keep?"":"open"}><summary>Будут потрачены · ${spent.length}</summary>
 ${spent.some(gearBetter)?"<p>Внимание! Есть улучшения для героя.</p>":""}
 <div class="smithPool">${spent.map(it=>`<div class="smithCard" ${color(it)}>${art(it)}${gearBetter(it)?icon("chevrons-up"):""}<small>${itemSets[it.set].label}</small><b>${num(totalItemStats(it))}</b></div>`).join("")}</div></details>`:"<p>Нет доступных троек ниже выбранного ранга.</p>"}
 <p>Надетые и защищённые вещи остаются у вас. Улучшениями считаются вещи сильнее надетых и для свободных слотов.</p></div>
 <div class="smithBottom">${button("resumeForge","Назад","smithMulti")}${button("chainCommit","Перековать · "+spent.length,"smithStrike",spent.length?"":"disabled")}</div></section>`,"resumeForge");
 dialog.classList.add("forgeRoom");
 $("#chainLimit").onchange=e=>chainForge(+e.target.value+(keep?100:0));
}
function chainCommit(){
 const p=chainPreview;
 if(!p?.spent.length||!dialog.open||!$(".chainView"))return;
 const fresh=chainPlan(p.limit,p.keep);
 if(fresh.spent.length!==p.spent.length||fresh.spent.some((it,i)=>it!==p.spent[i]))return chainForge(p.limit+(p.keep?100:0));
 chainPreview=null;
 const before=beforeLoot(),used=new Set(p.spent);
 const results=[];
 let carry=[];
 for(const {r,made,used:consumed} of fresh.steps){
   results.push(...carry.slice(consumed));
   carry=Array.from({length:made},()=>makeGear(r+1,Math.floor(Math.random()*itemTypes.length)));
   for(const it of carry)discover(s,it);
 }
 results.push(...carry);
 s.bag.items=s.bag.items.filter(it=>!used.has(it));
 s.bag.items.push(...results);
 forgeRank=results.at(-1).set-1;
 ingredients=[];batchPieces=[];
 update(()=>showForge(results));
 receivedLoot(before,false);
}
