// Persistent city, daily offers and the tower share the same UTC day boundary.
function newCapital(){
  return {floor:0,marks:0,seed:Math.floor(Math.random()*1000000),daily:0,mail:0,
    stamp:0,visits:0,day:0,sold:Array(8).fill(0),districts:Array(6).fill(0),
    patron:0,progress:0,completed:0};
}
function readCapital(raw,check,int){
  const c=newCapital();
  check(raw&&typeof raw==="object");
  for(const key of Object.keys(c)){
    if(Array.isArray(c[key])){
      const a=raw[key];
      check(Array.isArray(a)&&a.length===c[key].length);
      c[key]=a.map(n=>int(n,key==="sold"?1:undefined));
    }else c[key]=int(raw[key],({patron:6,progress:12,seed:999999})[key]);
  }
  return c;
}
const venues=["Таверна","Кузница","Рынок","Академия","Гильдия","Контрабандист"];
// The outline, cropped artwork and hit test all use the same path in map coordinates.
// Each entry holds an action, label, viewBox, label anchor and silhouette.
const cityPins=[
  ["tower","Башня",[228,18,211,235],[333,259],
    "M230 238L235 204 238 202 238 176 242 153 246 175 266 164 268 146 272 126 276 148 289 126 289 78 293 54 297 77 306 72 308 38 313 47 318 32 326 32 333 20 340 32 349 32 354 45 357 34 359 74 369 79 373 54 378 78 378 131 385 137 390 104 396 138 400 167 421 179 426 157 431 180 434 209 438 210 438 239 401 232 381 244 284 244 266 231Z"],
  ["altar","Алтарь",[28,216,233,212],[150,440],
    "M37 388L37 339 30 335 38 328 57 321 60 301 65 282 71 303 73 317 82 313Q88 264 132 253L134 236 139 220 144 236 146 253Q188 262 195 303L200 283 207 304 208 319 217 322 220 304 225 323 231 328 228 368 255 347 246 375 252 411 236 422 212 402 132 403 119 422 98 419 98 402 88 395 85 384 76 386 73 397 50 402Z"],
  ["venue:3","Академия",[395,201,265,231],[515,442],
    "M401 405L400 356 406 332 435 332 446 282 468 291 476 294 481 263 486 254 492 268 493 296 501 300 501 290 514 283Q490 278 495 250L493 246 500 242Q511 206 547 207Q574 207 583 236L588 238 583 244Q583 270 564 280L582 285 623 275 627 252 632 277 650 318 648 357 660 363 660 407 616 411 607 397 601 388 595 397 592 416 524 417 514 430 455 430 462 416 407 415Z"],
  ["venue:4","Гильдия",[268,451,130,103],[333,563],
    "M272 532Q272 513 313 509L318 501 322 500 326 480Q316 463 330 455Q346 453 340 472L342 496 349 505 351 509Q391 514 391 532Q387 550 333 551Q278 550 272 532Z"],
  ["venue:0","Таверна",[0,475,266,190],[133,674],
    "M0 640L0 594 16 570 3 569 33 542 42 529 65 531 64 481 89 479 95 501 111 510 181 503 189 491 201 514 231 552 254 563 235 568 236 579 252 568 261 576 261 601 250 607 254 612 245 615 246 651 198 657 165 660 92 655 9 645Z"],
  ["venue:1","Кузница",[400,465,260,204],[533,678],
    "M416 645L416 594 404 591 450 574 452 556 446 555 483 518 503 523 507 499 516 499 518 524 539 525 538 502 578 501 579 519 598 519 600 495 612 494 613 470 629 469 636 527 647 508 660 538 660 642 630 649 588 655 559 663 475 655 453 649Z"],
  ["venue:2","Рынок",[84,668,493,192],[313,864],
    "M85 795L87 753 147 733 154 745 199 735 208 741 244 733 242 726 287 714 291 703 295 709Q326 703 335 674Q349 706 375 712L381 706 385 714 421 728 438 723 448 740 478 734 501 751 511 740 519 748 567 766 567 807 556 813 555 833 460 848 409 851 374 838 370 813 347 786 327 785 311 813 314 831 263 851 152 817 131 797Z"],
  ["venue:5","Тайная лавка",[493,819,167,171],[533,958],
    "M499 945L536 877 606 903 609 875 645 829 660 838 660 990 539 990 535 956Z"]
];
function city(){
  const c=s.capital;
  modal("Высокий град",`<div class="cityMap">
    <svg class="cityArt" viewBox="0 0 660 990" aria-hidden="true">
      <image id="capitalView" href="art/capital.webp" width="660" height="990"/>
    </svg>
    ${cityPins.map(([a,name,box,[lx,ly],d],i)=>{
      const [x,y,w,h]=box;
      const rank=i===0?c.floor:i===1?s.company.copies.filter(Boolean).length:c.districts[+a.slice(-1)];
      const mark=a==="venue:0"&&innReady()?" · ✓":i===0?" · "+(rank+1):rank?" · "+rank:"";
      const style=`left:${100*x/660}%;top:${100*y/990}%;width:${100*w/660}%;height:${100*h/990}%;--lx:${100*(lx-x)/w}%;--ly:${100*(ly-y)/h}%`;
      return button(a,`<svg viewBox="${box.join(" ")}" aria-hidden="true">
          <defs><clipPath id="cut${i}"><path id="edge${i}" d="${d}"/></clipPath></defs>
          <g class="facade">
            <use href="#capitalView" clip-path="url(#cut${i})"/>
            <use href="#edge${i}" class="rim"/>
          </g>
          <use href="#edge${i}" class="hitArea"/>
        </svg><span>${name}${mark}</span>`,"cityPin"+(i===0?" peak":""),`style="${style}" data-tier="${Math.min(3,rank)}"`);
    }).join("")}</div>`);
}
// Let a quick tap show the same feedback as a held pointer. Ignore stale clicks after closing.
function pressBuilding(pin,open){
  const map=pin.closest(".cityMap");
  if(map.querySelector(".pressed"))return;
  pin.classList.add("pressed");
  setTimeout(()=>{
    if(dialog.open&&pin.isConnected)open();
  },145);
}
function panorama(i,caption){
  return `<div class="panorama" style="--pos:${i%3*50}% ${Math.floor(i/3)*50}%"><b>${caption}</b></div>`;
}
const perks=["Золото за заказ","Металл за плавку","Скидка на товары","Обмен книг","Золото за этаж","Осколки за сделку"];
function benefit(i,n){
  return [100*n+" зол.",(10+2*n)+" ед.",(100*n/(10+n)).toFixed(1)+"%",(500+50*n)+" зол. за "+(1+n)+" шт.",50*n+" зол.",(5+n)+" шт."][i];
}
function buildCost(n){return [1200*(n+1)**2,30*(n+1)**2]}
function buildDistrict(i){
  const c=s.capital,[price,metal]=buildCost(c.districts[i]);
  if(s.gold<price||s.bag.metal<metal)return warn("Нужны золото и металл. Разберите лишнюю экипировку.");
  s.gold-=price;s.bag.metal-=metal;c.districts[i]++;
  update(()=>venue(i));celebrate(venues[i]+" · Ур. "+c.districts[i]);
}
function venue(i){
  if(i===0)return tavern();
  const c=s.capital,n=c.districts[i],[gold,metal]=buildCost(n);
  const screens=[null,workshop,()=>stall(0),academy,guildHall,()=>stall(1)];
  modal(venues[i],panorama(i,["У медного волка","Кузня мастера Эйна","Ярмарка у ворот","Зал созвездий","Дом искателей","Лавка без вывески"][i])+
    screens[i]()+`<details class="construction"><summary>${icon("hammer")} Развитие здания · Ур. ${n}</summary>
    <p>${perks[i]} · ${benefit(i,n)} → ${benefit(i,n+1)}</p>
    <small>В запасе ${coin} ${num(s.gold)} · ${icon("anvil")} ${num(s.bag.metal)}</small>
    ${button("buildDistrict:"+i,"Расширить "+coin+num(gold)+icon("anvil")+num(metal),"line")}</details>`,"city");
}
const patrons=[
  ["Караван под осадой","Победы героя",6,"3 книги приёмов"],
  ["Ступени в небо","Новые этажи башни",3,"2 печати призыва"],
  ["Охотник за головами","Боссы глав и башни",2,"Кодекс мастера"],
  ["Тайник у брода","Быстрые рейды",5,"120 металла"],
  ["Волчий след","Успешная охота",1,"30 корма"],
  ["Пропавший дозор","Переходы похода",4,"2 учебника тактики"]
];
function patronId(j){return (s.capital.completed*7+j*13+2)%allies.length}
function patron(id){
  const c=s.capital;
  if(!patrons[id-1])return;
  if(!c.patron){c.patron=id;return update(()=>venue(0))}
  if(c.patron!==id)return;
  if(c.progress<patrons[id-1][2])return modal("Отказаться от заказа?",button("cancelPatron","Отказаться и потерять прогресс","line"),"venue:0");
  if(id===1)s.vault.stock[0]+=3;
  if(id===2)grantSeals(s.company,2);
  if(id===3)s.vault.stock[1]++;
  if(id===4)s.bag.metal+=120;
  if(id===5)s.vault.stock[2]+=30;
  if(id===6)s.growth.books[1]+=2;
  const gold=innGold();
  s.inn.tokens+=c.completed%5===4?5:2;
  s.gold+=gold;c.completed++;cancelPatron();
}
function cancelPatron(){s.capital.patron=s.capital.progress=0;update(()=>venue(0))}
function innProgress(id,n=1){
  const c=s.capital;
  if(c.patron===id)c.progress=Math.min(c.progress+n,patrons[id-1][2]);
}
function recordPatron(f){
  const c=s.capital;
  if([false,true,!!f.tower,!!f.e.boss&&!f.arena&&!f.trip&&!f.isEcho,false,false,!!f.trip][c.patron])
    c.progress=Math.min(c.progress+1,patrons[c.patron-1][2]);
}
function workshop(){
  return `${forgeTabs(0)}<h3>Плавильня · ${num(s.bag.metal)} металла</h3><p>Переплавить один излишек камня питомцев в ${10+s.capital.districts[1]*2} металла.</p>
    <div class="streetGrid">${s.vault.stock.slice(3).map((count,j)=>button("smelt:"+j,relic(12+j)+count,"",count?"":"disabled")).join("")}</div>
    ${button("bag","Разобрать снаряжение","line")}`;
}
function smelt(j){
  if(!s.vault.stock[3+j])return;
  s.vault.stock[3+j]--;s.bag.metal+=10+s.capital.districts[1]*2;
  update(()=>venue(1));
}
function academy(){
  const n=s.capital.districts[3];
  return `<p>Перепишите ${1+n} кн. одной ветки в тома другой за ${500+50*n} золота. В казне ${num(s.gold)}.</p>`+
    talentBooks.map((name,j)=>`<div class="cityRow">${talentArt(j)}<div><b>${name} ×${s.talentBooks[j]}</b><small>Переписать в ветку</small></div>${talentPaths.map((label,k)=>j===k?"":button("transcribe:"+(3*j+k),talentArt(k),"",`aria-label="${label}" title="${label}"`)).join("")}</div>`).join("")+
    button("mastery","Деревья талантов","line")+button("scribe","Переплётная","line");
}
function transcribe(code){
  const j=Math.floor(code/3),k=code%3,n=s.capital.districts[3],cost=500+50*n;
  if(s.gold<cost||s.talentBooks[j]<n+1)return warn("Не хватает золота или книг исходной ветки.");
  s.gold-=cost;s.talentBooks[j]-=1+n;s.talentBooks[k]+=1+n;
  update(()=>venue(3));celebrate(talentBooks[k]+" ×"+(1+n));
}
function guildHall(){
  return `<h3>Гильдия · Ур. ${s.guild}</h3><p>Доход гильдии · +${s.guild*6*(20+s.chest.level)} золота в час. Расширение здания приносит ещё ${50*s.capital.districts[4]} золота за этаж башни.</p>`+
    button("guild:1","Повысить доход "+gem+guildCost(),"line")+button("tower","Башня испытаний","line")+
    button("journey","Поход","line")+button("errands","Поручения","line");
}
// Refresh is checked at purchase time too, so an old open shop cannot buy tomorrow's stock.
function shopOffers(type){
  const c=s.capital,day=today(),n=c.districts[2];
  const list=[
    ["Корм ×12",650,()=>s.vault.stock[2]+=12],
    ["Книга приёмов ×3",1200,()=>s.vault.stock[0]+=3],
    [talentBooks[day%3]+" ×2",1700,()=>s.talentBooks[day%3]+=2],
    ["Печать призыва",2600,()=>grantSeals(s.company,1)],
    ...Array.from({length:3},(_,j)=>{
      const id=(day*7+j*16+(s.star.refresh===day?3:0))%allies.length,count=5+c.districts[5];
      return [allies[id][0]+" · "+grades[quality[id]]+" ×"+count,10+quality[id]*6,()=>s.company.shards[id]+=count,face(id)];
    }),
    ["Кодекс мастера",30,()=>s.vault.stock[1]++],
    ["Книга приёмов ×5",40,()=>s.vault.stock[0]+=5],
    ["Кодекс мастера",80,()=>s.vault.stock[1]++],
    ["Печати призыва ×3",100,()=>grantSeals(s.company,3)],
    ["Трактат мастера ×2",65,()=>s.growth.books[2]+=2],
    ...talentBooks.map((name,j)=>[name+" ×4",60,()=>s.talentBooks[j]+=4,talentArt(j)])
  ];
  return list.map(([name,price,grant,pic],i)=>({name,price:i<4?Math.ceil(price*10/(10+n)):price,grant,pic,i})).slice(type*4,type===2?undefined:type*4+4);
}
function balance(type){return [s.gold,diamondBalance(),s.capital.marks][type]}
function stall(type){
  const c=s.capital,day=today(),unit=[coin,gem,icon("trophy")][type];
  return `<p>${type===1?walletGems():unit+" "+num(balance(type))} · ${["По одной покупке в день","Осколки спутников · смена в 00:00 UTC","Знаки высоты · без ограничений"][type]}</p>`+
    shopOffers(type).map(({i,name,price,pic})=>{
      const sold=type!==2&&c.day===day&&c.sold[i];
      return `<div class="cityRow">${pic||""}<div>${name}</div>${button("buyCity:"+(day*20+i),sold?"Продано":unit+num(price),"",sold||balance(type)<price?"disabled":"")}</div>`
    }).join("")+(type===0?button("venue:5","Тайная лавка","line"):type===1&&vip()>=13?button("refreshSecret","Обновить товары · VIP","line",s.star.refresh===day?"disabled":""):"");
}
function buyCity(code){
  const i=code%20,type=Math.min(2,Math.floor(i/4)),c=s.capital;
  if(Math.floor(code/20)!==today())return warn("Настал новый день. Откройте лавку заново.");
  const offer=shopOffers(type).find(o=>o.i===i);
  if(!offer||balance(type)<offer.price)return;
  if(type<2){
    if(c.day!==today()){c.sold.fill(0);c.day=today()}
    if(c.sold[i])return;
    c.sold[i]=1;
  }
  if(!type)s.gold-=offer.price;
  else if(type===1)spendDiamonds(offer.price);
  else c.marks-=offer.price;
  offer.grant();update(type===2?towerShop:()=>venue(type?5:2));celebrate(offer.name);
}
const spires=["Медное горнило","Ледяной шпиль","Изумрудный сад","Разлом звёзд"];
function towerEnemy(){
  const c=s.capital,floor=c.floor+1,zone=Math.floor(c.floor/50)%4,boss=floor%10===0;
  // Stable per save and floor, including retries and reloads.
  let seed=(c.seed+Math.imul(floor,2654435761))>>>0;
  function roll(n){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return Math.floor(seed*n/4294967296);
  }
  const lord=boss?(floor/10-1)%25:null,id=boss?campaignStage(regions[lord].start+regions[lord].length-1).id:roll(18);
  const x=c.floor;
  return {floor,zone,boss,lord,id,name:boss?chapters[lord].lord:beasts[id],law:roll(laws.length),
    banned:floor%3===0||boss?roll(schools.length):-1,
    health:Math.round((170+60*x+4*x*x+.26*x**3+.001*x**4)*(1+x/14)*(boss?1.85:1)),
    attack:Math.round((15+3*x+.12*x*x+.006*x**3+.00004*x**4)*(1+x/25)*(boss?1.5:1)),
    marks:8+Math.floor(floor/10)+(boss?32:0),gold:40+floor*5+c.districts[4]*50};
}
function towerBlocked(e){return s.company.team.filter(i=>schoolOf(i)===e.banned)}
function towerDaily(){return 5+Math.floor(s.capital.floor/2)}
function canCollectTower(){return s.capital.floor>0&&s.capital.daily<today()}
function towerPrizes(floor){
  return {fruit:10,potions:50,blue:floor%10===0?50:0,red:floor%25===0?50:0};
}
function tower(){
  const c=s.capital,e=towerEnemy(),blocked=towerBlocked(e),[law,rule]=laws[e.law],r=towerPrizes(e.floor);
  const next=k=>Math.ceil(e.floor/k)*k;
  const gift=(art,n,title)=>`<span title="${title}" aria-label="${title} ×${n}">${art}<b>${num(n)}</b></span>`;
  modal("Башня испытаний",`<section class="spire ascent">
    <div class="spireSky"><small>${spires[e.zone]}</small><h3>Этаж ${num(e.floor)}</h3>
      <div>${icon("skull")} Страж · ${next(10)}</div>
      <span class="spireTrack"><i style="width:${c.floor%10*10}%"></i></span>
      ${button("towerShop",icon("trophy")+num(c.marks)+icon("chevron-right"),"spireShop",'aria-label="Лавка высоты"')}
    </div>
    <div class="spireBody">
      <div class="spireEnemy"><div class="foe" style="${portraitFor(e)}"></div>
        <div><h3>${e.name}</h3><span>${icon("heart")} ${num(e.health)}</span> <span>${icon("sword")} ${num(e.attack)}</span></div>
        ${tiny("company","users-round","Спутники")}</div>
      <details class="spireRule"><summary>${traits[e.id][0]} · ${law}</summary><p>${traits[e.id][1]} ${rule}</p></details>
      ${e.banned<0?"":`<small class="banSchool">Запрет школы «${schools[e.banned]}»${blocked.length?" · "+blocked.map(id=>allies[id][0]).join(", "):" ✓"}</small>`}
      <div class="spireCaption">Первая победа</div>
      <div class="spirePrizes">${gift(growthArt(0),r.fruit,"Фрукты роста")}${gift(growthArt(1),r.potions,"Зелья опыта")}
        ${r.blue?gift(gem,r.blue,"Синие алмазы"):""}${r.red?gift(redGem,r.red,"Красные алмазы"):""}
        ${gift(coin,e.gold,"Золото")}${gift(icon("trophy"),e.marks,"Знаки высоты")}</div>
      ${blocked.length?button("towerBench","Убрать из отряда · "+blocked.length,"line"):button("climb",icon("swords")+"На этаж "+e.floor,"primary")}
      <div class="spireMilestones"><span>${gem} 50 · этаж ${next(10)}</span><span>${redGem} 50 · этаж ${next(25)}</span></div>
      <div class="spireBlitz"><div><b>Блиц · ${num(c.floor)} эт.</b><div>${growthArt(0)} ${num(c.floor)} ${growthArt(1)} ${num(5*c.floor)} ${icon("trophy")} ${num(c.floor?towerDaily():0)}</div></div>
        ${button("towerClaim",!c.floor?"С 1-го этажа":canCollectTower()?"Пройти блиц":"Получено","",canCollectTower()?"":"disabled")}</div>
      <small>Блиц обновляется в 00:00 UTC. Этажи сохраняются.</small>
    </div></section>`,"city");
}
function towerBench(){
  const banned=towerBlocked(towerEnemy());
  s.company.team=s.company.team.filter(i=>!banned.includes(i));update(tower);
}
function climb(){
  const e=towerEnemy();
  if(towerBlocked(e).length)return tower();
  start(0,0,null,false,e);
}
function finishTower(f,win){
  const c=s.capital,e=f.e;
  if(e.floor!==c.floor+1)return;
  if(win){
    const r=towerPrizes(e.floor);
    s.growth.fruit+=r.fruit;s.growth.potions+=r.potions;
    s.profile.diamonds+=r.blue;s.gifts.red+=r.red;
    c.floor++;c.marks+=e.marks;s.gold+=e.gold;

  }
  save();leave();tower();
  if(!win)warn("Поражение на этаже "+e.floor+". "+laws[e.law][1]);
}
function towerClaim(){
  if(!canCollectTower())return;
  const n=towerDaily();s.capital.daily=today();s.capital.marks+=n;
  s.growth.fruit+=s.capital.floor;
  s.growth.potions+=5*s.capital.floor;
  update(tower);
}
function towerShop(){modal("Лавка высоты",panorama(8,"За знаки высоты")+stall(2),"tower")}
const gifts=[
  ["Корм",6,()=>relic(11),n=>s.vault.stock[2]+=n],
  ["Книга приёмов",3,()=>relic(9),n=>s.vault.stock[0]+=n],
  ["Печать призыва",1,()=>lootIcon(3),n=>grantSeals(s.company,n)],
  ["Алмазы",12,()=>relic(8),n=>s.profile.diamonds+=n],
  ["Книга каждой ветки",1,()=>[0,1,2].map(k=>talentArt(k).replace("<i ","<i "+examineAttr("tal"+k)+" ").replace('aria-hidden="true"',"")).join(""),n=>s.talentBooks=s.talentBooks.map(x=>x+n)],
  ["Трактат мастера",1,()=>sigil(10),n=>s.growth.books[2]+=n],
  ["Печати призыва",5,()=>lootIcon(3).repeat(3),n=>grantSeals(s.company,n)]
];
function calendar(){
  const c=s.capital,ready=c.stamp<today(),claimed=ready?c.visits%7:1+(c.visits-1)%7;
  const day=claimed+Number(ready);
  const title=`<span class="dawnTitle"><small>Календарь</small>Семь рассветов<span>Получено · ${claimed} из 7</span></span>`;
  const days=gifts.map(([name,count,art],j)=>{
    const done=j<claimed,active=ready&&j===claimed;
    return `<li class="${done?"received":active?"available":"waiting"}" ${active?'aria-current="step"':""}>
      <span class="dawnDay">День ${j+1}</span>
      <span class="dawnState" aria-label="${done?"Получено":active?"Доступно":"Закрыто"}">${done?icon("check"):active?"✦":icon("lock-keyhole")}</span>
      <span class="dawnPrize" ${j===4?"":examineAttr(["food","book","seal","blue","","xp2","seal"][j])}>${art()}${count>1?"<b>×"+count+"</b>":""}</span>
      <span class="dawnName">${name}</span></li>`;
  }).join("");
  modal(title,`<section class="dawns">
    <ol>${days}</ol>
    ${ready?button("takeGift","Забрать подарок · День "+day,"primary"):
      `<div class="dawnTaken" role="status">${icon("circle-check")} ${day===7?"Все семь подарков получены":"Подарок за сегодня получен"}</div>`}
    <div class="dawnNext">${icon("clock-3")} ${claimed===7?"Новый круг":"Обновление"} через <b id="dawnClock" data-day="${today()}"></b></div>
    <small>Пропуск дня не сбрасывает прогресс</small>
  </section>`);
  tickCalendar();
}
function tickCalendar(){
  const clock=$("#dawnClock");
  if(!clock)return;
  const day=Number(clock.dataset.day);
  if(day!==today())return calendar();
  clock.textContent=chestTime(Math.max(0,Math.ceil(((day+1)*86400000-Date.now())/1000)));
}
function takeGift(){
  const c=s.capital,day=today(),j=c.visits%7;
  if(c.stamp>=day)return;
  const [,count,,give]=gifts[j];
  give(count);
  c.visits++;c.stamp=day;
  update(calendar);
  dialog.querySelectorAll(".dawns li")[j].classList.add("justTaken");
}
function mailbox(){
  const c=s.capital;
  modal("Почта",panorama(4,"От совета города")+`<h3>${c.mail?"Печать стража":"Добро пожаловать в Высокий град"}</h3>
    <p>${c.mail?"За каждые десять этажей башни совет вручает вам ещё одну печать и кодекс мастера. Пройдено "+c.floor+" из "+10*c.mail+".":"В таверне вас ждут три заказчика. Загляните туда перед первым восхождением. Примите две печати призыва в дорогу."}</p>`+
    (c.floor>=c.mail*10?button("takeLetter","Забрать вложение","primary"):"")+button("city","Открыть город","line"));
}
function takeLetter(){
  const c=s.capital;
  if(c.floor<c.mail*10)return;
  grantSeals(s.company,c.mail?1:2);
  if(c.mail)s.vault.stock[1]++;
  c.mail++;update(mailbox);celebrate(c.mail===1?"Печати призыва ×2":"Печать и кодекс мастера");
}
function events(){
  modal("События",onlineInvite()+chapterInvite()+
    button("hunts",s.trailRun?"Продолжить охоту":"Охота · "+hunts[today()%3][0],"line")+
    button("tower","Башня · этаж "+(s.capital.floor+1),"line")+
    button("venue:0",s.capital.patron?"Заказ · "+patrons[s.capital.patron-1][0]:"Заказы таверны","line")+
    button("calendar","Подарки за вход","line"));
}
function campaignIcon(i){
  if(i===0)return treasureArt(8,"campaignIcon");
  return `<i class="campaignIcon" aria-hidden="true" style="background-position:${i%3*50}% ${Math.floor(i/3)*100}%"></i>`;
}
function shortcuts(){
  const c=s.capital;
  return [
    ["quests","Задания",hasPrize(s.vault)],
    ["events","События",onlineReady().length>0||canCollectTower()||pendingChapters().length>0],
    ["mailbox","Почта",c.floor>=10*c.mail],
    ["calendar","Календарь",c.stamp<today()],
    ["hunts","Охота",s.trailRun||s.growth.huntDay<today()]
  ].map(([a,label,ready],i)=>button(a,campaignIcon(i)+"<span>"+label+"</span>",
    "quickAction"+(ready?" dot":""),`aria-label="${label}${ready?" · доступно":""}"`)).join("")+sphereShortcut()+firstPayIcon();
}
function celebrate(text){
  const el=document.createElement("div");
  el.className="rewardFlash";el.role="status";el.textContent=text;
  dialog.querySelector(".rewardFlash")?.remove();
  dialog.append(el);setTimeout(()=>el.remove(),2800);
}
function atmosphere(){
  const hour=new Date().getHours(),sky=$("#sky");
  sky.dataset.time=hour<6||hour>=21?"night":hour<9||hour>=18?"dusk":"day";
  sky.dataset.weather=["clear","rain","snow","mist"][(selected+Math.floor(Date.now()/3600000))%4];
}
const capitalActions={city,venue,buildDistrict,patron,cancelPatron,smelt,transcribe,buyCity,
  tower,towerShop,towerClaim,towerBench,climb,calendar,takeGift,mailbox,takeLetter,events};
