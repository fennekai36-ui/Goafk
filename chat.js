// Public chat is separate from the game save. Only send the displayed profile.
const foxChat=(()=>{
  const url="https://blackfox-goafk-chat.fennekai36.chatgpt.site/chat";
  const key="fox.chat.";
  const get=(k,fallback="")=>{try{return localStorage.getItem(key+k)??fallback}catch{return fallback}};
  function put(k,v){try{localStorage.setItem(key+k,v)}catch{/* private session */}}
  const hex=bytes=>Array.from(bytes,n=>n.toString(16).padStart(2,"0")).join("");
  const glyph=path=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  const bubble=glyph('<path d="M5 4h14l2 2v10l-2 2h-8l-6 4v-4l-2-2V6Z"/><path d="M7 9h10M7 13h6"/>');
  let secret=get("device"),me="",items=[],reply=0,chosen=0,team=[],busy=false,nonce="",lastPayload="",timer,version=0,loaded=false;
  let muted;
  try{muted=new Map(JSON.parse(get("muted","[]")))}catch{muted=new Map()}
  const visible=()=>items.filter(m=>!muted.has(m.author));
  const unread=()=>visible().filter(m=>m.id>Number(get("seen",0))&&m.author!==me).length;
  function launcher(){
    return button("chat",bubble,"foxBell"+(unread()?" dot":""),'aria-label="Общий чат"');
  }
  const active=()=>dialog.open&&dialog.querySelector(".foxRoom");
  const find=id=>visible().find(m=>m.id===id);
  const own=m=>m.author===me;
  const action=(what,label,pic=label)=>`<button type="button" data-talk="${what}" aria-label="${label}">${pic}</button>`;
  const squad=ids=>ids.map(i=>`<span>${face(i)}${esc(allies[i][0])}</span>`).join("");
  const excerpt=m=>esc(m.nick)+" · "+esc(m.body.slice(0,55)||"Мой отряд");
  function mark(){
    const log=$(".foxLog");
    if(active()&&!document.hidden&&log.scrollHeight-log.scrollTop-log.clientHeight<35&&!$(".foxSearch").value){
      put("seen",items.at(-1)?.id||0);
    }
    $(".foxBell")?.classList.toggle("dot",!!unread());
    if(active())$(".foxJump").hidden=log.scrollHeight-log.scrollTop-log.clientHeight<35;
  }
  function record(m){
    const mine=own(m),q=find(m.parent),ids=JSON.parse(m.team);
    const avatar=m.avatar<3?atlas(m.avatar):`<img alt="" src="art/portrait-${m.avatar-3}.webp">`;
    const time=new Date(m.at).toLocaleTimeString("ru",{hour:"2-digit",minute:"2-digit"});
    return `<article data-msg="${m.id}" class="${mine?"mine":""}"><i class="foxFace">${avatar}</i><div>
      <header><b>${esc(m.nick)}</b><small>Ур. ${m.lvl}</small><time>${time}</time></header>
      ${q?action("quote:"+q.id,"К сообщению",excerpt(q)):""}
      ${action("pick:"+m.id,"Действия с сообщением",esc(m.body)+(ids.length?'<span class="foxTeam">'+squad(ids)+'</span>':""))}
      ${chosen===m.id?`<footer>${action("reply:"+m.id,"Ответить")}${mine?action("remove:"+m.id,"Удалить"):action("mute:"+m.id,"Скрыть игрока")}</footer>`:""}
    </div></article>`;
  }
  function render(bottom=false){
    if(!active())return;
    const log=$(".foxLog"),term=$(".foxSearch").value.trim().toLowerCase();
    const before=log.scrollTop,near=log.scrollHeight-before-log.clientHeight<35;
    let day="";
    const rows=visible().filter(m=>(m.nick+" "+m.body).toLowerCase().includes(term)).map(m=>{
      const date=new Date(m.at).toLocaleDateString("ru",{day:"numeric",month:"long"});
      const divider=date!==day?"<h4>"+date+"</h4>":"";
      day=date;return divider+record(m);
    });
    log.innerHTML=rows.join("")||`<div class="foxEmpty">${bubble}<b>${term?"Ничего не найдено":!loaded?"Подключение…":"Пока тихо"}</b>${!term&&loaded?"Здесь можно обсудить бой или показать свой отряд.":""}</div>`;
    log.scrollTop=bottom||near?log.scrollHeight:before;
    mark();
  }
  function compose(){
    const msg=find(reply),box=$(".foxText");
    $(".foxContext").innerHTML=(msg||team.length)?`<div>${msg?"↳ "+excerpt(msg):""}${team.length?'<span class="foxTeam">'+squad(team)+'</span>':""}</div>${action("clear","Отменить",icon("x"))}`:"";
    $(".foxSend").disabled=busy||!me||(!team.length&&!box.value.trim());
    $(".foxCount").textContent=box.value.length>260?320-box.value.length:"";
    box.style.height="auto";box.style.height=Math.min(92,box.scrollHeight)+"px";
    put("draft",box.value);
  }
  function status(msg){if(active())$(".foxNotice").textContent=msg}
  function schedule(){
    clearTimeout(timer);
    timer=setTimeout(()=>refresh(),active()?4500:60000);
  }
  async function refresh(bottom=false){
    if(document.hidden)return schedule();
    const token=++version;
    try{
      const res=await fetch(url,{cache:"no-store",credentials:"omit",signal:AbortSignal.timeout(10000)});
      if(!res.ok)throw Error();
      const data=await res.json();
      if(token!==version)return;
      const changed=!loaded||data.length!==items.length||data.some((m,j)=>m.id!==items[j]?.id);
      items=data;loaded=true;
      if(active()){
        $(".foxState").textContent="Общий канал · виден всем";
        if(changed||bottom)render(bottom);
      }
      mark();
    }catch{
      if(active()&&token===version){
        $(".foxState").textContent="Нет связи · повторяем…";
        if(!loaded&&$(".foxEmpty b"))$(".foxEmpty b").textContent="Ожидаем сеть";
      }
    }finally{if(token===version)schedule()}
  }
  async function post(data){
    if(busy||!me)return;
    busy=true;status("Отправка…");compose();
    try{
      const res=await fetch(url,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json","X-Fox":secret},body:JSON.stringify(data),signal:AbortSignal.timeout(12000)});
      if(!res.ok){status(res.status===429?"Пауза между сообщениями · попробуйте чуть позже":"Не удалось отправить. Повторите ещё раз.");return}
      const ack=await res.json();
      if(!ack.ok&&!ack.id)throw Error();
      chosen=0;
      if(!data.remove){
        if(get("draft")===data.body)put("draft","");
        if(active()&&$(".foxText").value===data.body)$(".foxText").value="";
        reply=0;team=[];nonce="";
        if(active())$(".foxSearch").value="";
      }
      status("");await refresh(!data.remove);
    }catch{status("Нет подтверждения. Повторите отправку.")}
    finally{busy=false;if(active())compose()}
  }
  function send(){
    const body=$(".foxText").value;
    if((!body.trim()&&!team.length)||busy)return;
    const data={body,team,parent:reply||null,nick:s.profile.nickname,lvl:s.level,avatar:s.badge<3?s.badge:s.profile.gender==="female"?4:3};
    const payload=JSON.stringify(data);
    if(!nonce||lastPayload!==payload)nonce=crypto.randomUUID();
    lastPayload=payload;
    post({...data,nonce});
  }
  function options(){
    $(".foxOptions").innerHTML=[...muted].map(([id,name])=>action("restore:"+id,"Вернуть игрока","Вернуть · "+esc(name))).join("");
  }
  function click(e){
    const btn=e.target.closest("[data-talk]");
    if(!btn)return;
    const [cmd,arg]=btn.dataset.talk.split(":"),id=Number(arg),msg=find(id);
    const log=$(".foxLog");
    if(cmd==="search"){
      const panel=$(".foxTools");panel.hidden=!panel.hidden;
      if(panel.hidden){$(".foxSearch").value="";render(true)}
      else{options();$(".foxSearch").focus()}
    }
    if(cmd==="jump"){log.scrollTop=log.scrollHeight;mark()}
    if(cmd==="pick"){chosen=chosen===id?0:id;render();return}
    if(cmd==="quote"&&msg){
      $(".foxSearch").value="";render();
      const node=log.querySelector('[data-msg="'+id+'"]');
      node.scrollIntoView({block:"center"});node.animate([{background:"#f9ba5055"},{background:"transparent"}],900);
    }
    if(cmd==="mute"&&msg&&!own(msg))muted.set(msg.author,msg.nick);
    if(cmd==="restore")muted.delete(arg);
    if(cmd==="mute"||cmd==="restore"){put("muted",JSON.stringify([...muted]));options();chosen=0;render();compose()}
    if(busy)return;
    if(cmd==="remove"&&msg&&own(msg))return post({remove:id});
    if(cmd==="reply"&&msg){reply=id;chosen=0;render();compose();$(".foxText").focus()}
    if(cmd==="team"){team=team.length?[]:s.company.team.slice();compose()}
    if(cmd==="clear"){team=[];reply=0;compose()}
    if(cmd==="send")send();
  }
  function fit(){
    if(!active())return;
    const view=window.visualViewport,log=$(".foxLog");
    const near=log.scrollHeight-log.scrollTop-log.clientHeight<35;
    dialog.style.setProperty("--chatHeight",(view?.height||innerHeight)+"px");
    dialog.style.setProperty("--chatTop",(view?.offsetTop||0)+"px");
    if(near)log.scrollTop=log.scrollHeight;
  }
  async function open(){
    modal("Общий чат",`<section class="foxRoom">
      <div class="foxBar"><span class="foxState">Подключение…</span>${action("search","Поиск и скрытые игроки",glyph('<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/>'))}</div>
      <div class="foxTools" hidden><input type="search" class="foxSearch" placeholder="Ник или текст" maxlength="60" aria-label="Поиск"><div class="foxOptions"></div></div>
      <div class="foxLog" role="log"></div>
      <button class="foxJump" data-talk="jump" hidden aria-label="Вниз">↓</button>
      <div class="foxNotice" role="status"></div><div class="foxContext"></div>
      <div class="foxWrite">${s.company.team.length?action("team","Прикрепить отряд",icon("users-round")):""}
        <textarea class="foxText" rows="1" maxlength="320" placeholder="Сообщение…" aria-label="Сообщение"></textarea><small class="foxCount"></small>
        <button class="foxSend" data-talk="send" aria-label="Отправить">${glyph('<path d="M3 3l19 9-19 9 3-9zM6 12h15"/>')}</button>
      </div></section>`);
    const room=active(),box=$(".foxText");
    chosen=0;box.value=get("draft");fit();
    room.addEventListener("click",click);
    box.oninput=compose;
    box.onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();send()}};
    $(".foxLog").onscroll=mark;
    $(".foxSearch").oninput=()=>render(true);
    compose();render(true);
    if(!secret){secret=hex(crypto.getRandomValues(new Uint8Array(32)));put("device",secret)}
    if(!me)me=hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(secret))).slice(0,16));
    if(active()){compose();refresh(true)}
  }
  window.visualViewport?.addEventListener("resize",fit);
  window.visualViewport?.addEventListener("scroll",fit);
  document.addEventListener("visibilitychange",()=>{if(me&&!document.hidden)refresh()});
  return {launcher,open};
})();
