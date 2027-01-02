// The hall is shared. The member wallet, daily allowances and training belong to one player.
const guildCosts=[5000,10000,15000,20000,30000,45000,60000,75000,100000];
const hallCost=n=>guildCosts[n-1]??(100000+(n-9)*25000);
const guildDonations=[
  ["Обычный",20000,120,100,1],["Легендарный",2000,600,200,5],["Эпический",2000,1200,500,10]
];
const guildQuests=[
  ["Сделать взнос",1,30,"guild:1"],["Войти в подземелье",5,10,"guild:5"],
  ["Купить товар",5,15,"guild:4"],["Изучить навык",1,20,"guild:2"],["Начать охоту",10,2,"guild:6"]
];
const hallSkills=["Сила","Выносливость","Защита","Ловкость","Урон","Здоровье","Шанс крита","Урон крита"];
const hallStep=[8,8,8,8,5,50,.05,.25];
function guildDay(day){
  return {day,paid:0,claimed:0,shopVersion:2,stock:0,refresh:0,counts:[0,0,0,0,0]};
}
// Monday at 00:00 UTC. Count each quarter of each boss only once per day.
const hallWeek=day=>Math.floor((day+3)/7);
const huntPrizes=[
  [4,5,0,0],[12,10,1,0],[24,15,2,1],[48,25,3,2],[72,40,5,4]
];
const hallStances=[["Баланс",100,100],["Натиск",125,80],["Оборона",85,130]];
function hallBattleStats(a,stance){
  const [,attack,hp]=hallStances[stance];
  a.attack=Math.round(a.attack*attack/100);
  a.health=Math.round(a.health*hp/100);
  return a;
}
function hallProgress(member,day){
  member.stance??=0;
  member.cleared??=[];
  if(!member.season||member.season.week<hallWeek(day))member.season={week:hallWeek(day),score:0};
}
function hallTrophies(h,m,index,damage){
  const hp=hallEnemy(6,index,h.huntLevel).health;
  const before=h.damage[index],after=Math.min(hp,before+damage);
  h.damage[index]=after;
  const points=Math.floor(4*after/hp)-Math.floor(4*before/hp);
  const old=m.season.score;
  m.season.score+=points;
  for(const [goal,books,wood,seals] of huntPrizes){
    if(old>=goal||m.season.score<goal)continue;
    m.books+=books;m.wood+=wood;grantSeals(s.company,seals);
    hallLog(h,"Награда недели · "+goal+" трофеев · Книги ×"+books+" · Древесина ×"+wood+" · Свитки ×"+seals);
  }
  return points;
}
function newHall(legacy=0){
  const level=Math.max(1,legacy),day=today();
  return {shared:{id:crypto.randomUUID?.()??String(Date.now()),level,xp:0,name:"Чёрные лисы",notice:"Вместе у огня, вместе в бою.",tree:0,
    day,huntLevel:level,points:0,damage:[0,0,0],history:[],leader:"local",members:["local"]},
    member:{id:"local",stance:0,cleared:[],season:{week:hallWeek(day),score:0},contribution:0,tokens:0,books:0,wood:0,skills:Array(8).fill(0),daily:guildDay(day)}};
}
function readHall(raw,legacy,check,int){
  if(!raw)return newHall(legacy);
  const h=raw.shared,m=raw.member,d=m.daily;
  function text(x,n){check(typeof x==="string"&&x.length<=n);return x}
  function vec(v,limits){
    check(Array.isArray(v)&&v.length===limits.length);
    return v.map((x,j)=>int(x,limits[j]));
  }
  check(h.leader==="local"&&m.id==="local"&&h.members.length===1&&h.members[0]==="local");
  check(Array.isArray(h.history)&&h.history.length<=24);
  const level=int(h.level,1000000,1);
  const cleared=m.cleared??[];
  check(Array.isArray(cleared)&&cleared.length<=level&&new Set(cleared).size===cleared.length);
  return {shared:{id:text(h.id,64),name:text(h.name,24),notice:text(h.notice,120),leader:"local",members:["local"],
    level,xp:int(h.xp,hallCost(level)-1),tree:int(h.tree),huntLevel:int(h.huntLevel,level,1),day:int(h.day),points:int(h.points),
    damage:vec(h.damage,[undefined,undefined,undefined]),history:h.history.map(e=>({at:int(e.at),line:text(e.line,180)}))},
    member:{id:"local",stance:int(m.stance??0,2),cleared:cleared.map(i=>int(i,level-1)),
      season:{week:int(m.season?.week??hallWeek(d.day)),score:int(m.season?.score??0,84)},
      contribution:int(m.contribution),tokens:int(m.tokens),books:int(m.books),wood:int(m.wood),
      skills:vec(m.skills,Array(8).fill(level*50)),daily:{day:int(d.day),paid:int(d.paid,7),claimed:int(d.claimed,15),
        shopVersion:2,stock:d.shopVersion===2?int(d.stock,63):0,refresh:int(d.refresh),counts:vec(d.counts,guildQuests.map(q=>q[1]))}}};
}
function hallReset(g,day=today()){
  hallProgress(g.member,day);
  if(g.member.daily.shopVersion!==2)Object.assign(g.member.daily,{shopVersion:2,stock:0});
  if(g.shared.day<day)Object.assign(g.shared,{day,huntLevel:g.shared.level,points:0,damage:[0,0,0]});
  if(g.member.daily.day<day)g.member.daily=guildDay(day);
}
function hallLog(h,line){
  h.history.unshift({at:Date.now(),line});
  h.history.length=Math.min(24,h.history.length);
}
function hallEarn(state,xp,tokens,line){
  const {shared:h,member:m}=state.hall;
  m.tokens+=tokens;m.contribution+=tokens;
  if(h.xp+xp>=hallCost(h.level))collectIdle(state);
  h.xp+=xp;
  while(h.xp>=hallCost(h.level)){
    h.xp-=hallCost(h.level);h.level++;state.guild++;
    line+=" · Ур. "+h.level;
  }
  hallLog(h,state.profile.nickname+" · "+line+" · +"+xp+" XP");
}
function hallBonus(state){
  const a=state.hall.member.skills,r=Math.min(...a);
  return a.map((n,i)=>n*hallStep[i]+(i===2?2*r:i===4?4*r:0));
}
function guildActivity(d){return Math.min(120,d.counts.reduce((n,x,i)=>n+x*guildQuests[i][2],0))}
const hallResources=[
  ["Учебник тактики",10,300,200,()=>sigil(9),n=>s.growth.books[1]+=n],
  ["Фрукты роста",30,300,200,()=>growthArt(0),n=>s.growth.fruit+=n],
  ["Корм питомцев",100,150,100,()=>relic(11),n=>s.vault.stock[2]+=n],
  ["Древесина",1,150,100,()=>hallTimber(),n=>s.hall.member.wood+=n],
  ["Зелья опыта",50,240,160,()=>growthArt(1),n=>s.growth.potions+=n],
  ["Звёздная пыль",50,180,120,()=>heirArt(46),n=>s.war.dust+=n]
];
const hallRefreshPrice=d=>500*(d.refresh+1);
function hallStock(h,d){
  // Recreate the same offers and item stats on every visit, including after reload.
  let seed=0;
  for(const ch of h.id+"/"+d.day+"/"+d.refresh)seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const resources=hallResources.slice(),types=itemTypes.map((_,j)=>j);
  const pick=list=>list.splice(Math.floor(random()*list.length),1)[0];
  const offers=[];
  for(let row=0;row<2;row++){
    const [name,n,blue,red,pic,grant]=pick(resources);
    const rank=Math.floor(random()*9); // Common through Epic +5 inclusive
    const gear=makeGear(rank,pick(types),random);
    offers.push(
      {name:"Книги гильдии",n:10,gold:100000,pic:()=>hallIcon(1),grant:q=>s.hall.member.books+=q},
      {name,n,blue,red,pic,grant},
      {name:itemTypes[gear.type].name,gear,gold:25000*(rank+1),pic:()=>art(gear)}
    );
  }
  // Roll after generating both rows so existing offers keep their items.
  for(const slot of [1,4])delete offers[slot][random()<.5?"blue":"red"];
  return offers;
}
const hallBookCost=n=>3+Math.floor(n/10);
function hallTrain(m,level,id){
  let spent=0,count=0;
  do{
    const j=id===8?m.skills.indexOf(Math.min(...m.skills)):id;
    const cost=hallBookCost(m.skills[j]);
    if(m.skills[j]>=level*50||m.books<cost)break;
    m.books-=cost;spent+=cost;m.skills[j]++;count++;
  }while(id===8&&count<8);
  return {spent,count};
}
function hallDue(h,d){
  return [1,6,16,120].map((goal,i)=>!(d.claimed&(1<<i))&&(i===3?guildActivity(d):h.points)>=goal);
}
function hallCollect(i,h,m,d){
  if(!hallDue(h,d)[i])return "";
  d.claimed|=1<<i;
  if(i===0)m.tokens+=200;
  if(i===1)s.profile.diamonds+=2000;
  if(i===2)s.company.seals+=3;
  if(i===3){s.profile.diamonds+=50;m.books+=3;m.tokens+=150;hallEarn(s,500,0,"Активность дня")}
  return ["Знаки +200","Алмазы +2 000","Свитки +3","50 алмазов · 3 книги · 150 знаков · 500 XP"][i];
}
function hallAction(kind,i){
  const {shared:h,member:m}=s.hall,d=m.daily;
  if(d.day!==today()||h.day!==today()){guild();return warn("Начался новый день. Проверьте обновлённые задания.")}
  const mark=j=>d.counts[j]=Math.min(guildQuests[j][1],d.counts[j]+1);
  let page=1,msg="";
  if(kind==="pay"){
    const offer=guildDonations[i];
    if(!offer||d.paid&(1<<i))return;
    const [name,cost,tokens,xp,points]=offer;
    if(i===0){if(s.gold<cost)return warn("Недостаточно золота");s.gold-=cost}
    else if(!spendDiamonds(cost,i===2))return warn("Недостаточно алмазов");
    d.paid|=1<<i;h.points+=points;mark(0);
    hallEarn(s,xp,tokens,name+" взнос");
    msg="Вклад +"+tokens+" · Гильдия +"+xp+" XP";
  }else if(kind==="claim"){
    if(!Number.isInteger(i)||i<0||i>4)return;
    msg=(i===4?[0,1,2,3]:[i]).map(j=>hallCollect(j,h,m,d)).filter(Boolean).join(" · ");
    if(!msg)return;
    if(i===4)page=0;
  }else if(kind==="wood"){
    if(!m.wood)return;
    page=3;m.wood--;h.tree++;
    hallEarn(s,800,80,"Мировое древо");msg="+800 XP · +80 знаков";
  }else if(kind==="train"){
    if(!Number.isInteger(i)||i<0||i>8)return;
    const {spent,count}=hallTrain(m,h.level,i);
    if(!count)return warn("Нужны книги или следующий уровень гильдии");
    mark(3);page=2;msg="Улучшений +"+count+" · Потрачено книг "+spent;
  }else if(kind==="buy"){
    page=4;
    if(i===6){
      const cost=hallRefreshPrice(d);
      if(!Number.isSafeInteger(cost)||m.tokens<cost)return warn("Недостаточно знаков гильдии");
      m.tokens-=cost;d.refresh++;d.stock=0;msg="Товары обновлены";
    }else{
      const slot=i;
      if(!Number.isInteger(slot)||slot<0||slot>=6||d.stock&(1<<slot))return;
      const item=hallStock(h,d)[slot];
      if(item.gear&&s.bag.items.length>=capacity(s))return warn("Освободите место в рюкзаке");
      if(item.gold){
        if(s.gold<item.gold)return warn("Недостаточно золота");
        s.gold-=item.gold;
      }else if(!spendDiamonds(item.red??item.blue,!!item.red))return warn("Недостаточно алмазов");
      if(item.gear){
        s.bag.items.push(item.gear);discover(s,item.gear);
        msg=itemName(item.gear)+" · В рюкзаке";
      }else{
        item.grant(item.n);
        msg=item.name+" ×"+item.n;
      }
      d.stock|=1<<slot;mark(2);
    }
  }else if(kind==="edit"){
    if(m.id!==h.leader||!dialog.querySelector("#hallName"))return;
    const name=$("#hallName").value.trim(),notice=$("#hallNotice").value.trim();
    if(!name||name.length>24||notice.length>120)return warn("Укажите название до 24 символов");
    h.name=name;h.notice=notice;page=0;hallLog(h,"Глава обновил сведения о гильдии");
  }else return;
  update(()=>guild(page,msg));
}

function hallEnemy(page,i,level){
  const hunt=page===6,rank=hunt?i+level:i+1;
  const id=hunt?[3,12,8][i]:[0,9,3,7,10,5,11,4,16,8][i%10];
  const health=Math.round((hunt?2200:180)*rank**2.75);
  const attack=Math.round((hunt?12:10)*rank**2.1);
  return {hall:page,index:i,name:hunt?["Рыцарь пепла","Владыка орды","Змей кальдеры"][i]:chapters[i%25].lord,
    health,attack,id,lord:hunt?null:i%25,boss:true,zone:hunt?2:1,day:today()};
}
function hallFight(code){
  const {shared:h,member:m}=s.hall,d=m.daily,page=code<0?6:5,i=code<0?-code-1:code;
  const hunt=page===6,j=hunt?4:1;
  if(fight||!Number.isInteger(i)||i<0||i>=(hunt?3:h.level)||d.counts[j]>=guildQuests[j][1])return;
  if(d.day!==today())return guild(page);
  const e=hallEnemy(page,i,hunt?h.huntLevel:h.level);
  if(hunt)e.health-=h.damage[i];
  if(e.health<=0)return;
  d.counts[j]++;save();
  start(0,0,null,false,e);
}
function hallDungeonLoot(index,count){
  const {shared:h,member:m}=s.hall;
  if(!m.cleared.includes(index))m.cleared.push(index);
  m.books+=count*(index+1);
  for(let n=0;n<count;n++)if(index>=3||Math.random()<.25)m.wood++;
  const xp=count*(100+25*index);
  hallEarn(s,xp,count*(50+10*index),(count>1?"Блиц ×"+count:"Победа")+" · Зал "+(index+1));
  return xp;
}
function hallSweep(i){
  const {shared:h,member:m}=s.hall,d=m.daily,count=5-d.counts[1];
  if(fight||count<=0||i>=h.level||!m.cleared.includes(i))return;
  if(d.day!==today())return guild(5);
  d.counts[1]+=count;
  const xp=hallDungeonLoot(i,count);
  update(()=>guild(5,"Блиц ×"+count+" · +"+xp+" XP гильдии"));
}
function finishHall(f,win){
  const e=f.e,{shared:h,member:m}=s.hall,i=e.index,hunt=e.hall===6;
  let msg="Поражение · награда за победу не выдана";
  if(e.day!==today())msg="Смена дня · испытание завершено";
  else{
    let trophies=0;
    if(hunt){
      const damage=win?e.health:Math.max(0,e.health-f.enemy);
      trophies=hallTrophies(h,m,i,damage);
      msg="Урон "+num(damage)+" · здоровье врага сохранено";
    }
    if(win){
      earnBond(s.company.team,1);
      const xp=hunt?250*(i+1):hallDungeonLoot(i,1);
      if(hunt){
        m.books+=2*(i+1);
        s.profile.diamonds+=10*(i+1);
        hallEarn(s,xp,100*(i+1),"Победа · "+e.name);
      }
      msg="Победа · +"+xp+" XP гильдии";
    }
    if(trophies)msg+=" · Трофеи +"+trophies;
  }
  save();leave();guild(e.hall,msg);
}

const hallIcon=i=>`<i class="guildItem" style="background-position:${50*i}% 50%" aria-hidden="true"></i>`;
const hallTimber=()=>hallIcon(2);
const hallBar=(n,max)=>`<div class="hallGauge"><i style="width:${Math.min(100,n*100/max)}%"></i></div>`;
const hallBook=(n)=>hallIcon(1)+num(n);
const hallCoin=(n)=>hallIcon(0)+num(n);
const hallPages=["Зал","Взносы","Навыки","Строительство","Лавка гильдии","Подземелье","Охота гильдии","Участники","Управление","Летопись"];
let hallChosen=0,hallFloor=0;
function guild(page=0,msg=""){
  if(!hallPages[page])page=0;
  const g=s.hall;
  hallReset(g);
  const h=g.shared,m=g.member,d=m.daily;
  const content=[hallHome,hallGifts,hallCircle,hallTree,hallShop,hallCaves,hallHunt,hallMembers,hallEdit,hallHistory];
  const tabs=hallPages.slice(0,3).map((name,i)=>button("guild:"+i,name,i===page?"current":"",'aria-pressed="'+(page===i)+'"')).join("");
  modal(page<3?"Гильдия":hallPages[page],`<section class="guildRoom" data-page="${page}">
    ${page<3?`<div class="hallTabs">${tabs}</div>`:""}
    ${msg?`<div class="hallResult" role="status">${esc(msg)}</div>`:""}
    ${content[page](h,m,d)}
    </section>`,page<3?"city":"guild");
  if([0,1,4,5,6].includes(page)){
    const clock=document.createElement("small");
    clock.id="guildClock";clock.hidden=page===0;
    dialog.querySelector(".hallPad").append(clock);
    guildClockTick();
  }
}
function guildClockTick(){
  const clock=$("#guildClock");
  if(!clock)return;
  if(s.hall.member.daily.day<today())return guild(Number(clock.closest(".guildRoom").dataset.page));
  clock.textContent="До обновления · "+chestTime(Math.ceil(((today()+1)*86400000-Date.now())/1000));
}
function hallBanner(h){
  const next=hallCost(h.level);
  return `<div class="guildBanner hallPic0"><small>Гильдия · Ур. ${h.level}</small><strong>${esc(h.name)}</strong>
    <div>Глава · ${esc(s.profile.nickname)}</div>
    <div class="hallXp">Опыт ${num(h.xp)} / ${num(next)}${hallBar(h.xp,next)}</div></div>`;
}
function hallHome(h,m,d){
  const due=hallDue(h,d).filter(Boolean).length;
  const defeated=h.damage.filter((n,i)=>n>=hallEnemy(6,i,h.huntLevel).health).length;
  return hallBanner(h)+`<div class="hallPad">
    ${button("guild:8",`<span><small>Объявление гильдии</small>${esc(h.notice||"Написать объявление")}</span>`+icon("chevron-right"),"guildNotice")}
    ${toolsRow([["guild:7","Участники",atlas(3)],["guild:4","Лавка",hallIcon(0)],["guild:3","Стройка",hallTimber()],["guild:9","Летопись",painted(4)]])}
    <div class="guildTrips">${button("guild:5","<b>Подземелье</b><small>Вызовы · "+(5-d.counts[1])+"/5</small>","hallPic2")}
    ${button("guild:6","<b>Охота</b><small>Побеждено · "+defeated+"/3</small>","hallPic3")}</div>
    ${button("guild:1","Активность дня · "+guildActivity(d)+" / 120"+icon("chevron-right"),"guildActivity")}
    ${hallBar(guildActivity(d),120)}
    ${due?button("hallAll",icon("sparkles")+"Забрать награды · "+due,"primary"):""}
    <div class="hallLinks">${button("tower","Башня")}${button("journey","Поход")}${button("errands","Поручения")}</div>
    </div>`;
}
function hallGifts(h,m,d){
  const activity=guildActivity(d);
  return `<div class="hallPad">
    <div class="hallLine"><b>Ур. ${h.level} · ${num(h.xp)} / ${num(hallCost(h.level))} XP</b><span>${hallCoin(m.tokens)}</span></div>
    ${hallBar(h.xp,hallCost(h.level))}
    <div class="hallWallet">${coin} ${num(s.gold)} ${gem} ${num(s.profile.diamonds)} ${redGem} ${num(s.gifts.red)}</div>
    ${guildDonations.map(([name,cost,tok,xp,n],i)=>{
      const paid=d.paid&(1<<i);
      return `<div class="hallGift giftTone${i}">${[treasureArt(11),gem,redGem][i]}<div><b>${name}</b>
      <small>${hallCoin(tok)} · +${xp} XP</small><small>Взнос +${n}</small></div>
      ${button("hallPay:"+i,paid?"Внесено":[coin,gem,redGem][i]+num(cost),"",paid?"disabled":'aria-label="Внести '+cost+' '+["золота","алмазов","красных алмазов"][i]+'"')}</div>`
    }).join("")}
    <small>Раз в день за каждый вид. Красные алмазы покрывают нехватку синих.</small>
    <h3>Взносы дня · ${h.points}</h3>
    ${hallBar(h.points,16)}<div class="hallGifts">${[1,6,16].map((n,i)=>button("hallClaim:"+i,`<span>${[hallCoin(200),gem+"2 000",campaignIcon(0)+"3"][i]}</span><small>${d.claimed&(1<<i)?"Получено":n+" очк."}</small>`,"",h.points<n||d.claimed&(1<<i)?"disabled":"")).join("")}</div>
    <h3>Активность · ${activity} / 120</h3>${hallBar(activity,120)}
    ${guildQuests.map(([title,max,n,link],i)=>button(link,`<span>${title}<small>${d.counts[i]} / ${max} · +${n} за раз</small></span>`+icon(d.counts[i]===max?"circle-check":"chevron-right"),"hallTask")).join("")}
    <p>За 120 очков · 500 XP гильдии, 50 алмазов, 150 знаков и 3 книги.</p>
    ${button("hallClaim:3",d.claimed&8?"Получено":"Забрать награду дня","primary",activity<120||d.claimed&8?"disabled":"")}
    </div>`;
}
function hallTree(h,m){
  const n=s.capital.districts[4],[gold,metal]=buildCost(n);
  return `<div class="guildBanner hallPic1"><small>Строительство</small><strong>Мировое древо</strong>Вкладов · ${num(h.tree)}</div>
    <div class="hallPad"><h3>Древесина · ${hallTimber()} ${num(m.wood)}</h3>
    <p>Одна связка даёт 800 XP гильдии и 80 знаков. Древесину можно получить в подземелье и в лавке.</p>
    ${button("hallBuild","Внести древесину","primary",m.wood?"":"disabled")}
    <div class="hallLinks">${button("guild:5","Подземелье")}${button("guild:4","Лавка")}</div>
    <h3>Дом искателей · Ур. ${n}</h3>
    <p>Золото за этаж башни · +${50*n} → +${50*(n+1)}</p>
    <small>В запасе ${coin} ${num(s.gold)} · ${icon("anvil")} ${num(s.bag.metal)}</small>
    ${button("buildDistrict:4","Расширить "+coin+num(gold)+icon("anvil")+num(metal),"line")}
    <p>Доход гильдии · +${num(s.guild*120)} золота/ч. Каждый новый уровень добавляет 120 золота/ч.</p></div>`;
}
function hallShop(h,m,d){
  const refresh=hallRefreshPrice(d);
  return `<div class="hallPad">
    <div class="hallWallet">${coin} ${num(s.gold)} ${gem} ${num(s.profile.diamonds)} ${redGem} ${num(s.gifts.red)}</div>
    <div class="guildMarket">${hallStock(h,d).map((item,i)=>{
      const sold=d.stock&(1<<i),set=item.gear&&itemSets[item.gear.set];
      const price=(code,icon,cost,available)=>button("hallBuy:"+code,icon+num(cost),"",available<cost?"disabled":"");
      return `<article style="--tint:${set?.color|| (item.gold?"#f5c379":"#88dfd8")}">
        ${item.pic()}<strong>${item.name}</strong><small>${set?set.label:"×"+item.n}</small>
        <div>${sold?"<span>Куплено</span>":item.gold?price(i,coin,item.gold,s.gold):
          item.red?price(i,redGem,item.red,s.gifts.red):price(i,gem,item.blue,diamondBalance())}</div>
        </article>`
    }).join("")}</div>
    <small>Нехватку синих алмазов покроют красные.</small>
    <div class="hallLine"><span>В наличии ${hallCoin(m.tokens)}</span>
    ${button("hallBuy:6","Обновить "+hallCoin(refresh),"",m.tokens<refresh?"disabled":"")}</div>
    <small>Шаг цены +500 знаков. В 00:00 UTC — бесплатная смена товаров и сброс цены.</small></div>`;
}
function hallCircle(h,m){
  const j=hallChosen,n=m.skills[j],r=Math.min(...m.skills),cost=hallBookCost(n),max=h.level*50;
  const preview=hallTrain({...m,skills:m.skills.slice()},h.level,8),bonus=hallBonus(s);
  const label=i=>bonus[i].toLocaleString("ru",{maximumFractionDigits:2})+(i>=6?"%":"");
  return `<div class="hallPad">
    <div class="hallLine"><span>Предел · ${max}</span>${button("guild:4",hallBook(m.books)+icon("chevron-right"))}</div>
    <div class="guildCircle"><div class="hallCore">Созвездие<b>★ ${r}</b><small>Урон +${4*r}<br>Защита +${2*r}</small></div>
    ${m.skills.map((rank,i)=>{
      const a=i*Math.PI/4;
      return button("hallSkill:"+i,talentArt(i%3,i+1)+"<b>+"+rank+"</b>",i===j?"chosen":"",`style="left:${50+39*Math.sin(a)}%;top:${50-39*Math.cos(a)}%" aria-label="${hallSkills[i]} · ${rank}"`)
    }).join("")}</div>
    <div class="hallLine"><b>${hallSkills[j]} +${label(j)}</b><small>За уровень +${hallStep[j].toLocaleString("ru")}${j>=6?"%":""}</small></div>
    <div class="hallLinks">${button("hallTrain:"+j,n>=max?"Предел":"Улучшить "+hallBook(cost),"primary",n>=max||m.books<cost?"disabled":"")}
    ${button("hallTrain:8","Быстро ×"+preview.count+" "+hallBook(preview.spent),"",preview.count?"":"disabled")}</div>
    <small>Быстрое улучшение поднимает самые слабые навыки, до восьми раз. Уровень созвездия равен минимальному рангу.</small>
    <div class="hallSummary">${hallSkills.map((name,i)=>`<span>${name} <b>+${label(i)}</b></span>`).join("")}</div>
    <small>Бонус созвездия уже включён в итоговые значения.</small></div>`;
}
function hallStrategy(page,m){
  const a=stats(s);innBuff(a);hallBattleStats(a,m.stance);
  const [,atk,hp]=hallStances[m.stance];
  const change=n=>n===100?"":(n>100?" +":" ")+(n-100)+"%";
  return `<div class="hallStrategy">
    <div>${hallStances.map(([name],i)=>button("hallStance:"+(10*page+i),name,"",'aria-pressed="'+(m.stance===i)+'"')).join("")}</div>
    <small>${icon("sword")} ${num(a.attack)}${change(atk)} &nbsp; ${icon("heart")} ${num(a.health)}${change(hp)}</small>
    </div>`;
}
function hallFormation(page){
  const c=s.company;
  return `<details class="hallFormation"><summary>Боевой строй <span>${lineFaces(c.team)}</span>${icon("chevron-right")}</summary>
    <p>В бой идёт ваш активный отряд. Первая позиция командует.</p>
    ${c.squads.map((ids,i)=>ids.length?`<div class="squadRow"><span>${lineFaces(ids)}</span>${button("hallTeam:"+(page*10+i),"Взять")}</div>`:"").join("")}
    ${button("squads","Настроить составы","line")}</details>`;
}
function hallCaves(h,m,d){
  const j=Math.min(hallFloor,h.level-1),e=hallEnemy(5,j,h.level),start=Math.max(0,j-1);
  return `<div class="guildBanner hallPic2"><small>Подземелье · Ур. ${j+1}</small><strong>${e.name}</strong>
    <div>${icon("heart")} ${num(e.health)} · ${icon("sword")} ${num(e.attack)}</div></div>
    <div class="hallPad"><div class="hallLine">Выберите зал <b>Вызовы · ${5-d.counts[1]}/5</b></div>
    <div class="hallFloors">${[start,start+1,start+2].map(i=>{
      const foe=hallEnemy(5,i,h.level);
      return button("hallSelect:"+i,`<small>Ур. ${i+1}</small><i class="foe" style="${portraitFor(foe)}"></i><span>${i>=h.level?icon("lock-keyhole"):hallCoin(50+10*i)}</span>`,i===j?"chosen":"",i>=h.level?"disabled":"")
    }).join("")}</div>
    <small>Каждый уровень гильдии открывает следующий зал.</small>
    <h3>За победу</h3><div class="hallWallet">${hallCoin(50+10*j)} ${hallBook(j+1)} +${100+j*25} XP</div>
    <p>${hallTimber()} Древесина · шанс ${j>=3?100:25}%</p>
    <small>${traits[e.id][0]} · ${traits[e.id][1]}</small>
    ${hallStrategy(5,m)}
    <div class="hallLinks">${button("hallFight:"+j,icon("swords")+"В бой","primary",d.counts[1]>=5?"disabled":"")}
    ${m.cleared.includes(j)?button("hallSweep:"+j,"Блиц ×"+(5-d.counts[1]),"",d.counts[1]>=5?"disabled":""):""}</div>
    <small>${m.cleared.includes(j)?"Блиц тратит все оставшиеся вызовы. Верность даёт только бой.":"Победите в этом зале, чтобы открыть блиц."}</small>
    ${hallFormation(5)}
    <small>Попытка списывается при входе в бой. Обновление в 00:00 UTC.</small></div>`;
}
function hallSeason(m){
  const {score,week}=m.season,next=huntPrizes.find(([n])=>n>score);
  const end=new Date((week*7+4)*86400000).toLocaleDateString("ru-RU",{day:"numeric",month:"long",timeZone:"UTC"});
  return `<details class="huntWeek"><summary>${icon("trophy")} Трофеи недели · ${score}${next?" / "+next[0]:" · Все награды"}${icon("chevron-right")}</summary>
    <p>За каждые 25% здоровья босса получаете трофей. Награды зачисляются автоматически. Новая неделя начнётся ${end} в 00:00 UTC.</p>
    ${huntPrizes.map(([goal,b,w,n])=>`<div class="hallLine"><b>${goal} ${score>=goal?"✓":""}</b><span>${hallBook(b)} ${w?hallTimber()+w:""} ${n?campaignIcon(0)+n:""}</span></div>`).join("")}</details>
    ${hallBar(score,next?.[0]??score)}`;
}
function hallHunt(h,m,d){
  return `<div class="hallPad"><div class="hallLine">Вызовы · ${10-d.counts[4]}/10 <small>Смена в 00:00 UTC</small></div>
    ${hallSeason(m)}${hallStrategy(6,m)}
    ${h.damage.map((lost,i)=>{
      const e=hallEnemy(6,i,h.huntLevel),hp=Math.max(0,e.health-lost);
      return `<article class="hallBoss" style="--bossRow:${i*50}%">
        <details><summary><b>${e.name}</b></summary><small>${traits[e.id][1]}</small></details><span>${traits[e.id][0]} · ${icon("heart")} ${num(hp)} / ${num(e.health)} · ${icon("sword")} ${num(e.attack)}</span>
        ${hallBar(hp,e.health)}
        <div class="hallLine"><span>${hallCoin(100*(i+1))} ${hallBook(2*(i+1))} ${gem}${10*(i+1)}</span>
        ${button("hallFight:"+(-i-1),hp?"В бой":"Побеждён","",!hp||d.counts[4]>=10?"disabled":"")}</div>
        <small>Урон · ${num(lost)} · За победу +${250*(i+1)} XP</small></article>`
    }).join("")}
    ${hallFormation(6)}<small>При поражении урон сохраняется. Отступление расходует попытку без зачёта урона. Каждый босс приносит награду один раз в день.</small></div>`;
}
function hallEdit(h){
  return `<div class="hallPad"><label>Название<input id="hallName" maxlength="24" value="${esc(h.name)}"></label>
    <label>Объявление<textarea id="hallNotice" maxlength="120" rows="4">${esc(h.notice)}</textarea></label>
    ${button("hallEdit","Сохранить","primary")}</div>`;
}
function hallMembers(h,m){
  return hallBanner(h)+`<div class="hallPad"><h3>Участники · ${h.members.length}</h3>
    <div class="hallLine"><b>${esc(s.profile.nickname)}</b><small>Глава · Ур. ${s.level}</small></div>
    <div class="hallLine">БР ${num(stats(s).power)}<span>Вклад · ${num(m.contribution)}</span></div>
    <p>Локальная гильдия. Приглашения и совместные сражения станут доступны после подключения сервера.</p>
    ${button("guild:8","Управление","line")}</div>`;
}
function hallHistory(h){
  return `<div class="hallPad">${h.history.map(e=>`<p><small>${new Date(e.at).toLocaleString("ru-RU")}</small><br>${esc(e.line)}</p>`).join("")||"Здесь появятся записи о взносах, строительстве и победах."}
    <details><summary>Опыт до следующего уровня</summary>${guildCosts.map((n,i)=>`<div class="hallLine">Ур. ${i+2}<b>${num(n)} XP</b></div>`).join("")}<small>После 10-го уровня цена каждого перехода увеличивается на 25 000 XP.</small></details></div>`;
}
const hallActions={guild,hallSweep,hallAll:()=>hallAction("claim",4),
  hallStance:code=>{
    const page=Math.floor(code/10),i=code%10;
    if(![5,6].includes(page)||!hallStances[i])return;
    s.hall.member.stance=i;stay(()=>guild(page));
  },
  hallPay:i=>hallAction("pay",i),hallClaim:i=>hallAction("claim",i),
  hallBuild:()=>hallAction("wood"),hallBuy:i=>hallAction("buy",i),hallTrain:i=>hallAction("train",i),
  hallEdit:()=>hallAction("edit"),hallFight,hallSkill:i=>{if(hallSkills[i]){hallChosen=i;guild(2)}},
  hallTeam:code=>{
    const ids=s.company.squads[code%10],page=Math.floor(code/10);
    if(!ids?.length||![5,6].includes(page))return;
    s.company.team=ids.slice();update(()=>guild(page,"Боевой строй изменён"));
  },
  hallSelect:i=>{if(i>=0&&i<s.hall.shared.level){hallFloor=i;guild(5)}}};
