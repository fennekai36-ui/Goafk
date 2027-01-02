// Display metadata is derived from the same balances used by the game.
function treasureArt(i,cls="relic"){
 return `<i class="${cls} treasureArt" style="background-position:${i%4*100/3}% ${Math.floor(i/4)*100/3}%" aria-hidden="true"></i>`;
}
const pocketLabels=["Все","Дары","Книги","Звери","Отряд","Камни","Запасы"];
const pocketNames=["Все","Расходники","Книги","Питомцы","Спутники","Камни","Ресурсы"];
const pocketArt=[()=>archiveArt(7,"relic"),()=>treasureArt(9),()=>talentArt(0),()=>treasureArt(13),()=>treasureArt(7),()=>jewelIcon(0,6,false),()=>treasureArt(10)];
let pocket=0,stashOrder=0,gearOrder=0;
function inventoryIndex(){
 const out=new Map();
 function put(id,name,pic,n,rank,group,info,source,action){
   out.set(String(id),{id:String(id),name,pic,n,rank,group,info,source,action});
 }
 const v=s.vault,c=s.company;
 const member=s.hall.member;
 put("hallSign","Знаки гильдии",hallIcon(0),member.tokens,3,6,"Обновляют ассортимент лавки гильдии.","Взносы и сражения","guild:4");
 put("hallBook","Книга гильдии",hallIcon(1),member.books,3,2,"Повышает навыки гильдии.","Подземелье, активность и лавка","guild:2");
 put("hallWood","Древесина",hallIcon(2),member.wood,2,6,"Даёт 800 опыта гильдии при вкладе в Мировое древо.","Подземелье и лавка","guild:3");
 put("wolf","Медный волк",innIcon(3),s.inn.tokens,2,6,"Жетон для покупки угощений в таверне.","Заказы таверны и игра «Пять волков»","innKitchen");
 put("gold","Золото",coin,s.gold,0,6,"Тренировка героя, кузница и усиление слотов.","Кампания, сундук AFK, онлайн","training");
 put("blue","Алмазы",gem,s.profile.diamonds,2,6,"Покупки за синие алмазы. Красные покрывают недостающую сумму.","Задания, календарь и онлайн","treasury");
 put("red","Красные алмазы",redGem,s.gifts.red,5,6,"Заменяют синие 1 к 1. Красную цену можно оплатить только красными.","Тестовое пополнение и каждый 25-й этаж башни","treasury");
 put("magicDust","Магическая пыль",dustArt,s.magicDust,3,6,"Три дополнительных свойства вещи и повторное зачарование.","Разбор снаряжения вручную или автоматически","enchantList");
 put("metal","Металл",treasureArt(10),s.bag.metal,1,6,"Материал для закалки снаряжения.","Разбор экипировки и сундук AFK","forge");
 put("seal","Свиток призыва",campaignIcon(0),c.seals,3,6,"Один свиток даёт один призыв. Десять позволяют открыть сразу десять карт.","Главы, календарь, онлайн и сундук AFK","altar");
 put("ticket","Билет рейда",lootIcon(4),s.growth.tickets,1,6,"Один билет за повторное прохождение этапа без боя.","Каждый час в сундуке AFK","story");
 put("dust","Звёздная пыль",heirArt(46),s.war.dust,3,6,"Материал развития наследия.","Редкая добыча AFK","warHall");
 put("core","Ядро разлома",heirArt(47),s.war.cores,4,6,"Трофей мирового босса.","Разлом","worldBoss");
 goods.forEach((name,j)=>put(["book","codex","food"][j]||"pet"+j,name,relic(j+9),v.stock[j],[2,4,0,2,2,2,2][j],j<2?2:3,
  j<2?["Повышает уровень умений и приёмов героя.","Нужен для продвинутых уровней умений."][j]:j===2?"Развитие питомцев всех четырёх стезей.":"Ресурс питомцев стези «"+paths[j-3]+"».",
  j===1?"Все три задания смены и стражи глав":j<3?"Задания и сундук AFK":"Сундук AFK при выборе этой стези",j<2?"skills":j===2?"pets":"pets:"+(j-3)*5));
 talentBooks.forEach((name,j)=>put("tal"+j,name,talentArt(j),s.talentBooks[j],3,2,"Вместе с очками развивает таланты ветки «"+talentPaths[j]+"».","Выбранная ветка в сундуке AFK, академия и календарь","mastery:"+j*8));
 put("potions","Зелье опыта",growthArt(1),s.growth.potions,2,4,"Даёт спутнику 50 опыта. Также расходуется на тренировки.","Башня испытаний, бои и сбор AFK","choosePupil");
 put("fruit","Фрукт роста",growthArt(0),s.growth.fruit,4,4,"Открывает каждый 20-й уровень спутника после заполнения шкалы опыта.","Первое прохождение этажа и ежедневный блиц башни","choosePupil");
 manuals.forEach((name,j)=>put("xp"+j,name,sigil(8+j),s.growth.books[j],j+1,2,"Даёт спутнику "+num(bookXP[j])+" опыта.",["Сундук AFK и поручения","Поручения, переплёт и AFK","Переплёт, календарь и поручения"][j],"scribe"));
 denLoot().forEach(([name,n,pic,action],i)=>{
  const gear=i>=11&&!name.startsWith("Осколки");
  put("den"+name,name,pic,n,i<6?[2,4,2,3,3,4][i]:i<11?i-5:gear?Math.max(0,denRanks.findIndex(r=>name.includes(" "+r+" ·"))):2,3,
  i<6?["Развитие ранга зверя","Усиление питомца","Древо инстинктов","Развитие навыков","Усиление снаряжения питомца","Ускорение выведения"][i]:i<11?"Время выведения · "+eggHours[i-6]+" ч":gear?"Снаряжение питомца":"Личные осколки питомца",i>=6&&i<11?"Стражи глав и вылазки питомцев"+([6,8].includes(i)?" · Охота":""):"Вылазки питомцев",action);
 });
 s.gifts.items.forEach((n,i)=>{
  const [name,pic]=giftInfo(i);
  put(i,name,pic,n,i<5?i:i-4,1,i<5?"Один личный осколок случайного спутника ранга "+grades[i]+". Все спутники ранга равновероятны.":"Мгновенные награды AFK за "+lootHours[i-5]+" ч. Накопленное время сундука сохраняется.",[0,5].includes(i)?"Онлайн и магазин":"Магазин и дары покровителя","giftView:"+i);
 });
 choiceKeys.forEach((key,i)=>{
  const [name,pic]=vipLoot(key);
  put(key,name,pic,s.star.choices[i],i===0?3:4,1,i===4?"10 личных осколков выбранного спутника SS.":i===2||i===3?"Один самоцвет выбранного вида.":"Выберите спутника. Повторная карта даёт 10 личных осколков.","Дары покровителя","vipChoice:"+i);
 });
 c.shards.forEach((n,i)=>{
  if(n)put("sh"+i,"Осколки · "+allies[i][0],face(i),n,quality[i],4,"Повышают звёзды спутника "+allies[i][0]+".","Алтарь, поручения и сундук AFK","inspectAlly:"+i);
 });
 s.jewels.bag.forEach((n,i)=>{
  if(!n)return;
  const row=prizeRecord("stone"+i);
  out.set(row.id,row);
 });
 return out;
}
function gearRecord(it){
 const set=itemSets[it.set];
 const n=s.bag.items.filter(x=>x.type===it.type&&x.set===it.set).length;
 return {id:"gear"+it.type+"-"+it.set,name:itemName(it),pic:art(it),n,rank:set.rarity,info:set.label+" · "+(it.rolls?it.rolls.map((v,i)=>itemStatNames[i]+" +"+itemStatValue(it,v,i)).join(" · "):"Каждая характеристика от "+set.min+" до "+set.max),source:"Кампания и крафт из трёх вещей предыдущего ранга"};
}
function allyRecord(i){
 return {id:"ally"+i,name:allies[i][0],pic:face(i),n:Number(!!s.company.copies[i]),rank:quality[i],info:grades[quality[i]]+" · "+roleOf(i)[0]+" · "+allies[i][1]+". "+allies[i][2],source:"Алтарь призыва · повторная карта даёт 10 осколков",unit:true};
}
function prizeRecord(key){
 if(key==="heroXP")return {name:"Опыт героя",pic:lootIcon(1),n:s.xp,rank:1,info:"До следующего уровня · "+num(needed(s.level)-s.xp),source:"Кампания и AFK",label:"Текущий уровень"};
 if(key.startsWith("stone")){
  const i=+key.slice(5),j=Math.floor(i/10),lv=i%10+1;
  return {id:key,name:jewelTypes[j][0]+" · "+lv,pic:jewelIcon(j,lv,false),n:s.jewels.bag[i],rank:Math.ceil(lv/2),group:5,info:itemTypes[j].name+" · "+jewelTypes[j][1]+" "+jewelLabel(j,jewelAmount(j,lv)),source:"Сундук AFK с главы X и кузница",action:"jewelForge:"+i};
 }
 if(key.startsWith("first")){
  const r=firstPrizes[+key.slice(5)];
  if(r.card)return allyRecord(allies.findIndex(a=>a[0]===r.card));
  if(r.type!==undefined)return gearRecord({type:r.type,set:firstItem(r).rank});
  key=r.books?"tal0":r.seals?"seal":"7";
 }
 if(grades.includes(key))key=String(grades.indexOf(key));
 if(/^h\d+$/.test(key))key=String(5+lootHours.indexOf(+key.slice(1)));
 if(key==="cardS"||key==="cardSS"||key==="gem7"){
  const [name,pic]=vipLoot(key);
  return {name,pic,rank:4,n:0,info:key==="gem7"?"Случайный самоцвет уровня 7 сразу попадает в рюкзак.":"Сразу открывает спутника указанного ранга. Повтор даёт 10 личных осколков.",source:"Дары покровителя"};
 }
 return inventoryIndex().get(key);
}
function examineAttr(key){return `data-inspect="${key}" role="button" tabindex="0" aria-label="Подробнее о награде"`}
function inspectLoot(row){
 if(!row)return;
 const box=document.createElement("dialog");
 box.className="lootLens";
 box.innerHTML=`<form method="dialog"><button class="tiny" aria-label="Закрыть">${icon("x")}</button></form>
 <div class="lensArt">${row.pic}</div><h2>${row.name}</h2><strong>${row.unit?"В коллекции":row.label||"В рюкзаке"} · ${num(row.n)}</strong>
 <p>${row.info}</p><small>Где получить</small><p>${row.source}</p>`;
 document.body.append(box);
 box.addEventListener("close",()=>box.remove(),{once:true});
 box.onclick=e=>{if(e.target===box)box.close()};
 box.showModal();
}
document.addEventListener("keydown",e=>{
 if(e.target.matches("[data-inspect]")&&["Enter"," "].includes(e.key)){e.preventDefault();e.target.click()}
});
document.addEventListener("click",e=>{
 const target=e.target.closest("[data-inspect]");
 if(!target)return;
 e.stopImmediatePropagation();
 inspectLoot(prizeRecord(target.dataset.inspect));
});

const freshKey="goafk.newLoot.1";
let unseenLoot=new Set();
try{unseenLoot=new Set(JSON.parse(localStorage.getItem(freshKey)||"[]"))}catch{}
function saveFlags(){
 try{localStorage.setItem(freshKey,JSON.stringify([...unseenLoot]))}catch{}
}
const gearKey=it=>"piece."+[it.type,it.set,...it.rolls].join(".");
function markSeen(id){if(unseenLoot.delete(id))saveFlags()}
function orderButton(gear){
 const order=gear?gearOrder:stashOrder;
 return button(gear?"gearSort":"stashSort",icon("chevrons-up")+[gear?"По порядку":"По типу","Редкие выше",gear?"По силе":"По количеству","Новые выше"][order],"lootSort");
}
function arrangedGear(){
 const list=s.bag.items.map((it,index)=>({it,index}));
 if(gearOrder)list.sort(({it:a},{it:b})=>gearOrder===1?b.set-a.set:gearOrder===2?totalItemStats(b)-totalItemStats(a):Number(unseenLoot.has(gearKey(b)))-Number(unseenLoot.has(gearKey(a))));
 return list;
}
function pocketItems(){
 const rows=[...inventoryIndex().values()].filter(r=>r.n>0||["book","codex","food","gold","blue","red","seal","ticket","dust","core","metal","tal0","tal1","tal2","xp0","xp1","xp2","fruit","potions"].includes(r.id));
 return rows.sort((a,b)=>[a.group-b.group,b.rank-a.rank,b.n-a.n,Number(unseenLoot.has(b.id))-Number(unseenLoot.has(a.id))][stashOrder]);
}
function supplies(){
 const rows=pocketItems();
 const tabs=pocketNames.map((name,i)=>button("pocket:"+i,pocketArt[i]()+"<small>"+pocketLabels[i]+"</small>","pocketTab"+(rows.some(r=>r.group===i&&unseenLoot.has(r.id))?" dot":""),`aria-label="${name}" aria-pressed="${pocket===i}"`)).join("");
 const tiles=rows.map((r,j)=>{
  if(pocket&&pocket!==r.group)return "";
  const quick=r.group===1;
  return button(quick?r.action:"stockView:"+j,r.pic+`<b>${num(r.n)}</b><small>${r.name}</small>`+(unseenLoot.has(r.id)?"<em>Новое</em>":""),"stockTile",`style="--tone:${itemRarities[Math.min(6,r.rank)].color}" data-stock="${esc(r.id)}"`);
 }).join("");
 packWindow(true,`<div class="pockets">${tabs}</div>
 <div class="stashHead"><strong>${pocketNames[pocket]}</strong>${orderButton(false)}</div>
 <div class="packScroll"><div class="lootGrid">${tiles}</div>${tiles?"":"<p>"+["","Свитки и осколки можно получить за онлайн.","Книги встречаются в сундуке AFK.","Отправьте питомцев в вылазку.","Личные осколки выпадают на алтаре.","Самоцветы выпадают в AFK с главы X.","Пока пусто."][pocket]+"</p>"}</div>`);
}
function stockView(i){
 const r=pocketItems()[i];
 if(!r)return;
 markSeen(r.id);
 modal(r.name,`<div class="lensArt">${r.pic}</div><h3>В рюкзаке · ${num(r.n)}</h3><p>${r.info}</p><h3>Где получить</h3><p>${r.source}</p>${button(r.action,"Перейти "+icon("chevron-right"),"primary")}`,"supplies");
}
const stashActions={stockView,pocket:i=>{pocket=i;supplies()},stashSort:()=>{stashOrder=(stashOrder+1)%4;supplies()},gearSort:()=>{gearOrder=(gearOrder+1)%4;bag()}};

function beforeLoot(){
 return {rows:inventoryIndex(),level:s.level,xp:s.xp,gear:new Set(s.bag.items),copies:s.company.copies.slice(),marks:s.capital.marks};
}
function receivedLoot(before,show=true){
 const rows=[];
 for(const row of inventoryIndex().values()){
  const gain=row.n-(before.rows.get(row.id)?.n||0);
  if(gain>0){rows.push({...row,gain});unseenLoot.add(row.id)}
  if(!row.n)unseenLoot.delete(row.id);
 }
 for(const it of s.bag.items)if(!before.gear.has(it)){rows.push({...gearRecord(it),gain:1});unseenLoot.add(gearKey(it))}
 s.company.copies.forEach((n,i)=>{if(n&&!before.copies[i])rows.push({...allyRecord(i),gain:1})});
 let xp=s.xp-before.xp;
 for(let l=before.level;l<s.level;l++)xp+=needed(l);
 if(xp>0)rows.push({...prizeRecord("heroXP"),gain:xp});
 if(s.capital.marks>before.marks)rows.push({name:"Знаки высоты",pic:icon("crown"),n:s.capital.marks,gain:s.capital.marks-before.marks,rank:3,info:"Валюта лавки высоты.",source:"Башня"});
 if(!rows.length)return;
 const known=new Set(s.bag.items.map(gearKey));
 for(const key of unseenLoot)if(key.startsWith("piece.")&&!known.has(key))unseenLoot.delete(key);
 saveFlags();
 if(show)displayLoot(rows);
}
function trackLoot(action){
 const before=beforeLoot();
 action();
 receivedLoot(before);
}
const lootActions=new Set("takeWagon hallSweep hallAll destroy confirmScrap innCash patron bank fuseJewel collect onlineTake firstTake claimChapter takeGift takeLetter rankClaim takeRoyal passClaim trackTake vipPick openGift useSphere claim collectTome retrieve sweep towerClaim bolt buyCity trialPack buyTest redBuy bindBooks transcribe".split(" "));
function displayLoot(rows){
 $(".lootCurtain")?.remove();
 const layer=document.createElement("section");
 layer.className="lootCurtain";
 layer.innerHTML=`<div class="rewardStrip"><h2>Получено</h2><div class="spoilsRow">${rows.map((r,i)=>`<button style="--delay:${Math.min(i,8)*60}ms;--tone:${itemRarities[Math.min(6,r.rank)].color}" class="${r.rank>=3?"rarePrize":""}">${r.pic}<b>×${num(r.gain)}</b><small>${r.name}</small></button>`).join("")}</div><small>Коснитесь фона, чтобы продолжить</small></div>`;
 const host=dialog.open?dialog:document.body;
 host.append(layer);
 layer.addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();dismiss()}});
 let timer;
 const dismiss=()=>{clearTimeout(timer);layer.remove()};
 layer.querySelectorAll("button").forEach((el,i)=>el.onclick=e=>{e.stopPropagation();clearTimeout(timer);inspectLoot(rows[i])});
 layer.onclick=dismiss;
 timer=setTimeout(dismiss,rows.length>5?4400:3100);
 layer.addEventListener("pointerdown",()=>clearTimeout(timer));
 layer.querySelector(".spoilsRow").addEventListener("scroll",()=>clearTimeout(timer));
 layer.querySelector("button").focus({preventScroll:true});
}
let previousPower;
function powerChange(next){
 const old=previousPower;
 previousPower=next;
 if(!old||next.power<=old.power)return;
 queueMicrotask(()=>{
  $(".powerRise")?.remove();
  const el=document.createElement("div"),host=dialog.open?dialog:document.body;
  el.className="powerRise";el.role="status";
  const values=[["Спутники",next.rosterPower-old.rosterPower," БР"],["Урон",next.attack-old.attack],["Здоровье",next.health-old.health],...next.attributes.map((n,i)=>[itemStatNames[i],n-old.attributes[i]]),
   ...["crit","critical","block"].map((key,i)=>[["Крит","Урон крита","Поглощение"][i],Math.round((next[key]-old[key])*10000)/100," п. п."])];
  el.innerHTML=`<strong>БР <b></b> <em>+\u2009${num(next.power-old.power)}</em></strong><small>${values.filter(([,n])=>n).map(([label,n,unit])=>label+" "+(n>0?"+":"")+num(n)+(unit||"")).join("  ·  ")}</small>`;
  host.append(el);
  const start=performance.now(),reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  function tick(t){
   if(!el.isConnected)return;
   const f=reduced?1:Math.min(1,Math.max(0,(t-start)/700));
   el.querySelector("b").textContent=num(Math.round(next.power-(next.power-old.power)*(1-f)**3));
   if(f<1)requestAnimationFrame(tick);
  }
  tick(start);setTimeout(()=>el.remove(),2900);
 });
}
function archiveArt(i,cls){
 return `<i class="${cls} archiveArt" style="background-position:${i%3*50}% ${Math.floor(i/3)*50}%" aria-hidden="true"></i>`;
}
