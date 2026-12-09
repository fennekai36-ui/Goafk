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
  { level: 1, name: "Новичок", suffix: "новичка", base: 10, metal: 25 },
  { level: 10, name: "Рекрут", suffix: "рекрута", base: 25, metal: 50 },
  { level: 15, name: "Солдат", suffix: "солдата", base: 50, metal: 75 },
  { level: 25, name: "Ветеран", suffix: "ветерана", base: 100, metal: 125 },
  { level: 30, name: "Рыцарь", suffix: "рыцаря", base: 125, metal: 250 },
  { level: 40, name: "Лорд", suffix: "лорда", base: 150, metal: 300 },
];

const itemTypes = [
  { name: "Шлем" },
  { name: "Нагрудник" },
  { name: "Пояс" },
  { name: "Штаны" },
  { name: "Обувь" },
  { name: "Плащ" },
  { name: "Амулет" },
  { name: "Кольцо" },
  { name: "Оружие" },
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
  const rolls = itemStatNames.map(() => min + Math.floor(random() * (max - min + 1)));
  return { set, type, rarity, rolls };
}

function itemName(item) {
  return `${itemTypes[item.type].name} ${itemSets[item.set].suffix}`;
}

function itemStatValue(item, roll) {
  return Math.ceil(itemSets[item.set].base * roll / 100);
}

function totalItemStats(item) {
  return item.rolls.reduce((sum, roll) => sum + itemStatValue(item, roll), 0);
}

function isValidItem(item) {
  const rarity = itemRarities[item?.rarity];
  return itemSets[item?.set] && itemTypes[item?.type] && rarity
    && Array.isArray(item.rolls) && item.rolls.length === itemStatNames.length
    && item.rolls.every((roll) => Number.isInteger(roll) && roll >= rarity.min && roll <= rarity.max);
}

function loadInventory() {
  try {
    const saved = JSON.parse(localStorage.getItem(inventorySaveKey));
    if (Array.isArray(saved?.items) && Number.isSafeInteger(saved.metal) && saved.metal >= 0) {
      const cleaned = {
        metal: saved.metal,
        items: saved.items.filter(isValidItem).slice(0, inventoryCapacity),
        equipped: itemTypes.map((_, slot) => {
          const item = saved.equipped?.[slot];
          return isValidItem(item) && item.type === slot ? item : null;
        }),
      };
      if (saved.items.some((item) => item?.type === 9) || saved.equipped?.length > itemTypes.length) {
        saveInventory(cleaned);
      }
      return cleaned;
    }
  } catch {
    // The inventory remains usable for this visit if storage is unavailable.
  }
  return { items: [], equipped: itemTypes.map(() => null), metal: 0 };
}

const inventory = loadInventory();
const inventorySlots = document.getElementById("inventory-slots");
const inventoryCount = document.getElementById("inventory-count");
const itemDetails = document.getElementById("item-details");
const dismantleAll = document.getElementById("dismantle-all");
const inventoryStatus = document.getElementById("inventory-status");
const equipmentStatus = document.getElementById("equipment-status");
const itemStatus = document.getElementById("item-status");
const itemAction = document.getElementById("item-action");
const equipmentSlots = document.querySelectorAll("[data-equipment-slot]");
let selectedItem = null;

function openInventory() {
  inventoryStatus.textContent = "";
  renderInventory();
}

function renderInventory() {
  inventoryCount.textContent = `${inventory.items.length}/${inventoryCapacity}`;
  document.getElementById("hero-metal").textContent = inventory.metal;
  dismantleAll.disabled = inventory.items.length === 0;
  inventorySlots.replaceChildren();

  for (const button of equipmentSlots) {
    const type = Number(button.dataset.equipmentSlot);
    const item = inventory.equipped[type];
    const slotName = itemTypes[type].name;
    button.replaceChildren(createItemIcon(item ?? { set: 0, type }));
    button.toggleAttribute("data-equipped", Boolean(item));
    button.style.setProperty("--rarity-color", item ? itemRarities[item.rarity].color : "");
    button.setAttribute("aria-label", `${slotName}: ${item ? itemName(item) : "пусто"}`);
  }

  for (let index = 0; index < inventoryCapacity; index++) {
    const slot = document.createElement("li");
    const item = inventory.items[index];
    if (item) {
      const button = document.createElement("button");
      const rarity = itemRarities[item.rarity];
      button.type = "button";
      button.append(createItemIcon(item));
      button.style.setProperty("--rarity-color", rarity.color);
      let label = `${itemName(item)}, ${rarity.name}`;
      const equipped = inventory.equipped[item.type];
      const difference = equipped ? totalItemStats(item) - totalItemStats(equipped) : 0;
      if (difference !== 0) {
        const better = difference > 0;
        const amount = Math.abs(difference);
        const comparison = document.createElement("span");
        comparison.className = better ? "item-comparison better" : "item-comparison worse";
        comparison.textContent = better ? `↑+${amount}` : `↓−${amount}`;
        comparison.setAttribute("aria-hidden", "true");
        button.append(comparison);
        label += `, сумма характеристик ${better ? "выше" : "ниже"} на ${amount}`;
      }
      button.setAttribute("aria-label", label);
      button.setAttribute("aria-controls", "item-details");
      button.addEventListener("click", () => showItem(item));
      slot.append(button);
    } else {
      slot.className = "inventory-empty";
      slot.setAttribute("aria-label", "Пустая ячейка");
    }
    inventorySlots.append(slot);
  }
}

function showItem(item) {
  selectedItem = item;
  const isEquipped = inventory.equipped[item.type] === item;
  itemAction.textContent = isEquipped ? "Снять" : "Надеть";
  itemAction.disabled = !isEquipped && itemSets[item.set].level > heroLevel;
  const set = itemSets[item.set];
  const rarity = itemRarities[item.rarity];
  const title = document.getElementById("item-name");
  title.textContent = itemName(item);
  title.style.color = rarity.color;
  document.getElementById("item-rarity").textContent = `Редкость: ${rarity.name}`;
  document.getElementById("item-level").textContent = `Доступно: Ур. ${set.level}`;
  itemStatus.textContent = "";
  const stats = document.getElementById("item-stats");
  stats.replaceChildren();
  for (const [index, name] of itemStatNames.entries()) {
    const roll = item.rolls[index];
    const row = document.createElement("div");
    const label = document.createElement("dt");
    const value = document.createElement("dd");
    label.textContent = name;
    value.textContent = `${itemStatValue(item, roll)} (${roll}%)`;
    row.append(label, value);
    stats.append(row);
  }
  itemDetails.showModal();
  title.focus();
}

function saveInventory(state = inventory) {
  try {
    localStorage.setItem(inventorySaveKey, JSON.stringify(state));
  } catch {
    return false;
  }
  return true;
}

function awardBattleLoot(level) {
  if (inventory.items.length >= inventoryCapacity) {
    return "Инвентарь заполнен. Предмет не подобран.";
  }
  let item;
  for (let attempt = 0; attempt < 32; attempt++) {
    const candidate = generateItem(level);
    const duplicate = [...inventory.items, ...inventory.equipped.filter(Boolean)].some((existing) =>
      existing.set === candidate.set
      && existing.type === candidate.type
      && existing.rarity === candidate.rarity
      && existing.rolls.every((roll, index) => roll === candidate.rolls[index]));
    if (!duplicate) {
      item = candidate;
      break;
    }
  }
  if (!item) return "Не удалось создать новый предмет.";

  inventory.items.push(item);
  const saved = saveInventory();
  renderInventory();
  const message = `Добыча: ${itemName(item)} (${itemRarities[item.rarity].name}).`;
  return saved ? message : `${message} Предмет доступен до закрытия страницы.`;
}

for (const button of equipmentSlots) {
  button.addEventListener("click", () => {
    const item = inventory.equipped[button.dataset.equipmentSlot];
    equipmentStatus.textContent = "";
    if (item) {
      showItem(item);
    } else {
      equipmentStatus.textContent = `${itemTypes[button.dataset.equipmentSlot].name}: слот пуст.`;
    }
  });
}

itemDetails.addEventListener("close", () => {
  if (!itemDetails.open) selectedItem = null;
});

itemAction.addEventListener("click", () => {
  const item = selectedItem;
  if (!item) return;

  const equipped = inventory.equipped[item.type];
  const status = equipped === item ? equipmentStatus : inventoryStatus;
  if (equipped === item) {
    if (inventory.items.length >= inventoryCapacity) {
      itemStatus.textContent = "Инвентарь заполнен. Освободите ячейку, чтобы снять предмет.";
      itemStatus.focus();
      return;
    }
    inventory.equipped[item.type] = null;
    inventory.items.push(item);
  } else {
    const index = inventory.items.indexOf(item);
    if (index === -1 || itemSets[item.set].level > heroLevel) return;
    if (equipped) {
      inventory.items[index] = equipped;
    } else {
      inventory.items.splice(index, 1);
    }
    inventory.equipped[item.type] = item;
  }

  const saved = saveInventory();
  itemDetails.close();
  renderInventory();
  refreshHeroStats();
  status.textContent = equipped === item
    ? `Снято: ${itemName(item)}.`
    : `Надето: ${itemName(item)}.`;
  if (!saved) status.textContent += " Изменение доступно до закрытия страницы.";
  status.focus();
});

dismantleAll.addEventListener("click", () => {
  const count = inventory.items.length;
  if (count === 0) return;

  const metal = inventory.items.reduce((sum, item) => sum + itemSets[item.set].metal, 0);
  if (!window.confirm(`Разобрать все предметы (${count}) за ${metal} металла?`)) return;

  inventory.items = [];
  inventory.metal += metal;
  const saved = saveInventory();
  renderInventory();
  inventoryStatus.textContent = `Разобрано предметов: ${count}. Получено металла: ${metal}.`;
  if (!saved) inventoryStatus.textContent += " Результат доступен до закрытия страницы.";
  inventoryStatus.focus();
});

renderInventory();
