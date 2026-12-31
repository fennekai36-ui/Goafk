const outposts = [
  {
    name: "Ольховая мельница", tab: "Мельница", stage: 0,
    bonus: n => "+" + n * 4 + "% здоровья",
    rate: n => "+" + n * 6 * (20+s.chest.level) + " золота/ч",
    works: ["Запруда", "Водяное колесо", "Жернова", "Зернохранилище", "Пекарня"],
    story: [
      "Весной река размыла запруду. Мельник Мирон один таскает камни к пролому.",
      "Вода вернулась в русло. Из-под моста вытащили колесо. Две дубовые лопасти придётся заменить.",
      "К рассвету вал впервые провернулся. Мирон просит насечь борозды на гладком камне.",
      "Первую муку увезли в лагерь. Остатки ржи мокнут под брезентом у переправы.",
      "В амбаре сухо. Осталось сложить печь, чтобы дозорные брали в дорогу сухари.",
      "Ещё до рассвета на мосту пахнет тёплым хлебом. Мирон оставляет первую буханку у ворот для ночной смены.",
    ],
  },
  {
    name: "Чёрная жила", tab: "Рудник", stage: 3,
    bonus: n => "+" + n * 3 + "% урона",
    rate: n => "+" + n * 6 + " металла/ч",
    works: ["Крепи", "Подъёмник", "Водоотлив", "Плавильня", "Кузнечный молот"],
    story: [
      "Сквозь осыпь тянет холодом. Рудознатец Вера нашла проход к старым выработкам. Свод едва держится.",
      "За новыми стойками виден отвесный ствол. На барабане остался обрывок пенькового каната.",
      "Вера спустилась на нижний ярус. Самая богатая жила уходит под воду.",
      "Насосы обнажили целую стену железняка. Возить сырую руду через горы слишком дорого.",
      "У горна выстроилась очередь. На проковку одной крицы вручную уходит целая смена.",
      "Теперь удары молота слышны за перевалом. Из первой полосы железа Вера велела выковать скобы для моста.",
    ],
  },
  {
    name: "Волчий перевал", tab: "Башня", stage: 9,
    bonus: n => "+" + n + " п. п. к криту, избыток — в урон",
    rate: n => "+" + n * 3 * (20+s.chest.level) + " опыта/ч",
    works: ["Лестница", "Жаровня", "Караульня", "Сигнальные зеркала", "Цепь маяков"],
    story: [
      "На перевале пропал обоз. С верхней площадки видно обе долины, но лёд выломал ступени.",
      "Внизу мерцают три фонаря. Возчики ждут сигнала, с какой стороны обходить карниз.",
      "Обоз дошёл до ворот. Ночью стража греется у сигнального огня и слепнет от его света.",
      "Под крышей караульни отогрелся старый связист. Днём он предлагает подавать знаки солнечным лучом.",
      "Соседняя вершина ответила двумя вспышками. По ночам дальние заставы всё ещё отрезаны.",
      "Один за другим до самого горизонта загораются огни. Дозорные успевают предупредить долину о лавине за час до её схода.",
    ],
  },
];

function dutyLabel() {
  const { ranks, duty } = s.north;
  return ranks[duty] ? outposts[duty].tab + " · " + outposts[duty].rate(ranks[duty]) : "Северный тракт";
}


function receipt(r) {
  return `Добыча AFK · ${r.rare.books?"Учебник ×"+r.rare.books+" · ":""}${r.rare.dust?"Пыль ×"+r.rare.dust+" · ":""}${r.jewels.drops.length?"Камни ×"+r.jewels.drops.length+" · ":""}${r.seals ? "+" + r.seals + " печ. · "+talentBooks[r.studyPath]+" ×"+r.seals+" · " : ""}${r.gold} золота, ${r.xp} опыта` + (r.metal ? `, ${r.metal} металла` : "");
}

function project(i) {
  const site = outposts[i], rank = s.north.ranks[i];
  const gold = (80 + i * 120) * (rank + 1) ** 2;
  const metal = (rank + i) * (rank + 1) * 5;
  const locked = s.stage < site.stage;
  return { site, rank, gold, metal, locked, ready: !locked && s.gold >= gold && s.bag.metal >= metal };
}

function north(i) {
  if (!outposts[i]) i = s.north.duty;
  const { site, rank, gold, metal, locked, ready } = project(i);
  const active = rank && s.north.duty === i;
  const tabs = outposts.map((o, j) => button("north:" + j, o.tab + "<small>" +
    (s.stage < o.stage ? "Этап 1–" + o.stage : (s.north.duty === j && s.north.ranks[j] ? "Дозор · " : "") + s.north.ranks[j] + " ур.") + "</small>",
    "", 'aria-pressed="' + (i === j) + '"')).join("");
  const price = `${coin} ${num(gold)}${metal ? " · " + metal + " металла" : ""}`;
  modal("Северный тракт", `<section class="north">
    <div class="northTabs">${tabs}</div>
    <div class="northView" style="--pos:${i * 50}%"><h3>${site.name}</h3></div>
    <p>${site.story[Math.min(rank,5)]}</p>
    ${locked ? `<h3>Пройдите этап 1–${site.stage}</h3><p>Первое улучшение даст ${site.bonus(1)} и откроет дозор · ${site.rate(1)}</p>` : `
    <div class="northStats"><b>${rank ? site.bonus(rank) : "Без усиления"}</b> ${" → " + site.bonus(rank + 1)}</div>
    <div class="row"><strong>${site.works[rank%5]}</strong><span>${price}</span></div>
    ${button("rebuild:" + i, ready ? (rank ? "Улучшить" : "Восстановить") : "Не хватает ресурсов", "primary", ready ? "" : "disabled")}
    <small>В запасе · ${num(s.gold)} золота · ${num(s.bag.metal)} металла</small>
    ${rank ? button("assign:" + i, (active ? "Дозор здесь" : "Отправить дозор") + " · " + site.rate(rank), "", active ? "disabled" : "") : "<p>Дозор после постройки · " + site.rate(1) + "</p>"}`}
    <small>Усиления всех построек действуют вместе. Дозор приносит добычу AFK в одном месте. При смене дозора или его улучшении сундук собирается автоматически.</small>
    </section>`, "realm", true);
}

function changeDuty(i, build) {
  if (!outposts[i]) return;
  const { rank, ready, gold, metal } = project(i);
  const n = s.north;
  if (build ? !ready : !rank || n.duty === i) return;
  const first = !n.ranks.some(Boolean);
  const reward = (first || !build || n.duty === i) && collectIdle(s);
  if (build) {
    s.gold -= gold;
    s.bag.metal -= metal;
    n.ranks[i]++;
  }
  if (first || !build) n.duty = i;
  save();
  home();
  north(i);
  if (reward.minutes) notify(receipt(reward));
}
const rebuild = i => changeDuty(i, true);
const assign = i => changeDuty(i, false);
