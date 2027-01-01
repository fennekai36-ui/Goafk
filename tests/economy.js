// Run only in an isolated Playwright page. Keep combat and loot rules, omit rendering and timers.
({seed,visits,pack=-1,online=30,omit="",proposal=false})=>{
 let now=Date.UTC(2026,0,1),random=seed;
 Date.now=()=>now;
 Math.random=()=>((random=(Math.imul(random,1664525)+1013904223)>>>0)/4294967296);
 Object.assign(s,newGame(true));
 const noop=()=>{};
 schedule=renderFight=duelImpact=sound=notify=stay=update=celebrate=skyFor=awakenBeast=noop;
 if(!Object.hasOwn(stage,"innerHTML"))Object.defineProperty(stage,"innerHTML",{set:noop});
 const field=document.createElement("div");
 field.className="duel";field.append=noop;
 document.body.append(field);
 // Independent draw, combat and gear streams keep comparisons paired.
 const originalItem=generateItem;
 let gearSeed=seed+997,drawSeed=seed+333;
 generateItem=n=>originalItem(n,()=>((gearSeed=(Math.imul(gearSeed,1664525)+1013904223)>>>0)/4294967296));
 const baseXP=battleXP,oldTraining=trainingStats,oldOpponent=opponent;
 if(proposal==="scaling"){
   trainingStats=(x,i)=>{
     const gear=x.bag.equipped.reduce((v,it)=>v+(it?itemStatValue(it,it.rolls[i],i):0),0);
     const resonance=Math.floor(Math.min(...x.growth.slots)/5);
     return oldTraining(x,i)+Math.floor(gear*(resonance*.012+Math.floor(x.growth.hero[i]/10)*.004));
   };
   opponent=(n,arena,campaign=true)=>{
     const e=oldOpponent(n,arena,campaign);
     if(!arena&&campaign&&e.boss)e.health=Math.round(e.health*(1+.07*Math.max(0,locate(n).chapter-11)));
     return e;
   };
 }
 if(proposal===true){
   battleXP=(x,n,arena=0)=>Math.round(baseXP(x,n,arena)*(arena||n<x.stage?1:1-.32*Math.min(1,Math.max(0,locate(n).chapter-9)/10)));
 }
 const totals={wait:0,loss:0,afkXP:0,raidXP:0,winsXP:0,scrollXP:0,draws:0,turns:0,afkGold:0,afkMetal:0,raidGold:0,winGold:0,metalLoot:0,foodLeft:0,sphere:0,lostHours:0};
 const rows=[];
 let won=false;
 finish=win=>{won=win;fight.done=true};
 s.auto=true;s.sound=false;s.company.school=0;
 const c=s.company,g=s.growth;
 function gear(){
   const before=s.bag.metal;
   for(const it of s.bag.items){
     let old=s.bag.equipped[it.type];
     if(!old||totalItemStats(it)>totalItemStats(old)){
       s.bag.equipped[it.type]=it;
       if(old&&!old.pinned)salvage(s,old);
     }else if(!it.pinned)salvage(s,it);
   }
   totals.metalLoot+=s.bag.metal-before;
   s.bag.items=s.bag.items.filter(it=>it.pinned&&!s.bag.equipped.includes(it));
 }
 function train(){
   gear();
   while(omit!=="party"&&c.seals){drawCard(()=>((drawSeed=(Math.imul(drawSeed,1664525)+1013904223)>>>0)/4294967296));totals.draws++}
   if([0,1,2].every(i=>c.copies[i]))c.team=[0,1,2];
   if(omit!=="drills")for(const i of c.team)while(c.shards[i]>=starPrice(c.copies[i]))ascend(i);
   for(let i=0;omit!=="drills"&&c.team.length&&i<3;i++)while(g.books[i]){
     const pupils=c.team.filter(i=>!g.pending[i]);
     if(!pupils.length)break;
     const id=pupils.reduce((a,b)=>g.xp[a]<g.xp[b]?a:b);
     readBook(3*id+i);
   }
   if(omit!=="drills")for(const id of c.team)drink(id,true);
   while(omit!=="pet"&&canFeed(0))petTrain(0);
   const stock=s.vault.stock;
   for(let k=0;omit!=="skills"&&k<200;k++){
     const choice=[["skills",0],["skills",1],["skills",2],["arts",0],["arts",4]]
      .map(([kind,i])=>[kind,i,...bookCost(kind,i)]).sort((a,b)=>a[2]-b[2])
      .find(([, ,r,e])=>stock[0]>=r&&stock[1]>=e);
     if(!choice)break;
     trainBook(choice[0],choice[1]);
   }
   while(omit!=="talents"&&unspent(s)){
     const id=[0,8,2,1,16,10,3,6].filter(canStudy).sort((a,b)=>s.mastery[a]-s.mastery[b])[0];
     if(id===undefined)break;
     invest(id);
   }
   while(omit!=="chest"&&s.chest.level<25){
     const cost=chestPrice(s.chest.level);
     if(cost.gold>s.gold*.45||cost.metal>s.bag.metal)break;
     upgradeChest();
   }
   while(omit!=="slots"){
     const i=g.slots.indexOf(Math.min(...g.slots));
     if(priceOf("slots",i)>s.bag.metal)break;
     buyRank("slots",i,noop);
   }
   for(;;){
     const hero=g.hero.indexOf(Math.min(...g.hero));
     const drills=c.team.flatMap(i=>g.drills[i].map((n,j)=>[drillCost(n),i*3+j])).sort((a,b)=>a[0]-b[0]);
     const [price,id]=(omit==="drills"?null:drills[0])||[Infinity,-1],cost=omit==="hero"?Infinity:priceOf("hero",hero);
     if(cost<=s.gold)buyRank("hero",hero,noop);
     else if(price<=g.potions)drill(id);
     else break;
   }
   for(let k=0;omit!=="gems"&&k<27;k++){
     const i=Math.floor(k/3);
     if(!socketOpen(s,i,k%3))continue;
     const j=s.jewels;
     for(let lv=10;lv>j.slots[k];lv--){
       if(!j.bag[10*i+lv-1])continue;
       if(j.slots[k])j.bag[10*i+j.slots[k]-1]++;
       j.bag[10*i+lv-1]--;j.slots[k]=lv;
     }
   }
 }
 function daily(day){
   if(!day&&pack>=0){
     buyTest(pack);
     for(let i=0;i<vip();i++)rankClaim(i);
     trackTake(599);
   }
   if(vip())takeRoyal(0);
   for(let i=0;i<9;i++)if(firstReady(i))firstTake(i);
   for(const [minutes,key,n] of onlinePrizes){
     if(minutes>online)break;
     if(typeof key==="number")s.gifts.items[key]+=n;
     else giveBundle({[key]:n});
   }
   for(let i=0;i<10;i++){
     if(!s.gifts.items[i])continue;
     const before=s.level;
     const xp=()=>s.xp+Array.from({length:s.level-before},(_,j)=>needed(j+before)).reduce((a,b)=>a+b,0);
     const start=xp();
     openGift(i+10);
     totals.scrollXP+=xp()-start;
   }
 }
 let cleared=0,losses=0,waits=0,entry=0;
 for(let session=0;session<visits*120;session++){
   const day=Math.floor(session/visits);
   now=Date.UTC(2026,0,1)+session*86400000/visits;
   if(session){
     const r=collectIdle(s);
     totals.afkXP+=r.xp;totals.afkMetal+=r.metal;totals.afkGold+=r.gold;
     totals.lostHours+=24/visits-r.minutes/60;
   }
   if(session%visits===0)daily(day);
   if(omit!=="raids"&&s.stage&&g.tickets){
     const n=s.stage-1;
     totals.raidGold+=stageGold(n,s.stage)*g.tickets;
     totals.raidXP+=battleXP(s,n)*g.tickets;
     while(g.tickets){sweep(n*3+(g.tickets>=10?2:g.tickets>=5?1:0));gear()}
   }
   train();
   let remaining=60*online/visits;
   while(s.stage<cycleSize&&remaining>0){
     if(!canPlayStage(s,s.stage)){waits++;totals.wait++;break}
     const n=s.stage,loc=locate(n);
     if(!loc.index)entry=s.level;
     random=(seed+1009*n+totals.loss*13457)>>>0;
     start(n);
     for(let k=0;k<120&&!fight.done;k++)tick();
     totals.turns+=fight.turn+1;
     remaining-=11+(fight.turn+1)*.525;
     if(!fight.done||!won){losses++;totals.loss++;break}
     earnBond(c.team,1);
     s.kills[fight.e.id]++;
     const reward=victory(s,n,0);
     totals.winGold+=reward.gold;
     totals.winsXP+=reward.xp;
     if(loc.boss){
       const a=stats(s);
       const value=apply=>{
         const x=structuredClone(s);
         apply(x);
         return +((stats(x).power/a.power-1)*100).toFixed(3);
       };
       rows.push({chapter:loc.chapter+1,hours:session*24/visits,level:s.level,entry,waits,losses,turns:fight.turn+1,
         chest:s.chest.level,hero:g.hero[0],slot:Math.min(...g.slots),skill:s.skills[0],rare:s.vault.stock[0],epic:s.vault.stock[1],
         pet:s.vault.levels[0],ally:c.team.length?follower(s,c.team[0]).level:0,stars:c.copies[c.team[0]]||0,power:a.power,atk:a.attack,hp:a.health,
         forge:value(x=>x.forge++),strength:value(x=>x.growth.hero[0]++),
         blade:value(x=>x.skills[0]++),slotGain:value(x=>x.growth.slots[8]++),
         gearShare:-value(x=>x.bag.equipped.fill(null)),partyShare:-value(x=>x.company.team=[]),
         gemShare:-value(x=>x.jewels.slots.fill(0)),forgePrice:25*(s.forge+1),training:priceOf("hero",0),
         slotPrice:priceOf("slots",8),gold:s.gold,metal:s.bag.metal,levelRequired:chapterLevel(loc.chapter),
         drill:g.drills[c.team[0]]?.[0]||0,slotGain5:value(x=>x.growth.slots=x.growth.slots.map(n=>n+5)),
         slotPrice5:g.slots.reduce((sum,n,i)=>sum+Array.from({length:5},(_,k)=>trainingPrice("slots",i,n+k)).reduce((a,b)=>a+b),0),
         hourly:idleReward(s,now,60).metal,heroShare:-value(x=>x.growth.hero.fill(0)),slotShare:-value(x=>x.growth.slots.fill(0)),
         draw:totals.draws,stock:s.vault.stock.slice(),shards:c.shards[c.team[0]]||0});
       waits=losses=0;cleared++;
       claimChapter(loc.chapter);
     }
     train();
   }
   if(!day&&sphereReady()&&spendDiamonds(spherePrice)){
     const xp=sphereXP();totals.sphere=xp;s.gifts.sphereDay=today();addXP(s,xp);
   }
   if(s.stage===cycleSize)break;
 }
 totals.foodLeft=s.vault.stock[2];
 totals.blue=s.profile.diamonds;totals.red=s.gifts.red;totals.vip=vip();
 generateItem=originalItem;battleXP=baseXP;trainingStats=oldTraining;opponent=oldOpponent;field.remove();
 return {seed,visits,pack,online,omit,proposal,cleared,stage:s.stage,level:s.level,rows,totals};
}
