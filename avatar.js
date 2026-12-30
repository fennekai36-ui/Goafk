const playerSettingsKey = "goafk.player-settings.v1";
const portraits = {
  male: { src: "./art/portrait-0.webp", alt: "Портрет Странника" },
  female: { src: "./art/portrait-1.webp", alt: "Портрет Странницы" },
};

function createItemIcon(item) {
  const icon = document.createElement("i");
  icon.className = "item-art gear"+item.type;
  icon.style.backgroundPosition = (item.set%6)*20+"% "+Math.floor(item.set/6)*100/6+"%";
  icon.setAttribute("aria-hidden","true");
  return icon;
}

function readPlayerSettings() {
  const saved = JSON.parse(localStorage.getItem(playerSettingsKey) ?? "null");
  const previousGender = localStorage.getItem("goafk.mannequin");
  return {
    gender:
      saved?.gender === "female" ||
      (!saved?.gender && previousGender === "female")
        ? "female"
        : "male",
    nickname:
      typeof saved?.nickname === "string" && saved.nickname.trim()
        ? saved.nickname
        : "Странник",
    diamonds:
      Number.isSafeInteger(saved?.diamonds) && saved.diamonds >= 0
        ? saved.diamonds
        : 0,
  };
}
