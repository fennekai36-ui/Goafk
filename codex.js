function xpBar() {
  const target = needed(s.level);
  return `<div class="xpRow"><b>Уровень ${s.level}</b><span>${num(s.xp)} / ${num(target)} опыта</span></div><div class="exp"><i style="width:${(100 * s.xp) / target}%"></i></div>`;
}
function mastery() {
  const available = unspent(s);
  const branches = [
    ["sword", "Клинок", "к урону", 5],
    ["heart", "Стойкость", "к здоровью", 8],
    ["zap", "Точность", "к шансу крита", 3],
  ];
  modal(
    "Мастерство",
    xpBar() +
      `<p>Каждые три уровня дают одно очко. До следующего очка осталось ${3 - (s.level % 3)} ур.</p><h3>Свободные очки · ${available}</h3>` +
      branches
        .map(
          ([k, t, d, n], i) =>
            `<div class="row">${icon(k)}<div>${t} · ${s.mastery[i]}<p>+${n}% ${d} за очко</p></div>${button("invest:" + i, icon("plus"), "", 'aria-label="' + t + '" ' + (!available ? "disabled" : ""))}</div>`,
        )
        .join("") +
      button("respec", "Вернуть очки бесплатно", "line") +
      "<p>После 85% шанса крита избыток увеличивает критический урон.</p>",
    "hero",
  );
}
function invest(i) {
  if (unspent(s) > 0) {
    s.mastery[i]++;
    update(mastery);
  }
}
function album(index) {
  const id = Number.isInteger(index)
    ? index
    : itemSets.findLastIndex((set) => set.level <= s.level);
  const set = itemSets[id];
  const complete = found(s, id) === 9;
  modal(
    "Оружейная",
    `<div class="albumTop">${button("album:" + Math.max(0, id - 1), icon("chevron-left"), "tiny", 'aria-label="Предыдущий комплект" ' + (!id ? "disabled" : ""))}<div><small>Комплект ${id + 1} / ${itemSets.length} · Ур. ${set.level}</small><h3>${set.name}</h3></div>${button("album:" + Math.min(7, id + 1), icon("chevron-right"), "tiny", 'aria-label="Следующий комплект" ' + (id === 7 ? "disabled" : ""))}</div>
 <div class="collection">${itemTypes
   .map(({ name }, type) => {
     const key = id * 9 + type;
     return button(
       "pattern:" + key,
       art({ set: id, type }) +
         name +
         (s.collection.includes(key) ? icon("circle-check") : ""),
       "slot",
     );
   })
   .join("")}</div>
 <div class="row"><b>${complete ? "Комплект собран" : "Найдено " + found(s, id) + " / 9"}</b><span>Всего ${s.collection.length} / 72</span></div>
 <p>Каждый полный комплект навсегда даёт +4% к урону и здоровью. Сейчас +${trophies(s) * 4}%. Предметы можно разбирать. Выберите вещь, чтобы выковать её.</p>`,
    "bag",
  );
}
function pattern(key) {
  const set = Math.floor(key / 9),
    type = key % 9,
    entry = itemSets[set];
  const cost = entry.metal * 6;
  modal(
    itemName({ set, type }),
    `<div class="center">${art({ set, type })}<h3>${s.collection.includes(key) ? "В коллекции" : "Ещё не найдено"}</h3><p>Кузнец изготовит редкую вещь с четырьмя характеристиками от +${Math.ceil(1.5 * entry.base)} до +${Math.ceil(1.99 * entry.base)}. Фильтр добычи не применяется.</p><p>В запасе ${num(s.bag.metal)} металла</p>
 ${button("craft:" + key, s.level < entry.level ? "Откроется на уровне " + entry.level : "Выковать за " + num(cost) + icon("anvil"), "primary", s.level < entry.level ? "disabled" : "")}</div>`,
    "album:" + set,
  );
}
function craft(key) {
  const set = Math.floor(key / 9),
    type = key % 9,
    entry = itemSets[set];
  const cost = entry.metal * 6;
  if (s.level < entry.level) return;
  if (s.bag.items.length >= inventoryCapacity)
    return warn("Освободите место в рюкзаке.");
  if (s.bag.metal < cost)
    return warn("Не хватает металла. Разберите ненужную экипировку.");
  const it = {
    set,
    type,
    rarity: 3,
    rolls: itemStatNames.map(() => 150 + Math.floor(Math.random() * 50)),
  };
  s.bag.metal -= cost;
  s.bag.items.push(it);
  discover(s, it);
  update(() => item(s.bag.items.length - 1, false));
}
function filters() {
  modal(
    "Фильтр добычи",
    `<p>Разбирать новые предметы до выбранной редкости включительно. Улучшения по сумме характеристик сохраняются, пока есть место.</p>
 ${itemRarities.map((r, i) => button("filter:" + i, (i ? "До «" + itemRarities[i - 1].name + "»" : "Выключен") + (i === s.filter ? icon("check") : ""), i === s.filter ? "line on" : "line")).join("")}
 <p>Если рюкзак полон, любая новая добыча идёт на металл. Найденные предметы всегда попадают в коллекцию.</p>`,
    "bag",
  );
}
function pin(i) {
  const it = s.bag.items[i];
  it.pinned = !it.pinned;
  update(() => item(i, false));
}
function journal(i) {
  const ids = [0, 9, 1, 10, 11, 2].map((n) => n + (i%3) * 3);
  modal(
    "Бестиарий",
    `<div class="albumTop">${button("journal:" + ((i+24)%25), icon("chevron-left"), "tiny", 'aria-label="Назад"')}<h3>${chapters[i].name}</h3>${button("journal:" + ((i+1)%25), icon("chevron-right"), "tiny", 'aria-label="Далее"')}</div>` +
      `<div class="row"><i class="lordPic" style="--region:${atlasPos(i)}"></i><div>${chapters[i].lord}<p>${traits[campaignStage(regions[i].end-1).id][1]}</p></div></div>`+
      ids
        .map(
          (id) =>
            `<div class="row"><div class="foe" style="${mob(id)}"></div><div><b>${beasts[id]} · ${s.kills[id]}</b><p>${traits[id][1]}</p></div></div>`,
        )
        .join("") +
      "<p>Счётчик побед в кампании и походах ведётся с открытия бестиария.</p>",
    "map",
  );
}
