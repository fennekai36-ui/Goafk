const formationAnchors=[[35,37],[35,72],[12,21],[12,54],[12,86]];
function miniature(i){
 const g=schoolOf(i),cols=g===4?4:3,k=i-9*g;
 return `<i class="combatant troop${g}" style="background-position:${100*(k%cols)/(cols-1)}% ${Math.floor(k/cols)*50}%"></i>`;
}
function combatState(u){
 return [!u.hp?"down":"",u.ice?"frozen":"",u.dot?"venom":"",u.shield?"warded":"",u.energy===100?"charged":""].join(" ");
}
function unitLabel(u){
 const tag=!u.hp?"×":u.ice?"❄":u.dot?"☠":u.shield?"◈":u.mark?"◎":u.weak?"↓":u.energy===100?"✦":"";
 return `<span>${tag}${warName(u)}</span><i class="lifeBar"><i style="width:${u.hp*100/u.max}%"></i></i><i class="energyBar"><i style="width:${u.energy}%"></i></i>`;
}
let pace=1,volley=null;
function tempo(){
 pace=pace===1?2:1;
 const el=dialog.querySelector('[data-a="tempo"]');
 if(el)el.textContent=pace+"×";
}
function leagueScreen(b){
 const unit=(u,index)=>{
   const j=index%5,ours=index<5,[x,y]=formationAnchors[j];
   const active=ours?b.hold[j]:b.target===j;
   const locked=!u.hp||!ours&&!firstLine(b.foes).includes(u);
   return button((ours?"warHold:":"warTarget:")+j,`<i class="ground"></i>${miniature(u.i)}<i class="statusFx"></i><b>${unitLabel(u)}</b>`,
     "pawn "+(ours?"ours ":"their ")+(active?"picked ":"")+combatState(u),
     `data-unit="${index}" style="left:${ours?x:100-x}%;top:${y}%" aria-pressed="${active}" aria-label="${warName(u)} · ${u.hp} / ${u.max} · Энергия ${u.energy}" ${locked?"disabled":""}`);
 };
 const aim=b.foes[b.target];
 modal("Лига пяти · "+(b.turn+1)+"/20",`<section class="warField leagueStage">
   <div class="court"><div class="courtInfo"><span>Наш строй</span><span>Бой ${s.war.stage+1}</span><span>Противник</span></div>
     ${[...b.us,...b.foes].map(unit).join("")}
     <output class="castName"></output>
   </div>
   <div class="moveNote">${aim?.hp?"Цель · "+warName(aim):"Выберите цель впереди"} · ${b.hold.some(Boolean)?"Ждут · "+b.us.filter((u,i)=>b.hold[i]).map(warName).join(", "):"Свои · отложить приём"}</div>
   <div class="paths">${button("warExit","Выйти")}${button("tempo",pace+"×")}${button("warAuto",warTimer?"Пауза":"Авто",warTimer?"on":"")}${button("warStep","Ход","primary")}</div>
   <details class="scoreBook"><summary>Показатели бойцов</summary>${scoreTable(b.us,true)}${scoreTable(b.foes,true)}</details>
 </section>`,"",true);
}
function scoreTable(team,live=false){
 const high=Math.max(1,...team.map(u=>u.dealt));
 return `<div class="scoreTable"><div><b>Боец</b>${(live?["ОЗ","Энергия","Урон","Щит"]:["Урон","Леч.","Принял","Блок","Уб.","Ульт."]).map(t=>"<small>"+t+"</small>").join("")}</div>${team.map(u=>`<div style="--share:${u.dealt*100/high}%"><b>${warName(u)}</b>${(live?[u.hp,u.energy,u.dealt,u.shield]:[u.dealt,u.aid,u.taken,u.blocks,u.kills,u.casts]).map(v=>"<span>"+num(v)+"</span>").join("")}</div>`).join("")}</div>`;
}
function leagueResult(b,dust,seals,xp){
 const won=!living(b.foes).length;
 update(()=>modal(won?"Победа":"Отступление",`<div class="warStock">${heirArt(46)} +${dust} ${icon("sparkles")} +${seals} · +${xp} XP</div>
  <h3>Наш строй · ${num(warTotal(b))} урона</h3>${scoreTable(b.us)}
  <details class="scoreBook"><summary>Противник · ${b.turn} раундов</summary>${scoreTable(b.foes)}</details>
  <small>Лечение, полученный урон, поглощение щитом, добивания и особые приёмы</small>
  <div class="scoutLine">${b.us.map(u=>button("heirloom:"+u.i,heirArt(u.i)+"<small>"+warName(u)+"</small>")).join("")}</div>
  ${button("warHall","К строю","primary")}`,"warHall",true));
}
function stopPlayback(){
 if(volley)clearTimeout(volley.timer);
 volley=null;
}
function pauseVolley(){
 const v=volley;
 if(!v)return;
 v.paused=!v.paused;
 dialog.querySelector('[data-a="pauseVolley"]').textContent=v.paused?"Продолжить":"Пауза";
 for(const anim of v.field.getAnimations({subtree:true}))v.paused?anim.pause():anim.play();
 if(v.paused){
   clearTimeout(v.timer);
   v.remaining=Math.max(0,v.until-performance.now());
 }else v.later(v.callback,v.remaining);
}
function skipVolley(){if(volley)volley.finish()}
function playLeague(b,advance){
 const field=dialog.querySelector(".court"),frames=[];
 const end=warRound(b,frames);
 const payout=end?settleWar(b):null;
 save();
 const auto=typeof advance==="function";
 function finish(){
   stopPlayback();
   if(payout)return leagueResult(b,payout.dust,payout.seals,payout.xp);
   if(auto)warTimer=setTimeout(advance,600/pace);
   warScreen();
 }
 if(!field||matchMedia("(prefers-reduced-motion: reduce)").matches)return finish();
 const state=volley={finish,field,paused:false,later(fn,ms){
   this.callback=fn;
   this.until=performance.now()+ms;
   this.timer=setTimeout(fn,ms);
 }};
 field.inert=true;
 const buttons=dialog.querySelector(".leagueStage .paths");
 buttons.innerHTML=button("tempo",pace+"×")+button("pauseVolley","Пауза")+button("skipVolley","Пропустить");
 const actors=[...field.querySelectorAll(".pawn")];
 const roster=[...b.us,...b.foes];
 function next(){
   if(volley!==state)return;
   if(!frames.length)return finish();
   const step=frames.shift(),sender=roster[step.actor],el=actors[step.actor];
   const ms=(step.ultimate?650:step.tick?140:220)/pace;
   const target=step.changes.find(c=>c.damage||c.blocked||c.heal);
   const name=field.querySelector(".castName");
   name.textContent=step.ultimate?warName(sender)+" · "+allies[sender.i][1]:"";
   if(step.ultimate){
     field.classList.add("dramatic");
     name.prepend(heirNode(sender.i));
   }
   if(target&&!step.tick)launchEffect(field,el,actors[target.index],sender,step.ultimate,ms);
   state.later(()=>{
     for(const c of step.changes){
       const node=actors[c.index],u=c.after;
       node.className="pawn "+(c.index<5?"ours ":"their ")+combatState(u);
       node.querySelector("b").innerHTML=unitLabel(u);
       if(c.damage||c.heal||c.blocked){
         const no=document.createElement("em");
         no.textContent=c.heal?"+"+c.heal:c.damage?"−"+c.damage:"◈"+c.blocked;
         no.className=c.heal?"warGain":"warLost";
         node.append(no);
         if(c.damage)node.querySelector(".combatant").animate([{filter:"brightness(2.6)",translate:"0"},{translate:(c.index<5?"-8px":"8px")+" 0"},{translate:"0"}],{duration:280/pace});
       }
       if(step.ultimate&&(c.damage||c.heal||c.blocked||u.shield))spellBurst(node,sender.i,ms);
     }
     state.later(()=>{field.classList.remove("dramatic");next()},ms*.55);
   },ms*.45);
 }
 next();
}
function heirNode(i){
 const node=document.createElement("span");
 node.innerHTML=heirArt(i);
 return node.firstChild;
}
function launchEffect(field,actor,target,sender,ultimate,ms){
 const dx=target.offsetLeft-actor.offsetLeft,dy=target.offsetTop-actor.offsetTop;
 const melee=[1,3].includes(warRole(sender.i));
 const distance=Math.hypot(dx,dy),ratio=melee?Math.max(.15,1-actor.offsetWidth*.65/(distance||1)):.12;
 actor.style.zIndex=8;
 const motion=actor.animate([{translate:"0 0"},{translate:dx*ratio+"px "+(dy*ratio-6)+"px",offset:.42},{translate:"0 0"}],{duration:ms,easing:"ease-in-out"});
 motion.onfinish=()=>actor.style.zIndex="";
 if(!melee&&distance){
   const bolt=document.createElement("i");
   bolt.className="spellBolt";
   bolt.style.cssText=`left:${actor.offsetLeft}px;top:${actor.offsetTop}px;color:${spellColor(sender.i)};rotate:${Math.atan2(dy,dx)}rad`;
   field.append(bolt);
   bolt.animate([{translate:"0 0",opacity:0},{opacity:1,offset:.12},{translate:dx+"px "+dy+"px"}],{duration:ms*.48}).onfinish=()=>bolt.remove();
 }
}
function spellColor(i){
 return ["#8fff93","#ffdf98","#9effab","#bacaff","#d798ff","#ff7229","#7bbfff","#ffda55","#fd384e",
   "#ffdfa7","#ff7b78","#84c5ff","#ffe972","#87ebff","#baff66","#78ea62","#ffdd5a","#ff6522",
   "#ff9536","#c575ff","#8bbdff","#ff9f70","#7cffa4","#ffdd89","#fff7b4","#67fffd","#dc8fff",
   "#ffc252","#ffe798","#ffedb9","#ff853c","#98ed55","#fcafcb","#75caff","#fff784","#ff2851",
   "#edfdff","#bcddff","#96c8ff","#ab88fc","#fbebbf","#a5ffd1","#809cff","#cefaff","#6b9cff","#85efff"][i];
}
function spellBurst(node,i,ms){
 const kind=signatures[i][1],color=spellColor(i);
 const count=5+i%6;
 const sigil=heirNode(i);
 sigil.className="castSigil";
 node.append(sigil);
 const motion={
   hunt:[-30,15,115],line:[-28,-5,75],snipe:[-38,-32,5],guard:[0,10,0],
   heal:[0,27,-15],wave:[0,-22,180],rally:[0,20,45],bind:[22,-18,-90],storm:[0,-36,-60]
 }[kind];
 sigil.animate([
   {translate:motion[0]+"px "+motion[1]+"px",rotate:motion[2]+"deg",scale:.28,opacity:0},
   {translate:"0 0",rotate:"0deg",scale:1,opacity:1,offset:.36},
   {translate:"0 -10px",scale:1.35,opacity:0}
 ],{duration:ms}).onfinish=()=>sigil.remove();
 for(let j=0;j<count;j++){
   const angle=j*2*Math.PI/count+i*.72;
   const shard=document.createElement("i");
   shard.className="spellSpark fx"+kind;
   shard.style.cssText=`color:${color};rotate:${angle}rad`;
   node.append(shard);
   const radius=25+5*(i%4);
   shard.animate([{translate:"0 0",opacity:1},{translate:Math.cos(angle)*radius+"px "+Math.sin(angle)*radius+"px",opacity:0}],{duration:ms*.8,easing:"ease-out"}).onfinish=()=>shard.remove();
 }
}
