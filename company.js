const allies = [
  ["Руна","Метка","Стрела наносит 100% атаки и помечает цель. Следующий обычный удар станет критическим. Волк может перехватить метку.", "Метка останется и после укуса волка."],
  ["Бран","Отражение","Отменяет следующий удар врага вместе с его эффектами. Возвращает врагу весь урон до защиты.", "Сразу готовит «Защиту»."],
  ["Мира","Настой","Восстанавливает 30% здоровья. Излишек превращается в барьер до конца боя.", "Сразу готовит «Раскол»."],
  ["Север","Укус","Наносит 130% атаки. По метке Руны расходует её и наносит 350% атаки.", "Укус лечит на половину нанесённого урона."],
  ["Тень","Казнь","Добивает врага с 15% здоровья или меньше. Иначе наносит 140% атаки.", "Порог казни повышается до 25%."],
  ["Зара","Поджог","Три хода наносит по 70% атаки. Лёд Эйра мгновенно взрывает оставшееся пламя с двойным уроном.", "Пламя горит ещё один ход."],
  ["Эйр","Стужа","Враг пропускает следующий удар со всеми эффектами. Взрывает горение Зары.", "Враг пропускает два удара."],
  ["Аурия","Обет","До конца боя один раз спасает от гибели и возвращает 25% здоровья.", "При спасении возвращает в руку вторую карту."],
  ["Мор","Жертва","Отдайте половину текущего здоровья за удар в 300% атаки. Оставляет минимум 1 ед. здоровья.", "Потерянное здоровье превращается в барьер."],
];

function newCompany() {
  return { copies: Array(9).fill(0), team: [], seals: 3, minutes: 0 };
}
function validateCompany(c, check, integer) {
  check(Array.isArray(c?.copies) && c.copies.length === allies.length);
  const copies = c.copies.map(n => integer(n, 3));
  check(Array.isArray(c.team) && c.team.length <= 2 && new Set(c.team).size === c.team.length);
  const team = c.team.map(i => integer(i, 8));
  check(team.every(i => copies[i]));
  return { copies, team, seals: integer(c.seals), minutes: integer(c.minutes, 119) };
}
function grantSeals(c, count) {
  const gain = Math.min(count, 27 - c.copies.reduce((a,b) => a+b,0) - c.seals);
  c.seals += Math.max(0, gain);
  return Math.max(0, gain);
}
function face(i) {
  return `<i class="allyFace" style="background-position:${i%3*50}% ${Math.floor(i/3)*50}%"></i>`;
}
function companyLink() {
  const {team,seals} = s.company;
  return button("company", `<span>${(team.length ? team : [0,5,6]).map(face).join("")}</span><b>Спутники</b><small>${seals ? "Призыв · " + seals : "В отряде · " + team.length + "/2"}</small>`, "companyLink");
}
function allyCard(i) {
  const {team,copies} = s.company;
  const pos = team.indexOf(i);
  return button("inspectAlly:"+i, face(i) + `<b>${allies[i][0]}</b><small>${!copies[i] ? "Не призван" : pos >= 0 ? "В бою · " + (pos+1) : allies[i][1]}</small>`,
    "allyCard" + (copies[i] ? "" : " fog") + (pos >= 0 ? " chosen" : "") + (copies[i]===3 ? " awake" : ""));
}
function company() {
  const {seals,copies,team} = s.company;
  const full = copies.every(n => n===3);
  modal("Спутники", `<div class="roster">
    <div class="sealBar"><b>Печати · ${seals}</b>${button("summon",full ? "Все пробуждены" : "Призвать карту","primary",seals && !full ? "" : "disabled")}</div>
    <p>${team.length ? "В бою · "+team.map(i=>allies[i][0]).join(" и ") : "Первые две карты сразу вступят в бой."} · ${copies.filter(Boolean).length}/9</p>
    <div class="allyGrid">${allies.map((_,i)=>allyCard(i)).join("")}</div>
    <p>Нажмите на карту, чтобы сменить состав. У каждого спутника один приём на бой. На авто спутники сами выбирают момент.</p>
    <details><summary>Где найти печати и как работает призыв</summary>
    <p>Одна печать за каждые три новых этапа кампании, победу в крепости похода или 120 минут собранной добычи AFK. До следующей печати AFK · ${120-s.company.minutes} мин.</p>
    <p>Первые три карты разные. Дальше у всех непробуждённых карт равные шансы. Три копии открывают новый эффект. После накопления печатей на всю коллекцию выдача прекращается.</p></details></div>`);
}
function summon() {
  const c = s.company;
  const first = c.copies.filter(Boolean).length < 3;
  const pool = allies.map((_,i)=>i).filter(i=>c.copies[i] < (first ? 1 : 3));
  if (!c.seals || !pool.length) return;
  const i = pool[Math.floor(Math.random()*pool.length)];
  c.seals--;
  if (++c.copies[i] === 1 && c.team.length<2) c.team.push(i);
  save();
  home();
  inspectAlly(i,true);
  sound(820,0.6);
}
function inspectAlly(i, reveal=false) {
  const [name,skill,info,upgrade] = allies[i];
  const {team,copies,seals} = s.company;
  const count = copies[i];
  const choices = !count ? "" : team.includes(i) ? button("swap:"+i,"Из отряда") :
    team.length<2 ? button("swap:"+i,"В отряд") : team.map((j,k)=>button("swap:"+(i+9*(k+1)),"Вместо · "+allies[j][0])).join("");
  modal(reveal ? ["","Новый спутник","Вторая копия","Пробуждение"][count] : name,
    `<div class="allyDetail ${reveal ? "revealed" : ""}">${face(i)}
    <h3>${name} · ${skill}</h3>
    <b>${team.includes(i) ? "В отряде · " : ""}${count}/3</b>
    <p>${info}</p><p class="${count===3 ? "lit" : ""}">Пробуждение · ${upgrade}</p>
    <div class="swap">${choices}</div>
    ${reveal && seals ? button("summon","Ещё призыв · "+seals,"primary") : ""}
    ${button("company","К коллекции","line")}</div>`, "company");
}
function swap(code) {
  const c = s.company, i = code%9, slot = Math.floor(code/9)-1;
  if (!c.copies[i]) return;
  if (c.team.includes(i)) c.team.splice(c.team.indexOf(i),1);
  else if (c.team.length<2) c.team.push(i);
  else if (slot===0 || slot===1) c.team[slot]=i;
  save();
  home();
  company();
}

function hand() {
  return s.company.team.map(i=>button("playAlly:"+i,face(i)+`<span>${allies[i][0]}<small>${allies[i][1]}</small></span>`,"playCard")).join("");
}
function renderHand(f) {
  if (!s.company.team.length) return;
  for (const i of s.company.team) {
    const b = $('[data-a="playAlly:'+i+'"]');
    b.disabled = f.used.has(i) || f.paused;
    b.querySelector("small").textContent = f.used.has(i) ? "Сыграно" : allies[i][1];
  }
  $(".effects").textContent = [f.cast, f.mark && "Метка", f.reflect && "Отражение",
    f.barrier && "Барьер "+f.barrier, f.burn && "Огонь "+f.burn, f.freeze && "Лёд "+f.freeze,
    f.vow && "Обет"].filter(Boolean).join(" · ");
}
function awakened(i) { return s.company.copies[i]===3; }
function playAlly(i) {
  const f = fight;
  if (!f || f.paused || f.done || f.used.has(i) || !s.company.team.includes(i)) return;
  const plus = awakened(i), a = f.a.attack;
  f.used.add(i);
  let damage = 0;
  switch(i) {
    case 0: damage=a; f.mark=true; break;
    case 1: f.reflect=true; if(plus) f.guard=0; break;
    case 2: {
      const total=f.hp+Math.ceil(f.a.health*.3);
      f.barrier+=Math.max(0,total-f.a.health);
      f.hp=Math.min(total,f.a.health);
      if(plus) f.charge=0;
      break;
    }
    case 3:
      damage=Math.ceil(a*(f.mark?3.5:1.3));
      if(!awakened(0)) f.mark=false;
      if(plus) f.hp=Math.min(f.a.health,f.hp+Math.ceil(Math.min(f.enemy,damage)/2));
      break;
    case 4: damage=f.enemy<=f.e.health*(plus ? .25 : .15)?f.enemy:Math.ceil(a*1.4); break;
    case 5: f.burn=plus?4:3; break;
    case 6:
      f.freeze=plus?2:1;
      damage=f.burn*Math.ceil(a*.7)*2;
      f.burn=0;
      break;
    case 7: f.vow=true; break;
    case 8: {
      const cost=Math.floor(f.hp/2);
      f.hp-=cost;
      if(plus) f.barrier+=cost;
      damage=a*3;
      break;
    }
  }
  f.cast=allies[i][0]+" · "+allies[i][1]+(damage?" −"+damage:"");
  sound(330+i*54,.28);
  const flash = document.createElement("div");
  flash.className = "castFlash";
  flash.innerHTML = face(i);
  $(".duel").append(flash);
  setTimeout(()=>flash.remove(),780);
  if(damage) {
    f.enemy=Math.max(0,f.enemy-damage);
    hit(1,damage,true);
  }
  if(!f.enemy) return finish(true);
  renderFight(allies[i][1]);
}
function autoPlay(f,heavy) {
  const has = i=>s.company.team.includes(i) && !f.used.has(i);
  const ratio=f.enemy/f.e.health;
  if(has(7)) playAlly(7);
  if(has(8)) playAlly(8);
  if(f.done) return;
  if(has(2) && f.hp<=f.a.health*.7) playAlly(2);
  if(has(0)) playAlly(0);
  if(has(3)) playAlly(3);
  if(has(5)) playAlly(5);
  if(has(6) && (heavy || f.burn)) playAlly(6);
  if(has(1) && heavy && !f.freeze) playAlly(1);
  if(has(4) && (ratio<=.25 || f.enemy<=f.a.attack*1.4)) playAlly(4);
}
