// Stable companion IDs also index the illustrated heirlooms.
// Signature target, strength in % of attack and the effect unlocked by forging.
const signatures=[
 ["Шип чащи","snipe",250,"mark"],["Щит заставы","guard",165,"shield"],["Живая роса","heal",140,"clean"],
 ["Клык стаи","hunt",235,"bleed"],["Клинок сумерек","hunt",280,"haste"],["Уголь саламандры","wave",108,"bleed"],
 ["Перо инея","bind",155,"mark"],["Венец зари","heal",175,"shield"],["Кубок бездны","wave",135,"heal"],
 ["Коготь сокола","snipe",230,"haste"],["Лунная сталь","guard",185,"mark"],["Сфера грозы","wave",120,"drain"],
 ["Струны эха","rally",145,"haste"],["Якорь глубин","bind",170,"drain"],["Корень жизни","heal",130,"shield"],
 ["Череп вещуна","snipe",215,"bleed"],["Солнечная печать","guard",210,"heal"],["Яйцо феникса","wave",132,"clean"],
 ["Громобой","line",174,"mark"],["Чёрная жемчужина","heal",166,"haste"],["Клык рифа","hunt",260,"heal"],
 ["Абордажная сабля","line",160,"shield"],["Венец ламинарий","bind",150,"clean"],["Шлем водолаза","guard",196,"drain"],
 ["Звёздный компас","rally",180,"mark"],["Раковина прилива","heal",149,"clean"],["Щупальце бездны","wave",146,"drain"],
 ["Зеркало миражей","snipe",244,"drain"],["Весы суда","guard",198,"clean"],["Жезл полудня","heal",158,"mark"],
 ["Лик льва","line",170,"haste"],["Жало скорпиона","bind",182,"bleed"],["Сабли самума","hunt",253,"shield"],
 ["Лампа желаний","rally",165,"heal"],["Глаз сокола","snipe",290,"mark"],["Рубин заката","wave",142,"shield"],
 ["Коготь рыси","hunt",248,"mark"],["Стрела метели","snipe",251,"ice"],["Оплот ледника","guard",192,"ice"],
 ["Перо полуночи","bind",186,"haste"],["Круг клятвы","guard",216,"shield"],["Рога хранителя","heal",157,"ice"],
 ["Секира мести","line",184,"bleed"],["Снежное кружево","wave",124,"ice"],["Рог ледяного змея","line",208,"ice"],
 ["Сердце вечной мерзлоты","storm",114,"ice"]
];
const orderText={
 snipe:"Стрела в тыл, минуя первую линию",hunt:"Удар по самому раненому, ×1,5 ниже половины здоровья",
 guard:"Удар и щит передней линии на 120% атаки",heal:"Лечение всего строя",wave:"Удар по всем врагам",
 line:"Удар по передней линии",bind:"Удар и пропуск хода цели",rally:"Удар и +25 энергии остальным",
 storm:"Удар по всем, заморозка цели и удвоенный следующий удар по ней"
};
const runeText={
 mark:"Метка усиливает следующий удар по цели",shield:"Щит для раненого союзника",heal:"Лечение раненого союзника",
 haste:"Возврат энергии владельцу",drain:"Ослабление следующей атаки врага",bleed:"Два хода кровотечения",
 clean:"Снятие ослабления и лечение",ice:"Дополнительная заморозка"
};
const titans=[
 ["Аргос","Пепельный штурм",4,"Обжигает переднюю линию. Каждый третий ход пламя охватывает весь строй."],
 ["Хрим","Вечный холод",3,"Замораживает самого сильного бойца. На третьем ходу каждой фазы бьёт по всем."],
 ["Виридия","Ядовитая кровь",0,"Отравляет тыл на два хода. Целители снимают яд артефактом очищения."],
 ["Хепер","Золотой панцирь",5,"В начале каждой фазы получает щит. Ловчие пробивают его насквозь."],
 ["Морана","Кровавая жатва",2,"Преследует самого раненого. Исцеление даёт защиту от следующего удара."],
 ["Тарр","Девятый вал",1,"Бьёт по тылу. Защитники в первом ряду принимают волну на себя."],
 ["Нокс","Затмение",4,"Похищает энергию всего строя. Чародеи невосприимчивы к потере энергии."]
];
const raidSteps=[500,1500,3500,6500,11000,18000,30000,50000,85000,140000];
const warDay=()=>({date:today(),tries:0,total:0});
function newWar(){
 return {sets:[[],[],[]],slot:0,levels:blankRoster(),dust:0,cores:0,stage:0,day:warDay(),records:Array(7).fill(0),battle:null};
}
function readWar(w,c,check,int){
 const row=(v,n,fn)=>{check(Array.isArray(v)&&v.length===n);return v.map(fn)};
 const ids=v=>{
   check(Array.isArray(v)&&(v.length===0||v.length===5)&&new Set(v).size===v.length);
   return v.map(i=>{int(i,allies.length-1);check(c.copies[i]||reserves.includes(i));return i});
 };
 const clean={sets:row(w.sets,3,ids),slot:int(w.slot,2),levels:row(w.levels,allies.length,n=>int(n)),
   dust:int(w.dust),cores:int(w.cores),stage:int(w.stage),records:row(w.records,7,n=>int(n)),
   day:{date:int(w.day.date),tries:int(w.day.tries,3),total:int(w.day.total)},battle:null};
 if(w.battle){
   const b=w.battle;
   const unit=u=>{
     const x={i:int(u.i,allies.length-1,-1)};
     for(const k of ["max","hp","atk","skill","level","energy","shield","ice","weak","mark","dot","ticks","source","dealt","aid","casts"])x[k]=int(u[k]);
     for(const k of ["taken","blocks","kills"])x[k]=int(u[k]??0);
     check(x.hp<=x.max&&x.max>0&&x.energy<=100);
     return x;
   };
   const boss=int(b.boss,6,-1);
   const us=row(b.us,5,unit),foes=row(b.foes,boss<0?5:1,unit);
   ids(us.map(u=>u.i));
   check(us.some(u=>u.hp)&&foes.some(u=>u.hp));
   check(boss<0||(boss===clean.day.date%7&&b.date===clean.day.date&&clean.day.tries>0));
   check(foes.every(u=>boss<0?u.i>=0:u.i===-1));
   clean.battle={boss,us,foes,turn:int(b.turn,boss<0?19:11),target:int(b.target,foes.length-1,-1),
     hold:row(b.hold,5,n=>!!n),date:int(b.date),log:[]};
 }
 return clean;
}
function resetRaid(){
 const w=s.war;
 if(w.day.date<today()){
   w.day=warDay();
   if(w.battle?.boss>=0)w.battle=null;
   save();
 }
}
const heirArt=i=>i===46||i===47?archiveArt(i-42,"heirArt"):`<i class="heirArt" style="background-position:${i%8*100/7}% ${Math.floor(i/8)*20}%"></i>`;
const titanArt=i=>`<i class="titanArt" style="background-position:${i%4*100/3}% ${Math.floor(i/4)*100}%"></i>`;
const relicPrice=n=>[Math.ceil(8*(n+1)**1.55),n%3===2?1+Math.floor(n/3):0];
function relicBonus(n,kind){
 const base={mark:40,shield:100,heal:85,haste:25,drain:30,bleed:45,clean:40,ice:1}[kind];
 if(kind==="ice")return n>=6?2:1;
 return Math.round(base*(1+.1*(n-1)));
}
function heirloom(i){
 const w=s.war,n=w.levels[i],[name,kind,power,rune]=signatures[i],[cost,cores]=relicPrice(n);
 const owns=s.company.copies[i],value=relicBonus(n||1,rune);
 const effect={
  mark:"+"+value+"% урона в строю, гарантированный крит героя в кампании",
  shield:value+"% атаки",heal:value+"% атаки",haste:"+"+Math.min(100,value)+" энергии, в кампании ускоряет технику",
  drain:"−"+Math.min(80,value)+"% в строю, в кампании вдвое",bleed:value+"% атаки за ход в строю, в кампании два хода огня",
  clean:value+"% атаки, в кампании даёт регенерацию",ice:value+" ход. Мировые боссы вместо пропуска хода теряют 40% силы"
 }[rune];
 modal(name,`<div class="heirView">${heirArt(i)}<h3>${allies[i][0]} · ${n?"Артефакт · ур. "+n:"Артефакт не выкован"}</h3>
 <b>${allies[i][1]}</b><p>В строю · ${orderText[kind]} · ${power}% атаки.</p>
 <p>${runeText[rune]} · ${effect}.</p>
 <div class="row">Сила приёма <b>+${n*6}% → +${(n+1)*6}%</b></div>
 <small>В строю усиливает особый приём, в кампании добавляет урон от атаки героя. Эффект открывается при ковке. Каждый третий уровень требует ядра.</small>
 <div class="warStock">${heirArt(46)} ${num(w.dust)} / ${num(cost)} ${heirArt(47)} ${w.cores} / ${cores}</div>
 ${owns?button("forgeHeir:"+i,n?"Усилить":"Выковать","primary",w.dust<cost||w.cores<cores?"disabled":""):button("altar:"+schoolOf(i),"Призвать спутника","primary")}
 ${button("worldBoss","Ядра и звёздная пыль · к боссу","line")}${button("warHall","Звёздная пыль · 5 × 5","line")}</div>`,"inspectAlly:"+i);
}
function forgeHeir(i){
 const w=s.war,n=w.levels[i],[dust,cores]=relicPrice(n);
 if(!s.company.copies[i]||w.dust<dust||w.cores<cores)return;
 w.dust-=dust;w.cores-=cores;w.levels[i]++;
 update(()=>heirloom(i));
}
function heroHeir(f,i){
 const n=s.war.levels[i];
 if(!n)return 0;
 const kind=signatures[i][3],v=relicBonus(n,kind),gain=Math.ceil(f.a.attack*v/100);
 switch(kind){
 case "mark":f.mark=true;break;
 case "shield":f.barrier+=gain;break;
 case "heal":f.hp=Math.min(f.a.health,f.hp+gain);break;
 case "haste":f.charge=Math.max(0,f.charge-Math.ceil(v/25));break;
 case "drain":f.chain++;break;
 case "bleed":f.burn+=2;break;
 case "clean":f.regen++;f.hp=Math.min(f.a.health,f.hp+gain);break;
 case "ice":f.freeze+=v;break;
 }
 return Math.ceil(f.a.attack*n*.06);
}

// Five temporary recruits keep the mode playable before the first summons.
const reserves=[1,3,0,2,5];
const warRole=i=>rolesById[i];
function warUnit(i,enemyRank=null){
 const owned=enemyRank===null&&s.company.copies[i];
 const f=owned?follower(s,i):{force:0,life:0,skill:0};
 const level=owned?s.war.levels[i]:0,r=warRole(i);
 const scale=enemyRank===null?1:.78+.055*enemyRank+.001*enemyRank**2;
 const max=Math.round(([345,560,365,435,320,390][r]+f.life*3)*scale);
 const atk=Math.round(([62,37,42,58,56,49][r]+f.force*1.4)*scale);
 return {i,max,hp:max,atk,level,skill:f.skill+level*6,energy:0,shield:0,ice:0,weak:0,mark:0,dot:0,ticks:0,source:0,dealt:0,taken:0,blocks:0,kills:0,aid:0,casts:0};
}
function warEnemies(rank){
 const groups=[[10,4,0,2,6],[10,13,9,14,17],[23,21,18,19,26],[28,30,31,29,35],[38,36,37,41,45]];
 return groups[rank%5].map(i=>warUnit((i+7*Math.floor(rank/5))%allies.length,rank));
}
const living=team=>team.filter(u=>u.hp>0);
const firstLine=team=>living(team.slice(0,2)).length?living(team.slice(0,2)):living(team);
const wounded=team=>living(team).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0];
const warName=u=>u.i<0?"Босс":allies[u.i][0];
const warTotal=b=>b.us.reduce((n,u)=>n+u.dealt,0);
function warHeal(a,u,n,b){
 if(!u||!u.hp)return;
 const gain=Math.min(u.max-u.hp,Math.ceil(n));
 u.hp+=gain;a.aid+=gain;u.gained=(u.gained||0)+gain;
 if(gain&&b.boss===4)u.shield+=Math.ceil(gain*.6);
}
function warHit(a,u,n,b){
 if(!u.hp)return;
 const boss=u.i===-1;
 const weak=boss&&a.i>=0&&warRole(a.i)===titans[b.boss][2];
 let damage=Math.ceil(n*(weak?1.5:1)*(1+u.mark/100));
 u.mark=0;
 const block=boss&&weak&&b.boss===3?0:Math.min(damage,u.shield);
 u.shield-=block;u.blocks+=block;
 damage=Math.min(u.hp,damage-block);
 u.taken+=damage;if(u.hp===damage)a.kills++;
 u.hp-=damage;a.dealt+=damage;u.lost=(u.lost||0)+damage;
 if(!boss)u.energy=Math.min(100,u.energy+10);
}
function warFreeze(u,n){
 if(u.i<0)u.weak=Math.max(40,u.weak);
 else u.ice+=n;
}
function runeCast(a,target,team,b){
 const kind=signatures[a.i][3],v=relicBonus(a.level,kind);
 const friend=wounded(team);
 switch(kind){
 case "mark":target.mark+=v;break;
 case "shield":friend.shield+=Math.ceil(a.atk*v/100);break;
 case "clean":friend.weak=friend.ice=friend.dot=friend.ticks=0;warHeal(a,friend,a.atk*v/100,b);break;
 case "heal":warHeal(a,friend,a.atk*v/100,b);break;
 case "haste":a.energy=Math.min(100,v);break;
 case "drain":target.weak=Math.max(target.weak,Math.min(v,80));break;
 case "bleed":target.dot=Math.ceil(a.atk*v/100);target.ticks=2;target.source=team.indexOf(a);break;
 case "ice":warFreeze(target,v);break;
 }
}
function warMove(b,ours,j){
 const team=ours?b.us:b.foes,other=ours?b.foes:b.us,a=team[j];
 if(!a?.hp||!living(other).length)return;
 if(a.ice){a.ice--;b.log.push(warName(a)+" · лёд");return}
 const special=a.energy>=100&&(!ours||!b.hold[j]);
 const [,kind,power]=signatures[a.i];
 const line=firstLine(other),rear=living(other.slice(2));
 const focus=ours?other[b.target]:null;
 let target=focus?.hp&&line.includes(focus)?focus:line[j%line.length];
 const atk=a.atk*(1-a.weak/100);
 a.weak=0;
 if(!special){
   warHit(a,target,atk,b);
   a.energy=Math.min(100,a.energy+35);
   return;
 }
 a.energy=0;a.casts++;a.fired=true;
 const before=a.dealt,healed=a.aid;
 let amount=atk*power/100*(1+a.skill/100);
 if(kind==="hunt"){
   target=wounded(other);
   if(target.hp*2<=target.max)amount*=1.5;
 }
 if(kind==="snipe"&&rear.length)target=wounded(rear);
 if(kind==="heal")living(team).forEach(u=>warHeal(a,u,amount,b));
 else{
   const targets=kind==="line"?line:["wave","storm"].includes(kind)?living(other):[target];
   for(const u of targets)warHit(a,u,amount,b);
   if(kind==="guard")for(const u of firstLine(team))u.shield+=Math.ceil(atk*1.2);
   if(kind==="rally")for(const u of living(team))if(u!==a)u.energy=Math.min(100,u.energy+25);
   if(kind==="bind"||kind==="storm")warFreeze(target,1);
   if(kind==="storm")target.mark+=100;
 }
 if(a.level)runeCast(a,target.hp?target:living(other)[0]||target,team,b);
 b.log.push((ours?"":"Враг · ")+warName(a)+" · "+allies[a.i][1]+" "+(a.dealt-before||"+"+(a.aid-healed)));
}
const raidPhase=b=>Math.floor(b.turn/4);
function titanMove(b){
 const a=b.foes[0],phase=raidPhase(b),group=living(b.us),front=firstLine(b.us),rear=living(b.us.slice(2));
 if(!group.length)return;
 let targets=front,scale=1;
 const pulse=b.turn%4===2;
 switch(b.boss){
 case 0:if((b.turn+1)%3===0)targets=group;break;
 case 1:{
   const top=group.reduce((u,v)=>u.atk>v.atk?u:v);
   if(b.turn%2===0)top.ice++;
   targets=pulse?group:[top];break;
 }
 case 2:
   targets=rear.length?rear:front;
   if(b.turn%2===0)targets.forEach(u=>{u.dot=12+phase*6;u.ticks=2;u.source=0});
   break;
 case 3:targets=pulse?group:front;break;
 case 4:targets=[wounded(group)];scale=1.75;break;
 case 5:{
   const tanks=front.filter(u=>warRole(u.i)===1);
   targets=tanks.length?tanks:rear.length?rear:front;scale=1.4;break;
 }
 case 6:
   targets=group;scale=.78;
   if(b.turn%2===0)group.forEach(u=>{if(warRole(u.i)!==4)u.energy=Math.max(0,u.energy-20)});
   break;
 }
 // Later phases change who must be protected, even with the same lineup.
 if(phase===1&&b.turn%2===1){
   const weak=wounded(group);
   weak.mark+=50;
   b.log.push("Печать разлома · "+warName(weak)+" +50% входящего урона");
 }
 if(phase===2&&pulse){targets=group;b.log.push("Ярость · удар по всем")}
 const atk=(a.atk+phase*21)*scale*(1-a.weak/100);
 a.weak=0;
 for(const u of targets)warHit(a,u,atk,b);
 b.log.push(titans[b.boss][1]+" · "+targets.map(warName).join(", "));
}
function warRound(b,frames){
 b.log=[];
 for(const u of [...b.us,...b.foes]){u.lost=0;u.gained=0;u.fired=false}
 const raid=b.boss>=0;
 // Capture actual action order and state changes for playback only, outside the save.
 const all=[...b.us,...b.foes];
 function action(unit,run,tick=false){
   if(!frames)return run();
   const before=all.map(u=>({...u}));
   run();
   const changes=[];
   all.forEach((u,index)=>{
     const prev=before[index];
     if(["hp","shield","ice","energy","dot","weak","mark","casts","taken","aid"].some(k=>prev[k]!==u[k])){
       changes.push({index,after:{...u},damage:u.taken-prev.taken,heal:u.hp-prev.hp+u.taken-prev.taken,blocked:u.blocks-prev.blocks});
     }
   });
   const actor=all.indexOf(unit);
   if(changes.length)frames.push({actor,changes,tick,ultimate:!tick&&unit.casts>before[actor].casts});
 }
 function move(ours,j){
   const u=(ours?b.us:b.foes)[j];
   if(u.hp)action(u,()=>warMove(b,ours,j));
 }
 for(const [team,other] of [[b.us,b.foes],[b.foes,b.us]]){
   for(const u of living(team))if(u.dot){
     const source=other[u.source]||other[0];
     action(source,()=>{
       warHit(source,u,u.dot,b);
       if(--u.ticks<=0)u.dot=0;
     },true);
   }
 }
 for(let j=0;j<5;j++){
   if(!raid&&b.turn%2)move(false,j);
   move(true,j);
   if(!raid&&!(b.turn%2))move(false,j);
 }
 if(raid)action(b.foes[0],()=>titanMove(b));
 b.turn++;
 if(b.boss===3&&b.turn%4===0)b.foes[0].shield=400+100*raidPhase(b);
 return !living(b.us).length||!living(b.foes).length||b.turn>=(raid?12:20);
}
function settleWar(b){
 const w=s.war,d=w.day,raid=b.boss>=0,win=!living(b.foes).length;
 let dust=0,cores=0,seals=0,xp=0;
 if(raid){
   const score=warTotal(b),old=d.total;
   d.total+=score;
   w.records[b.boss]=Math.max(w.records[b.boss],score);
   raidSteps.forEach((v,j)=>{
     if(old<v&&d.total>=v){dust+=8+4*j;cores+=1+Math.floor(j/3);if(j%2)seals++}
   });
   xp=Math.floor(score/80);
 }else if(win){
   w.stage++;dust=4+Math.floor(w.stage/5);
   xp=25+5*w.stage;
 }
 w.dust+=dust;w.cores+=cores;
 if(seals)grantSeals(s.company,seals);
 const trained=b.us.filter(u=>s.company.copies[u.i]);
 xp=combatStudy(s,xp);
 if(xp)for(const u of trained)study(s,u.i,xp);
 w.battle=null;
 return {dust,cores,seals,xp:trained.length?xp:0};
}

function warLine(){
 const w=s.war;
 if(!w.sets[w.slot].length){
   const pool=allies.map((_,i)=>i).filter(i=>s.company.copies[i]);
   const order=[1,3,2,4,0,5];
   const selected=[];
   for(const role of order){
     const id=pool.find(i=>warRole(i)===role);
     if(id!==undefined)selected.push(id);
   }
   const five=[...new Set([...selected,...pool,...reserves])].slice(0,5);
   w.sets[w.slot]=five.sort((a,b)=>order.indexOf(warRole(a))-order.indexOf(warRole(b)));
   save();
 }
 return w.sets[w.slot];
}
function warTabs(raid){
 return `<div class="paths">${button("warHall","Лига 5 × 5",raid?"":"on")}${button("worldBoss","Мировой босс",raid?"on":"")}${button("warGuide",icon("circle-help"),"","aria-label='Правила'")}</div>`;
}
const warBack=raid=>raid?"worldBoss":"warHall";
let raidView=false;
function warGuide(){
 modal("Боевой строй",`<h3>Два ряда</h3><p>Первые двое прикрывают остальных. Нажмите на бойца, чтобы поменять его позицию или заменить. Гости помогают до призыва, но не получают опыт и артефакты.</p>
 <h3>Тактика</h3><p>Укажите цель в первой линии противника. Обычный удар даёт 35 энергии, полученный удар — 10. При 100 боец вместо следующей атаки применяет особый приём. Нажмите на своего бойца, чтобы придержать приём или разрешить его снова.</p>
 <p>В лиге стороны по очереди начинают раунд. Победите за 20 раундов. Поражение можно переиграть.</p>
 <h3>Босс дня</h3><p>Три попытки до 00:00 UTC. Урон суммируется за день. Бой длится до 12 раундов, сила босса растёт на 5-м и 9-м. Во второй фазе босс метит раненых, в третьей бьёт по всем на 11-м ходу. Уязвимая роль наносит на 50% больше урона. Заморозка снижает силу босса на 40%.</p>
 <p>Награды приходят автоматически после боя. Звёздную пыль и ядра тратьте в карточках спутников. При закрытии бой сохраняется. Незаконченная битва с боссом сгорает при смене дня.</p>`,warBack(raidView));
}
function warSetup(id){
 const w=s.war,raid=id>=0;
 const line=warLine();
 const row=(start,end)=>`<div class="warRow">${line.slice(start,end).map((i,j)=>{
   const u=warUnit(i);
   return button("warPick:"+(start+j),face(i)+`<b>${allies[i][0]}</b><small>${s.company.copies[i]?roleOf(i)[0]:"Гость"} · ${u.atk}</small>`,
     raid&&warRole(i)===titans[id][2]?"advantage":"");
 }).join("")}</div>`;
 return `<div class="warSelect"><span>Боевой строй</span>${w.sets.map((_,j)=>button("warSet:"+j,["I","II","III"][j],j===w.slot?"on":"")).join("")}${button("warFill",icon("rotate-ccw"),"","title='Собрать заново'")}</div>
 <div class="formation">${row(0,2)}${row(2,5)}</div><small>Нажмите на бойца для замены · число под именем — атака</small>
 ${button("warStart:"+Number(raid),raid?"Вызвать · осталось "+(3-w.day.tries):"Начать бой","primary",raid&&w.day.tries>=3?"disabled":"")}`;
}
function warPick(pos){
 const line=warLine(),id=line[pos],u=warUnit(id);
 const ids=[...new Set([...line,...allies.map((_,i)=>i).filter(i=>s.company.copies[i]),...reserves])];
 modal("Позиция "+(pos+1)+" · "+(pos<2?"фронт":"тыл"),`<div class="warProfile">${face(id)}<div><h3>${allies[id][0]} · ${roleOf(id)[0]}</h3>${icon("heart")} ${u.hp} · ${icon("sword")} ${u.atk}</div></div>
 <p>${allies[id][1]} · ${orderText[signatures[id][1]]} · ${signatures[id][2]}% атаки.</p>
 ${button("heirloom:"+id,heirArt(id)+signatures[id][0]+" · "+u.level,"heirLink")}
 <p>Выберите союзника. Бойцы в строю поменяются местами.</p>
 <div class="warRoster">${ids.map(i=>button("warSwap:"+(pos*100+i),face(i)+`<b>${allies[i][0]}</b><small>${roleOf(i)[0]}<br>${line.includes(i)?"№"+(line.indexOf(i)+1):s.company.copies[i]?"Резерв":"Гость"} · ${warUnit(i).atk}</small>`,i===id?"advantage":"")).join("")}</div>`,warBack(raidView));
}
function warSwap(code){
 const line=warLine(),i=code%100,j=Math.floor(code/100),old=line.indexOf(i);
 if(j<0||j>4||!allies[i]||(!s.company.copies[i]&&!reserves.includes(i)))return;
 if(old>=0)line[old]=line[j];
 line[j]=i;
 update(()=>warHub(raidView));
}
function warHub(raid){
 stopWar();
 resetRaid();
 if(s.war.battle)return warScreen();
 raidView=raid;
 const w=s.war,d=w.day,id=d.date%7;
 let top;
 if(raid){
   const [name,skill,role,info]=titans[id],next=raidSteps.find(x=>x>d.total);
   top=`<div class="warBanner">${titanArt(id)}<div><small>МИРОВОЙ БОСС · ${d.tries}/3</small><h3>${name}</h3>
   <b>${roles[role][0]} · +50%</b><small>Рекорд · ${num(w.records[id])}</small></div></div>
   <p><b>${skill}.</b> ${info}</p>
   ${button("raidBook",heirArt(47)+`<span>Урон · ${num(d.total)}${next?" / "+num(next):" ✓"}<small>Награды и расписание · 00:00 UTC</small></span>`+icon("chevron-right"),"heirLink")}`;
 }else{
   const foes=warEnemies(w.stage);
   top=`<div class="warBanner">${titanArt(7)}<div><small>ЛИГА ПЯТИ · БОЙ ${w.stage+1}</small><h3>${["Дозор","Чёрный штандарт","Армада","Сыны песка","Северный легион"][w.stage%5]}</h3>
   <b>${4+Math.floor(w.stage/5)} пыли · ${25+5*(w.stage+1)} XP</b></div></div>
   <div class="scoutLine">${foes.map((u,j)=>button("warScout:"+j,face(u.i)+"<small>"+allies[u.i][0]+"</small>")).join("")}</div>`;
 }
 modal(raid?"Разлом":"Арена",warTabs(raid)+`<section class="warPanel">${top}${warSetup(raid?id:-1)}</section>`,"realm");
}
function warScout(j){
 const u=warEnemies(s.war.stage)[j],i=u.i;
 modal(allies[i][0],`<div class="warProfile">${face(i)}<div>${roleOf(i)[0]} · ${j<2?"Фронт":"Тыл"}<br>${icon("heart")} ${u.hp} · ${icon("sword")} ${u.atk}</div></div><p>${allies[i][1]} · ${orderText[signatures[i][1]]} · ${signatures[i][2]}% атаки.</p>`,"warHall");
}
function raidBook(){
 resetRaid();
 const d=s.war.day;
 modal("Разлом · календарь",`<h3>Следующие семь дней</h3>
 ${titans.map((_,j)=>{
   const id=(d.date+j)%7,[name,skill,role,info]=titans[id];
   return `<details class="raidEntry"><summary>${titanArt(id)}<span>${name}<small>${j?new Date((d.date+j)*86400000).toLocaleDateString("ru",{timeZone:"UTC",day:"numeric",month:"long"}):"Сегодня"} · ${roles[role][0]} +50%</small></span></summary>${skill} · ${info} Рекорд ${num(s.war.records[id])}</details>`;
 }).join("")}
 <h3>Урон за день · ${num(d.total)}</h3><p>За каждый рубеж один раз в день начисляются пыль и ядра. Каждый второй рубеж даёт печать.</p>
 ${raidSteps.map((v,j)=>`<div class="warStock">${v<=d.total?"✓":""} ${num(v)} ${heirArt(46)} ${8+4*j} ${heirArt(47)} ${1+Math.floor(j/3)} ${j%2?icon("sparkles"):""}</div>`).join("")}`,"worldBoss");
}


let warTimer=0;
function stopWar(){clearTimeout(warTimer);warTimer=0;stopPlayback()}
function warStart(mode){
 resetRaid();
 const w=s.war,raid=mode===1;
 if(w.battle)return warScreen();
 if(raid&&w.day.tries>=3)return warHub(true);
 const boss=raid?w.day.date%7:-1;
 if(raid)w.day.tries++;
 const titan={...warUnit(1),i:-1,hp:1e12,max:1e12,atk:44,shield:boss===3?400:0};
 w.battle={boss,date:w.day.date,turn:0,log:[],target:-1,hold:Array(5).fill(false),
   us:warLine().map(i=>warUnit(i)),foes:raid?[titan]:warEnemies(w.stage)};
 update(warScreen);
}
function warNumbers(u){
 return (u.lost?`<em class="warLost">−${u.lost}</em>`:"")+(u.gained?`<em class="warGain">+${u.gained}</em>`:"");
}
function warScreen(){
 const b=s.war.battle;
 if(!b)return;
 raidView=b.boss>=0;
 if(!raidView)return leagueScreen(b);
 const row=(ours,rear)=>{
   const team=ours?b.us:b.foes;
   return `<div class="warRow">${team.map((u,j)=>{
     if((j>=2)!==rear)return "";
     const hint=!u.hp?"Выбыл":u.ice?"Лёд "+u.ice:u.dot?"Яд":u.shield?"Щит "+u.shield:u.mark?"Метка":u.weak?"Слабость":ours&&b.hold[j]?"Ждать":u.energy>=100?"Приём":u.hp;
     const picked=ours?b.hold[j]:b.target===j;
     return button((ours?"warHold:":"warTarget:")+j,face(u.i)+warNumbers(u)+`<span>${allies[u.i][0]}<small>${hint}</small></span>
       <i class="lifeBar"><i style="width:${u.hp*100/u.max}%"></i></i><i class="energyBar"><i style="width:${u.energy}%"></i></i>`,
       (u.fired?"fired ":"")+(picked?"selected ":"")+(u.energy===100?"charged ":""),!u.hp||!ours&&!firstLine(team).includes(u)?"disabled":"");
   }).join("")}</div>`;
 };
 const boss=b.foes[0];
 const foes=raidView?`<div class="warBanner">${titanArt(b.boss)}${warNumbers(boss)}<div><small>ФАЗА ${raidPhase(b)+1} · Атака ${boss.atk+raidPhase(b)*21}</small><h3>${titans[b.boss][0]}</h3>
   Урон ${num(warTotal(b))} ${boss.shield?" · Щит "+boss.shield:""}${boss.weak?" · Слабость":""}</div></div>`:row(false,true)+row(false,false);
 modal("Раунд "+(b.turn+1)+" / "+(raidView?12:20),`<section class="warField"><div class="hostile">${foes}</div>
 <div class="warLog">${b.log.length?b.log.map(esc).join("<br>"):raidView?titans[b.boss][3]:"Выберите цель на передней линии"}</div>
 ${row(true,false)}${row(true,true)}
 <div class="paths">${button("warExit","Выйти")}${button("warAuto",warTimer?"Пауза":"Авто",warTimer?"on":"")}${button("warStep","Ход","primary")}</div>
 <small>Нажмите на союзника, чтобы отложить приём. Синяя полоса — энергия. Закрытие окна ставит бой на паузу.</small></section>`);
}
function warStep(advance){
 stopWar();
 resetRaid();
 const b=s.war.battle;
 if(!b)return warHub(raidView);
 if(b.boss<0)return playLeague(b,advance);
 if(!warRound(b)){
   if(typeof advance==="function")warTimer=setTimeout(advance,1550);
   return update(warScreen);
 }
 warResult(b);
}
function warResult(b){
 stopWar();
 if(s.war.battle!==b)return;
 const before=beforeLoot();
 const {dust,cores,seals,xp}=settleWar(b);
 queueMicrotask(()=>receivedLoot(before));
 if(b.boss<0)return leagueResult(b,dust,seals,xp);
 const raid=b.boss>=0;
 update(()=>modal(raid?"Урон · "+num(warTotal(b)):living(b.foes).length?"Отступление":"Победа",
 `<div class="warStock">${heirArt(46)} +${dust} ${heirArt(47)} +${cores} ${icon("sparkles")} +${seals}</div>
 <p>${b.turn} раундов · ${xp?"Каждому призванному бойцу +"+xp+" XP":"Без опыта"}${raid?" · За день "+num(s.war.day.total):""}</p>
 <small>Урон · лечение · особые приёмы</small>
 ${b.us.map(u=>button("heirloom:"+u.i,face(u.i)+`<span>${warName(u)}<small>${num(u.dealt)} · ${num(u.aid)} · ${u.casts}</small></span>`+heirArt(u.i),"heirLink")).join("")}
 ${button(warBack(raid),raid?"К разлому":"К строю","primary")}`,warBack(raid)));
}
function warAuto(){
 if(warTimer){stopWar();return warScreen()}
 const advance=()=>{
   if(!dialog.open||!dialog.querySelector(".warField")||!s.war.battle){stopWar();return}
   if(document.hidden){stopWar();warScreen();return}
   warStep(advance);
 };
 advance();
}
function warExit(){
 stopWar();
 modal("Покинуть поле?",`<p>${raidView?"Попытка уже потрачена. Нанесённый урон будет засчитан.":"Победа и награда не засчитаются."}</p>${button("warRetreat","Завершить бой","line")}${button("warResume","Продолжить","primary")}`);
}
const warActions={
 warHall:()=>warHub(false),worldBoss:()=>warHub(true),raidBook,warGuide,heirloom,forgeHeir,warPick,warSwap,warScout,
 warSet:i=>{s.war.slot=i;update(()=>warHub(raidView))},
 warFill:()=>{s.war.sets[s.war.slot]=[];warHub(raidView)},
 warStart,warStep,warExit,warAuto,warResume:warScreen,skipVolley,pauseVolley,tempo,
 warRetreat:()=>{resetRaid();if(s.war.battle)warResult(s.war.battle);else warHub(true)},
 warHold:i=>{const b=s.war.battle;b.hold[i]=!b.hold[i];update(warScreen)},
 warTarget:i=>{const b=s.war.battle;b.target=b.target===i?-1:i;update(warScreen)}
};
