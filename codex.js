function xpBar() {
  const target = needed(s.level);
  return `<div class="xpRow"><b>Уровень ${s.level}</b><span>${num(s.xp)} / ${num(target)} опыта</span></div><div class="exp"><i style="width:${(100 * s.xp) / target}%"></i></div>`;
}
function filters() {
  modal(
    "Фильтр добычи",
    `<p>Разбирать новые предметы до выбранной редкости включительно. Улучшения по сумме характеристик сохраняются, пока есть место.</p>
 ${itemRarities.map((r, i) => button("filter:" + i, (i ? "До «" + itemRarities[i - 1].name + "»" : "Выключен") + (i === s.filter ? icon("check") : ""), i === s.filter ? "line on" : "line")).join("")}
 <p>Если рюкзак полон, любая новая добыча идёт на металл. Найденные предметы всегда попадают в коллекцию.</p>`,
    "bag",
  );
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
  const counts=gearGroups();
  const ready=counts.findLastIndex(n=>n>=3);
  forgeRank=Number.isInteger(rank)&&rank>=0&&rank<lastRank?rank:
    ready>=0?ready:Math.max(0,counts.findLastIndex(Boolean));
  ingredients=first?[first]:[];
  for(const it of candidates())if(ingredients.length<3&&!ingredients.includes(it))ingredients.push(it);
  showForge();
}
function candidates(){
  return s.bag.items.filter(it=>forgeable(it)&&it.set===forgeRank).sort((a,b)=>totalItemStats(a)-totalItemStats(b));
}
function chooseGear(i){
  const it=s.bag.items[i];
  if(!candidates().includes(it))return;
  if(ingredients.includes(it))ingredients=ingredients.filter(x=>x!==it);
  else if(ingredients.length<3)ingredients.push(it);
  else return warn("Сначала снимите выбор с одной из трёх вещей.");
  showForge();
}
function showForge(){
  const e=itemSets[forgeRank],next=itemSets[forgeRank+1];
  const groups=gearGroups().map((n,r)=>n||r===forgeRank?button("gearForge:"+r,
    itemSets[r].label+" · "+n,r===forgeRank?"on":n>=3?"ready":""):"").join("");
  const pick=it=>button("chooseGear:"+s.bag.items.indexOf(it),art(it)+itemTypes[it.type].name+
    "<b>"+num(totalItemStats(it))+"</b>","slot"+(ingredients.includes(it)?" pickedGear":""),`aria-pressed="${ingredients.includes(it)}"`);
  modal("Кузница",forgeTabs(3)+`<div class="forgeGroups">${groups}</div>
    <div class="center"><small>3 × ${e.label} → случайная вещь</small><h3 style="color:${next.color}">${next.label}</h3>
    <div class="mergeTray">${Array.from({length:3},(_,i)=>ingredients[i]?pick(ingredients[i]):'<span>+</span>').join("")}</div>
    <p>Каждая характеристика +${next.min}…${next.max} · 9 типов с равным шансом</p></div>
    ${button("craft","Перековать · "+ingredients.length+" / 3","primary",ingredients.length===3?"":"disabled")}
    <p>Нажмите на вещь, чтобы изменить выбор. Число под ней — сумма характеристик. Три выбранные вещи будут потрачены.</p>
    <div class="forgePool">${candidates().map(pick).join("")}</div>
    <p>Надетые, защищённые и божественные ★10 недоступны для перековки.</p>${button("gearRates","Шансы выпадения","line")}`,"bag");
}
function craft(){
  const pool=candidates();
  if(ingredients.length!==3||new Set(ingredients).size!==3||!ingredients.every(it=>pool.includes(it)))return;
  const result=makeGear(forgeRank+1,Math.floor(Math.random()*itemTypes.length));
  s.bag.items=s.bag.items.filter(it=>!ingredients.includes(it));
  ingredients=[];
  s.bag.items.push(result);
  discover(s,result);
  const e=itemSets[result.set];
  update(()=>modal("Перековано",`<div class="center forged">${art(result)}<h3 style="color:${e.color}">${itemName(result)}</h3>${e.label}</div>
    <div class="stats">${result.rolls.map((v,i)=>`<span>${itemStatNames[i]}<b>+${v}</b></span>`).join("")}</div>
    ${button("item:"+(s.bag.items.length-1),"Осмотреть","primary")}${button("gearForge","Продолжить крафт","line")}`,"bag"));
}
