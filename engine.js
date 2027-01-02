const chapters = [
  {
    name: "Изумрудная долина",
    mobs: ["Лютый волк", "Лесной разбойник", "Хранитель чащи"],
    lore: "Под корнями старого дуба спрятан первый осколок короны. Хранитель не отдаст его без боя.",
  },
  {
    name: "Пепельный рубеж",
    mobs: ["Павший страж", "Демон пекла", "Пепельный король"],
    lore: "В развалинах южной крепости горит вечная кузня. Второй осколок вплавлен в доспех короля.",
  },
  {
    name: "Горы тишины",
    mobs: ["Снежный клык", "Ледяная ведьма", "Дракон зимы"],
    lore: "Над последним перевалом не слышно даже ветра. В сердце ледника дракон сторожит третий осколок.",
  },
];
const traits = [
  ["Охота", "Если здоровье героя ниже половины, урон врага повышается на 25%."],
  ["Засада", "Первый удар наносит двойной урон."],
  [
    "Корни",
    "Усиленный удар восстанавливает 7% здоровья врага, если не поднять щит.",
  ],
  ["Костяной щит", "Получает на 30% меньше урона от обычных ударов."],
  ["Пламя", "Урон увеличивается на 5% за каждый ход."],
  [
    "Пепельная буря",
    "Усиленный удар наносит тройной урон и пробивает броню. Поднимите щит.",
  ],
  ["Засада", "Первый удар наносит двойной урон."],
  ["Стужа", "Без щита усиленный удар замораживает Раскол на два хода."],
  ["Ледяное дыхание", "Ниже половины здоровья дракон бьёт на 40% сильнее."],
];
traits.push(
  ["Натиск", "На втором ходу кабан наносит двойной урон."],
  ["Меткий выстрел", "Каждая третья стрела игнорирует броню."],
  ["Каменная кожа", "Первые два обычных удара наносят вдвое меньше урона."],
  ["Неистовство", "Потеряв половину здоровья, орк бьёт на 35% сильнее."],
  ["Мор", "Защита лечит героя только на 6% здоровья."],
  ["Раскалённая кожа", "Обычные удары наносят на 20% меньше урона."],
  ["Пикирование", "Каждый третий удар наносит на 50% больше урона."],
  [
    "Вечный холод",
    "Каждый неотражённый усиленный удар задерживает Раскол на ход.",
  ],
  ["Бесплотность", "Критические удары не наносят дополнительного урона."],
);
const beasts = [
  ...chapters.flatMap((c) => c.mobs),
  "Вепрь",
  "Теневой стрелок",
  "Каменный голем",
  "Орк-берсерк",
  "Чумной лекарь",
  "Саламандра",
  "Снежная гарпия",
  "Ледяной великан",
  "Призрак перевала",
];
chapters.forEach(c=>c.lord=c.mobs[2]);
chapters.push(...frontier.map(([name,lord,lore])=>({name,lord,lore})));
const ranks = [
  "Медь",
  "Бронза",
  "Серебро",
  "Золото",
  "Платина",
  "Мифрил",
  "Алмаз",
  "Чемпион",
];
const saveKey = "goafk.adventure.v2";
function newGame(fresh=false) {
  let profile;
  try {
    if(!fresh) profile = readPlayerSettings();
  } catch {}
  return {
    profile: profile || { gender: "male", nickname: "Странник", diamonds: 0 },
    star:newStar(),gifts:newGifts(),
    gearVersion: 1,
    bag: fresh?emptyInventory():loadInventory(),
    chase:newChase(),hunts: [0,0,0], badge: 3, trailRun: null,
    company: newCompany(), war:newWar(), capital:newCapital(),inn:newInn(),chest:newChest(),jewels:newJewels(),
    north: newNorth(),
    growth: newGrowth(),vault:newVault(),
    gold: 120,magicDust:30,
    level: 1,
    kills: Array(18).fill(0),
    xp: 0,
    progression: 5, chapterClaims:0,
    collection: [],
    filter: 0,
    mastery: Array(24).fill(0),
    talentBooks:[3,3,3],studyPath:0,
    stage: 0,
    wins: 0,
    arena: 0,
    skills: [0, 0, 0],
    forge: 0,
    claimed: [],
    idle: Date.now(),
    sound: true,
    auto: false,
    renamed: false,
    guild: 0,hall:newHall(),
    speed: 1,
    trip: null,
    trips: 0,
  };
}
function loadGame() {
  let data;
  try {
    data = JSON.parse(localStorage.getItem(saveKey));
  } catch {}
  return migrate(
    data?.bag?.items && data.profile
      ? { trip: null, trips: 0, ...data }
      : newGame(),
  );
}
function migrate(state) {
  if(!state.growth) {
    state.growth=newGrowth();
    state.stage=convertStage(state.stage);
    if(state.trip) state.trip=extendTrip(state.trip);
  }
  state.hall??=newHall(state.guild);
  state.star??=newStar();
  unlockFirstPay(state.star);
  state.gifts??=newGifts();
  state.war??=newWar();
  delete state.growth.focus;
  state.chest??=newChest();
  state.jewels??=newJewels();
  state.capital??=newCapital();
  state.inn??=newInn();
  state.magicDust??=30;
  state.vault??=newVault();
  state.vault.den??=newDen();
  expandLessons(state.growth);
  state.chase??=newChase();
  state.hunts ??= [0,0,0];
  state.badge ??= 3;
  state.trailRun ??= null;
  state.company = expandCompany(state.company ?? newCompany());
  state.north ??= newNorth();
  state.north.convoy??=null;
  state.kills ??= Array(18).fill(0);
  if (!state.progression) {
    state.mastery = [0, 0, 0];
    state.filter = 0;
    state.collection = [];
  }
  if(state.progression!==5){
    const from=xpThreshold(state.progression,state.level);
    const to=needed(state.level);
    // Keep progress within the same level. Large XP products exceed safe integer precision.
    if(from!==to)state.xp=Number(BigInt(state.xp)*BigInt(to)/BigInt(from));
    state.progression=5;
  }
  state.chapterClaims??=0;
  migrateGear(state);
  delete state.look; // Retire the former cosmetic override on local saves.
  state.mastery=expandMastery(state.mastery);
  state.talentBooks??=[3,3,3];
  state.studyPath??=0;
  for (const it of [...state.bag.items, ...state.bag.equipped])
    if (it) discover(state, it);
  retireChestLevels(state);
  return state;
}
function discover(state, it) {
  const key = it.set * 9 + it.type;
  if (!state.collection.includes(key)) state.collection.push(key);
}
function found(state, set) {
  return state.collection.filter((i) => Math.floor(i / 9) === set).length;
}
function trophies(state) {
  return itemSets.reduce(
    (sum, _, i) => sum + (found(state, i) === 9 ? 1 : 0),
    0,
  );
}
function unspent(state) {
  return Math.floor(state.level / 3) - state.mastery.reduce((a,n,i)=>a+talentSpent(i,n)[0],0);
}
function legacyNeeded(level) {
  const n = level - 1;
  return 100 + 22 * n + 2 * n * n;
}
function fourthCurve(level) {
  return legacyNeeded(level)+2*Math.floor((level-1)**4/120);
}
// Preserve the early progression and fit the extra cost through both per-level targets.
const xpAt100=100_000_000-fourthCurve(100);
const xpAt150=800_000_000-fourthCurve(150);
const xpExponent=Math.log(xpAt150/xpAt100)/Math.log(120/70);
function needed(level) {
  const extra=level<=30?0:Math.round(xpAt100*((level-30)/70)**xpExponent);
  return fourthCurve(level)+extra;
}
function xpThreshold(version,level){
  if(version===5)return needed(level);
  if(version===4)return fourthCurve(level);
  if(version===3)return legacyNeeded(level);
  return 100;
}
function battleXP(s, stage, arena = 0) {
  if (arena) return 90 + arena * 55;
  const base = 100 + 14 * stage + Math.floor(stage * stage * 0.9);
  return Math.round(
    base * (locate(stage).boss ? 1.6 : 1) * (stage < s.stage ? 0.34 : 1),
  );
}
function stats(s) {
  const attributes = itemStatNames.map((_, i) =>
    s.bag.equipped.reduce(
      (sum, it) => sum + (it ? itemStatValue(it, it.rolls[i],i) : 0),
      5 + 10 * (s.level - 1) + trainingStats(s,i),
    ),
  );
  const stones=jewelTypes.map((_,i)=>jewelTotal(s,i));
  attributes[0]+=stones[8];
  attributes[1]+=stones[3];
  attributes[2]+=s.mastery[9]*talentData[9][2]+stones[7];
  attributes[3]+=stones[4];
  const guildStats=hallBonus(s);
  for(let i=0;i<4;i++)attributes[i]+=guildStats[i];
  const [str, hp, armor, dex] = attributes;
  const party=partyBoost(s), bond=packBond(s);
  const attackWith = damage => Math.round(
    (bond.atk + 17 + str * 0.52 + s.forge * 5 + stones[0] + guildStats[4]) * (1+damage/100) *
      (1 + s.skills[0] * 0.08 + s.north.ranks[1] * 0.03 + talentRatio(s,0) + trophies(s) * 0.04),
  );
  const healthWith = life => Math.round(
    (bond.hp + 145 + hp * 3 + s.forge * 12 + stones[5] + guildStats[5]) * (1+life/100) *
      (1 + s.skills[1] * 0.1 + s.north.ranks[0] * 0.04 + talentRatio(s,8) + trophies(s) * 0.04),
  );
  const rawCrit = (
    0.08 + s.north.ranks[2] * 0.01 + talentRatio(s,16) + stones[1]/10000 + guildStats[6]/100 + (dex / (dex + 500)) * 0.5
  );
  const crit=Math.min(.85,rawCrit), critical=2+Math.max(0,rawCrit-.85)+talentRatio(s,18)+stones[2]/10000+guildStats[7]/100;
  const block = (armor / (armor + 400)) * 0.64 + stones[6]/10000;
  const attack=attackWith(party.damage),health=healthWith(party.life);
  // Only the deployed team changes combat. Rate the complete roster once.
  const rate=(atk,hp)=>Math.round((atk*8+hp)*(1+crit*(critical-1))/(1-block));
  const roster=partyBoost(s,true);
  const basePower=rate(attackWith(0),healthWith(0));
  const power=rate(attackWith(roster.damage),healthWith(roster.life))+roster.extra;
  return { attack, health, crit, critical, block, power, rosterPower:power-basePower, attributes };
}
// Region, health multiplier, attack multiplier. Interpolate through each chapter.
// Keep the opening intact and cap the extra multiplier after the first cycle.
const campaignCurve=[
  [1,1,1],[2,1,1],[3,1.35,1.35],[5,2.1,1.8],[7,2.95,2.15],
  [10,4,2.55],[15,4.2,2.7],[20,4.65,2.95],[26,5.5,3.35]
];
function campaignPressure(place){
  const at=Math.min(26,1+place.chapter+place.index/place.length+25*place.cycle);
  const k=campaignCurve.findIndex(row=>row[0]>=at);
  const a=campaignCurve[Math.max(0,k-1)],b=campaignCurve[k];
  const t=k?(at-a[0])/(b[0]-a[0]):0;
  const boss=place.boss?Math.min(1,place.chapter/8+place.cycle):0;
  return [(a[1]+(b[1]-a[1])*t)*(1+.4*boss),(a[2]+(b[2]-a[2])*t)*(1+.18*boss)];
}
function opponent(stage, arena, campaign=true) {
  const index = arena ? arena * 4 + 1 : stage;
  const encounter=arena ? {
    id:(arena*4)%9, boss:true,
    name:["Бродяга","Костолом","Белый коготь","Зверолов","Варлок","Ловчий","Чёрный рыцарь","Магистр"][(arena-1)%8],
  } : campaignStage(stage);
  const {boss}=encounter;
  const place=locate(stage);
  const c=arena||!campaign?0:place.chapter+25*place.cycle;
  const tier=Math.min(c,25);
  const [hpFactor,attackFactor]=arena||!campaign?[1,1]:campaignPressure(place);
  const lifeScale=(1+.12*c+.007*tier*tier)*hpFactor;
  const attackScale=(1+.08*c+.003*tier*tier)*attackFactor;
  const health = Math.round(
    (153 + index * 49 + index ** 2 * 1.35) * lifeScale * (boss ? 1.32 : 1),
  );
  const attack = Math.round(
    (13 + index * 2.85 + index ** 2 * 0.064) * attackScale * (boss ? 1.24 : 1),
  );
  return { ...encounter,health,attack };
}
function addXP(s, n) {
  s.xp += n;
  while (s.xp >= needed(s.level)) {
    s.xp -= needed(s.level);
    s.level++;
  }
}
function goldPerMinute(s) {
  return 2 + Math.floor(s.stage / 9) + s.guild + Math.floor(s.stage**2/850) +
    (s.north.duty === 0 ? s.north.ranks[0] : 0);
}

function idleReward(s, now = Date.now(), fixedMinutes = 0, legacyLevel = 0) {
  const minutes = fixedMinutes || Math.min(
    chestLimit(s),
    Math.max(0, Math.floor((now - s.idle) / 60000)),
  );
  const boost=afkBoost(s);
  const { duty, ranks, ore } = s.north;
  const bonus = minutes * ranks[duty];
  const mined = ore + (duty === 1 ? bonus : 0);
  return {
    minutes,
    seals: Math.floor((s.company.minutes+minutes)/120),
    rare: chestFinds(s,minutes),
    gold: Math.floor(minutes * goldPerMinute(s) * 2 * (20+legacyLevel)/20*(100+boost[1])/100),
    xp: Math.floor((minutes * (1 + s.stage * 0.17 + s.stage**2/130) + (duty === 2 ? bonus : 0)) * (20+legacyLevel)/20*(100+boost[2])/100),
    metal: Math.floor((Math.floor(mined / 10) + minutes*(1+Math.floor(s.stage/25)))*(100+boost[3])/100),
    ...idleExtras(s,minutes),
    jewels:jewelLoot(s,minutes),
    ore: mined % 10,
  };
}

// Settle complete minutes at the old rate before changing the assignment.
function collectIdle(s, now = Date.now()) {
  const reward = idleReward(s, now);
  if (reward.minutes) {
    s.idle = reward.minutes === chestLimit(s) ? now : s.idle + reward.minutes * 60000;
    applyIdleLoot(s,reward);
  }
  return reward;
}
function applyIdleLoot(s,reward,scroll=false){
    s.gold += reward.gold;
    s.bag.metal += reward.metal;
    s.north.ore = reward.ore;
    s.company.minutes += reward.minutes;
    reward.seals = grantSeals(s.company, Math.floor(s.company.minutes / 120));
    s.company.minutes %= 120;
    s.talentBooks[s.studyPath]+=reward.seals;
    reward.studyPath=s.studyPath;
    addXP(s,reward.xp);
    if(scroll){
      for(const id of reward.jewels.drops)s.jewels.bag[id]++;
      s.gifts.seed=reward.rare.seed;
    }else{
      storeJewels(s,reward);
      s.chest.seed=reward.rare.seed;
    }
    s.war.dust+=reward.rare.dust;
    s.growth.books[1]+=reward.rare.books;
    settleExtras(s,reward);
}

function newNorth() {
  return { ranks: [0, 0, 0], duty: 0, ore: 0, convoy:null };
}
function metalValue(it) {
  return itemSets[it.set].metal;
}
function loot(s,stage=s.stage) {
  const item = generateItem(stage);
  discover(s, item);
  const worn = s.bag.equipped[item.type];
  const upgrade = !worn || totalItemStats(item) > totalItemStats(worn);
  if (
    s.bag.items.length < capacity(s) &&
    (upgrade || item.rarity >= s.filter)
  ) {
    s.bag.items.push(item);
    return item;
  }
  salvage(s,item);
  return null;
}
function victory(s, stage, arena) {
  if(!arena&&!canPlayStage(s,stage))return null;
  let gold = 30 + stage * 5,
    xp = battleXP(s, stage, arena),
    diamonds = 0;
  const fresh=!arena&&stage===s.stage;

  s.wins++;
  if (arena) {
    s.arena = arena;
    diamonds = 10;
    gold = arena * 120;
  } else if (s.stage === stage) {
    if(locate(stage).boss)recordJewelWindow(s);
    s.stage++;

    if (locate(stage).boss) {
      diamonds = 20;
      gold *= 3;
    }
  }
  s.gold += gold;
  s.profile.diamonds += diamonds;
  const previous = s.level,
    metal = s.bag.metal,
    known = s.collection.length;
  addXP(s, xp);
  const item = loot(s,arena?s.stage:stage);
  let study=rewardStudy(s,stage,arena,fresh);
  countJob(s,6);
  if(!arena)countJob(s,5);
  if(fresh&&(stage+1)%5===0){s.vault.stock[0]++;study+=" · Книга приёмов"}
  if(fresh&&locate(stage).boss){
    s.talentBooks=s.talentBooks.map(n=>n+2);
    study+=" · По 2 книги каждой ветки";
    const egg=Math.min(4,Math.floor(locate(stage).chapter/5));
    s.vault.den.eggs[egg]++;s.vault.den.stock[1]+=2;
    study+=" · Сердце первозверя ×2 · "+eggTypes[egg]+" яйцо";
    s.vault.stock[1]++;s.vault.stock[3+s.vault.path]+=3;
    study+=" · Кодекс мастера · "+goods[3+s.vault.path]+" ×3";
  }
  return {
    gold,
    xp,
    diamonds,
    seals:0,study,
    item,
    metal: s.bag.metal - metal,
    discovered: s.collection.length > known,
    levels: s.level - previous,
  };
}

// Reconstruct only fields supported by this version, including nested equipment.
function parseSave(raw) {
  const data = JSON.parse(raw);
  function check(ok) {
    if (!ok) throw new Error("Invalid save");
  }
  function integer(value, max = Number.MAX_SAFE_INTEGER, min = 0) {
    check(Number.isSafeInteger(value) && value >= min && value <= max);
    return value;
  }
  function parseItem(it) {
    if(!data.gearVersion)it=convertItem(it);
    check(isValidItem(it));
    return {
      gear: 1,
      set: integer(it.set, itemSets.length - 1),
      type: integer(it.type, itemTypes.length - 1),
      rarity: integer(it.rarity, itemRarities.length - 1),
      rolls: it.rolls,
      ...(it.runes?{runes:it.runes,locks:it.locks??0,offer:it.offer}:{}),
      pinned: it.pinned === true,
    };
  }
  const { profile, bag } = data;
  const star=readStar(data.star,check,integer);
  check(data.gearVersion===undefined||data.gearVersion===1);
  check(
    typeof profile.nickname === "string" &&
      profile.nickname.trim() &&
      profile.nickname.length <= 24,
  );
  check(["male", "female"].includes(profile.gender));
  check(Array.isArray(bag.items) && bag.items.length <= capacity({star}));
  check(
    Array.isArray(bag.equipped) && bag.equipped.length === itemTypes.length,
  );
  const equipped = bag.equipped.map((it, i) => {
    if (it === null) return null;
    check(it.type === i);
    return parseItem(it);
  });
  check(
    Array.isArray(data.skills) &&
      data.skills.length === 3 &&
      Array.isArray(data.claimed),
  );
  const state = {
    star,gifts:readGifts(data.gifts,check,integer),
    gearVersion: data.gearVersion||0,
    profile: {
      nickname: profile.nickname,
      gender: profile.gender,
      diamonds: integer(profile.diamonds),
    },
    bag: {
      items: bag.items.map(parseItem),
      metal: integer(bag.metal),
      equipped,
    },
    level: integer(data.level, Number.MAX_SAFE_INTEGER, 1),
    xp: integer(data.xp, xpThreshold(data.progression,data.level)-1),
    chapterClaims:integer(data.chapterClaims??0,2**regions.length-1),
    stage: integer(data.stage),
    arena: integer(data.arena),
    guild: integer(data.guild),hall:readHall(data.hall,integer(data.guild),check,integer),
    speed: integer(data.speed, 4, 1),
    skills: data.skills.map((n) => integer(n)),
    claimed: [...new Set(data.claimed.map((n) => integer(n, 33)))],
    idle: integer(data.idle, Number.MAX_SAFE_INTEGER),
  };
  for (const key of ["gold", "wins", "forge"]) state[key] = integer(data[key]);
  for (const key of ["sound", "auto", "renamed"])
    state[key] = Boolean(data[key]);
  if(data.capital!==undefined)state.capital=readCapital(data.capital,check,integer);
  state.magicDust=integer(data.magicDust??30);
  state.inn=readInn(data.inn,check,integer);
  if(data.vault!==undefined)state.vault=readVault(data.vault,check,integer);
  if(data.growth) state.growth=readGrowth(data.growth,check,integer);
  if(data.chest!==undefined){
    const level=integer(data.chest.level??0);
    check(level===0||Number.isSafeInteger(Math.ceil(5000*1.28**(level-1))));
    state.chest={level,seed:integer(data.chest.seed,0xffffffff)};
  }else state.chest=newChest();
  if(data.jewels!==undefined)state.jewels=readJewels(data.jewels,state,check,integer);
  if (data.kills !== undefined) {
    check(Array.isArray(data.kills) && data.kills.length === 18);
    state.kills = data.kills.map((n) => integer(n));
  }
  if (data.hunts !== undefined) {
    check(Array.isArray(data.hunts) && data.hunts.length===3);
    state.hunts=data.hunts.map(n=>integer(n));
    state.badge=integer(data.badge,3);
    check(state.badge===3 || state.hunts[state.badge]>=3);
    if(data.chase){
      const {stamp,wins,best}=data.chase;
      state.chase={stamp:integer(stamp),wins:integer(wins),best:integer(best,30)};
    }
    if(data.trailRun!=null) {
      const i=integer(data.trailRun.i,2),history=data.trailRun.history;
      const run={i,history};
      check(typeof history==="string");
      if(data.trailRun.day!==undefined){
        run.day=integer(data.trailRun.day);
        check(i===run.day%3&&/^[0-6]{0,32}$/.test(history));
      }else check(/^[012]{0,7}$/.test(history));
      const h=readHunt(run,state.hunts);
      check(h&&(h.camp||h.hp&&h.hearts&&h.turn<h.path.length));
      state.trailRun=run;
    }
  }
  if (data.company !== undefined) state.company = validateCompany(data.company, check, integer);
  if(data.war!==undefined)state.war=readWar(data.war,state.company,check,integer);
  if (data.north !== undefined) {
    const n = data.north;
    check(Array.isArray(n?.ranks) && n.ranks.length === 3);
    const ranks = n.ranks.map(value => integer(value));
    const duty = integer(n.duty, 2);
    check(ranks[duty] > 0 || ranks.every(rank => !rank));
    state.north = { ranks, duty, ore: integer(n.ore, 9), convoy:readConvoy(n.convoy,ranks,check,integer) };
  }
  state.trips = integer(data.trips ?? 0);
  state.trip = null;
  if (data.trip != null) {
    const t = data.trip;
    if(data.growth) state.trip=readTrip(t,check,integer);
    else {
    const step = integer(t.step, 2);
    check(
      Array.isArray(t.choices) && [step, step - 1].includes(t.choices.length),
    );
    check(t.path === null || t.choices.length === step);
    state.trip = {
      step,
      seed: integer(t.seed, 8),
      level: integer(t.level, 1000000, 1),
      vitality: integer(t.vitality, 1000, 1),
      risks: integer(t.risks, step),
      choices: t.choices.map((n) => integer(n, 2)),
      path: t.path === null ? null : integer(t.path, 1),
    };
  }
  }
  if ([3,4,5].includes(data.progression)) {
    state.progression=data.progression;
    state.filter = integer(data.filter, data.gearVersion?6:7);
    check(
      Array.isArray(data.collection) &&
        Array.isArray(data.mastery) &&
        [3,24].includes(data.mastery.length),
    );
    state.collection = [...new Set(data.collection.map((i) => integer(i, data.gearVersion?itemSets.length*9-1:71)))];
    state.mastery = expandMastery(data.mastery.map((n) => integer(n)));
    check(state.mastery.every((n,i)=>!n||learned(state.mastery,i)));
    if(data.mastery.length===24){
      check(Array.isArray(data.talentBooks)&&data.talentBooks.length===3);
      state.talentBooks=data.talentBooks.map(n=>integer(n));
      state.studyPath=integer(data.studyPath,2);
    }
    check(unspent(state) >= 0);
  }
  return migrate(state);
}
