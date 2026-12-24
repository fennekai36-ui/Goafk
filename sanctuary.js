// The same weighted pools drive the odds panel and every individual draw.
const grades=["C","B","A","S","SS"];
const gradeNames=["Обычная","Необычная","Редкая","Эпическая","Легендарная"];
const rates=[50,30,14,5,1], bonuses=[0,12,25,45,75];
const quality=[
  0,0,0,1,1,2,2,4,3,
  0,1,0,3,0,1,2,2,4,
  1,3,0,0,1,2,0,2,4,
  0,2,1,1,0,0,3,2,4,
  0,0,2,0,1,1,2,3,4
];
function grade(k){
  return `<b class="grade q${k}" title="${gradeNames[k]}">${grades[k]}</b>`;
}
function pools(c){
  const ids=schoolIds(c.school);
  const starter=ids.filter(i=>c.copies[i]).length<3;
  const sets=rates.map((weight,k)=>({weight,ids:ids.filter(i=>quality[i]===k&&(!starter||!c.copies[i]))}));
  const total=sets.reduce((n,row)=>n+(row.ids.length?row.weight:0),0);
  return sets.map(row=>({...row,percent:row.ids.length?row.weight*100/total:0}));
}
function drawCard(random=Math.random){
  const c=s.company;
  if(!c.seals)return null;
  let roll=random()*100;
  const rows=pools(c).filter(row=>row.ids.length);
  const pool=(rows.find(row=>(roll-=row.percent)<0)||rows.at(-1)).ids;
  const i=pool[Math.floor(random()*pool.length)];
  c.seals--;
  if(c.copies[i])c.shards[i]+=10;
  else {
    c.copies[i]=1;
    if(c.team.length<3)c.team.push(i);
  }
  return i;
}
function altar(group){
  const c=s.company;
  if(schools[group]&&c.school!==group){c.school=group;save()}
  const cost=n=>button("invoke:"+n,icon("sparkles")+"Призвать ×"+n,"ritual",c.seals<n?"disabled":"");
  modal("Алтарь призыва",`<section class="sanctuary">
    <div class="orderSwitch">${tiny("altar:"+((c.school+4)%5),"chevron-left","Предыдущая группа")}<span>${schools[c.school]}</span>${tiny("altar:"+((c.school+1)%5),"chevron-right","Следующая группа")}</div>
    <div class="altarSpace"><i></i><i></i><i></i></div>
    <div class="riteBottom">${button("odds","Шансы выпадения "+icon("circle-help"),"oddsLink")}
    <div class="rarities">${pools(c).map((row,k)=>`<span>${grade(k)} ${+row.percent.toFixed(2)}%</span>`).join("")}</div>
    <p>Печати · ${c.seals} &nbsp; / &nbsp; 1 за карту</p>
    <div class="rites">${cost(1)}${cost(10)}</div>
    <small>Печати дают за этапы, походы, турнир и каждые 2 часа AFK.</small></div>
  </section>`,"company");
}
function odds(){
  const show=n=>n.toLocaleString("ru",{maximumFractionDigits:3})+"%";
  modal(schools[s.company.school]+" · Шансы",`<p>Первые три спутника группы разные. Пока их меньше трёх, уже открытые карты исключены. Если редкость исчерпана, её вес делится между оставшимися пропорционально. Шансы указаны для следующего призыва.</p>
    ${pools(s.company).map(({ids,percent},k)=>`<div class="oddsRow">${grade(k)} ${gradeNames[k]} · ${show(percent)}<small>Сила и стойкость +${bonuses[k]}% · Техника +${bonuses[k]}% к росту</small>
    ${ids.map(i=>`<div>${face(i)} ${allies[i][0]}<b>${show(percent/ids.length)}</b></div>`).join("")}</div>`).join("")}
    <p>×10 проводит десять последовательных призывов. Повтор приносит 10 личных осколков.</p>`,"altar");
}
function invoke(n){
  const c=s.company;
  if(![1,10].includes(n)||c.seals<n||!dialog.querySelector(".sanctuary"))return;
  const pulls=[];
  for(let j=0;j<n;j++){
    const owned=c.copies.slice(),id=drawCard();
    pulls.push([id,!!owned[id]]);
  }
  save();header();
  modal(n===1?"Призыв":"Призыв ×10",`<section class="unveil">
    <div class="pulls ${n===1?"single":""}">${pulls.map(([i,duplicate],j)=>button("inspectAlly:"+i,
      `<span class="revealFace q${quality[i]}">${face(i)}${grade(quality[i])}<b>${allies[i][0]}</b><small>${duplicate?"+10 оск.":"Новая"}</small></span>`,
      "drawn",`style="--delay:${.45+j*.24}s"`)).join("")}</div>
    <p>Печати · ${c.seals}</p><div class="rites">${button("altar","К алтарю")}${button("company","Коллекция")}</div>
    ${button("skipRite","Открыть сразу","oddsLink")}</section>`,"altar");
}
function skipRite(){dialog.querySelector(".unveil")?.classList.add("instant")}
