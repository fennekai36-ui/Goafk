// The first three regions keep the original enemy and journal identifiers.
const frontier = [
  ["Затонувшая обитель","Сестра Бездны","Бронзовый колокол звонит под водой. По его зову утопшие идут на берег."],
  ["Мыс бурь","Кракен","Маяк гаснет при каждом приливе. Прорвитесь к смотрителю, пока не разбился последний корабль."],
  ["Корсарская бухта","Чёрный парус","На капитанском столе лежит карта морского пути к южным храмам."],
  ["Храм ягуара","Коготь чащи","За водопадом просыпается древний страж. У его пояса ключ от южных врат."],
  ["Золотые пески","Сфинкс","В полдень тень сфинкса укажет на погребённый город."],
  ["Красный каньон","Исполин","В скалах ожили лица древних каменотёсов. Удержите подвесной мост."],
  ["Сады султанши","Павлинья королева","Вода в фонтанах горчит. Найдите хозяйку садов, пока яд не достиг колодцев."],
  ["Аметистовый грот","Прядильщица","В коконах под сводами ещё слышно дыхание пропавших шахтёров."],
  ["Глубокие копи","Медная маска","На цепях под троном висит клеть, ведущая к огненной реке."],
  ["Огненная река","Князь пепла","Разрушьте печать на литейных воротах и выпустите лаву в пустое русло."],
  ["Степь ветров","Хан Бурхан","Кочевники перекрыли перевал. Победитель поединка получит право провести караван."],
  ["Нефритовый лес","Змей дождя","Ливень смывает тропы. Следуйте за звоном храмовых колокольчиков."],
  ["Алые клёны","Маска гнева","Мост в столицу стережёт изгнанный полководец. Он помнит каждое поражение."],
  ["Врата метели","Девятихвостая","Лисица уводит путников в сугробы. Только каменные фонари отмечают верный путь."],
  ["Северный фьорд","Громовержец","Лодки замерли под северным сиянием. Разбейте молот, призывающий грозу."],
  ["Ледяной бастион","Белый медведь","В сердце ледника лежит ключ от склепов. Его сторож слышит шаги сквозь лёд."],
  ["Лунный погост","Мёртвый царь","На каждой плите высечено завтрашнее число. Не дайте царю поднять армию."],
  ["Кровавая луна","Князь ночи","Вампир собирает дань при свете красной луны. Освободите пленных до рассвета."],
  ["Подводный собор","Владыка рифов","В затопленном нефе до сих пор звучит хор. На алтаре спрятан компас небес."],
  ["Острова неба","Грифон","Крылатый страж рвёт канаты между островами. Успейте к последней переправе."],
  ["Чёрное солнце","Рыцарь затмения","Тень ползёт вверх по ступеням. Сбейте с рыцаря шлем, скрывающий солнце."],
  ["Престол зари","Серафим","Победите хранителя престола. На рассвете врата вновь откроются в долину."],
];
let cycleSize=0;
const regions=Array.from({length:25},(_,i)=>{
  const length=i<3?10:10+Math.round((i-2)*40/22);
  const start=cycleSize;
  cycleSize+=length;
  return {start,length,end:cycleSize};
});
function locate(n) {
  const local=n%cycleSize, chapter=regions.findIndex(r=>local<r.end);
  const {start,length}=regions[chapter];
  return {chapter,length,index:local-start,boss:local===start+length-1,cycle:Math.floor(n/cycleSize)};
}
function convertStage(n) {
  const complete=Math.floor(n/9), region=regions[complete%25];
  return Math.floor(complete/25)*cycleSize+region.start+Math.floor(n%9*region.length/9);
}
function atlasPos(i) {
  return (i%5*25)+"% "+(Math.floor(i/5)*25)+"%";
}
function skyFor(i) {
  const sky=$("#sky");
  sky.className=i===-1?"world w3":i<3?(i?"world w"+i:""):"world landscape";
  sky.style.setProperty("--region",atlasPos(Math.max(i,0)));
}
function portraitFor(e) {
  return e.lord==null?mob(e.id):"background-image:var(--lords);background-size:508%;background-position:"+atlasPos(e.lord);
}
function chapterEnemies(i) {
  const family=i%3;
  return [0,9,1,10,11,9,10,11,1].map(n=>n+family*3);
}
function campaignStage(n) {
  const {chapter,index,boss}=locate(n);
  const id=boss?[2,5,8,2,12,10,9,11,14,13,15,3,5,12,4,7,17,16,6,2,13,7,15,3,8][chapter]:
    chapterEnemies(chapter)[index%9];
  return {id,boss,law:lawsByRegion[chapter-3],lord:boss?chapter:null,name:boss?chapters[chapter].lord:beasts[id]};
}
function currentStage() {return Math.floor(s.stage/cycleSize)*cycleSize+regions[selected].start}
function chapterLevel(i){return i<5?1:5*(i+1)}
function canPlayStage(state,n){
  return Number.isSafeInteger(n)&&n>=0&&n<=state.stage&&state.level>=chapterLevel(locate(n).chapter);
}
function chapterLock(i){
  if(!chapters[i])return;
  const need=chapterLevel(i);
  if(s.level>=need)return leave();
  const previous=Math.min(locate(s.stage).chapter,Math.max(4,Math.floor(s.level/5)-1));
  let remaining=-s.xp;
  for(let l=s.level;l<need;l++)remaining+=needed(l);
  modal("Глава "+roman[i],`<div class="chapterLock">
    <i class="regionPic" style="--region:${atlasPos(i)}"></i>
    <h3>${chapters[i].name} · Ур. ${need}</h3>
    ${xpBar()}<p>До уровня ${need} осталось ${num(remaining)} опыта.</p>
    ${button("select:"+previous,"К главе "+roman[previous],"primary")}
    ${button("idle","Сундук AFK","line")}
    <small>Повторные бои, рейды и сбор AFK дают опыт. Пройденные этапы сохраняются.</small>
    </div>`,"map:"+Math.floor(i/5));
}
function home() {
  header();
  const start=currentStage(), {length}=regions[selected], last=length-1;
  const done=Math.max(0,Math.min(length,s.stage-start)), locked=start>s.stage;
  const n=start+Math.min(done,last), enemy=opponent(n,0), cycle=locate(s.stage).cycle;
  const need=chapterLevel(selected),gated=s.level<need;
  const progress=locked||gated?"Закрыто":done===length?"Пройдена":"Этап "+(done+1)+" / "+length;
  const foe=gated?"Нужен уровень "+need:locked?"Пройдите главу "+roman[selected-1]:enemy.name;
  skyFor(selected);atmosphere();
  stage.innerHTML=`
    <div class="shortcuts">${shortcuts()}</div>
    ${foxChat.launcher()}
    <section class="intro" data-level="${s.level}" data-xp="${s.xp}">
    <button data-a="map" class="eyebrow"><span></span>Глава ${roman[selected]}${cycle?" · Круг "+(cycle+1):""}${icon("chevron-right")}</button>
    <h1>${chapters[selected].name.replace(" ","<br>")}</h1>
    <button class="chapterPath" data-a="story" aria-label="${progress} · ${foe} · Этапы и история">
      <b>${progress}</b><span>${foe}</span>${icon("chevron-right")}
      <i style="--cleared:${100*done/length}%"></i>
    </button>
    ${gated?button("chapterLock:"+selected,icon("lock-keyhole")+"Ур. "+need,"battleBanner"):button(locked?"return":"battle",locked?"К текущей главе":campaignIcon(5)+(done===length?"Повторить":"В бой"),"battleBanner")}
    ${gated?`<div class="previewLoot">Ур. ${s.level} · ${hudAmount(s.xp)} / ${hudAmount(needed(s.level))} XP</div>`:locked?"":`<div class="previewLoot"><b>+${hudAmount(battleXP(s,n))} XP</b> ${coin} ${hudAmount(stageGold(n,s.stage))} ${icon("sparkles")} Предмет</div>`}
    </section>
    ${button("idle",'<i class="afkArt"></i>Сундук AFK<small id="idleTime"></small>',"chest")}`;
  clock();
}
function worldMap(page) {
  if(!Number.isInteger(page))page=Math.floor(selected/5);
  const base=locate(s.stage).cycle*cycleSize;
  modal("Карта мира",`<div class="worldPages">${Array.from({length:5},(_,i)=>button("map:"+i,(5*i+1)+"–"+(5*i+5),page===i?"on":"")).join("")}</div>
  ${chapters.slice(page*5,page*5+5).map((c,k)=>{
    const i=page*5+k,r=regions[i],done=Math.max(0,Math.min(r.length,s.stage-base-r.start));
    return button("select:"+i,`<i class="regionPic" style="--region:${atlasPos(i)}"></i><span><b>${roman[i]} · ${c.name}</b><small>${i>=5?"Ур. "+chapterLevel(i)+" · ":""}${c.lord} · ${done}/${r.length}</small></span>`+icon(!canPlayStage(s,base+r.start)?"lock-keyhole":done===r.length?"circle-check":"chevron-right"),"province"+(i===selected?" chosen":""));
  }).join("")}
  <div class="actions">${button("journal:"+selected,"Бестиарий")}${button("echoes","Эхо стражей")}</div>`,"realm");
}
function story() {
  if(s.level<chapterLevel(selected))return chapterLock(selected);
  const start=currentStage(), c=chapters[selected];
  modal(c.name,`<div class="row"><i class="lordPic" style="--region:${atlasPos(selected)}"></i><div><b>${c.lord}</b><p>${c.lore}</p></div></div>
    ${condition(campaignStage(start))}<div class="stageGrid">${Array.from({length:regions[selected].length},(_,i)=>button("node:"+i,i+1,start+i===s.stage?"on":"",start+i>s.stage?"disabled":"")).join("")}</div>
    ${button("map","Карта мира","line")}${button("help","Как играть","line")}`);
}
function stageGold(n,front) {return (30+n*5)*(n===front&&locate(n).boss?3:1)}

let echoChoice=0;
function echoCount(){return regions.filter(r=>s.stage>=r.end).length}
function echoEnemy(i=echoChoice){
  const rank=s.growth.echoRanks[i]+1,stage=regions[i].end-1;
  const enemy=opponent(stage,0);
  const scale=1+.28*rank+.055*rank*rank;
  return {...enemy,health:Math.ceil(enemy.health*scale),attack:Math.ceil(enemy.attack*Math.sqrt(scale)),stage,rank};
}
function echoPrize(e){
  const kind=e.lord%3,bonus=e.rank%5===0?3:1;
  return {metal:100+25*(e.lord+e.rank-1),kind,amount:[2,10,5][kind]*bonus*(1+Math.floor((e.rank-1)/5))};
}
function echoes(){
  const open=echoCount(),g=s.growth;
  echoChoice=Math.min(echoChoice,Math.max(0,open-1));
  const e=echoEnemy(),i=e.lord,{metal,kind,amount}=echoPrize(e);
  const icons=[growthArt(0),growthArt(1),relic(11)];
  const prize=(art,n,label)=>`<span aria-label="${label} ×${n}">${art}${num(n)}</span>`;
  const strip=regions.slice(0,open+1).map((_,j)=>button("echoPick:"+j,
    `<i class="lordPic" style="--region:${atlasPos(j)}"></i><small>${j===open?icon("lock-keyhole"):roman[j]+" · "+(g.echoRanks[j]+1)}</small>`,
    "",`aria-label="${chapters[j].lord}" aria-pressed="${i===j}" ${j===open?"disabled":""}`)).join("");
  modal("Эхо стражей",`<section class="echoHall" style="--region:${atlasPos(i)}">
    <div class="echoScene"><i class="lordPic"></i>
      <div><small>${roman[i]} · ${chapters[i].name}</small><h3>${e.name}</h3>
      <b>Ранг ${e.rank}</b><span>${icon("heart")} ${num(e.health)}　${icon("sword")} ${num(e.attack)}</span></div>
    </div>
    <div class="echoRail">${strip}</div>
    <div class="echoBody">
    <p>Каждый 4-й ход защищайтесь или прерывайте удар. Эхо нанесёт ещё 50% урона за эти четыре хода.</p>
    ${trait(e)}${condition(e)}
    <h3>${e.rank%5===0?"Тройной бонус · ":""}${["Фрукты роста","Зелья опыта","Корм питомцев"][kind]}</h3>
    <div class="echoPrizes">${prize(icons[kind],amount,["Фрукт","Зелье","Корм"][kind])}${prize(sigil(10),1,manuals[2])}${prize(gem,5,"Алмазы")}${prize(treasureArt(10),metal,"Металл")}</div>
    ${button("echoFight",open?"Вызвать стража":"Откроется после главы I","primary",open?"":"disabled")}
    </div></section>`,"realm");
  const rail=dialog.querySelector(".echoRail"),active=rail.querySelector('[aria-pressed=true]');
  rail.scrollLeft=active.offsetLeft+(active.offsetWidth-rail.clientWidth)/2;
}
function echoPick(i){
  if(Number.isInteger(i)&&i>=0&&i<echoCount()){echoChoice=i;echoes()}
}
function echoFight(){
  if(!fight&&echoChoice<echoCount())start(regions[echoChoice].end-1,0,null,true);
}
function releaseEcho(f,blocked){
  const damage=Math.floor(((f.dealt||0)-(f.echoStart||0))/2);
  if(blocked&&damage){
    hit(1,damage,false,5,"#89f9ff");
    f.talentLog="Эхо · "+num(damage);
  }
  f.echoStart=f.dealt||0;
}
function finishEcho(win){
  const e=fight.e,g=s.growth,{metal,kind,amount}=echoPrize(e);
  if(win){
    g.echoRanks[e.lord]++;g.elite++;g.books[2]++;s.bag.metal+=metal;s.profile.diamonds+=5;s.wins++;
    if(kind===0)g.fruit+=amount;
    if(kind===1)g.potions+=amount;
    if(kind===2)s.vault.stock[2]+=amount;
    combatPotions(s,100);
  }
  save();leave();
  modal(win?"Страж повержен":"Поражение",`<div class="echoResult"><i class="lordPic" style="--region:${atlasPos(e.lord)}"></i>
    <h3>${e.name} · Ранг ${e.rank}</h3></div>
    ${button("echoFight",win?"К бою · Ранг "+(e.rank+1):"Повторить","primary")}${button("echoes","Выбрать стража","line")}`,"realm");
}

// Conditions start after the introductory trilogy. Interrupting the enemy cancels its trigger.
const laws=[
  ["Прилив","Каждый пятый ход вода исцеляет врага на 6%. Остановите его ядом, щитом или срывом атаки."],
  ["Шквал","Каждый третий удар на 45% сильнее. Ослабьте его цепью или поднимите щит."],
  ["Дым","В первые два хода обычные удары героя наносят на 40% меньше урона. Приёмы проходят полностью."],
  ["Заросли","Каждый четвёртый ход без щита задерживает атаку героя на два хода. Огонь сжигает путы."],
  ["Зной","Пока здоровье врага выше половины, его удары на 25% сильнее."],
  ["Осыпь","Каждый пятый удар пробивает броню, но блок и барьер работают."],
  ["Мираж","Каждый третий обычный удар героя промахивается без метки или заморозки."],
  ["Кристаллы","Пока враг не горит, он получает на 20% меньше урона от обычных ударов."],
  ["Цепи","Каждый шестой удар без блока сбивает технику поддержки на три хода."],
  ["Пепел","Ниже трети здоровья враг наносит двойной урон."],
  ["Погоня","Первый и седьмой удары противника наносят двойной урон."]
];
const lawsByRegion=[0,1,2,3,4,5,6,7,8,9,10,3,2,6,1,7,8,0,9,5,10,4];
function condition(e){
  return e.law==null?"":`<details class="law"><summary>${laws[e.law][0]} · Условие боя</summary><p>${laws[e.law][1]}</p></details>`;
}
function landDamage(f,damage){
  const turn=f.turn+1;
  switch(f.e.law){
    case 2:return turn<=2?Math.ceil(damage*.6):damage;
    case 6:return turn%3===0&&!f.mark&&!f.freeze?0:damage;
    case 7:return f.burn?damage:Math.ceil(damage*.8);
    default:return damage;
  }
}
function landAttack(f,cancelled,venom,fire){
  if(cancelled)return 1;
  const turn=f.turn+1;
  switch(f.e.law){
    case 0:
      if(turn%5===0&&!venom&&!f.shield)f.enemy=Math.min(f.e.health,f.enemy+Math.ceil(f.e.health*.06));
      break;
    case 1:return turn%3===0?1.45:1;
    case 3:if(turn%4===0&&!f.shield&&!fire)f.charge+=2;break;
    case 4:return f.enemy>f.e.health/2?1.25:1;
    case 8:if(turn%6===0&&!f.shield)f.guard=Math.max(f.guard,4);break;
    case 9:return f.enemy<f.e.health/3?2:1;
    case 10:return turn===1||turn===7?2:1;
  }
  return 1;
}

// One account-wide reward per chapter, including stages cleared before the event.
function pendingChapters(){
  return regions.flatMap((r,i)=>s.stage>=r.end&&!(s.chapterClaims&(1<<i))?[i]:[]);
}
function chapterInvite(){
  const n=pendingChapters().length;
  return button("chapterGifts",`<span>Путь призыва<small>${n?"Можно забрать · "+n*10+" свитков":"10 свитков за каждую главу"}</small></span>`,"summonCover");
}
function chapterGifts(){
  const open=pendingChapters(),cleared=regions.filter(r=>s.stage>=r.end).length;
  const count=cleared-open.length;
  const rows=regions.map(({start,end,length},i)=>{
    const claimed=!!(s.chapterClaims&(1<<i)),available=cleared>i;
    const progress=Math.min(length,Math.max(0,s.stage-start));
    const label=claimed?icon("circle-check")+" Получено":available?"Забрать":
      s.level<chapterLevel(i)?"Ур. "+chapterLevel(i):progress+" / "+length;
    return `<div class="scrollRow ${claimed?"taken":available?"ready":""}">
      <i class="regionPic" style="--region:${atlasPos(i)}"></i>
      <span><small>Глава ${roman[i]}</small><b>${chapters[i].name}</b></span>
      <div ${examineAttr("seal")}>${campaignIcon(0)}<b>×10</b></div>
      ${button("claimChapter:"+i,label,available&&!claimed?"primary":"",available&&!claimed?'aria-label="Забрать за главу '+roman[i]+'"':"disabled")}
    </div>`;
  }).join("");
  modal("Путь призыва",`<div class="chapterGifts">
    <div class="summonCover"><span>Свитки призыва<small>За каждую главу · ×10</small><strong>Получено ${count*10} из 250</strong></span></div>
    <p>Победите стража главы. Каждый свиток даёт одну печать на алтаре. Награда выдаётся один раз.</p>
    <div class="scrollList">${rows}</div>
    <footer>${button("altar","Алтарь · "+num(s.company.seals))}
      ${open.length?button("claimChapter:25","Забрать все ×"+open.length*10,"primary"):button("premiumPage:4","Фонд завоеваний","primary")}
    </footer>
  </div>`,"events");
  const list=$(".scrollList"),next=list.children[open[0]??Math.min(24,cleared)];
  list.scrollTop=next.offsetTop;
}
function claimChapter(index){
  const ids=pendingChapters().filter(i=>index===25||index===i);
  if(!ids.length)return;
  for(const i of ids)s.chapterClaims|=1<<i;
  grantSeals(s.company,ids.length*10);
  update(chapterGifts);
  notify("Печати призыва +"+ids.length*10);
}
