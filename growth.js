const manuals=["Полевые записи","Учебник тактики","Трактат мастера"];
const bookXP=[50,300,1800];
const attrNames=["Сила","Стойкость","Техника"];

const guildCost=()=>15+s.guild*3;
function newGrowth(){
  return {
    hero:[0,0,0,0], slots:Array(9).fill(0), arts:Array(8).fill(0),equip:[0,4],
    builds:[null,null,null], xp:blankRoster(), drills:Array.from({length:allies.length},()=>[0,0,0]),
    fruit:0,potions:0,essence:0,pending:blankRoster(),books:[5,1,0], minutes:0, tickets:2, reports:[],
    errand:null, huntDay:0, bosses:Array(25).fill(0), elite:0, patrols:0
  };
}
function expandLessons(g){
  g.fruit??=0;g.potions??=0;g.essence??=0;g.pending??=blankRoster();
  if([18,45].includes(g.xp?.length) && g.drills?.length===g.xp.length){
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
  for(const key of ["hero","slots","arts","xp","books","bosses"]) g[key]=vector(data[key],g[key].length);
  for(const key of ["tickets","huntDay","elite","patrols"])g[key]=int(data[key]);
  g.fruit=int(data.fruit);g.potions=int(data.potions);g.essence=int(data.essence,potionXP-1);
  g.pending=vector(data.pending,allies.length,Math.max(...bookXP));
  g.pending.forEach((v,i)=>{
    if(v){
      const earned=Math.floor((Math.sqrt(9+.4*g.xp[i])-3)/2);
      check((earned+2)%20===0&&g.xp[i]===xpFloor(earned+1)-1);
    }
  });
  g.minutes=int(data.minutes,59);
  check(Array.isArray(data.drills)&&data.drills.length===allies.length);
  g.drills=data.drills.map(v=>vector(v,3));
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
    return {detail:r.detail==null?null:vector(r.detail,13),name:r.name,win:!!r.win,turn:int(r.turn),damage:int(r.damage),taken:int(r.taken),cards:vector(r.cards,r.cards.length,allies.length-1)};
  });
  return g;
}
function sigil(i){
  if(i>=8&&i<=10)return archiveArt(i-8,"sigil");
  return `<i class="sigil" style="background-position:${i%4*100/3}% ${Math.floor(i/4)*100/3}%"></i>`;
}
const slotType=[2,1,1,2,3,3,1,0,0];
const slotBonus=[8,10,12,12];
function trainingStats(state,i){
  const g=state.growth, resonance=Math.floor(Math.min(...g.slots)/5);
  return trainedBonus(i,g.hero[i])+resonance*30+g.slots.reduce((a,n,k)=>a+(slotType[k]===i?n*slotBonus[i]:0),0);
}
function trainingPrice(kind,k,rank){
  // Exponential early progression, then quadratic to keep long saves playable.
  if(kind==="slots")return Math.ceil(300*1.22**Math.min(rank,25)*(1+Math.max(0,rank-25)/9)**2)+75*rank;
  return 35*(rank+1)+2*rank*rank;
}
let batchSize=1;
function priceOf(kind,k){
  const rank=s.growth[kind][k];
  let total=0;
  for(let n=0;n<batchSize;n++)total+=trainingPrice(kind,k,rank+n);
  return kind==="slots"?Math.ceil(total*(vip()>=17?85:vip()>=9?95:100)/100):total;
}
function buyRank(kind,i,view){
  const ranks=s.growth[kind];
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
  return `<div class="bulk"><b>${view===2?relic(9)+num(s.vault.stock[0])+relic(10)+num(s.vault.stock[1]):metal?icon("anvil")+num(s.bag.metal):coin+num(s.gold)}</b>${[1,10,50].map(n=>button("bulk:"+(100*view+n),"×"+n,n===batchSize?"on":"")).join("")}</div>`;
}
function trainedBonus(i,n){
  return [5,7,9,9][i]*(n+5*Math.floor(n/10));
}
function training(){
  const cards=itemStatNames.map((name,i)=>{
    const lv=s.growth.hero[i],after=lv+batchSize,cost=priceOf("hero",i);
    const base=trainedBonus(i,lv),gain=trainedBonus(i,after)-base;
    const steps=Math.floor(after/10)-Math.floor(lv/10);
    return `<article style="--hallPic:${i%2*100}% ${Math.floor(i/2)*100}%">
      <div><h3>${name} <small>Ур. ${num(lv)}</small></h3>
      <span>${["Урон","Здоровье","Поглощение","Шанс крита"][i]} · ${name.toLowerCase()} +${num(base)}</span>
      <progress max="10" value="${lv%10}"></progress>
      <small>${steps?"Рубежей в покупке · "+steps:"Ещё "+(10-lv%10)+" ур. до бонуса +"+trainedBonus(i,5)}</small></div>
      ${button("trainHero:"+i,"<strong>+"+num(gain)+"</strong><span>"+coin+num(cost)+"</span>","drillBtn",cost>s.gold?"disabled":"")}
    </article>`;
  }).join("");
  modal("Тренировочный зал",`<section class="trainingHall">
    ${bulk(0)}
    <div class="drills">${cards}</div>
    <p>Каждый 10-й уровень даёт дополнительно пять шагов развития. Бонус уже включён в прирост.</p>
    ${toolsRow([["reports","Журнал",painted(4)],["mastery","Таланты",sigil(15),unspent(s)]])}</section>`,"hero");
  dialog.classList.add("activityRoom");
}
// Cumulative XP. Each new level costs 40, 60, 80 ... without a level cap.
const xpFloor=n=>10*n*(n+3);
function follower(state,i,copies=state.company.copies[i]){
  const g=state.growth, xp=g.xp[i], earned=Math.floor((Math.sqrt(9+.4*xp)-3)/2);
  const [force,life,skill]=g.drills[i],tier=Math.floor(earned/5);
  const star=Math.max(0,copies-1);
  const boost=bonuses[quality[i]];
  const scaled=n=>Math.ceil(n*(100+boost)/100);
  return {level:earned+1,tier,xp:xp-xpFloor(earned),need:xpFloor(earned+1)-xpFloor(earned),
    force:scaled(earned+force*3+tier*2+star*5)+quality[i],life:scaled(earned*2+life*6+tier*4+star*10)+2*quality[i],
    skill:scaled(earned+skill*3+tier*2+Math.max(0,star-2)*5)};
}
const fruitCosts=[50,100,200,400,800,1500,2000,3000,4000,5000,7500,10000,15000,20000,25000];
const fruitCost=level=>fruitCosts[level/20-1]??25000+5000*(level/20-15);
const potionXP=50;
const growthArt=k=>`<i class="growthArt ${k?"xpFlask":"fruit"}" aria-hidden="true"></i>`;
function bottleXP(state,amount){
  const g=state.growth,total=g.essence+amount;
  const made=Math.floor(total/potionXP);
  g.essence=total%potionXP;
  g.potions+=made;
  return made;
}
function combatPotions(state,xp,count=state.company.team.length){
  return bottleXP(state,combatStudy(state,xp)*count);
}
function nextBreak(f){return 20*(Math.floor(f.level/20)+1)}
const growthStars=level=>level<100?0:Math.max(1,Math.floor(level/20)-5);
function canTrainLevel(state,i){
  const stars=state.company.copies[i];
  return stars>0&&!state.growth.pending[i]&&stars>=growthStars(follower(state,i).level);
}
function study(state,i,amount){
  if(!canTrainLevel(state,i))return;
  const old=follower(state,i),g=state.growth,limit=xpFloor(nextBreak(old)-1);
  // Keep the last point and any surplus in reserve until the fruit is spent.
  const total=g.xp[i]+amount;
  g.xp[i]=Math.min(total,limit-1);
  g.pending[i]=total-g.xp[i];
  const fresh=follower(state,i);
  if(fresh.tier>old.tier)g.books[1]+=fresh.tier-old.tier;
}
function growAlly(i){
  const g=s.growth,stored=g.pending[i];
  if(!s.company.copies[i]||!stored)return;
  const level=nextBreak(follower(s,i)),cost=fruitCost(level);
  if(g.fruit<cost||s.company.copies[i]<growthStars(level))return;
  g.fruit-=cost;
  g.pending[i]=0;
  // A large tome may carry the companion into the next rank.
  const tier=follower(s,i).tier;
  g.xp[i]+=stored;
  g.books[1]+=follower(s,i).tier-tier;
  update(()=>schoolDesk(i));
  celebrate(allies[i][0]+" · Ур. "+follower(s,i).level);
}
function partyBoost(state,all=false){
  let damage=0,life=0,extra=0;
  const c=state.company;
  for(const i of all?c.copies.keys():c.team){
    if(!c.copies[i])continue;
    const f=follower(state,i);
    damage+=f.force*.35;
    life+=f.life*.2;
    // A card, its technique (including the artifact) and tournament loyalty ranks.
    if(all)extra+=8*(1+f.skill+6*state.war.levels[i]+Math.floor((c.bond[i]+5)/10));
  }
  return {damage,life,extra};
}
function rewardStudy(state,stage,arena,fresh){
  const boss=!arena&&locate(stage).boss, amount=combatPotions(state,arena?45:boss?60:12+Math.floor(stage/10));
  const book=arena?1:!fresh?-1:boss?2:(stage+1)%5===0?0:-1;
  if(book>=0)state.growth.books[book]++;
  if(boss)state.growth.bosses[locate(stage).chapter]++;
  countJob(state,0);
  return [amount?("Зелья опыта ×"+amount):"",manuals[book]].filter(Boolean).join(" · ");
}
function schoolDesk(i){
  if(!s.company.copies[i])return;
  const g=s.growth,f=follower(s,i),level=nextBreak(f),cost=fruitCost(level),ready=g.pending[i]>0;
  const stars=s.company.copies[i],required=growthStars(level),behind=stars<growthStars(f.level);
  const missing=xpFloor(level-1)-g.xp[i],count=Math.min(g.potions,Math.ceil(missing/potionXP));
  modal(allies[i][0]+" · Обучение",`<section class="studyRoom">
    <div class="pupil">${face(i)}<div><b>Ур. ${f.level} · Ранг ${f.tier+1}</b><p>${num(ready?f.need:f.xp)} / ${num(f.need)} XP</p><div class="exp"><i style="width:${ready?100:100*f.xp/f.need}%"></i></div></div></div>
    <div class="breakPoint">${growthArt(0)}<div><b>Рост до ур. ${level}</b><small>${num(g.fruit)} / ${num(cost)} фруктов</small>
    ${required?`<small class="growthStars ${stars>=required?"met":""}">★ ${stars} / ${required}</small>`:""}</div>
    ${stars<required?button("inspectAlly:"+i,"Звёзды "+icon("chevron-right")):ready&&g.fruit>=cost?button("growAlly:"+i,"Открыть","primary"):button("tower","В башню "+icon("chevron-right"))}</div>
    ${behind||ready&&stars<required?`<p>Для ${behind?"продолжения обучения":"перехода на ур. "+level} нужно ★ ${behind?growthStars(f.level):required}. Повысьте звёзды в карточке спутника. Опыт сохранён.</p>`:ready?`<p>Для перехода на ур. ${level} потратьте ${num(cost)} фруктов роста. ${g.pending[i]>1?"Остаток "+num(g.pending[i]-1)+" XP перенесётся.":""}</p>`:
    `<div class="xpDose">${growthArt(1)}<div><b>Зелья ×${num(g.potions)}</b><small>+${potionXP} XP за шт.</small></div>
      ${button("drink:"+i,"×1","",count?"":"disabled")}${count>1?button("drinkMax:"+i,"×"+num(count),"primary",'aria-label="Применить до порога роста"'):""}</div>
    <div class="library">${manuals.map((title,j)=>button("readBook:"+(i*3+j),sigil(8+j)+`<b>+${bookXP[j]} XP</b><small>${title} · ${g.books[j]}</small>`,"",g.books[j]?"":"disabled")).join("")}</div>`}
    <div class="studyLinks">${button("scribe","Переплёт")}${button("growthSteps","Пороги роста")}</div>
    <details><summary>Как получать опыт</summary><p>Книги и зелья применяются вручную. За бои и сбор AFK отряд наполняет зелья. Сейчас ${g.essence} из ${potionXP} XP до следующего. В башне есть готовые зелья и фрукты. Каждые 5 уровней дают ранг и учебник тактики.</p></details>
    <h3>Тренировки за зелья</h3><small>В запасе · ${num(g.potions)}</small>
    ${attrNames.map((name,j)=>{
      const value=[f.force,f.life,f.skill][j],price=drillCost(g.drills[i][j]);
      return `<div class="trainRow">${sigil([13,12,15][j])}<div><b>${name} · ${value}</b><small>${["Урон героя и турнир","Здоровье героя и турнир","Удар при розыгрыше"][j]}</small></div>${button("drill:"+(i*3+j),growthArt(1)+num(price),"",g.potions>=price?"":"disabled")}</div>`;
    }).join("")}
    <p>В отряде · +${(f.force*.35).toFixed(1)}% урона и +${(f.life*.2).toFixed(1)}% здоровья. При розыгрыше ещё ${f.skill}% атаки героя урона.</p>
    </section>`,"inspectAlly:"+i);
  dialog.querySelector(".studyRoom").dataset.ally=i;
}
function growthSteps(){
  const i=Number(dialog.querySelector(".studyRoom")?.dataset.ally);
  if(!s.company.copies[i])return;
  const level=follower(s,i).level;
  modal("Пороги роста",`<div class="breakPoint">${growthArt(0)}<b>Фрукты роста · ${num(s.growth.fruit)}</b></div>
    <div class="stepsGrid">${Array.from({length:15},(_,k)=>20*(k+1+Math.max(0,Math.floor(level/20)-14))).map(n=>`<span class="${n<=level?"passed":n===nextBreak({level})?"current":""}">Ур. ${n}<b>${n<=level?"✓ ":""}${num(fruitCost(n))}</b>${growthStars(n)?`<small class="growthStars ${s.company.copies[i]>=growthStars(n)?"met":""}">★ ${growthStars(n)}</small>`:""}</span>`).join("")}</div>
    <p>На ур. 100 и 120 нужна 1 ★. С ур. 140 каждые 20 уровней нужна ещё одна звезда. После ур. 300 цена также растёт на 5 000 фруктов за порог.</p>`,"schoolDesk:"+i);
}
function drink(i,many=false){
  const g=s.growth;
  if(!canTrainLevel(s,i)||!g.potions)return;
  const missing=xpFloor(nextBreak(follower(s,i))-1)-g.xp[i];
  const n=many?Math.min(g.potions,Math.ceil(missing/potionXP)):1;
  g.potions-=n;study(s,i,n*potionXP);
  update(()=>schoolDesk(i));
}
const drillCost=n=>1+Math.ceil(n*.4+n*n/60);
function drill(code){
  const i=Math.floor(code/3),j=code%3,g=s.growth;
  if(!s.company.copies[i])return;
  const row=g.drills[i],cost=drillCost(row[j]);
  if(g.potions<cost)return;
  g.potions-=cost;row[j]++;stay(()=>schoolDesk(i));
}
function readBook(code){
  const i=Math.floor(code/3),j=code%3;
  if(!canTrainLevel(s,i)||!s.growth.books[j])return;
  s.growth.books[j]--;
  study(s,i,bookXP[j]);
  stay(()=>schoolDesk(i));
}
const starPrice=rank=>5*rank*(rank+1);
function starPanel(i){
  const c=s.company,n=c.copies[i],owned=c.shards[i],price=starPrice(n);
  const f=follower(s,i),next=follower(s,i,n+1);
  const gains=["force","life","skill"].map((key,j)=>next[key]>f[key]?
    `<span>${icon(["sword","shield","zap"][j])} +${next[key]-f[key]}</span>`:"").join("");
  return `<div class="ascensionBox">
    <div class="starPanel">
      <div><b>★ ${n} → ★ ${n+1}</b><div class="starGains">${gains}${n===2?" · Пробуждение":""}</div></div>
      ${button("ascend:"+i,icon("chevrons-up")+"Повысить","rise",`aria-label="Повысить до ${n+1} звёзд" ${owned<price?"disabled":""}`)}
    </div>
    <div class="shardTrack">Предел уровня <b>${(n+6)*20-1} → ${(n+7)*20-1}</b></div>
    <div class="shardTrack">Осколки <b>${num(owned)} / ${num(price)}</b></div>
    <div class="exp"><i style="width:${Math.min(100,100*owned/price)}%"></i></div>
    <div class="sealTrade"><span>Печати · ${num(c.seals)}</span>${button("shardTrade:"+i,"1 печать → 5 осколков","",c.seals?"":"disabled")}</div>
    <details><summary>Где взять осколки</summary><p>Алтарь даёт 1–2 осколка или целую карту. Повтор целой карты даёт 10, поручения — 2, 6 или 18. Каждый полный час AFK даёт по одному всем троим в отряде. Начиная с четвёртой звезды растёт и техника.</p></details>
  </div>`;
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
  $(".gallery .allyHero")?.classList.add("riseStar");
  celebrate(c.copies[i]===3?"Пробуждение · "+allies[i][0]:allies[i][0]+" · ★ "+c.copies[i]);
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
      `<div class="trainRow">${sigil(id)}<div><b>${name} · ${s.skills[i]}</b><small>+${label} за уровень</small></div>${button("learn:"+i,bookPrice("skills",i))}</div>`).join("")+button("mastery","Таланты · "+unspent(s),"line"):
    moveset.map(([name,cd,desc],i)=>Math.floor(i/4)!==skillTab?"":`<div class="tech"><div class="trainRow">${sigil(i)}<div><b>${name} · ${g.arts[i]}</b><small>Перезарядка · ${cd} хода</small></div>
    ${button("equipArt:"+i,g.equip.includes(i)?"Выбрано":"Взять",g.equip.includes(i)?"on":"")}</div>
    <div class="techCost"><small>${desc}</small>${button("trainArt:"+i,bookPrice("arts",i))}</div></div>`).join("")))+
    `<p>Книги приёмов нужны на каждом уровне, кодексы — на каждом пятом. Источники в рюкзаке → Добыча.</p><p>В бою · ${g.equip.map(i=>moveset[i][0]).join(" и ")}. Ручная атака добавляет 50% базового урона. «Основы» действуют с любым набором.</p>`);
}
function special(manual=false){
  countJob(s,4);
  const f=fight,i=s.growth.equip[0],n=s.growth.arts[i];
  f.charge=moveset[i][1];
  const damage=Math.ceil(f.a.attack*(1+talentRatio(s,2))*([2,1.2,1.4,1.8][i]+n*[.18,.15,.14,.22][i]+(manual?.5:0)+s.skills[2]*.25));
  if(i===1) f.burn+=3;
  if(i===2) f.hp=Math.min(f.a.health,f.hp+Math.ceil(Math.min(f.enemy,damage)*.4));
  if(i===3) f.freeze++;
  strikeTechnique(f,i,damage);
}
function strikeTechnique(f,i,damage){
  hit(1,damage,false,1,["#ffce83","#ff783d","#a5ff7c","#85eaff"][i],[0,2,3,4][i]);
  if(!f.enemy)finish(true);
  else renderFight(moveset[i][0]+" · "+damage+" урона");
}
function guard(){
  countJob(s,4);
  const f=fight,i=s.growth.equip[1],n=s.growth.arts[i];
  f.guard=moveset[i][1];
  f.hp=Math.min(f.a.health,f.hp+Math.ceil(f.a.health*talentRatio(s,12)));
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
    ${button("duel","Начать дуэль","primary")}${button("warHall","Лига пяти · 5 × 5","line")}`,"realm");
}
function idleExtras(state,minutes){
  const units=Math.floor((state.growth.minutes+minutes)/60);
  const lesson=minutes*(1+Math.floor(state.stage/20))*2*state.company.team.length;
  return {units,lesson,potions:Math.floor((state.growth.essence+lesson)/potionXP)};
}
function settleExtras(state,r){
  const g=state.growth;
  g.minutes=(g.minutes+r.minutes)%60;
  g.tickets+=r.units;
  g.books[0]+=r.units;
  const v=state.vault;
  v.stock[0]+=r.seals;v.stock[2]+=3*r.units;v.stock[3+v.path]+=r.units;
  bottleXP(state,r.lesson);
  for(const id of state.company.team)state.company.shards[id]+=r.units;
  countJob(state,1,r.minutes);
}
function sweepOffer(n){
  if(n>=s.stage||!canPlayStage(s,n))return "";
  return `<h3>Быстрый рейд · ${s.growth.tickets} бил.</h3>
    <p>За билет · ${coin} ${num(stageGold(n,s.stage))}, ${num(battleXP(s,n))} XP и предмет. Один билет в час в сундуке AFK.</p>
    <div class="actions">${[1,5,10].map((k,j)=>button("sweep:"+(3*n+j),"Рейд ×"+k,"",s.growth.tickets>=k?"":"disabled")).join("")}</div>`;
}
function sweep(code){
  const n=Math.floor(code/3),count=[1,5,10][code%3],g=s.growth;
  if(!canPlayStage(s,n)||n>=s.stage||!count||g.tickets<count)return;
  countJob(s,6,count);
  g.tickets-=count;g.patrols+=count;
  innProgress(4,count);
  let items=0;
  const before=s.bag.metal,level=s.level;
  for(let i=0;i<count;i++){
    s.gold+=stageGold(n,s.stage);addXP(s,battleXP(s,n));
    if(loot(s,n))items++;
  }
  const potions=bottleXP(s,count*s.company.team.length*combatStudy(s,10));
  update(()=>modal("Рейд завершён",`<h3>${count} побед · ${coin} ${num(stageGold(n,s.stage)*count)}</h3><p>Опыт героя +${num(battleXP(s,n)*count)} · уровни +${s.level-level}. Зелья опыта ×${potions}. В рюкзаке новых вещей · ${items}. Металл +${s.bag.metal-before}.</p>${button("bag","Рюкзак","primary")}${sweepOffer(n)}`,"story"));
}
const today=()=>Math.floor(Date.now()/86400000);
function logFight(f,win){
  const healing=Math.max(0,f.hp-f.initialHP+(f.received||0)+f.spentHP);
  s.growth.reports.unshift({name:f.e.name,turn:f.turn+Number(win),win,damage:f.dealt||0,taken:f.received||0,
    cards:[...f.played||[]],detail:[...f.breakdown,f.crits,f.absorbed,healing]});
  s.growth.reports.length=Math.min(10,s.growth.reports.length);
}
function battleReport(r,journal=false){
  const title=journal?esc(r.name)+" · "+(r.win?"Победа":"Поражение"):"Разбор боя";
  const names=["Атаки героя","Техники","Горение","Яд","Раскол Лёлии","Ответный урон","Питомец",...r.cards.map(i=>allies[i][0])];
  const colors=["#ffc26b","#b19afa","#ff834c","#9de665","#97ecff","#f99996","#f5b072",...r.cards.map(spellColor)];
  const rows=r.detail?names.map((label,i)=>{
    const value=r.detail[i];
    if(!value&&i<7)return "";
    const share=r.damage?100*value/r.damage:0;
    return `<div class="sourceRow" style="--share:${share}%;--ink:${colors[i]}">${i>=7?face(r.cards[i-7]):""}<span>${label}</span>
      <b>${value?num(value):"Поддержка"}</b>${value?" · "+Math.round(share)+"%":""}</div>`;
  }).join("")+`<p>Критов · ${num(r.detail[10])}<br>Поглощено барьером · ${num(r.detail[11])}<br>Восстановлено здоровья · ${num(r.detail[12])}</p>`:r.cards.map(i=>allies[i][0]).join(" · ");
  return `<details class="battleReport"><summary>${title} · Ходов ${r.turn}</summary>
    <p>Урон <b>${num(r.damage)}</b> · Получено <b>${num(r.taken)}</b></p>${rows}</details>`;
}
function reports(){
  modal("Журнал боёв",s.growth.reports.map(r=>battleReport(r,true)).join("")||"<p>Здесь появятся последние десять боёв.</p>","training");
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
      <p>Осталось минут · ${left}. Награда · ${manuals[e.route]} ×2 · Осколки ×${jobShards[e.route]}.</p>
      ${button(left?"errands":"retrieve",left?"Проверить":"Забрать","primary")}`,"company");
  }
  modal("Поручения",courier<0?"<p>Сначала призовите спутника.</p>":`<p>Выберите спутника. Поручение идёт в реальном времени, карта остаётся в бою. Активно одно задание.</p>
    <div class="agentList">${allies.map(([name],i)=>c.copies[i]?button("errands:"+i,face(i)+name,courier===i?"on":""):"").join("")}</div>
    <h3>${allies[courier][0]}</h3>
    ${jobs.map(([name,time,j])=>button("sendScout:"+(courier*3+j),sigil(8+j)+`<span>${name} · ${time} мин<small>${manuals[j]} ×2 · Осколки ×${jobShards[j]}</small></span>`,"trooper")).join("")}`,"company");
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
  s.company.shards[e.id]+=jobShards[e.route];g.books[e.route]+=2;g.errand=null;
  update(()=>schoolDesk(e.id));
}
function choosePupil(){
  const ids=s.company.copies.flatMap((n,i)=>n?[i]:[]);
  if(!ids.length)return company();
  modal("Выбор спутника",ids.map(i=>button("schoolDesk:"+i,face(i)+"<span>"+allies[i][0]+" · Ур. "+follower(s,i).level+(s.growth.pending[i]?" · Рост":"")+"</span>"+icon("chevron-right"),"trooper")).join(""),"supplies");
}
const growthActions={
  choosePupil,
  drink,drinkMax:i=>drink(i,true),growAlly,growthSteps,training,skills,reports,sweep,errands,sendScout,retrieve,schoolDesk,bindBooks,scribe,readBook,drill,ascend,shardTrade,
  bulk:code=>{batchSize=code%100;stay([training,()=>showHero(openSlot),skills][Math.floor(code/100)])},
  trainHero:i=>buyRank("hero",i,training),trainSlot:i=>i===openSlot&&buyRank("slots",i,()=>showHero(i)),
  trainArt:i=>trainBook("arts",i),learn:i=>trainBook("skills",i),
  skillTab:i=>{skillTab=i;skills()},
  equipArt:i=>{s.growth.equip[Math.floor(i/4)]=i;stay(skills)},
  saveArts:i=>{s.growth.builds[i]=s.growth.equip.slice();update(skills)},
  loadArts:i=>{if(s.growth.builds[i])s.growth.equip=s.growth.builds[i].slice();update(skills)}
};
