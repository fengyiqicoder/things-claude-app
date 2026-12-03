/* ===================== settings, desktop app, reminders, wiring, start ===================== */
function applyTheme(){const t=DB.settings.theme;if(t==="light"||t==="dark")document.documentElement.dataset.theme=t;else delete document.documentElement.dataset.theme}
function openSettings(){
  const s=DB.settings;const lang=lsGet("appstore.lang")||"auto";
  const body=`<div class="sec">${esc(T("General","通用"))}</div>
   <label class="opt">${esc(T("Move completed items to Logbook","把已完成项目移到日志簿"))} <select data-s="logMode"><option value="immediately" ${s.logMode==="immediately"?"selected":""}>${esc(T("Immediately","立即"))}</option><option value="daily" ${s.logMode==="daily"?"selected":""}>${esc(T("Daily","每天"))}</option><option value="manually" ${s.logMode==="manually"?"selected":""}>${esc(T("Manually","手动"))}</option></select></label>
   <label class="opt"><input type="checkbox" data-s="groupToday" ${s.groupToday?"checked":""}> ${esc(T("Group to-dos in Today by project or area","在“今天”中按项目或区域分组"))}</label>
   <label class="opt">${esc(T("Week starts on","每周开始于"))} <select data-s="weekStart">${[0,1,6].map(d=>`<option value="${d}" ${s.weekStart===d?"selected":""}>${esc(T(WD_EN[d],WD_ZH[d]))}</option>`).join("")}</select></label>
   <label class="opt">${esc(T("Appearance","外观"))} <select data-s="theme"><option value="system" ${s.theme==="system"?"selected":""}>${esc(T("Match System","跟随系统"))}</option><option value="light" ${s.theme==="light"?"selected":""}>${esc(T("Light","浅色"))}</option><option value="dark" ${s.theme==="dark"?"selected":""}>${esc(T("Dark","深色"))}</option></select></label>
   <label class="opt">${esc(T("Language","语言"))} <select data-lang><option value="auto" ${lang==="auto"?"selected":""}>${esc(T("Match System","跟随系统"))}</option><option value="en" ${lang==="en"?"selected":""}>English</option><option value="zh" ${lang==="zh"?"selected":""}>中文</option></select></label>
   <div class="sec">${esc(T("Quick Entry, Reminders and Menu Bar","快速输入、提醒和菜单栏"))}</div>
   ${DESK.app?`<label class="opt"><input type="checkbox" data-perm="shortcuts" ${DESK.perms.shortcuts==="granted"&&QE.on?"checked":""}> ${esc(T("Open Quick Entry from anywhere with","在任何地方用此快捷键打开快速输入："))} <b>${esc(IS_MAC?"⌃⇧Space":"Ctrl+Shift+Space")}</b></label>
     <label class="opt"><input type="checkbox" data-perm="notifications" ${DESK.perms.notifications==="granted"&&s.remind?"checked":""}> ${esc(T("Show reminders as notifications","以通知显示提醒"))}</label>
     <label class="opt"><input type="checkbox" data-perm="menu-bar" ${DESK.perms["menu-bar"]==="granted"&&s.menubar?"checked":""}> ${esc(T("Show Today's count in the menu bar","在菜单栏显示今天的数量"))}</label>
     <p class="muted">${esc(T("Inside this window ⌃Space opens Quick Entry, as in Things. Away from the window the shortcut needs two modifier keys.","在本窗口内，⌃空格 打开快速输入（同 Things）。窗口外的全局快捷键需要两个修饰键。"))}</p>`
   :`<p class="muted">${esc(T("Inside this page ⌃Space opens Quick Entry and reminders show while the page is open. Install the app to get a global Quick Entry shortcut, notifications and a menu bar count.","在本页面内，⌃空格 打开快速输入，页面打开时会显示提醒。安装成 app 后可以使用全局快速输入快捷键、通知和菜单栏数量。"))}</p>`}
   <div class="sec">${esc(T("Data","数据"))}</div>
   <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn" data-c="bring">${esc(T("Bring your Things data…","导入你的 Things 数据…"))}</button><button class="btn" data-c="exportJSON">${esc(T("Export…","导出…"))}</button><button class="btn" data-c="backup">${esc(T("Back Up…","备份…"))}</button><button class="btn" data-c="restore">${esc(T("Restore…","恢复…"))}</button></div>
   <p class="muted">${esc(backend==="idb"?T("Saved in this app's database on this computer. Things Cloud sync isn't available: use Back Up to move your lists.","保存在本机的应用数据库中。没有 Things Cloud 同步：用“备份”来搬移你的列表。"):backend==="ls"?T("Saved in browser storage on this computer.","保存在本机浏览器存储中。"):T("Not saved: storage is blocked in this window. Back up before closing.","未保存：此窗口禁止存储。关闭前请备份。"))}</p>`;
  dialog({title:T("Settings","设置"),body,buttons:[{label:T("Done","完成"),cls:"pri"}],init(el){
    el.addEventListener("change",async e=>{const x=e.target;
      if(x.dataset.s){const k=x.dataset.s;DB.settings[k]=x.type==="checkbox"?x.checked:k==="weekStart"?+x.value:x.value;DB.settings.u=now();scheduleSave();applyTheme();if(k==="logMode"&&x.value!=="manually")dailyLog();render()}
      if(x.dataset.lang!=null){const v=x.value;if(v==="auto"){try{localStorage.removeItem("appstore.lang")}catch{}}else lsSet("appstore.lang",v);toast(T("Reloading to change the language…","正在重新载入以切换语言…"));setTimeout(()=>location.reload(),600)}
      if(x.dataset.perm){const p=x.dataset.perm;if(x.checked){const ok=await askPerm(p);if(!ok){x.checked=false;return}}
        if(p==="shortcuts"){x.checked?registerQE():unregisterQE()}if(p==="notifications"){DB.settings.remind=x.checked;DB.settings.u=now();scheduleSave()}if(p==="menu-bar"){DB.settings.menubar=x.checked;DB.settings.u=now();scheduleSave();updateTray()}}});
    el.addEventListener("click",e=>{const b=e.target.closest("[data-c]");if(b){closeAllLayers();runCmd(b.dataset.c)}})}})}
function openShortcuts(){const rows=[["⌘N",T("New To-Do","新建待办事项")],["Space",T("New to-do below selection","在所选下方新建待办")],["⌃Space",T("Quick Entry","快速输入")],["Return",T("Open selected item","打开所选项目")],["⌘Return / Esc",T("Save and close the to-do","保存并关闭待办")],["⌘K",T("Complete","完成")],["⌥⌘K",T("Cancel","取消")],["⌘S",T("When","时间")],["⌘T · ⌘E · ⌘R · ⌘O",T("Today · This Evening · Anytime · Someday","今天 · 今晚 · 随时 · 某天")],["⌃] ⌃[ · ⌃⇧] ⌃⇧[",T("Start date ±1 day / week","开始日期 ±1 天 / 周")],["⇧⌘D · ⌃. ⌃,",T("Deadline · ±1 day","截止日期 · ±1 天")],["⇧⌘M",T("Move","移动")],["⇧⌘T",T("Tags","标签")],["⇧⌘R",T("Repeat","重复")],["⇧⌘C",T("New checklist","新建检查列表")],["⌘D",T("Duplicate","复制")],["⌘↑ ⌘↓ · ⌥⌘↑ ⌥⌘↓",T("Move item / to top or bottom","移动项目 / 到顶部或底部")],["⇧↑ ⇧↓ · ⌥↑ ⌥↓",T("Extend selection · first / last","扩展选择 · 第一个 / 最后一个")],["⌘C ⌘V ⌥⌘V",T("Copy, paste, move here","拷贝、粘贴、移到这里")],["⇧⌘Y",T("Log Completed","归档已完成")],[IS_MAC?"⌘F · "+T("type","打字"):"Ctrl+F · "+T("type","打字"),T("Quick Find","快速查找")],["⌘1 … ⌘6",T("Inbox, Today, Upcoming, Anytime, Someday, Logbook","收件箱、今天、计划、随时、某天、日志簿")],["⌘L",T("Reveal in list","在列表中显示")],["⌘←",T("Back","返回")],["⌘/",T("Show/hide sidebar","显示/隐藏侧边栏")],["⇧⌘E",T("Show/hide later items","显示/隐藏以后的项目")],["⇧⌘N · ⌥⇧⌘N",T("New heading · with selection","新建标题 · 用所选")],["⌥⌘N",T("New project","新建项目")],["⌃⌘T",T("Tags window","标签窗口")],["⌃ + "+T("key","按键"),T("Toggle a tag by its shortcut","用快捷键切换标签")],["⌘J",T("Ask Claude (Things uses ⌘K for Complete)","问 Claude（Things 用 ⌘K 完成）")],["⌘Z ⇧⌘Z",T("Undo, redo","撤销、重做")]];
  dialog({title:T("Keyboard Shortcuts","键盘快捷键"),wide:true,body:`<table style="width:100%;border-collapse:collapse">${rows.map(([k,l])=>`<tr><td style="padding:3px 12px 3px 0;white-space:nowrap;color:var(--muted);font-family:var(--font)">${esc(K(k))}</td><td style="padding:3px 0">${esc(l)}</td></tr>`).join("")}</table><p class="muted" style="margin-top:10px">${esc(T("In a browser tab some ⌘ keys (⌘N, ⌘T) belong to the browser; use Space or the + button, or install the app.","在浏览器标签页里，部分 ⌘ 组合键（⌘N、⌘T）被浏览器占用；可用空格键或 + 按钮，或安装成 app。"))}</p>`,buttons:[{label:T("Done","完成"),cls:"pri"}]})}

/* ---------- desktop app: menu bar, Quick Entry shortcut, notifications, menu bar count ---------- */
const QE={on:false,key:"Control+Shift+Space"};
const WIN_OPTS={titleBarStyle:"hiddenInset",trafficLightPosition:{x:19,y:19},dragHeight:8,width:720,height:877,minWidth:400,minHeight:480};
async function askPerm(p){const d=DESK.api;if(!d?.permissions)return false;try{const r=await d.permissions.request([p]);DESK.perms={...DESK.perms,...r};if(r[p]==="granted")return true;if(r[p]==="denied"){toast(T("Permission was turned off. You can allow it in the app's Permissions.","权限被关闭。可以在 app 的“权限”里打开。"));try{await d.permissions.manage()}catch{}}return false}catch{return false}}
async function registerQE(){const d=DESK.api;if(!d?.globalShortcut)return;try{const ok=await d.globalShortcut.register(QE.key,()=>{d.window.show().catch(()=>{});setTimeout(()=>openQuickEntry({fromShortcut:true}),60)});QE.on=!!ok;lsSet("things-ai-alt.qe",ok?"1":"0");if(!ok)toast(T("That shortcut is in use by another app.","这个快捷键被其他 app 占用了。"))}catch(e){QE.on=false;toast(T("Couldn't set the Quick Entry shortcut.","无法设置快速输入快捷键。"))}}
async function unregisterQE(){try{await DESK.api.globalShortcut.unregister(QE.key)}catch{}QE.on=false;lsSet("things-ai-alt.qe","0")}
function accel(k){if(!k||!/[⌘⌃]/.test(k))return undefined;let s=k;const mods=[];if(s.includes("⌃"))mods.push(IS_MAC?"Ctrl":"Alt");if(s.includes("⌥"))mods.push("Alt");if(s.includes("⇧"))mods.push("Shift");if(s.includes("⌘"))mods.push("CmdOrCtrl");
  let key=s.replace(/[⌘⌃⌥⇧]/g,"");key={"↑":"Up","↓":"Down","←":"Left","→":"Right","⌫":"Backspace",",":",",".":".","/":"/","]":"]","[":"[","Space":"Space"}[key]||key.toUpperCase();
  if(!mods.includes("CmdOrCtrl")&&!(IS_MAC&&mods.includes("Ctrl")))return undefined;if(key==="Space"&&!mods.includes("CmdOrCtrl"))return undefined;return mods.concat(key).join("+")}
function toNative(items){return items.filter(Boolean).map(it=>{if(it==="-")return{type:"separator"};if(it.sub)return{label:it.label,submenu:toNative(it.sub)};return{label:it.label,enabled:!it.disabled,click:()=>setTimeout(()=>it.fn&&it.fn(),0)}})}
function nativeMenu(){const conv=items=>items.map(x=>{if(x==="-")return{type:"separator"};if(x.cmd){const c=CMD[x.cmd];const a=["copy","cut","paste","selectAll","undo","redo"].includes(c.id)?undefined:accel(c.key);return{label:L_(c),accelerator:a,click:()=>runCmd(c.id,"menu")}}return{label:T(x.en,x.zh),submenu:conv(x.items)}});
  const tree=menuTree();const edit=tree[1];
  /* the Edit menu keeps the system roles so copy/paste work in text fields; our list commands follow */
  const editMenu={label:T("Edit","编辑"),submenu:[{role:"undo"},{role:"redo"},{type:"separator"},{role:"cut"},{role:"copy"},{role:"paste"},{role:"selectAll"},{type:"separator"},...conv(edit.items.filter(x=>x==="-"||!x.cmd||!["undo","redo","cut","copy","paste","selectAll"].includes(x.cmd)))]};
  return[conv([tree[0]])[0],editMenu,...conv(tree.slice(2))]}
async function setupDesktop(){const d=DESK.api;
  try{await d.Menu.setApplicationMenu(nativeMenu())}catch(e){console.warn("menu",e)}
  try{DESK.perms=await d.permissions.state()}catch{}
  if(DESK.perms.shortcuts==="granted"&&lsGet("things-ai-alt.qe")!=="0")registerQE();
  updateTray()}
let trayKey="";
function updateTray(){const d=DESK.api;if(!DESK.app||!d?.tray)return;const c=counts();
  updateTrayBadge(); /* QA r1: one writer for the Dock badge, following Settings ▸ Badge count (it used to be overwritten with the overdue count) */
  if(!DB.settings.menubar||DESK.perms["menu-bar"]!=="granted"){if(trayKey){trayKey="";d.tray.remove().catch(()=>{})}return}
  const key=c.today+"|"+ZH();if(key===trayKey)return;trayKey=key;
  d.tray.set({icon:trayIcon(),title:String(c.today),toolTip:T(`${c.today} to-dos in Today`,`今天有 ${c.today} 个待办`),menu:[{label:T("Show Today","显示今天"),click:()=>{d.window.show().catch(()=>{});go({type:"today"})}},{label:T("Quick Entry","快速输入"),click:()=>{d.window.show().catch(()=>{});setTimeout(()=>openQuickEntry({fromShortcut:true}),60)}}]}).catch(()=>{trayKey=""})}
function trayIcon(){const c=document.createElement("canvas");c.width=c.height=36;const x=c.getContext("2d");x.strokeStyle="#000";x.lineWidth=3.2;x.lineJoin="round";x.beginPath();x.roundRect(5,5,26,26,7);x.stroke();x.beginPath();x.moveTo(11,18.5);x.lineTo(16,23.5);x.lineTo(25.5,12.5);x.lineCap="round";x.stroke();return c.toDataURL("image/png")}
/* reminders: the installed app posts a notification; a browser tab shows a card while it's open */
function checkReminders(){if(!DB.settings.remind)return;const td=today(),hm=new Date().toTimeString().slice(0,5);const due=[];
  for(const t of allTasks()){if(t.type!=="todo"||!isOpen(t)||t.logged||t.rep||!t.reminder)continue;const day=t.date||null;if(!day||day!==td)continue;if(t.reminder>hm)continue;if(DB.settings.remDone[t.id]===td)continue;due.push(t)}
  if(!due.length)return;for(const t of due)DB.settings.remDone[t.id]=td;DB.settings.u=now();scheduleSave();
  const d=DESK.api;if(DESK.app&&d?.notification&&DESK.perms.notifications==="granted"){for(const t of due.slice(0,5))d.notification.show({body:(t.title||T("To-do","待办")).slice(0,240)+(t.reminder?" · "+timeStr(t.reminder):"")}).catch(()=>{})}
  const box=$("remind")||Object.assign(document.createElement("div"),{id:"remind"});box.innerHTML=`<b>${esc(T("Reminder","提醒"))}</b>${due.slice(0,4).map(t=>`<div class="uc" data-no-i18n>${ic("bell").replace('class="i"','class="i" style="display:inline;vertical-align:-3px;width:14px;height:14px;color:var(--muted)"')} ${esc(t.title||"")}</div>`).join("")}<div style="display:flex;gap:6px"><button class="btn" data-rshow="${due[0].id}">${esc(T("Show","显示"))}</button><button class="btn" data-rclose>${esc(T("Dismiss","关闭"))}</button></div>`;document.body.append(box);
  box.onclick=e=>{if(e.target.closest("[data-rclose]"))box.remove();const s=e.target.closest("[data-rshow]");if(s){box.remove();reveal(s.dataset.rshow)}}}

/* ---------- icon for the Dock (drawn here; the store swaps in its own) ---------- */
function dockIcon(){const c=document.createElement("canvas");c.width=c.height=256;const x=c.getContext("2d");
  const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,"#5b9cf8");g.addColorStop(1,"#2161dd");x.fillStyle=g;x.beginPath();x.roundRect(8,8,240,240,56);x.fill();
  x.fillStyle="#fff";x.shadowColor="rgba(0,0,0,.18)";x.shadowBlur=12;x.shadowOffsetY=5;x.beginPath();x.roundRect(64,64,128,128,28);x.fill();x.shadowColor="transparent";
  x.strokeStyle="#2161dd";x.lineWidth=17;x.lineCap="round";x.lineJoin="round";x.beginPath();x.moveTo(94,130);x.lineTo(119,155);x.lineTo(166,101);x.stroke();
  return c.toDataURL("image/png")}

/* ---------- wiring ---------- */
function wire(){
  const L=$("list");
  L.addEventListener("click",e=>{if(suppressClick){suppressClick=false;return}listClick(e)});
  L.addEventListener("dblclick",listDblClick);L.addEventListener("contextmenu",listContext);
  $("scroller").addEventListener("click",e=>{if(e.target===$("scroller")||e.target===L){if(UI.open){const id=UI.open;closeCard();UI.sel=new Set([id]);render()}else if(UI.sel.size){UI.sel.clear();render()}}});
  wireTitleEditing();
  document.addEventListener("pointerdown",e=>{if(e.target.closest("#list,#sideScroll"))dragDown(e)});
  $("magic").addEventListener("pointerdown",magicDown);
  addEventListener("pointermove",dragMove);addEventListener("pointerup",dragUp);addEventListener("pointercancel",()=>{if(DRAG){DRAG.drop=null;dragUp()}});
  $("sideScroll").addEventListener("click",sideClick);$("sideScroll").addEventListener("contextmenu",sideContext);
  $("sideScroll").addEventListener("dblclick",e=>{const it=e.target.closest(".sitem[data-proj],.sitem[data-area]");if(it)setTimeout(()=>editTitle(),0)});
  $("newList").onclick=e=>openMenu(e.currentTarget,[{label:T("New Project","新建项目"),key:"⌥⌘N",fn:()=>newProject()},{label:T("New Area","新建区域"),fn:()=>newArea()}],{above:true});
  $("settingsBtn").onclick=()=>openSettings();
    $("askBtn").onclick=()=>toggleAsk();$("askClose").onclick=()=>toggleAsk(false);$("menuBtn").onclick=e=>openMainMenu(e.currentTarget);$("menuBtn").addEventListener("mousedown",e=>e.preventDefault()); /* QA r1: the corner menu must not take focus from the note being edited */
  $("askNew").onclick=()=>{if(AI.busy)return;AI.turns=[];window.ASKX&&ASKX.reset();$("askLog").innerHTML="";drawAskIntro();$("askText").focus()};
  $("bHeading").onclick=()=>newHeading(false);$("bWhen").onclick=e=>openWhen(e.currentTarget,undefined);$("bMove").onclick=e=>openMove(e.currentTarget,undefined);$("bFind").onclick=()=>openQuickFind();$("bDelete").onclick=()=>deleteSel();$("bMore").onclick=e=>{const r=e.currentTarget.getBoundingClientRect();listContext({fromMore:true,clientX:r.left,clientY:r.top-4})};
  $("askForm").addEventListener("submit",e=>{e.preventDefault();const v=$("askText").value;if((!v.trim()&&!(window.ASKX&&ASKX.count()))||AI.busy)return;$("askText").value="";autoGrow2();askClaude(v)});
  const autoGrow2=()=>{const t=$("askText");t.style.height="auto";t.style.height=Math.min(160,t.scrollHeight)+"px"};$("askText").addEventListener("input",autoGrow2);
  $("askText").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();$("askForm").requestSubmit()}if(e.key==="Escape"){e.preventDefault();toggleAsk(false)}});
  $("askStop").onclick=()=>AI.ctl&&AI.ctl.abort();
  $("askLog").addEventListener("click",e=>{const b=e.target.closest("[data-ask]");if(b){askClaude(b.dataset.ask);return}const g=e.target.closest("[data-gen]");if(g){({notes:()=>aiNotesToTodos(),plan:aiPlanToday,project:aiProjectFromGoal,checklist:aiBreakChecklist,review:aiWeeklyReview})[g.dataset.gen]()}});
  /* the list keeps focus on a hidden text field so an IME composition starts Quick Find */
  const kbd=$("kbd");
  kbd.addEventListener("compositionstart",()=>{composing=true});
  kbd.addEventListener("compositionend",e=>{composing=false;const v=kbd.value||e.data||"";kbd.value="";if(v.trim()&&!topLayer())openQuickFind(v.trim())});
  kbd.addEventListener("input",e=>{if(composing||e.isComposing)return;const v=kbd.value;kbd.value="";if(v.trim()&&!topLayer())openQuickFind(v.trim())});
  document.addEventListener("compositionstart",e=>{if(e.target!==kbd)composing=false});
  addEventListener("keydown",onKey,true);
  /* Enter during IME composition never submits anything */
  addEventListener("keydown",e=>{if((e.isComposing||e.keyCode===229)&&e.key==="Enter")e.stopPropagation()},true);
  /* paste with nothing being edited: lines become to-dos, files import */
  document.addEventListener("paste",e=>{if(isEditing()||topLayer())return;const cd=e.clipboardData;if(!cd)return;if(cd.files&&cd.files.length){e.preventDefault();openImport();setTimeout(()=>UI.importRun&&UI.importRun(()=>importAnyFile(cd.files[0])),50);return}
    const text=(cd.getData("text/plain")||"").trim();if(!text)return;e.preventDefault();
    if(CLIP.ids.length&&(text===String(CLIP.text||"").trim()||text===CLIP.ids.map(id=>TK(id)?.title).join("\n"))){pasteItems(false);return} /* QA r1: a copied to-do with notes used to come back as a new to-do whose notes became checklist items */
    if(/^things:\/\/\//i.test(text)||/^\s*\[\s*\{\s*"type"/.test(text)){openImport();setTimeout(()=>UI.importRun&&UI.importRun(async()=>importText(text,"pasted")),50);return}
    pasteText(text)});
  let dd=0;const hasFiles=e=>e.dataTransfer&&[...(e.dataTransfer.types||[])].includes("Files");
  addEventListener("dragenter",e=>{if(!hasFiles(e))return;e.preventDefault();dd++;document.body.dataset.drop=T("Drop Things' main.sqlite, Things JSON, a list, a Todoist CSV or a backup to import","拖入 Things 的 main.sqlite、Things JSON、列表、Todoist CSV 或备份即可导入");document.body.classList.add("filedrag")});
  addEventListener("dragover",e=>{if(hasFiles(e))e.preventDefault()});
  addEventListener("dragleave",e=>{if(!hasFiles(e))return;dd=Math.max(0,dd-1);if(!dd)document.body.classList.remove("filedrag")});
  addEventListener("drop",e=>{if(!hasFiles(e))return;e.preventDefault();dd=0;document.body.classList.remove("filedrag");if(e.target.closest&&e.target.closest("[data-dz]"))return;const f=e.dataTransfer.files[0];if(!f)return;
    if(/\.json$/i.test(f.name)){f.text().then(t=>{let j=null;try{j=JSON.parse(t)}catch{}if(j&&j.app==="things-ai-alt")restoreFile(f);else{openImport();setTimeout(()=>UI.importRun&&UI.importRun(()=>importAnyFile(f)),50)}});return}
    openImport();setTimeout(()=>UI.importRun&&UI.importRun(()=>importAnyFile(f)),50)});
  addEventListener("beforeunload",()=>{if(UI.open)closeCard();flushSync()});addEventListener("pagehide",flushSync);
  document.addEventListener("visibilitychange",()=>{if(document.hidden){if(saveTimer){flushSync();saveNow()}}else{checkDay();checkReminders()}});
  try{bc=new BroadcastChannel("things-ai-alt");bc.onmessage=e=>{if(e.data&&e.data.rev&&e.data.rev!==lastSavedRev)pullOther()}}catch{}
  addEventListener("storage",e=>{if(e.key===LS_KEY&&e.newValue)pullOther()});
  addEventListener("resize",()=>{if(innerWidth>560)$("app").classList.remove("sideopen");syncSideVar()});
  document.addEventListener("focusout",()=>{setTimeout(()=>{if(UI.renderLater&&!isEditing())render()},0)});
  document.addEventListener("click",e=>{if(innerWidth<=560&&$("app").classList.contains("sideopen")&&!e.target.closest("#side,#sideToggleM,#sideEdge,.pop,.layer"))$("app").classList.remove("sideopen")});
}
let lastDay="";
function checkDay(){const d=today();if(d!==lastDay){lastDay=d;const n=runRepeats();dailyLog();if(n)scheduleSave();if(!isEditing()&&!UI.open)render()}}
/* ---------- start ---------- */
(async function boot(){
  const kbd=document.createElement("textarea");kbd.id="kbd";kbd.setAttribute("aria-hidden","true");kbd.tabIndex=-1;kbd.style.cssText="position:fixed;left:-40px;top:0;width:20px;height:20px;opacity:0;pointer-events:none;border:0;padding:0;resize:none";document.body.append(kbd);
  let raw=null;try{raw=await loadStored()}catch{}
  DB=cleanDB(raw||{});if(!raw)DB.settings=defaultSettings();
  applyTheme();wire();if(lsGet("things-ai-alt.toolbar")==="0")$("bbar").hidden=true;
  if(!IS_MAC)for(const e of qsa("[title]"))if(/[⌘⌥⌃⇧]/.test(e.title))e.title=K(e.title); /* static tooltips read Ctrl/Alt/Shift on Windows */
  let ui=null;try{ui=JSON.parse(lsGet(UI_KEY)||"null")}catch{}
  if(ui&&validView(ui.view))UI.view=ui.view;else UI.view={type:allTasks().length?"today":"inbox"};
  if(ui&&ui.side===false&&innerWidth>560)$("app").classList.add("noside");syncSideVar();
  lastDay=today();runRepeats();dailyLog();render();focusList();
  if(loadProblem)showBanner("load",T("Your saved lists couldn't be read, so the app started empty. The unreadable copy was kept on this computer. Restore your latest backup to get your lists back.","保存的列表无法读取，所以应用以空白启动。无法读取的那份已保留在这台电脑上。请从最近的备份恢复你的列表。"),T("Restore…","恢复…"),()=>runCmd("restore"));
  if(backend==="memory")showBanner("mem",T("This window can't save, so changes are lost when it closes. Use File ▸ Back Up before closing.","这个窗口无法保存，关闭后修改会丢失。关闭前请用“文件 ▸ 备份”。"),T("Back Up","备份"),()=>backupNow());
  setInterval(()=>{checkDay();checkReminders()},20000);setTimeout(checkReminders,1500);
  const use=window.claude&&window.claude.use?n=>window.claude.use(n).catch(()=>null):async()=>null;
  const [sample,downloads,desktop]=await Promise.all([use("sample"),use("downloads"),use("desktop")]);
  CAP.sample=sample;CAP.downloads=downloads;DESK.api=desktop;AI.ok=!!sample;
  if(sample){try{const lim=await sample.limits();AI.tools=!!(lim&&lim.tools)}catch{AI.tools=false}}
  applyAI();if(ui&&ui.ask&&innerWidth>560)toggleAsk(true);
  /* a native menu bar exists only in the installed app on macOS; elsewhere the menu button in the window corner holds the same menus */
  $("menuBtn").hidden=!!(desktop&&desktop.tray&&IS_MAC);
  if(!DB.settings.bringDone&&!allTasks().length&&!topLayer())openImport();
  if(desktop&&desktop.tray){DESK.app=true;document.body.classList.add("app-win");try{desktop.app.dock.setIcon(dockIcon()).catch(()=>{})}catch{}desktop.window.setOptions(WIN_OPTS).catch(()=>{});setupDesktop()}
})();
