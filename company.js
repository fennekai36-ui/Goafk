const allies = [
  ["Руна","Метка","Стрела наносит 100% атаки и помечает цель. Следующий обычный удар станет критическим. Волк может перехватить метку.", "Метка останется и после укуса волка."],
  ["Бран","Отражение","Отменяет следующий удар врага вместе с его эффектами. Возвращает врагу весь урон до защиты.", "Сразу готовит приём поддержки."],
  ["Мира","Настой","Восстанавливает 30% здоровья. Излишек превращается в барьер до конца боя.", "Сразу готовит атакующий приём."],
  ["Север","Укус","Наносит 130% атаки. По метке Руны расходует её и наносит 350% атаки.", "Укус лечит на половину нанесённого урона."],
  ["Тень","Казнь","Добивает врага с 15% здоровья или меньше. Иначе наносит 140% атаки.", "Порог казни повышается до 25%."],
  ["Зара","Поджог","Три хода наносит по 70% атаки. Лёд Эйра мгновенно взрывает оставшееся пламя с двойным уроном.", "Пламя горит ещё один ход."],
  ["Эйр","Стужа","Враг пропускает следующий удар со всеми эффектами. Взрывает горение Зары.", "Враг пропускает два удара."],
  ["Аурия","Обет","До конца боя один раз спасает от гибели и возвращает 25% здоровья.", "При спасении возвращает в руку обе карты союзников."],
  ["Мор","Жертва","Отдайте половину текущего здоровья за удар в 300% атаки. Оставляет минимум 1 ед. здоровья.", "Потерянное здоровье превращается в барьер."],
  ["Стриж","Пикирование","Сокол наносит 90% атаки и ставит метку для Севера. Если метка уже есть, наносит 240% атаки.","Сразу готовит атакующий приём."],
  ["Аки","Парирование","Отменяет следующий удар. В ответ наносит 120% атаки, против усиленного удара — 300%.","После выпада ставит метку."],
  ["Торн","Разряд","Получите барьер в 15% здоровья. Если барьер уже есть, наносит ещё и двойной урон от атаки.","Восстанавливает приём поддержки."],
  ["Лира","Эхо","Возвращает в руку последнюю сыгранную карту, кроме обета Аурии и самого «Эха». Порядок применения важен.","Вместе с картой возвращает 15% здоровья."],
  ["Риф","Якорь","Бросок цепи наносит 100% атаки. Два следующих удара врага вдвое слабее.","Цепь действует ещё один удар."],
  ["Ива","Корни","Три хода возвращает по 10% здоровья перед ударом врага. Избыток переходит в барьер.","Первый ход опутывает врага и срывает его удар."],
  ["Ворон","Отрава","Четыре хода яд наносит по 55% атаки. Пока яд действует, зверь не может лечиться.","Действие яда длится шесть ходов."],
  ["Сол","Рассвет","Удар наносит 150% атаки и ещё двойную величину накопленного барьера. Барьер исчезает.","Сохраняет половину барьера."],
  ["Искра","Пламя","Дракон наносит 140% атаки и поджигает цель на два хода. На отравленной цели взрывает все остатки яда.","Добавляет два хода горения."],
];

for(const {name,skill,info,awake} of legends)allies.push([name,skill,info,awake]);
const schools = ["Стражи", "Авангард","Прилив","Дюны","Стужа"];
const roles = [
  ["Стрелок","Помечает цель. Следующий удар по ней нанесёт на 3 больше.","Герой начинает с меткой на цели."],
  ["Защитник","Даёт 3 щита союзнику с наименьшим здоровьем.","Герой начинает бой с барьером в 12% здоровья."],
  ["Целитель","Лечит самого раненого на 4.","Три хода лечения в начале боя."],
  ["Дуэлянт","Бьёт на 3 сильнее по цели с половиной здоровья или меньше.","атакующий приём готов сразу."],
  ["Чародей","Наносит по 2 урона остальным врагам.","Враг горит первые два хода."],
  ["Ловчий","Ослабляет следующий удар цели на 3.","Первый удар врага вдвое слабее."],
];
const rolesById = [0,1,2,3,3,4,5,2,1,0,3,1,2,5,2,5,0,4];
rolesById.push(...legends.map(entry=>entry.role));
const roleOf = i => roles[rolesById[i]];
const blankRoster = () => Array(allies.length).fill(0);
function newCompany() {
  return { copies:blankRoster(), shards:blankRoster(), team:[], seals:3, minutes:0, bond:blankRoster(),
    school:1, tour:0, squads:[[],[],[]], match:null };
}
function expandCompany(c) {
  if(c.copies.length===9) {
    c.copies.push(...Array(9).fill(0));
    c.seals+=3;
    c.school=1;
  }
  while(c.copies.length<allies.length)c.copies.push(0);
  if(c.bond)while(c.bond.length<allies.length)c.bond.push(0);
  if(c.shards)while(c.shards.length<allies.length)c.shards.push(0);
  return {...newCompany(),...c};
}
function validateCompany(c, check, integer) {
  check(Array.isArray(c?.copies) && [9,18,45,allies.length].includes(c.copies.length));
  const size=c.copies.length;
  const copies=c.copies.map(n=>integer(n));
  function lineup(ids) {
    check(Array.isArray(ids) && ids.length<=3 && new Set(ids).size===ids.length);
    const team=ids.map(i=>integer(i,size-1));
    check(team.every(i=>copies[i]));
    return team;
  }
  const clean=expandCompany({copies,team:lineup(c.team),seals:integer(c.seals),minutes:integer(c.minutes,119)});
  if(size===9) return clean;
  check(Array.isArray(c.bond) && c.bond.length===size);
  clean.bond=c.bond.map(n=>integer(n));
  while(clean.bond.length<allies.length)clean.bond.push(0);
  if(size>=45){
    check(Array.isArray(c.shards)&&c.shards.length===size);
    clean.shards=c.shards.map(n=>integer(n));
    while(clean.shards.length<allies.length)clean.shards.push(0);
  }
  clean.school=integer(c.school,schoolOf(size-1));
  clean.tour=integer(c.tour);
  check(Array.isArray(c.squads) && c.squads.length===3);
  clean.squads=c.squads.map(lineup);
  if(c.match!=null) {
    const ids=lineup(c.match.ids), history=c.match.history;
    check(ids.length===3 && typeof history==="string" && /^[0-8]{0,17}$/.test(history));
    const level=integer(c.match.level,clean.tour);
    check(Array.isArray(c.match.ranks) && c.match.ranks.length===3);
    const ranks=c.match.ranks.map(n=>integer(n));
    const boost=c.match.boost??[0,0,0];
    check(Array.isArray(boost)&&boost.length===3);
    clean.match={ids,level,history,ranks,boost:boost.map(x=>integer(x))};
    const duel=replayMatch(clean.match);
    check(duel && !duel.result);
  }
  return clean;
}
function grantSeals(c, count) {
  const grant=count;
  c.seals+=grant;
  return grant;
}
function earnBond(ids,n) {
  for(const id of ids) s.company.bond[id]=s.company.bond[id]+n;
}
function command(f) {
  const c=s.company, id=c.team[0];
  if(!(c.bond[id]>=5)) return;
  f.cast="Командир · "+allies[id][0];
  switch(rolesById[id]) {
    case 0: f.mark=true; break;
    case 1: f.barrier=Math.ceil(f.a.health*.12); break;
    case 2: f.regen=3; break;
    case 3: f.charge=0; break;
    case 4: f.burn=2; break;
    case 5: f.chain=1; break;
  }
}
// Keep the original atlas IDs stable when a school gains another companion.
const schoolOf=i=>i===45?4:Math.floor(i/9);
function face(i) {
  if(i===45)return '<i class="allyFace lelia"></i>';
  return `<i class="allyFace${" "+["guardians","vanguard","tide","dune","frost"][Math.floor(i/9)]}" style="background-position:${i%3*50}% ${Math.floor(i%9/3)*50}%"></i>`;
}
function schoolIds(group) {
  return allies.map((_,i)=>i).filter(i=>schoolOf(i)===group);
}
const roleIcons=["compass","shield","heart","swords","flame","mountain"];
function cardArt(i,prize=""){
  const c=s.company,n=c.copies[i],q=quality[i],pos=c.team.indexOf(i);
  const level=n?follower(s,i).level:0;
  const stars=n>5?"★ ×"+n:"★".repeat(n);
  const badge=pos===0?icon("crown"):pos>0?"◆ "+(pos+1):"";
  const ready=n&&c.shards[i]>=starPrice(n);
  return `<span class="relicCard q${q}${n?"":" undiscovered"}${prize?" pulled":""}">
    ${face(i)}<span class="gilt"></span>
    <span class="bannerGrade">${grades[q]}</span>
    ${!n&&!prize&&c.shards[i]?`<span class="cardLevel">${num(c.shards[i])} оск.</span>`:""}
    ${n&&!prize?`<span class="cardLevel">Ур. ${level}</span>`:""}
    ${badge&&!prize?`<span class="crewMark">${badge}</span>`:""}
    <span class="starLine">${prize||stars||icon("lock-keyhole")}${ready&&!prize?icon("chevrons-up"):""}</span>
    <span class="inscription"><strong>${allies[i][0]}</strong><span>${icon(roleIcons[rolesById[i]])}${roleOf(i)[0]}</span></span>
  </span>`;
}
function allyCard(i) {
  const c=s.company,n=c.copies[i],pos=c.team.indexOf(i);
  const label=[allies[i][0],roleOf(i)[0],grades[quality[i]],n?"Уровень "+follower(s,i).level+", звёзд "+n:"Не призван",
    pos===0?"Командир":pos>0?"В отряде":""].filter(Boolean).join(", ");
  return button("inspectAlly:"+i,cardArt(i),"folio",'aria-label="'+label+'"');
}
function lineFaces(ids) {
  return Array.from({length:3},(_,k)=>ids[k]===undefined ? '<i class="emptyFace">+</i>' : face(ids[k])).join("");
}
let rosterFilter=null;
function rosterOrder(group){
  const c=s.company,g=s.growth;
  const ids=group===null?allies.map((_,i)=>i):schoolIds(group);
  const levels=ids.reduce((table,i)=>{
    if(c.copies[i])table[i]=follower(s,i).level;
    return table;
  },{});
  return ids.sort((a,b)=>(levels[b]||0)-(levels[a]||0)||c.copies[b]-c.copies[a]||
    (c.copies[a]?g.xp[b]-g.xp[a]:c.shards[b]-c.shards[a])||quality[b]-quality[a]||a-b);
}
function company() {
  const inspected=dialog.open&&dialog.querySelector(".gallery")?.dataset.ally;
  if(!dialog.open)rosterFilter=null;
  const c=s.company,ids=rosterOrder(rosterFilter);
  const count=ids.filter(i=>c.copies[i]).length;
  const leader=c.team[0];
  const section=(title,rows)=>rows.length?`<div class="rosterHeading">${title}<small>${rows.length}</small></div>${rows.map(allyCard).join("")}`:"";
  const tabs=["Все герои",...schools].map((name,index)=>{
    const all=index===0,j=all?schools.length:index-1;
    return button("school:"+j,(all?icon("users-round"):face(j*9))+"<small>"+name+"</small>","",'aria-pressed="'+(rosterFilter===(all?null:j))+'"');
  });
  modal("Спутники",`<section class="roster">
    <div class="companyPanel">
    ${toolsRow([["squads","Мой отряд",atlas(3)],["tourney","Турнир",painted(3),c.match?"•":""],["errands","Поручения",painted(4),s.growth.errand?"•":""],["scribe","Книги",sigil(9)]])}
    <div class="schoolTabs">${tabs.join("")}</div>
    ${button("altar",icon("sparkles")+"Алтарь призыва <small>Печати · "+c.seals+"</small>"+icon("chevron-right"),"altarLink")}
    <div class="captainNote">Собрано ${count}/${ids.length}${leader===undefined?"":" · Командир "+allies[leader][0]}</div>
    </div>
    <div class="allyGrid">${section("Полученные",ids.slice(0,count))}${section("Не получены",ids.slice(count))}</div>
    </section>`,"",true);
  if(inspected)dialog.querySelector(`.folio[data-a="inspectAlly:${inspected}"]`)?.scrollIntoView({block:"nearest"});
}
function school(i) {
  if(i!==schools.length&&!schools[i])return;
  rosterFilter=i===schools.length?null:i;
  company();
}
function inspectAlly(i) {
  const [,skill,info,upgrade]=allies[i];
  const {team,copies,bond}=s.company;
  const count=copies[i], r=roleOf(i);
  const choices=!count?"":team.includes(i)?button("swap:"+i,icon("minus")+"Из отряда")+(team[0]!==i?button("lead:"+i,icon("crown")+"В командиры"):""):
    team.length<3?button("swap:"+i,icon("plus")+"В отряд"):`<small>Заменить</small>`+team.map((j,k)=>button("swap:"+(i+allies.length*(k+1)),face(j)+"<small>"+allies[j][0]+"</small>","swapTarget",'aria-label="Вместо '+allies[j][0]+'"')).join("");
  const q=quality[i],group=schoolOf(i);
  if(!dialog.open||(rosterFilter!==null&&group!==rosterFilter))rosterFilter=null;
  const fromSquad=dialog.open&&team.includes(i)&&dialog.querySelector(".squads,.gallery[data-crew]");
  const ids=fromSquad?team:rosterOrder(rosterFilter),pos=ids.indexOf(i);
  const f=count?follower(s,i):null;
  const state=team[0]===i?"Командир":team.includes(i)?"В отряде":count?"В резерве":"Не призван · Осколки "+num(s.company.shards[i]);
  modal(schools[group],
    `<div class="allyDetail dossier q${q}">
    <div class="gallery" data-ally="${i}" ${fromSquad?"data-crew":""}>
      ${tiny("inspectAlly:"+ids.at(pos-1),"chevron-left","Предыдущий спутник")}
      <div class="allyHero q${q}">
        ${face(i)}
        <div class="allyBio">
          <small><b>${grades[q]}</b> ${gradeNames[q]}</small>
          <strong>${allies[i][0]}</strong>
          <span>${icon(roleIcons[rolesById[i]])} ${r[0]}</span>
          ${f?`<em>${count>5?"★ ×"+num(count):"★".repeat(count)}</em>`:""}
          <small>${state}</small>
        </div>
      </div>
      ${tiny("inspectAlly:"+ids[(pos+1)%ids.length],"chevron-right","Следующий спутник")}
    </div>
    ${f?`<div class="cardAttrs">${[f.force,f.life,f.skill].map((n,j)=>`<span>${icon(["sword","shield","zap"][j])}<b>${num(n)}</b><small>${attrNames[j]}</small></span>`).join("")}</div>`:""}
    <section class="allyBody">
      ${choices?`<div class="swap">${choices}</div>`:""}
      <div class="cardLore"><p><b>${skill}.</b> ${info}</p>
      <p class="${count>=3?"lit":""}">${icon("sparkles")} <b>${count>=3?"Пробуждён":"На 3 ★"}</b> · ${upgrade}</p></div>
      ${f?starPanel(i):button("altar",icon("sparkles")+"К алтарю","line")}
      <div class="allyPaths">
        ${f?button("schoolDesk:"+i,sigil(9)+`<span>Обучение<small>Ур. ${f.level} · ${s.growth.pending[i]?"Рост":Math.floor(f.xp*100/f.need)+"%"}</small></span>`):""}
        ${button("heirloom:"+i,heirArt(i)+"<span>Артефакт<small>"+signatures[i][0]+(s.war.levels[i]?" · +"+s.war.levels[i]:"")+"</small></span>")}
      </div>
      <details class="allyNotes"><summary>Верность · ${num(bond[i])} &nbsp; / &nbsp; Турнир</summary>
      <p class="${bond[i]>=5?"lit":""}"><b>Командир.</b> С 5 очками верности действует эффект. ${r[2]}</p>
      <p><b>Турнир.</b> ${r[1]}</p><p>Рост характеристик от редкости · +${bonuses[q]}%</p></details>
    </section>
    </div>`,fromSquad?"squads":"company");
  bindGallery(dialog.querySelector(".gallery"));
}
function bindGallery(gallery){
  const turn=next=>gallery.querySelector(next?"button:last-child":"button:first-child").click();
  let start;
  gallery.onpointerdown=e=>{
    if(e.pointerType==="touch"&&e.isPrimary&&!e.target.closest("button"))start={x:e.clientX,y:e.clientY};
  };
  gallery.onpointercancel=()=>{start=null};
  gallery.onpointerup=e=>{
    if(!start||!e.isPrimary)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    start=null;
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5)turn(dx<0);
  };
}
function swap(code) {
  const c=s.company, i=code%allies.length, slot=Math.floor(code/allies.length)-1;
  if(!c.copies[i]) return;
  if(c.team.includes(i)) c.team.splice(c.team.indexOf(i),1);
  else if(c.team.length<3) c.team.push(i);
  else if(slot>=0 && slot<3) c.team[slot]=i;
  update(dialog.querySelector(".gallery[data-crew]")?squads:company);
}
function lead(i) {
  const t=s.company.team;
  if(!t.includes(i)) return;
  t.unshift(t.splice(t.indexOf(i),1)[0]);
  update(squads);
}
function squads(){
  const c=s.company,leader=c.team[0];
  const cards=Array.from({length:3},(_,j)=>{
    const i=c.team[j];
    if(i===undefined)return button("pickCrew:"+c.team.length,icon("plus")+"Выбрать","crewEmpty");
    return `<div>${allyCard(i)}<small>Верность ${c.bond[i]}</small>
      <div class="crewActions">${j?tiny("lead:"+i,"crown","Назначить командиром · "+allies[i][0]):""}
      ${button("pickCrew:"+j,j?icon("users-round"):"Заменить","",'aria-label="Заменить · '+allies[i][0]+'"')}</div></div>`;
  });
  const slots=c.squads.map((ids,j)=>{
    const active=ids.length&&ids.join()===c.team.join();
    const saveBtn=button("storeTeam:"+j,ids.length?"Обновить":"Сохранить","",c.team.length?"":"disabled");
    return `<div class="crewSlot"><b>${j+1}</b><span>${ids.length?lineFaces(ids):"Пусто"}</span>
      ${active?'<strong>Выбран</strong>':(ids.length?button("recall:"+j,"Взять"):"")+saveBtn}</div>`;
  });
  modal("Мой отряд",`<section class="squads">
    <div class="crewCards">${cards.join("")}</div>
    ${leader===undefined?button("altar","Алтарь призыва","line"):`<div class="crewAura"><b>${icon("crown")}${allies[leader][0]} · ${c.bond[leader]>=5?"Командир":"Нужна верность 5"}</b>${roleOf(leader)[2]}</div>`}
    <div class="crewSaved">${slots.join("")}</div>
    <div class="crewModes">${button("warHall",atlas(3)+"Составы 5 × 5")}${button("tourney",painted(3)+"Турнир 3 × 3")}</div>
    </section>`,"company");
}
function pickCrew(j){
  const c=s.company,i=c.team[j];
  if(j<0||j>2||j>c.team.length)return;
  const reserve=rosterOrder(null).filter(k=>c.copies[k]&&!c.team.includes(k));
  modal(i===undefined?"Пополнение":"Вместо · "+allies[i][0],`
    ${i===undefined?"":button("crewEdit:"+j,icon("minus")+"Убрать из отряда","line")}
    ${reserve.length?`<div class="allyGrid">${reserve.map(k=>button("crewEdit:"+(3*(k+1)+j),cardArt(k),"folio")).join("")}</div>`:
    "<p>В резерве нет спутников</p>"+button("altar","Алтарь призыва","line")}`,"squads");
}
function crewEdit(code){
  const c=s.company,j=code%3,i=Math.floor(code/3)-1;
  if(j>c.team.length||j<0)return;
  if(i===-1)c.team.splice(j,1);
  else if(c.copies[i]&&!c.team.includes(i))c.team[j]=i;
  else return;
  update(squads);
}
function storeTeam(i) {
  const c=s.company;
  if(!c.team.length || !c.squads[i]) return;
  c.squads[i]=c.team.slice();
  update(squads);
}
function recall(i) {
  const c=s.company;
  if(!c.squads[i]?.length) return;
  c.team=c.squads[i].slice();
  update(squads);
}
function hand() {
  return s.company.team.map(i=>button("playAlly:"+i,face(i)+`<span>${allies[i][0]}<small>${allies[i][1]}</small></span>`,"playCard q"+quality[i])).join("");
}
function renderHand(f) {
  if (!s.company.team.length) return;
  for (const i of s.company.team) {
    const b = $('[data-a="playAlly:'+i+'"]');
    b.disabled = f.used.has(i) || f.paused || (i===12 && f.echo==null);
    b.querySelector("small").textContent = f.used.has(i) ? "Сыграно" : allies[i][1];
  }
}
function awakened(i) { return s.company.copies[i]>=3; }
function playAlly(i) {
  const f = fight;
  if (!f || f.paused || f.done || f.used.has(i) || !s.company.team.includes(i)) return;
  const plus = awakened(i), a = f.a.attack;
  if(i===12 && f.echo==null) return;
  if(i!==7 && i!==12) f.echo=i;
  const context=i>=18?legendContext(f,false,i):null;
  f.used.add(i);
  countJob(s,7);
  let damage = 0;
  (f.played??=new Set()).add(i);
  if(context){
    legends[i-18].cast(context,plus);
    damage=context.damage;
  } else switch(i) {
    case 0: damage=a; f.mark=true; break;
    case 1: f.reflect=true; if(plus) f.guard=0; break;
    case 2: {
      const total=f.hp+Math.ceil(f.a.health*.3);
      f.barrier+=Math.max(0,total-f.a.health);
      f.hp=Math.min(total,f.a.health);
      if(plus) f.charge=0;
      break;
    }
    case 3:
      damage=Math.ceil(a*(f.mark?3.5:1.3));
      if(!awakened(0)) f.mark=false;
      if(plus) f.hp=Math.min(f.a.health,f.hp+Math.ceil(Math.min(f.enemy,damage)/2));
      break;
    case 4: damage=f.enemy<=f.e.health*(plus ? .25 : .15)?f.enemy:Math.ceil(a*1.4); break;
    case 5: f.burn+=plus?4:3; break;
    case 6:
      f.freeze+=plus?2:1;
      damage=f.burn*Math.ceil(a*.7)*2;
      f.burn=0;
      break;
    case 7: f.vow=true; break;
    case 8: {
      const cost=Math.floor(f.hp/2);
      f.hp-=cost;f.spentHP+=cost;
      if(plus) f.barrier+=cost;
      damage=a*3;
      break;
    }
    case 9:
      damage=Math.ceil(a*(f.mark?2.4:.9));
      f.mark=true;
      if(plus) f.charge=0;
      break;
    case 10:
      f.parry=true;
      break;
    case 11:
      if(f.barrier) damage=a*2;
      f.barrier+=Math.ceil(f.a.health*.15);
      if(plus) f.guard=0;
      break;
    case 12:
      f.used.delete(f.echo);
      f.echo=null;
      if(plus) f.hp=Math.min(f.a.health,f.hp+Math.ceil(f.a.health*.15));
      break;
    case 13:
      f.chain+=plus?3:2;
      damage=a;
      break;
    case 14:
      f.regen+=3;
      if(plus) f.freeze++;
      break;
    case 15:
      f.poison+=plus?6:4;
      break;
    case 16:
      damage=Math.ceil(a*1.5)+f.barrier*2;
      f.barrier=plus?Math.floor(f.barrier/2):0;
      break;
    case 17:
      damage=Math.ceil(a*1.4)+f.poison*Math.ceil(a*55/100);
      f.poison=0;
      f.burn+=plus?4:2;
      break;
  }
  damage+=heroHeir(f,i);
  damage+=Math.ceil(a*follower(s,i).skill/100);
  f.cast=allies[i][0]+" · "+allies[i][1]+(damage?" −"+damage:"");
  sound(330+i*54,.28);
  const flash = document.createElement("div");
  flash.className = "castFlash";
  flash.innerHTML = face(i);
  flash.append(allies[i][0]+" · "+allies[i][1]);
  $(".duel").append(flash);
  setTimeout(()=>flash.remove(),780);
  if(damage) {
    hit(1,damage,false,7+[...f.played].indexOf(i),spellColor(i));
  }
  if(!f.enemy) return finish(true);
  renderFight(allies[i][1]);
}
function autoPlay(f,heavy) {
  function tryCard(i,ready=true) {
    if(!f.done && ready && s.company.team.includes(i) && !f.used.has(i)) playAlly(i);
  }
  tryCard(34);
  tryCard(7);
  tryCard(8);
  tryCard(14);
  tryCard(2,f.hp<=f.a.health*.7 || s.company.team.includes(16) || s.company.team.includes(11));
  tryCard(11);
  tryCard(16);
  tryCard(0);
  tryCard(9);
  tryCard(3);
  tryCard(13);
  tryCard(15);
  // Marks and poison precede their consumers. Finishers spend remaining effects last.
  for(const id of [45,24,27,37,31,22,19,23,25,28,29,30,32,33,38,39,40,41,42,43,21,35,26,36,44,20,18]){
    if(f.done || !s.company.team.includes(id) || f.used.has(id))continue;
    const when=legends[id-18].ready;
    tryCard(id,!when||when(legendContext(f,heavy,id)));
  }
  tryCard(17);
  tryCard(5);
  tryCard(6,heavy || f.burn);
  tryCard(10,heavy && !f.freeze);
  tryCard(1,heavy && !f.freeze && !f.parry);
  tryCard(4,f.enemy/f.e.health<=(awakened(4) ? .25 : .15) || f.enemy<=f.a.attack*1.4);
  tryCard(12,f.echo!=null);
}
