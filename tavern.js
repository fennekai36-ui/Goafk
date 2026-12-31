// The hall shares the city's completed contracts and building level.
function newInn(){return {tokens:3,meal:0,left:0,day:0,games:0,roll:0,held:0,dice:[0,0,0,0,0]}}
function readInn(raw,check,int){
 if(raw===undefined)return newInn();
 check(raw&&Array.isArray(raw.dice)&&raw.dice.length===5);
 const roll=int(raw.roll,3),held=int(raw.held,31),left=int(raw.left,6),meal=int(raw.meal,3);
 check((roll||!held)&&!!meal===!!left);
 return {tokens:int(raw.tokens),day:int(raw.day),games:int(raw.games,3),roll,held,left,meal,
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
 const targets=[["innStory:"+ids[0],"Заказы"],["innKitchen","Угощения"],["innDice",g.roll?"Продолжить":("Кости · "+(3-g.games))]];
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
function innPips(n){
 if(!n)return "?";
 const dots=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][n];
 return `<svg viewBox="0 0 42 42" aria-hidden="true">${dots.map(k=>`<circle cx="${9+k%3*12}" cy="${9+Math.floor(k/3)*12}" r="4" fill="currentColor"/>`).join("")}</svg>`;
}
function innDice(){
 innStamp();
 const g=s.inn,[title,n]=innHands[handValue(g.dice)];
 const dice=g.dice.map((v,i)=>button("innHold:"+i,innPips(v),g.held&1<<i?"held":"",`aria-label="Кость ${i+1} · ${v}" aria-pressed="${!!(g.held&1<<i)}" ${!g.roll||g.roll===3?"disabled":""}`)).join("");
 const canRoll=g.roll?g.roll<3&&g.held!==31:g.games<3;
 modal("Пять волков",`<section class="innHall">${innWallet()}<div class="innFelt">
 <small>Осталось партий · ${3-g.games} / 3</small>
 <h3>${g.roll?title+" · "+n+" жет.":"Стол у камина"}</h3>
 <div class="innDice">${dice}</div>
 <p>${g.roll===3?"Последний бросок":g.roll?"Нажмите на кости, которые хотите оставить.":"Соберите лучшую комбинацию за три броска."}</p></div>
 <div class="actions">${canRoll?button("innRoll",g.roll?"Бросить · "+(3-g.roll):"Бросить кости","innAccept"):""}${g.roll?button("innCash","Забрать "+innIcon(3)+n,"innAccept"):""}</div>
 <p>Три партии в сутки · обновление в 00:00 UTC. Начатую партию можно продолжить.</p>
 <details><summary>Комбинации и награды</summary><p>Длинный ряд — пять последовательных чисел. Фулл-хаус — пара и тройка. Каре — четыре одинаковых. Пять волков — пять одинаковых.</p>${innHands.map(([label,count])=>`<div class="innBonus">${label} ${innIcon(3)} ${count}</div>`).join("")}</details>
 ${button("innKitchen","К угощениям","innPlain")}</section>`,"venue:0");
}
function innRoll(){
 innStamp();
 const g=s.inn;
 if((!g.roll&&g.games>=3)||g.roll>=3||g.held===31)return;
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
const innActions={innPage:tavern,innStory,innKitchen,innBuild,innEat,innDice,innRoll,innHold,innCash};
