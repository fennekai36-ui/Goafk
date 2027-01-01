function newChest(){
  return {level:0,seed:Math.floor(Math.random()*4294967296)};
}
const chestLimit=state=>480+state.chest.level*30+afkBoost(state)[4]+(activePass(state,1)?240:0);
const chestPrice=level=>({
  gold:Math.ceil(5000*1.28**level),
  metal:Math.ceil(250*1.28**level)
});

// Preview rolls without consuming them. Partial hours carry over with field notes.
function chestFinds(state,minutes){
  let seed=state.chest.seed,books=0,dust=0;
  for(let n=state.growth.minutes+minutes;n>=60;n-=60){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const roll=seed/4294967296;
    if(roll<.03)books++;
    else if(roll<.13)dust+=5;
  }
  return {seed,books,dust};
}
function chestTime(seconds){
  return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60]
    .map(n=>String(n).padStart(2,"0")).join(":");
}
function lootIcon(i){
  if(i===1||i===4)return archiveArt(i===1?8:3,"afkLoot");
  if(i===2||i===3)return treasureArt(i===2?10:8,"afkLoot");
  return `<i class="afkLoot" style="background-position:${i%3*50}% ${Math.floor(i/3)*100}%" aria-hidden="true"></i>`;
}
function chestTotals(r){
  return `<div class="afkTotals">${[r.gold,r.xp,r.metal].map((n,i)=>
    `<div ${examineAttr(["gold","heroXP","metal"][i])}>${lootIcon(i)}<b>${num(n)}</b><small>${["Золото","Опыт героя","Металл"][i]}</small></div>`).join("")}</div>`;
}
function chestContents(r){
  if(!r.minutes)return '<h3>Доход за час</h3>'+chestTotals(idleReward(s,s.idle+3600000));
  const {units,seals,rare}=r;
  const items=[
    [sigil(8),"Записи",units],[lootIcon(4),"Билеты",units],[lootIcon(3),"Печати",seals],
    [relic(9),"Приёмы",seals],[talentArt(s.studyPath),["Клинок","Бастион","Охота"][s.studyPath],seals],
    [relic(11),"Корм",3*units],[relic(12+s.vault.path),goods[3+s.vault.path],units],
    [sigil(9),"Учебник",rare.books],[heirArt(46),"Звёздная пыль",rare.dust],[growthArt(1),"Зелья опыта",r.potions]
  ];
  return chestTotals(r)+`<div class="afkItems">${items.map(([art,name,n],i)=>n?
    `<div ${examineAttr(["xp0","ticket","seal","book","tal"+s.studyPath,"food","pet"+(3+s.vault.path),"xp1","dust","potions"][i])} class="${i>=7?"rareFind":""}">${art}<b>×${n}</b><small>${name}</small></div>`:"").join("")}</div>
    ${units&&s.company.team.length?`<div class="afkTeam"><span>${s.company.team.map(face).join("")}</span>Каждому ${lootIcon(5)}×${units}</div>`:""}
    ${r.jewels.drops.length?`<details><summary>Самоцветы · ${r.jewels.drops.length}</summary>${jewelPile(r.jewels.drops)}</details>`:""}`;
}
function tickChest(){
  const time=$("#idleTime"),panel=dialog.open&&$(".afkPanel");
  if(!time&&!panel)return;
  const now=Date.now(),limit=chestLimit(s)*60;
  const elapsed=Math.min(limit,Math.max(0,Math.floor((now-s.idle)/1000)));
  const minutes=Math.floor(elapsed/60),full=elapsed===limit;
  for(const node of [time?.parentNode,panel])if(node){
    node.classList.toggle("hasLoot",minutes>0);
    node.style.setProperty("--fill",elapsed/limit);
  }
  if(time)time.textContent=full?"Полон":chestTime(elapsed);
  if(!panel)return;
  $("#afkTime").textContent=chestTime(elapsed);
  $("#afkPercent").textContent=full?"Полон":Math.floor(elapsed*100/limit)+"%";
  const claim=panel.querySelector('[data-a="collect"]');
  if(!minutes)claim.textContent="Первая награда через "+(60-elapsed)+" с";
  if(panel.dataset.minutes!==String(minutes)){
    panel.dataset.minutes=minutes;
    $("#afkRewards").innerHTML=chestContents(idleReward(s,now));
    claim.disabled=!minutes;
    if(minutes)claim.textContent="Забрать всё";
  }
}
function idle(){
  modal("Сундук AFK",`<div class="afkPanel">
    <div class="afkScene">
      <i class="afkArt"></i>
      ${button("chestLog",icon("clock-3")+"Доход","afkLink")}
      ${button("chestWorkshop","Ур. "+(s.chest.level+1)+icon("chevrons-up"),"afkLink",'aria-label="Улучшить сундук"')}
    </div>
    <div class="afkGauge"><span><strong id="afkTime"></strong> / ${chestTime(chestLimit(s)*60)}</span><b id="afkPercent"></b></div>
    <div class="afkBar"></div>
    <div id="afkRewards"></div>
    <footer>${button("collect","","primary")}</footer>
  </div>`);
  tickChest();
}
function chestLog(){
  const r=idleReward(s);
  let rows="",last=idleReward(s,s.idle);
  for(let start=0;start<r.minutes;start+=60){
    const end=Math.min(start+60,r.minutes),next=idleReward(s,s.idle+end*60000);
    rows+=`<tr><td>${end%60?(end-start)+" мин":end/60+" ч"}</td>${["gold","xp","metal"].map(k=>"<td>"+num(next[k]-last[k])+"</td>").join("")}</tr>`;
    last=next;
  }
  modal("Доход за час",`<div class="afkInfo">${chestTotals(idleReward(s,s.idle+3600000))}
    ${rows?`<details open><summary>Накоплено за ${r.minutes} мин</summary><table><thead><tr><th>Время</th><th>Золото</th><th>Опыт</th><th>Металл</th></tr></thead>${rows}</table></details>`:""}
    <p>Каждый час отряд приносит билет, полевые записи, три порции корма и камень питомца. Каждый спутник в отряде получает осколок и приносит ${num(120*(1+Math.floor(s.stage/20)))} XP в зелья за час.</p>
    <p>Раз в два часа · печать призыва, книга приёмов и ${talentBooks[s.studyPath].toLowerCase()}.</p>
    <h3>Редкие находки</h3><p>Каждый час есть шанс найти учебник тактики (3%) или звёздную пыль ×5 (10%). Неполные часы переносятся при сборе.</p>
    ${jewelIncome(r.jewels)}${button("north",dutyLabel(),"line")}</div>`,"idle");
}
function chestWorkshop(){
  const n=s.chest.level,cost=chestPrice(n),limit=chestLimit(s)*60;
  const funds=s.gold>=cost.gold&&s.bag.metal>=cost.metal;
  modal("Улучшение сундука",`<div class="afkInfo">
    <h3>Уровень ${n+1} → ${n+2}</h3>
    <p>Вместимость · ${chestTime(limit)} → ${chestTime(limit+1800)}<br>
    Золото и опыт героя · +${5*n}% → +${5*n+5}%</p>
    ${Number.isSafeInteger(cost.gold)?`<p>${lootIcon(0)} ${num(s.gold)} / ${num(cost.gold)}<br>${lootIcon(2)} ${num(s.bag.metal)} / ${num(cost.metal)}</p>
    <p>При улучшении накопленная добыча поступит в рюкзак по текущей ставке.</p>
    ${button("upgradeChest",funds?"Улучшить":"Не хватает ресурсов","primary",funds?"":"disabled")}`:"Достигнут предел стоимости"}</div>`,"idle");
}
function upgradeChest(){
  const {gold,metal}=chestPrice(s.chest.level);
  if(!Number.isSafeInteger(gold)||s.gold<gold||s.bag.metal<metal)return;
  const reward=collectIdle(s);
  s.gold-=gold;s.bag.metal-=metal;
  s.chest.level++;
  update(idle);
  notify(reward.minutes?receipt(reward):"Сундук улучшен");
}
