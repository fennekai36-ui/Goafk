// Each track starts once, on the UTC day the total reaches its threshold.
const firstGoals=[1,499,999];
const firstPrizes=[
 {card:"Снежа"},{seals:10},{books:10},
 {type:8,rarity:4,stars:10},{seals:20},{hours:8,count:3},
 {type:0,rarity:5,stars:1},{seals:30},{card:"Аурия"}
];
function unlockFirstPay(v){
 v.welcome??=[0,0,0];
 v.welcomeTaken??=0;
 firstGoals.forEach((goal,k)=>{
   if(v.welcome[k]||v.total<goal)return;
   // Old saves only retain the latest 200 receipts.
   let total=v.total,day=today();
   for(const [stamp,id] of v.log){
     day=Math.min(day,Math.floor(stamp/86400000));
     total-=offers[id][1];
     if(total<goal)break;
   }
   v.welcome[k]=day;
 });
}
function firstReady(i){
 const start=s.star.welcome[Math.floor(i/3)];
 return start>0&&today()>=start+i%3&&!(s.star.welcomeTaken&1<<i);
}
function firstReadyTab(){
 return firstGoals.findIndex((_,k)=>[0,1,2].some(d=>firstReady(k*3+d)));
}
function firstPayIcon(){
 if(s.star.welcomeTaken===511)return "";
 return button("firstPay","<i></i><span>Платёж</span>","quickAction firstOrb"+(firstReadyTab()>=0?" dot":""),'aria-label="Первый платёж"');
}
function firstItem(r){
 return itemSets.find(it=>it.rarity===r.rarity&&it.star===r.stars);
}
function firstDetails(r){
 if(r.card){
   const id=allies.findIndex(a=>a[0]===r.card);
   return [face(id),r.card,grades[quality[id]]+" · "+roleOf(id)[0]];
 }
 if(r.type!==undefined){
   const set=firstItem(r);
   return [art({type:r.type,set:set.rank}),itemTypes[r.type].name+" "+itemRarities[r.rarity].suffix,
    (r.rarity===4?"Легендарный":"Мифический")+" ★"+r.stars];
 }
 if(r.seals)return [campaignIcon(0),"Свитки призыва","×"+r.seals];
 if(r.books)return [talentArt(0),talentBooks[0],"×"+r.books];
 return [giftInfo(7)[1],"Свитки добычи","AFK · "+r.hours+" ч ×"+r.count];
}
function firstPay(tab,message="",pick=-1){
 const v=s.star;
 if(!Number.isInteger(tab)||!firstGoals[tab]){
   tab=firstReadyTab();
   if(tab<0)tab=Math.max(0,firstGoals.findIndex((_,k)=>(v.welcomeTaken>>(k*3)&7)!==7));
 }
 const start=v.welcome[tab],goal=firstGoals[tab],complete=(v.welcomeTaken>>(tab*3)&7)===7;
 const tabs=firstGoals.map((n,k)=>{
   const ready=[0,1,2].some(d=>firstReady(k*3+d));
   return button("firstPay:"+k,k?n+" ₽":"Любая сумма",(tab===k?"selected ":"")+(ready?"dot":""),`aria-pressed="${tab===k}"`);
 }).join("");
 const ids=[0,1,2].map(d=>3*tab+d);
 const focus=ids.includes(pick)?pick:ids.find(firstReady)??ids.find(i=>!(v.welcomeTaken&1<<i))??ids[0];
 const [artwork,title,detail]=firstDetails(firstPrizes[focus]);
 const taken=v.welcomeTaken&1<<focus,available=firstReady(focus);
 const days=ids.map((i,d)=>{
   const prize=firstPrizes[i],[pic,name,info]=firstDetails(prize);
   const done=v.welcomeTaken&1<<i,ready=firstReady(i);
   const count=prize.seals||prize.count||prize.books;
   const badge=done?icon("circle-check"):count?"×"+count:prize.stars?"★"+prize.stars:info.split(" ")[0];
   return button("previewFirst:"+i,`<span class="relicHalo">${pic}<b>${badge}</b></span><small>День ${d+1}</small>`,
     "giftDay"+(ready?" ready":"")+(done?" claimed":""),`aria-pressed="${i===focus}" aria-label="День ${d+1} · ${name} · ${info}${done?" · Получено":ready?" · Доступно":""}"`);
 }).join("");
 const wait=start+focus%3-today();
 const note=!start?(tab?"До открытия ещё "+num(goal-v.total)+" ₽":"Откроется после любого пополнения"):
   complete?"Все три дара получены":taken?"Дар уже получен":available?"Можно забрать сейчас":(wait===1?"Завтра":"Через два дня")+" в 00:00 UTC";
 const next=ids.find(firstReady);
 const action=!start?button("treasury","Пополнить бесплатно"):
   available?button("firstTake:"+focus,"Забрать дар"):
   next!==undefined?button("previewFirst:"+next,"К награде дня "+(1+next%3)):button("close","Готово");
 modal("Первый платёж",`<section class="firstPay" data-tab="${tab}">
  <div class="firstTabs">${tabs}</div>
  <div class="giftStage">
   <div class="giftShow" ${examineAttr("first"+focus)}>${artwork}</div>
   <div class="giftName" aria-live="polite"><strong>${title}</strong><span>${detail}</span></div>
  </div>
  <div class="giftSteps">${days}</div>
  <p role="status">${message||note}</p>
  <div class="giftAction">${action}</div>
 </section>`);
}
function previewFirst(i){
 if(firstPrizes[i])firstPay(Math.floor(i/3),"",i);
}
function firstTake(i){
 const r=firstPrizes[i],tab=Math.floor(i/3);
 if(!r||!firstReady(i))return;
 let message;
 if(r.card){
   const id=allies.findIndex(a=>a[0]===r.card);
   message=r.card+(s.company.copies[id]?" · +10 личных осколков":" теперь в коллекции");
   getCard(id);
 }else if(r.type!==undefined){
   if(s.bag.items.length>=capacity(s))return warn("Освободите одно место в рюкзаке. Дар сохранён.");
   const it=makeGear(firstItem(r).rank,r.type);
   it.pinned=true;
   s.bag.items.push(it);discover(s,it);
   message=itemName(it)+" · В рюкзаке под защитой";
 }else if(r.seals){
   grantSeals(s.company,r.seals);message="Печати на алтаре +"+r.seals;
 }else if(r.books){
   s.talentBooks[0]+=r.books;message=talentBooks[0]+" +"+r.books;
 }else{
   s.gifts.items[5+lootHours.indexOf(r.hours)]+=r.count;
   message="В рюкзаке · Добыча "+r.hours+" ч ×"+r.count;
 }
 s.star.welcomeTaken|=1<<i;
 update(()=>firstPay(tab,message));
}
