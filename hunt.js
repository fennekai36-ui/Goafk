const hunts = [
  ["Корнелом", "Лес у старой запруды", ["00124010", "01324110", "51203412"]],
  ["Горнило", "Базальтовый разлом", ["33024101", "31522340", "23152341"]],
  ["Лунный клык", "Ледяной карниз", ["12042101", "21524120", "12521324"]],
];
const moves = [
  ["Передышка", "Зверь не атакует."],
  ["Когти", "Потеряете 1 сердце без уклонения."],
  ["Бросок", "Смертельный удар. Уклонитесь или добейте зверя."],
  ["Панцирь", "Блокирует выстрел. Можно прицелиться."],
  ["Брешь", "Урон выстрела удваивается."],
  ["Исцеление", "Вернёт 5 здоровья, если не выстрелить."],
];
const bolts = [2,5,9];
function resolveHunt(h, action) {
  const move = Number(h.path[h.turn]);
  const next = {...h, turn:h.turn+1};
  if(action===3){
    next.traps--;
    next.hp=Math.max(0,h.hp-3);
    next.log="Капкан · −3 · ход зверя сорван";
    return next;
  }
  if (action === 0) {
    const damage = bolts[h.focus] * (move === 3 ? 0 : move === 4 ? 2 : 1);
    next.hp = Math.max(0,h.hp-damage);
    next.focus = 0;
    next.log = damage ? "Выстрел · −"+damage : "Болт отскочил";
  } else if (action === 1) {
    next.focus++;
    next.log = "Прицел взят";
  } else next.log = "Уклонение";
  if (!next.hp) return next;
  if (move === 5 && action !== 0) {
    next.hp = Math.min(h.max,h.hp+5);
    next.log += " · Зверь лечится";
  }
  if (action !== 2 && (move === 1 || move === 2)) {
    const harm = move === 1 ? 1 : 3;
    next.hearts = Math.max(0,h.hearts-harm);
    next.log += " · −"+harm+" ♥";
  }
  return next;
}

const huntHealth = [[16,22,25],[20,19,21],[19,22,23]];
const atlas = (i) => `<i class="wildArt wArt${i}" aria-hidden="true"></i>`;
function realm() {
  resetRaid();
  const links = [
    ["warHall","Лига пяти",s.war.battle?.boss===-1?"Продолжить":"5 × 5 · Бой "+(s.war.stage+1),7],
    ["worldBoss","Мировой босс",titans[s.war.day.date%7][0]+" · "+(3-s.war.day.tries)+"/3",s.war.day.date%7],
    ["map","Карта глав","Глава "+roman[selected],4],
    ["echoes","Эхо стражей","Испытание "+(s.growth.elite+1),5],
    ["north","Северный тракт",s.north.ranks.some(Boolean) ? dutyLabel() : "Построить мельницу",6],
    ["journey","Поход",s.trip ? "Продолжить" : "8 · 12 · 16 переходов",8],
    ["arena","Арена","Лига "+(1+Math.floor(s.arena/8)),7],
    ["journal:"+selected,"Бестиарий","Изучено · "+s.kills.filter(Boolean).length+"/18",null],
  ];
  const target=today()%3;
  modal("Мир",button("hunts",atlas(target)+`<span><small>СОБЫТИЕ ДНЯ</small><b>${s.trailRun?"Продолжить охоту":"Охота · "+hunts[target][0]}</b></span>`+icon("chevron-right"),"eventLink")+'<div class="realm">'+links.map(([key,title,detail,i])=>
    button(key,(key==="worldBoss"||key==="warHall"?titanArt(i):i===null ? painted(2) : atlas(i))+`<b>${title}</b><small>${detail}</small>`,"destination")
  ).join("")+"</div>");
}

function badges() {
  modal("Портреты охотника",hunts.map(([name],i)=>s.hunts[i]>=3 ?
    button("badge:"+i,atlas(i)+name+(s.badge===i?" ✓":""),"quarry"):"").join("")+
    button("badge:3","Вернуть портрет героя","line"),"hunts");
}
function badge(i) {
  if(i!==3 && s.hunts[i]<3) return;
  s.badge=i;
  update(badges);
}
function replayHunt(i, history, levels) {
  const level = levels[i]%3;
  const path = hunts[i][2][level], max = huntHealth[i][level];
  let h = {i,level,path,max,hp:max,hearts:3,focus:0,turn:0,log:"Зверь на тропе"};
  for (const a of history) {
    if (!h.hp || !h.hearts || h.turn===path.length || (a==="1" && h.focus===2)) return null;
    h=resolveHunt(h,Number(a));
  }
  return h;
}
function track(i) {
  if(!hunts[i] || s.trailRun) return;
  s.trailRun={i,history:""};
  update(showHunt);
}

// The day fixes the route even if a saved pursuit crosses midnight.
// Only player actions are persisted. Hearts, camp choices and traps are replayed.
function newChase(){return {stamp:0,wins:0,best:0}}
const chasePaths=[
  ["0132410512","5120341210","0012401021"],
  ["3302410125","3152234010","2315234101"],
  ["1204210152","2152412010","1252132401"]
];
function chaseWave(day,wave){
  const i=(day+wave)%3,level=(Math.floor(day/3)+i)%3;
  const path=chasePaths[i][level],max=[22,24,26][wave];
  return {i,level,wave,path,max,hp:max,hearts:3,focus:0,traps:1,turn:0,log:"Зверь на тропе"};
}
function readHunt(run,levels){
  const {day,history}=run;
  if(day===undefined)return replayHunt(run.i,history,levels);
  let h=chaseWave(day,0);
  for(const a of history){
    const n=Number(a);
    if(h.camp){
      if(n<4||n>6||(n===4&&h.hearts===3))return null;
      h={...chaseWave(day,h.wave+1),hearts:h.hearts+Number(n===4),
        focus:Number(n===5),traps:h.traps+Number(n===6)};
    }else{
      if(!h.hp||!h.hearts||h.turn>=h.path.length||n>3||(n===1&&h.focus===2)||(n===3&&!h.traps))return null;
      h=resolveHunt(h,n);
      if(!h.hp&&h.wave<2)h.camp=true;
    }
  }
  return h;
}
const huntingIcon=k=>`<i class="huntingIcon" style="background-position:${k%3*50}% ${Math.floor(k/3)*100}%" aria-hidden="true"></i>`;
const huntImage=(i,body)=>`<div class="gameTrail terrain${i}">${body}</div>`;
const huntTime=()=>`<span class="huntTime" data-day="${today()}">${icon("clock-3")} <b></b></span>`;
function huntClockTick(){
  const time=dialog.querySelector(".huntTime");
  if(!time)return;
  const day=Number(time.dataset.day);
  if(day!==today())return $(".chaseBrief")?chaseBrief():huntBoard();
  time.querySelector("b").textContent=chestTime(Math.max(0,Math.ceil(((day+1)*86400000-Date.now())/1000)));
}
function trailPage(title,content,back=""){
  modal(title,'<section class="trailPage">'+content+'</section>',back);
  huntClockTick();
}
function huntBoard(){
  if(s.trailRun)return showHunt();
  const target=today()%3,done=s.growth.huntDay>=today();
  const card=i=>{
    const wins=s.hunts[i],n=wins%3,featured=i===target;
    return button("track:"+i,huntImage(i,`<div>
      ${featured?`<small class="dailyHunt">Цель дня ${huntTime()}</small>`:""}
      <h3>${hunts[i][0]}</h3><small>${hunts[i][1]}</small>
      <span>${roman[n]} · ${huntHealth[i][n]} здоровья · Побед ${wins}</span>
      ${featured?`<strong>${done?icon("check")+" Дар получен":sigil(10)+" Трактат мастера "+lootIcon(4)+" ×3"}</strong>`:""}
    </div>`),"trailTarget"+(featured?" featured":""),'aria-label="Выследить · '+hunts[i][0]+'"');
  };
  trailPage("Охота",`<div class="huntBoard">
    ${card(target)}
    ${button("chaseBrief",huntingIcon(5)+`<span><b>Большая погоня</b><small>${!chaseReady()?"Награда получена · Тренировка":"Три зверя · Древнее яйцо и сердце"}</small></span>`+icon("chevron-right"),"chaseLink")}
    ${[0,1,2].filter(i=>i!==target).map(card).join("")}
    <small>Нажмите на зверя, чтобы начать охоту</small>
    ${s.hunts.some(n=>n>=3)?button("badges",icon("trophy")+" Портреты охотника","line"):""}
    <details><summary>Правила и трофеи</summary>
      <p>Три сердца, восемь ходов. Вы стреляете первым. Сила героя не влияет на результат. Закрытое окно можно открыть на том же ходу.</p>
      <p>За первые три победы над каждым зверем — по 10 алмазов. Затем идут полевые записи, за каждую пятую победу — учебник. После трёх побед доступен портрет зверя.</p>
      <p>Каждая победа даёт снаряжение, книгу и эссенцию для питомцев, а вожаку — 2 осколка. Каждая третья победа над зверем приносит лесное яйцо. Первая победа над целью дня даёт трактат мастера и 3 билета. Смена в 00:00 UTC.</p>
    </details></div>`,"realm");
}
function chaseBrief(){
  if(s.trailRun)return showHunt();
  const c=s.chase,done=!chaseReady();
  trailPage("Большая погоня",`<div class="chaseBrief">
    <div class="trailRow">Смена маршрута ${huntTime()}</div>
    ${[0,1,2].map(n=>{
      const h=chaseWave(today(),n);
      return huntImage(h.i,`<div><small>След ${n+1} · ${h.max} здоровья</small><h3>${hunts[h.i][0]}</h3></div>`);
    }).join("")}
    <p>Три сердца и один капкан на всю погоню. На каждого зверя есть 10 ходов. После победы выберите припасы на привале.</p>
    <div class="chaseGifts">${eggArt(2)} Древнее яйцо ${trailArt(9)} Сердце первозверя</div>
    <small>${done?"Сегодня награда уже получена":vip()>=7?"Наградных прохождений осталось · "+(c.stamp<today()?2:1):"Награда за первую полную погоню в сутки"}</small>
    ${button("chaseStart",done?"Пройти без награды":"Выйти на след","primary")}
    <small>Побед · ${c.wins}　 Рекорд · ${c.best?c.best+" ход.":"—"}</small>
    </div>`,"hunts");
}
function chaseStart(){
  if(s.trailRun)return;
  const day=today();
  s.trailRun={day,i:day%3,history:""};
  update(showHunt);
}
function trailCamp(h){
  const next=chaseWave(s.trailRun.day,h.wave+1);
  trailPage("Привал",`<div class="trailCamp">
    ${huntImage(next.i,`<div><small>Дальше · ${next.max} здоровья</small><h3>${hunts[next.i][0]}</h3></div>`)}
    <h3>${hunts[h.i][0]} повержен</h3>
    <p>${h.hearts} / 3 ♥　Капканы · ${h.traps}</p>
    <p>Выберите один запас перед выходом</p>
    ${[[4,"Зелье","Восстановить одно сердце"],[1,"Засада","Начать с прицелом 1 из 2"],[3,"Капкан","Ещё один капкан до конца погони"]].map(([k,name,desc],n)=>button("bolt:"+(n+4),huntingIcon(k)+"<span><b>"+name+"</b><small>"+desc+"</small></span>"+icon("chevron-right"),"chaseLink",!n&&h.hearts===3?"disabled":"")).join("")}
    ${button("huntStop","Прервать погоню","quitTrail")}</div>`);
}
const moveIcons=["pause","swords","skull","shield","zap","plus"];
function scoutMove(k){
  if(!s.trailRun)return;
  const h=readHunt(s.trailRun,s.hunts);
  if(!h.path[k])return;
  const m=Number(h.path[k]);
  $("#scoutHint").textContent="Ход "+(k+1)+" · "+moves[m].join(" · ");
}
function showHunt(){
  const h=readHunt(s.trailRun,s.hunts);
  if(h.camp)return trailCamp(h);
  const {path,turn,focus,i,hearts,wave}=h,move=Number(path[turn]),next=path[turn+1];
  const chase=wave!==undefined,damage=bolts[focus]*(move===3?0:move===4?2:1);
  const action=(n,title,caption,off=false)=>button("bolt:"+n,huntingIcon(n)+"<b>"+title+"</b><small>"+caption+"</small>","trailAct",off?"disabled":"");
  trailPage(chase?"Погоня · "+(wave+1)+" / 3":"Охота · "+roman[h.level],`<div class="stalk">
    ${huntImage(i,`<div><h3>${hunts[i][0]}</h3><b>${h.hp} / ${h.max}</b>
      <div class="trailHealth"><i style="width:${100*h.hp/h.max}%"></i></div></div>`)}
    <div class="trailRow"><b class="hunterHearts" aria-label="Сердца ${hearts} из 3">${"♥".repeat(hearts)+"♡".repeat(3-hearts)}</b><span>Ход ${turn+1} / ${path.length}</span><b>Прицел ${focus}/2</b></div>
    <div class="moveQueue">${Array.from(path,(m,k)=>button("scoutMove:"+k,icon(moveIcons[m]),"intent"+m+(k<turn?" past":k===turn?" current":""),'aria-label="Ход '+(k+1)+' · '+moves[m][0]+'"')).join("")}</div>
    <div class="moveNote intent${move}"><b>${icon(moveIcons[move])} ${moves[move][0]}</b><span>${damage>=h.hp?"Точный выстрел завершит схватку.":moves[move][1]}</span></div>
    <small id="scoutHint" aria-live="polite">${next?"Далее · "+moves[next][0]:"Последний ход. Зверь уйдёт!"}</small>
    <div class="trailButtons">
      ${action(0,"Выстрел",damage?"Урон "+damage:"Блок")}
      ${action(1,"Прицел",focus===2?"Предел":"Урон → "+bolts[focus+1],focus===2)}
      ${action(2,"Уворот","Без ран")}
      ${chase?action(3,"Капкан","×"+h.traps,!h.traps):""}
    </div>
    <div class="trailLog" role="status">${h.log}</div>
    <details><summary>Как охотиться</summary><p>Выстрел наносит 2, 5 или 9 урона и сбрасывает прицел. Уворот сохраняет прицел. Нажмите на знак хода выше, чтобы узнать намерение зверя.${chase?" Капкан срывает любое действие зверя, сохраняет прицел и наносит 3 урона даже через панцирь.":""}</p>
    ${moves.map(([name,desc],k)=>"<p>"+icon(moveIcons[k])+" "+name+" · "+desc+"</p>").join("")}</details>
    ${button("huntStop","Прервать","quitTrail")}</div>`);
}
function huntStop(){
  trailPage("Уйти с тропы?",`<p>Прогресс этой охоты будет потерян. Можно закрыть окно и продолжить позже.</p><div class="actions">${button("hunts","Продолжить","primary")}${button("abandon","Прервать")}</div>`,"hunts");
}
function abandon(){
  s.trailRun=null;
  update(huntBoard);
}
function huntReward(i){
  innProgress(5);
  countJob(s,3);
  const wins=++s.hunts[i],loot=[];
  if(wins<=3){
    s.profile.diamonds+=10;
    loot.push([relic(8),"Алмазы ×10"]);
  }else{
    const j=wins%5===0?1:0;
    s.growth.books[j]++;loot.push([sigil(8+j),manuals[j]]);
  }
  loot.push(...denHunt(s,wins));
  if(i===today()%3&&s.growth.huntDay<today()){
    s.growth.huntDay=today();s.growth.books[2]++;s.growth.tickets+=3;
    loot.push([sigil(10),"Трактат мастера"],[lootIcon(4),"Билеты ×3"]);
  }
  return loot;
}
function bolt(action){
  const r=s.trailRun;
  if(!r||!Number.isInteger(action)||action<0||action>(r.day===undefined?2:6))return;
  const run={...r,history:r.history+action},h=readHunt(run,s.hunts);
  if(!h)return;
  if(h.camp||h.hp&&h.hearts&&h.turn<h.path.length){
    s.trailRun=run;save();showHunt();return;
  }
  s.trailRun=null;
  const won=!h.hp,chase=r.day!==undefined,i=h.i,c=s.chase;
  let loot=[],result=h.hearts?"Зверь ушёл с тропы":"Сердца закончились";
  if(won&&chase){
    innProgress(5);
    const turns=run.history.length-2;
    c.wins++;c.best=c.best?Math.min(turns,c.best):turns;
    result="Три зверя · Ходов "+turns+" · Рекорд "+c.best;
    if(chaseReady()){
      if(c.stamp===today())s.star.chase=today();
      c.stamp=today();s.vault.den.eggs[2]++;s.vault.den.stock[1]++;
      loot=[[eggArt(2),"Древнее яйцо"],[trailArt(9),"Сердце первозверя"]];
    }else result+=" · Без награды";
  }else if(won){
    loot=huntReward(i);
    result="Побед · "+s.hunts[i]+(s.hunts[i]===3?" · Открыт портрет":"");
  }
  save();header();
  trailPage(won?chase?"Погоня завершена":"Трофей добыт":"Охота окончена",`<div class="huntEnd">
    ${huntImage(i,"<div><h3>"+hunts[i][0]+"</h3><small>"+result+"</small></div>")}
    ${loot.length?`<div class="trailDrops">${loot.map(([art,name])=>"<div>"+art+"<small>"+name+"</small></div>").join("")}</div>`:""}
    ${!won?"<p>"+h.log+"</p>":""}
    ${button(chase?"chaseBrief":"track:"+i,won?chase?"К маршруту":"Следующая охота":"Попробовать снова","primary")}
    ${!chase&&s.hunts[i]>=3?button("badges","Выбрать портрет","line"):""}
    ${button("hunts","К списку зверей","line")}</div>`,"hunts");
}
