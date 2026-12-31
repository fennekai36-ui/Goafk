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
function home() {
  header();
  const start=currentStage(), {length}=regions[selected], last=length-1;
  const done=Math.max(0,Math.min(length,s.stage-start)), locked=start>s.stage;
  const n=start+Math.min(done,last), enemy=opponent(n,0), cycle=locate(s.stage).cycle;
  const offset=Math.min(length-9,Math.max(0,done-4));
  skyFor(selected);atmosphere();
  stage.innerHTML=`
    <div class="shortcuts">${shortcuts()}</div>
    <section class="intro">
    <button data-a="map" class="eyebrow"><span></span>Глава ${roman[selected]}${cycle?" · Круг "+(cycle+1):""}${icon("chevron-right")}</button>
    <h1>${chapters[selected].name.replace(" ","<br>")}</h1>
    <div class="step">${icon("compass")} ${locked?"Глава закрыта":done===length?"Пройдена":(selected+1)+"–"+(done+1)+" / "+length}<em></em>${locked?"Пройдите главу "+roman[selected-1]:enemy.name}</div>
    <div class="road">${Array.from({length:9},(_,j)=>{
      const i=j+offset;
      return button("node:"+i,i===last?icon("skull"):"<i></i>",i<done?"passed":!locked&&i===done?"here":"","aria-label=\"Этап "+(i+1)+"\"");
    }).join("")}</div>
    <div class="battleStart">${button(locked?"return":"battle",icon(locked?"lock-keyhole":"swords")+(locked?"К текущей главе":done===length?"Повторить":"В бой"),"primary enter")}${tiny("story","circle-help","Этапы и история")}</div>
    ${locked?"":`<div class="previewLoot"><b>+${num(battleXP(s,n))} XP</b> ${coin} ${num(stageGold(n,s.stage))} ${icon("sparkles")} Предмет</div>`}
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
    return button("select:"+i,`<i class="regionPic" style="--region:${atlasPos(i)}"></i><span><b>${roman[i]} · ${c.name}</b><small>${c.lord} · ${done}/${r.length}</small></span>`+icon(base+r.start>s.stage?"lock-keyhole":done===r.length?"circle-check":"chevron-right"),"province"+(i===selected?" chosen":""));
  }).join("")}
  <div class="actions">${button("journal:"+selected,"Бестиарий")}${button("echoes","Эхо стражей")}</div>`,"realm");
}
function story() {
  const start=currentStage(), c=chapters[selected];
  modal(c.name,`<div class="row"><i class="lordPic" style="--region:${atlasPos(selected)}"></i><div><b>${c.lord}</b><p>${c.lore}</p></div></div>
    ${condition(campaignStage(start))}<div class="stageGrid">${Array.from({length:regions[selected].length},(_,i)=>button("node:"+i,i+1,start+i===s.stage?"on":"",start+i>s.stage?"disabled":"")).join("")}</div>
    ${button("map","Карта мира","line")}${button("help","Как играть","line")}`);
}
function stageGold(n,front) {return (30+n*5)*(n===front&&locate(n).boss?3:1)}

function echoEnemy(){
  const depth=s.growth.elite;
  const region=depth%25;
  const stage=regions[region].end-1+Math.floor(depth/25)*cycleSize;
  const enemy=opponent(stage,0);
  const factor=1.5+depth*.04;
  return {...enemy,health:Math.round(enemy.health*factor),attack:Math.round(enemy.attack*Math.sqrt(factor)),stage};
}
function echoes(){
  const e=echoEnemy(), available=s.stage>e.stage;
  modal("Эхо стражей",`<div class="echoArt"><i class="lordPic" style="--region:${atlasPos(e.lord)}"></i><div><small>Испытание ${s.growth.elite+1}</small><h3>${e.name}</h3>${icon("heart")} ${num(e.health)} · ${icon("sword")} ${num(e.attack)}</div></div>
    ${trait(e)}<p>Побеждайте усиленных стражей по порядку. Участие не меняет этап кампании. За победу — трактат мастера, 5 алмазов и ${100+25*s.growth.elite} металла.</p>
    ${button("echoFight",available?"Вызвать стража":"Завершите главу "+roman[e.lord],"primary",available?"":"disabled")}`,"map");
}
function finishEcho(win){
  const n=s.growth.elite;
  if(win){
    s.growth.elite++;s.growth.books[2]++;s.bag.metal+=100+25*n;s.profile.diamonds+=5;s.wins++;
    for(const id of s.company.team)study(s,id,100);
  }
  save();leave();
  modal(win?"Страж повержен":"Отступление",`<p>${win?"Трактат мастера · +5 алмазов · +"+(100+25*n)+" металла":"Усилите слоты или измените сочетание приёмов."}</p>${button("echoes","К испытаниям","primary")}`,"map");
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
