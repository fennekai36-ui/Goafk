const relic=i=>`<i class="relic r${i}" aria-hidden="true"></i>`;
const goods=["Книга приёмов","Кодекс мастера","Корм","Рубин","Жемчуг","Нефрит","Аметист"];
const period=7200000;
const periodId=()=>Math.floor(Date.now()/period);
const jobsBoard=[
  // Combat, exploration and party objectives.
  [["Боевая выучка","Выиграйте бои кампании или арены",0,6,13],["В полную силу","Примените техники героя",4,6,0],["По следу","Победите в кампании",5,4,3]],
  [["Северный дозор","Соберите минуты AFK",1,35,14],["За перевалом","Завершите переходы похода",2,3,8],["Ловчий","Выиграйте охоту",3,1,7]],
  [["Мастер арсенала","Добудьте вещи в бою или рейде",6,8,12],["В яблочко","Нанесите критические удары",8,5,11],["Ударная группа","Сыграйте карты спутников",7,5,9]]
];
function newVault(){
  return {den:newDen(),stock:[2,0,5,2,2,2,2],levels:Array(20).fill(0),guard:Array(20).fill(0),active:-1,path:0,
    seed:Math.floor(Math.random()*1e8),epoch:periodId(),counts:Array(9).fill(0),taken:[0,0,0]};
}
function readVault(v,check,int){
  const vec=(a,n,max)=>{check(Array.isArray(a)&&a.length===n);return a.map(x=>int(x,max))};
  const active=int(v?.active,19,-1),levels=vec(v.levels,20);
  check(active<0||levels[active]>0);
  return {den:readDen(v.den,levels,active,check,int),active,levels,guard:vec(v.guard,20,1),stock:vec(v.stock,7),path:int(v.path,3),seed:int(v.seed,99999999),
    epoch:int(v.epoch),counts:vec(v.counts,9),taken:vec(v.taken,[3,4,5].includes(v.taken.length)?v.taken.length:3,1)};
}
function rotateJobs(v){
  const now=periodId();
  if(v.epoch>=now)return false;
  v.counts.fill(0);v.taken.fill(0);v.epoch=now;
  return true;
}
function jobList(v){
  // Even windows roll independently. Odd windows exclude both neighbours.
  function roll(epoch,column){
    let x=(v.seed+Math.imul(epoch,2654435761)+Math.imul(column,1013904223))>>>0;
    x^=x<<13;x^=x>>>17;x^=x<<5;
    return x>>>0;
  }
  const t=v.epoch;
  const list=jobsBoard.map((row,i)=>{
    const pool=t%2?row.filter((_,k)=>k!==roll(t-1,i)%3&&k!==roll(t+1,i)%3):row;
    return pool[roll(t,i)%pool.length];
  });
  const count=v===s.vault?(vip()>=12?5:vip()>=4?4:3):3;
  while(v.taken.length<count)v.taken.push(0);
  for(let n=3;n<count;n++){
    const pool=jobsBoard.flat().filter(job=>!list.includes(job));
    list.push(pool[roll(t,n)%pool.length]);
  }
  return list;
}
function countJob(state,index,n=1){
  rotateJobs(state.vault);
  state.vault.counts[index]+=n;
}
function hasPrize(v){
  return jobList(v).some(([, ,k,n],i)=>!v.taken[i]&&v.counts[k]>=n);
}
function jobClock(){
  const time=Math.max(0,Math.ceil(((s.vault.epoch+1)*period-Date.now())/1000));
  return [Math.floor(time/3600),Math.floor(time/60)%60,time%60].map(n=>String(n).padStart(2,"0")).join(":");
}
function tasks(){
  const v=s.vault;
  rotateJobs(v);
  modal("Задания",`<div class="jobTimer">Смена каждые 2 часа <b id="jobClock">${jobClock()}</b></div>
    ${jobList(v).map(([name,label,key,n,id],i)=>{
      const val=Math.min(v.counts[key],n);
      return `<div class="job"><div>${sigil(id)}<div><b>${name}</b><small>${label} · ${val}/${n}</small>
        <div class="exp"><i style="width:${val*100/n}%"></i></div></div></div>
        <div>${relic(9)} 1 ${relic(11)} 2 ${gem} 3 ${v.taken[i]?icon("circle-check"):button("claim:"+(i<3?3*v.epoch+i:-(5*v.epoch+i)),"Забрать","",val<n?"disabled":"")}</div></div>`;
    }).join("")}
    <p>За три основных задания — ${relic(10)} Кодекс мастера и катализатор жизни. Невостребованные награды сгорают при смене.</p>
    ${button("hunts",s.trailRun?"Продолжить охоту":"Охота дня","line")}
    <div class="row">${icon("users-round")}<div>Гильдия · ур. ${s.guild}<p>+${6*(20+s.chest.level)} золота в час</p></div>${button("guild",gem+guildCost())}</div>`);
}
function claim(code){
  const v=s.vault;
  const base=code<0?5:3,i=Math.abs(code)%base;
  if(rotateJobs(v)||Math.floor(Math.abs(code)/base)!==v.epoch||!jobList(v)[i])return tasks();
  const [,,key,n]=jobList(v)[i];
  if(v.taken[i]||v.counts[key]<n)return;
  v.taken[i]=1;v.stock[0]++;v.stock[2]+=2;s.profile.diamonds+=3;
  if(i<3&&v.taken.slice(0,3).every(Boolean)){v.stock[1]++;v.den.stock[5]++}
  update(tasks);
}
function goodsTabs(isLoot){
  return `<div class="paths">${button("bag","Вещи · "+s.bag.items.length+"/"+capacity(s),isLoot?"":"on")}${button("supplies","Добыча",isLoot?"on":"")}</div>`;
}
function supplies(){
  const c=s.company,g=s.growth;
  const stock=goods.map((label,j)=>[label,s.vault.stock[j],relic(j+9),j<2?"skills":j===2?"pets":"pets:"+(j-3)*5]);
  stock.push(...denLoot(),...talentBooks.map((name,i)=>[name,s.talentBooks[i],talentArt(i),"mastery:"+(8*i)]),
    ...manuals.map((label,i)=>[label,g.books[i],sigil(i+8),"scribe"]),
    ["Звёздная пыль",s.war.dust,heirArt(46),"warHall"],["Ядро разлома",s.war.cores,heirArt(47),"worldBoss"],
    ["Металл",s.bag.metal,icon("anvil"),"hero"],["Печати",c.seals,icon("sparkles"),"altar"],
    ["Билеты",g.tickets,painted(4),"story"],["Золото",s.gold,coin,"training"],["Алмазы",s.profile.diamonds,gem,"treasury"],["Красные",s.gifts.red,redGem,"treasury"]);
  const shards=c.shards.map((n,i)=>n?[allies[i][0],n,face(i),"inspectAlly:"+i]:null).filter(Boolean);
  const grid=items=>`<div class="lootGrid">${items.map(([name,n,pic,action])=>button(action,pic+`<b>${num(n)}</b><small>${name}</small>`)).join("")}</div>`;
  modal("Рюкзак",goodsTabs(true)+vipInventory(grid)+giftInventory(grid)+grid(stock)+jewelSummary()+(shards.length?"<h3>Личные осколки</h3>"+grid(shards):"")+
    "<p>Книги приёмов дают за задания, каждые два часа AFK и каждый пятый новый этап. Кодексы — за новых стражей, полную смену заданий и завершённый поход.</p>","hero");
}
function bookCost(kind,i){
  const start=(kind==="skills"?s.skills:s.growth.arts)[i];
  let rare=0,epic=0;
  for(let k=start+1;k<=start+batchSize;k++){
    rare+=k;
    if(k%5===0)epic+=k/5;
  }
  return [rare,epic];
}
function bookPrice(kind,i){
  const [rare,epic]=bookCost(kind,i);
  return relic(9)+num(rare)+(epic?relic(10)+num(epic):"");
}
function trainBook(kind,i){
  const ranks=kind==="skills"?s.skills:s.growth.arts;
  if(!Number.isInteger(ranks[i]))return;
  const cost=bookCost(kind,i),stock=s.vault.stock;
  if(cost.some((n,k)=>stock[k]<n))return warn("Не хватает книг · Источники в рюкзаке");
  cost.forEach((n,k)=>stock[k]-=n);
  ranks[i]+=batchSize;
  stay(skills);
}
