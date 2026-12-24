const manuals=["Полевые записи","Учебник тактики","Трактат мастера"];
const bookXP=[50,300,1800];
const attrNames=["Сила","Стойкость","Техника"];
const modes=["Наставничество","Караван","Рудокопы"];
const guildCost=()=>15+s.guild*3;
function newGrowth(){
  return {
    hero:[0,0,0,0], slots:Array(9).fill(0), arts:Array(8).fill(0),equip:[0,4],
    builds:[null,null,null], xp:blankRoster(), drills:Array.from({length:allies.length},()=>[0,0,0]),
    books:[5,1,0], focus:0, minutes:0, tickets:2, reports:[], day:0, daily:[0,0,0,0], paid:[],
    errand:null, huntDay:0, bosses:Array(25).fill(0), elite:0, patrols:0
  };
}
function expandLessons(g){
  if(g.xp?.length===18 && g.drills?.length===18){
    while(g.xp.length<allies.length){g.xp.push(0);g.drills.push([0,0,0])}
  }
}
function readGrowth(data,check,int){
  const g=newGrowth();
  const vector=(v,n,max=Number.MAX_SAFE_INTEGER)=>{
    check(Array.isArray(v)&&v.length===n);
    return v.map(x=>int(x,max));
  };
  expandLessons(data);
  for(const key of ["hero","slots","arts","xp","books","daily","bosses"]) g[key]=vector(data[key],g[key].length);
  for(const key of ["tickets","day","huntDay","elite","patrols"])g[key]=int(data[key]);
  g.focus=int(data.focus,2);g.minutes=int(data.minutes,59);
  check(Array.isArray(data.drills)&&data.drills.length===allies.length);
  g.drills=data.drills.map(v=>vector(v,3));
  check(Array.isArray(data.paid)&&data.paid.length<=4);
  g.paid=vector(data.paid,data.paid.length,3);
  const pair=v=>{
    const ids=vector(v,2,7);
    check(ids[0]<4&&ids[1]>=4);
    return ids;
  };
  g.equip=pair(data.equip);
  check(Array.isArray(data.builds)&&data.builds.length===3);
  g.builds=data.builds.map(v=>v===null?null:pair(v));
  if(data.errand){
    const e=data.errand;
    g.errand={id:int(e.id,allies.length-1),route:int(e.route,2),until:int(e.until)};
  }
  check(Array.isArray(data.reports)&&data.reports.length<=10);
  g.reports=data.reports.map(r=>{
    check(typeof r.name==="string"&&r.name.length<80);
    return {name:r.name,win:!!r.win,turn:int(r.turn),damage:int(r.damage),taken:int(r.taken),cards:vector(r.cards,r.cards.length,allies.length-1)};
  });
  return g;
}
function sigil(i){
  return `<i class="sigil" style="background-position:${i%4*100/3}% ${Math.floor(i/4)*100/3}%"></i>`;
}
const slotType=[2,1,1,2,3,3,1,0,0];
const slotBonus=[8,10,12,12];
function trainingStats(state,i){
  const g=state.growth, resonance=Math.floor(Math.min(...g.slots)/5);
  return g.hero[i]*[5,7,9,9][i]+resonance*30+g.slots.reduce((a,n,k)=>a+(slotType[k]===i?n*slotBonus[i]:0),0);
}
function trainingPrice(kind,k,rank){
  const start={hero:35,slots:12,arts:65,skills:50}[kind];
  return start*(rank+1)+Math.floor(rank*rank*(kind==="slots"?.6:2));
}
let batchSize=1;
function priceOf(kind,k){
  const rank=(kind==="skills"?s.skills:s.growth[kind])[k];
  let total=0;
  for(let n=0;n<batchSize;n++)total+=trainingPrice(kind,k,rank+n);
  return total;
}
function buyRank(kind,i,view){
  const ranks=kind==="skills"?s.skills:s.growth[kind];
  if(!Number.isInteger(ranks[i]))return;
  const price=priceOf(kind,i);
  const metal=kind==="slots";
  if(price>(metal?s.bag.metal:s.gold))return warn(metal?"Не хватает металла":"Не хватает золота");
  if(metal)s.bag.metal-=price; else s.gold-=price;
  ranks[i]+=batchSize;
  stay(view);
}
function stay(view){
  const top=dialog.scrollTop;
  update(view);
  dialog.scrollTop=top;
}
function bulk(view,metal=false){
  return `<div class="bulk"><b>${metal?icon("anvil")+num(s.bag.metal):coin+num(s.gold)}</b>${[1,10,50].map(n=>button("bulk:"+(100*view+n),"×"+n,n===batchSize?"on":"")).join("")}</div>`;
}
function training(){
  modal("Тренировка",xpBar()+bulk(0)+itemStatNames.map((name,i)=>
    `<div class="trainRow">${sigil([13,12,4,14][i])}<div><b>${name} · ${s.growth.hero[i]}</b><small>${["Урон","Здоровье","Поглощение","Критический удар"][i]} · +${[5,7,9,9][i]*batchSize} к характеристике</small></div>${button("trainHero:"+i,coin+num(priceOf("hero",i)))}</div>`).join("")+
    toolsRow([["reports","Журнал",painted(4)],["mastery","Таланты",sigil(15),unspent(s)]]),"hero");
}

// Cumulative XP. Each new level costs 40, 60, 80 ... without a level cap.
const xpFloor=n=>10*n*(n+3);
function follower(state,i){
  const g=state.growth, xp=g.xp[i], earned=Math.floor((Math.sqrt(9+.4*xp)-3)/2);
  const [force,life,skill]=g.drills[i],tier=Math.floor(earned/5);
  const star=Math.max(0,state.company.copies[i]-1);
  return {level:earned+1,tier,xp:xp-xpFloor(earned),need:xpFloor(earned+1)-xpFloor(earned),
    force:earned+force*3+tier*2+star*5,life:earned*2+life*6+tier*4+star*10,
    skill:earned+skill*3+tier*2+Math.max(0,star-2)*5};
}
function study(state,i,amount){
  if(!state.company.copies[i])return;
  const old=follower(state,i);
  state.growth.xp[i]+=amount;
  const fresh=follower(state,i);
  if(fresh.tier>old.tier) state.growth.books[1]+=fresh.tier-old.tier;
}
function partyBoost(state){
  let damage=0,life=0;
  for(const i of state.company.team){
    const f=follower(state,i);
    damage+=f.force*.35;
    life+=f.life*.2;
  }
  return {damage,life};
}
function rewardStudy(state,stage,arena){
  const boss=!arena&&locate(stage).boss, amount=arena?45:boss?60:12+Math.floor(stage/10);
  for(const i of state.company.team)study(state,i,amount);
  const book=arena?1:boss?2:(stage+1)%5===0?0:-1;
  if(book>=0)state.growth.books[book]++;
  if(boss)state.growth.bosses[locate(stage).chapter]++;
  countDaily(state,0);
  return [state.company.team.length?("Отряд +"+amount+" XP"):"",manuals[book]].filter(Boolean).join(" · ");
}
function schoolDesk(i){
  const c=s.company;
  if(!c.copies[i])return;
  const g=s.growth,f=follower(s,i);
  modal(allies[i][0]+" · Обучение",`<div class="pupil">${face(i)}<div><b>Уровень ${f.level} · Ранг ${f.tier+1}</b><p>${num(f.xp)} / ${num(f.need)} XP</p><div class="exp"><i style="width:${100*f.xp/f.need}%"></i></div></div></div>
    <p>На уровне ${(f.tier+1)*5+1} · новый ранг, рост всех характеристик и учебник тактики. Опыт дают победы, поручения и сундук AFK.</p>
    <div class="library">${manuals.map((title,j)=>button("readBook:"+(i*3+j),sigil(8+j)+`<b>+${bookXP[j]} XP</b><small>${title} · ${g.books[j]}</small>`,"",g.books[j]?"":"disabled")).join("")}</div>
    ${button("scribe","Переплётная мастерская","line")}
    <h3>Характеристики</h3><small>В запасе ${coin} ${num(s.gold)}</small>
    ${attrNames.map((name,j)=>{
      const value=[f.force,f.life,f.skill][j],price=drillCost(g.drills[i][j]);
      return `<div class="trainRow">${sigil([13,12,15][j])}<div><b>${name} · ${value}</b><small>${["+3 · Урон героя и турнир","+6 · Здоровье героя и турнир","+3 · Поддержка при розыгрыше"][j]}</small></div>${button("drill:"+(i*3+j),coin+num(price))}</div>`;
    }).join("")}
    <p>В отряде · +${(f.force*.35).toFixed(1)}% урона и +${(f.life*.2).toFixed(1)}% здоровья. При розыгрыше ещё ${f.skill}% атаки героя урона.</p>
    `,"inspectAlly:"+i);
}
const drillCost=n=>60*(n+1)+5*n*n;
function drill(code){
  const i=Math.floor(code/3),j=code%3, row=s.growth.drills[i],cost=drillCost(row[j]);
  if(!s.company.copies[i]||s.gold<cost)return warn("Не хватает золота");
  s.gold-=cost;row[j]++;stay(()=>schoolDesk(i));
}
function readBook(code){
  const i=Math.floor(code/3),j=code%3;
  if(!s.company.copies[i]||!s.growth.books[j])return;
  s.growth.books[j]--;
  study(s,i,bookXP[j]);
  stay(()=>schoolDesk(i));
}
const starPrice=rank=>5*rank*(rank+1);
function starPanel(i){
  const c=s.company,n=c.copies[i],owned=c.shards[i],price=starPrice(n);
  return `<div class="starPanel">
    <strong>★ ${n}</strong>
    <div><b>Осколки · ${owned} / ${price}</b><div class="exp"><i style="width:${Math.min(100,100*owned/price)}%"></i></div></div>
    ${button("ascend:"+i,icon("chevrons-up")+"★"+(n+1),"rise",`aria-label="Повысить до ${n+1} звёзд" ${owned<price?"disabled":""}`)}
    </div><small>За звезду +5 силы · +10 стойкости${n>=3?" · +5 техники":n===2?" · пробуждение":""}</small>
    <div class="exchange"><small>Печати · ${c.seals}</small>${button("shardTrade:"+i,"1 печать → 5 осколков","",c.seals?"":"disabled")}</div>
    <details><summary>Где взять осколки</summary><p>Повторный призыв даёт 10, поручения — 2, 6 или 18. Каждый полный час AFK даёт по одному всем троим в отряде. Начиная с четвёртой звезды растёт и техника.</p></details>`;
}
function shardTrade(i){
  const c=s.company;
  if(!c.copies[i]||!c.seals)return;
  c.seals--;c.shards[i]+=5;
  stay(()=>inspectAlly(i));
}
function ascend(i){
  const c=s.company,price=starPrice(c.copies[i]);
  if(!c.copies[i]||c.shards[i]<price)return;
  c.shards[i]-=price;c.copies[i]++;
  stay(()=>inspectAlly(i));
}
function scribe(){
  const b=s.growth.books;
  modal("Переплётная",`<p>Соберите пять младших томов в один старший. Переплёт даёт 20% дополнительного опыта.</p>`+
  manuals.map((name,j)=>`<div class="trainRow">${sigil(j+8)}<div><b>${name} · ${b[j]}</b><small>${bookXP[j]} XP</small></div>${j<2?button("bindBooks:"+j,"5 → 1","",b[j]<5?"disabled":""):""}</div>`).join("")+button("errands","Поручения спутникам","line"),"company");
}
function bindBooks(i){
  const b=s.growth.books;
  if(![0,1].includes(i)||b[i]<5)return;
  b[i]-=5;b[i+1]++;update(scribe);
}

const moveset=[
  ["Раскол",3,"Удар на 200% атаки. За уровень ещё 18%."],
  ["Пламя",4,"Удар на 120% + 15% за уровень. Поджог на 3 хода, сочетается с Эйром."],
  ["Жатва",4,"Удар на 140% + 14% за уровень. Возвращает 40% нанесённого урона."],
  ["Молот",5,"Удар на 180% + 22% за уровень. Прерывает следующую атаку врага."],
  ["Защита",4,"Блок 80% на ход и лечение 12% здоровья. Ещё 5 здоровья за уровень."],
  ["Живица",5,"Верните 25% здоровья и ещё 12 за уровень. Два хода регенерации, без блока."],
  ["Шипы",5,"Блок 80% и контрудар на 110% атаки + 16% за уровень."],
  ["Купол",4,"Барьер в 20% здоровья + 15 за уровень. Ослабляет два удара. Совместим с Солом."],
];
let skillTab=0;
function skills(){
  const g=s.growth;
  modal("Умения",`<div class="skillTabs">${["Атака","Поддержка","Основы","Наборы"].map((n,i)=>button("skillTab:"+i,n,i===skillTab?"on":"")).join("")}</div>`+
    (skillTab===3?g.builds.map((pair,i)=>`<div class="row"><div><b>Набор ${i+1}</b><p>${pair?pair.map(j=>moveset[j][0]).join(" + "):"Свободен"}</p></div>${button("loadArts:"+i,"Взять","",pair?"":"disabled")}${button("saveArts:"+i,"Записать")}</div>`).join(""):
    bulk(2)+(skillTab===2?[["Клинок","8% урона",13],["Стойкость","10% здоровья",12],["Ярость","25% атаки к любой атакующей технике",11]].map(([name,label,id],i)=>
      `<div class="trainRow">${sigil(id)}<div><b>${name} · ${s.skills[i]}</b><small>+${label} за уровень</small></div>${button("learn:"+i,coin+num(priceOf("skills",i)))}</div>`).join("")+button("mastery","Мастерство · "+unspent(s),"line"):
    moveset.map(([name,cd,desc],i)=>Math.floor(i/4)!==skillTab?"":`<div class="tech"><div class="trainRow">${sigil(i)}<div><b>${name} · ${g.arts[i]}</b><small>Перезарядка · ${cd} хода</small></div>
    ${button("equipArt:"+i,g.equip.includes(i)?"Выбрано":"Взять",g.equip.includes(i)?"on":"")}</div>
    <div class="techCost"><small>${desc}</small>${button("trainArt:"+i,coin+num(priceOf("arts",i)))}</div></div>`).join("")))+
    `<p>В бою · ${g.equip.map(i=>moveset[i][0]).join(" и ")}. Ручная атака добавляет 50% базового урона. «Основы» действуют с любым набором.</p>`);
}
function special(manual=false){
  const f=fight,i=s.growth.equip[0],n=s.growth.arts[i];
  f.charge=moveset[i][1];
  const damage=Math.ceil(f.a.attack*([2,1.2,1.4,1.8][i]+n*[.18,.15,.14,.22][i]+(manual?.5:0)+s.skills[2]*.25));
  if(i===1) f.burn+=3;
  if(i===2) f.hp=Math.min(f.a.health,f.hp+Math.ceil(Math.min(f.enemy,damage)*.4));
  if(i===3) f.freeze++;
  strikeTechnique(f,i,damage);
}
function strikeTechnique(f,i,damage){
  hit(1,damage,true);
  if(!f.enemy)finish(true);
  else renderFight(moveset[i][0]+" · "+damage+" урона");
}
function guard(){
  const f=fight,i=s.growth.equip[1],n=s.growth.arts[i];
  f.guard=moveset[i][1];
  f.shield=i===4||i===6;
  if(i===4||i===5){
    const heal=Math.ceil(f.a.health*(i===5?.25:.12)+n*(i===5?12:5));
    f.hp=Math.min(f.a.health,f.hp+(f.e.id===13?Math.ceil(heal/2):heal));
    if(i===5)f.regen+=2;
  }
  if(i===6)return strikeTechnique(f,i,Math.ceil(f.a.attack*(1.1+.16*n)));
  if(i===7){
    f.barrier+=Math.ceil(f.a.health*.2+15*n);
    f.chain+=2;
  }
  renderFight(moveset[i][0]);
}
function arena(){
  const next=s.arena+1, league=Math.floor(s.arena/8)+1;
  modal("Арена",`<div class="banner" style="${zone(3)}"></div><h3>${icon("trophy")} Лига ${league} · ${s.arena%8}/8</h3>
    <p>Победы · ${s.arena}. Следующий ранг — ${ranks[(next-1)%8]}. За каждого восьмого соперника вы переходите в новую лигу.</p>
    ${enemyRow(opponent(0,next))}<p>${coin} ${num(next*120)} · ${gem} 10 · ${num(battleXP(s,0,next))} XP · Учебник</p>
    ${button("duel","Начать дуэль","primary")}`,"realm");
}
function idleExtras(state,minutes){
  const units=Math.floor((state.growth.minutes+minutes)/60);
  return {units,lesson:minutes*(1+Math.floor(state.stage/20))*(state.growth.focus===0?2:1)};
}
function settleExtras(state,r){
  const g=state.growth;
  g.minutes=(g.minutes+r.minutes)%60;
  g.tickets+=r.units;
  g.books[0]+=r.units;
  for(const id of state.company.team){study(state,id,r.lesson);state.company.shards[id]+=r.units}
  countDaily(state,1,r.minutes);
}
function setFocus(i){
  if(!modes[i]||i===s.growth.focus)return;
  const r=collectIdle(s);s.growth.focus=i;
  update(idle);
  if(r.minutes)notify(receipt(r));
}
function sweepOffer(n){
  if(n>=s.stage)return "";
  return `<h3>Быстрый рейд · ${s.growth.tickets} бил.</h3>
    <p>За билет · ${coin} ${num(stageGold(n,s.stage))}, ${num(battleXP(s,n))} XP и предмет. Один билет в час в сундуке AFK.</p>
    <div class="actions">${[1,5,10].map((k,j)=>button("sweep:"+(3*n+j),"Рейд ×"+k,"",s.growth.tickets>=k?"":"disabled")).join("")}</div>`;
}
function sweep(code){
  const n=Math.floor(code/3),count=[1,5,10][code%3],g=s.growth;
  if(n<0||n>=s.stage||!count||g.tickets<count)return;
  g.tickets-=count;g.patrols+=count;
  let items=0;
  const before=s.bag.metal,level=s.level;
  for(let i=0;i<count;i++){
    s.gold+=stageGold(n,s.stage);addXP(s,battleXP(s,n));
    if(loot(s))items++;
    for(const id of s.company.team)study(s,id,10);
  }
  update(()=>modal("Рейд завершён",`<h3>${count} побед · ${coin} ${num(stageGold(n,s.stage)*count)}</h3><p>Опыт героя +${num(battleXP(s,n)*count)} · уровни +${s.level-level}. Спутники +${count*10} XP. В рюкзаке новых вещей · ${items}. Металл +${s.bag.metal-before}.</p>${button("bag","Рюкзак","primary")}${sweepOffer(n)}`,"story"));
}
const today=()=>Math.floor(Date.now()/86400000);
function countDaily(state,i,amount=1){
  const g=state.growth;
  if(g.day<today()){g.day=today();g.daily.fill(0);g.paid=[]}
  g.daily[i]+=amount;
}
const goals=[["Победы в кампании или на арене",5],["Минуты добычи AFK",60],["Переходы похода",3],["Победа на охоте",1]];
function contracts(){
  countDaily(s,0,0);
  const g=s.growth;
  modal("Контракты",`<p>Обновление в полночь UTC. Каждый контракт даёт учебник тактики и 5 алмазов. За все четыре — ещё трактат мастера.</p>`+
    goals.map(([name,n],i)=>`<div class="trainRow">${sigil(9)}<div>${name}<small>${Math.min(n,g.daily[i])}/${n}</small></div>${g.paid.includes(i)?icon("check"):button("payDaily:"+i,"Забрать","",g.daily[i]<n?"disabled":"")}</div>`).join(""),"quests");
}
function payDaily(i){
  countDaily(s,0,0);
  const g=s.growth;
  if(!goals[i]||g.paid.includes(i)||g.daily[i]<goals[i][1])return;
  g.paid.push(i);s.profile.diamonds+=5;g.books[1]++;
  if(g.paid.length===4)g.books[2]++;
  update(contracts);
}
function logFight(f,win){
  s.growth.reports.unshift({name:f.e.name,turn:f.turn+Number(win),win,damage:f.dealt||0,taken:f.received||0,cards:[...f.played||[]]});
  s.growth.reports.length=Math.min(10,s.growth.reports.length);
}
function reports(){
  modal("Журнал боёв",s.growth.reports.map(r=>`<div class="row"><div><b>${esc(r.name)} · ${r.win?"Победа":"Поражение"}</b><p>Урон ${num(r.damage)} · Получено ${num(r.taken)}<br>${r.cards.map(i=>allies[i][0]).join(" · ")}</p></div><small>Ход ${r.turn}</small></div>`).join("")||"<p>Здесь появятся последние десять боёв.</p>","training");
}
const jobShards=[2,6,18];
const jobs=[["Разведка",15,0],["Сопровождение",60,1],["Поиск реликвий",240,2]];
let courier;
function errands(id){
  const c=s.company,g=s.growth,e=g.errand;
  if(c.copies[id])courier=id;
  if(!c.copies[courier])courier=c.copies.findIndex(Boolean);
  if(e){
    const left=Math.max(0,Math.ceil((e.until-Date.now())/60000));
    return modal("Поручение",`<div class="pupil">${face(e.id)}<b>${allies[e.id][0]} · ${jobs[e.route][0]}</b></div>
      <p>Осталось минут · ${left}. Награда · ${manuals[e.route]} и ${bookXP[e.route]} XP · Осколки ×${jobShards[e.route]}.</p>
      ${button(left?"errands":"retrieve",left?"Проверить":"Забрать","primary")}`,"company");
  }
  modal("Поручения",courier<0?"<p>Сначала призовите спутника.</p>":`<p>Выберите спутника. Поручение идёт в реальном времени, карта остаётся в бою. Активно одно задание.</p>
    <div class="agentList">${allies.map(([name],i)=>c.copies[i]?button("errands:"+i,face(i)+name,courier===i?"on":""):"").join("")}</div>
    <h3>${allies[courier][0]}</h3>
    ${jobs.map(([name,time,j])=>button("sendScout:"+(courier*3+j),sigil(8+j)+`<span>${name} · ${time} мин<small>${manuals[j]} · +${bookXP[j]} XP · Осколки ×${jobShards[j]}</small></span>`,"trooper")).join("")}`,"company");
}
function sendScout(code){
  const id=Math.floor(code/3),route=code%3;
  if(s.growth.errand||!s.company.copies[id])return;
  s.growth.errand={id,route,until:Date.now()+jobs[route][1]*60000};
  update(errands);
}
function retrieve(){
  const g=s.growth,e=g.errand;
  if(!e||Date.now()<e.until)return;
  s.company.shards[e.id]+=jobShards[e.route];g.books[e.route]++;study(s,e.id,bookXP[e.route]);g.errand=null;
  update(()=>schoolDesk(e.id));
}
const growthActions={
  training,skills,contracts,payDaily,reports,sweep,errands,sendScout,retrieve,schoolDesk,bindBooks,scribe,readBook,drill,ascend,shardTrade,setFocus,
  bulk:code=>{batchSize=code%100;stay([training,()=>showHero(openSlot),skills][Math.floor(code/100)])},
  trainHero:i=>buyRank("hero",i,training),trainSlot:i=>i===openSlot&&buyRank("slots",i,()=>showHero(i)),
  trainArt:i=>buyRank("arts",i,skills),learn:i=>buyRank("skills",i,skills),
  skillTab:i=>{skillTab=i;skills()},
  equipArt:i=>{s.growth.equip[Math.floor(i/4)]=i;stay(skills)},
  saveArts:i=>{s.growth.builds[i]=s.growth.equip.slice();update(skills)},
  loadArts:i=>{if(s.growth.builds[i])s.growth.equip=s.growth.builds[i].slice();update(skills)}
};
