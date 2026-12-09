const mannequin = document.getElementById("mannequin");
const mannequinGender = document.getElementById("mannequin-gender");
const mannequinSaveKey = "goafk.mannequin";
const portraitArt = new Map();
let displayedEquipment = [];

const mannequinLayouts = {
  male: {
    body: [24, 8, 64, 160],
    parts: [
      [44, 5, 24, 27], [28, 29, 56, 61], [36, 70, 40, 13],
      [36, 76, 40, 70], [33, 132, 46, 37], [15, 29, 82, 137],
      [46, 33, 20, 25], [24, 91, 6, 6], [79, 84, 26, 76], [3, 135, 36, 35],
    ],
  },
  female: {
    body: [27, 8, 58, 160],
    parts: [
      [45, 5, 22, 27], [31, 29, 50, 60], [38, 70, 36, 13],
      [37, 76, 38, 70], [35, 132, 42, 37], [18, 30, 76, 136],
      [47, 33, 18, 24], [27, 91, 6, 6], [77, 84, 26, 76], [3, 135, 36, 35],
    ],
  },
};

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

  drawSlot(5);
  draw(`./art/${gender}.webp`, layout.body);
  for (const slot of [3, 4, 1, 2, 0, 6, 8, 7, 9]) drawSlot(slot);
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
