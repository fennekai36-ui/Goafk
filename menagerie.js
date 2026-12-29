const paths=["Пламя","Прилив","Чаща","Сумрак"];
const petNames=["Уголёк","Игнис","Вепрь","Феникс","Вулкан","Плюх","Атолл","Нерпа","Хват","Левиафан","Репей","Барсук","Рысь","Ветвь","Древень","Грач","Луна","Багира","Фантом","Астра"];
// Base strike as % of attack, secondary effect and magnitude.
const instincts=[
  [65,"burn",1],[95,"burn",2],[150,"chain",1],[110,"regen",3],[200,"burn",4],
  [45,"heal",8],[60,"barrier",15],[80,"regen",2],[180,"bite",40],[145,"freeze",2],
  [60,"poison",1],[100,"barrier",12],[145,"poison",2],[105,"heal",22],[130,"chain",4],
  [70,"mark",1],[100,"haste",1],[170,"mark",1],[150,"freeze",1],[150,"haste",3]
];
const effects={
  burn:["Поджог",n=>"Огонь на "+n+" х.",(f,n)=>f.burn+=n],
  poison:["Споры",n=>"Яд на "+n+" х.",(f,n)=>f.poison+=n],
  chain:["Натиск",n=>"Ослабляет следующие удары ×"+n,(f,n)=>f.chain+=n],
  freeze:["Ледяной рёв",n=>"Срывает атаки ×"+n,(f,n)=>f.freeze+=n],
  regen:["Возрождение",n=>"Лечение на "+n+" х.",(f,n)=>f.regen+=n],
  mark:["Слежка",()=>"Ставит метку для критического удара",f=>f.mark=true],
  barrier:["Панцирь",n=>"Барьер на "+n+"% здоровья",(f,n)=>f.barrier+=Math.ceil(f.a.health*n/100)],
  heal:["Живой ключ",n=>"Лечение на "+n+"%",(f,n)=>f.hp=Math.min(f.a.health,f.hp+Math.ceil(f.a.health*n/100))],
  bite:["Кровопийца",n=>"Возвращает "+n+"% нанесённого урона",(f,n,d)=>f.hp=Math.min(f.a.health,f.hp+Math.ceil(d*n/100))],
  haste:["Лунный свет",n=>"Ускоряет обе техники на "+n+" х.",(f,n)=>{f.guard=Math.max(0,f.guard-n);f.charge=Math.max(0,f.charge-n)}]
};
function petFace(i){
  return `<i class="beast" style="background-position:${i%5*25}% ${Math.floor(i/5)*100/3}%"></i>`;
}
function petSlot(){
  const i=s.vault.active;
  return button("pets",i<0?petFace(s.vault.path*5):petFace(i),"slot familiar"+(i<0?" noPet":""),'aria-label="Питомцы" title="Питомцы"');
}
function petInfo(v,i){
  const level=v.levels[i],rank=i%5,stars=Math.floor(level/5);
  const [base,key,n]=instincts[i];
  const guard=stars&&v.guard[i];
  return {level,rank,key,n,stars,guard,damage:base+6*Math.max(0,level-1)+(guard?0:stars*25),
    shield:guard?stars*4:0,food:level?3+level*2+Math.floor(level**2/4):[5,15,35,80,150][rank],
    stone:level?((level+1)%5===0?2+stars:0):[2,8,24,60,150][rank]};
}
function petTurn(f){
  const v=s.vault,i=v.active;
  if(i<0||f.turn%4!==0)return;
  const a=petInfo(v,i),d=Math.min(f.enemy,Math.ceil(f.a.attack*a.damage/100*(1+talentRatio(s,21))));
  effects[a.key][2](f,a.n,d);
  if(a.shield)effects.barrier[2](f,a.shield);
  hit(1,d,true);
  f.petLog=petNames[i]+" · "+effects[a.key][0]+" −"+d;
  if(!f.enemy)finish(true);
}
function pets(i){
  const v=s.vault;
  if(!petNames[i])i=v.active<0?v.path*5:v.active;
  const j=Math.floor(i/5),a=petInfo(v,i),q=v.stock;
  const [title,describe]=effects[a.key],ready=q[2]>=a.food&&q[3+j]>=a.stone;
  modal("Питомцы",`<section class="pets">
    <div class="paths">${paths.map((name,k)=>button("pets:"+(k*5),relic(12+k)+name,j===k?"on":"")).join("")}</div>
    <div class="pack">${Array.from({length:5},(_,k)=>{
      const id=j*5+k;
      return button("pets:"+id,petFace(id)+grade(k)+"<small>"+(v.active===id?"В бою":v.levels[id]?"Ур. "+v.levels[id]:"Закрыт")+"</small>",(v.levels[id]?"":"locked ")+(i===id?"chosen":""),'aria-label="'+petNames[id]+'"')
    }).join("")}</div>
    <div class="petBio">${petFace(i)}<div><h3>${petNames[i]}</h3>${grade(a.rank)} ${gradeNames[a.rank]}<p>${a.level?"Уровень "+a.level+" · Ранг "+a.stars:"Не приручён"}</p></div></div>
    <b>${title} · ${+(a.damage*(1+talentRatio(s,21))).toFixed(2)}% атаки</b><p>${describe(a.n)}. ${a.shield?"Ещё "+a.shield+"% барьера. ":""}Ходы 1, 5, 9 и далее.</p>
    ${a.stars?`<div class="paths">${button("petStance:"+i,"Натиск +"+25*a.stars+"%",a.guard?"":"on")}${button("petStance:"+(i+20),"Барьер "+4*a.stars+"%",a.guard?"on":"")}</div>`:"<small>С 5-го уровня можно менять натиск на барьер. Каждый пятый уровень усиливает выбранный эффект.</small>"}
    <div class="feed">${relic(11)}${num(q[2])} / ${a.food}${a.stone?relic(j+12)+num(q[3+j])+" / "+a.stone:""}</div>
    <div class="actions">${a.level?button("petEquip:"+i,v.active===i?"Оставить дома":"В бой"):""}${button("petTrain:"+i,a.level?"Улучшить до "+(a.level+1):"Приручить","primary",ready?"":"disabled")}</div>
    <div class="attune">${button("attune:"+j,relic(12+j)+(v.path===j?"Сбор AFK · "+paths[j]:"Собирать · "+paths[j]),"",v.path===j?"disabled":"")}</div>
    <small>За час AFK — 3 корма и 1 камень выбранной стези. Смена собирает добычу. Корм также дают за задания, камни — за новых боссов и походы. В бой выходит один питомец.</small>
    </section>`,"hero");
}
function petTrain(i){
  if(!petNames[i])return;
  const v=s.vault,a=petInfo(v,i),k=3+Math.floor(i/5);
  if(v.stock[2]<a.food||v.stock[k]<a.stone)return;
  v.stock[2]-=a.food;v.stock[k]-=a.stone;
  v.levels[i]++;
  if(v.active<0)v.active=i;
  stay(()=>pets(i));
}
function petEquip(i){
  if(!s.vault.levels[i])return;
  s.vault.active=s.vault.active===i?-1:i;
  stay(()=>pets(i));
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
