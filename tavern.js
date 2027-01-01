// The hall shares the city's completed contracts and building level.
function newInn(){return {tokens:3,meal:0,left:0,day:0,games:0,roll:0,held:0,dice:[0,0,0,0,0]}}
function readInn(raw,check,int){
 if(raw===undefined)return newInn();
 check(raw&&Array.isArray(raw.dice)&&raw.dice.length===5);
 const roll=int(raw.roll,3),held=int(raw.held,31),left=int(raw.left,6),meal=int(raw.meal,3);
 check((roll||!held)&&!!meal===!!left);
 return {tokens:int(raw.tokens),day:int(raw.day),games:int(raw.games,innPrices.length),roll,held,left,meal,
   dice:raw.dice.map(x=>int(x,roll?6:0,roll?1:0))};
}
const innFood=[
 ["Похлёбка дозорного","Здоровье +18%",1],
 ["Рулька на углях","Урон +15%",2],
 ["Черничный пирог","Урон крита +60 п. п.",2]
];
const innIcon=i=>`<i class="innIcon" style="background-position:${i%2*100}% ${Math.floor(i/2)*100}%"></i>`;
const innRank=()=>1+Math.floor(s.capital.completed/5);
const innGold=()=>300+100*s.capital.districts[0]+50*(innRank()-1);
const innReady=()=>s.capital.patron&&s.capital.progress>=patrons[s.capital.patron-1][2];
const innWages=[["book",3],["seal",2],["codex",1],["metal",120],["food",30],["xp1",2]];
const innTales=[
 "На перевале застряли три повозки. Отвлеки дозор, и я выведу людей.",
 "На верхних этажах погасли маяки. Пробей путь для смотрителей.",
 "Два главаря держат в страхе всю округу. Пора положить этому конец.",
 "Старые склады ещё целы. Проверь знакомые дороги, пока не выпал снег.",
 "У ручья свежие следы. Выследи зверя до того, как он выйдет к домам.",
 "На тропе за бродом пропал разведчик. Осмотри четыре участка пути."
];
function innStamp(){
 const g=s.inn;
 if(g.day!==today()){g.day=today();g.games=0}
}
function innWallet(){
 const g=s.inn;
 return `<div class="innWallet"><span>${innIcon(3)} ${num(g.tokens)}</span><span>${g.left?innIcon(g.meal-1)+innFood[g.meal-1][1]+" · "+g.left+" поб.":"Медные волки"}</span></div>`;
}
function tavern(page=0){
 innStamp();
 const c=s.capital,g=s.inn,tier=c.districts[0],active=c.patron;
 const other=page===1;
 const ids=active?[active]:other?[4,5,6]:[1,2,3];
 const targets=[["innStory:"+ids[0],"Заказы"],["innKitchen","Угощения"],["innDice",g.roll?"Продолжить":(g.games<3?"Кости · "+(3-g.games):"Кости")]];
 const scene=`<div class="innScene">${targets.map(([a,label])=>button(a,"<span>"+label+"</span>","innSpot")).join("")}</div>`;
 const cards=ids.map(id=>{
  const j=id-1,[name,task,n]=patrons[j],who=patronId(j),[key,amount]=innWages[j];
  const pic=[relic(9),campaignIcon(0),relic(10),treasureArt(10),relic(11),sigil(9)][j];
  return `<article><button class="innGuest" data-a="innStory:${id}">${face(who)}<span>${allies[who][0]}</span></button>
   <b>${name}</b><small>${task} · ${active?c.progress+"/":""}${n}</small>
   <span class="innPay" ${examineAttr(key)}>${pic} ×${amount}</span>
   ${active?`<progress value="${c.progress}" max="${n}"></progress>`:""}
   ${active&&!innReady()?button(["","map","tower","map","story","hunts","journey"][id],"Отправиться","innAccept")+button("patron:"+id,"Отказаться","innPlain"):button("patron:"+id,active?"Забрать":"Принять","innAccept")}
  </article>`;
 }).join("");
 modal("У медного волка",`<section class="innHall">
 ${scene}${innWallet()}
 <div class="innBar"><strong>${active?"Ваш заказ":other?"За стенами":"В городе"}</strong>
 ${active?"":button("innPage:"+Number(!other),(other?"В городе":"За стенами")+icon("chevron-right"),"innPlain")}</div>
 <div class="innGuests ${active?"signed":""}">${cards}</div>
 <div class="innBonus">За каждый заказ ещё ${coin} ${num(innGold())} ${innIcon(3)} ${c.completed%5===4?5:2}</div>
 <div class="innRep"><div>Репутация · ${innRank()}<small>${c.completed%5} / 5</small></div><progress max="5" value="${c.completed%5}"></progress><small>Новый ранг даёт 3 жетона и +50 золота за каждый следующий заказ.</small></div>
 <div class="innFoot">${button("errands",icon("users-round")+" Поручения","innPlain")}${button("innBuild",icon("hammer")+" Зал · "+tier,"innPlain")}</div>
 </section>`,"city");
}
function innBuild(){
 const n=s.capital.districts[0],[gold,metal]=buildCost(n);
 modal("Расширение зала",`<div class="innScene"></div><h3>Зал · Ур. ${n} → ${n+1}</h3>
 <p>Золото за заказ · ${num(innGold())} → ${num(innGold()+100)}</p>
 <p>У вас ${coin} ${num(s.gold)} · ${treasureArt(10)} ${num(s.bag.metal)}</p>
 ${button("buildDistrict:0","Расширить "+coin+num(gold)+treasureArt(10)+num(metal),"primary")}`,"venue:0");
}
function innStory(id){
 const j=id-1,who=patronId(j),[name,task,n,prize]=patrons[j];
 modal(name,`<div class="innStory"><div class="innBrowse">
 ${s.capital.patron?"":tiny("innStory:"+(id===1?6:id-1),"chevron-left","Предыдущий заказ")}${face(who)}
 ${s.capital.patron?"":tiny("innStory:"+(id===6?1:id+1),"chevron-right","Следующий заказ")}</div><h3>${allies[who][0]}</h3><p>«${innTales[j]}»</p></div>
 <h3>${task} · ${n}</h3><p>${prize} · ${coin} ${num(innGold())} · ${innIcon(3)} ${s.capital.completed%5===4?5:2}</p>
 <p>Можно вести один заказ. Срок не ограничен.</p>
 ${button(s.capital.patron?"venue:0":"patron:"+id,s.capital.patron?"Вернуться":"Принять заказ","primary")}`,"innPage:"+Number(id>3));
}
function innKitchen(i=0){
 if(!innFood[i])i=0;
 const g=s.inn,[name,effect,cost]=innFood[i];
 modal("Кухня таверны",`<section class="innHall">${innWallet()}<div class="innDish">${innIcon(i)}</div>
 <h3>${name}</h3><p>${effect} · 6 побед</p>
 <div class="innMenu">${innFood.map(([title],j)=>button("innKitchen:"+j,innIcon(j)+"<small>"+title+"</small>",i===j?"on":"")).join("")}</div>
 <p>Действует в боях героя, включая башню и походы. Поражения и быстрые рейды порции не расходуют.</p>
 ${button("innEat:"+i,g.left?"Осталось побед · "+g.left:g.tokens<cost?"Нужно жетонов · "+cost:"Заказать "+innIcon(3)+cost,"primary",g.left||g.tokens<cost?"disabled":"")}
 <small>Жетоны дают за заказы и партии в кости.</small></section>`,"venue:0");
}
function innEat(i){
 const g=s.inn;
 if(!innFood[i]||g.left||g.tokens<innFood[i][2])return;
 g.tokens-=innFood[i][2];g.meal=i+1;g.left=6;
 update(tavern);
}
function innBuff(a){
 const g=s.inn;
 if(!g.left)return;
 if(g.meal===1)a.health=Math.ceil(a.health*1.18);
 if(g.meal===2)a.attack=Math.ceil(a.attack*1.15);
 if(g.meal===3)a.critical+=.6;
}
function innWin(){
 const g=s.inn;
 if(g.left>0&&--g.left===0)g.meal=0;
}
const innHands=[["Россыпь",1],["Пара",2],["Две пары",3],["Тройка",4],["Длинный ряд",5],["Фулл-хаус",6],["Каре",8],["Пять волков",12]];
function handValue(dice){
 const values=[...new Set(dice)],counts=values.map(n=>dice.filter(x=>x===n).length).sort((a,b)=>b-a);
 if(counts[0]===5)return 7;
 if(counts[0]===4)return 6;
 if(counts[0]===3)return counts[1]===2?5:3;
 if(counts[0]===2)return counts[1]===2?2:1;
 return Math.max(...dice)-Math.min(...dice)===4?4:0;
}
const innPrices=[0,0,0,10,25,50,100,150];
const ivoryNames=["Ворон","Роза","Мечи","Олень","Корона","Волк"];
function ivory(v){
 return `<i class="ivory" role="img" aria-label="${ivoryNames[v-1]}" style="background-position:${(v-1)%3*50}% ${v>3?100:0}%"></i>`;
}
function innDice(){
 innStamp();
 const g=s.inn,[title,n]=innHands[handValue(g.dice)],price=innPrices[g.games];
 const canRoll=g.roll?g.roll<3&&g.held!==31:price!==undefined;
 const dice=g.dice.map((v,i)=>{
  const held=!!(g.held&1<<i),face=v||[1,6,3,2,5][i];
  return button("innHold:"+i,ivory(face)+(held?icon("lock-keyhole"):""),held?"held":"",
    `aria-label="Кость ${i+1} · ${ivoryNames[face-1]}" aria-pressed="${held}" ${!g.roll||g.roll===3?"disabled":""}`);
 }).join("");
 const caption=g.roll?"Бросок "+g.roll+" из 3":price===undefined?"Все партии сыграны":price?"Дополнительная партия · "+(g.games-2)+" / 5":"Бесплатных партий · "+(3-g.games)+" / 3";
 const hint=!g.roll?price===undefined?"Новые партии в 00:00 UTC":"Соберите комбинацию за три броска":g.roll===3?"Партия завершена":g.held===31?"Снимите замок, чтобы перебросить кость":"Коснитесь кости, чтобы оставить её";
 const rollLabel=g.roll?"Перебросить":price?"Играть "+gem+price:"Бросить кости";
 modal("Пять волков",`<section class="wolfTable">
 <div class="wolfBar"><span>${innIcon(3)}${num(g.tokens)}</span>${walletGems()}${tiny("innRules","circle-help","Как играть")}</div>
 <div class="wolfTitle"><small>${caption}</small><h3>${g.roll?title:"Пять волков"}</h3>
 ${g.roll?`<strong>${innIcon(3)} ×${n}</strong>`:"<span>У медного волка</span>"}</div>
 <div class="innDice">${dice}</div>
 <div class="wolfPanel">
 <div class="wolfHint">${hint}</div>
 <div class="wolfActions">${canRoll?button("innRoll",rollLabel,"wolfRoll"):""}${g.roll?button("innCash","Забрать "+innIcon(3)+n,"wolfTake"):""}${!g.roll&&!canRoll?button("innKitchen","К угощениям","wolfRoll"):""}</div>
 <div class="wolfLinks">${button("innRules","Комбинации","innPlain")}${button("innKitchen",innIcon(0)+" Кухня","innPlain")}</div>
 </div></section>`,"venue:0");
 dialog.classList.add("wolfRoom");
}
function innRules(){
 const examples=["12346","11236","11223","11123","12345","11222","33334","55555"];
 modal("Комбинации",`<section class="wolfRules">
 <p>До трёх бросков за партию. Нажмите на кость, чтобы закрепить её или снять замок. Забрать жетоны можно после любого броска.</p>
 ${innHands.map(([name,n],i)=>`<div><b>${name}</b><span>${[...examples[i]].map(k=>ivory(+k)).join("")}</span>${innIcon(3)}${n}</div>`).join("")}
 <h3>Порядок граней</h3>
 <div class="ivoryLine">${ivoryNames.map((name,i)=>`<span>${ivory(i+1)}<small>${name}</small></span>`).join("")}</div>
 <p>Длинный ряд — любые пять соседних символов в этом порядке. Расположение костей на столе не важно.</p>
 <p>Первые три партии бесплатны. Следующие пять стоят ${innPrices.slice(3).join(", ")} алмазов. Перебросы бесплатны. Обновление в 00:00 UTC.</p>${button("innDice","К столу","primary")}</section>`,"innDice");
}
function innOffer(price){
 const g=s.inn,blue=Math.min(price,s.profile.diamonds),red=price-blue,missing=price-diamondBalance();
 const payment=missing>0?"Не хватает "+num(missing)+" алм.":(blue?gem+" "+blue:"")+(red?" "+redGem+" "+red:"");
 modal("Ещё одна партия",`<section class="wolfOffer"><h3>Партия ${g.games-2} из 5</h3>
 <p>До трёх бросков · ${gem} ${price}</p>
 <p>${missing>0?"":"Спишется "}${payment}</p>
 ${missing>0?button("treasury","Пополнить","primary"):button("innBuy:"+price,"Начать за "+gem+price,"primary")}
 ${button("innDice","Вернуться к столу","line")}</section>`,"innDice");
}
function innBuy(price){
 innStamp();
 const g=s.inn;
 if(g.roll||!price||innPrices[g.games]!==price||!dialog.open||!dialog.querySelector(".wolfOffer"))return innDice();
 if(!spendDiamonds(price))return innOffer(price);
 tossIvory();
}
function innRoll(){
 innStamp();
 const g=s.inn;
 if(g.roll>=3||g.held===31)return;
 if(!g.roll){
  const price=innPrices[g.games];
  if(price===undefined)return innDice();
  if(price)return innOffer(price);
 }
 tossIvory();
}
function tossIvory(){
 const g=s.inn;
 if(!g.roll)g.games++;
 g.dice=g.dice.map((v,i)=>g.held&1<<i?v:1+Math.floor(Math.random()*6));g.roll++;
 update(innDice);$(".innDice").classList.add("rolled");
}
function innHold(i){
 const g=s.inn;
 if(!g.roll||g.roll===3||!g.dice[i])return;
 g.held^=1<<i;stay(innDice);
}
function innCash(){
 const g=s.inn;
 if(!g.roll)return;
 g.tokens+=innHands[handValue(g.dice)][1];g.roll=g.held=0;g.dice.fill(0);
 update(innDice);
}
const innActions={innPage:tavern,innStory,innKitchen,innBuild,innEat,innRules,innBuy,innDice,innRoll,innHold,innCash};
