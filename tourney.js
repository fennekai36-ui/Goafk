// The lineup and training ranks are fixed on entry. Replay the orders to resume.
const fixtures = [
  ["Зелёный дозор",0,3,2], ["Соляной берег",13,9,10], ["Братья горна",1,11,5],
  ["Медовые сады",14,12,4], ["Ночной рейд",15,4,8], ["Ледяной тракт",6,3,9],
  ["Красная башня",8,5,17], ["Солнечное копьё",16,7,10], ["Чёрный парус",13,15,12],
  ["Золотой легион",1,16,7], ["Укротители бурь",6,17,11], ["Последняя клятва",10,14,17],
];
const unitHealth=[13,18,14,14,12,15];
function makeUnit(i,rank,power) {
  const role=rolesById[i], max=unitHealth[role]+rank;
  return {i,role,hp:max,max,power,shield:0,mark:false,weak:false};
}
function weakest(side) {
  return side.filter(u=>u.hp).sort((a,b)=>a.hp-b.hp)[0];
}
function dealUnit(target,amount) {
  if(!target.hp) return;
  const blocked=Math.min(amount,target.shield);
  target.shield-=blocked;
  target.hp=Math.max(0,target.hp-amount+blocked);
}
function attackPower(unit,target) {
  const base=unit.power+(target.mark?3:0)-(unit.weak?3:0);
  return Math.max(1,base)+(unit.role===3 && target.hp*2<=target.max?3:0);
}
function unitAttack(unit,target,side,enemies) {
  const damage=attackPower(unit,target);
  target.mark=false;
  unit.weak=false;
  const friend=weakest(side);
  switch(unit.role) {
    case 0:target.mark=true;break;
    case 1:friend.shield+=3;break;
    case 2:friend.hp=Math.min(friend.max,friend.hp+4);break;
    case 4:for(const u of enemies) if(u!==target) dealUnit(u,2);break;
    case 5:target.weak=true;break;
  }
  dealUnit(target,damage);
  return allies[unit.i][0]+" → "+allies[target.i][0]+" · "+damage;
}
function readyUnit(d,k) {
  return d.us[k].hp>0 && (k!==d.last || d.us.filter(u=>u.hp).length===1);
}
function replayMatch(m) {
  const d={
    us:m.ids.map((i,k)=>makeUnit(i,m.ranks[k],6+(m.boost?.[k]||0))),
    them:fixtures[m.level%fixtures.length].slice(1).map(i=>makeUnit(i,Math.floor(m.level/3),3+Math.floor(m.level/3))),
    last:-1, text:"Укажите бойца и цель", turn:0, result:0,
  };
  function forecast() {
    d.enemy=[0,1,2].map(n=>d.them[(d.turn+n)%3]).find(u=>u.hp);
    d.target=d.enemy.role===3 ? weakest(d.us) : d.us.find(u=>u.hp);
  }
  forecast();
  for(const order of m.history) {
    const k=Math.floor(Number(order)/3), target=d.them[Number(order)%3];
    if(d.result || !readyUnit(d,k) || !target.hp) return null;
    d.last=k;
    d.turn++;
    d.text=unitAttack(d.us[k],target,d.us,d.them);
    if(!d.them.some(u=>u.hp)) {
      d.result=1;
      continue;
    }
    d.text+=" / "+(d.enemy.hp ? unitAttack(d.enemy,d.target,d.them,d.us) : "Ответ сорван");
    if(!d.us.some(u=>u.hp) || d.turn===18) d.result=-1;
    else forecast();
  }
  return d;
}
function tourney() {
  const c=s.company;
  if(c.match) return showMatch();
  const level=c.tour;
  const [name,...ids]=fixtures[level%fixtures.length];
  const ready=c.team.length===3;
  modal("Турнир спутников",`<section class="league">
    <div class="standards"><small>${"Лига "+(1+Math.floor(level/12))+" · Поединок "+(level%12+1)+" / 12"}</small><h3>${name}</h3></div>
    <div class="lineup">${ids.map(i=>face(i)).join("")}</div>
    <p>${ids.map(i=>allies[i][0]).join(" · ")}</p>
    <h3>Ваш отряд</h3>
    <div class="lineup">${lineFaces(c.team)}</div>
    <p>${ready?"Первый боец принимает удары. Дуэлянты ищут самую слабую цель.":"Для турнира выберите трёх спутников."}</p>
    ${ready?button("enterMatch", "Начать бой","primary"):""}
    ${button("squads","Изменить состав","line")}
    <small>Победа · +2 к верности каждого · 10 алмазов и печать</small>
    </section>`,"company");
}
function enterMatch() {
  const c=s.company;
  if(c.team.length!==3 || c.match) return;
  c.match={ids:c.team.slice(),level:c.tour,history:"",
    boost:c.team.map(i=>Math.floor(follower(s,i).force/12)),
    ranks:c.team.map(i=>c.copies[i]-1+Math.floor((c.bond[i]+5)/10)+Math.floor(follower(s,i).life/6))};
  update(()=>showMatch());
}
let actingUnit=0;
function chooseUnit(i) {
  if(!s.company.match) return;
  const d=replayMatch(s.company.match);
  if(!d.us[i] || !readyUnit(d,i)) return;
  actingUnit=i;
  drawMatch(d);
}
function showMatch() {
  const d=replayMatch(s.company.match);
  actingUnit=d.us.findIndex((u,k)=>readyUnit(d,k));
  drawMatch(d);
}
function drawMatch(d) {
  const active=d.us[actingUnit], m=s.company.match;
  const row=ours=>(ours?d.us:d.them).map((u,k)=>{
    const selected=ours?u===active:u===d.enemy;
    const label=!u.hp?"Выбыл":ours?!readyUnit(d,k)?"Отдых":u===d.target?"Под ударом":roleOf(u.i)[0]:selected?"Атакует":roleOf(u.i)[0];
    const projected=Math.min(u.hp,Math.max(0,attackPower(active,u)-u.shield));
    const forecast=ours||!u.hp?"":`<strong class="aimHit">${projected===u.hp?"✦ ":""}−${projected}</strong>`;
    return button((ours?"chooseUnit:":"challenge:")+k,face(u.i)+forecast+`
      <div class="unitBar"><i style="width:${100*u.hp/u.max}%"></i></div><b>${allies[u.i][0]}</b><span>${u.hp}/${u.max} ♥${u.shield?" +"+u.shield:""}</span>
      <small>${label}</small>${u.weak||u.mark?`<em>${u.mark?"Метка":""} ${u.weak?"−3":""}</em>`:""}`,
      "unit q"+quality[u.i]+(selected?" selected":"")+(!u.hp?" fallen":""),
      (!u.hp || (ours&&!readyUnit(d,k)))?"disabled":"");
  }).join("");
  const html=`<section class="field">
    <div class="orders"><b>Ход ${d.turn+1}/18</b> · ${allies[d.enemy.i][0]} → ${allies[d.target.i][0]}</div>
    <div class="rivals">${row(false)}</div>
    <div class="turnLog" role="status">${d.text}</div>
    <div class="friends">${row(true)}</div>
    <div class="orderInfo"><b>${allies[active.i][0]} · ${roleOf(active.i)[0]}</b> · Удар ${active.power}<br>${roleOf(active.i)[1]}</div>
    <small>Выберите своего бойца внизу, затем врага вверху. Числа на врагах показывают потерю здоровья. Победите атакующего, чтобы сорвать ответ.</small>
    <details><summary>Правила и отступление</summary>
    <p>Победите всех противников за 18 ходов. Боец отдыхает один ход, пока у него есть живые союзники. Вражеский удар · ${d.enemy.power}. Число после плюса — щит. Щит принимает урон первым. В журнале показан урон до щита.</p>
    ${roles.map(([role,hint])=>"<p>"+role+" · "+hint+"</p>").join("")}
    ${button("retireMatch","Сдаться","line")}</details></section>`;
  if(dialog.open && $(".field")) $(".body").innerHTML=html;
  else modal(fixtures[m.level%fixtures.length][0],html,"company");
}
function challenge(k) {
  const c=s.company, m=c.match;
  if(!m || ![0,1,2].includes(k)) return;
  const history=m.history+(actingUnit*3+k);
  const d=replayMatch({...m,history});
  if(!d) return;
  m.history=history;
  if(!d.result) {
    save();
    showMatch();
    if(!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.querySelectorAll(".rivals .unit")[k].animate([
        {transform:"translateY(4px)",filter:"brightness(1.7)"},{}
      ],{duration:320});
    }
    return;
  }
  let message="Попробуйте поставить защитника впереди или сменить цель.";
  if(d.result===1) {
    earnBond(m.ids,2);
    for(const id of m.ids)study(s,id,80);
    message="Каждому +80 XP и +2 верности";
    if(m.level===c.tour) {
      c.tour++;
      s.profile.diamonds+=10;
      message+=" · 10 алмазов"+(grantSeals(c,1)?" · 1 печать":"");
    }
  }
  c.match=null;
  save();
  header();
  modal(d.result===1?"Победа":d.us.some(u=>u.hp)?"Время вышло":"Поражение",
    `<section class="league"><div class="standards"><h3>${fixtures[m.level%fixtures.length][0]}</h3></div>
    <p>${d.text}</p><div class="lineup">${lineFaces(m.ids)}</div>
    <p>${message}</p>${button("tourney","К турниру","primary")}${button("company","К спутникам","line")}</section>`,"company");
}
function retireMatch() {
  s.company.match=null;
  update(tourney);
}
