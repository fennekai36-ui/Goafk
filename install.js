const webApp=!!document.querySelector('link[rel="manifest"]')&&isSecureContext&&location.protocol!=="file:";
let installedApp=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
let installPrompt=null;
if(webApp){
  if("serviceWorker" in navigator&&isSecureContext)
    navigator.serviceWorker.register("./sw.js").catch(error=>console.warn("BlackFox",error));
  window.addEventListener("beforeinstallprompt",event=>{
    event.preventDefault();
    installPrompt=event;
    const action=document.querySelector('[data-a="installApp"]');
    if(action)action.hidden=false;
  });
  window.addEventListener("appinstalled",()=>{
    installedApp=true;
    installPrompt=null;
    document.querySelector('[data-a="installGuide"]')?.remove();
    if(dialog.open&&dialog.querySelector(".installGuide"))dialog.close();
    notify("BlackFox установлен");
  });
}
function installGuide(){
  if(!webApp||installedApp)return;
  const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1;
  const android="<b>Android</b><p>Откройте меню ⋮ в Chrome → «Добавить на главный экран» → «Установить».</p>";
  const apple="<b>iPhone и iPad</b><p>В Safari нажмите «Поделиться» → «На экран Домой». Включите «Открывать как веб-приложение», если есть такой пункт, и нажмите «Добавить».</p>";
  modal("На главный экран",`<section class="installGuide">
    <div class="brandSeal"><img src="art/blackfox.png" alt=""><span>BlackFox</span></div>
    ${button("installApp","Установить BlackFox","primary",installPrompt?"":"hidden")}
    ${ios?apple+android:android+apple}
    <p>Для запуска нужен интернет. На новом ярлыке может быть отдельное сохранение. Скачайте прогресс в настройках и при необходимости загрузите его в приложении.</p>
    ${button("download","Скачать прогресс","line")}</section>`,"settings");
}
async function installApp(){
  const prompt=installPrompt;
  if(!prompt)return installGuide();
  installPrompt=null;
  dialog.querySelector('[data-a="installApp"]').hidden=true;
  try{await prompt.prompt()}catch{notify("Откройте меню браузера для установки")}
}
