const $ = (q) => document.querySelector(q);
const stage = $("#stage"),
  dialog = $("dialog");
const s = loadGame();
const menus = [
  ["hero", "Герой", 1],
  ["bag", "Рюкзак", 0],
  ["skills", "Умения", 2],
  ["realm", "Мир", 4],
  ["company", "Спутники", 3],
  ["quests", "Задания", 4],
];
const painted = (i) => `<i class="paint p${i}" aria-hidden="true"></i>`;
const icon = (k) =>
  `<svg class="icon" aria-hidden="true"><use href="#${k}"/></svg>`;
const button = (a, title, c = "", extra = "") =>
  `<button data-a="${a}" class="${c}" ${extra}>${title}</button>`;
const tiny = (a, k, title) =>
  button(a, icon(k), "tiny", `title="${title}" aria-label="${title}"`);
const esc = (str) =>
  str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const num = (n) => n.toLocaleString("ru-RU");
const coin = '<i class="coin"></i>',
  gem = '<i class="gem"></i>';
const portrait = () => portraits[s.profile.gender].src;
const art = (it) => createItemIcon(it).outerHTML;
const roman = ["I", "II", "III"];
const zone = (i) =>
  `background-position:${(i % 2) * 100}% ${Math.floor(i / 2) * 100}%`;
const mob = (i) =>
  `background-position:${(i % 3) * 50}% ${Math.floor((i % 9) / 3) * 50}%;--foe:var(--${i >= 9 ? "wild" : "old"})`;
let selected = Math.floor(s.stage / 9) % 3;
let audio,
  noticeTimer,
  fight,
  loop,
  repeatTimer,
  unsaved = false;
function sound(freq = 460, duration = 0.12, type = "sine") {
  if (!s.sound || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    const a = audio.createOscillator(),
      gain = audio.createGain();
    a.type = type;
    a.frequency.value = freq;
    gain.gain.setValueAtTime(0.055, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      audio.currentTime + duration,
    );
    a.connect(gain).connect(audio.destination);
    a.start();
    a.stop(audio.currentTime + duration);
  } catch {}
}
function notify(msg) {
  if (dialog.open) {
    const note = document.createElement("small");
    note.role = "status";
    note.textContent = msg;
    $(".body").prepend(note);
    setTimeout(() => note.remove(), 4000);
    return;
  }
  clearTimeout(noticeTimer);
  $("#notice").textContent = msg;
  noticeTimer = setTimeout(() => ($("#notice").textContent = ""), 3200);
}
window.addEventListener("storage", (e) => {
  if (e.key === saveKey && e.newValue) {
    clearTimeout(repeatTimer);
    clearInterval(loop);
    document.body.inert = true;
    $("#notice").textContent =
      "Прогресс изменён в другой вкладке. Обновите страницу.";
  }
});
function save() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(s));
  } catch {
    unsaved = true;
    notify("Не удалось сохранить игру. Проверьте доступ к хранилищу.");
  }
}
function quests() {
  return [
    ["Письмо из столицы", "Припасы для дороги", 1, 1, 80, 5],
    ["Первый трофей", "Победите в бою", s.wins, 1, 100, 5],
    [
      "Во всеоружии",
      "Наденьте 3 предмета",
      s.bag.equipped.filter(Boolean).length,
      3,
      200,
      5,
    ],
    ["Кузнец", "Улучшите снаряжение", s.forge, 1, 150, 5],
    ["Гладиатор", "Получите первый ранг арены", s.arena, 1, 250, 10],
    ...chapters.map((c, i) => [
      c.name,
      "Пройдите главу " + roman[i],
      s.stage,
      9 * (i + 1),
      400 * (i + 1),
      15,
    ]),
    ["Легенда", "Одержите 100 побед", s.wins, 100, 2000, 50],
    [
      "Следопыт",
      "Победите разные виды врагов",
      s.kills.filter(Boolean).length,
      18,
      1800,
      25,
    ],
    [
      "Хранитель реликвий",
      "Соберите полный комплект",
      trophies(s),
      1,
      1000,
      20,
    ],
    ["Наставник", "Достигните 30 уровня", s.level, 30, 1400, 15],
  ];
}
function header() {
  $("#bar").innerHTML = `
 ${button("hero", `<span class="avatar">${s.badge<3 ? atlas(s.badge) : `<img src="${portrait()}" alt="">`}<b>${s.level}</b></span><span class="player"><strong>${esc(s.profile.nickname)}</strong><span class="exp"><i style="width:${(s.xp * 100) / needed(s.level)}%"></i></span><small>${icon("zap")}${num(stats(s).power)} <span class="headXP">${s.xp} / ${needed(s.level)} XP</span></small></span>`, "profile")}
 <div class="logo"><img src="art/crest.svg" alt="">GOAFK</div>
 <div class="wallet">${button("idle", coin + num(s.gold), "currency", 'aria-label="Золото и доход"')}${button("quests", gem + num(s.profile.diamonds), "currency", 'aria-label="Алмазы и задания"')}
 ${tiny("sound", s.sound ? "volume-2" : "volume-x", "Звук")}${tiny("settings", "settings", "Настройки")}</div>`;
  const ready = quests().some(
    ([, , v, n], j) => v >= n && !s.claimed.includes(j),
  );
  $("nav").innerHTML = menus
    .map(([action, label, id]) => {
      const signal =
        (action === "quests" && ready) ||
        (action === "hero" && unspent(s) > 0) ||
        (action === "company" && s.company.seals>0) ||
        (action === "realm" && (s.trip || s.trailRun));
      return button(
        action,
        (action === "company" || action === "realm" ? atlas(id) : painted(id)) + label,
        (action === "realm" ? "active " : "") + (signal ? "dot" : ""),
      );
    })
    .join("");
}
function currentStage() {
  return Math.floor(s.stage / 27) * 27 + selected * 9;
}
function home() {
  header();
  const start = currentStage(),
    done = Math.min(9, Math.max(0, s.stage - start)),
    locked = start > s.stage;
  const { name } = chapters[selected];
  $("#sky").className = selected ? "world w" + selected : "";
  stage.innerHTML = `
 <section class="intro">
 <button data-a="map" class="eyebrow"><span></span>Глава ${roman[selected]}${s.stage >= 27 ? " · Круг " + (1 + Math.floor(s.stage / 27)) : ""}${icon("chevron-right")}</button>
 <h1>${name.replace(" ", "<br>")}</h1>
 <div class="step">${icon("compass")} ${locked ? "Глава закрыта" : done === 9 ? "Глава пройдена" : "Этап " + (selected + 1) + "–" + (done + 1)}<em></em>${locked ? "Пройдите главу " + roman[selected - 1] : opponent(start + Math.min(done, 8), 0).name}</div>
 <div class="road">${Array.from({ length: 9 }, (_, i) => button("node:" + i, i === 8 ? icon("skull") : "<i></i>", i < done ? "passed" : !locked && i === done ? "here" : "", `aria-label="Этап ${i + 1}"`)).join("")}</div>
 <div class="battleStart">${button(locked ? "return" : "battle", icon(locked ? "lock-keyhole" : "swords") + (locked ? "К текущей главе" : done === 9 ? "Повторить" : "В бой"), "primary enter")}${tiny("story", "circle-help", "История и правила")}</div>
 ${locked ? "" : `<div class="previewLoot">Награда <b>+${battleXP(s, start + Math.min(done, 8))} XP</b> ${coin} ${(30 + (start + Math.min(done, 8)) * 5) * (done === 8 ? 3 : 1)} ${icon("sparkles")} Предмет</div>`}
 </section>
 ${button("idle", painted(6) + 'Добыча AFK<small id="idleTime"></small>', "chest")}
`;
  clock();
}
function worldMap() {
  modal(
    "Карта мира",
    ` <section class="chapters">
 <div class="cards">${chapters
   .map(({ name }, i) => {
     const progress = Math.min(9, Math.max(0, (s.stage % 27) - i * 9)),
       closed = i * 9 > s.stage % 27;
     return button(
       "select:" + i,
       `<span class="scene" style="${zone(i)}"></span><span class="caption"><small>Глава ${roman[i]}</small><b>${name}</b></span>${closed ? icon("lock-keyhole") : progress === 9 ? icon("circle-check") : '<span class="count">' + progress + " / 9</span>"}`,
       "card " + (selected === i ? "chosen " : "") + (closed ? "closed" : ""),
     );
   })
   .join("")}</div></section>` +
      button(
        "journal:" + selected,
        icon("scroll-text") +
          "Бестиарий · " +
          s.kills.filter(Boolean).length +
          "/18",
        "line",
      ),
    "realm",
    true,
  );
}
function clock() {
  const el = $("#idleTime");
  const { minutes } = idleReward(s);
  if (el)
    el.textContent =
      minutes === 480
        ? "Сундук полон"
        : [
            Math.floor(minutes / 60),
            minutes % 60,
            Math.max(0, Math.floor((Date.now() - s.idle) / 1000) % 60),
          ]
            .map((n) => String(n).padStart(2, "0"))
            .join(":");
  if ($("#income")) $("#income").innerHTML = income();
}
function modal(title, html, back = "", wide = false) {
  dialog.className = wide ? "wide" : "";
  dialog.innerHTML = `<div class="modalHead">${back ? tiny(back, "chevron-left", "Назад") : ""}<h2 id="modalTitle">${title}</h2>${tiny("close", "x", "Закрыть")}</div><div class="body">${html}</div>`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function income() {
  const { minutes, gold, xp, metal } = idleReward(s);
  return `<p>${minutes} из 480 минут · ${goldPerMinute(s)} золота в минуту</p><h3>${coin} ${gold} &nbsp; +${xp} опыта ${metal ? " · +" + metal + " металла" : ""}</h3>${button("collect", minutes ? "Забрать" : "Доход через минуту", "primary", minutes ? "" : "disabled")}`;
}
function idle() {
  modal(
    "Награда AFK",
    `<div class="center">${painted(6)}<p>Пока вас нет, отряд собирает золото и опыт. Забирайте добычу каждые 8 часов.</p><div id="income">${income()}</div>${button("north", dutyLabel(), "line")}</div>`,
  );
}
function hero() {
  const a = stats(s);
  const slots = s.bag.equipped.map((it, i) =>
    button(
      it ? "worn:" + i : "bag",
      it ? art(it) : art({ set: 0, type: i }),
      "slot " + (it ? "" : "empty"),
      (it ? color(it) : "") +
        ' title="' +
        itemTypes[i].name +
        '" aria-label="' +
        itemTypes[i].name +
        '"',
    ),
  );
  modal(
    "Герой",
    `<div class="character">
 <div class="doll ${s.profile.gender}"><div>${slots.slice(0, 5).join("")}</div><div>${slots.slice(5).join("")}${tiny("settings", "settings", "Настройки")}</div></div>
 <div class="sheet"><h3>${esc(s.profile.nickname)}</h3>
 ${xpBar()}<div class="power">${icon("zap")} Мощь · ${num(a.power)}</div>
 <div class="stats">${["Урон", "Здоровье", "Шанс крита", "Поглощение", ...itemStatNames].map((k, i) => `<span>${k}<b>${[a.attack, a.health, Math.round(a.crit * 100) + "%", Math.round(a.block * 100) + "%", ...a.attributes][i]}</b></span>`).join("")}</div>
 ${button("mastery", icon("sparkles") + "Мастерство · " + unspent(s), "line primary")}
 <div class="actions">${button("bag", icon("backpack") + "Рюкзак")}${button("album", "Оружейная")}</div></div></div>`,
    "",
    true,
  );
}
function color(it) {
  return 'style="--rarity:' + itemRarities[it.rarity].color + '"';
}
function bag() {
  const list = s.bag.items;
  modal(
    "Рюкзак",
    `<div class="row">${list.length}/25 предметов <span>${icon("anvil")} ${s.bag.metal} металла</span></div>
 ${list.length ? "" : "<p>Побеждайте в боях, чтобы получить снаряжение. При полном рюкзаке новая добыча автоматически разбирается.</p>"}
 <div class="actions">${button("album", "Коллекция · " + s.collection.length + "/72")}${button("filters", "Фильтр" + (s.filter ? " ✓" : ""))}</div><div class="grid">${Array.from(
   { length: 25 },
   (_, i) => {
     const it = list[i],
       old = it && s.bag.equipped[it.type];
     return it
       ? button(
           "item:" + i,
           art(it) +
             (it.pinned
               ? icon("lock-keyhole")
               : !old || totalItemStats(it) > totalItemStats(old)
                 ? icon("chevrons-up")
                 : ""),
           "slot",
           color(it) + ' aria-label="' + itemName(it) + '"',
         )
       : '<div class="slot"></div>';
   },
 ).join("")}</div>
 <div class="actions">${button("best", "Надеть лучшее", "primary", list.length ? "" : "disabled")}${button("scrap", "Разобрать всё", "", list.length ? "" : "disabled")}</div>
 ${button("forge", icon("anvil") + "Кузница • ур. " + s.forge, "line")}`,
    "hero",
  );
}
function item(i, worn) {
  const it = (worn ? s.bag.equipped : s.bag.items)[i],
    old = s.bag.equipped[it.type];
  modal(
    itemName(it),
    `<div class="center" ${color(it)}>${art(it)}<h3 style="color:var(--rarity)">${itemRarities[it.rarity].name}</h3></div>
 <div class="stats">${it.rolls
   .map((v, j) => {
     const n = itemStatValue(it, v),
       diff = old && !worn ? n - itemStatValue(old, old.rolls[j]) : 0;
     return `<span>${itemStatNames[j]}<b>${n} ${diff ? '<small style="color:' + (diff > 0 ? "#99dfa0" : "#ff967c") + '">' + (diff > 0 ? "+" : "") + diff + "</small>" : ""}</b></span>`;
   })
   .join(
     "",
   )}</div><div class="actions">${worn ? button("remove:" + i, "Снять", "primary") : button("equip:" + i, "Надеть", "primary") + (it.pinned ? "" : button("destroy:" + i, "Разобрать +" + metalValue(it) + " " + icon("anvil")))}</div>${worn ? "" : button("pin:" + i, icon("lock-keyhole") + (it.pinned ? "Снять защиту" : "Защитить от разбора"), "line")}`,
    worn ? "hero" : "bag",
  );
}
function equip(it) {
  const old = s.bag.equipped[it.type];
  const index = s.bag.items.indexOf(it);
  if (index < 0) return;
  s.bag.items.splice(index, 1, ...(old ? [old] : []));
  s.bag.equipped[it.type] = it;
}
function forge() {
  const cost = 25 * (1 + s.forge);
  modal(
    "Кузница",
    `<div class="center">${icon("anvil")}<h3>Закалка • ур. ${s.forge}</h3><p>Каждый уровень навсегда добавляет 5 к урону и 12 к здоровью до учёта умений.</p><p>Металл в запасе • ${s.bag.metal}</p>${button("upgrade", "Улучшить за " + cost + icon("anvil"), "primary")}</div>`,
    "bag",
  );
}
function skills() {
  modal(
    "Умения",
    button(
      "mastery",
      icon("sparkles") + "Очки мастерства · " + unspent(s),
      "line",
    ) +
      `<p>Золото в запасе • ${num(s.gold)}</p>` +
      talents
        .map(
          ([k, t, d, b], i) =>
            `<div class="row">${icon(k)}<div><b>${t} · ${s.skills[i]}</b><p>${d} +${b} за уровень</p></div>${button("learn:" + i, coin + num(50 * (s.skills[i] + 1)))}</div>`,
        )
        .join("") +
      "<p>В бою нажмите «Раскол», когда клинок зарядится. Круговая защита снижает следующий удар врага на 80% и восстанавливает 12% здоровья.</p>",
  );
}
function arena() {
  const next = s.arena + 1;
  modal(
    "Арена",
    `<div class="banner" style="${zone(3)}"></div><h3>${icon("trophy")} ${ranks[s.arena - 1] || "Без ранга"} · ${s.arena}/8</h3>` +
      (next > 8
        ? "<p>Вы победили всех восьмерых бойцов и стали чемпионом арены.</p>"
        : `<p>Дуэль с бойцом арены за ранг «${ranks[next - 1]}». Соперник управляется игрой.</p>${enemyRow(opponent(0, next))}<p>Награда • ${coin} ${next * 120} &nbsp; ${gem} 10 &nbsp; +${battleXP(s, 0, next)} опыта</p>${button("duel", "Вызвать на поединок", "primary")}`),
    "realm",
  );
}
function tasks() {
  modal(
    "Задания",
    `<div class="row">${icon("users-round")}<div>Гильдия странников · ${s.guild}/5<p>+1 золото в минуту за уровень</p></div>${s.guild < 5 ? button("guild", gem + "15") : "Макс."}</div>` +
      quests()
        .map(
          ([name, desc, v, n, g, d], i) =>
            `<div class="row"><div><b>${name}</b><p>${desc} · ${Math.min(v, n)}/${n}</p>${coin} ${g} &nbsp; ${gem} ${d}</div>${s.claimed.includes(i) ? icon("check") : button("claim:" + i, "Забрать", "", v < n ? "disabled" : "")}</div>`,
        )
        .join(""),
  );
}
function settings() {
  modal(
    "Настройки",
    `<form id="profileForm"><label>Имя героя<input required name="nickname" maxlength="24" value="${esc(s.profile.nickname)}"></label><label>Портрет<select name="gender"><option value="male">Странник</option><option value="female" ${s.profile.gender === "female" ? "selected" : ""}>Странница</option></select></label>
 <p>${s.renamed ? "Смена имени стоит 25 алмазов, портрета — 10." : "Первая настройка героя бесплатна."} В наличии ${s.profile.diamonds} ${gem}</p><button class="primary">Сохранить</button></form>
 <div class="row">Звуковые эффекты ${button("sound", s.sound ? "Вкл" : "Выкл")}</div>
 <p>${unsaved ? "Хранилище недоступно!" : "Игра сохраняется в этом браузере."}</p><div class="actions">${button("download", "Скачать прогресс")}${button("upload", "Загрузить файл")}</div><input hidden type="file" id="loadFile" accept=".json,application/json">${button("help", "Как играть", "line")}`,
  );
}
function trait(e) {
  const [name, desc] = traits[e.id];
  return (
    "<details><summary>" + name + "</summary><p>" + desc + "</p></details>"
  );
}
function enemyRow(e) {
  return `<div class="row"><div class="foe" style="${mob(e.id)}"></div><div><h3>${e.name}</h3>${icon("heart")} ${e.health} &nbsp; ${icon("sword")} ${e.attack}</div></div>${trait(e)}`;
}
function help() {
  modal(
    "Как играть",
    `<h3>Три осколка короны</h3><p>Победите девять врагов в каждой главе. За новых врагов начисляется полный опыт, за повторный бой — 34%. Боссы дают на 60% больше. Каждые три уровня открывают очко мастерства в меню героя.</p><h3>Тактика</h3><p>Обычные удары автоматические. Ручной «Раскол» добавляет 50% базового урона. Заряжайте «Раскол» и защищайтесь от мощных ударов с красной отметкой. Включите «Авто», чтобы герой сам применял умения и переходил к следующему бою до поражения или конца главы.</p><h3>Развитие</h3><p>Усиливайте героя в рюкзаке, кузнице и меню умений. При полном рюкзаке новая добыча превращается в металл. После трёх глав начнётся новый круг с более сильными противниками.</p>`,
  );
}
function node(i) {
  const n = currentStage() + i;
  if (n > s.stage) return notify("Сначала пройдите предыдущие этапы");
  modal(
    "Этап " + (selected + 1) + "–" + (i + 1),
    enemyRow(opponent(n, 0)) +
      `<p>Награда • ${battleXP(s, n)} опыта и предмет</p>${button("start:" + n, icon("swords") + "В бой", "primary")}`,
  );
}
function start(n, arena = 0, trip = null) {
  dialog.close();
  clearTimeout(repeatTimer);
  const e = trip ? encounter(trip, trip.path) : opponent(n, arena),
    a = trip ? journeyStats(trip) : stats(s);
  fight = {
    n,
    arena,
    e,
    a,
    trip,
    hp: trip ? Math.ceil((a.health * trip.vitality) / 1000) : a.health,
    enemy: e.health,
    poison: 0, regen: 0, chain: 0,
    used: new Set(), barrier: 0, burn: 0, freeze: 0,
    turn: 0,
    charge: 1,
    guard: 0,
    shield: false,
    paused: document.hidden,
    done: false,
  };
  command(fight);
  document.body.classList.add("fighting");
  $("#sky").className =
    "world w" +
    (trip ? Math.floor(e.id / 3) : arena ? 3 : Math.floor(n / 9) % 3);
  stage.innerHTML = `<section class="battle">
 <div class="row">${tiny("leave", "x", "Отступить")}<strong>${trip ? stops[trip.step] : arena ? "Арена" : chapters[Math.floor(n / 9) % 3].name + " · " + ((n % 9) + 1) + "/9"}</strong>${tiny("pause", "pause", "Пауза")}</div>
 <div class="duel">
 ${[s.profile.nickname, e.name].map((name, i) => `<div class="fighter" id="f${i}"><div class="photo ${i ? "foe" : ""}" style="${i ? mob(e.id) : "background-image:url(" + portrait() + ")"}"></div><h3>${esc(name)}</h3><div class="meter"><i></i><b></b></div></div>`).join('<span class="vs">' + icon("swords") + "</span>")}
 </div><div class="intent"></div><div class="trait">${traits[e.id][0]} · ${traits[e.id][1]}</div><div id="combatLog" role="status"></div>
 ${s.company.team.length ? `<div class="effects" role="status"></div><div class="hand">${hand()}</div>` : ""}
 <div class="controls">${button("speed", s.speed + "×")}${button("strike", icon("sword") + "Раскол", "primary")}${button("guard", icon("shield") + "Защита")}${button("auto", "Авто")}</div></section>`;
  renderFight("Бой начался");
  schedule();
}
function schedule() {
  clearInterval(loop);
  if (!fight.paused && !fight.done) loop = setInterval(tick, 1050 / s.speed);
}
function renderFight(msg) {
  const f = fight;
  renderHand(f);
  [f.hp, f.enemy].forEach((value, i) => {
    const max = i ? f.e.health : f.a.health;
    $("#f" + i + " .meter i").style.width = (100 * value) / max + "%";
    $("#f" + i + " .meter b").textContent = value + " / " + max;
  });
  const heavy = f.turn % 4 === 3;
  $("#f1").classList.toggle("heavy", heavy);
  $(".intent").innerHTML =
    "<span>Ход " +
    (f.turn + 1) +
    '</span><span class="tell">' +
    [0, 1, 2, 3]
      .map(
        (i) =>
          '<b class="' +
          (i === f.turn % 4 ? "current" : "") +
          '">' +
          icon(i === 3 ? "flame" : "sword") +
          "</b>",
      )
      .join("") +
    "</span><span>" +
    (f.shield
      ? "Щит поднят"
      : heavy
        ? "Угроза!"
        : "До усил. · " + (3 - (f.turn % 4))) +
    "</span>";
  $(".intent").classList.toggle("danger", heavy && !f.shield);
  $("#f0").classList.toggle("guarded", f.shield);

  $("#combatLog").innerHTML = f.paused
    ? "Пауза"
    : msg + (heavy ? "<strong>Следующий удар усилен!</strong>" : "");
  for (const [key, text, cd] of [
    ["strike", "Раскол", f.charge],
    ["guard", "Защита", f.guard],
  ]) {
    const el = $("[data-a=" + key + "]");
    el.disabled = cd > 0 || f.paused;
    el.innerHTML =
      icon(key === "guard" ? "shield" : "sword") +
      text +
      (cd ? " · " + cd : "");
  }
  $("[data-a=auto]").classList.toggle("on", s.auto);
  $("[data-a=pause]").innerHTML = icon(f.paused ? "play" : "pause");
  $("[data-a=speed]").textContent = s.speed + "×";
}
function hit(i, n, critical = false) {
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const target = $("#f" + i + " .photo");
    target.animate(
      [
        {
          filter: "brightness(1.7)",
          transform: "translateX(" + (i ? 4 : -4) + "px)",
        },
        { filter: "none", transform: "none" },
      ],
      { duration: 240 },
    );
    const flash = document.createElement("i");
    flash.className = i === 0 && fight.shield ? "ward" : "slash";
    target.append(flash);
    setTimeout(() => flash.remove(), 400);
  }
  const el = document.createElement("span");
  el.className = "damage";
  el.textContent = "−" + n + (critical ? "!" : "");
  $("#f" + i).append(el);
  setTimeout(() => el.remove(), 770);
}
function special(manual = false) {
  const f = fight;
  f.charge = 3;
  const dmg = Math.ceil(
    f.a.attack * (2 + (manual ? 0.5 : 0) + s.skills[2] * 0.25),
  );
  f.enemy = Math.max(0, f.enemy - dmg);
  hit(1, dmg, true);
  sound(210, 0.32, "triangle");
  if (!f.enemy) finish(true);
  else renderFight("Раскол • " + dmg + " урона");
}
function guard() {
  const f = fight;
  f.guard = 4;
  f.shield = true;
  f.hp = Math.min(
    f.a.health,
    f.hp + Math.ceil(f.a.health * (f.e.id === 13 ? 0.06 : 0.12)),
  );
  renderFight("Щит поднят");
}
function tick() {
  const f = fight;
  if (!f || f.paused || f.done) return;
  const heavy = f.turn % 4 === 3;
  f.cast = "";
  if (s.auto) autoPlay(f,heavy);
  if (f.done) return;
  if (s.auto && !f.charge) special();
  if (f.done) return;
  const cancelled = f.freeze > 0 || f.reflect || f.parry;
  if (s.auto && !f.guard && heavy && !cancelled) guard();
  const crit = f.e.id !== 17 && (f.mark || Math.random() < f.a.crit),
    dmg = Math.ceil(
      f.a.attack *
        (crit ? 2 : 1) *
        (f.e.id === 11 && f.turn < 2
          ? 0.5
          : f.e.id === 14
            ? 0.8
            : f.e.id === 3
              ? 0.7
              : 1),
    );
  f.mark = false;
  const fire = f.burn ? Math.ceil(f.a.attack * .7) : 0;
  const venom = f.poison ? Math.ceil(f.a.attack*55/100) : 0;
  if (f.burn) f.burn--;
  if (f.poison) f.poison--;
  if (f.regen) {
    f.regen--;
    const total = f.hp + Math.ceil(f.a.health*.1);
    f.barrier += Math.max(0,total-f.a.health);
    f.hp = Math.min(total,f.a.health);
  }
  f.enemy = Math.max(0, f.enemy - dmg - fire - venom);
  hit(1, dmg + fire + venom, crit);
  sound(95, 0.15, "triangle");
  if (!f.enemy) return finish(true);
  let multiplier = heavy ? 2.3 : 1;
  let armor = f.a.block;
  const id = f.e.id;
  if (id === 9 && f.turn === 1) multiplier *= 2;
  if (id === 10 && f.turn % 3 === 2) armor = 0;
  if (id === 12 && f.enemy < f.e.health / 2) multiplier *= 1.35;
  if (id === 15 && f.turn % 3 === 2) multiplier *= 1.5;
  if (id === 16 && heavy && !f.shield && !cancelled) f.charge++;
  if (id === 0 && f.hp < f.a.health / 2) multiplier *= 1.25;
  if ((id === 1 || id === 6) && f.turn === 0) multiplier = 2;
  if (id === 4) multiplier *= 1 + 0.05 * f.turn;
  if (id === 5 && heavy) {
    multiplier = 3;
    armor = 0;
  }
  if (id === 8 && f.enemy < f.e.health / 2) multiplier *= 1.4;
  if (heavy && !f.shield && !cancelled) {
    if (id === 2 && !venom)
      f.enemy = Math.min(f.e.health, f.enemy + Math.ceil(0.07 * f.e.health));
    if (id === 7) f.charge += 2;
  }
  let taken = Math.ceil(f.e.attack * multiplier * (1 - armor) * (f.shield ? 0.2 : 1));
  if (f.freeze) {
    f.freeze--;
    taken = 0;
    f.cast = "Удар заморожен";
  } else if (f.parry) {
    f.parry=false;
    taken=0;
    const riposte=Math.ceil(f.a.attack*(heavy?3:1.2));
    f.enemy=Math.max(0,f.enemy-riposte);
    if(awakened(10)) f.mark=true;
    hit(1,riposte,true);
    f.cast="Парирование · "+riposte;
    if(!f.enemy) return finish(true);
  } else if (f.reflect) {
    f.reflect = false;
    taken = 0;
    const reflected = Math.ceil(f.e.attack * multiplier);
    f.enemy = Math.max(0,f.enemy-reflected);
    hit(1,reflected,true);
    f.cast = "Отражено · " + reflected;
    if (!f.enemy) return finish(true);
  }
  if (taken && f.chain) {
    f.chain--;
    taken=Math.ceil(taken/2);
  }
  const absorbed = Math.min(taken,f.barrier);
  f.barrier -= absorbed;
  taken -= absorbed;
  f.hp = Math.max(0, f.hp - taken);
  if (taken) hit(0, taken);
  if (!f.hp && f.vow) {
    f.vow = false;
    f.hp = Math.ceil(f.a.health / 4);
    if (awakened(7)) {
      f.used = new Set([7]);
      f.echo=null;
    }
    f.cast = "Аурия · Возвращение к жизни";
  }
  f.shield = false;
  f.turn++;
  f.guard = Math.max(0, f.guard - 1);
  f.charge = Math.max(0, f.charge - 1);
  if (!f.hp) return finish(false);
  renderFight(
    (crit ? "Критический удар! " : "Урон ") + (dmg+fire+venom) + " · Получено " + taken,
  );
}
function finish(win) {
  const f = fight;
  if (f.done) return;
  clearInterval(loop);
  f.done = true;
  if (win) earnBond(s.company.team,1);
  if (win && !f.arena) s.kills[f.e.id]++;
  if (f.trip) return finishJourney(f, win);
  const fresh = f.n === s.stage && !f.arena;
  const unlocked = win && fresh && outposts.find(o => o.stage === s.stage + 1);
  const end = fresh && f.n % 9 === 8;
  const reward = win ? victory(s, f.n, f.arena) : null;
  save();
  header();
  sound(win ? 680 : 120, 0.65);
  const again = win ? (f.arena ? "arena" : fresh ? "next" : "home") : "retry";
  const chain = s.auto && win && fresh && !end;
  stage.innerHTML = `<section class="result center">
 <div class="eyebrow">${f.e.name}</div>
 <h2>${win ? (end ? (s.stage % 27 ? "Глава пройдена" : "Корона собрана") : "Победа") : "Поражение"}</h2>
 ${
   win
     ? `<h3>${coin} ${reward.gold} &nbsp; +${reward.xp} опыта ${reward.diamonds ? gem + " " + reward.diamonds : ""}</h3>
 ${reward.item ? `<div class="drop" ${color(reward.item)}>${art(reward.item)} ${itemName(reward.item)} · ${itemRarities[reward.item.rarity].name}</div>` : `<p>Добыча разобрана · +${reward.metal} металла</p>`}
 ${unlocked ? "<p>Северный тракт · открыто место «" + unlocked.name + "»</p>" : ""}
 ${reward.seals ? "<h3>+1 печать призыва</h3>" : ""}
 ${reward.discovered ? "<p>Новая запись в оружейной</p>" : ""}
 ${reward.levels ? "<h3>Новый уровень · " + s.level + "</h3>" : ""}${xpBar()}
 <p>${end ? (s.stage % 27 ? "Осколок короны получен. Открыта следующая глава!" : "Корона восстановлена. Впереди новый круг испытаний!") : ""}</p>`
     : "<p>Наденьте добычу в рюкзаке или улучшите умения. За поражение вы ничего не теряете.</p>"
 }
 ${button(again, win ? (chain ? "Далее через 3 с" : f.arena ? "На арену" : fresh ? "Продолжить" : "К главам") : "Ещё раз", "primary")}
 <div class="actions">${button("home", "В лагерь")}${button("resultBag", "Рюкзак")}</div></section>`;
  if (chain) repeatTimer = setTimeout(() => start(s.stage), 3000);
}
function leave() {
  clearInterval(loop);
  clearTimeout(repeatTimer);
  fight = null;
  document.body.classList.remove("fighting");
  selected = Math.floor(s.stage / 9) % 3;
  home();
}
function act(k, i) {
  if (document.body.inert) return;
  if (fight) {
    if (fight.done) {
      if (k === "next") return start(s.stage);
      if (k === "retry") return start(fight.n, fight.arena);
      leave();
      if (k === "resultBag") bag();
      if (k === "arena") arena();
      return;
    }
    if (k === "leave") {
      const trip = fight.trip;
      leave();
      if (trip) journey();
      return;
    }
    if (k === "playAlly") return playAlly(i);
    if (k === "pause") fight.paused = !fight.paused;
    if (k === "auto") s.auto = !s.auto;
    if (k === "speed") s.speed = s.speed === 1 ? 2 : 1;
    if (k === "strike" && !fight.charge && !fight.paused) return special(true);
    if (k === "guard" && !fight.guard && !fight.paused) return guard();
    if (k === "pause" || k === "speed") schedule();
    renderFight("Бой продолжается");
    save();
    return;
  }
  const actions = {
    realm, hunts: huntBoard, track, bolt, abandon, badges, badge,
    company, summon, batch, school, inspectAlly, swap, lead, squads, storeTeam, recall,
    tourney, enterMatch, chooseUnit, challenge, retireMatch,
    north, rebuild, assign,
    map: worldMap,
    journal,
    mastery,
    invest,
    respec: () => {
      s.mastery = [0, 0, 0];
      update(mastery);
    },
    album,
    craft,
    pattern,
    pin,
    filters,
    filter: (i) => {
      s.filter = i;
      update(bag);
    },
    journey,
    begin: beginJourney,
    bless,
    bank,
    route: march,
    march: () => march(),
    download: downloadSave,
    upload: () => $("#loadFile").click(),
    restore: () => {
      if (!incoming) return;
      Object.assign(s, incoming);
      incoming = null;
      dialog.close();
      save();
      leave();
    },
    hero,
    bag,
    arena,
    skills,
    settings,
    quests: tasks,
    idle,
    forge,
    help,
    node,
    item,
    worn: (i) => item(i, true),
    close: () => dialog.close(),
    home: () => {
      dialog.close();
      leave();
    },
    select: (i) => {
      dialog.close();
      selected = i;
      home();
    },
    return: leave,
    battle: () => start(Math.min(s.stage, currentStage() + 8)),
    start: (i) => start(i),
    duel: () => start(0, s.arena + 1),
    story: () =>
      modal(
        chapters[selected].name,
        "<p>" +
          chapters[selected].lore +
          "</p>" +
          button("help", "Как играть", "line"),
      ),
    sound: () => {
      s.sound = !s.sound;
      save();
      header();
      if (dialog.open) settings();
    },
    collect: () => {
      const reward = collectIdle(s);
      if (!reward.minutes) return;
      dialog.close();
      notify(receipt(reward));
      update(home);
    },
    equip: (i) => {
      equip(s.bag.items[i]);
      update(bag);
    },
    remove: (i) => {
      if (s.bag.items.length >= 25) return warn("Освободите место в рюкзаке");
      s.bag.items.push(s.bag.equipped[i]);
      s.bag.equipped[i] = null;
      update(hero);
    },
    best: () => {
      for (const it of [...s.bag.items]) {
        const old = s.bag.equipped[it.type];
        if (!old || totalItemStats(it) > totalItemStats(old)) equip(it);
      }
      update(hero);
    },
    destroy: (i) => {
      if (s.bag.items[i].pinned) return;
      s.bag.metal += metalValue(s.bag.items.splice(i, 1)[0]);
      update(bag);
    },
    scrap: () =>
      modal(
        "Разобрать всё?",
        `<p>Все незащищённые предметы (${s.bag.items.filter((it) => !it.pinned).length}) превратятся в металл. Надетые вещи останутся.</p>${button("confirmScrap", "Получить " + s.bag.items.filter((it) => !it.pinned).reduce((v, it) => v + metalValue(it), 0) + " металла", "primary")}`,
        "bag",
      ),
    confirmScrap: () => {
      for (const it of s.bag.items)
        if (!it.pinned) s.bag.metal += metalValue(it);
      s.bag.items = s.bag.items.filter((it) => it.pinned);
      update(bag);
    },
    upgrade: () => {
      const cost = 25 * (1 + s.forge);
      if (s.bag.metal < cost)
        return warn("Не хватает металла. Разберите лишние предметы.");
      s.bag.metal -= cost;
      s.forge++;
      update(forge);
    },
    learn: (i) => {
      const cost = 50 * (1 + s.skills[i]);
      if (s.gold < cost) return warn("Не хватает золота");
      s.gold -= cost;
      s.skills[i]++;
      update(skills);
    },
    claim: (i) => {
      const [, , v, n, g, d] = quests()[i];
      if (v < n || s.claimed.includes(i)) return;
      s.claimed.push(i);
      s.gold += g;
      s.profile.diamonds += d;
      update(tasks);
    },
    guild: () => {
      if (s.profile.diamonds < 15) return warn("Нужно 15 алмазов");
      if (s.guild < 5) {
        const reward = collectIdle(s);
        s.guild++;
        s.profile.diamonds -= 15;
        update(tasks);
        if (reward.minutes) notify(receipt(reward));
      }
    },
  };
  actions[k]?.(i);
}
function update(view) {
  save();
  header();
  view();
}
function warn(msg) {
  let el = $("#warning");
  if (!el) {
    el = document.createElement("p");
    el.id = "warning";
    el.role = "alert";
    $(".body").prepend(el);
  }
  el.textContent = msg;
  dialog.scrollTop = 0;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a]");
  if (!b) return;
  const [k, i] = b.dataset.a.split(":");
  act(k, Number(i));
  sound();
});
dialog.addEventListener("click", (e) => {
  if (
    e.target === dialog &&
    (e.clientX < dialog.getBoundingClientRect().left ||
      e.clientX > dialog.getBoundingClientRect().right ||
      e.clientY < dialog.getBoundingClientRect().top ||
      e.clientY > dialog.getBoundingClientRect().bottom)
  )
    dialog.close();
});
dialog.addEventListener("submit", (e) => {
  e.preventDefault();
  const data = new FormData(e.target),
    nickname = data.get("nickname").trim(),
    gender = data.get("gender");
  if (!nickname) return warn("Введите имя героя");
  const price =
    (nickname !== s.profile.nickname ? 25 : 0) +
    (gender !== s.profile.gender ? 10 : 0);
  if (s.renamed && price > s.profile.diamonds)
    return warn("Не хватает алмазов");
  if (s.renamed) s.profile.diamonds -= price;
  if (price) s.renamed = true;
  Object.assign(s.profile, { nickname, gender });
  dialog.close();
  update(home);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && fight && !fight.done && !fight.paused) act("pause");
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && fight && !fight.done) act("pause");
});
$("#sparks").innerHTML = Array.from(
  { length: 34 },
  () =>
    `<i style="left:${Math.random() * 100}%;bottom:${Math.random() * 60}%;animation-delay:-${Math.random() * 10}s"></i>`,
).join("");
save();
home();
setInterval(clock, 1000);
let incoming;
function downloadSave() {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(s)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "Goafk-" + s.level + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
dialog.addEventListener("change", async (e) => {
  if (e.target.id !== "loadFile") return;
  const file = e.target.files[0];
  if (!file) return;
  try {
    if (file.size > 100000) throw new Error();
    const state = parseSave(await file.text());
    if (!dialog.open || !e.target.isConnected) return;
    incoming = state;
    modal(
      "Заменить прогресс?",
      `<p>Герой из файла • ${esc(state.profile.nickname)}, уровень ${state.level}.</p><p>Текущее сохранение будет заменено. Сначала можно скачать его копию.</p><div class="actions">${button("download", "Скачать копию")}${button("restore", "Заменить", "primary")}</div>`,
      "settings",
    );
  } catch {
    e.target.value = "";
    warn("Не удалось прочитать сохранение Goafk.");
  }
});
