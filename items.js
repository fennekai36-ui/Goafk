const inventoryCapacity = 25;
const inventorySaveKey = "goafk.inventory.v1";

const itemRarities = [
  { name: "Хлам", min: 1, max: 49, chance: 5, color: "#b1a99e" },
  { name: "Обычная", min: 50, max: 99, chance: 35, color: "#eee5d6" },
  { name: "Необычная", min: 100, max: 149, chance: 30, color: "#91d18c" },
  { name: "Редкая", min: 150, max: 199, chance: 20, color: "#91baf4" },
  { name: "Эпическая", min: 200, max: 249, chance: 5, color: "#c5a0f4" },
  { name: "Легендарная", min: 250, max: 299, chance: 3, color: "#f4b46a" },
  { name: "Мифическая", min: 300, max: 349, chance: 1.5, color: "#f18f9d" },
  { name: "Божественная", min: 350, max: 400, chance: 0.5, color: "#ffe590" },
];

const itemSets = [
  {
    level: 1,
    name: "Лесной дозор",
    suffix: "Лесного дозора",
    base: 10,
    metal: 25,
  },
  {
    level: 10,
    name: "Синий бастион",
    suffix: "Синего бастиона",
    base: 25,
    metal: 50,
  },
  { level: 15, name: "Алый лев", suffix: "Алого льва", base: 50, metal: 75 },
  {
    level: 25,
    name: "Ночная завеса",
    suffix: "Ночной завесы",
    base: 100,
    metal: 125,
  },
  {
    level: 30,
    name: "Чешуя дракона",
    suffix: "дракона",
    base: 125,
    metal: 250,
  },
  {
    level: 40,
    name: "Белое солнце",
    suffix: "Белого солнца",
    base: 150,
    metal: 300,
  },
  {
    level: 45,
    name: "Ледяной трон",
    suffix: "Ледяного трона",
    base: 190,
    metal: 400,
  },
  {
    level: 55,
    name: "Сердце вулкана",
    suffix: "вулкана",
    base: 260,
    metal: 500,
  },
];

const itemTypes = [
  { name: "Шлем" },
  { name: "Нагрудник" },
  { name: "Пояс" },
  { name: "Поножи" },
  { name: "Сапоги" },
  { name: "Плащ" },
  { name: "Амулет" },
  { name: "Кольцо" },
  { name: "Меч" },
];

const itemStatNames = ["Сила", "Выносливость", "Защита", "Ловкость"];

function generateItem(level, random = Math.random) {
  const set = itemSets.findLastIndex((entry) => entry.level <= level);
  const type = Math.floor(random() * itemTypes.length);
  const roll = random() * 100;
  let threshold = 0;
  const rarity = itemRarities.findIndex((entry) => {
    threshold += entry.chance;
    return roll < threshold;
  });
  const { min, max } = itemRarities[rarity];
  const rolls = itemStatNames.map(
    () => min + Math.floor(random() * (max - min + 1)),
  );
  return { set, type, rarity, rolls };
}

function itemName(item) {
  return `${itemTypes[item.type].name} ${itemSets[item.set].suffix}`;
}

function itemStatValue(item, roll) {
  return Math.ceil((itemSets[item.set].base * roll) / 100);
}

function totalItemStats(item) {
  return item.rolls.reduce((sum, roll) => sum + itemStatValue(item, roll), 0);
}

function isValidItem(item) {
  const rarity = itemRarities[item?.rarity];
  return (
    itemSets[item?.set] &&
    itemTypes[item?.type] &&
    rarity &&
    Array.isArray(item.rolls) &&
    item.rolls.length === itemStatNames.length &&
    item.rolls.every(
      (roll) =>
        Number.isInteger(roll) && roll >= rarity.min && roll <= rarity.max,
    )
  );
}

function loadInventory() {
  try {
    const saved = JSON.parse(localStorage.getItem(inventorySaveKey));
    if (
      Array.isArray(saved?.items) &&
      Number.isSafeInteger(saved.metal) &&
      saved.metal >= 0
    ) {
      const cleaned = {
        metal: saved.metal,
        items: saved.items.filter(isValidItem).slice(0, inventoryCapacity),
        equipped: itemTypes.map((_, slot) => {
          const item = saved.equipped?.[slot];
          return isValidItem(item) && item.type === slot ? item : null;
        }),
      };
      return cleaned;
    }
  } catch {
    // The inventory remains usable for this visit if storage is unavailable.
  }
  return { items: [], equipped: itemTypes.map(() => null), metal: 0 };
}
