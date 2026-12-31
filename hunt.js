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

function huntBoard() {
  if (s.trailRun) return showHunt();
  const target=today()%3,done=s.growth.huntDay>=today();
  modal("Охота",`<div class="huntBoard">
    <div class="huntEvent">${atlas(target)}<div><small>ДО ПОЛУНОЧИ UTC</small><h3>${hunts[target][0]}</h3>
    <p>${done?"Награда дня получена":"Трактат мастера и 3 билета за победу"}</p>
    ${button("track:"+target,"Выследить","primary")}</div></div>
    <p>Три сердца, восемь ходов, один арбалет. Вы стреляете первым. Каждый день цель меняется.</p>
    ${hunts.map(([name,place],i)=>button("track:"+i,atlas(i)+
      `<span><b>${name}</b><small>${place}</small><strong>Победы · ${s.hunts[i]}</strong></span>`+icon("chevron-right"),"quarry")).join("")}
    <details><summary>Награды и правила</summary><p>Первые три победы над каждым зверем дают по 10 алмазов и печати. Затем испытания повторяются и приносят полевые записи. Каждая пятая победа приносит учебник. Усиления героя здесь не действуют.</p></details>
    ${s.hunts.some(n=>n>=3)?button("badges","Портреты охотника","line"):""}
    </div>`,"realm");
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
function showHunt() {
  const {i,history}=s.trailRun;
  const h=replayHunt(i,history,s.hunts);
  const move=Number(h.path[h.turn]);
  const [name,hint]=moves[move];
  const next=h.path[h.turn+1];
  const damage=bolts[h.focus]*(move===3 ? 0 : move===4 ? 2 : 1);
  modal(hunts[i][0]+" · "+roman[h.level],`<div class="hunt">
    <div class="huntScene">${atlas(i)}<div><b>${h.hp} / ${h.max}</b><div class="meter"><i style="width:${100*h.hp/h.max}%"></i></div></div></div>
    <div class="huntTrack"><b>${"♥".repeat(h.hearts)}${"♡".repeat(3-h.hearts)}</b><span>Ход ${h.turn+1} / 8</span></div>
    <div class="huntClock">${Array.from(h.path,(m,k)=>`<span class="${k<h.turn?"spent":k===h.turn?"now":""}" title="${moves[m][0]}">${["○","✦","☠","⬟","◎","✚"][m]}</span>`).join("")}</div>
    <small role="status">${h.log} · Прицел ${h.focus}/2</small>
    <h3>${name}</h3><div>${hint}</div>
    <p>${next ? "Далее · "+moves[next][0] : "Последний ход. Зверь уйдёт!"}</p>
    <div class="huntActions">
    ${button("bolt:0","Выстрел<small>Урон · "+damage+"</small>","primary")}
    ${button("bolt:1","Прицел<small>"+(h.focus===2?"Предел":"Урон → "+bolts[h.focus+1])+"</small>","",h.focus===2?"disabled":"")}
    ${button("bolt:2","Уворот<small>Без ран</small>")}</div>
    <details><summary>Очередь ходов и прицел</summary><p>Уворот сохраняет прицел. Выстрел сбрасывает его. Урон болта · 2, 5 или 9.</p>${moves.map(([n,d],i)=>"<p>"+["○","✦","☠","⬟","◎","✚"][i]+" "+n+" · "+d+"</p>").join("")}</details>
    ${button("abandon","Прервать охоту","line")}</div>`);
}
function abandon() {
  s.trailRun=null;
  update(huntBoard);
}
function bolt(action) {
  const r=s.trailRun;
  if (!r || ![0,1,2].includes(action)) return;
  const history=r.history+action;
  const h=replayHunt(r.i,history,s.hunts);
  if (!h) return;
  if (h.hp && h.hearts && h.turn<h.path.length) {
    r.history=history;
    save();
    showHunt();
    return;
  }
  const i=r.i, won=!h.hp;
  s.trailRun=null;
  let prize=h.hearts?"Зверь ушёл с тропы.":"Вы потеряли все сердца.";
  if(won){
    countJob(s,3);
    const wins=++s.hunts[i];
    if(wins<=3){
      s.profile.diamonds+=10;grantSeals(s.company,1);
      prize="+10 алмазов · +1 печать";
    } else {
      const j=wins%5===0?1:0;
      s.growth.books[j]++;prize=manuals[j];
    }
    prize+=" · "+denHunt(s,wins);
    if(i===today()%3 && s.growth.huntDay<today()){
      s.growth.huntDay=today();s.growth.books[2]++;s.growth.tickets+=3;
      prize+=" · Событие дня · Трактат мастера и 3 билета";
    }
  }
  save();
  header();
  modal(won?"Трофей добыт":"Охота окончена",`<div class="hunt">
    ${atlas(i)}<h3>${hunts[i][0]} · ${roman[h.level]}</h3>
    <p>${h.log}</p><p>${prize}</p>
    ${s.hunts[i]>=3 ? button("badges","Выбрать портрет","primary") :
      button("track:"+i,won?"Следующая сложность":"Попробовать снова","primary")}
    ${button("hunts","К списку зверей","line")}</div>`,"hunts");
}
