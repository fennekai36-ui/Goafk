const heroLevel = Number(document.querySelector(".player-level strong").textContent);
const heroStatKeys = ["strength", "endurance", "defense", "agility"];

function calculateHeroStats(level, equippedItems) {
  const baseStat = 5 + (level - 1) * 10;
  return Object.fromEntries(heroStatKeys.map((key, index) => {
    const bonus = equippedItems.reduce((sum, item) =>
      item ? sum + itemStatValue(item, item.rolls[index]) : sum, 0);
    return [key, baseStat + bonus];
  }));
}

function calculateCombatStats({ strength, endurance, defense }) {
  const maxDamageReduction = 0.75;
  const defenseScale = 2000;

  return {
    damage: Math.ceil(strength / 2),
    health: endurance * 2,
    damageReduction: maxDamageReduction * (1 - Math.exp(-defense / defenseScale)),
  };
}

const experienceBar = document.getElementById("hero-experience");
const experiencePercent = Math.floor(experienceBar.position * 100);
const experienceText = `${experienceBar.value}/${experienceBar.max} (${experiencePercent}%)`;
experienceBar.setAttribute("aria-valuetext", experienceText);
document.getElementById("hero-experience-text").textContent = `Опыт ${experienceText}`;

const armorFormatter = new Intl.NumberFormat("ru-RU", {
  style: "percent",
  maximumFractionDigits: 2,
});
let combatStats;

function refreshHeroStats() {
  const heroStats = calculateHeroStats(heroLevel, inventory.equipped);
  combatStats = calculateCombatStats(heroStats);
  const maxHealth = combatStats.health;
  const healthBar = document.getElementById("hero-health");
  healthBar.max = Math.max(1, maxHealth);
  healthBar.value = maxHealth;
  const healthText = `${maxHealth} / ${maxHealth} HP`;
  healthBar.setAttribute("aria-valuetext", healthText);
  document.getElementById("hero-health-text").textContent = healthText;

  const profileValues = {
    ...heroStats,
    damage: combatStats.damage,
    health: combatStats.health,
    armor: armorFormatter.format(combatStats.damageReduction),
  };

  for (const value of document.querySelectorAll("[data-hero-stat]")) {
    value.textContent = profileValues[value.dataset.heroStat];
  }
}

refreshHeroStats();

const field = document.querySelector(".field");
const screens = document.querySelectorAll(".screen");
const navigation = document.querySelectorAll(".navigation button");
const parentSections = {
  arena: "home",
  battlefield: "home",
  "green-zone": "home",
  battlefields: "home",
  "silent-mountains": "home",
  inventory: "hero",
  settings: "hero",
  mail: "hero",
  skills: "hero",
};

const enemyTitle = document.getElementById("enemy-title");
const enemyHealthBar = document.getElementById("enemy-health");
const enemyHealthText = document.getElementById("enemy-health-text");
const attackButton = document.getElementById("attack");
const attackPower = document.getElementById("attack-power");
const attackChargeDuration = 3000;
const combatNumberFormat = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });
let attackChargeStart = 0;
let chargeFrame = 0;
const battleLog = document.getElementById("battle-log");
let enemyNumber = 1;

function chargePercent(elapsed) {
  return Math.min(100, 1 + Math.floor(99 * Math.max(0, elapsed) / attackChargeDuration));
}

function renderAttackCharge(now) {
  const percent = chargePercent(now - attackChargeStart);
  const label = `${percent}%`;
  if (attackPower.textContent !== label) {
    attackPower.textContent = label;
    attackButton.style.setProperty("--attack-charge", label);
  }
  chargeFrame = percent < 100 ? requestAnimationFrame(renderAttackCharge) : 0;
}

function stopAttackCharge() {
  cancelAnimationFrame(chargeFrame);
  chargeFrame = 0;
}

function startAttackCharge(now) {
  stopAttackCharge();
  attackChargeStart = now;
  renderAttackCharge(now);
}

function updateEnemyHealth(health) {
  enemyHealthBar.value = health;
  const text = `${combatNumberFormat.format(health)} / ${enemyHealthBar.max} HP`;
  enemyHealthBar.setAttribute("aria-valuetext", text);
  enemyHealthText.textContent = text;
}

function showEnemy(number) {
  enemyNumber = number;
  enemyTitle.textContent = `Противник №${enemyNumber}`;
  updateEnemyHealth(enemyHealthBar.max);
}

function logBattleMessage(message) {
  const entry = document.createElement("p");
  entry.textContent = message;
  battleLog.append(entry);
  battleLog.scrollTop = battleLog.scrollHeight;
}

attackButton.addEventListener("click", () => {
  const healthHundredths = Math.round(enemyHealthBar.value * 100);
  if (healthHundredths === 0 || document.getElementById("green-zone").hidden) return;

  const now = performance.now();
  const percent = chargePercent(now - attackChargeStart);
  const damageHundredths = Math.min(combatStats.damage * percent, healthHundredths);
  const remainingHealth = (healthHundredths - damageHundredths) / 100;
  const damage = combatNumberFormat.format(damageHundredths / 100);
  startAttackCharge(now);
  logBattleMessage(`Вы нанесли ${damage} ед. урона (${percent}% силы удара).`);

  if (remainingHealth === 0) {
    logBattleMessage(`Противник №${enemyNumber} повержен.`);
    logBattleMessage(awardBattleLoot(heroLevel));
    showEnemy(enemyNumber + 1);
    logBattleMessage(`Появился противник №${enemyNumber}.`);
  } else {
    updateEnemyHealth(remainingHealth);
  }
});

document.querySelector(".game").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-screen]");
  if (!button) return;

  const screenId = button.dataset.screen;
  const activeSection = parentSections[screenId] ?? screenId;
  const currentScreen = document.getElementById(screenId);

  for (const screen of screens) {
    screen.hidden = screen !== currentScreen;
  }

  for (const item of navigation) {
    if (item.dataset.screen === activeSection) {
      item.setAttribute("aria-current", "page");
    } else {
      item.removeAttribute("aria-current");
    }
  }

  if (screenId === "settings") openPlayerSettings();

  if (screenId === "inventory") {
    openInventory();
  }

  if (screenId === "green-zone") {
    showEnemy(1);
    battleLog.replaceChildren();
    logBattleMessage("Бой начался.");
    startAttackCharge(performance.now());
  } else {
    stopAttackCharge();
  }

  field.scrollTop = 0;
  if (screenId === "home") {
    navigation[0].focus();
  } else {
    currentScreen.querySelector("h1").focus();
  }
});
