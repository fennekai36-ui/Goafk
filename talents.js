// The first talent of each path carries the original mastery bonus.
const talentPaths=["Клинок","Стойкость","Точность"];
const talentBooks=["Книга клинка","Книга бастиона","Книга охоты"];
const talentData=[
  ["Клинок","Урон героя",5],
  ["Клык","Лечение от урона обычного удара",3],
  ["Разлом","Урон атакующей техники",12],
  ["Жажда","Урон обычного удара, если у врага меньше половины здоровья",18],
  ["Метеор","Урон каждого тика горения",30],
  ["Берсерк","Урон обычных ударов при здоровье героя ниже 50%",30],
  ["Драконоборец","Урон обычных ударов против боссов",20],
  ["Рёв льва","Каждый третий обычный удар дополнительно наносит урон от атаки и поджигает на 2 хода",120],
  ["Стойкость","Здоровье героя",8],
  ["Кираса","Дополнительная броня",65,""],
  ["Стена льда","Барьер в начале боя от максимального здоровья",6],
  ["Шипы","Ответный урон от атаки героя при потере здоровья от удара врага",35],
  ["Эликсир","Любой приём поддержки дополнительно лечит от максимального здоровья",4],
  ["Бастион","Защита от усиленных ударов",12,"", "Входящий урон делится на указанный множитель."],
  ["Крылья","Перед каждым четвёртым ударом врага восстанавливает долю максимального здоровья",7],
  ["Феникс","Один раз за бой спасает от гибели после обета Аурии. Излишек здоровья становится барьером",25],
  ["Точность","Шанс критического удара",3," п. п.","После 85% избыток усиливает критический урон."],
  ["Пробой","Урон первого обычного удара",30],
  ["Зоркий глаз","Критический урон",18," п. п."],
  ["Змей","Критический удар отравляет цель на 2 хода. Бонус к урону яда",20],
  ["Залп","Дополнительный урон от атаки на каждом втором критическом ударе",90],
  ["Сокол","Урон активного питомца",25],
  ["Разряд","Урон обычного удара по цели с меткой",35],
  ["Дух чащи","Каждый четвёртый ход ставит метку перед обычным ударом и добавляет к нему долю атаки",130],
];
// [x, y, prerequisites, required rank, book weight] in the SVG coordinate system.
const talentLayout=[
  [180,33,[],0,0],
  [91,96,[0],1,1],[269,96,[0],1,1],
  [57,177,[1],1,2],[303,177,[2],1,2],
  [91,258,[3],2,3],[269,258,[4],2,3],
  [180,323,[5,6],1,5],
];
function expandMastery(ranks){
  if(ranks.length!==3)return ranks;
  return Array.from({length:24},(_,i)=>i%8?0:ranks[i/8]);
}
function talentBranch(id){return Math.floor(id/8)}
function learned(ranks,id){
  const [,,parents,need]=talentLayout[id%8];
  return parents.every(p=>ranks[talentBranch(id)*8+p]>=need);
}
// Cumulative costs make refund and save validation independent of rank size.
function talentSpent(id,n){
  const j=id%8,k=Math.floor(n/4);
  const pts=n*(j===7?2:1)+(j?2*k*(k-1)+k*(n%4):0);
  return [pts,talentLayout[j][4]*n*(n+1)/2];
}
function talentCost(id){
  const n=s.mastery[id],paid=talentSpent(id,n);
  return talentSpent(id,n+1).map((v,k)=>v-paid[k]);
}
function branchTotal(b){
  return s.mastery.slice(b*8,b*8+8).reduce(([p,t],n,i)=>{
    const [points,books]=talentSpent(i,n);
    return [p+points,t+books];
  },[0,0]);
}
function canStudy(id){
  const [p,t]=talentCost(id);
  return learned(s.mastery,id)&&unspent(s)>=p&&s.talentBooks[talentBranch(id)]>=t;
}
function talentArt(b,i=0){
  if(!i)return `<i class="pathBook path${b}" aria-hidden="true" style="background-position:${b*50}% center"></i>`;
  return `<i class="talentArt path${b}" aria-hidden="true" style="background-position:${i%3*50}% ${Math.floor(i/3)*50}%"></i>`;
}
function talentLines(start){
  const lines=talentLayout.map(([x,y,parents,need],j)=>parents.map(p=>{
    const [px,py]=talentLayout[p];
    const active=s.mastery[start+p]>=need;
    const curve=`M${px} ${py} C${px} ${(py+y)/2} ${x} ${(py+y)/2} ${x} ${y}`;
    return `<path class="channel" d="${curve}"/><path class="${active?"currentPath":"dormant"}" d="${curve}"/>`;
  }).join("")).join("");
  return `<svg viewBox="0 0 360 374" class="talentLines" aria-hidden="true">
    <g class="astrolabe" transform="translate(180 180)">
      <circle r="71"/><circle r="65" stroke-dasharray="1 5"/><circle r="58"/>
      <path d="M0 -77L49 49L-72 -24H72L-49 49Z"/>
      <path d="M0 77L49 -49L-72 24H72L-49 -49Z"/>
    </g>${lines}</svg>`;
}
function talentNode(start,j,selected){
  const id=start+j,[x,y]=talentLayout[j],rank=s.mastery[id],name=talentData[id][0];
  const locked=!learned(s.mastery,id),ready=canStudy(id);
  const style="talentNode"+(locked?" dormantNode":rank?" etched":"")+(ready?" attainable":"")+(j===7?" keystone":"");
  const label=name+", ранг "+rank+(locked?", закрыт":ready?", можно улучшить":"");
  return button("mastery:"+id,`<span class="talentMedal">${talentArt(talentBranch(id),j+1)}
    <em>${locked?icon("lock-keyhole"):rank||"+"}</em></span><span class="runeName">${name}</span>`,
    style,`aria-label="${label}" aria-pressed="${id===selected}" style="left:${100*x/360}%;top:${100*y/374}%"`);
}
function talentValue(id,n){
  const [,,scale,unit="%"]=talentData[id];
  if(id===13)return "×"+(1+n*scale/100).toLocaleString("ru");
  return num(n*scale)+unit;
}
function talentInfo(id){
  const b=talentBranch(id),rank=s.mastery[id],[name,desc,,,hint]=talentData[id];
  const [pts,tomes]=talentCost(id),[,,parents,need]=talentLayout[id%8];
  const missing=parents.map(p=>8*b+p).filter(p=>s.mastery[p]<need);
  const price=`${pts} очк.${tomes?" + "+tomes+" кн.":""}`;
  return `<section class="talentInfo">
    <div><h3>${name} <small>· ${rank} ур.</small></h3><b>${talentValue(id,rank)} → ${talentValue(id,rank+1)}</b></div>
    <p>${desc}. ${hint||""}</p>
    ${missing.length?`<div class="requires">Сначала ${missing.map(p=>button("mastery:"+p,talentData[p][0]+" · "+need+" ур.")).join("")}</div>`:
      `<div class="studyActions">${button("invest:"+id,(rank?"Улучшить":"Изучить")+" · "+price,"studyTalent",canStudy(id)?"":"disabled")}
        ${rank?tiny("undoTalent:"+id,"minus","Вернуть один уровень"):""}</div>
        ${unspent(s)<pts?"<small>Ещё очков нужно · "+(pts-unspent(s))+". По одному каждые 3 уровня героя.</small>":s.talentBooks[b]<tomes?"<small>Не хватает книг · "+(tomes-s.talentBooks[b])+". Нажмите на том в центре.</small>":""}`}
  </section>`;
}
function mastery(id){
  if(!talentData[id])id=0;
  const b=talentBranch(id),start=b*8,points=unspent(s);
  modal("Таланты",`<section class="talents path${b}">
    <div class="pathTabs">${talentPaths.map((label,j)=>button("mastery:"+(j*8),talentArt(j,1)+label,"path"+j,`aria-pressed="${j===b}"`)).join("")}</div>
    <div class="talentWallet"><b>${icon("sparkles")} Очки · ${points}</b><small>+1 на ${s.level+3-s.level%3} ур.</small>${button("respec:"+id,icon("rotate-ccw")+" Сброс","resetTalents",branchTotal(b)[0]?"":"disabled")}</div>
    <div class="constellation">${talentLines(start)}
      ${button("libraryOf:"+id,talentArt(b)+"<span>× "+num(s.talentBooks[b])+"</span>","centreTome",'aria-label="'+talentBooks[b]+'. Где получить"')}
      ${talentLayout.map((_,j)=>talentNode(start,j,id)).join("")}
    </div>
    ${talentInfo(id)}</section>`,"hero");
}
function invest(id){
  if(!talentData[id]||!canStudy(id))return;
  s.talentBooks[talentBranch(id)]-=talentCost(id)[1];
  s.mastery[id]++;
  stay(()=>mastery(id));
}
function undoTalent(id){
  if(!s.mastery[id])return;
  const ranks=s.mastery.slice();
  ranks[id]--;
  const child=ranks.findIndex((n,i)=>n&&!learned(ranks,i));
  if(child>=0)return warn("Сначала верните уровни таланта «"+talentData[child][0]+"».");
  s.mastery=ranks;
  s.talentBooks[talentBranch(id)]+=talentCost(id)[1];
  stay(()=>mastery(id));
}
function respec(id){
  const b=talentBranch(id),[p,t]=branchTotal(b);
  modal("Сброс ветки",`<p>Вернуть все вложения в ветку «${talentPaths[b]}»? Остальные ветки сохранятся.</p>
    <h3>Очки · +${p}</h3><p>${talentBooks[b]} · +${t}</p>
    ${button("clearBranch:"+id,"Вернуть очки и книги","primary")}`,"mastery:"+id);
}
function clearBranch(id){
  const b=talentBranch(id);
  s.talentBooks[b]+=branchTotal(b)[1];
  s.mastery.fill(0,b*8,b*8+8);
  update(()=>mastery(b*8));
}
function libraryOf(id){
  const b=talentBranch(id);
  modal(talentBooks[b],`<div class="bookGuide">${talentArt(b)}<h3>В рюкзаке · ${s.talentBooks[b]}</h3>
    <p>Одна книга выбранной ветки за каждые 2 часа AFK. Смена собирает добычу по прежнему выбору.</p>
    ${button("collectTome:"+id,s.studyPath===b?"Сбор активен":"Выбрать для AFK","primary",s.studyPath===b?"disabled":"")}
    <p>Новый страж главы даёт по две книги каждой ветки. Завершите поход «${journeys[b][0]}», чтобы получить три книги этой ветки.</p>
    <p>Первые таланты требуют только очков. Дальше нужны книги. На последнем узле соединяются обе линии. Минус возвращает вложения за один уровень.</p></div>`,"mastery:"+id);
}
function collectTome(id){
  const b=talentBranch(id);
  if(s.studyPath===b)return;
  const loot=collectIdle(s);s.studyPath=b;
  update(()=>libraryOf(id));
  if(loot.minutes)notify(receipt(loot));
}

// Combat values are derived from the same percentages as the talent preview.
function talentRatio(state,id){
  return state.mastery[id]*talentData[id][2]/100;
}
function talentStrike(f,damage,critical){
  if(!damage)return 0;
  let factor=1;
  if(f.enemy*2<f.e.health)factor+=talentRatio(s,3);
  if(f.hp*2<f.a.health)factor+=talentRatio(s,5);
  if(f.e.boss)factor+=talentRatio(s,6);
  if(!f.turn)factor+=talentRatio(s,17);
  if(f.mark)factor+=talentRatio(s,22);
  let extra=0;
  if((f.turn+1)%3===0&&s.mastery[7]){
    extra+=talentRatio(s,7);
    f.burn+=2;f.talentLog="Рёв льва";
  }
  if((f.turn+1)%4===0)extra+=talentRatio(s,23);
  if(critical){
    f.critCount=(f.critCount||0)+1;
    if(s.mastery[19])f.poison+=2;
    if(f.critCount%2===0&&s.mastery[20]){
      extra+=talentRatio(s,20);f.talentLog="Залп";
    }
  }
  const total=Math.ceil(factor*damage+extra*f.a.attack);
  f.hp=Math.min(f.a.health,f.hp+Math.floor(Math.min(total,f.enemy)*talentRatio(s,1)));
  return total;
}
function revivePhoenix(f){
  if(f.hp||f.reborn||!s.mastery[15])return;
  f.reborn=true;
  const total=Math.ceil(f.a.health*talentRatio(s,15));
  f.hp=Math.min(total,f.a.health);
  f.barrier+=total-f.hp;
  f.talentLog="Феникс · Возрождение";
}
