const heroPortrait = document.getElementById("hero-portrait");
const portraitSelect = document.getElementById("portrait-select");
const nicknameInput = document.getElementById("nickname-input");
const settingsStatus = document.getElementById("settings-status");
const playerSettingsKey = "goafk.player-settings.v1";
const portraits = {
  male: { src: "./art/portrait-0.webp", alt: "Портрет Странника" },
  female: { src: "./art/portrait-1.webp", alt: "Портрет Странницы" },
};

function createItemIcon(item) {
  const icon = document.createElement("img");
  icon.className = "item-art";
  icon.src = `./art/set-${item.set}/${item.type}.webp`;
  icon.alt = "";
  return icon;
}

function readPlayerSettings() {
  const saved = JSON.parse(localStorage.getItem(playerSettingsKey) ?? "null");
  const previousGender = localStorage.getItem("goafk.mannequin");
  return {
    gender: saved?.gender === "female" || (!saved?.gender && previousGender === "female") ? "female" : "male",
    nickname: typeof saved?.nickname === "string" && saved.nickname.trim() ? saved.nickname : "Странник",
    diamonds: Number.isSafeInteger(saved?.diamonds) && saved.diamonds >= 0 ? saved.diamonds : 0,
  };
}

let playerSettings = { gender: "male", nickname: "Странник", diamonds: 0 };
try {
  playerSettings = readPlayerSettings();
} catch {
  // Default profile is usable even if browser storage cannot be read.
}

function renderPlayerSettings() {
  const portrait = portraits[playerSettings.gender];
  heroPortrait.src = portrait.src;
  heroPortrait.alt = portrait.alt;
  for (const name of document.querySelectorAll("[data-player-nickname]")) {
    name.textContent = playerSettings.nickname;
  }
  for (const balance of document.querySelectorAll("[data-player-diamonds]")) {
    balance.textContent = playerSettings.diamonds;
  }
}

function openPlayerSettings() {
  portraitSelect.value = playerSettings.gender;
  nicknameInput.value = playerSettings.nickname;
  settingsStatus.textContent = "";
}

async function changePlayerSettings(field, value, cost, successMessage) {
  function purchase() {
    playerSettings = readPlayerSettings();
    renderPlayerSettings();
    if (playerSettings[field] === value) {
      return "Выбрано текущее значение. Алмазы не списаны.";
    }
    if (playerSettings.diamonds < cost) {
      return `Недостаточно алмазов. Нужно ${cost}, доступно ${playerSettings.diamonds}.`;
    }

    const updated = { ...playerSettings, [field]: value, diamonds: playerSettings.diamonds - cost };
    localStorage.setItem(playerSettingsKey, JSON.stringify(updated));
    playerSettings = updated;
    renderPlayerSettings();
    openPlayerSettings();
    return successMessage;
  }

  try {
    settingsStatus.textContent = navigator.locks
      ? await navigator.locks.request(playerSettingsKey, purchase)
      : purchase();
  } catch {
    settingsStatus.textContent = "Не удалось сохранить изменение. Попробуйте ещё раз.";
  }
}

document.getElementById("gender-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const gender = portraitSelect.value;
  if (gender === "male" || gender === "female") {
    changePlayerSettings("gender", gender, 10, "Пол персонажа изменён.");
  }
});

document.getElementById("nickname-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const nickname = nicknameInput.value.trim();
  if (!nickname || nickname.length > 24) {
    settingsStatus.textContent = "Введите ник длиной от 1 до 24 символов.";
    return;
  }
  changePlayerSettings("nickname", nickname, 25, "Ник изменён.");
});

window.addEventListener("storage", (event) => {
  if (event.key !== playerSettingsKey) return;
  try {
    playerSettings = readPlayerSettings();
    renderPlayerSettings();
  } catch {
    // Keep the displayed profile if an external save is unreadable.
  }
});

renderPlayerSettings();
