// Daily time counts only foreground sessions. Save checkpoints use the normal save slot.
const redGem='<i class="gem crimson"></i>';
const lootHours=[2,4,8,12,24];
const onlinePrizes=[
 [5,"gold",10000],[10,"seal",1],[15,"blue",50],[20,0,5],[30,5,1],
 [45,"seal",3],[60,"blue",100],[75,"food",25],[90,"seal",5],[120,"blue",100]
];
function newGifts(){
 return {day:today(),paidDay:0,sphereDay:0,ms:0,mask:0,red:0,items:Array(10).fill(0),seed:Math.floor(Math.random()*4294967296)};
}
function readGifts(g,check,int){
 if(g===undefined)return newGifts();
 check(Array.isArray(g.items)&&g.items.length===10);
 return {day:int(g.day),paidDay:int(g.paidDay??0),sphereDay:int(g.sphereDay??0),ms:int(g.ms,86400000),mask:int(g.mask,1023),red:int(g.red),
   items:g.items.map(n=>int(n)),seed:int(g.seed,4294967295)};
}
function onlineReady(){
 const g=s.gifts;
 return onlinePrizes.flatMap(([min],i)=>g.day===today()&&g.ms>=min*60000&&!(g.mask&1<<i)?[i]:[]);
}
let sessionMark=performance.now(),counting=!document.hidden;
function watchOnline(){
 const change=on=>{onlineTick(true);counting=on};
 document.addEventListener("visibilitychange",()=>change(!document.hidden));
 window.addEventListener("pagehide",()=>change(false));
 window.addEventListener("pageshow",()=>change(!document.hidden));
}
function onlineTick(flush=false){
 const now=performance.now(),elapsed=Math.max(0,now-sessionMark);
 sessionMark=now;
 if(document.body.inert)return;
 const g=s.gifts,day=today(),reset=g.day!==day,prev=g.ms;
 if(reset)Object.assign(g,{day,mask:0,ms:0});
 if(counting&&elapsed<15000)g.ms=Math.min(86400000,g.ms+Math.floor(Math.min(elapsed,Date.now()%86400000)));
 const changed=reset||onlinePrizes.some(([min])=>prev<min*60000&&g.ms>=min*60000);
 if(changed||(flush&&prev!==g.ms)||Math.floor(prev/15000)!==Math.floor(g.ms/15000))save(true);
 if(changed){
   header();
   if(reset&&dialog.open&&$(".firstPay"))firstPay(Number($(".firstPay").dataset.tab));
   else if(reset&&dialog.open&&$(".sphereView,.premium,.royalDaily"))treasury();
   else if(dialog.open&&$(".onlinePanel"))onlinePanel();
   else if(dialog.open&&$(".onlineInvite"))events();
 }
 if(dialog.open){
   const el=$(".onlineTime");
   if(el)el.textContent=onlineTime();
   const bar=$(".onlinePanel progress");
   if(bar)bar.value=g.ms/60000;
   for(const node of dialog.querySelectorAll("[data-minute]"))node.textContent=chestTime(Math.max(0,Math.ceil((node.dataset.minute*60000-g.ms)/1000)));
 }
}
function onlineTime(){return chestTime(Math.floor(s.gifts.ms/1000))}
function onlineInvite(){
 const n=onlineReady().length;
 return button("onlinePanel",`<span>Онлайн<small>В игре · <b class="onlineTime">${onlineTime()}</b></small><strong>${n?"Можно забрать · "+n:s.gifts.mask===1023?"Все подарки получены":"10 наград каждый день"}</strong></span>`,"summonCover courier onlineInvite");
}
function giftInfo(i){
 if(i<5)return ["Осколок "+grades[i],`<i class="mysteryShard q${i}">${treasureArt(7)}<b>${grades[i]}</b></i>`];
 return ["Добыча "+lootHours[i-5]+" ч",`<i class="lootScroll">${treasureArt(9)}<b>${lootHours[i-5]} ч</b></i>`];
}
function onlineInfo(key){
 return {gold:["Золото",coin],blue:["Алмазы",gem],seal:["Свиток призыва",campaignIcon(0)],food:["Корм",relic(11)]}[key]||giftInfo(key);
}
function onlinePanel(){
 const g=s.gifts,ready=onlineReady(),next=onlinePrizes.findIndex(([min])=>min*60000>g.ms);
 const rows=onlinePrizes.map(([min,key,n],i)=>{
   const [label,pic]=onlineInfo(key),taken=g.mask&1<<i,ok=ready.includes(i);
   const desc=taken?icon("circle-check")+"Получено":ok?"Забрать":`<small data-minute="${min}">${chestTime(Math.ceil((min*60000-g.ms)/1000))}</small>`;
   return `<div class="scrollRow ${taken?"taken":ok?"ready":""}"><div ${examineAttr(key)}>${pic}</div><span><small>${min} мин</small><b>${label} ×${num(n)}</b></span>${button("onlineTake:"+i,desc,ok?"primary":"",ok?"":"disabled")}</div>`;
 }).join("");
 modal("Онлайн",`<div class="chapterGifts onlinePanel">
  <div class="summonCover courier"><span>Дары дня<small>В игре · <b class="onlineTime">${onlineTime()}</b></small>
  <progress value="${g.ms/60000}" max="120"></progress><small>${next<0?"Все рубежи пройдены":"Далее · "+onlinePrizes[next][0]+" мин"}</small></span></div>
  <div class="scrollList">${rows}</div>
  <p>Пока игра на экране · сброс в 00:00 UTC</p>
  <footer>${button("supplies","Рюкзак")}${button("onlineTake:10",ready.length?"Забрать все · "+ready.length:g.mask===1023?"Всё получено":"Забрать все","primary",ready.length?"":"disabled")}</footer></div>`,"events");
 const list=$(".scrollList");
 list.scrollTop=list.children[ready[0]??(next<0?9:next)].offsetTop;
}
function onlineTake(id){
 onlineTick();
 const ids=onlineReady().filter(i=>id===10||i===id);
 if(!ids.length)return;
 const received=new Map();
 for(const i of ids){
   const [,key,n]=onlinePrizes[i];
   if(key==="gold")s.gold+=n;
   else if(key==="blue")s.profile.diamonds+=n;
   else if(key==="seal")grantSeals(s.company,n);
   else if(key==="food")s.vault.stock[2]+=n;
   else s.gifts.items[key]+=n;
   s.gifts.mask|=1<<i;
   received.set(key,(received.get(key)||0)+n);
 }
 update(onlinePanel);
 const summary=$(".onlinePanel p");
 summary.role="status";
 summary.textContent=Array.from(received,([key,n])=>onlineInfo(key)[0]+" +"+num(n)).join(" · ");
}
function giftView(i){
 markSeen(String(i));
 const n=s.gifts.items[i];
 if(!n)return supplies();
 const [name,pic]=giftInfo(i);
 modal(name,`<div class="giftReveal" ${examineAttr(i)}>${pic}<h3>В рюкзаке · ${n}</h3></div>
  <p>${i<5?"Каждый осколок достанется случайному спутнику ранга "+grades[i]+". Все спутники ранга равновероятны, включая ещё не призванных.":"Мгновенная добыча AFK за "+lootHours[i-5]+" ч по текущему доходу. Время и содержимое сундука сохранятся."}</p>
  <div class="actions">${[...new Set([1,Math.min(n,5),Math.min(n,100)])].map(k=>button("openGift:"+(i+(k===1?0:k===Math.min(n,100)?10:20)),"Открыть ×"+k,k===Math.min(n,100)?"primary":"")).join("")}</div>`,"supplies");
}
// Separate random stream and jewel windows preserve the pending chest exactly.
function grantScroll(hours){
 const g=s.gifts;
 const virtual={...s,chest:{...s.chest,seed:g.seed},jewels:{...s.jewels,windows:[],seed:g.seed^0x714ac183}};
 const r=idleReward(virtual,Date.now(),hours*60);
 applyIdleLoot(s,r,true);
 return r;
}
function openGift(code){
 const i=code%10,items=s.gifts.items;
 if(!items[i]||!Number.isInteger(code)||code<0||code>29)return;
 const n=code>=20?Math.min(items[i],5):code>=10?Math.min(items[i],100):1;
 items[i]-=n;
 let result;
 if(i<5){
   const pool=quality.flatMap((k,id)=>k===i?[id]:[]),counts=new Map();
   for(let j=0;j<n;j++){
     const id=pool[Math.floor(Math.random()*pool.length)];
     s.company.shards[id]++;
     counts.set(id,(counts.get(id)||0)+1);
   }
   result=`<div class="shardDrops">${Array.from(counts,([id,num])=>`<div>${face(id)}<small>${allies[id][0]}</small><b>+${num}</b></div>`).join("")}</div>`;
 }else{
   const before=s.level,r=grantScroll(lootHours[i-5]);
   for(let j=1;j<n;j++){
     const next=grantScroll(lootHours[i-5]);
     for(const key of ["minutes","units","seals","gold","xp","metal","lesson","potions"])r[key]+=next[key];
     r.rare.books+=next.rare.books;r.rare.dust+=next.rare.dust;
     r.jewels.drops.push(...next.jewels.drops);
   }
   result=chestContents(r)+(s.level>before?`<h3>Уровень героя · ${before} → ${s.level}</h3>`:"");
 }
 update(()=>modal("Награда получена",`<div class="giftReveal">${giftInfo(i)[1]}<h3>${i<5?"Осколки · "+grades[i]+" ×"+n:"Добыча AFK · "+lootHours[i-5]+" ч ×"+n}</h3></div>
  <div class="scrollReceipt">${result}</div>${button("supplies","В рюкзак","primary")}`,"supplies"));
}

function walletGems(format=num){
 return `<span>${gem}${format(s.profile.diamonds)}</span><span>${redGem}${format(s.gifts.red)}</span>`;
}
function diamondBalance(){return s.profile.diamonds+s.gifts.red}
function spendDiamonds(cost,redOnly=false){
 if(!Number.isSafeInteger(cost)||cost<0||cost>(redOnly?s.gifts.red:diamondBalance()))return false;
 const blue=redOnly?0:Math.min(cost,s.profile.diamonds);
 s.profile.diamonds-=blue;
 s.gifts.red-=cost-blue;
 return true;
}
const trialPacks=[[60,99],[180,299],[330,499],[720,999],[1500,1990],[4000,4990],[8500,9990]];
const redOffers=[10,20,40,80,150,15,28,50,70,130];
function treasury(){premiumPage(0)}
function diamondShop(){
 return `<div class="treasury">
  <div class="redStock">${walletGems()}</div>
  ${firstReadyTab()>=0?button("firstPay","Первый платёж · Забрать дары","line dot"):""}
  <p>Если синих алмазов не хватает, остаток спишется красными 1 к 1. За товары с красной ценой можно платить только красными.</p>
  <div class="trialTitle"><h3>Тестовое пополнение</h3><small>Цены примерные · без оплаты</small></div>
  <div class="trialPacks">${trialPacks.map(([n,price],i)=>button("trialPack:"+i,redGem+"<b>+"+num(n)+"</b><small>"+(s.star.first&1<<i?"Бонус получен":gem+" +"+num(n))+"</small><s>"+price+" ₽</s><strong>Бесплатно</strong>")).join("")}</div>
  ${sphereReady()?button("showSphere",'<i class="orbArt"></i>Сфера опыта · +60% '+icon("chevron-right"),"orbLink"):""}
  <h3>Свитки добычи AFK</h3>${redShelf(5)}<h3>Случайные осколки</h3>${redShelf(0)}
  ${button("supplies","В рюкзак","line")}</div>`;
}
function redShelf(start){
 return `<div class="redShelf">${Array.from({length:5},(_,k)=>{
  const i=start+k;
  return button("redOffer:"+i,giftInfo(i)[1]+`<span>${redGem}${redOffers[i]}</span>`,"",`aria-label="${giftInfo(i)[0]} за ${redOffers[i]} красных"`);
 }).join("")}</div>`;
}
function trialPack(i){if(trialPacks[i])buyTest(i)}
function redOffer(i){
 if(!redOffers[i])return;
 const [name,pic]=giftInfo(i),ok=s.gifts.red>=redOffers[i];
 modal(name,`<div class="giftReveal">${pic}<h3>${name} ×1</h3></div>
 <p>${i<5?"Один личный осколок случайного спутника ранга "+grades[i]:"Мгновенные награды сундука AFK за "+lootHours[i-5]+" ч"}. Используйте в рюкзаке в разделе «Добыча».</p>
 <p>В рюкзаке · ${num(s.gifts.items[i])} · ${button("infoGift:"+i,"Об источниках","lootSort")}</p>
 <p>В наличии · ${redGem} ${num(s.gifts.red)}</p>
 ${ok?button("redBuy:"+i,"Купить за "+redGem+redOffers[i],"primary"):button("treasury","Не хватает красных · Пополнить","primary")}`,"treasury");
}
function redBuy(i){
 if(!redOffers[i]||!spendDiamonds(redOffers[i],true))return;
 s.gifts.items[i]++;
 update(()=>giftView(i));notify("В рюкзаке · "+giftInfo(i)[0]+" +1");
}
const giftActions={infoGift:i=>inspectLoot(prizeRecord(String(i))),showSphere,useSphere,onlinePanel,onlineTake,treasury,trialPack,redOffer,redBuy,giftView,openGift};

function sphereReady(){
 const day=today();
 return s.gifts.paidDay===day&&s.gifts.sphereDay!==day;
}
function sphereShortcut(){
 return sphereReady()?button("showSphere",'<i class="orbArt"></i><span>Сфера</span>',"quickAction dot",'aria-label="Сфера опыта"'):"";
}
const spherePrice=100;
function sphereXP(){return Math.round(needed(s.level)*.6)}
function showSphere(){
 if(!sphereReady())return treasury();
 const amount=sphereXP(),after={level:s.level,xp:s.xp};
 addXP(after,amount);
 const blue=Math.min(s.profile.diamonds,spherePrice),red=spherePrice-blue;
 const missing=spherePrice-diamondBalance();
 const payment=missing>0?"Не хватает "+num(missing)+" алм.":red===0?"":`Спишется ${blue?gem+blue+" + ":""}${redGem}${red}`;
 const action=missing>0?button("treasury","Пополнить баланс","primary"):button("useSphere","Активировать · "+gem+spherePrice,"primary");
 modal("Сфера опыта",`<section class="sphereView">
  <div class="orbScene" ${examineAttr("heroXP")}><div>+60%<strong>+${num(amount)} XP</strong></div></div>
  <div class="orbInfo">
   <h3>${s.level===after.level?"Уровень "+s.level:"Уровень "+s.level+" → "+after.level}</h3>
   <div>После активации · ${num(after.xp)} / ${num(needed(after.level))} XP</div>
   <small>Один раз до 00:00 UTC</small>
   ${payment?`<div class="orbCost">${payment}${missing>0?" · Цена "+gem+spherePrice:""}</div>`:""}${action}
  </div></section>`);
}
function useSphere(){
 if(!sphereReady()||!dialog.open||!$(".sphereView [data-a=useSphere]"))return;
 if(!spendDiamonds(spherePrice))return showSphere();
 s.gifts.sphereDay=today();
 const amount=sphereXP(),before=s.level;
 addXP(s,amount);
 update(()=>modal("Сфера активирована",`<section class="sphereView orbDone">
  <div class="orbScene"><div>+${num(amount)}<strong>Опыт героя</strong></div></div>
  <div class="orbInfo">${before<s.level?`<h3>Уровень ${before} → ${s.level}</h3>`:""}
  ${xpBar()}${button("close","Готово","primary")}</div></section>`));
}
