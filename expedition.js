const journeys=[
  ["По следу контрабандистов","Найдите судовой журнал в бухте и перехватите караван в каньоне.",[0,3,4,5,6,7,9,8]],
  ["Сердце вулкана","Спуститесь в затопленные копи. Доставьте мастерам камень из огненной реки.",[2,14,13,9,8,7,6,3,10,11,1,12]],
  ["За краем неба","Соберите дозор за перевалом и откройте солнечные ворота престола.",[4,5,9,13,14,15,16,2,17,18,19,20,21,22,23,24]],
];
const packs=[["Аптекарь","Три зелья вместо одного"],["Обоз","Ещё 6 пайков"],["Картограф","Каждый переход приносит на 30% больше золота"]];
const weather=[["Ясно","Путь свободен"],["Метель","Враг бьёт на 18% сильнее"],["Туман","Враг получает 20% здоровья"],["Попутный ветер","Ваш урон выше на 20%"]];
const trails=[["Дозорный тракт",1,1,1],["Тропа налётчиков",2,1.35,1.25],["Тайник",3,1.7,1.45],["Фуражировка",0,1.15,1.15]];
const blessings=[
  ["heart","Костёр","Восстановить 45% здоровья за паёк"],
  ["sword","Заточка","+15% урона до конца похода"],
  ["shield","Укрепление","Получать на 12% меньше урона"],
  ["backpack","Провизия","Запасти три пайка"],
  ["sparkles","Летописец","Учебник тактики при возвращении"],
  ["anvil","Караван","Отправить половину накопленного золота и металла в лагерь"],
];
let routePlan=0, kitPlan=0, dangerPlan=1;
function tripLength(t){return journeys[t.map][2].length}
function tripRegion(t){return journeys[t.map][2][Math.min(t.step,tripLength(t)-1)]}
function tripTitle(t){return chapters[tripRegion(t)].name+" · "+(t.step+1)+"/"+tripLength(t)}
function climate(t){return (t.seed+3*t.step)%4}
function extendTrip(t){
  return {map:0,kit:0,tier:1,food:10,potions:3,sentGold:0,sentMetal:0,cache:0,...t};
}
function readTrip(t,check,int){
  const map=int(t.map,2),step=int(t.step,journeys[map][2].length-1);
  check(Array.isArray(t.choices)&&[step,step-1].includes(t.choices.length));
  check(t.path===null||t.choices.length===step);
  const out={map,step,kit:int(t.kit,2),tier:int(t.tier,undefined,1),food:int(t.food,120),potions:int(t.potions,3),
    seed:int(t.seed,8),level:int(t.level,undefined,1),vitality:int(t.vitality,1000,1),risks:int(t.risks,step*2),
    cache:int(t.cache,step),sentGold:int(t.sentGold),sentMetal:int(t.sentMetal),
    choices:t.choices.map(j=>int(j,5)),path:t.path===null?null:int(t.path,3)};
  check(haul(out,false).gold>=0&&haul(out,false).metal>=0);
  return out;
}
function beginJourney(){
  if(s.trip)return journey();
  const t=extendTrip({map:routePlan,kit:kitPlan,tier:dangerPlan,step:0,seed:Math.floor(Math.random()*9),
    level:s.level,vitality:1000,risks:0,choices:[],path:null});
  t.food=tripLength(t)+2+(kitPlan===1?6:0);
  t.potions=kitPlan===0?3:1;
  s.trip=t;
  update(journey);
}
function journeyStats(t){
  const a=stats(s);
  for(const choice of t.choices){
    if(choice===1)a.attack=Math.round(a.attack*1.15);
    if(choice===2)a.block=1-(1-a.block)*.88;
  }
  if(climate(t)===3)a.attack=Math.round(a.attack*1.2);
  return a;
}
function encounter(t,path){
  const region=tripRegion(t),boss=(t.step+1)%4===0;
  const e=campaignStage(boss?regions[region].end-1:regions[region].start+(t.seed+t.step+path)%9);
  const scale=(1+t.step*.105)*(1+t.map*.25)*(1+.45*(t.tier-1));
  const hp=(19+(t.level-1)*6.4)*6*scale*(boss?1.42:1)*trails[path][2]*(climate(t)===2?1.2:1);
  const atk=(160+(t.level-1)*34)*.065*scale*(boss?1.18:1)*trails[path][3]*(climate(t)===1?1.18:1);
  return {...e,health:Math.round(hp),attack:Math.round(atk)};
}
function haul(t,bonus=vip()>=19){
  const win=t.step===tripLength(t),factor=1+.25*(t.tier-1)+.15*t.map;
  const r={gold:Math.floor((40+t.level*3)*(t.step+t.risks)*factor*(t.kit===2?1.3:1))-t.sentGold,
    metal:Math.floor(25*(t.step+t.risks*2)*factor)-t.sentMetal,diamonds:win?5+t.risks+5*t.map:0,
    books:t.cache+t.choices.filter(x=>x===4).length+(win?2:0)};
  if(win&&bonus)for(const key of Object.keys(r))r[key]=Math.floor(r[key]*1.2);
  return r;
}
function bounty(t){
  const b=haul(t);
  return `<span class="bounty">${coin} ${num(b.gold)} ${icon("anvil")} ${num(b.metal)} · Учебники ${b.books} ${b.diamonds?gem+b.diamonds:""}</span>`;
}
function trail(t){
  const i=t?.step||0, ids=journeys[t?.map??routePlan][2], place=ids[i];
  return `<div class="tripScene"><i class="regionPic" style="--region:${atlasPos(place)}"></i><div><small>Переход ${i+1} / ${ids.length}</small><h3>${chapters[place].name}</h3>
  <div class="waypoints">${ids.map((_,j)=>`<b class="${i>j?"crossed":i===j?"now":""}">${(j+1)%4?"•":"◆"}</b>`).join("")}</div></div></div>`;
}
function route(t,path){
  const e=encounter(t,path),[name,cost]=trails[path];
  return button("route:"+path,`<span class="foe" style="${portraitFor(e)}"></span><span><b>${name} · ${cost} пайк.</b>
    <small>${e.name} · ${icon("heart")} ${num(e.health)} ${icon("sword")} ${num(e.attack)}</small>
    <small>${["Обычная награда","×2 золота и ×3 металла","×3 золота, ×5 металла и учебник","+2 пайка после боя"][path]}</small></span>`,"route",cost>t.food?"disabled":"");
}
function journey(){
  const t=s.trip;
  if(!t){
    const [name,story,ids]=journeys[routePlan];
    return modal("Поход",`<section class="travel">
      <div class="skillTabs">${journeys.map((v,i)=>button("plan:"+i,v[2].length+" этапов",i===routePlan?"on":"")).join("")}</div>
      ${trail(null)}<h3>${name}</h3><p>${story}</p>
      <details><summary>Маршрут и риск</summary><p>${ids.map(i=>chapters[i].name).join(" → ")}</p><p>Каждый четвёртый бой — страж. Здоровье и припасы переходят дальше. После победы можно уйти с добычей. При поражении останется только отправленное караваном.</p></details>
      <div class="row">${button("danger:0","−","",dangerPlan===1?"disabled":"")}<span>Сложность ${dangerPlan}<small>Враг +${45*(dangerPlan-1)}% · Добыча +${25*(dangerPlan-1)}%</small></span>${button("danger:1","+")}</div>
      <div class="skillTabs">${packs.map(([label],i)=>button("kit:"+i,label,kitPlan===i?"on":"")).join("")}</div>
      <p>${packs[kitPlan][1]}</p>${button("begin","В путь · "+ids.length+" переходов","primary")}</section>`,"realm");
  }
  const a=journeyStats(t),rest=t.step>t.choices.length, w=weather[climate(t)];
  const camp=blessings.map(([k,name,desc],i)=>button("bless:"+i,icon(k)+`<span><b>${name}</b><small>${desc}</small></span>`,"route",!i&&(!t.food||t.vitality===1000)?"disabled":"")).join("");
  const paths=t.path===null?trails.map((_,i)=>route(t,i)).join(""):enemyRow(encounter(t,t.path))+button("march","Продолжить бой","primary");
  modal(rest?"Привал":"Поход",`<section class="travel">${trail(t)}
    <div class="travelStats">${icon("heart")}${Math.ceil(t.vitality/10)}% ${icon("sword")}${num(a.attack)} · Пайки ${t.food}</div>
    <div class="row"><span>${w[0]}<small>${w[1]}</small></span>${button("potion","Зелье · "+t.potions,"",!t.potions||t.vitality===1000?"disabled":"")}</div>
    <details><summary>Дневник переходов</summary><p>${journeys[t.map][0]} · Сложность ${t.tier} · ${packs[t.kit][0]}. Зелье +35% здоровья.</p><p>${t.choices.map((x,j)=>chapters[journeys[t.map][2][j]].name+" — "+blessings[x][1]).join("<br>")||"Путь только начался."}</p><p>Уже отправлено · ${t.sentGold} золота, ${t.sentMetal} металла.</p></details>
    ${rest?"<p>Выберите действие перед следующим переходом.</p>"+camp:paths}
    ${t.step?`<div class="row">${bounty(t)}${button("bank","Забрать и уйти")}</div>`:button("withdraw","Отменить поход","line")}</section>`,"realm");
}
function bless(i){
  const t=s.trip;
  if(!t||t.choices.length!==t.step-1||!blessings[i])return;
  if(i===0){
    if(!t.food||t.vitality===1000)return;
    t.food--;t.vitality=Math.min(1000,t.vitality+450);
  }
  if(i===3)t.food+=3;
  if(i===5){
    const b=haul(t),gold=Math.floor(b.gold/2),metal=Math.floor(b.metal/2);
    t.sentGold+=gold;t.sentMetal+=metal;s.gold+=gold;s.bag.metal+=metal;
  }
  t.choices.push(i);update(journey);
}
function march(path){
  const t=s.trip;
  if(!t||t.step!==t.choices.length)return;
  if(t.path===null){
    if(!trails[path]||t.food<trails[path][1])return;
    t.path=path;t.food-=trails[path][1];save();
  }
  start(0,0,t);
}
function bank(){
  const t=s.trip;
  if(!t?.step)return;
  const b=haul(t),win=t.step===tripLength(t);
  s.gold+=b.gold;s.bag.metal+=b.metal;s.profile.diamonds+=b.diamonds;s.growth.books[1]+=b.books;
  const xp=(t.step+t.risks)*(22+5*t.level)*t.tier;
  addXP(s,xp);
  if(win){s.vault.den.stock[1]++;s.talentBooks[t.map]+=3;s.vault.stock[1]++;s.vault.stock[3+s.vault.path]+=t.map+1;s.trips++}
  s.trip=null;
  update(()=>modal(win?"Поход завершён":"Возвращение",`<div class="center"><img class="treasure" src="art/chest.svg" alt=""><h3>+${num(xp)} опыта</h3>${bounty(t)}<p>${win?talentBooks[t.map]+" ×3 · Кодекс мастера · Сердце первозверя · "+goods[3+s.vault.path]+" ×"+(1+t.map):"Добыча доставлена в лагерь."}</p>${button("journey","Новый поход","primary")}</div>`));
}
function finishJourney(f,win){
  const t=s.trip;
  if(!win)s.trip=null;
  else{
    t.step++;
    t.risks+=Math.min(2,t.path===3?0:t.path);
    if(t.path===2)t.cache++;
    if(t.path===3)t.food+=2;
    t.path=null;t.vitality=Math.ceil(1000*f.hp/f.a.health);s.wins++;
    countJob(s,2);
    for(const id of s.company.team)study(s,id,combatStudy(s,30*t.tier));
  }
  leave();
  if(!win){
    save();
    return modal("Отступление",`<p>Переход ${t.step+1}. Караван сохранил ${t.sentGold} золота и ${t.sentMetal} металла. Остальная добыча потеряна.</p>${button("journey","Снарядить новый поход","primary")}`);
  }
  if(t.step===tripLength(t))return bank();
  save();journey();
}
const travelActions={
  plan:i=>{routePlan=i;journey()},kit:i=>{kitPlan=i;journey()},
  danger:i=>{dangerPlan=Math.max(1,dangerPlan+(i?1:-1));journey()},
  potion:()=>{const t=s.trip;if(t?.potions&&t.vitality<1000){t.potions--;t.vitality=Math.min(1000,t.vitality+350);update(journey)}},
  withdraw:()=>{if(s.trip?.step===0){s.trip=null;update(journey)}},
};
