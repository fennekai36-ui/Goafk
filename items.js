const inventoryCapacity=90;
const inventorySaveKey="goafk.inventory.v1";
const itemTypes=["Шлем","Нагрудник","Пояс","Поножи","Сапоги","Плащ","Амулет","Кольцо","Меч"].map(name=>({name}));
const itemStatNames=["Сила","Выносливость","Защита","Ловкость"];
const itemRarities=[
  ["Простая","Странник","странника","#e0d5c3",0],
  ["Необычная","Лесной дозор","Лесного дозора","#79d79b",0],
  ["Редкая","Синий бастион","Синего бастиона","#8ec7ff",0],
  ["Эпическая","Ночная завеса","Ночной завесы","#d39afb",5],
  ["Легендарная","Золотой лев","Золотого льва","#ffbb56",10],
  ["Мифическая","Багровый дракон","Багрового дракона","#ff7869",10],
  ["Божественная","Небесный престол","Небесного престола","#fff1a7",10]
].map(([name,title,suffix,color,stars])=>({name,title,suffix,color,stars}));
const itemSets=[];
function gearBase(rank){return Math.round(34*1.155**rank+5*rank-24)}
itemRarities.forEach(({title,suffix,stars,name,color},rarity)=>{
  for(let star=0;star<=stars;star++){
    const rank=itemSets.length,min=gearBase(rank),max=gearBase(rank+1)-1;
    const mark=star?" ★"+star:"";
    itemSets.push({rank,star,rarity,color,name:title+mark,suffix:suffix+mark,label:name+mark,
      min,max,metal:25+10*rank+rank*rank*3});
  }
});
const lastRank=itemSets.length-1;
function makeGear(set,type,random=Math.random){
  const {min,max,rarity}=itemSets[set];
  const rolls=itemStatNames.map(()=>min+Math.floor(random()*(max-min+1)));
  return {gear:1,set,type,rarity,rolls};
}
// Linearly blend neighbouring rank distributions. The chapter boss gets a one-rank boost.
function gearOdds(stage){
  const {chapter,index,length,cycle,boss}=locate(stage);
  const position=(chapter+index/length)/25;
  const centre=Math.min(39,(cycle?37+2*(cycle-1+position):position*37)+(boss?1:0));
  const low=Math.floor(centre),fraction=centre-low,weights=new Map();
  for(const [base,share] of [[low,1-fraction],[low+1,fraction]]){
    [18,56,22,4].forEach((weight,k)=>{
      if(!share)return;
      const rank=Math.min(lastRank,Math.max(0,base+k-1));
      weights.set(rank,(weights.get(rank)||0)+share*weight);
    });
  }
  return [...weights];
}
function generateItem(stage,random=Math.random){
  const type=Math.floor(random()*itemTypes.length),odds=gearOdds(stage);
  let roll=random()*100;
  const rank=(odds.find(([,chance])=>(roll-=chance)<0)||odds.at(-1))[0];
  return makeGear(rank,type,random);
}
function itemName(item){return itemTypes[item.type].name+" "+itemSets[item.set].suffix}
function runeValue(it,code){return Math.ceil(itemSets[it.set].max*(1+code%10)/100)}
function itemStatValue(item,roll,index){
  return roll+(item.runes||[]).reduce((sum,n)=>sum+(Math.floor(n/10)===index?runeValue(item,n):0),0);
}
function totalItemStats(item){return item.rolls.reduce((sum,n,i)=>sum+itemStatValue(item,n,i),0)}
function validRunes(it){
  const valid=a=>Array.isArray(a)&&a.length===3&&a.every(n=>Number.isInteger(n)&&n>=0&&n<40);
  if(it.runes===undefined)return it.offer===undefined&&it.locks===undefined;
  const locks=it.locks??0;
  return valid(it.runes)&&Number.isInteger(locks)&&locks>=0&&locks<7&&
    (it.offer===undefined||valid(it.offer)&&it.offer.every((v,i)=>!(locks&1<<i)||v===it.runes[i]));
}
function isValidItem(item){
  const entry=itemSets[item?.set];
  return item?.gear===1&&Number.isInteger(item.set)&&!!entry&&item.rarity===entry.rarity&&
    validRunes(item)&&Number.isInteger(item.type)&&!!itemTypes[item.type]&&Array.isArray(item.rolls)&&item.rolls.length===4&&
    item.rolls.every(n=>Number.isSafeInteger(n)&&n>=entry.min&&n<=entry.max);
}
// Old sets used percentages. Promote to the first band covering the strongest stat.
const previousBases=[10,25,50,100,125,150,190,260];
const legacyAlbum=[0,1,2,3,5,7,9,12];
function convertItem(it){
  if(it?.gear!==undefined)return isValidItem(it)?it:null;
  if(!Number.isInteger(it?.set)||!previousBases[it.set]||!Number.isInteger(it.type)||!itemTypes[it.type]||
    !Number.isInteger(it.rarity)||it.rarity<0||it.rarity>7||!Array.isArray(it.rolls)||it.rolls.length!==4)return null;
  const min=Math.max(1,it.rarity*50),max=it.rarity===7?400:it.rarity*50+49;
  if(!it.rolls.every(n=>Number.isInteger(n)&&n>=min&&n<=max))return null;
  const values=it.rolls.map(n=>Math.ceil(n*previousBases[it.set]/100));
  const entry=itemSets.find(e=>e.max>=Math.max(...values));
  return {gear:1,set:entry.rank,rarity:entry.rarity,type:it.type,pinned:it.pinned===true,
    rolls:values.map(n=>Math.max(n,entry.min))};
}
function migrateGear(state){
  if(state.gearVersion===1)return;
  state.collection=state.collection.map(k=>legacyAlbum[Math.floor(k/9)]*9+k%9);
  state.filter=Math.max(0,state.filter-1);
  state.bag.items=state.bag.items.map(convertItem).filter(Boolean);
  state.bag.equipped=state.bag.equipped.map(convertItem);
  state.gearVersion=1;
}
function loadInventory(){
  try{
    const saved=JSON.parse(localStorage.getItem(inventorySaveKey));
    if(Array.isArray(saved?.items)&&Number.isSafeInteger(saved.metal)&&saved.metal>=0){
      return {metal:saved.metal,items:saved.items.map(convertItem).filter(Boolean).slice(0,inventoryCapacity),
        equipped:itemTypes.map((_,slot)=>{
          const it=convertItem(saved.equipped?.[slot]);
          return it?.type===slot?it:null;
        })};
    }
  }catch{}
  return emptyInventory();
}
function emptyInventory(){
  return {items:[],equipped:itemTypes.map(()=>null),metal:0};
}
