const mannequin = document.getElementById("mannequin");
const mannequinGender = document.getElementById("mannequin-gender");
const mannequinSaveKey = "goafk.mannequin";
const portraitArt = new Map();
let displayedEquipment = [];

const mannequinLayouts = {
  male: {
    body: [24, 8, 64, 160],
    grip: [84, 86],
    parts: {
      0: [46, 3, 20, 23], 1: [28, 29, 56, 61], 2: [40, 71, 32, 8],
      3: [36, 76, 40, 70], 4: [33, 132, 46, 37], 5: [15, 29, 82, 137],
      6: [49.5, 32, 13, 16], 7: [27.2, 88, 2.8, 1.6], 9: [3, 135, 36, 35],
    },
  },
  female: {
    body: [27, 8, 58, 160],
    grip: [81, 85],
    parts: {
      0: [47, 3, 18, 23], 1: [31, 29, 50, 60], 2: [41, 71, 30, 8],
      3: [37, 76, 38, 70], 4: [35, 132, 42, 37], 5: [18, 30, 76, 136],
      6: [50, 32, 12, 16], 7: [29.2, 87.5, 2.5, 1.5], 9: [3, 135, 36, 35],
    },
  },
};

// Grip position within each actual weapon sprite, measured from the pommel.
const weaponFits = [
  { grip: 0.18, height: 57 }, { grip: 0.24, height: 80 },
  { grip: 0.14, height: 68 }, { grip: 0.31, height: 56 },
  { grip: 0.14, height: 66 }, { grip: 0.15, height: 71 },
];

function itemArtPath(item) {
  return `./art/set-${item.set}/${item.type}.webp`;
}

function createItemIcon(item) {
  const icon = document.createElement("img");
  icon.className = "item-art";
  icon.src = itemArtPath(item);
  icon.alt = "";
  return icon;
}

function portraitImage(path) {
  if (!portraitArt.has(path)) {
    const image = new Image();
    image.addEventListener("load", paintMannequin, { once: true });
    image.src = path;
    portraitArt.set(path, image);
  }
  return portraitArt.get(path);
}

function paintMannequin() {
  const ctx = mannequin.getContext("2d");
  const gender = mannequinGender.value;
  const layout = mannequinLayouts[gender];
  const scale = mannequin.width / 112;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, 112, 176);

  function draw(path, [x, y, width, height], fit = false) {
    const image = portraitImage(path);
    if (!image.complete || !image.naturalWidth) return;
    if (fit) {
      const ratio = Math.min(width / image.naturalWidth, height / image.naturalHeight);
      const fittedWidth = image.naturalWidth * ratio;
      const fittedHeight = image.naturalHeight * ratio;
      ctx.drawImage(image, x + (width - fittedWidth) / 2, y + height - fittedHeight, fittedWidth, fittedHeight);
    } else {
      ctx.drawImage(image, x, y, width, height);
    }
  }

  function drawSlot(slot) {
    const item = displayedEquipment[slot];
    if (item) draw(itemArtPath(item), layout.parts[slot], slot === 9);
  }

  function drawWeapon() {
    const weapon = displayedEquipment[8];
    if (!weapon) return;

    const image = portraitImage(itemArtPath(weapon));
    if (!image.complete || !image.naturalWidth) return;

    const fit = weaponFits[weapon.set];
    const width = fit.height * image.naturalWidth / image.naturalHeight;
    ctx.save();
    ctx.translate(...layout.grip);
    ctx.rotate(-0.2);
    ctx.drawImage(image, -width / 2, -fit.height * fit.grip, width, fit.height);
    ctx.restore();
  }

  drawSlot(5);
  drawWeapon();
  draw(`./art/${gender}.webp`, layout.body);
  for (const slot of [3, 4, 1, 2, 0, 6, 7, 9]) drawSlot(slot);
}

function renderMannequin(equipped) {
  displayedEquipment = equipped;
  mannequin.setAttribute("aria-label", mannequinGender.value === "female" ? "Женский манекен" : "Мужской манекен");
  paintMannequin();
}

try {
  if (localStorage.getItem(mannequinSaveKey) === "female") mannequinGender.value = "female";
} catch {
  // The selector still works when storage is unavailable.
}
