const heroPortrait = document.getElementById("hero-portrait");
const portraitSelect = document.getElementById("portrait-select");
const portraitSaveKey = "goafk.mannequin";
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

function renderPortrait() {
  const portrait = portraits[portraitSelect.value];
  heroPortrait.src = portrait.src;
  heroPortrait.alt = portrait.alt;
}

try {
  if (localStorage.getItem(portraitSaveKey) === "female") portraitSelect.value = "female";
} catch {
  // The selector still works when storage is unavailable.
}
renderPortrait();

portraitSelect.addEventListener("change", () => {
  renderPortrait();
  try {
    localStorage.setItem(portraitSaveKey, portraitSelect.value);
  } catch {
    // The selection remains active for this visit.
  }
});
