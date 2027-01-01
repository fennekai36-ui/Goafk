const eggTypes=["Лесное","Стихийное","Древнее","Мифическое","Небесное"];
function eggArt(type){
  return type===4?'<i class="trailArt celestialEgg" aria-hidden="true"></i>':trailArt([2,0,1,3][type]);
}
const eggHours=[2,6,12,24,48],wildHours=[2,6,12,24];
const territories=["Охотничьи угодья","Логово дракона","Затонувшие пещеры","Проклятый лес","Лунные руины","Земли первозверей"];
const affinities=[2,0,1,2,3,0];
const trailPlans=["Разведка","Сбор","Охота","Руины","Штурм"];
const trailNotes=["+20% к шансу успеха","Вдвое больше корма","Редкое яйцо и дополнительные осколки","Больше книг и катализатор","Дополнительное снаряжение и сердце"];
const wildRoll=n=>Math.floor(Math.random()*n);
function denLoot(){
  const d=den(),v=s.vault,i=v.active<0?v.path*5:v.active;
  const pages=["rank","profile","tree","arts","kit","nest"];
  return [
    ...denGoods.map((name,k)=>[name,d.stock[k],trailArt(8+k),pages[k]==="nest"||v.levels[i]?"wild:"+pages[k]+":"+i+(k===4?":0":""):"pets:"+i]),
    ...d.eggs.map((n,k)=>[eggTypes[k]+" яйцо",n,eggArt(k),"wild:nest:"+i+":"+k]),
    ...d.pets.flatMap((p,j)=>p.shards?[["Осколки · "+petNames[j],p.shards,petFace(j),"pets:"+j]]:[]),
    ...d.bag.flatMap((n,x)=>n?[[gearKinds[kitSlot(x)]+" "+denRanks[kitTier(x)]+" · "+beastSets[x%3],n,trailArt(4+kitSlot(x)),v.active<0?"pets":"wild:kit:"+i+":"+kitSlot(x)]]:[])
  ];
}
function wildClock(){
  for(const el of dialog.querySelectorAll("[data-wild-end]")){
    const left=Math.max(0,Math.ceil((Number(el.dataset.wildEnd)-Date.now())/1000));
    el.disabled=!!left;
    el.textContent=left?chestTime(left):el.dataset.ready;
  }
}
function countdown(key,end,label){
  return button("wild:"+key,label,"primary",`data-wild-end="${end}" data-ready="${label}" disabled`);
}
function nest(i,type=den().eggs.findIndex(Boolean),path=petPath(i),boost=0,slot=den().nests.indexOf(null)){
  const d=den(),size=d.nests.length,cost=size*10;
  if(!eggTypes[type])type=0;
  if(slot<0||slot>=size||d.nests[slot])slot=d.nests.indexOf(null);
  const chance=boost?[40,40,20]:[65,28,7];
  const choose=(k,j,b,n=slot)=>"nest:"+[i,k,j,b,n].join(":");
  const places=Array.from({length:3},(_,j)=>{
    const x=d.nests[j];
    if(x)return `<div class="brood">${eggArt(x.type)}<small>${eggTypes[x.type]} · ${paths[x.path]}</small>${countdown("hatch:"+j,x.end,"Открыть")}</div>`;
    if(j>=size)return wildButton("nestInfo:"+i,icon("lock-keyhole")+"<small>Гнездо "+(j+1)+"</small>",true,"closedNest");
    return wildButton(choose(type,path,boost,j),(j===slot?eggArt(type):icon("plus"))+"<small>"+(j===slot?"Выбрано":"Свободно")+"</small>",true,j===slot?"nestPick":"");
  }).join("");
  const offers=chance.map((n,j)=>{
    const rank=type+j,id=path*5+Math.min(4,rank);
    return wildButton("forecast:"+[i,type,path,boost,slot,rank].join(":"),petFace(id)+
      `<strong>${denRanks[rank]} · ${n}%</strong><small>${petNames[id]}</small>`);
  }).join("");
  const ok=slot>=0&&d.eggs[type]&&d.stock[5]>=boost;
  modal("Инкубатор",`<section class="incubator">
    <div class="nursery">${places}</div>
    <div class="broodHead"><b>${eggTypes[type]} яйцо</b>${button("wild:nestInfo:"+i,"Гнёзда · "+size+"/3 "+icon("circle-help"),"innPlain")}</div>
    <div class="eggTray">${eggTypes.map((name,k)=>wildButton(choose(k,path,boost),eggArt(k)+"<b>×"+d.eggs[k]+"</b>",true,type===k?"on":"")).join("")}</div>
    <div class="broodPaths">${paths.map((name,j)=>wildButton(choose(type,j,boost),relic(12+j)+name,true,j===path?"on":"")).join("")}</div>
    <h3>Кто вылупится</h3><div class="broodOdds">${offers}</div>
    ${wildButton(choose(type,path,1-boost),trailArt(13)+" Катализатор ×"+d.stock[5]+icon(boost?"circle-check":"plus"),boost||d.stock[5],"boostToggle"+(boost?" on":""))}
    <small>Шанс двух старших рангов · ${boost?"60%":"35%"}${boost?" · Расход ×1":" · с катализатором 60%"}</small>
    ${wildButton("incubate:"+[i,type,path,boost,slot].join(":"),slot<0?"Все гнёзда заняты":!d.eggs[type]?"Нет яиц этого вида":"Начать · "+eggHours[type]+" ч",ok,"primary")}
  </section>`,"pets:"+i);
  dialog.classList.add("activityRoom");
  wildClock();
}
function nestInfo(i){
 const d=den(),size=d.nests.length;
 modal("Гнёзда",`<p>Выберите свободное гнездо, яйцо и стезю. Яйца дают стражи глав, охота и вылазки. Два старших исхода становятся вероятнее с катализатором. Повторный питомец приносит осколки и сохраняет лучший ранг.</p>
 <h3>Открыто · ${size} / 3</h3>
 ${size<3?`<p>Вылазки · ${d.runs} / ${size}　Эссенция · ${d.stock[0]} / ${size*10}</p>${wildButton("expand:"+i,"Открыть гнездо "+(size+1),d.runs>=size&&d.stock[0]>=size*10,"primary")}`:""}
 ${wildButton("lands:"+i,"Вылазки",true,"line")}`,"wild:nest:"+i);
}
function forecast(i,type,path,boost,slot,rank){
 const id=path*5+Math.min(4,rank),known=s.vault.levels[id];
 const back="wild:nest:"+[i,type,path,boost,slot].join(":");
 modal(petNames[id],`<div class="grove land${path}">${beastArt(id,0)}</div>
 <h3>${paths[path]} · ${denRanks[rank]}</h3><p>Шанс · ${(boost?[40,40,20]:[65,28,7])[rank-type]}% · ${known?"Повтор · осколки ×"+(5+3*rank):"Новый питомец"}</p>
 ${button(back,"К гнезду","primary")}`,back);
}
function expandNest(i){
  const d=den(),n=d.nests.length;
  if(n>=3||d.runs<n||d.stock[0]<10*n)return;
  d.stock[0]-=10*n;d.nests.push(null);update(()=>nest(i));
}
function incubate(i,type,path,boost,j=den().nests.indexOf(null)){
  const d=den();
  if(d.nests[j]!==null||!paths[path]||![0,1].includes(boost))return;
  if(j<0||!d.eggs[type]||d.stock[5]<boost)return;
  d.eggs[type]--;d.stock[5]-=boost;
  d.nests[j]={type,path,boost,roll:wildRoll(10000),end:Date.now()+eggHours[type]*3600000};
  update(()=>nest(i,type,path));
}
function hatch(j){
  const d=den(),x=d.nests[j],v=s.vault;
  if(!x||x.end>Date.now())return;
  d.nests[j]=null;
  const rank=x.type+Number(x.roll<(x.boost?6000:3500))+Number(x.roll<(x.boost?2000:700));
  const i=x.path*5+Math.min(rank,4),p=animal(i),extra=v.levels[i]?5+rank*3:0;
  p.rank=Math.max(p.rank,rank*6);p.shards+=extra;
  v.levels[i]||=1;
  if(v.active<0&&!busyPet(i)&&!d.support.includes(i))v.active=i;
  update(()=>petModal(i,"Пробуждение",`<div class="grove hatch land${x.path}"><div class="shellBreak">${eggArt(x.type).repeat(2)}</div>${beastArt(i,evoStage(v.levels[i]))}</div>
    <h3>${petNames[i]} · ${rankLabel(rank*6)}</h3><p>${extra?"Осколки +"+extra:"Новый питомец"}</p>${button("pets:"+i,"К питомцу","primary")}${wildButton("nest:"+i,"Гнёзда")}`));
}

function beastDrop(d,tier){
  const k=wildRoll(4),set=wildRoll(3);
  d.bag[k*24+tier*3+set]++;
  return gearKinds[k]+" "+denRanks[tier]+" · "+beastSets[set];
}
function denHunt(state,wins){
  const v=state.vault,d=v.den,k=wins%2?3:2;
  d.stock[k]++;d.stock[0]++;
  if(v.active>=0)d.pets[v.active].shards+=2;
  if(wins%3===0)d.eggs[0]++;
  const gear=beastDrop(d,Math.min(5,Math.floor(wins/10)));
  const loot=[[trailArt(4+gearKinds.findIndex(name=>gear.startsWith(name))),gear],[trailArt(8+k),denGoods[k]],[trailArt(8),"Эссенция зверя"]];
  if(v.active>=0)loot.push([petFace(v.active),petNames[v.active]+" · осколки ×2"]);
  if(wins%3===0)loot.push([eggArt(0),"Лесное яйцо"]);
  return loot;
}
function trailChance(ids,map,plan,time){
  const score=ids.reduce((n,id)=>n+Math.log2(1+beastStats(s,id).power/300)*3+(petPath(id)===affinities[map]?8:0),0);
  return Math.min(98,Math.max(10,Math.floor(43+score-map*9+[20,0,-6,-10,-15][plan]+time*4)));
}
function lands(i,map=0,plan=0,time=0,...ids){
  const d=den(),t=d.trip,active=packIds(s);
  const history=d.log?"<h3>Последний отчёт</h3><p>"+esc(d.log)+"</p>":"";
  if(t){
    petModal(i,territories[t.map],`<div class="denRoles">${t.ids.map(id=>"<div>"+petFace(id)+petNames[id]+"</div>").join("")}</div>
      <h3>${trailPlans[t.plan]} · ${wildHours[t.time]} ч · ${t.chance}%</h3>${countdown("arrive:"+i,t.end,"Встретить отряд")}${history}`);
    wildClock();return;
  }
  const route=(m,p,h,team=ids)=>"lands:"+[i,m,p,h,...team].join(":");
  const opts=(list,n,action)=>'<div class="denOptions">'+list.map((name,k)=>wildButton(action(k),name,true,n===k?"on":"")).join("")+'</div>';
  petModal(i,"Земли зверей",`<h3>${territories[map]} · ${paths[affinities[map]]}</h3>
    ${opts(territories,map,k=>route(k,plan,time))}
    ${wildButton("primal:"+i+":"+map,trailArt(15)+primalNames[map]+" · "+(d.wins[map]+1)+" ур. · следы "+d.marks[map],d.marks[map]>0&&s.vault.active>=0)}
    <small>Успех в этих землях открывает бой с первозверем. Для боя нужен вожак. След расходуется при победе.</small>
    <div class="denPick">${s.vault.levels.map((l,id)=>!l||active.includes(id)?"":wildButton(
      route(map,plan,time,ids.includes(id)?ids.filter(x=>x!==id):ids.concat(id)),petFace(id)+"<small>"+petNames[id]+"</small>",
      ids.length<3||ids.includes(id),ids.includes(id)?"chosen":"")).join("")}</div>
    <p>${ids.length} / 3 · Выберите свободных зверей вне стаи. Родная стихия даёт +8% за зверя. Уровень и экипировка повышают шансы.</p>
    ${opts(trailPlans,plan,k=>route(map,k,time))}<p>${trailNotes[plan]}</p>
    ${opts(wildHours.map(n=>n+" ч"),time,k=>route(map,plan,k))}
    <p>Дальние земли дают больше эссенции и более редкие яйца. Долгий путь увеличивает добычу. При неудаче остаются корм и опыт в виде книги.</p>
    ${wildButton("sendBeasts:"+[i,map,plan,time,...ids].join(":"),"Отправить · "+trailChance(ids,map,plan,time)+"%",ids.length===3,"primary")}${history}`);
}
function sendBeasts(i,map,plan,time,...ids){
  if(den().trip||ids.length!==3||new Set(ids).size!==3||ids.some(id=>!s.vault.levels[id]||packIds(s).includes(id)))return;
  den().trip={ids,map,plan,time,end:Date.now()+wildHours[time]*3600000,roll:wildRoll(100),chance:trailChance(ids,map,plan,time)};
  update(()=>lands(i));
}
function arrive(i){
  const d=den(),t=d.trip;
  if(!t||t.end>Date.now())return;
  const {map,plan,time,ids}=t,n=(time+1)*(map+1),win=t.roll<t.chance;
  d.trip=null;d.runs++;
  const food=5*n*(plan===1?2:1);
  s.vault.stock[2]+=food;
  const gains=[0,0,1,0,0,0],loot=["Корм ×"+food];
  if(win){
    d.marks[map]++;loot.push("След первозверя");
    gains[0]=n;gains[1]=Number(map>=2||time>=2)+Number(plan===4);
    gains[2]+=time;gains[3]=1+time+(plan===3?3:0);gains[5]=Number(plan===3||map===5);
    const shards=1+time+(plan===2?3:0);
    ids.forEach(id=>animal(id).shards+=shards);
    loot.push("Каждому по "+shards+" оск.");
    const egg=Math.min(4,Math.floor(map/2)+Number(time===3)+Number(plan===2));
    d.eggs[egg]++;loot.push(eggTypes[egg]+" яйцо");
    for(let k=0;k<(plan===4?2:1);k++)loot.push(beastDrop(d,Math.min(6,Math.floor((map+time)/2)+wildRoll(2))));
  }
  gains.forEach((v,k)=>{if(v){d.stock[k]+=v;loot.push(denGoods[k]+" ×"+v)}});
  d.log=[territories[map],trailPlans[plan],wildHours[time]+" ч",ids.map(id=>petNames[id]).join(", "),win?"Цель достигнута":"Отступление",...loot].join(" · ");
  update(()=>petModal(i,"Возвращение",`<h3>${win?"Успех":"Отступление"}</h3><p>${esc(d.log)}</p>${wildButton("lands:"+i,"Снова в путь",true,"primary")}`));
}
Object.assign(wildActions,{lands,sendBeasts,arrive,nest,nestInfo,forecast,incubate,hatch,expand:expandNest});

const primalNames=["Белый клык","Угольный змей","Морской владыка","Корень гибели","Пожиратель лун","Огненная корона"];
function primalEnemy(map){
  const depth=den().wins[map],base=opponent(8+map*18+depth*15,0,false);
  return {...base,id:[1,5,8,2,7,15][map],lord:[0,1,4,6,16,24][map],name:primalNames[map],
    primal:true,boss:true,depth,map,health:base.health*3,attack:Math.ceil(base.attack*1.35)};
}
function primal(i,map){
  if(!den().marks[map]||s.vault.active<0)return;
  const e=primalEnemy(map);
  petModal(i,"Первозверь",enemyRow(e)+"<p>Победа · сердце, осколки вожака и снаряжение. Следующее испытание станет сложнее.</p>"+wildButton("challenge:"+map,"В бой",true,"primary"));
}
function finishPrimal(f,win){
  const {map,depth}=f.e,d=den(),i=s.vault.active;
  let prize="След сохранён. Измените состав стаи и попробуйте ещё раз.";
  if(win&&d.marks[map]&&depth===d.wins[map]){
    d.marks[map]--;d.wins[map]++;d.stock[1]++;animal(i).shards+=5;
    prize="Сердце первозверя · "+petNames[i]+" ×5 · "+beastDrop(d,Math.min(7,1+Math.floor((map+depth)/2)));
  }
  save();leave();
  petModal(i,win?"Победа":"Отступление","<h3>"+primalNames[map]+"</h3><p>"+prize+"</p>"+wildButton("lands:"+i+":"+map,"К землям"));
}
Object.assign(wildActions,{primal,challenge:map=>{
  if(den().marks[map]&&s.vault.active>=0)start(s.stage,0,null,false,primalEnemy(map));
},remember(i,n){
  if(s.vault.active<0)return;
  den().presets[n]=packIds(s);stay(()=>packPage(i));
},recall(i,n){
  const team=den().presets[n];
  if(!team||team.some(busyPet))return;
  s.vault.active=team[0];den().support=team.slice(1);update(()=>packPage(i));
}});
