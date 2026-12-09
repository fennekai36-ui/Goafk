const mannequin = document.getElementById("mannequin");
const mannequinGender = document.getElementById("mannequin-gender");
const mannequinSaveKey = "goafk.mannequin";
const armorPalettes = [
  ["#785038", "#30231a", "#b99260", "#596443"],
  ["#776a55", "#343337", "#b5b4a1", "#355c61"],
  ["#85888c", "#34343a", "#d0bfa5", "#803b3b"],
  ["#624a41", "#28252b", "#d18b53", "#783d2d"],
  ["#506782", "#222e46", "#d9e3eb", "#b1b8c5"],
  ["#49434e", "#221d29", "#edbc68", "#654678"],
];

function createArmorPainter(ctx) {
  function polygon(fill, points, outline = "#181413") {
    ctx.beginPath();
    for (const [index, [x, y]] of points.entries()) {
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }

  function line(color, width, ...points) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();
  }

  function ellipse(color, x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  }

  return { polygon, line, ellipse };
}

const armorArt = {
  helmet({ polygon, line }, [metal, dark, trim], tier) {
    polygon(dark, [[45, 37], [43, 26], [47, 19], [55, 15], [63, 19], [67, 26], [65, 38], [60, 43], [50, 43]], trim);
    polygon(metal, [[44, 29], [46, 22], [55, 16], [64, 22], [66, 29], [55, 26]]);
    if (tier < 2) {
      polygon("#a97556", [[47, 31], [63, 31], [61, 38], [55, 41], [49, 38]]);
      line(trim, 2, [55, 23], [55, 35]);
    } else {
      line(trim, 1, [47, 32], [55, 34], [63, 32]);
      line(metal, 2, [54, 36], [56, 36], [56, 40]);
    }
    if (tier === 5) polygon(trim, [[44, 24], [43, 15], [49, 20], [55, 11], [61, 20], [67, 15], [66, 24], [55, 22]]);
  },
  chest({ polygon, line }, [metal, dark, trim], tier) {
    polygon(dark, [[31, 49], [44, 45], [55, 50], [66, 45], [79, 49], [82, 60], [69, 64], [68, 87], [55, 94], [42, 87], [41, 64], [28, 60]], trim);
    polygon(metal, [[42, 51], [55, 55], [68, 51], [70, 63], [64, 79], [55, 84], [46, 79], [40, 63]]);
    line(trim, 1, [42, 55], [55, 60], [68, 55]);
    line(trim, 1, [45, 78], [55, 82], [65, 78]);
    if (tier >= 2) {
      polygon(metal, [[30, 50], [40, 48], [42, 58], [36, 62], [28, 59]], trim);
      polygon(metal, [[80, 50], [70, 48], [68, 58], [74, 62], [82, 59]], trim);
      line(trim, 1, [55, 65], [59, 70], [55, 75], [51, 70], [55, 65]);
    }
  },
  belt({ polygon, line }, [metal, dark, trim]) {
    polygon(dark, [[40, 88], [55, 92], [70, 88], [71, 96], [55, 100], [39, 96]], trim);
    polygon(trim, [[51, 91], [59, 91], [61, 96], [55, 99], [49, 96]]);
    line(metal, 1, [52, 94], [58, 94]);
  },
  legs({ polygon, line }, [metal, dark, trim], tier) {
    polygon(dark, [[40, 96], [70, 96], [74, 121], [70, 144], [59, 144], [55, 116], [51, 144], [40, 144], [36, 121]], trim);
    polygon(metal, [[41, 100], [53, 102], [49, 128], [41, 133], [38, 121]]);
    polygon(metal, [[69, 100], [57, 102], [61, 128], [69, 133], [72, 121]]);
    if (tier >= 2) {
      line(trim, 1, [42, 105], [44, 124], [42, 135]);
      line(trim, 1, [68, 105], [66, 124], [68, 135]);
    }
  },
  boots({ polygon, line }, [metal, dark, trim]) {
    polygon(dark, [[40, 137], [51, 137], [52, 160], [48, 166], [35, 166], [34, 161], [39, 154]], trim);
    polygon(dark, [[70, 137], [59, 137], [58, 160], [62, 166], [75, 166], [76, 161], [71, 154]], trim);
    line(metal, 3, [44, 141], [44, 154], [39, 161]);
    line(metal, 3, [66, 141], [66, 154], [71, 161]);
    line(trim, 1, [41, 146], [49, 146]);
    line(trim, 1, [61, 146], [69, 146]);
  },
  cloak({ polygon, line }, [, dark, trim, cloth], tier) {
    polygon(cloth, [[43, 44], [67, 44], [78, 52], [79, 82], [89, 154], [70, 162], [54, 157], [35, 162], [21, 154], [31, 80], [32, 52]], trim);
    line(dark, 2, [40, 54], [38, 108], [33, 150]);
    line(dark, 2, [70, 54], [72, 108], [79, 150]);
    if (tier >= 3) line(trim, 1, [23, 150], [35, 157], [54, 152], [70, 157], [87, 150]);
  },
  amulet({ polygon, line }, [, dark, trim, cloth]) {
    line(trim, 1.4, [46, 46], [49, 54], [55, 60], [61, 54], [64, 46]);
    polygon(trim, [[55, 56], [61, 62], [55, 70], [49, 62]], dark);
    polygon(cloth, [[55, 59], [58, 62], [55, 66], [52, 62]], trim);
  },
  ring({ ellipse }, [, dark, trim, cloth]) {
    ellipse(dark, 29, 94, 4.7, 4.4);
    ellipse(trim, 29, 94, 3.8, 3.5);
    ellipse(cloth, 29, 92.5, 2.1, 1.8);
  },
  weapon({ polygon, line }, [metal, dark, trim], tier) {
    const end = tier === 1 ? 156 : 148;
    line(dark, 4, [83, 87], [98, end]);
    line(trim, 2.2, [83, 87], [98, end]);
    if (tier === 3) {
      polygon(metal, [[91, 125], [101, 125], [110, 142], [107, 151], [96, 146], [97, 135]], trim);
    } else {
      polygon(metal, [[85, 103], [90, 101], [102, end], [100, end + 10], [95, end + 4]], trim);
      line(trim, 1, [82, 106], [95, 102]);
    }
  },
  pet({ polygon, ellipse }, [metal, dark, trim, cloth]) {
    polygon(dark, [[2, 164], [5, 155], [4, 146], [10, 151], [16, 149], [22, 145], [21, 154], [25, 161], [22, 168], [5, 168]], trim);
    polygon(metal, [[5, 158], [10, 153], [17, 152], [22, 159], [17, 165], [9, 165]]);
    ellipse(trim, 10, 158, 1.3, 0.9);
    ellipse(trim, 18, 158, 1.3, 0.9);
    ellipse(cloth, 14, 164, 2, 1.1);
  },
};

const armorSlots = [
  ["helmet", 42, 10, 26, 34], ["chest", 27, 44, 56, 49],
  ["belt", 38, 86, 34, 15], ["legs", 35, 95, 40, 50],
  ["boots", 33, 136, 44, 32], ["cloak", 20, 43, 70, 120],
  ["amulet", 45, 45, 20, 26], ["ring", 23, 88, 12, 12],
  ["weapon", 80, 85, 31, 82], ["pet", 1, 144, 25, 25],
];

function drawMannequinBase(ctx, female) {
  const { polygon, line, ellipse } = createArmorPainter(ctx);
  if (female) {
    polygon("#382925", [[44, 23], [55, 17], [66, 23], [67, 35], [73, 52], [59, 48], [43, 52], [44, 36]]);
  }
  polygon("#8b644f", [[49, 36], [61, 36], [62, 47], [55, 51], [48, 47]]);
  polygon("#34332e", [[43, 46], [55, 51], [67, 46], [76, 51], [81, 69], [85, 90], [79, 95], [70, 74], [68, 89], [73, 112], [69, 151], [73, 161], [58, 161], [55, 115], [52, 161], [37, 161], [41, 151], [37, 112], [42, 89], [40, 74], [31, 95], [25, 90], [29, 69], [34, 51]], "#777160");
  polygon("#a97859", [[46, 25], [50, 20], [60, 20], [64, 25], [63, 34], [60, 39], [55, 42], [50, 39], [47, 34]]);
  polygon("#382925", female
    ? [[45, 29], [45, 23], [51, 17], [60, 18], [65, 23], [65, 31], [59, 24], [53, 23], [48, 30]]
    : [[45, 29], [46, 22], [52, 18], [60, 19], [64, 23], [64, 28], [59, 23], [51, 24]]);
  ellipse("#352923", 51, 31, 1.1, 0.7);
  ellipse("#352923", 59, 31, 1.1, 0.7);
  line("#734837", 0.8, [53, 37], [57, 37]);
  line("#49473d", 1.3, [55, 53], [55, 86]);
  line("#625f52", 1, [42, 89], [55, 92], [68, 89]);
}

function drawItemLayer(ctx, item) {
  const [part] = armorSlots[item.type];
  armorArt[part](createArmorPainter(ctx), armorPalettes[item.set], item.set);
}

function createItemIcon(item) {
  const icon = document.createElement("canvas");
  icon.width = 64;
  icon.height = 64;
  icon.setAttribute("aria-hidden", "true");
  const ctx = icon.getContext("2d");
  const [, x, y, width, height] = armorSlots[item.type];
  const scale = 54 / Math.max(width, height);
  ctx.translate(32, 32);
  ctx.scale(scale, scale);
  ctx.translate(-x - width / 2, -y - height / 2);
  drawItemLayer(ctx, item);
  return icon;
}

function renderMannequin(equipped) {
  const ctx = mannequin.getContext("2d");
  const female = mannequinGender.value === "female";
  const scale = mannequin.width / 112;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, 112, 176);
  const { ellipse } = createArmorPainter(ctx);
  ellipse("#14110e", 55, 167, 38, 5);
  ctx.save();
  if (female) {
    ctx.translate(3.3, 6);
    ctx.scale(0.94, 0.96);
  }
  if (equipped[5]) drawItemLayer(ctx, equipped[5]);
  drawMannequinBase(ctx, female);
  for (const slot of [3, 4, 1, 2, 0, 6, 8, 7, 9]) {
    if (equipped[slot]) drawItemLayer(ctx, equipped[slot]);
  }
  ctx.restore();
  mannequin.setAttribute("aria-label", female ? "Женский манекен" : "Мужской манекен");
}

try {
  if (localStorage.getItem(mannequinSaveKey) === "female") mannequinGender.value = "female";
} catch {
  // The selector still works when storage is unavailable.
}
