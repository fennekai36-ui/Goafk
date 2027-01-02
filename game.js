const $ = (q) => document.querySelector(q);
const stage = $("#stage"),
  dialog = $("dialog");
const s = loadGame();
const menus = [
  ["hero", "Герой", 1],
  ["bag", "Рюкзак", 0],
  ["skills", "Умения", 2],
  ["realm", "Мир", 4],
  ["company", "Спутники", 3],
  ["city", "Город", 6],
];
const painted = (i) => `<i class="paint p${i}" aria-hidden="true"></i>`;
const icon = (k) =>
  `<svg class="icon" aria-hidden="true"><use href="#${k}"/></svg>`;
const commandIcons={help:"circle-help",respec:"rotate-ccw",company:"users-round",withdraw:"backpack",contracts:"scroll-text",scribe:"sparkles",errands:"compass",mastery:"crown",badges:"user-round",badge:"user-round",abandon:"x",hunts:"swords",squads:"shield-user",retireMatch:"x",filter:"shield",north:"castle"};
function button(a,title,c="",extra=""){
  const glyph=c.includes("line")&&commandIcons[a.split(":")[0]];
  return `<button data-a="${a}" class="${c}" ${extra}>${glyph&&!String(title).includes("<svg")?icon(glyph):""}${title}</button>`;
}
const tiny = (a, k, title) =>
  button(a, icon(k), "tiny", `title="${title}" aria-label="${title}"`);
const esc = (str) =>
  str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const num = (n) => n.toLocaleString("ru-RU");
const coin = '<i class="coin"></i>',
  gem = '<i class="gem"></i>';
const portrait = () => portraits[s.profile.gender].src;
const art = (it) => createItemIcon(it).outerHTML;
const roman="I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI XVII XVIII XIX XX XXI XXII XXIII XXIV XXV".split(" ");
const zone = (i) =>
  `background-position:${(i % 2) * 100}% ${Math.floor(i / 2) * 100}%`;
const mob = (i) =>
  `background-position:${(i % 3) * 50}% ${Math.floor((i % 9) / 3) * 50}%;--foe:var(--${i >= 9 ? "wild" : "old"})`;
let selected = locate(s.stage).chapter;
let audio,
  noticeTimer,
  fight,
  loop,
  repeatTimer,
  unsaved = false;
function sound(freq = 460, duration = 0.12, type = "sine") {
  if (!s.sound || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    const a = audio.createOscillator(),
      gain = audio.createGain();
    a.type = type;
    a.frequency.value = freq;
    gain.gain.setValueAtTime(0.055, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      audio.currentTime + duration,
    );
    a.connect(gain).connect(audio.destination);
    a.start();
    a.stop(audio.currentTime + duration);
  } catch {}
}
function notify(msg) {
  if (dialog.open) {
    const note = document.createElement("small");
    note.role = "status";
    note.textContent = msg;
    $(".body").prepend(note);
    setTimeout(() => note.remove(), 4000);
    return;
  }
  clearTimeout(noticeTimer);
  $("#notice").textContent = msg;
  noticeTimer = setTimeout(() => ($("#notice").textContent = ""), 3200);
}
window.addEventListener("storage", (e) => {
  if (e.key === saveKey && e.newValue && e.newValue!==lastSave && localStorage.getItem(saveKey)===e.newValue) {
    clearTimeout(repeatTimer);
    clearInterval(loop);
    document.body.inert = true;
    $("#notice").textContent =
      "Прогресс изменён в другой вкладке. Обновите страницу.";
  }
});
let lastSave;
function save(clockOnly=false) {
  try {
    if(clockOnly===true&&localStorage.getItem(saveKey)!==lastSave)return;
    const raw=JSON.stringify(s);
    localStorage.setItem(saveKey,raw);
    lastSave=raw;
  } catch {
    unsaved = true;
    notify("Не удалось сохранить игру. Проверьте доступ к хранилищу.");
  }
}
// Keep exact amounts in shops and in the accessible label.
function hudAmount(n){
  if(n<100000)return num(n);
  const k=Math.min(5,Math.floor(Math.log10(n)/3));
  return num(Math.floor(n/1000**k*10)/10)+["","К","М"," млрд","Т","Кв"][k];
}
function header() {
  const currentStats=stats(s);powerChange(currentStats);
  $("#bar").innerHTML = `
 ${button("hero", `<span class="avatar">${s.badge<3 ? atlas(s.badge) : `<img src="${portrait()}" alt="">`}<b>${s.level}</b></span><span class="player"><strong><em>${esc(s.profile.nickname)}</em>${rankInHeader()}</strong><span class="exp"><i style="width:${(s.xp * 100) / needed(s.level)}%"></i></span><small>${icon("zap")}${hudAmount(currentStats.power)} <span class="headXP">${s.xp} / ${needed(s.level)} XP</span></small></span>`, "profile")}
 <div class="logo"><img src="art/blackfox.png" alt=""><span>BlackFox</span></div>
 <div class="wallet">${button("bag", coin + hudAmount(s.gold), "currency", 'aria-label="Золото · '+num(s.gold)+' · Рюкзак"')}${button("treasury",walletGems(hudAmount),"currency diamondPair",'aria-label="Алмазная лавка · Синие '+num(s.profile.diamonds)+' · Красные '+num(s.gifts.red)+'"')}
 ${tiny("sound", s.sound ? "volume-2" : "volume-x", "Звук")}${tiny("settings", "settings", "Настройки")}</div>`;
  rotateJobs(s.vault);
  if($(".shortcuts"))$(".shortcuts").innerHTML=shortcuts();
  $("nav").innerHTML = menus
    .map(([action, label, id]) => {
      const signal =
        (action === "city" && (canCollectTower() || (s.capital.patron && s.capital.progress>=patrons[s.capital.patron-1][2]))) ||
        (action === "hero" && unspent(s) > 0) ||
        (action === "company" && (s.company.seals>0 || s.growth.errand?.until<=Date.now())) ||
        (action === "realm" && (s.trip || s.trailRun));
      return button(
        action,
        (["company","realm","city"].includes(action) ? atlas(id) : painted(id)) + label,
        (action === "realm" ? "active " : "") + (signal ? "dot" : ""),
      );
    })
    .join("");
}
let currentHour;
function clock() {
  onlineTick();
  const hour=Math.floor(Date.now()/3600000);
  if(hour!==currentHour){currentHour=hour;atmosphere();header()}
  if(dialog.open){guildClockTick();roadClock();wildClock();tickCalendar();huntClockTick();if($(".innDice")&&s.inn.day!==today())innDice()}
  const view=dialog.open&&$("#jobClock");
  if(rotateJobs(s.vault)){save();header();if(view)tasks()}
  else if(view)view.textContent=jobClock();
  tickChest();
}
function modal(title, html, back = "", wide = false) {
  const pack=dialog.querySelector(".packScroll");
  if(pack)packPositions.set(pack.dataset.key,pack.scrollTop);
  const hall=String(title).includes("heroTitle")?0:["Герой","Рюкзак","Умения","Мир","Спутники","Поход","Охота","Арена","Задания"].indexOf(title);
  dialog.dataset.hall=hall;
  if(hall>=0)dialog.style.setProperty("--hall",1+hall%3*49+"% "+(1+Math.floor(hall/3)*49)+"%");
  dialog.className = wide ? "wide" : "";
  dialog.innerHTML = `<div class="modalHead">${back ? tiny(back, "chevron-left", "Назад") : ""}<h2 id="modalTitle">${title}</h2>${tiny("close", "x", "Закрыть")}</div><div class="body">${html}</div>`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function toolsRow(entries){
  return `<div class="toolsRow">${entries.map(([key,label,art,badge,disabled])=>
    button(key,art+"<small>"+label+"</small>"+(badge?`<em>${badge}</em>`:""),"tool",disabled?"disabled":"")).join("")}</div>`;
}
let openSlot=-1;
function armoryEffects(rosterPower){
  const effects=[], party=partyBoost(s), bond=packBond(s);
  const add=(art,name,bonus)=>effects.push({art,name,bonus});
  const pair=(atk,hp,unit="")=>[atk&&"Урон +"+num(atk)+unit,hp&&"Здоровье +"+num(hp)+unit].filter(Boolean).join(" · ");
  if(s.inn.left){
    const i=s.inn.meal-1;
    add(innIcon(i),innFood[i][0],innFood[i][1]+" в бою · Осталось побед: "+s.inn.left);
  }
  const resonance=Math.floor(Math.min(...s.growth.slots)/5)*30;
  if(resonance)add(icon("anvil"),"Резонанс слотов","+"+num(resonance)+" к четырём базовым характеристикам");
  if(rosterPower)add(atlas(3),"Все спутники","+"+num(rosterPower)+" БР · включая резерв");
  if(s.company.team.length)add(face(s.company.team[0]),"Отряд",pair(party.damage,party.life,"%"));
  if(s.vault.active>=0)add(petFace(s.vault.active),"Связь со стаей",pair(bond.atk,bond.hp));
  const sets=trophies(s)*4;
  if(sets)add(painted(1),"Коллекция",pair(sets,sets,"%"));
  if(s.forge)add(icon("hammer"),"Кузница",pair(s.forge*5,s.forge*12));
  const stones=jewelTypes.map((_,i)=>jewelTotal(s,i));
  if(stones.some(Boolean))add(jewelIcon(stones.findIndex(Boolean),1,false),"Самоцветы",
    stones.map((n,i)=>n&&jewelTypes[i][1]+" "+jewelLabel(i,n)).filter(Boolean).join(" · "));
  if(!effects.length)return "";
  return `<details class="armoryEffects"><summary>Усиления<span>${effects.map(e=>e.art).join("")}</span>${icon("chevron-right")}</summary>
    ${effects.map(e=>`<div>${e.art}<span><b>${e.name}</b>${e.bonus}</span></div>`).join("")}</details>`;
}
function hero(){showHero(-1)}
function showHero(index){
  openSlot=index;
  const a=stats(s),g=s.growth;
  const upgrades=bestGear();
  const cells=s.bag.equipped.map((it,i)=>{
    const label=itemTypes[i].name+" · Усиление +"+g.slots[i];
    const better=upgrades.some(x=>x.type===i);
    return button("socket:"+i,art(it||{set:0,type:i})+gearStar(it)+`<small class="slotRank">+${g.slots[i]}</small>${jewelDots(i)}${better?' <span class="gearArrow">'+icon("chevrons-up")+"</span>":""}`,
      "slot "+(it?"":"empty"),(it?color(it):"")+` title="${label}" aria-label="${label}${better?" · Есть улучшение":""}" aria-pressed="${index===i}"`);
  });
  const labels=["Урон","Здоровье","Шанс крита","Поглощение","Урон крита",...itemStatNames];
  const values=[num(a.attack),num(a.health),...[a.crit,a.block,a.critical].map(x=>num(Math.round(x*10000)/100)+"%"),...a.attributes.map(x=>num(x))];
  const statsView=index>=0?"":`
    ${armoryEffects(a.rosterPower)}
    ${toolsRow([["training","Тренировка",sigil(13)],["mastery","Таланты",sigil(15),unspent(s)],["album","Коллекция",painted(1)],["reports","Журнал",painted(4)]])}
    <div class="stats">${labels.map((k,i)=>`<span>${k}<b>${values[i]}</b></span>`).join("")}</div>`;
  const title=`<span class="heroTitle"><strong>Ур. ${s.level}</strong><b>${esc(s.profile.nickname)}</b><small>${icon("zap")} БР ${num(a.power)}</small><span class="exp" title="${s.xp} / ${needed(s.level)} XP"><i style="width:${100*s.xp/needed(s.level)}%"></i></span><span class="heroExperience">${num(s.xp)} / ${num(needed(s.level))} XP</span></span>`;
  modal(title,`<div class="character">
    <div class="doll ${s.profile.gender}"><div>${cells.slice(0,5).join("")}</div><div>${cells.slice(5).join("")}${petSlot()}</div>
    ${index<0&&upgrades.length?button("best",icon("chevrons-up")+"Надеть лучшее","wearBest",`title="Улучшений · ${upgrades.length}"`):""}</div>
    <div class="sheet">${index<0?statsView:slotView(index)}</div></div>`,index<0?"":"hero",true);
  dialog.classList.add("armoryRoom");
}
function slotView(i){
  const g=s.growth,level=g.slots[i],attr=slotType[i],inc=slotBonus[attr],it=s.bag.equipped[i];
  const low=Math.min(...g.slots),step=Math.floor(low/5),cost=priceOf("slots",i);
  const items=s.bag.items.map((obj,key)=>({obj,key})).filter(x=>x.obj.type===i)
    .sort((a,b)=>totalItemStats(b.obj)-totalItemStats(a.obj));
  return `<section class="socketPanel">
    <div class="nameplate"><h3>${itemTypes[i].name} +${level}</h3><b>${icon("anvil")} ${num(s.bag.metal)}</b></div>
    <div class="slotBoost"><div><small>${itemStatNames[attr]} слота</small><b>+${level*inc} → +${(level+batchSize)*inc}</b></div>
    ${button("trainSlot:"+i,icon("chevrons-up")+num(cost)+icon("anvil"),"upgradeSlot",`aria-label="Усилить слот за ${cost} металла" ${cost>s.bag.metal?"disabled":""}`)}</div>
    ${bulk(1,true)}
    <small>Резонанс +${step*30} ко всем · До +${(step+1)*30} нужно +${(step+1)*5} во всех слотах</small>
    ${jewelSockets(i)}
    ${it?`<div class="wornName"><b>${itemName(it)}</b>${button("remove:"+i,icon("minus")+"Снять")}</div>
      <div class="stats">${it.rolls.map((v,k)=>`<span>${itemStatNames[k]}<b>${itemStatValue(it,v,k)}</b></span>`).join("")}</div>${runeGate(i)}`:"<p>Пусто · Усиление действует и без вещи</p>"}
    ${items.map(({obj,key})=>button("fit:"+key,art(obj)+`<span>${itemName(obj)}<small>Сумма характеристик · ${totalItemStats(obj)}</small></span>`+icon("chevrons-up"),"trooper",color(obj)+' aria-label="Надеть '+itemName(obj)+'"')).join("")}
    </section>`;
}
function color(it) {
  return 'style="--rarity:' + itemRarities[it.rarity].color + '"';
}
let packFilter=0;
const packPositions=new Map();
function packWindow(loot,content){
 const key=loot?"loot-"+pocket+"-"+stashOrder:"gear-"+packFilter+"-"+gearOrder;
 modal("Рюкзак",goodsTabs(loot)+content,"hero");
 dialog.classList.add("packRoom");
 const scroll=dialog.querySelector(".packScroll");
 scroll.scrollTop=packPositions.get(key)||0;
 scroll.dataset.key=key;
}
function gearBetter(it){
 const old=s.bag.equipped[it.type];
 return !old||totalItemStats(it)>totalItemStats(old);
}
function bestGear(){
 const picks=new Map();
 for(const it of s.bag.items){
   const current=picks.get(it.type)||s.bag.equipped[it.type];
   if(!current||totalItemStats(it)>totalItemStats(current))picks.set(it.type,it);
 }
 return [...picks.values()];
}
function gearView(){
 const groups=[
   ["Все",archiveArt(7,"relic"),()=>true],
   ["Оружие",art({set:9,type:8}),it=>it.type===8],
   ["Броня",art({set:9,type:1}),it=>it.type<=5],
   ["Украшения",art({set:9,type:7}),it=>it.type===6||it.type===7],
 ];
 const list=arrangedGear().filter(({it})=>groups[packFilter][2](it));
 return {groups,list};
}
function bag(){
 const all=s.bag.items,{groups,list}=gearView();
 const tabs=groups.map(([label,pic],i)=>button("packType:"+i,pic+"<small>"+label+"</small>","pocketTab",`aria-pressed="${i===packFilter}"`)).join("");
 const tiles=list.map(({it,index})=>button("item:"+index,
   art(it)+gearStar(it)+(unseenLoot.has(gearKey(it))?'<em class="newGear">Новое</em>':"")+
   (it.pinned?icon("lock-keyhole"):gearBetter(it)?icon("chevrons-up"):""),
   "slot",color(it)+' aria-label="'+itemName(it)+' · '+itemSets[it.set].label+'"')).join("");
 const empty=all.length?["","В рюкзаке нет оружия","В рюкзаке нет брони","Нет колец и амулетов"][packFilter]:"Снаряжение можно добыть в боях кампании или создать в кузнице.";
 const tools=toolsRow([["album","Коллекция",painted(1)],["scrap","Разбор",sigil(3),0,!list.some(({it})=>!it.pinned)],["gearForge","Крафт",icon("anvil"),mergeCount()]]);
 packWindow(false,`<div class="pockets gearTypes">${tabs}${button("filters",treasureArt(10)+icon("sparkles")+"<small>Авторазбор</small>","pocketTab autoGear",s.filter?'style="--tone:'+itemRarities[s.filter-1].color+'"':"")}</div>
 <div class="stashHead">${button("forge",treasureArt(10)+num(s.bag.metal)+" · Закалка","lootSort")}${orderButton(true)}</div>
 <div class="packScroll">${tiles?`<div class="grid">${tiles}</div>`:`<div class="packEmpty">${groups[packFilter][1]}<p>${empty}</p>${all.length?button("packType:0","Все вещи","innPlain"):button("story","К кампании","innPlain")}</div>`}</div>${tools}`);
}
function item(i) {
  markSeen(gearKey(s.bag.items[i]));
  const it = s.bag.items[i],
    old = s.bag.equipped[it.type];
  modal(
    itemName(it),
    `<div class="center" ${color(it)}>${art(it)}<h3 style="color:var(--rarity)">${itemSets[it.set].label}</h3></div>
 <div class="stats">${it.rolls
   .map((v, j) => {
     const n = itemStatValue(it, v,j),
       diff = old ? n - itemStatValue(old, old.rolls[j],j) : 0;
     return `<span>${itemStatNames[j]}<b>${n} ${diff ? '<small style="color:' + (diff > 0 ? "#99dfa0" : "#ff967c") + '">' + (diff > 0 ? "+" : "") + diff + "</small>" : ""}</b></span>`;
   })
   .join(
     "",
   )}</div><div class="actions">${button("equip:" + i, "Надеть", "primary") + (it.pinned ? "" : button("destroy:" + i, "Разобрать +" + metalValue(it) + " " + icon("anvil")+dustArt+dustYield(it)))}</div>${runeGate(i+9)}${button("pin:" + i, icon("lock-keyhole") + (it.pinned ? "Снять защиту" : "Защитить от разбора"), "line")}${it.pinned||it.set===lastRank?"":button("fromGear:"+i,"Крафт · "+itemSets[it.set+1].label,"line")}`,
    "bag",
  );
}
function equip(it) {
  const old = s.bag.equipped[it.type];
  const index = s.bag.items.indexOf(it);
  if (index < 0) return;
  s.bag.items.splice(index, 1, ...(old ? [old] : []));
  s.bag.equipped[it.type] = it;
}
function forge() {
  const cost = 25 * (1 + s.forge);
  modal(
    "Кузница",
    `${forgeTabs(1)}<div class="center">${icon("anvil")}<h3>Закалка • ур. ${s.forge}</h3><p>Каждый уровень навсегда добавляет 5 к урону и 12 к здоровью до учёта умений.</p><p>Металл в запасе • ${s.bag.metal}</p>${button("upgrade", "Улучшить за " + cost + icon("anvil"), "primary")}</div>`,
    "bag",
  );
}
function settings() {
  modal(
    "Настройки",
    `<div class="brandSeal"><img src="art/blackfox.png" alt=""><span>BlackFox</span></div>
    ${webApp&&!installedApp?button("installGuide",icon("plus")+"На главный экран","installLink"):""}
    <form id="profileForm"><label>Имя героя<input required name="nickname" maxlength="24" value="${esc(s.profile.nickname)}"></label><label>Портрет<select name="gender"><option value="male">Странник</option><option value="female" ${s.profile.gender === "female" ? "selected" : ""}>Странница</option></select></label>
 <p>${s.renamed ? "Смена имени стоит 25 алмазов, портрета — 10." : "Первая настройка героя бесплатна."} В наличии ${s.profile.diamonds} ${gem}</p><button class="primary">Сохранить</button></form>
 <div class="row">Звуковые эффекты ${button("sound", s.sound ? "Вкл" : "Выкл")}</div>
 <p>${unsaved ? "Хранилище недоступно!" : "Игра сохраняется в этом браузере."}</p>${toolsRow([["download","Скачать прогресс",painted(4)],["upload","Загрузить файл",painted(0)],["help","Как играть",painted(2)]])}<input hidden type="file" id="loadFile" accept=".json,application/json">
 ${button("resetProgress","Сбросить прогресс","resetProgress")}`,
  );
}
function resetProgress(){
  modal("Начать заново?",`<section class="restartWarning">
    <h3>${esc(s.profile.nickname)} · Ур. ${s.level}</h3>
    <p>В этом браузере сохранение будет заменено новым. Вы начнёте с первого уровня и первой главы. Исчезнут вещи, спутники, питомцы, валюта и все тестовые покупки.</p>
    ${button("download",painted(4)+"Скачать копию","line")}
    <label><input id="resetConsent" type="checkbox"> Я понимаю, что без копии прогресс не восстановить</label>
    <div class="actions">${button("settings","Отмена")}${button("startFresh","Начать с нуля","resetProgress","disabled")}</div>
  </section>`,"settings");
  $("#resetConsent").onchange=e=>{$('[data-a="startFresh"]').disabled=!e.target.checked};
}
function startFresh(){
  if(!dialog.open||!$("#resetConsent")?.checked)return;
  const fresh=newGame(true);
  try{
    if(localStorage.getItem(saveKey)!==lastSave)return warn("Сохранение изменилось. Обновите страницу.");
    localStorage.setItem(saveKey,JSON.stringify(fresh));
  }catch{
    return warn("Сброс не выполнен. Проверьте доступ к хранилищу.");
  }
  Object.assign(s,fresh);
  unseenLoot.clear();saveFlags();
  document.body.inert=true;
  location.reload();
}
function trait(e) {
  const [name, desc] = traits[e.id];
  return (
    "<details><summary>" + name + "</summary><p>" + desc + "</p></details>"
  );
}
function enemyRow(e) {
  return `<div class="row"><div class="foe" style="${portraitFor(e)}"></div><div><h3>${e.name}</h3>${icon("heart")} ${e.health} &nbsp; ${icon("sword")} ${e.attack}</div></div>${trait(e)}${condition(e)}`;
}
function help() {
  modal(
    "Как играть",
    `<h3>25 глав</h3><p>Нажмите на шкалу над кнопкой боя, чтобы открыть историю и все этапы главы. Пройденные этапы дают 34% опыта. После победы в последней главе начинается следующий круг.</p><h3>Экипировка</h3><p>В кузнице откройте «Крафт». Три вещи одной редкости с одинаковым числом звёзд дают случайную вещь следующей ступени. После эпической ★5 идёт легендарная, после легендарной ★10 — мифическая, после мифической ★10 — божественная. Предел — божественная ★10.</p><h3>Развитие</h3><p>Собирайте добычу AFK и тратьте учебники в карточках спутников. Книги приёмов и кодексы лежат в рюкзаке во вкладке «Добыча». В меню героя тренируйте характеристики и усиливайте ячейки навсегда. Каждые три уровня дают очко таланта. В дереве нажмите на книгу в центре, чтобы выбрать её для сбора AFK.</p><h3>Бой</h3><p>Выберите две техники в умениях. Ручная атака добавляет половину базового урона. «Авто» запускает следующий этап до конца главы или поражения.</p>`,
  );
}
function node(i) {
  const n = currentStage() + i;
  if(s.level<chapterLevel(selected))return chapterLock(selected);
  if (n > s.stage) return notify("Сначала пройдите предыдущие этапы");
  modal(
    "Этап " + (selected + 1) + "–" + (i + 1),
    enemyRow(opponent(n, 0)) +
      `<p>Награда • ${battleXP(s, n)} опыта и предмет</p>${button("start:" + n, icon("swords") + "В бой", "primary")}${sweepOffer(n)}`,
  );
}
function start(n, arena = 0, trip = null, echo=false, towerEnemyData=null) {
  if(!arena&&!trip&&!echo&&!towerEnemyData&&!canPlayStage(s,n)){
    if(fight?.done)leave();
    if(Number.isSafeInteger(n)&&n>=0&&s.level<chapterLevel(locate(n).chapter))return chapterLock(locate(n).chapter);
    return notify("Сначала пройдите предыдущие этапы");
  }
  dialog.close();
  clearTimeout(repeatTimer);
  const e = towerEnemyData || (trip ? encounter(trip, trip.path) : echo?echoEnemy():opponent(n, arena)),
    a = trip ? journeyStats(trip) : stats(s);
  innBuff(a);
  fight = {
    n,
    arena,
    e,
    a,
    trip,isEcho:echo,tower:!!towerEnemyData&&!e.primal&&!e.hall,
    hp: trip ? Math.ceil((a.health * trip.vitality) / 1000) : a.health,
    enemy: e.health,
    poison: 0, regen: 0, chain: 0,
    used: new Set(), barrier: 0, burn: 0, freeze: 0,
    turn: 0,
    charge: 1,
    guard: 0,
    shield: false,
    paused: document.hidden,
    done: false,
  };
  Object.assign(fight,{initialHP:fight.hp,spentHP:0,crits:0,absorbed:0,breakdown:Array(10).fill(0)});
  command(fight);
  fight.barrier+=Math.ceil(a.health*talentRatio(s,10));
  $(".powerRise")?.remove();
  document.body.classList.add("fighting");
  skyFor(trip ? tripRegion(trip) : arena ? -1 : locate(n).chapter);
  if(fight.tower||e.hall)$("#sky").className="towerSky zone"+e.zone;
  stage.innerHTML = `<section class="battle">
 <div class="row">${tiny("leave", "x", "Отступить")}<strong>${e.hall?(e.hall===5?"Подземелье":"Охота гильдии"):e.primal?"Первозверь · "+(e.depth+1):fight.tower?"Башня · этаж "+e.floor:trip ? tripTitle(trip) : echo?"Эхо · Ранг "+e.rank:arena ? "Арена" : chapters[locate(n).chapter].name+" · "+(locate(n).index+1)+"/"+locate(n).length}</strong>${tiny("pause", "pause", "Пауза")}</div>
 <div class="duel">
   <div id="f1" class="fighter">
     <div class="photo foe" style="${portraitFor(e)}"></div>
     <div class="enemyVitals"><h3>${e.boss?icon("flame"):""}${esc(e.name)}</h3><div class="meter"><i></i><b></b></div></div>
     <div class="afflictions"></div>
     <div class="intent"></div>
   </div>
   <details class="battleInfo"><summary>${icon("circle-help")} ${traits[e.id][0]}${e.law==null?"":" · "+laws[e.law][0]}</summary>
   <p>${traits[e.id][1]}${e.law==null?"":"<br>"+laws[e.law][1]}</p></details>
 </div>
 <div id="f0" class="fighter">
   <div class="photo" style="background-image:url(${portrait()})">${s.vault.active>=0?`<span class="petBadge" title="${petNames[s.vault.active]}">${petFace(s.vault.active)}<small></small></span>`:""}</div>
   <div class="heroVitals"><h3>${esc(s.profile.nickname)} <small>Ур. ${s.level}</small></h3><div class="meter"><i></i><b></b></div></div>
 </div>
 <div class="effects"></div>
 <div id="combatLog" role="status"></div>
 ${s.company.team.length?`<div class="hand">${hand()}</div>`:""}
 <div class="controls">${button("speed", s.speed + "×")}${button("strike", icon("sword") + "Раскол", "primary")}${button("guard", icon("shield") + "Защита")}${button("auto", "Авто")}</div></section>`;
  renderFight("Бой начался");
  schedule();
}
function schedule() {
  clearInterval(loop);
  if (!fight.paused && !fight.done) loop = setInterval(tick, 1050 / s.speed);
}
function renderFight(msg) {
  const f = fight;
  renderHand(f);
  battleStatus(f);
  const marker=$(".petBadge small");
  if(marker)showPetStatus(marker,f);
  [f.hp, f.enemy].forEach((value, i) => {
    const max = i ? f.e.health : f.a.health;
    $("#f" + i + " .meter i").style.width = (100 * value) / max + "%";
    $("#f" + i + " .meter b").textContent = value + " / " + max;
  });
  const heavy = f.turn % 4 === 3;
  $("#f1").classList.toggle("heavy", heavy);
  $(".intent").innerHTML =
    "<span>Ход " +
    (f.turn + 1) +
    '</span><span class="tell">' +
    [0, 1, 2, 3]
      .map(
        (i) =>
          '<b class="' +
          (i === f.turn % 4 ? "current" : "") +
          '">' +
          icon(i === 3 ? "flame" : "sword") +
          "</b>",
      )
      .join("") +
    "</span><span>" +
    (f.shield
      ? "Щит поднят"
      : heavy
        ? "Угроза!"
        : "До усил. · " + (3 - (f.turn % 4))) +
    "</span>";
  const echoReady=f.isEcho&&(f.echoGuard===f.turn||f.freeze||f.parry||f.reflect);
  if(f.isEcho&&heavy)$(".intent").lastElementChild.textContent=echoReady?"Эхо готово":"Защититесь!";
  $(".intent").classList.toggle("danger", heavy && !f.shield&&!echoReady);
  $("#f0").classList.toggle("guarded", f.shield);

  $(".battle").classList.toggle("duelPaused",f.paused);
  $("#combatLog").innerHTML = f.paused
    ? "Пауза"
    : [f.cast,f.talentLog,f.petLog,msg].filter(Boolean).join(" · ");
  for (const [key, text, cd] of [
    ["strike", moveset[s.growth.equip[0]][0], f.charge],
    ["guard", moveset[s.growth.equip[1]][0], f.guard],
  ]) {
    const el = $("[data-a=" + key + "]");
    el.disabled = cd > 0 || f.paused;
    const id=s.growth.equip[key==="strike"?0:1],duration=moveset[id][1];
    el.style.setProperty("--ready",Math.max(0,100-100*cd/duration)+"%");
    el.innerHTML=sigil(id)+"<span>"+text+"<small>"+(cd?"Ходов · "+cd:"Готово")+"</small></span>";
  }
  $("[data-a=auto]").classList.toggle("on", s.auto);
  $("[data-a=pause]").innerHTML = icon(f.paused ? "play" : "pause");
  $("[data-a=speed]").textContent = s.speed + "×";
}
function battleStatus(f){
  const badge=(label,kind="")=>`<span class="${kind}">${label}</span>`;
  $(".afflictions").innerHTML=[
    f.burn&&badge("Пламя "+f.burn,"fire"),f.poison&&badge("Яд "+f.poison,"venom"),
    f.freeze&&badge("Лёд "+f.freeze,"ice"),f.mark&&badge("Метка"),
    f.blizzard&&badge(f.blizzard.cold===3?"Раскол готов":"Холод "+f.blizzard.cold+"/3","ice"),
    f.isEcho&&badge("Эхо · "+num(Math.floor(((f.dealt||0)-(f.echoStart||0))/2)),"ice"),
    f.fracture&&badge("Разлом "+f.fracture)
  ].filter(Boolean).join("");
  $(".effects").innerHTML=[
    s.inn.left&&badge(innIcon(s.inn.meal-1)+innFood[s.inn.meal-1][1]+" · "+s.inn.left),
    f.shield&&badge("Щит","ice"),f.barrier&&badge("Барьер "+num(f.barrier),"ice"),
    f.reflect&&badge("Отражение"),f.parry&&badge("Парирование"),f.regen&&badge("Корни "+f.regen,"venom"),
    f.chain&&badge("Цепь "+f.chain),f.vow&&badge("Обет"),f.ember&&badge("Возрождение")
  ].filter(Boolean).join("");
}
function duelImpact(i,n,critical,source,tint,element){
  const target=$("#f"+i), reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const color=tint||(critical?"#ffd055":i?"#fff0c8":"#ff8b76");
  const el=document.createElement("span");
  el.className="impactNumber"+(critical?" critical":"");
  el.style.color=color;
  el.textContent=(critical?"Крит! ":"")+"−"+num(n);
  const lane=target.querySelector(".impactNumber")?Number(target.dataset.lane||0):0;
  target.dataset.lane=String((lane+1)%6);
  el.style.left=i?(critical?"50%":lane%2?"74%":"26%"):"73%";
  el.style.setProperty("--lane",critical?1:Math.floor(lane/2));
  target.append(el);
  const ms=Math.max(235,840/s.speed);
  setTimeout(()=>el.remove(),ms);
  if(reduced)return;
  el.animate([{opacity:0,translate:"0 8px"},{opacity:1,offset:.12},{opacity:1,offset:.68},{opacity:0,translate:"0 -32px"}],{duration:ms});
  const photo=target.querySelector(".photo");
  photo.animate([{filter:"brightness(1.6)",translate:(i?4:-4)+"px 0"},{filter:"brightness(1)",translate:"0 0"}],{duration:ms*.34});
  const fx=document.createElement("i");
  fx.className="impactFx";
  fx.style.color=color;
  target.append(fx);
  const angle=i?(source===2?-85:source===3?75:source===4?110:lane%2?34:-34):27;
  fx.animate([{rotate:angle+"deg",scale:"0 1"},{rotate:angle+"deg",scale:"1 1",offset:.32},{rotate:angle+"deg",scale:"1 0",opacity:0}],{duration:ms*.63}).onfinish=()=>fx.remove();
  for(let j=0;j<8;j++){
    const spark=document.createElement("i");
    spark.className="impactSpark element"+element;
    spark.style.color=color;
    target.append(spark);
    const a=j*Math.PI/4+source, r=(i?68:22)*(1+j%3*.45);
    const x=Math.cos(a)*r,y=Math.sin(a)*r;
    const path=element===2?[{translate:x+"px 45px",scale:.3},{opacity:1},{translate:x*.65+"px "+(-r)+"px",scale:1.6,opacity:0}]:
      element===3?[{translate:x+"px "+y+"px",scale:.3},{scale:1.3},{translate:x+"px "+(y-48)+"px",opacity:0}]:
      element===4?[{translate:x+"px "+(y-80)+"px",rotate:"25deg"},{translate:x*.4+"px "+y*.4+"px",rotate:"25deg",opacity:0}]:
      [{opacity:1},{translate:x+"px "+(y+15)+"px",opacity:0}];
    spark.animate(path,{duration:ms*.72,easing:"ease-out"}).onfinish=()=>spark.remove();
  }
}
// Damage buckets match the order of the saved battle breakdown.
function hit(i,n,critical=false,source=0,tint="",element=source){
  const f=fight,key=i?"enemy":"hp";
  n=Math.min(n,f[key]);
  if(!n)return;
  f[key]-=n;
  if(i){
    f.dealt=(f.dealt||0)+n;
    f.breakdown[source]+=n;
    if(critical)f.crits++;
  }else f.received=(f.received||0)+n;
  duelImpact(i,n,critical,source,tint,element);
}
function tick() {
  const f = fight;
  if (!f || f.paused || f.done) return;
  const heavy = f.turn % 4 === 3;
  f.cast = "";
  f.petLog="";
  f.talentLog="";
  petTurn(f);
  if(f.done)return;
  if (s.auto) autoPlay(f,heavy);
  if (f.done) return;
  if (s.auto && !f.charge) special();
  if (f.done) return;
  // Only regular hero attacks advance the blizzard. Resolve before enemy reactions.
  let shatter=0;
  if(f.blizzard){
    if(f.blizzard.cold===3){
      shatter=Math.ceil(f.a.attack*f.blizzard.power/100);
      f.blizzard=null;
      f.talentLog="Раскол Лёлии +"+shatter;
    }else if(++f.blizzard.cold===3)f.freeze++;
  }
  const cancelled = f.freeze > 0 || f.reflect || f.parry;
  if (s.auto && !f.guard && (!f.isEcho&&s.growth.equip[1]===5?f.hp<=f.a.health*.7:heavy&&!cancelled)) guard();
  if(f.done)return;
  if(heavy&&s.mastery[23]){f.mark=true;f.talentLog="Дух чащи"}
  const crit = f.e.id !== 17 && (f.mark || Math.random() < f.a.crit),
    raw = Math.ceil(
      f.a.attack *
        (crit ? f.a.critical : 1) *
        (f.e.id === 11 && f.turn < 2
          ? 0.5
          : f.e.id === 14
            ? 0.8
            : f.e.id === 3
              ? 0.7
              : 1),
    );
  if(crit)countJob(s,8);
  const dmg=talentStrike(f,landDamage(f,Math.ceil(raw*(f.fracture?1.25:1))),crit);
  if(f.fracture)f.fracture--;
  f.mark = false;
  const fire = f.burn ? Math.ceil(f.a.attack * .7*(1+talentRatio(s,4))) : 0;
  const venom = f.poison ? Math.ceil(f.a.attack*55/100*(1+talentRatio(s,19))) : 0;
  if (f.burn) f.burn--;
  if (f.poison) f.poison--;
  if (f.regen) {
    f.regen--;
    const total = f.hp + Math.ceil(f.a.health*.1);
    f.barrier += Math.max(0,total-f.a.health);
    f.hp = Math.min(total,f.a.health);
  }
  hit(1,dmg,crit);
  if(fire)hit(1,fire,false,2,"#ff9042");
  if(venom)hit(1,venom,false,3,"#a4f568");
  if(shatter)hit(1,shatter,false,4,"#83eaff");
  sound(95, 0.15, "triangle");
  if (!f.enemy) return finish(true);
  if(f.isEcho&&heavy){
    releaseEcho(f,cancelled||f.echoGuard===f.turn);
    if(!f.enemy)return finish(true);
  }
  if(heavy)f.hp=Math.min(f.a.health,f.hp+Math.ceil(f.a.health*talentRatio(s,14)));
  let multiplier = heavy ? 2.3 : 1;
  let armor = f.a.block;
  const id = f.e.id;
  if (id === 9 && f.turn === 1) multiplier *= 2;
  if (id === 10 && f.turn % 3 === 2) armor = 0;
  if (id === 12 && f.enemy < f.e.health / 2) multiplier *= 1.35;
  if (id === 15 && f.turn % 3 === 2) multiplier *= 1.5;
  if (id === 16 && heavy && !f.shield && !cancelled) f.charge++;
  if (id === 0 && f.hp < f.a.health / 2) multiplier *= 1.25;
  if ((id === 1 || id === 6) && f.turn === 0) multiplier = 2;
  if (id === 4) multiplier *= 1 + 0.05 * f.turn;
  if (id === 5 && heavy) {
    multiplier = 3;
    armor = 0;
  }
  if (id === 8 && f.enemy < f.e.health / 2) multiplier *= 1.4;
  if (heavy && !f.shield && !cancelled) {
    if (id === 2 && !venom)
      f.enemy = Math.min(f.e.health, f.enemy + Math.ceil(0.07 * f.e.health));
    if (id === 7) f.charge += 2;
  }
  multiplier*=landAttack(f,cancelled,venom,fire);
  if(f.e.law===5 && f.turn%5===4)armor=0;
  const mitigation = heavy ? 1 + talentRatio(s,13) : 1;
  let taken = Math.ceil(f.e.attack * multiplier * (1 - armor) * (f.shield ? 0.2 : 1) / mitigation);
  if (f.freeze) {
    f.freeze--;
    taken = 0;
    f.cast = "Удар заморожен";
  } else if (f.parry) {
    f.parry=false;
    taken=0;
    const riposte=Math.ceil(f.a.attack*(heavy?3:1.2));
    if(awakened(10)) f.mark=true;
    hit(1,riposte,false,5);
    f.cast="Парирование · "+riposte;
    if(!f.enemy) return finish(true);
  } else if (f.reflect) {
    f.reflect = false;
    taken = 0;
    const reflected = Math.ceil(f.e.attack * multiplier);
    hit(1,reflected,false,5);
    f.cast = "Отражено · " + reflected;
    if (!f.enemy) return finish(true);
  }
  if (taken && f.chain) {
    f.chain--;
    taken=Math.ceil(taken/2);
  }
  taken=packDefend(f,taken,heavy);
  if(!f.enemy)return finish(true);
  const absorbed = Math.min(taken,f.barrier);
  f.absorbed+=absorbed;
  f.barrier -= absorbed;
  taken -= absorbed;
  if (taken) hit(0, taken);
  if(absorbed)f.cast=(f.cast?f.cast+" · ":"")+"Барьер −"+num(absorbed);
  if (!f.hp && f.vow) {
    f.vow = false;
    f.hp = Math.ceil(f.a.health / 4);
    if (awakened(7)) {
      f.used = new Set([7]);
      f.echo=null;
    }
    f.cast = "Аурия · Возвращение к жизни";
  }
  revivePhoenix(f);
  if(!f.hp&&f.ember){f.hp=Math.ceil(f.a.health*f.ember);f.ember=0;f.cast="Возрождение феникса"}
  if(f.hp&&taken&&s.mastery[11]){
    hit(1,Math.ceil(f.a.attack*talentRatio(s,11)),false,5);
    if(!f.enemy)return finish(true);
  }
  f.shield = false;
  f.turn++;
  f.guard = Math.max(0, f.guard - 1);
  f.charge = Math.max(0, f.charge - 1);
  if (!f.hp) return finish(false);
  renderFight(
    (crit && dmg ? "Критический удар! " : "Урон ") + (dmg+fire+venom+shatter) + " · Получено " + taken,
  );
}
function finish(win) {
  const f = fight;
  if (f.done) return;
  clearInterval(loop);
  f.done = true;
  logFight(f,win);
  if(win)innWin();
  function resolveSideBattle(action){
    trackLoot(action);
    if(dialog.open)dialog.querySelector(".body")?.insertAdjacentHTML("afterbegin",battleReport(s.growth.reports[0]));
  }
  if(f.e.hall)return resolveSideBattle(()=>finishHall(f,win));
  if(f.e.primal)return resolveSideBattle(()=>finishPrimal(f,win));
  if (win) earnBond(s.company.team,1);
  if (win && !f.arena) s.kills[f.e.id]++;
  if(win)recordPatron(f);
  if(f.tower)return resolveSideBattle(()=>finishTower(f,win));
  if(f.isEcho)return resolveSideBattle(()=>finishEcho(win));
  if (f.trip) return resolveSideBattle(()=>finishJourney(f, win));
  const fresh = f.n === s.stage && !f.arena;
  const unlocked = win && fresh && outposts.find(o => o.stage === s.stage + 1);
  const end = fresh && locate(f.n).boss;
  const before=win&&beforeLoot();
  const reward = win ? victory(s, f.n, f.arena) : null;
  save();
  header();
  sound(win ? 680 : 120, 0.65);
  const again = win ? (f.arena ? "arena" : fresh ? "next" : "home") : "retry";
  const nextLevel=chapterLevel(locate(s.stage).chapter);
  const chain = s.auto && win && fresh && !end;
  stage.innerHTML = `<section class="result center">
 <div class="eyebrow">${f.e.name}</div>
 <h2>${win ? (end ? (s.stage % cycleSize ? "Глава пройдена" : "Корона собрана") : "Победа") : "Поражение"}</h2>
 ${
   win
     ? `<h3>${coin} ${reward.gold} &nbsp; +${reward.xp} опыта ${reward.diamonds ? gem + " " + reward.diamonds : ""}</h3>
 ${reward.item ? `<div class="drop" ${color(reward.item)}>${art(reward.item)} ${itemName(reward.item)} · ${itemRarities[reward.item.rarity].name}</div>` : `<p>Добыча разобрана · +${reward.metal} металла</p>`}
 ${unlocked ? "<p>Северный тракт · открыто место «" + unlocked.name + "»</p>" : ""}
 ${reward.study ? "<small>"+reward.study+"</small>":""}
 ${reward.discovered ? "<p>Новая запись в оружейной</p>" : ""}
 ${reward.levels ? "<h3>Новый уровень · " + s.level + "</h3>" : ""}${xpBar()}
 <p>${end ? (s.stage % cycleSize ? "Страж главы побеждён!" : "Корона восстановлена. Впереди новый круг испытаний!") : ""}</p>`
     : "<p>Наденьте добычу в рюкзаке или улучшите умения. За поражение вы ничего не теряете.</p>"
 }
 ${end&&win&&s.level<nextLevel?"<p>Следующая глава откроется на уровне "+nextLevel+"</p>":""}
 ${end&&win&&pendingChapters().length?button("chapterGifts",campaignIcon(0)+"Свитки за главы","claimBanner"):""}
 ${battleReport(s.growth.reports[0])}
 ${button(again, win ? (chain ? "Далее через 3 с" : f.arena ? "На арену" : fresh ? "Продолжить" : "К главам") : "Ещё раз", "primary")}
 <div class="actions">${button("home", "В лагерь")}${button("resultBag", "Рюкзак")}${button("report","Отчёт")}</div></section>`;
  if(win)receivedLoot(before,!chain);
  if (chain){
    repeatTimer = setTimeout(() => start(s.stage), 3000);
    $(".battleReport").addEventListener("toggle",()=>{
      clearTimeout(repeatTimer);
      $('[data-a="next"]').textContent="Продолжить";
    },{once:true});
  }
}
function leave() {
  clearInterval(loop);
  clearTimeout(repeatTimer);
  fight = null;
  document.body.classList.remove("fighting");
  selected = locate(s.stage).chapter;
  home();
}
function act(k, i) {
  if (document.body.inert) return;
  if (fight) {
    if (fight.done) {
      if (k === "next") return start(s.stage);
      if (k === "retry") return start(fight.n, fight.arena);
      leave();
      if(k==="chapterGifts")return chapterGifts();
      if (k === "resultBag") bag();
      if(k==="report") reports();
      if (k === "arena") arena();
      return;
    }
    if (k === "leave") {
      if(fight.e.hall){const page=fight.e.hall;leave();guild(page,"Отступление · попытка потрачена");return}
      if(fight.e.primal){const m=fight.e.map;leave();lands(s.vault.active,m);return}
      if(fight.tower){leave();tower();return}
      if(fight.isEcho){leave();echoes();return}
      const trip = fight.trip;
      leave();
      if (trip) journey();
      return;
    }
    if (k === "playAlly") return playAlly(i);
    if (k === "pause") fight.paused = !fight.paused;
    if (k === "auto") s.auto = !s.auto;
    if (k === "speed") s.speed = s.speed === 1 ? 2 : s.speed===2 ? 4 : 1;
    if (k === "strike" && !fight.charge && !fight.paused) return special(true);
    if (k === "guard" && !fight.guard && !fight.paused) return guard();
    if (k === "pause" || k === "speed") schedule();
    renderFight("Бой продолжается");
    save();
    return;
  }
  const actions = {
    ...stashActions,packType:i=>{if(i>=0&&i<4){packFilter=i;bag()}},...innActions,
    realm, hunts: huntBoard, track, bolt, abandon, chaseStart, chaseBrief, huntStop, scoutMove, badges, badge,
    company, altar, odds, invoke, skipRite, school, inspectAlly, swap, lead, squads, pickCrew, crewEdit, storeTeam, recall,
    tourney, enterMatch, chooseUnit, challenge, retireMatch,
    chat:foxChat.open, north, rebuild, assign, loadWagon, roadRoute, roadLoad, sendWagon, takeWagon,
    map: worldMap,chapterLock,chapterGifts,claimChapter,
    journal,
    mastery,
    invest,
    respec, clearBranch, undoTalent, libraryOf, collectTome,
    album,
    enchant,enchantList,lockRune,rollRune,decideRune,chainForge,chainCommit,craft,gearForge,chooseGear,fromGear,gearRates,smithFill,smithHelp,forgeBatch,confirmForge,resumeForge:()=>showForge(),
    pattern,
    pin,
    filters,
    filter: (i) => {
      s.filter = i;
      update(bag);
    },
    journey,
    begin: beginJourney,
    bless,
    bank,
    route: march,
    march: () => march(),
    download: downloadSave,
    upload: () => $("#loadFile").click(),
    restore: () => {
      if (!incoming) return;
      Object.assign(s, incoming);
      previousPower=null;unseenLoot.clear();saveFlags();
      incoming = null;
      dialog.close();
      save();
      leave();
    },
    hero,
    bag,
    arena,
    skills,
    settings,resetProgress,startFresh,installGuide,installApp,
    quests: tasks,
    idle,chestLog,
    forge,
    help,
    node,
    item,
    socket:i=>{batchSize=1;showHero(openSlot===i?-1:i)},
    fit:i=>{
      const it=s.bag.items[i];
      if(!it||it.type!==openSlot)return;
      equip(it);
      update(()=>showHero(openSlot));
    },
    close: () => dialog.close(),
    home: () => {
      dialog.close();
      leave();
    },
    select: (i) => {
      dialog.close();
      selected = i;
      home();
    },
    return: leave,
    battle: () => start(Math.min(s.stage, currentStage()+regions[selected].length-1)),
    start: (i) => start(i),
    duel: () => start(0, s.arena + 1),
    story,
    sound: () => {
      s.sound = !s.sound;
      save();
      header();
      if (dialog.open) settings();
    },
    collect: () => {
      const reward = collectIdle(s);
      if (!reward.minutes) return;
      dialog.close();
      notify(receipt(reward));
      update(home);
    },
    equip: (i) => {
      equip(s.bag.items[i]);
      update(bag);
    },
    remove: (i) => {
      if (s.bag.items.length >= 25) return warn("Освободите место в рюкзаке");
      s.bag.items.push(s.bag.equipped[i]);
      s.bag.equipped[i] = null;
      update(()=>showHero(i));
    },
    best: () => {
      for(const it of bestGear()){
        markSeen(gearKey(it));
        equip(it);
      }
      update(hero);
    },
    destroy: (i) => {
      if (s.bag.items[i].pinned) return;
      salvage(s,s.bag.items.splice(i,1)[0]);
      update(bag);
    },
    scrap: () => {
      const {list,groups}=gearView(),items=list.filter(({it})=>!it.pinned);
      if(!items.length)return;
      const metal=items.reduce((sum,{it})=>sum+metalValue(it),0);
      modal("Разобрать вещи?",`<h3>${groups[packFilter][0]} · ${items.length} шт.</h3>
        <p>Надетые вещи, предметы под замком и вещи вне выбранной категории останутся.</p>
        ${button("confirmScrap","Разобрать за "+treasureArt(10)+num(metal)+dustArt+items.reduce((sum,{it})=>sum+dustYield(it),0),"primary")}`,"bag");
    },
    confirmScrap: () => {
      const items=new Set(gearView().list.map(row=>row.it).filter(it=>!it.pinned));
      for(const it of items)salvage(s,it);
      s.bag.items=s.bag.items.filter(it=>!items.has(it));
      update(bag);
    },
    upgrade: () => {
      const cost = 25 * (1 + s.forge);
      if (s.bag.metal < cost)
        return warn("Не хватает металла. Разберите лишние предметы.");
      s.bag.metal -= cost;
      s.forge++;
      update(forge);
    },
    ...warActions,
    ...jewelActions,
    ...capitalActions,...giftActions,...starActions,firstPay,firstTake,previewFirst,
    ...growthActions,
    ...travelActions,
    echoes,echoFight,echoPick,
    claim,supplies,pets,petTrain,petEquip,petStance,attune,
    ...hallActions,
  };
  if(lootActions.has(k))return trackLoot(()=>actions[k]?.(i));
  actions[k]?.(i);
}
function update(view) {
  save();
  header();
  view();
}
function warn(msg) {
  let el = $("#warning");
  if (!el) {
    el = document.createElement("p");
    el.id = "warning";
    el.role = "alert";
    $(".body").prepend(el);
  }
  el.textContent = msg;
  dialog.scrollTop = 0;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a]");
  if (!b) return;
  const [k, i] = b.dataset.a.split(":");
  if(k==="wild" && dialog.open){
    const [_,key,...args]=b.dataset.a.split(":");
    const run=()=>wildActions[key]?.(...args.map(Number));
    if(key==="hatch"){const before=beforeLoot();run();receivedLoot(before,false)}
    else if(key==="arrive")trackLoot(run);else run();
    sound();return;
  }
  if(b.classList.contains("cityPin"))pressBuilding(b,()=>act(k,Number(i)));
  else act(k, Number(i));
  sound();
});
dialog.addEventListener("close",stopWar);
dialog.addEventListener("close",()=>dialog.querySelector(".lootCurtain")?.remove());
dialog.addEventListener("close",()=>{
  const intro=$(".intro[data-level]");
  if(!fight&&intro&&(Number(intro.dataset.level)!==s.level||Number(intro.dataset.xp)!==s.xp))home();
});
dialog.addEventListener("click", (e) => {
  if (
    e.target === dialog &&
    (e.clientX < dialog.getBoundingClientRect().left ||
      e.clientX > dialog.getBoundingClientRect().right ||
      e.clientY < dialog.getBoundingClientRect().top ||
      e.clientY > dialog.getBoundingClientRect().bottom)
  )
    dialog.close();
});
dialog.addEventListener("submit", (e) => {
  e.preventDefault();
  const data = new FormData(e.target),
    nickname = data.get("nickname").trim(),
    gender = data.get("gender");
  if (!nickname) return warn("Введите имя героя");
  const price =
    (nickname !== s.profile.nickname ? 25 : 0) +
    (gender !== s.profile.gender ? 10 : 0);
  if (s.renamed && price > diamondBalance())
    return warn("Не хватает алмазов");
  if (s.renamed) spendDiamonds(price);
  if (price) s.renamed = true;
  Object.assign(s.profile, { nickname, gender });
  dialog.close();
  update(home);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && fight && !fight.done && !fight.paused) act("pause");
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && fight && !fight.done) act("pause");
});
$("#sparks").innerHTML = Array.from(
  { length: 34 },
  () =>
    `<i style="left:${Math.random() * 100}%;bottom:${Math.random() * 60}%;animation-delay:-${Math.random() * 10}s"></i>`,
).join("");
save();
home();
$("#brandLoad")?.remove();
if(location.hash==="#install")installGuide();
window.addEventListener("hashchange",()=>{if(location.hash==="#install"&&!fight)installGuide()});
setInterval(clock, 1000);
watchOnline();
let incoming;
function downloadSave() {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(s)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "BlackFox-" + s.level + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
dialog.addEventListener("change", async (e) => {
  if (e.target.id !== "loadFile") return;
  const file = e.target.files[0];
  if (!file) return;
  try {
    if (file.size > 200000) throw new Error();
    const state = parseSave(await file.text());
    if (!dialog.open || !e.target.isConnected) return;
    incoming = state;
    modal(
      "Заменить прогресс?",
      `<p>Герой из файла • ${esc(state.profile.nickname)}, уровень ${state.level}.</p><p>Текущее сохранение будет заменено. Сначала можно скачать его копию.</p><div class="actions">${button("download", "Скачать копию")}${button("restore", "Заменить", "primary")}</div>`,
      "settings",
    );
  } catch {
    e.target.value = "";
    warn("Не удалось прочитать сохранение BlackFox.");
  }
});
