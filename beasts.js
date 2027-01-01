// Persistent sanctuary. Gear is indexed by slot, quality and set.
const denRanks=["C","B","A","S","SS","SSS","UR","EX"];
const denColors=["#d9e3ea","#81e6a3","#76ccff","#d897ff","#ffd477","#ff8c73","#55f3df","#fff2c2"];
const forms=[1,50,150,300,500];
const formNames=["Детёныш","Взрослый","Зверь стихии","Хранитель","Владыка"];
const denGoods=["Эссенция зверя","Сердце первозверя","Книга инстинктов","Книга звериных навыков","Пыль древних","Катализатор жизни"];
const zeroes=n=>Array(n).fill(0);
const petPath=i=>Math.floor(i/5);
const evoStage=lv=>forms.filter(n=>lv>=n).length-1;
function newDen(){
  return {pets:zeroes(20).map((_,i)=>({rank:i%5*6,shards:0,skills:zeroes(4),tree:zeroes(15),gear:Array(4).fill(-1)})),
    support:[-1,-1],presets:[null,null,null,null],marks:zeroes(6),wins:zeroes(6),stock:zeroes(6),bag:zeroes(96),eggs:[1,0,0,0,0],nests:[null],trip:null,log:"",runs:0};
}
function readDen(d,levels,active,check,int){
  if(d===undefined)return newDen();
  const list=(a,n)=>{check(Array.isArray(a)&&a.length===n);return a};
  const vec=(a,n)=>list(a,n).map(x=>int(x));
  const used=new Set([active]);
  function member(x){
    int(x,19);check(levels[x]&&!used.has(x));used.add(x);return x;
  }
  const support=list(d.support,2).map(x=>x===-1?-1:member(x));
  const pets=list(d.pets,20).map((p,i)=>{
    const gear=list(p.gear,4).map((x,k)=>{if(x!==-1)check(Math.floor(int(x,95)/24)===k);return x});
    const tree=vec(p.tree,15);
    check(tree.every((x,k)=>!x||k%5===0||tree[k-1]>=x));
    return {gear,tree,rank:int(p.rank,Number.MAX_SAFE_INTEGER,i%5*6),shards:int(p.shards),skills:vec(p.skills,4)};
  });
  check(d.nests.length>=1&&d.nests.length<=3);
  const nests=list(d.nests,d.nests.length).map(x=>x===null?null:{
    end:int(x.end),path:int(x.path,3),type:int(x.type,4),boost:int(x.boost,1),roll:int(x.roll,9999)});
  let trip=null;
  if(d.trip!==null){
    const t=d.trip;
    trip={ids:list(t.ids,3).map(member),map:int(t.map,5),plan:int(t.plan,4),time:int(t.time,3),
      end:int(t.end),roll:int(t.roll,99),chance:int(t.chance,100)};
  }
  check(typeof d.log==="string"&&d.log.length<1000);
  const presets=list(d.presets,4).map(row=>{
    if(row===null)return null;
    const ids=list(row,3).map(x=>int(x,19,-1)),taken=ids.filter(id=>id>=0);
    check(taken.every(id=>levels[id])&&new Set(taken).size===taken.length);return ids;
  });
  return {pets,support,presets,marks:vec(d.marks,6),wins:vec(d.wins,6),nests,trip,stock:vec(d.stock,6),eggs:vec(d.eggs,5),bag:vec(d.bag,96),runs:int(d.runs),log:d.log};
}
const wildActions={};
const den=()=>s.vault.den;
const animal=i=>den().pets[i];
const busyPet=i=>den().trip?.ids.includes(i);
const trailArt=i=>i===13?archiveArt(6,"trailArt"):i>=8&&i<=12?treasureArt(i===12?11:i+4,"trailArt"):`<i class="trailArt" style="background-position:${i%4*100/3}% ${Math.floor(i/4)*100/3}%" aria-hidden="true"></i>`;
const beastArt=(i,k)=>`<i class="evolved evo${petPath(i)}" style="background-position:${k*25}% ${i%5*25}%"></i>`;
const wildButton=(action,title,ok=true,style="")=>button("wild:"+action,title,style,ok?"":"disabled");
function rankLabel(r){
  const k=Math.min(7,Math.floor(r/6));
  return `<strong style="color:${denColors[k]}">${denRanks[k]}${r%6||r>47?" ★"+Math.min(r%6+(r>47?5:0),5):""}${r>47?" +"+(r-47):""}</strong>`;
}
function petModal(i,title,body){
  modal(title,`<div class="denInfo">${body}</div>`,"pets:"+i);
}
function petCost(i){
  const v=s.vault,a=petInfo(v,i),e=forms.indexOf(a.level+1);
  return [a.food,a.stone,e>0?e*2:0];
}
function canFeed(i){
  const [food,gems,hearts]=petCost(i),q=s.vault.stock;
  return q[2]>=food&&q[3+petPath(i)]>=gems&&den().stock[1]>=hearts;
}
function petTrain(i,batch=1){
  if(!petNames[i]||!canFeed(i))return;
  const v=s.vault,d=den(),before=v.levels[i];
  for(let n=0;n<batch&&canFeed(i);n++){
    const [food,gems,hearts]=petCost(i);
    v.stock[2]-=food;v.stock[3+petPath(i)]-=gems;d.stock[1]-=hearts;v.levels[i]++;
    if(vip()>=6){
      s.star.feed[i]+=15;
      if(s.star.feed[i]>=100){s.star.feed[i]-=100;v.levels[i]++}
    }
    if(hearts)break;
  }
  if(v.active<0&&!busyPet(i)&&!d.support.includes(i))v.active=i;
  stay(()=>pets(i));
  if(evoStage(before)!==evoStage(v.levels[i]))awakenBeast(i);
}
function awakenBeast(i){
  $(".grove")?.classList.add("awakenBeast");
  celebrate(petNames[i]+" · "+formNames[evoStage(s.vault.levels[i])]);
}
function petStance(code){
  const i=code%20;
  if(s.vault.levels[i]<5)return;
  s.vault.guard[i]=Number(code>=20);
  stay(()=>pets(i));
}
function attune(j){
  if(!paths[j]||s.vault.path===j)return;
  collectIdle(s);s.vault.path=j;
  stay(()=>pets(j*5));
}
function pets(i){
  const v=s.vault;
  if(!petNames[i])i=v.active<0?v.path*5:v.active;
  const j=petPath(i),a=petInfo(v,i),p=animal(i),q=v.stock,k=Math.max(0,evoStage(a.level));
  const [food,gems,hearts]=petCost(i),party=[v.active,...den().support];
  const slot=n=>wildButton("kit:"+i+":"+n,gearImage(p.gear[n],n),!!a.level,"kitSlot");
  const tool=(name,gfx,label,enabled=true)=>wildButton(name+":"+i,gfx+"<small>"+label+"</small>",enabled);
  modal("Святилище зверей",`<section class="den">
    <div class="denPaths">${paths.map((name,n)=>button("pets:"+(n*5),relic(12+n)+name,j===n?"chosen":"")).join("")}</div>
    <div class="grove land${j}">
      <div class="groveName">${rankLabel(p.rank)} ${petNames[i]} <small>${a.level?"Ур. "+a.level:"Дикий"}</small></div>
      ${wildButton("profile:"+i,beastArt(i,k),true,"beastView")}
      <div class="denLeft">${slot(0)}${slot(1)}</div><div class="denRight">${slot(2)}${slot(3)}</div>
      ${wildButton("profile:"+i,formNames[k]+" · БР "+num(beastStats(s,i).power)+icon("chevron-right"),true,"denPower")}
    </div>
    ${vip()>=6?"<small>Опыт VIP · "+s.star.feed[i]+"/100 · +15 за кормление</small>":""}
    ${k<4?`<div class="formMeter"><i style="width:${a.level*100/forms[k+1]}%"></i><small>До эволюции · ${forms[k+1]-a.level} ур.</small></div>`:""}
    <div class="denStrip">${zeroes(5).map((_,n)=>{
      const id=j*5+n,role=party.indexOf(id);
      return button("pets:"+id,petFace(id)+rankLabel(animal(id).rank)+"<small>"+(busyPet(id)?"В пути":role>=0?denRoles[role]:v.levels[id]?"Ур. "+v.levels[id]:petNames[id])+"</small>",id===i?"chosen":"");
    }).join("")}</div>
    <div class="denCost">${relic(11)}${num(q[2])} / ${food} ${gems?relic(j+12)+num(q[3+j])+" / "+gems:""} ${hearts?trailArt(9)+den().stock[1]+" / "+hearts:""}</div>
    <div class="denTrain">${wildButton("rank:"+i,"★ "+num(p.shards),!!a.level)}
    ${button("petTrain:"+i,a.level?hearts?"Эволюция":"Ур. "+a.level+" → "+(a.level+1):"Приручить","primary",canFeed(i)?"":"disabled")}
    ${a.level?wildButton("batch:"+i,"×10",canFeed(i)):""}</div>
    <div class="denTools">
      ${tool("party",trailArt(14),"Стая")}${tool("arts",trailArt(11),"Умения")}${tool("tree",trailArt(10),"Инстинкты",!!a.level)}
      ${tool("nest",trailArt(j),"Яйца")}${tool("lands",campaignIcon(0),"Земли")}
    </div>
    ${button("attune:"+j,relic(12+j)+(v.path===j?"Сбор AFK · ":"Собирать · ")+paths[j],"line",v.path===j?"disabled":"")}
    <small>Нажмите на зверя, чтобы открыть характеристики и эволюции.</small>
    </section>`,"hero");
}
function beastProfile(i,k=Math.max(0,evoStage(s.vault.levels[i]))){
  const a=beastStats(s,i),v=s.vault,l=v.levels[i],stance=petInfo(v,i);
  petModal(i,petNames[i],`<div class="denForms">${forms.map((lv,n)=>wildButton("profile:"+i+":"+n,beastArt(i,n)+"<small>"+lv+"</small>",true,k===n?"chosen":"")).join("")}</div>
    <div class="grove land${petPath(i)}">${beastArt(i,k)}</div>
    <h3>${formNames[k]} · Ур. ${forms[k]}</h3>
    ${k?"Требуется "+2*k+" сердец первозверя · +20% к базе":""}
    <p>${l?"Сейчас · Ур. "+l:"Прогноз на ур. 1"} · БР ${num(a.power)}</p>
    <div class="beastStats">${["Здоровье","Атака","Защита","Скорость","Шанс крита","Сила крита","Стихия","Сопротивление","Вампиризм","Связь"].map((x,n)=>"<span>"+x+" <b>"+num([a.hp,a.atk,a.def,a.speed,a.crit,a.critical,a.element,a.resist,a.drain,a.link][n])+(n>=4?"%":"")+"</b></span>").join("")}</div>
    <p>Связь передаёт герою долю атаки и здоровья вожака и хранителя. Усиленные удары врага задевают вожака. Сопротивление защищает от оглушения.</p>
    ${l>=5?button("petStance:"+i,"Натиск +"+Math.round(3*(Math.sqrt(6*(l-1)+25*stance.stars)-Math.sqrt(6*(l-1))))+"%",stance.guard?"":"on")+button("petStance:"+(i+20),"Барьер "+Math.ceil(4*Math.sqrt(stance.stars))+"%",stance.guard?"on":""):"Стойки откроются на 5-м уровне."}
    <p>Корм и камни приносит сундук. Сердца дают за стражей глав и экспедиции.</p>`);
}
Object.assign(wildActions,{profile:beastProfile,batch:i=>petTrain(i,10)});

function beastStats(state,i){
  const v=state.vault,p=v.den.pets[i],l=Math.max(1,v.levels[i]),t=p.tree;
  const bonus=p.gear.map(id=>id<0?0:1+Math.floor(id%24/3));
  const sets=[0,1,2].map(n=>p.gear.filter(id=>id>=0&&id%3===n).length);
  const scale=1+.2*evoStage(l)+.045*p.rank;
  const hp=Math.round((90+l*12)*scale*(1+.08*bonus[1]+.05*t[6]));
  const atk=Math.round((9+l*3)*scale*(1+.08*bonus[0]+.03*t[1]));
  const def=Math.round((8+l*2)*scale*(1+.08*t[5]));
  const speed=Math.min(195,50+Math.floor(Math.sqrt(l)*3)+bonus[2]*4+2*t[13]);
  const crit=Math.min(90,8+bonus[2]*3+t[4]*3+(sets[0]>=2?12:0));
  const critical=150+p.rank+t[1]*5;
  const element=10+bonus[3]*8+t[10]*6+p.rank+(sets[2]>=2?15:0);
  const resist=Math.min(95,15+Math.floor(Math.sqrt(l)*3)+5*t[7]);
  const drain=Math.min(60,2+2*t[2]+bonus[0]);
  const link=5+evoStage(l)*2+Math.min(15,Math.floor(p.rank/3));
  const power=Math.round((atk*8+hp+def*2)*(1+element/100+speed/200+crit*critical/10000));
  return {hp,atk,def,speed,crit,critical,element,resist,drain,link,power,sets,t};
}
function packBond(state){
  const v=state.vault,b={hp:0,atk:0};
  if(v.active<0)return b;
  for(const i of [v.active,state.level>=150?v.den.support[1]:-1])if(i>=0){
    const a=beastStats(state,i);
    b.atk+=a.atk*a.link/100;b.hp+=a.hp*a.link/100;
  }
  return b;
}
const finishers=[
 ["Пожарище","Взрывает горение, +40% за ход пламени"],
 ["Семь искр","Семь ударов по 45%"],
 ["Таран","Три удара героя сильнее на 25%"],
 ["Новая заря","Спасает героя один раз за бой"],
 ["Извержение","Урон растёт с каждым извержением"],
 ["Живая вода","Возвращает половину потерянного здоровья"],
 ["Зеркало моря","Щит 20% и отражение удара"],
 ["Чистая волна","Снимает оглушение, сбрасывает откаты героя"],
 ["Глубинный голод","Исцеляет героя на величину удара"],
 ["Девятый вал","Противник пропускает две атаки"],
 ["Споровое облако","Ещё четыре хода яда"],
 ["Каменные иглы","Отражает следующий удар"],
 ["Последняя охота","Тройной урон при здоровье врага ниже 40%"],
 ["Вечная весна","Лечение четыре хода, излишек становится щитом"],
 ["Корни земли","Перехватывает смертельный удар"],
 ["Чёрное знамение","Три метки для критических ударов"],
 ["Полнолуние","Обновляет обе техники героя"],
 ["Засада","Тройной прямой урон"],
 ["Мираж","Двойник принимает два удара"],
 ["Звёздный час","Замораживает врага и ускоряет обе техники"]
];
const passiveNames=["Искра","Жар","Бивни","Перья","Магма","Роса","Риф","Тепло","Жажда","Шторм","Шипы","Нора","Чутьё","Крона","Кора","Предвестник","Фазы","Когти","Мгла","Созвездие"];
const passiveTypes=[0,1,2,3,0,3,2,3,0,4,0,2,1,3,2,1,4,1,2,4];
const passiveText=["Урон зверя","Шанс крита зверя","Снижение урона герою","Лечение героя за ход","Прирост энергии"];
function instinctValue(i){
  return [10,8,6,2,5][passiveTypes[i]]*(1+animal(i).skills[2]*.1);
}
function showArts(i){
  const a=petInfo(s.vault,i),p=animal(i),u=finishers[i];
  const rows=[["Удар", "Своя атака по шкале скорости"],[effects[a.key][0],effects[a.key][1](a.n)+" · каждые 4 хода"],
    [passiveNames[i],passiveText[passiveTypes[i]]+" +"+(+instinctValue(i).toFixed(1))+"%"],u];
  petModal(i,"Умения · "+petNames[i],`<p>Особое умение срабатывает на 100 энергии. В начале боя 40, каждый ход +20. Каждая книга усиливает базовый эффект пассивного навыка на 10% или урон соответствующей атаки на 8%.</p>
    ${rows.map(([name,desc],k)=>`<div class="denRow">${sigil([13,5,15,7][k])}<div><b>${name} · ${p.skills[k]+1}</b><small>${desc}</small></div>${wildButton("learn:"+i+":"+k,trailArt(11)+(1+p.skills[k]),s.vault.levels[i]&&den().stock[3]>p.skills[k])}</div>`).join("")}
    <p>Книг навыков · ${den().stock[3]} · Охота и экспедиции</p>`);
}
function rankPage(i){
  const p=animal(i),n=p.rank-i%5*6,cost=5+n*2;
  petModal(i,"Возвышение",`<div class="grove land${petPath(i)}">${beastArt(i,evoStage(s.vault.levels[i]))}</div>
    <h3>${petNames[i]} · ${rankLabel(p.rank)} → ${rankLabel(p.rank+1)}</h3>
    <p>Каждая ступень даёт +4,5% базовой атаки, здоровья и защиты. После EX ★5 возвышение продолжается.</p>
    <p>${petFace(i)} Осколки ${p.shards} / ${cost}<br>${trailArt(8)} Эссенция ${den().stock[0]} / ${2+n}</p>
    ${wildButton("raise:"+i,"Возвысить",p.shards>=cost&&den().stock[0]>=2+n,"primary")}
    <p>Осколки дают повторное вылупление, охота с вожаком и экспедиции. Эссенцию приносят звери из земель.</p>`);
}
Object.assign(wildActions,{rank:rankPage,arts:showArts,
  raise(i){
    const p=animal(i),n=p.rank-i%5*6,cost=5+n*2;
    if(!s.vault.levels[i]||p.shards<cost||den().stock[0]<2+n)return;
    p.shards-=cost;den().stock[0]-=2+n;p.rank++;
    update(()=>rankPage(i));celebrate("Возвышение · "+petNames[i]);
  },
  learn(i,k){
    const p=animal(i),cost=p.skills[k]+1;
    if(!s.vault.levels[i]||den().stock[3]<cost)return;
    den().stock[3]-=cost;p.skills[k]++;stay(()=>showArts(i));
  }
});

function packStart(f){
  const ids=packIds(s),i=ids[0],a=beastStats(s,i),mods=zeroes(5);
  for(const id of [i,ids[2]])if(id>=0)mods[passiveTypes[id]]+=instinctValue(id);
  const links=packLinks(ids);
  if(a.sets[1]>=2)effects.barrier[2](f,10);
  if(a.t[9]>1)effects.barrier[2](f,a.t[9]-1);
  return {...a,ids,links,mods,life:a.hp,energy:40,tempo:0,stun:0,casts:0};
}
function petUltimate(f,i,d){
  const b=f.pack;
  b.casts++;
  switch(i){
    case 0:d*=1+.4*f.burn;f.burn=0;break;
    case 1:d*=7*.45;break;
    case 2:f.fracture=3;break;
    case 3:if(b.casts===1)f.ember=.4;break;
    case 4:d*=1+b.casts*.5;break;
    case 5:f.hp+=Math.ceil((f.a.health-f.hp)/2);break;
    case 6:effects.barrier[2](f,20);f.reflect=true;break;
    case 7:b.stun=0;f.guard=f.charge=0;break;
    case 8:effects.bite[2](f,100,Math.ceil(d));break;
    case 9:f.freeze+=2;break;
    case 10:f.poison+=4;break;
    case 11:f.reflect=true;break;
    case 12:if(f.enemy<f.e.health*.4)d*=3;break;
    case 13:f.regen+=4;break;
    case 14:f.roots=true;break;
    case 15:b.marks=3;break;
    case 16:f.charge=f.guard=0;break;
    case 17:d*=3;break;
    case 18:b.decoy=2;break;
    case 19:f.freeze++;effects.haste[2](f,2);break;
  }
  return d;
}
function petTurn(f){
  const i=s.vault.active;
  if(i<0)return;
  const b=f.pack??=packStart(f),{t,sets,mods,links}=b;
  if(!b.life)return;
  if(b.stun&&i!==7){b.stun--;f.petLog="Оглушение · "+petNames[i];return}
  const p=animal(i),log=[],base=b.atk+.12*f.a.attack;
  const heal=n=>{
    if(links.includes(3))f.barrier+=Math.max(0,f.hp+n-f.a.health);
    f.hp=Math.min(f.a.health,f.hp+n);
  };
  if(mods[3])heal(Math.ceil(f.a.health*Math.min(15,mods[3])/100));
  if(b.marks){f.mark=true;b.marks--}
  let dmg=0;
  if(f.turn)b.tempo+=b.speed;
  while(b.tempo>=100){
    b.tempo-=100;
    dmg+=base*(1+.08*p.skills[0]);
    if(t[0])f.poison+=Math.min(3,t[0]);
    if(sets[0]>=3)dmg+=base*.4;
    log.push("Удар");
  }
  for(const [id,cd] of [[i,4],[b.ids[1],6]]){
    if(id<0||f.turn%cd)continue;
    const a=petInfo(s.vault,id),q=animal(id),caster=id===i?b:beastStats(s,id);
    const raw=(caster.atk+f.a.attack*(instincts[id][0]+Math.sqrt(a.damage-instincts[id][0])*3)/100)*(1+.08*q.skills[1])*(1+talentRatio(s,21));
    dmg+=raw;
    if(a.key==="heal")heal(Math.ceil(f.a.health*a.n/100));
    else effects[a.key][2](f,a.n,Math.min(f.enemy,Math.ceil(raw)));
    if(a.shield)effects.barrier[2](f,a.shield);
    if(id===i&&t[12]&&["poison","burn","regen"].includes(a.key))f[a.key]+=t[12];
    if(id===i&&t[14]&&Math.random()<t[14]/(10+t[14]))dmg+=raw;
    log.push((id===i?"":petNames[id]+" · ")+effects[a.key][0]);
  }
  b.energy+=20+mods[4]+t[11]*2+(links.includes(5)?10:0)+(sets[2]>=3?5:0);
  if(b.energy>=100){
    b.energy%=100;
    dmg+=petUltimate(f,i,base*1.6*(1+.08*p.skills[3])*(sets[2]===4?1.5:1));
    log.push(finishers[i][0]);
  }
  if(!dmg)return;
  if(links.includes(0)&&f.burn&&f.poison)dmg+=base*2;
  if(links.includes(2)&&f.burn){dmg+=base;f.fracture=2}
  const crit=Math.random()*100<b.crit+mods[1]||(links.includes(1)&&f.freeze);
  if(crit)dmg*=b.critical/100+(links.includes(1)&&f.freeze?.5:0);
  if(f.enemy<f.e.health*.3)dmg*=1+t[3]*.1;
  if(sets[0]===4)dmg*=1+f.turn*.05;
  dmg=Math.ceil(dmg*(1+mods[0]/100)*(1+b.element/100+(links.includes(4)?.35:0)));
  b.life=Math.min(b.hp,b.life+Math.ceil(Math.min(dmg,f.enemy)*b.drain/100));
  hit(1,dmg,crit,6,"#ffbc74");f.petLog=petNames[i]+" · "+log.join(" + ")+" −"+dmg;
  if(!f.enemy)finish(true);
}
function packDefend(f,n,heavy){
  const b=f.pack;
  if(!b?.life||!n)return n;
  if(b.decoy){b.decoy--;return 0}
  const {t,sets}=b;
  n=Math.ceil(n*(1-Math.min(.6,b.mods[2]/100))*(sets[1]>=3?.9:1));
  if(t[8])b.life=Math.min(b.hp,b.life+Math.ceil(b.hp*.02*t[8]));
  if(t[7])hit(1,Math.ceil(n*t[7]*.05),false,6);
  if(heavy){
    const loss=Math.ceil(n*.35*100/(100+b.def));
    b.life=Math.max(0,b.life-loss);
    if(Math.random()*100>b.resist)b.stun=1;
    if(!b.life&&sets[1]===4&&!b.saved){b.saved=true;b.life=Math.ceil(b.hp/2)}
    f.petLog+=" · "+(b.life?"Зверь −"+loss:"Зверь выбыл");
  }
  if(n>=f.hp+f.barrier&&(f.roots||t[9]&&!b.rescue)){
    if(f.roots)f.roots=false;else b.rescue=true;
    return 0;
  }
  return n;
}
function showPetStatus(marker,f){
  const b=f.pack;
  marker.textContent=!b?"✦":!b.life?"×":b.stun?"✧":Math.ceil(b.life*100/b.hp)+"%";
  marker.parentElement.style.setProperty("--energy",(b?Math.min(100,b.energy):40)+"%");
}

const denRoles=["Вожак","Помощник","Хранитель"];
const denUnlock=[1,75,150];
function packIds(state){
  return [state.vault.active,...state.vault.den.support].map((x,k)=>state.level>=denUnlock[k]?x:-1);
}
const synergies=["Пламя и яд · взрыв спор","Лёд и тень · усиленный крит при заморозке","Пар · горение ослабляет броню","Роса · излишки лечения переходят в щит","Единство · +35% стихии","Три стихии · +10 энергии за ход"];
function packLinks(ids){
  const paths=new Set(ids.filter(i=>i>=0).map(petPath)),out=[];
  [[0,2],[1,3],[0,1],[1,2]].forEach(([a,b],k)=>{if(paths.has(a)&&paths.has(b))out.push(k)});
  if(!ids.includes(-1)&&paths.size===1)out.push(4);
  if(paths.size===3)out.push(5);
  return out;
}
function petEquip(i){
  if(!s.vault.levels[i]||busyPet(i))return;
  const v=s.vault,k=den().support.indexOf(i);
  if(k>=0)den().support[k]=v.active;
  v.active=v.active===i?-1:i;
  stay(()=>pets(i));
}
function rosterPick(action,ids){
  return `<div class="denPick">${s.vault.levels.map((l,i)=>l?wildButton(action+":"+i,petFace(i)+"<small>"+petNames[i]+"</small>",!busyPet(i),ids.includes(i)?"chosen":""):"").join("")}</div>`;
}
function packPage(i,k=0){
  const ids=packIds(s),links=packLinks(ids);
  petModal(i,"Стая",`<div class="denRoles">${ids.map((x,n)=>wildButton("party:"+i+":"+n,(x>=0?petFace(x):trailArt(14))+denRoles[n]+"<small>"+(x>=0?petNames[x]:s.level>=denUnlock[n]?"Выбрать":"Ур. "+denUnlock[n])+"</small>",s.level>=denUnlock[n],k===n?"chosen":"")).join("")}</div>
    <p>${["Вожак сражается сам. Без него стая отдыхает.","Помощник применяет активное умение на 1-м ходу и далее каждые 6 ходов.","Хранитель передаёт пассивный навык и часть характеристик."][k]}</p>
    ${rosterPick("assignPet:"+i+":"+k,[ids[k]])}
    <p>Выберите роль и зверя. Повторное нажатие освобождает место. Звери в пути недоступны.</p>
    <h3>Сохранённые составы</h3>
    ${["Кампания","Арена","Поход","Босс"].map((name,n)=>{
      const team=den().presets[n];
      return `<div class="denRow"><div>${name}<small>${team?team.filter(id=>id>=0).map(id=>petNames[id]).join(" · "):"Свободно"}</small></div>${wildButton("remember:"+i+":"+n,"Записать",ids[0]>=0)}${wildButton("recall:"+i+":"+n,"Выбрать",team&&!team.some(busyPet))}</div>`;
    }).join("")}
    <h3>Сочетания</h3>${synergies.map((x,n)=>`<p style="color:${ids[0]>=0&&links.includes(n)?"#94efd4":"#9dabb3"}">${x}</p>`).join("")}`);
}
function assignPet(i,k,id){
  if(!s.vault.levels[id]||busyPet(id)||s.level<denUnlock[k])return;
  const ids=packIds(s),old=ids.indexOf(id);
  if(old>=0)ids[old]=ids[k];
  ids[k]=old===k?-1:id;
  s.vault.active=ids.shift();den().support=ids;
  stay(()=>packPage(i,k));
}
const treeTitles=["Хищник","Хранитель","Дух"];
const treeNames=["Ядовитые когти","Пробитие","Голод","Добивание","Зоркость","Каменная кожа","Стойкость","Шипы","Восстановление","Спасение","Стихия","Энергия","Долгое эхо","Скорость","Повтор"];
const treeNotes=["Яд при обычной атаке","Атака +3%, критический урон +5%","Вампиризм +2%","Урон +10% по целям ниже 30% здоровья","Шанс крита +3%","Защита +8%","Здоровье +5%","Возвращает 5% урона, сопротивление +5%","Лечение зверя на 2% при атаке врага","Блок смертельного удара раз за бой, дополнительные уровни усиливают барьер","Стихийная сила +6%","Энергия +2 за ход","Продлевает яд, огонь и регенерацию на ход","Скорость +2","Растущий шанс повторить урон умения"];
function pointsFor(i){
  const p=animal(i),l=s.vault.levels[i];
  return Math.floor(l/5)+3*Math.max(0,evoStage(l))+p.rank-6*(i%5)-p.tree.reduce((a,b)=>a+b,0);
}
function treePage(i,k=0){
  const t=animal(i).tree,cost=t[k]+1,blocked=k%5&&t[k-1]<cost;
  petModal(i,"Инстинкты",`<h3>${petNames[i]} · ${pointsFor(i)} очк.</h3>
    <div class="denTree">${treeTitles.map((name,n)=>`<div>${name}${zeroes(5).map((_,j)=>{
      const x=n*5+j;
      return wildButton("tree:"+i+":"+x,talentArt(n,j+1)+"<b>"+t[x]+"</b>",true,(x===k?"chosen ":"")+(t[x]?"lit":""));
    }).join("")}</div>`).join("")}</div>
    <h3>${treeNames[k]} · ${t[k]}</h3><p>${treeNotes[k]}</p>
    ${blocked?"Сначала · "+treeNames[k-1]+" ур. "+cost:wildButton("grow:"+i+":"+k,"1 очко "+trailArt(10)+den().stock[2]+" / "+cost,pointsFor(i)>0&&den().stock[2]>=cost,"primary")}
    <p>Каждые 5 уровней и ступень возвышения дают по очку, эволюция даёт 3. Книги добываются в землях и на охоте.</p>`);
}
function growTree(i,k){
  const t=animal(i).tree,n=t[k]+1;
  if(pointsFor(i)<1||den().stock[2]<n||k%5&&t[k-1]<n)return;
  den().stock[2]-=n;t[k]++;stay(()=>treePage(i,k));
}
const gearKinds=["Ошейник","Нагрудник","Талисман","Ядро"];
const beastSets=["Клыки первозверя","Каменный панцирь","Зов духов"];
const kitSlot=id=>Math.floor(id/24);
const kitTier=id=>Math.floor(id%24/3);
function gearImage(id,k){
  return `<span class="beastGear" style="--metal:${id<0?"#998058":denColors[kitTier(id)]}">${trailArt(k+4)}<small>${id<0?"+":denRanks[kitTier(id)]}</small></span>`;
}
function kitPage(i,k){
  const p=animal(i),id=p.gear[k],d=den(),a=beastStats(s,i);
  const name=x=>beastSets[x%3]+" · "+denRanks[kitTier(x)];
  petModal(i,gearKinds[k]+" · "+petNames[i],`<div class="denRoles">${p.gear.map((x,n)=>wildButton("kit:"+i+":"+n,gearImage(x,n),true,k===n?"chosen":"")).join("")}</div>
    <p>${["Атака +8%","Здоровье +8%","Скорость +4, крит +3%","Сила стихии +8%"][k]} за ранг</p>
    ${id<0?"Слот свободен":wildButton("swap:"+i+":"+k+":-1",name(id)+" · Снять")}
    ${d.bag.map((n,x)=>n&&kitSlot(x)===k?`<div class="denRow">${gearImage(x,k)}<div>${name(x)} ×${n}</div>${wildButton("swap:"+i+":"+k+":"+x,"Надеть")}${wildButton("recycle:"+i+":"+x,trailArt(12)+"+"+(1+kitTier(x)))}</div>`:"").join("")}
    <h3>Комплекты · 2 / 3 / 4</h3>
    ${["Крит +12% · второй удар 40% · урон +5% за ход","Щит 10% · −10% урона · второе дыхание","Стихия +15% · энергия +5 · особый удар +50%"].map((x,n)=>"<p><b>"+beastSets[n]+" · "+a.sets[n]+"</b><br>"+x+"</p>").join("")}
    <h3>Слияние · ${trailArt(12)} ${d.stock[4]}</h3>
    <p>Три одинаковые вещи из рюкзака и пыль дают одну рангом выше. Кнопка пыли рядом с вещью разбирает один экземпляр. Источники · охота и земли.</p>
    ${d.bag.map((n,x)=>n>=3&&kitSlot(x)===k&&kitTier(x)<7?wildButton("merge:"+i+":"+x,name(x)+" → "+denRanks[kitTier(x)+1]+trailArt(12)+(kitTier(x)+1),d.stock[4]>kitTier(x)):"").join("")}`);
}
function swapGear(i,k,x){
  const d=den(),g=animal(i).gear;
  if(!s.vault.levels[i]||x!==-1&&(!d.bag[x]||kitSlot(x)!==k))return;
  if(g[k]>=0)d.bag[g[k]]++;
  if(x>=0)d.bag[x]--;
  g[k]=x;stay(()=>kitPage(i,k));
}
function consumeKit(i,x,merge){
  const d=den(),cost=kitTier(x)+1;
  if(!d.bag[x]||merge&&(d.bag[x]<3||cost>=8||d.stock[4]<cost))return;
  if(merge){d.bag[x]-=3;d.bag[x+3]++;d.stock[4]-=cost}
  else {d.bag[x]--;d.stock[4]+=cost}
  stay(()=>kitPage(i,kitSlot(x)));
}
Object.assign(wildActions,{party:packPage,assignPet,tree:treePage,grow:growTree,kit:kitPage,swap:swapGear,
  merge:(i,x)=>consumeKit(i,x,true),recycle:(i,x)=>consumeKit(i,x,false)});
