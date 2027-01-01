const dustArt='<i class="spellDust" aria-hidden="true"></i>';
function dustYield(it){return 1+it.rarity*2+Math.floor(itemSets[it.set].star/2)}
function salvage(state,it){
 state.bag.metal+=metalValue(it);
 state.magicDust+=dustYield(it);
}
function runeItem(id){return id<9?s.bag.equipped[id]:s.bag.items[id-9]}
function runeCost(it){
 const locks=(it.runes||[]).filter((_,j)=>it.locks&1<<j).length;
 return (10+it.rarity*4)*[1,2,4][locks];
}
function runeLabel(it,n){
 return itemStatNames[Math.floor(n/10)]+" +"+num(runeValue(it,n));
}
function runeGate(id){
 const it=runeItem(id);
 return button("enchant:"+id,dustArt+(it.offer?"Оценить чары":it.runes?"Изменить чары":"Зачаровать"),"line");
}
function enchantList(){
 const entries=[...s.bag.equipped,...s.bag.items].map((it,id)=>it?button("enchant:"+id,art(it)+gearStar(it)+
   "<small>"+itemTypes[it.type].name+"</small>"+(it.offer?"✦":it.runes?"Чары":""),"smithCard",color(it)):"");
 modal("Зачарование",`<section class="smithRoom">${forgeTabs(4)}
 <div class="dustBalance">${dustArt} Магическая пыль · ${num(s.magicDust)}</div>
 <div class="smithScroll"><p>Выберите вещь. Пыль даёт разбор снаряжения.</p>
 ${entries.slice(0,9).some(Boolean)?'<h3>На герое</h3><div class="smithPool">'+entries.slice(0,9).join("")+'</div>':""}
 <h3>Рюкзак</h3><div class="smithPool">${entries.slice(9).join("")}</div>
 ${entries.some(Boolean)?"":button("story","Добыть снаряжение","primary")}</div></section>`,"bag");
 dialog.classList.add("forgeRoom");
}
function enchant(id){
 const it=runeItem(id);
 if(!it)return enchantList();
 const cost=runeCost(it),old=it.runes||[],fresh=it.offer;
 const delta=fresh?totalItemStats({...it,runes:fresh})-totalItemStats(it):0;
 const lines=[0,1,2].map(j=>{
   const locked=!!(it.locks&1<<j);
   const name=old.length?runeLabel(it,old[j]):"Пусто";
   const offer=fresh?runeLabel(it,fresh[j]):"";
   return button("lockRune:"+(id*3+j),icon(locked?"lock-keyhole":"sparkles")+
     `<span>${name}</span>`+(fresh?icon("chevron-right")+"<b>"+offer+"</b>":'<small>'+(locked?"Закреплено":old.length?"Закрепить":"Свойство "+(j+1))+'</small>'),
     "runeLine"+(locked?" fixed":""),`aria-pressed="${locked}" ${fresh||!old.length||!locked&&[3,5,6].includes(it.locks)?"disabled":""}`);
 }).join("");
 const back=id<9?"socket:"+id:"item:"+(id-9);
 modal("Зачарование",`<section class="runeDesk">
  <div class="runeAltar">${art(it)}<strong style="color:${itemSets[it.set].color}">${itemName(it)}</strong></div>
  <div class="dustBalance">${dustArt} ${num(s.magicDust)} ${button("enchantList","Сменить вещь","innPlain")}</div>
  <h3>${fresh?"Изменение суммы · "+(delta>0?"+":"")+num(delta):"Свойства предмета"}</h3>
  ${lines}
  ${fresh?`<p>Пыль уже потрачена. Новые свойства вступят в силу после замены.</p>
   <div class="actions">${button("decideRune:"+(id*2),"Оставить прежние")}${button("decideRune:"+(id*2+1),"Применить","primary")}</div>`:
   `<p>Каждое свойство даёт от +${runeValue(it,0)} до +${runeValue(it,9)} к случайной характеристике. Закрепите до двух свойств. Каждый замок удваивает цену.</p>
   ${button("rollRune:"+id,(old.length?"Изменить":"Зачаровать")+" за "+dustArt+cost,"primary",s.magicDust<cost?"disabled":"")}
   <small>Пыль даёт разбор вещей. При зачаровании вещь автоматически защищается от разбора и перековки.</small>`}
 </section>`,back);
 dialog.classList.add("activityRoom");
}
function lockRune(code){
 const id=Math.floor(code/3),it=runeItem(id),mask=(it?.locks||0)^1<<(code%3);
 if(!it?.runes||it.offer||mask===7)return;
 it.locks=mask;
 update(()=>enchant(id));
}
function rollRune(id){
 const it=runeItem(id);
 if(!it||it.offer||s.magicDust<runeCost(it))return;
 s.magicDust-=runeCost(it);
 const roll=[0,1,2].map(j=>it.locks&1<<j?it.runes[j]:Math.floor(Math.random()*40));
 if(it.runes)it.offer=roll;
 else it.runes=roll;
 it.pinned=true;
 update(()=>enchant(id));
}
function decideRune(code){
 const id=Math.floor(code/2),it=runeItem(id);
 if(!it?.offer)return;
 if(code%2)it.runes=it.offer;
 delete it.offer;
 update(()=>enchant(id));
}
