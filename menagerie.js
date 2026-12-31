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
    shield:guard?Math.ceil(4*Math.sqrt(stars)):0,food:level?3+Math.floor(level/4+level**2/4000):[5,15,35,80,150][rank],
    stone:level?((level+1)%5===0?2+Math.floor(stars/5):0):[2,8,24,60,150][rank]};
}
