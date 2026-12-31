// Rows follow itemTypes. Percentage values are in hundredths of a percentage point.
const jewelTypes=[
  ["Рубин","Урон",18,"#ff5868"],
  ["Цитрин","Шанс крита",10,"#ffc33e"],
  ["Аметист","Урон крита",50,"#d779ff"],
  ["Изумруд","Выносливость",22,"#53e4a0"],
  ["Аквамарин","Ловкость",30,"#4ee6f8"],
  ["Шпинель","Здоровье",90,"#ff87bd"],
  ["Сапфир","Поглощение",5,"#79a7ff"],
  ["Алмаз","Защита",30,"#deedf9"],
  ["Опал","Сила",26,"#ff9651"]
];
const jewelScale=[0,1,2,4,7,12,20,32,49,72,100];
const socketLevels=[50,100,150];
function socketOpen(state,i,k){return !!jewelTypes[i]&&state.level>=socketLevels[k]}
function newJewels(){
  return {bag:Array(90).fill(0),slots:Array(27).fill(0),minutes:0,
    seed:Math.floor(Math.random()*4294967296),windows:[]};
}
function readJewels(raw,state,check,int){
  const vector=(v,n,max)=>{
    check(Array.isArray(v)&&v.length===n);
    return v.map(q=>int(q,max));
  };
  check(raw&&Array.isArray(raw.windows)&&raw.windows.length<=25);
  const slots=vector(raw.slots,27,10);
  check(slots.every((level,j)=>!level||socketOpen(state,Math.floor(j/3),j%3)));
  let prev=0,last=0;
  const windows=raw.windows.map(pair=>{
    const [end,chapter]=vector(pair,2,chestLimit(state)+240);
    check(end>prev&&chapter>last&&chapter<jewelChapter(state));
    prev=end;last=chapter;
    return [end,chapter];
  });
  return {bag:vector(raw.bag,90),slots,minutes:int(raw.minutes,59),seed:int(raw.seed,4294967295),windows};
}
function jewelAmount(i,lv){return jewelScale[lv]*jewelTypes[i][2]}
function jewelTotal(state,i){
  let sum=0;
  for(let k=0;k<3;k++)if(socketOpen(state,i,k))sum+=jewelAmount(i,state.jewels.slots[3*i+k]);
  return sum;
}
function jewelLabel(i,n){
  return "+"+([1,2,6].includes(i)?num(n/100)+" п. п.":num(n));
}
function jewelChapter(state){
  const loc=locate(state.stage);
  return loc.cycle?25:loc.chapter+1;
}
// End the old rate at the chapter boundary without collecting other AFK resources.
function recordJewelWindow(state,now=Date.now()){
  const chapter=jewelChapter(state),a=state.jewels.windows;
  if(chapter<9||chapter>=25)return;
  const end=Math.min(chestLimit(state),Math.ceil((now-state.idle)/60000));
  if(end>(a.at(-1)?.[0]||0))a.push([end,chapter]);
}
function jewelRate(chapter){
  const n=chapter-10;
  return {low:1+Math.floor(n/4),high:1+Math.ceil(n/2),
    min:1+Math.floor(n/6),max:1+Math.floor(n/2)};
}
function jewelLoot(state,elapsed){
  const j=state.jewels,drops=[];
  let seed=j.seed,minutes=j.minutes,start=0;
  function roll(n){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return Math.floor(seed/4294967296*n);
  }
  for(const [end,chapter] of [...j.windows,[elapsed,jewelChapter(state)]]){
    const until=Math.min(elapsed,end);
    if(chapter>=10){
      minutes+=until-start;
      const {low,high,min,max}=jewelRate(chapter);
      while(minutes>=60){
        minutes-=60;
        const base=low+roll(high-low+1),bonus=vip(state)>=16?25:vip(state)>=8?10:0;
        const count=base+Math.floor(base*bonus/100)+(bonus&&roll(100)<base*bonus%100?1:0);
        for(let k=0;k<count;k++){
          let level=min;
          while(level<max&&roll(100)<40)level++;
          drops.push(roll(9)*10+level-1);
        }
      }
    }
    start=until;
    if(start===elapsed)break;
  }
  return {drops,seed,minutes,full:elapsed===chestLimit(state)};
}
function storeJewels(state,reward){
  const j=state.jewels,{drops,seed,minutes}=reward.jewels;
  j.minutes=minutes;j.seed=seed;
  for(const id of drops)j.bag[id]++;
  j.windows=j.windows.filter(([end])=>end>reward.minutes).map(([end,c])=>[end-reward.minutes,c]);
}
// One row per mineral and one column per level in the transparent atlas.
function jewelIcon(i,lv,showLevel=true){
  return `<i class="jewel" aria-hidden="true" style="--stone:${(lv-1)*100/9}% ${i*12.5}%">${showLevel?"<b>"+lv+"</b>":""}</i>`;
}
function jewelPile(ids){
  const counts=new Map();
  for(const id of ids)counts.set(id,(counts.get(id)||0)+1);
  return `<div class="jewelPile">${Array.from(counts,([id,n])=>{
    const i=Math.floor(id/10),lv=id%10+1;
    return `<span aria-label="${jewelTypes[i][0]} · Ур. ${lv} ×${n}">${jewelIcon(i,lv)}×${n}</span>`;
  }).join("")}</div>`;
}
function jewelIncome(reward){
  const chapter=jewelChapter(s);
  if(chapter<10)return "<p>Самоцветы откроются в главе X</p>";
  const {min,max,low,high}=jewelRate(chapter),{drops,minutes}=reward;
  const range=(a,b)=>a===b?a:a+"–"+b;
  return `<div class="jewelIncome"><b>Самоцветы · ${range(low,high)} в час${vip()>=8?" +"+(vip()>=16?25:10)+"% VIP":""} · Ур. ${range(min,max)}</b>
    ${drops.length?"<small>Найдено · "+drops.length+"</small>"+jewelPile(drops):""}<small>${reward.full?"Сундук полон":"До следующей находки · "+(60-minutes)+" мин."}</small></div>`;
}
function jewelDots(i){
  return `<span class="jewelDots" aria-hidden="true">${socketLevels.map((n,k)=>{
    const lv=s.jewels.slots[i*3+k];
    return `<i style="--hue:${lv?jewelTypes[i][3]:socketOpen(s,i,k)?"#e8c690":"#424955"}"></i>`;
  }).join("")}</span>`;
}
function jewelSockets(i){
  const [stone,stat]=jewelTypes[i];
  return `<div class="jewelPanel"><div><b>${stone} · ${stat}</b><strong>${jewelLabel(i,jewelTotal(s,i))}</strong></div>
    <div class="nests">${socketLevels.map((n,k)=>{
      const slot=i*3+k,lv=s.jewels.slots[slot],locked=!socketOpen(s,i,k);
      return button("jewelPick:"+slot,(lv?jewelIcon(i,lv):`<i class="emptyNest">${icon(locked?"lock-keyhole":"plus")}</i>`)+
        `<small>${locked?"Ур. "+n:lv?jewelLabel(i,jewelAmount(i,lv)):"Вставить"}</small>`,"",locked?"disabled":"");
    }).join("")}</div><small>Гнёзда по уровню героя · 50 / 100 / 150</small></div>`;
}
const slotReturn=i=>"showSocket:"+i;
function showJewelSlot(i){
  batchSize=1;showHero(i);
  $(".jewelPanel")?.scrollIntoView({block:"nearest"});
}
function jewelPick(slot){
  const i=Math.floor(slot/3),k=slot%3;
  if(!jewelTypes[i]||!socketOpen(s,i,k))return;
  const [name,stat]=jewelTypes[i],lv=s.jewels.slots[slot];
  const options=s.jewels.bag.slice(i*10,i*10+10).map((count,index)=>{
    const next=index+1;
    if(!count||next===lv)return "";
    return button("jewelFit:"+(slot*100+i*10+index),jewelIcon(i,next)+
      `<span>${name} · Ур. ${next} ×${count}<small>${stat} ${jewelLabel(i,jewelAmount(i,next))}</small></span>${icon("chevron-right")}`,"jewelChoice");
  }).reverse().join("");
  modal(itemTypes[i].name+" · Гнездо "+(k+1),`<div class="stonePicker">
    ${lv?jewelIcon(i,lv):jewelIcon(i,1)}<h3>${lv?name+" · Ур. "+lv:"Только "+name.toLowerCase()}</h3>
    ${lv?button("jewelTake:"+slot,"Снять · "+stat+" "+jewelLabel(i,jewelAmount(i,lv)),"line"):""}
    <p>Камень остаётся в слоте при смене вещи. Снятие и замена бесплатны.</p>
    ${options||"<p>Нет других подходящих камней. Добыча AFK открывается в главе X.</p>"}
    ${button("jewelForge:"+(i*10),"Кузница · Камни","line")}</div>`,slotReturn(i));
}
function jewelSwap(slot,id){
  const i=Math.floor(slot/3),k=slot%3,j=s.jewels;
  if(!Number.isInteger(slot)||!jewelTypes[i]||!socketOpen(s,i,k))return;
  const old=j.slots[slot];
  if(id!==null){
    if(!Number.isInteger(id)||Math.floor(id/10)!==i||!j.bag[id])return;
    j.bag[id]--;
  }else if(!old)return;
  if(old)j.bag[i*10+old-1]++;
  j.slots[slot]=id===null?0:id%10+1;
  update(()=>showJewelSlot(i));
}
function forgeTabs(active){
  return `<div class="paths smithTabs">${[["venue:1","Плавильня"],["forge","Закалка"],["jewelForge","Камни"],["gearForge","Крафт"]].map(([a,label],i)=>button(a,label,i===active?"on":"")).join("")}</div>`;
}
function jewelSummary(){
  const rows=s.jewels.bag.map((count,id)=>count?button("jewelForge:"+id,jewelIcon(Math.floor(id/10),id%10+1)+
    `<b>×${num(count)}</b>`,"",`aria-label="${jewelTypes[Math.floor(id/10)][0]} · Ур. ${id%10+1} ×${count}"`):"").join("");
  return rows?"<h3>Самоцветы</h3><div class='jewelStock'>"+rows+"</div>":"";
}
function bestJewel(i){
  const first=i*10,row=s.jewels.bag.slice(first,first+10);
  let k=row.findIndex((n,k)=>k<9&&n>=3);
  if(k<0)k=row.findIndex(Boolean);
  return first+Math.max(0,k);
}
function jewelForge(id){
  const bag=s.jewels.bag;
  if(!Number.isInteger(id)){
    const ready=bag.findIndex((n,j)=>j%10!==9&&n>=3);
    id=ready<0?Math.max(0,bag.findIndex(Boolean)):ready;
  }
  if(id<0||id>=90)return;
  const i=Math.floor(id/10),lv=id%10+1,price=stoneFee(lv+1);
  const [stone,stat]=jewelTypes[i],max=lv===10;
  const types=jewelTypes.map(([name],t)=>{
    const row=bag.slice(t*10,t*10+10),count=row.reduce((a,b)=>a+b,0);
    return button("jewelKind:"+t,`${jewelIcon(t,5,false)}<span>${name}<small>${itemTypes[t].name}</small><em>×${num(count)}</em></span>`,
      (i===t?"selected ":"")+(row.some((n,k)=>k<9&&n>=3)?"dot":""),`aria-pressed="${i===t}"`);
  }).join("");
  const levels=bag.slice(i*10,i*10+10).map((count,k)=>button("jewelForge:"+(i*10+k),
    jewelIcon(i,k+1)+`<small>×${count}</small>`,k+1===lv?"selected":"",`aria-label="Ур. ${k+1} · ${count} шт." aria-pressed="${k+1===lv}"`)).join("");
  modal("Кузница",`<section class="lapidary">
    ${forgeTabs(2)}<div class="stoneTypes">${types}</div>
    <div class="nameplate"><h3>${stone} · ${stat}</h3><b>${coin}${num(s.gold)}</b></div>
    <div class="stoneLevels">${levels}</div>
    <div class="fusion">${max?"":`<div>${jewelIcon(i,lv)}<b>×3</b><small>${jewelLabel(i,jewelAmount(i,lv))}</small></div>${icon("chevrons-up")}`}
      <div>${jewelIcon(i,max?lv:lv+1)}<small>${jewelLabel(i,jewelAmount(i,max?lv:lv+1))}</small></div></div>
    ${max?"<h3>Высшая огранка · Ур. 10</h3>":button("fuseJewel:"+id,"Слияние "+coin+num(price),"primary",bag[id]<3||s.gold<price?"disabled":"")}
    <small>${max?"":bag[id]<3?"Нужно ещё "+(3-bag[id])+" шт. уровня "+lv:s.gold<price?"Не хватает "+num(price-s.gold)+" золота":"Три одинаковых камня дадут один уровня "+(lv+1)}</small>
    ${button(slotReturn(i),itemTypes[i].name+" · Гнёзда "+icon("chevron-right"),"line")}
    <details><summary>Добыча и стоимость</summary><p>Камни выпадают за каждый полный час AFK с главы X. Доступны по уровню героя — 50, 100 и 150. Сырьё для питомцев хранится отдельно. За слияние нужно ${num(stoneFee(1))} золота × уровень результата. Вставленные камни защищены. Сначала снимите их в слоте героя. Уровни IX и X доступны только через слияние.</p></details>
    </section>`,"venue:1");
}
function fuseJewel(id){
  const bag=s.jewels.bag,lv=id%10+1,cost=stoneFee(lv+1);
  if(!Number.isInteger(id)||!(bag[id]>=3)||lv>=10||s.gold<cost)return;
  bag[id]-=3;bag[id+1]++;s.gold-=cost;
  stay(()=>jewelForge(id));
  $(".fusion")?.classList.add("fused");
  celebrate(jewelTypes[Math.floor(id/10)][0]+" · Ур. "+(lv+1));
}
const jewelActions={
  jewelForge,fuseJewel,jewelPick,jewelKind:i=>jewelForge(bestJewel(i)),showSocket:showJewelSlot,
  jewelFit:code=>jewelSwap(Math.floor(code/100),code%100),jewelTake:slot=>jewelSwap(slot,null)
};
