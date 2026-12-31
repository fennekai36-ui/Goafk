// Amounts in this local test catalogue are nominal rubles. No payment provider.
const vipRanks=[
 [0,0,0,0,0],[99,3,3,2,30],[299,5,5,3,60],[599,8,7,5,60],[999,11,9,7,120],
 [1990,15,12,10,120],[3490,19,15,12,180],[5990,23,18,15,180],[10000,28,22,18,240],
 [15000,33,26,21,240],[22000,38,30,25,300],[32000,43,34,29,300],[45000,48,38,33,360],
 [60000,53,42,37,360],[80000,58,46,41,420],[105000,65,50,45,480],[135000,72,55,50,540],
 [170000,79,60,55,600],[210000,86,65,60,720],[260000,93,70,65,840],[320000,100,75,70,960]
];
const privileges=["","Ежедневный подарок","10 мест в рюкзаке","+10% опыта спутникам за бои","Четвёртое задание в смене",
 "Слияние камней дешевле на 5%","+15% опыта за кормление питомцев","Вторая награда Большой погони в сутки",
 "+10% камней AFK","Усиление слотов дешевле на 5%","Ежедневная добыча за 2 ч","Ещё 20 мест в рюкзаке",
 "Пятое задание в смене","Обновление Тайной лавки раз в день","Скидка на слияние до 15%","Ежедневный свиток призыва",
 "Бонус камней AFK до 25%","Скидка на усиление слотов до 15%","Ежедневная добыча до 4 ч",
 "+20% добычи за завершённый поход","Еженедельно 10 осколков спутника SS на выбор"];
const tiers=["Странник","Благородный","Рыцарь","Барон","Граф","Герцог","Император","Небожитель","Владыка звёзд"];
const rankTitle=k=>tiers[k>18?k-12:Math.ceil(k/3)];
const vip=(state=s)=>vipRanks.findLastIndex(([cost])=>cost<=(state.star?.total||0));
const afkBoost=state=>vipRanks[vip(state)];
const capacity=state=>inventoryCapacity+(vip(state)>=11?30:vip(state)>=2?10:0);
const combatStudy=(state,n)=>vip(state)>=3?Math.round(n*1.1):n;
const stoneFee=level=>level*(vip()>=14?4250:vip()>=5?4750:5000);
const chaseReady=()=>s.chase.stamp<today()||vip()>=7&&s.star.chase<today();
const crownWeek=()=>Math.floor((today()+3)/7);
const activePass=(state,i)=>state.star?.until[i]>today();
const premiumTabs=["Алмазы","Покровитель","Карты","Фонд роста","Завоевания","Платёж дня","История"];
const offers=[...trialPacks.map(([n,c])=>[n+" красных",c,n]),["Неделя",199,120],["Месяц",499,330],["Фонд роста",999,0],["Завоевания",1490,0]];
function newStar(){
 return {total:0,day:0,spent:0,first:0,free:0,paid:0,funds:0,growth:0,conquest:0,daily:0,
  gift:0,instant:0,weekly:0,chase:0,refresh:0,until:[0,0],claimed:[0,0],feed:Array(20).fill(0),
  choices:Array(5).fill(0),log:[],welcome:[0,0,0],welcomeTaken:0};
}
function readStar(raw,check,int){
 const v=newStar();
 if(raw===undefined)return v;
 const max={welcomeTaken:511,first:127,free:2**20-1,paid:2**20-1,funds:3,growth:2**30-1,conquest:2**25-1,daily:127};
 for(const k in v){
  if((k==="welcome"||k==="welcomeTaken")&&raw[k]===undefined)continue;
  if(k==="log"){
   check(Array.isArray(raw.log)&&raw.log.length<=200);
   v.log=raw.log.map(([time,i])=>[int(time),int(i,offers.length-1)]);
  }else if(Array.isArray(v[k])){
   check(Array.isArray(raw[k])&&raw[k].length===v[k].length);
   v[k]=raw[k].map(n=>int(n,k==="feed"?99:undefined));
  }else v[k]=int(raw[k],max[k]);
 }
 return v;
}
function payDay(){
 const v=s.star;
 if(v.day!==today())Object.assign(v,{day:today(),spent:0,daily:0});
 return v;
}
function buyTest(i){
 const offer=offers[i],v=payDay();
 if(!offer||i>=9&&(v.funds&1<<(i-9)))return;
 const [name,cost,red]=offer,before=vip(),extra=i<7&&!(v.first&1<<i)?red:0;
 if(i<7)v.first|=1<<i;
 else if(i<9)v.until[i-7]=Math.max(today(),v.until[i-7])+(i===7?7:30);
 else v.funds|=1<<(i-9);
 v.spent+=cost;v.total+=cost;
 v.log.unshift([Date.now(),i]);v.log.length=Math.min(200,v.log.length);
 unlockFirstPay(v);
 s.gifts.paidDay=today();s.gifts.red+=red;s.profile.diamonds+=extra;
 update(()=>premiumPage(i<7?0:i<9?2:i-6));
 if(vip()>before)$(".vipCourt")?.classList.add("rankUp");
 notify([name,extra?"+"+num(extra)+" синих":"",i===7||i===8?"+"+red+" красных":"","+"+num(cost)+" очков",vip()>before?"VIP "+vip():"","Без оплаты"].filter(Boolean).join(" · "));
}
const freeVIP=[
 {h2:1},{C:20},{B:20},{h4:2},{A:20},{book:50},{S:10},{h8:3},{S:20},{cardS:1},
 {SS:10},{h12:5},{SS:20},{gem5:1},{cardSS:1},{SS:50},{gem6:1},{pickS:3},{SS:100},{pickSS:3}
].map((r,i)=>({blue:[100,150,200,250,300,400,500,600,700,1000,1200,1500,1800,2000,2500,3000,3500,4000,5000,10000][i],
 seal:[2,3,5,5,7,8,10,10,12,15,15,20,20,25,30,35,40,50,60,100][i],...r}));
const specialVIP=[
 [30,{seal:5,h2:2}],[60,{seal:10,food:50}],[100,{A:30,seal:10}],[150,{seal:15,h4:3}],
 [250,{cardS:1,seal:20}],[350,{S:50,book:100}],[500,{seal:30,h8:5}],[700,{pickS:1,seal:30}],
 [900,{SS:30,food:200}],[1200,{cardSS:1,seal:50}],[1500,{SS:50,h12:5}],[1800,{gem5:3}],
 [2200,{pickS:3,seal:60}],[2600,{SS:100,h24:5}],[3000,{pickSS:1,seal:100}],
 [3500,{gem6:3,seal:100}],[4000,{cardSS:3,h24:10}],[5000,{SS:200,seal:150}],
 [6000,{pickSS:3,gem7:1}],[8000,{pickSS:5,seal:200,gem7:3}]
];
const dayBundles=[[99,{seal:2}],[299,{blue:100,h4:1}],[499,{seal:5,A:10}],[999,{seal:10,S:10}],
 [1990,{seal:20,SS:10}],[4990,{pickS:1}],[9990,{pickSS:1}]];
const passGifts=[{blue:80,seal:1,h2:1},{blue:120,seal:2,food:10}];
const choiceKeys=["pickS","pickSS","gem5","gem6","shardSS"];
const fundLoot=(k,i)=>k===3?{blue:210+i*20,["h"+lootHours[Math.floor(i/6)]]:1,[grades[Math.floor(i/6)]]:5}:
 {seal:5+Math.floor(i/5)*2,[grades[Math.floor(i/5)]]:10,...(i%5===4?{h24:1}:{})};
function vipLoot(key){
 const g=grades.indexOf(key),h=lootHours.indexOf(+key.slice(1));
 if(g>=0)return giftInfo(g);
 if(h>=0)return giftInfo(5+h);
 if(key.startsWith("gem"))return ["Камень "+key.at(-1)+" ур. "+(key==="gem7"?"случайный":"на выбор"),jewelIcon(0,+key.at(-1),false)];
 if(key==="book")return ["Книга приёмов",relic(9)];
 if(key==="shardSS")return ["Осколки SS на выбор",giftInfo(4)[1]];
 if(/^(pick|card)/.test(key)){
  const rank=key.endsWith("SS")?"SS":"S";
  return ["Карта "+rank+(key.startsWith("pick")?" на выбор":" случайная"),'<i class="vipCard"></i>'];
 }
 return onlineInfo(key);
}
function getCard(id){
 const c=s.company;
 if(c.copies[id])c.shards[id]+=10;
 else {c.copies[id]=1;if(c.team.length<3)c.team.push(id)}
}
function giveBundle(bundle){
 const cards=[];
 for(const [key,n] of Object.entries(bundle)){
   const g=grades.indexOf(key),q=choiceKeys.indexOf(key);
   if(q>=0)s.star.choices[q]+=n;
   else if(g>=0)s.gifts.items[g]+=n;
   else if(key.startsWith("h"))s.gifts.items[5+lootHours.indexOf(+key.slice(1))]+=n;
   else if(key==="blue")s.profile.diamonds+=n;
   else if(key==="seal")grantSeals(s.company,n);
   else if(key==="food")s.vault.stock[2]+=n;
   else if(key==="book")s.vault.stock[0]+=n;
   else if(key==="gem7")for(let j=0;j<n;j++)s.jewels.bag[10*Math.floor(Math.random()*9)+6]++;
   else if(key==="cardS"||key==="cardSS"){
     const pool=quality.flatMap((v,i)=>v===(key==="cardS"?3:4)?[i]:[]);
     for(let j=0;j<n;j++){
       const id=pool[Math.floor(Math.random()*pool.length)];
       cards.push(allies[id][0]+(s.company.copies[id]?" · 10 осколков":""));
       getCard(id);
     }
   }
 }
 return cards;
}
function vipInventory(grid){
 const rows=s.star.choices.flatMap((n,i)=>{
   const [label,pic]=vipLoot(choiceKeys[i]);
   return n?[[label,n,pic,"vipChoice:"+i]]:[];
 });
 return rows.length?"<h3>На выбор</h3>"+grid(rows):"";
}
function vipChoice(i){
 if(!s.star.choices[i])return supplies();
 const stone=i===2||i===3;
 const options=stone?jewelTypes.map(([name],j)=>[name,jewelIcon(j,i+3,false),j]):
 allies.flatMap(([name],j)=>quality[j]===(i===0?3:4)?[[name,face(j),j]]:[]);
 modal(vipLoot(choiceKeys[i])[0],`<p>${stone?"Выберите вид камня":i===4?"Выберите спутника для 10 осколков":"Повторная карта даёт 10 личных осколков"}</p><div class="chooseVIP">${options.map(([name,pic,j])=>button("vipPick:"+(100*i+j),pic+"<small>"+name+"</small>"+(!stone&&i!==4&&s.company.copies[j]?"<small>+10 оск.</small>":""))).join("")}</div>`,"supplies");
}
function vipPick(code){
 const i=Math.floor(code/100),j=code%100;
 if(!Number.isInteger(code)||!s.star.choices[i])return;
 if(i===2||i===3){
   if(!jewelTypes[j])return;
   s.jewels.bag[10*j+i+2]++;
 }else{
   if(quality[j]!== (i===0?3:4))return;
   if(i===4)s.company.shards[j]+=10;else getCard(j);
 }
 s.star.choices[i]--;
 update(supplies);
 notify("Получено · "+(i===2||i===3?jewelTypes[j][0]:allies[j][0]));
}

function bundleView(r){
 return '<div class="bundle">'+Object.entries(r).map(([key,n])=>{
  const [name,pic]=vipLoot(key);
  return `<span>${pic}<b>×${num(n)}</b><small>${name}</small></span>`;
 }).join("")+'</div>';
}
function rankMark(k){
 if(!k)return relic(1);
 return `<i class="regalia ${k>=19?"celestial":""}" style="background-position:${(k-1)%5*25}% ${Math.floor((k-1)/5)*100/3}%"><b>${k}</b></i>`;
}
function dailySignal(){
 const k=vip(),v=s.star;
 return k&&(v.gift!==today()||k>=10&&v.instant!==today()||k===20&&v.weekly!==crownWeek());
}
function vipSignal(){
 const v=s.star,k=vip(),day=today();
 return k&&(v.gift!==day||v.free!==(1<<k)-1||k>=10&&v.instant!==day||k===20&&v.weekly!==crownWeek()||
  v.until.some((n,i)=>n>day&&v.claimed[i]!==day)||tabSignal(3)||tabSignal(4)||v.day===day&&dayBundles.some(([n],i)=>n<=v.spent&&!(v.daily&1<<i)));
}
function rankInHeader(){
 return vip()?`<span class="rankNick ${vipSignal()?"dot":""}" data-a="vipHall" aria-label="VIP ${vip()}">${rankMark(vip())}</span>`:"";
}
function court(){
 const k=vip(),v=s.star,next=vipRanks[k+1]?.[0];
 return `<div class="vipCourt"><div>${rankMark(k)}<span><b>${rankTitle(k)} · VIP ${k}</b><small>${next?"До VIP "+(k+1)+" ещё "+num(next-v.total)+" ₽":"Владыка всех созвездий"}</small></span></div>
 <div class="courtBar"><i style="width:${next?v.total*100/next:100}%"></i><b>${num(v.total)}${next?" / "+num(next):""} ₽</b></div></div>`;
}
function testButton(i){
 const [,price]=offers[i];
 return button("buyTest:"+i,"<s>"+num(price)+" ₽</s> Бесплатно","testPay");
}
function passPanel(){
 const v=s.star;
 return passGifts.map((r,i)=>{
   const left=Math.max(0,v.until[i]-today()),taken=v.claimed[i]===today();
   return `<section class="vipLine"><h3>${i?"Месячная":"Недельная"} карта · ${i?30:7} дней</h3>
   <div>Сразу ${redGem} ${offers[i+7][2]} ${i?" · +4 ч к лимиту AFK":""}</div>
   <small>Ежедневно${left?" · осталось дней "+left:""}</small>${bundleView(r)}
   <div class="passButtons">${left?button("passClaim:"+i,taken?"Получено":"Забрать","primary",taken?"disabled":""):""}
   ${testButton(i+7)}</div>${left?"<small>Повторная покупка продлевает карту</small>":""}</section>`;
 }).join("")+"<p>Первый день — сегодня. Смена в 00:00 UTC. Автопродления нет.</p>";
}
function rankPanel(k){
 const v=s.star,[cost,gold,xp,metal,minutes]=vipRanks[k],i=k-1,locked=vip()<k;
 const rail=freeVIP.map((_,j)=>button("vipHall:"+(j+1),rankMark(j+1),(i===j?"picked ":"")+(j<vip()&&!(v.free&1<<j)?"dot":""))).join("");
 const chests=[freeVIP[i],specialVIP[i][1]].map((r,j)=>{
  const taken=v[j?"paid":"free"]&1<<i,price=specialVIP[i][0];
  return `<section class="rankChest">${j?relic(6):campaignIcon(1)}<h4>${j?"Особый набор":"Дар ранга"}</h4>${bundleView(r)}
  ${button("rankClaim:"+(i+j*20),taken?"Получено":j?redGem+num(price):locked?"VIP "+k:"Забрать",j?"":"primary",taken||locked?"disabled":"")}</section>`;
 }).join("");
 return `<div class="rankDaily">${button("royalDaily:0",campaignIcon(1)+"Дар дня",dailySignal()?"dot":"")}${button("premiumPage:0",redGem+num(s.gifts.red)+" +")}</div>
 <div class="rankRail">${rail}</div>
 <h3>${rankTitle(k)} · VIP ${k}</h3><small>Всего пополнений от ${num(cost)} ₽</small>
 <div class="vipBuff">${[gold,xp,metal,minutes].map((n,t)=>`<span>${t===3?campaignIcon(3):lootIcon(t)}<b>${t===3?"+"+n/60+" ч":"+"+n+"%"}</b>${["Золото","Опыт","Металл","Лимит"][t]}</span>`).join("")}</div>
 <strong>${privileges[k]}</strong>
 <details><summary>Все привилегии VIP ${k}</summary>Бонусы к доходу действуют на сундук и свитки AFK.${privileges.slice(1,k+1).map((text,j)=>"<p>"+(j+1)+" · "+text+"</p>").join("")}</details>
 <div class="rankChests">${chests}</div>${v.choices.some(Boolean)?button("supplies","Выбрать награды в рюкзаке","line"):""}`;
}
function vipHall(k){premiumPage(1,vipRanks[k]&&k?k:Math.max(1,vip()))}
function rankClaim(code){
 const j=code>=20,i=code%20,v=s.star,field=j?"paid":"free";
 if(!Number.isInteger(code)||code<0||code>=40||vip()<=i||v[field]&1<<i)return;
 if(j&&!spendDiamonds(specialVIP[i][0],true))return warn("Не хватает красных алмазов");
 v[field]|=1<<i;
 const names=giveBundle(j?specialVIP[i][1]:freeVIP[i]);
 update(()=>vipHall(i+1));
 notify(names.length?names.join(" · "):"Награда получена");
}
function royalDaily(){
 const v=s.star,k=vip();
 const gifts=[[1,"Подарок дня",v.gift===today(),{blue:5*k,...(k>=15?{seal:1}:{})}],
 [10,"Сбор AFK · "+(k>=18?4:2)+" ч",v.instant===today(),null],
 [20,"Дар недели · 10 осколков SS",v.weekly===crownWeek(),null]];
 modal("Дары покровителя",'<div class="royalDaily">'+gifts.map(([n,title,taken,r],i)=>`<div class="vipLine"><h3>${title}</h3>${r&&k?bundleView(r):""}
 ${button("takeRoyal:"+i,k<n?"С VIP "+n:taken?"Получено":"Забрать","primary",taken||k<n?"disabled":"")}</div>`).join("")+"</div><p>Смена в 00:00 UTC. Дар недели обновляется в понедельник.</p>","vipHall");
}
function takeRoyal(i){
 const v=s.star,k=vip();
 if(i===0&&k&&v.gift!==today()){
  v.gift=today();giveBundle({blue:5*k,...(k>=15?{seal:1}:{})});
 }else if(i===1&&k>=10&&v.instant!==today()){
  v.instant=today();const r=grantScroll(k>=18?4:2);
  return update(()=>modal("Добыча получена",'<div class="scrollReceipt">'+chestContents(r)+'</div>',"royalDaily"));
 }else if(i===2&&k===20&&v.weekly!==crownWeek()){
  v.weekly=crownWeek();v.choices[4]++;
  return update(()=>vipChoice(4));
 }else return;
 update(royalDaily);
}
function passClaim(i){
 if(!passGifts[i]||!activePass(s,i)||s.star.claimed[i]===today())return;
 s.star.claimed[i]=today();giveBundle(passGifts[i]);update(()=>premiumPage(2));
}
function rewardTrack(k){
 const v=payDay(),day=k===5,grow=k===3,owned=day||v.funds&1<<(k-3);
 const rows=Array.from({length:day?7:grow?30:25},(_,i)=>{
   const goal=day?dayBundles[i][0]:grow?(i+1)*5:regions[i].end;
   const available=!!owned&&(day?v.spent:grow?s.level:s.stage)>=goal;
   const taken=v[day?"daily":grow?"growth":"conquest"]&1<<i;
   return {label:day?num(goal)+" ₽":grow?"Уровень "+goal:"Глава "+roman[i],available,taken,r:day?dayBundles[i][1]:fundLoot(k,i)};
 });
 return {rows,owned};
}
function trackPanel(k){
 const {rows,owned}=rewardTrack(k),ready=rows.filter(o=>o.available&&!o.taken).length;
 return `<div class="fundIntro"><h3>${k===5?"Сегодня · "+num(s.star.spent)+" ₽":k===3?"15 000 алмазов · 30 наград":"25 глав · 225 призывов"}</h3>
 <small>${k===5?"Все платежи за сутки · сброс 00:00 UTC":k===3?"Каждые 5 уровней до 150-го":"Дополнительно к бесплатному «Пути призыва»"}</small>
 ${owned?button("trackTake:"+(100*k+99),"Забрать все · "+ready,"primary",ready?"":"disabled"):testButton(k+6)}</div>
 ${rows.map(({label,available,taken,r},i)=>`<section class="fundLine"><div><b>${label}</b>${bundleView(r)}</div>${button("trackTake:"+(100*k+i),taken?"Получено":available?"Забрать":icon("lock-keyhole"),available&&!taken?"primary":"",""+(taken||!available?"disabled":""))}</section>`).join("")}`;
}
function trackTake(code){
 const k=Math.floor(code/100),id=code%100;
 if(![3,4,5].includes(k))return;
 const field=["growth","conquest","daily"][k-3];
 let count=0;
 rewardTrack(k).rows.forEach(({available,taken,r},i)=>{
   if(!available||taken||i!==id&&id!==99)return;
   s.star[field]|=1<<i;giveBundle(r);count++;
 });
 update(()=>premiumPage(k));if(count)notify("Получено наград · "+count);
}
function payHistory(){
 const v=s.star;
 return `<p>Сумма тестовых покупок · ${num(v.total)} ₽<br>Последние 200 операций · без оплаты</p>
 ${v.log.map(([time,i])=>`<div class="fundLine"><div>${offers[i][0]}<small>${new Date(time).toLocaleString("ru-RU")}</small></div>+${num(offers[i][1])} ₽</div>`).join("")}
 ${v.total?button("rollbackInfo","Сброс тестовых покупок","line"):""}`;
}
function rollbackInfo(){
 const blocked=s.bag.items.length>inventoryCapacity;
 modal("Сброс покупок",`<p>Обнулятся VIP, история, тестовые красные алмазы, карты и фонды. Доступ к сфере закроется. Уровень героя, предметы, уже полученные награды и прогресс кампании сохранятся.</p>
 ${blocked?"<p>Сначала освободите места в рюкзаке сверх лимита "+inventoryCapacity+".</p>":""}
 ${button("download","Скачать сохранение","line")}${button("rollbackTest","Подтвердить сброс","line",blocked?"disabled":"")}`,"premiumPage:6");
}
function rollbackTest(){
 if(!dialog.open||!dialog.querySelector("[data-a=rollbackTest]")||s.bag.items.length>inventoryCapacity)return;
 s.star={...newStar(),choices:s.star.choices,feed:s.star.feed};
 s.gifts.paidDay=0;s.gifts.red=0;
 s.jewels.windows=s.jewels.windows.filter(([end])=>end<=chestLimit(s));
 s.vault.taken.length=3;
 update(treasury);
}
function tabSignal(i){
 const v=s.star;
 if(i===1)return dailySignal()||v.free!==(1<<vip())-1;
 if(i===2)return v.until.some((day,j)=>day>today()&&v.claimed[j]!==today());
 return i>=3&&i<=5&&rewardTrack(i).rows.some(o=>o.available&&!o.taken);
}
function premiumPage(k,rank=Math.max(1,vip())){
 if(!premiumTabs[k])return;
 payDay();
 const panel=k===0?diamondShop():k===1?rankPanel(rank):k===2?passPanel():k===6?payHistory():trackPanel(k);
 modal("Звёздный покровитель",`<div class="premium"><div class="payTabs">${premiumTabs.map((name,i)=>button("premiumPage:"+i,[redGem,relic(1),relic(5),relic(9),relic(3),campaignIcon(1),relic(7)][i]+"<small>"+name+"</small>",(i===k?"picked ":"")+(tabSignal(i)?"dot":""))).join("")}</div>
 ${court()}<div class="premiumBody">${panel}</div></div>`);
 for(const rail of dialog.querySelectorAll(".payTabs,.rankRail")){
   const chosen=rail.querySelector(".picked");
   rail.scrollLeft=chosen.offsetLeft-(rail.clientWidth-chosen.offsetWidth)/2;
 }
}
function refreshSecret(){
 if(vip()<13||s.star.refresh===today())return;
 s.star.refresh=today();s.capital.sold.fill(0,4,8);update(()=>venue(5));
}
const starActions={vipHall,premiumPage,buyTest,rankClaim,royalDaily,takeRoyal,passClaim,trackTake,vipChoice,vipPick,refreshSecret,rollbackInfo,rollbackTest};
