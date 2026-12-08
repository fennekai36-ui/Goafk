const heroStats = {
  strength: 5,
  endurance: 5,
  defense: 5,
  agility: 5,
};

function calculateCombatStats({ strength, endurance, defense }) {
  const maxDamageReduction = 0.75;
  const defenseScale = 2000;

  return {
    damage: Math.ceil(strength / 2),
    health: endurance * 2,
    damageReduction: maxDamageReduction * (1 - Math.exp(-defense / defenseScale)),
  };
}

const combatStats = calculateCombatStats(heroStats);
const armorPercent = new Intl.NumberFormat("ru-RU", {
  style: "percent",
  maximumFractionDigits: 2,
}).format(combatStats.damageReduction);

const profileValues = {
  ...heroStats,
  damage: combatStats.damage,
  health: combatStats.health,
  armor: armorPercent,
};

for (const value of document.querySelectorAll("[data-hero-stat]")) {
  value.textContent = profileValues[value.dataset.heroStat];
}

const field = document.querySelector(".field");
const screens = document.querySelectorAll(".screen");
const navigation = document.querySelectorAll(".navigation button");
const parentSections = {
  arena: "home",
  battlefield: "home",
  inventory: "hero",
  mail: "hero",
  skills: "hero",
};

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

  field.scrollTop = 0;
  if (screenId === "home") {
    navigation[0].focus();
  } else {
    currentScreen.querySelector("h1").focus();
  }
});
