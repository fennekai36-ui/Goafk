// A route is committed before combat, so reopening a save cannot change the enemy.
const stops = ["Зелёные врата", "Город солнца", "Сумеречная крепость"];
const blessings = [
  ["heart", "Живая вода", "Восстановить 45% здоровья"],
  ["sword", "Клинок рассвета", "Увеличить урон на 30%"],
  ["shield", "Печать стража", "Снизить входящий урон на 25%"],
];
function beginJourney() {
  if (s.trip) return journey();
  s.trip = {
    step: 0,
    seed: Math.floor(Math.random() * 9),
    level: s.level,
    vitality: 1000,
    risks: 0,
    choices: [],
    path: null,
  };
  save();
  journey();
}
function journeyStats(t) {
  const a = stats(s);
  for (const choice of t.choices) {
    if (choice === 1) a.attack = Math.round(a.attack * 1.3);
    if (choice === 2) a.block = 1 - (1 - a.block) * 0.75;
  }
  return a;
}
function encounter(t, path) {
  const boss = t.step === 2;
  const region = (t.seed + t.step + path) % 3;
  const id =
    region * 3 + (boss ? 2 : (Math.floor(t.seed / 3) + t.step + path) % 2);
  const tier = t.level - 1;
  const health = Math.round(
    (19 + tier * 6.4) * [6, 8, 11][t.step] * (path ? 1.27 : 1),
  );
  const attack = Math.round(
    (160 + tier * 34) * [0.065, 0.078, 0.093][t.step] * (path ? 1.25 : 1),
  );
  return { id, boss, health, attack, name: chapters[region].mobs[id % 3] };
}
function haul(t) {
  return {
    gold: (40 + t.level * 3) * (t.step + t.risks),
    metal: 25 * (t.step + t.risks * 2),
    diamonds: t.step === 3 ? 5 + 3 * t.risks : 0,
  };
}
function bounty(t) {
  const b = haul(t);
  return `<span class="bounty">${coin} ${num(b.gold)} ${icon("anvil")} ${b.metal} ${b.diamonds ? gem + " " + b.diamonds : ""}</span>`;
}
function trail(t) {
  const i = t?.step || 0;
  return `<div class="trail stop${i}"><small>Переход ${i + 1} из 3</small><h3>${stops[i]}</h3><div>${stops.map((_, j) => icon(i > j ? "circle-check" : j === 2 ? "skull" : "mountain")).join("<i></i>")}</div></div>`;
}
function route(t, path) {
  const e = encounter(t, path);
  return button(
    "route:" + path,
    `<span class="foe" style="${mob(e.id)}"></span><span><b>${path ? "Опасная тропа" : "Дозорный тракт"}</b><small>${e.name} · ${traits[e.id][0]}</small><small>${icon("heart")} ${num(e.health)} &nbsp; ${icon("sword")} ${num(e.attack)}</small></span>${icon("chevron-right")}`,
    "route",
  );
}
function journey() {
  const t = s.trip;
  if (!t)
    return modal(
      "Поход",
      trail(null) +
        `<h3>За печатью стража</h3><p>За Зелёными вратами исчез королевский дозор. Пройдите через город и одолейте хозяина крепости.</p><p>Здоровье переходит из боя в бой. На привалах можно усилить героя до конца похода или уйти с добычей. При поражении потеряете только добычу похода.</p><div class="row">Походов завершено <b>${s.trips}</b></div>${button("begin", icon("compass") + "Выступить", "primary")}`,
      "realm",
    );
  const a = journeyStats(t);
  const rest = t.step > t.choices.length;
  const status = `<div class="travelStats">${icon("heart")} ${Math.ceil((t.vitality * a.health) / 1000)} / ${a.health} &nbsp; ${icon("sword")} ${a.attack} &nbsp; ${icon("shield")} ${Math.round(a.block * 100)}%</div>`;
  const camp = blessings
    .map(([k, name, desc], i) =>
      button(
        "bless:" + i,
        icon(k) + "<span>" + name + "<small>" + desc + "</small></span>",
        "route",
        !i && t.vitality === 1000 ? "disabled" : "",
      ),
    )
    .join("");
  const paths =
    t.path === null
      ? `<p>Опасная тропа даёт дополнительно ${coin} ${40 + t.level * 3} и ${icon("anvil")} 50. Если пройдёте крепость, получите ещё 3 алмаза за каждую такую тропу.</p>${route(t, 0)}${route(t, 1)}`
      : enemyRow(encounter(t, t.path)) +
        button("march", "Продолжить бой", "primary");
  modal(
    rest ? "Привал" : "Поход",
    trail(t) +
      status +
      (rest ? "<p>Выберите один дар до конца похода.</p>" + camp : paths) +
      (t.step
        ? `<div class="row">${bounty(t)}${button("bank", "Забрать и уйти")}</div>`
        : ""),
    "realm",
  );
}
function bless(i) {
  const t = s.trip;
  if (!t || t.choices.length !== t.step - 1 || !blessings[i]) return;
  if (i === 0) t.vitality = Math.min(1000, t.vitality + 450);
  t.choices.push(i);
  save();
  journey();
}
function march(path) {
  const t = s.trip;
  if (!t || t.step !== t.choices.length) return;
  if (t.path === null) {
    if (path !== 0 && path !== 1) return;
    t.path = path;
    save();
  }
  start(0, 0, t);
}
function bank() {
  const t = s.trip;
  if (!t?.step) return;
  const b = haul(t);
  s.gold += b.gold;
  s.bag.metal += b.metal;
  s.profile.diamonds += b.diamonds;
  const xp = (t.step + t.risks) * (22 + 5 * t.level);
  addXP(s, xp);
  const seal = t.step === 3 && grantSeals(s.company,1);
  if (t.step === 3) s.trips++;
  s.trip = null;
  save();
  header();
  modal(
    t.step === 3 ? "Крепость взята" : "Возвращение",
    `<div class="center"><img class="treasure" src="art/chest.svg" alt=""><h3>Получено · +${xp} опыта</h3>${bounty(t)}${seal ? "<h3>+1 печать призыва</h3>" : ""}<p>${t.step === 3 ? "Печать стража вернулась в столицу." : "Отряд вернулся с добычей."}</p>${button("close", "В лагерь", "primary")}</div>`,
  );
}
function finishJourney(f, win) {
  const t = s.trip;
  sound(win ? 680 : 120, 0.65);
  if (!win) s.trip = null;
  else {
    t.step++;
    t.risks += t.path;
    t.path = null;
    t.vitality = Math.ceil((1000 * f.hp) / f.a.health);
    s.wins++;
  }
  leave();
  if (!win) {
    save();
    return modal(
      "Поход окончен",
      "<p>Отряд отступил без добычи. Ваше снаряжение и ресурсы в лагере целы.</p>" +
        button("begin", "Новый поход", "primary"),
    );
  }
  if (t.step === 3) return bank();
  save();
  journey();
}
