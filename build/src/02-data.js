/* ===================== data: model, sanitising, storage, merge, undo ===================== */
/* One record kind per map. Every record carries u (last change, ms) so two windows can merge by id.
   task.type: "todo" | "project" | "heading". start: "inbox" | "anytime" | "someday"; date = start date (scheduled / Today);
   evening = in This Evening; status: "open" | "done" | "canceled"; logged = moved to the Logbook; rep = repeat rule on a template;
   tpl = the template an instance was made from. */
let DB=emptyDB();
function emptyDB(){return{v:1,tasks:{},areas:{},tags:{},settings:defaultSettings(),deleted:{}}}
function defaultSettings(){return{u:0,logMode:"immediately",theme:"system",groupToday:true,weekStart:ZH()?1:0,qeKey:"Control+Shift+Space",remind:true,menubar:false,bringDone:false,remDone:{},lastLogDay:"",sideW:232}}
const TASK_TYPES=["todo","project","heading"], STARTS=["inbox","anytime","someday"], STATUSES=["open","done","canceled"];
const UNITS=["day","week","month","year"];
function cleanRule(r){
  if(!r||typeof r!=="object")return null;
  const o={mode:r.mode==="after"?"after":"sched",unit:UNITS.includes(r.unit)?r.unit:"week",every:int(r.every,1,999,1),
    wd:Array.isArray(r.wd)?[...new Set(r.wd.map(Number).filter(x=>Number.isInteger(x)&&x>=0&&x<=6))].sort():[],
    md:Array.isArray(r.md)?[...new Set(r.md.map(Number).filter(x=>Number.isInteger(x)&&(x===-1||x>=1&&x<=31)))].sort((a,b)=>a-b):[],
    anchor:okDate(r.anchor)?r.anchor:today(),next:okDate(r.next)?r.next:null,dl:!!r.dl,early:int(r.early,0,365,0),paused:!!r.paused,
    end:okDate(r.end)?r.end:null};
  return o;
}
function cleanTask(t){
  if(!t||typeof t!=="object"||!okId(t.id))return null;
  const o={id:t.id,type:TASK_TYPES.includes(t.type)?t.type:"todo",title:str(t.title,4000),notes:str(t.notes,100000),
    status:STATUSES.includes(t.status)?t.status:"open",trashed:!!t.trashed,start:STARTS.includes(t.start)?t.start:"anytime",
    date:okDate(t.date)?t.date:null,evening:!!t.evening,deadline:okDate(t.deadline)?t.deadline:null,reminder:okTime(t.reminder)?t.reminder:null,
    tags:Array.isArray(t.tags)?[...new Set(t.tags.filter(okId))].slice(0,100):[],
    cl:Array.isArray(t.cl)?t.cl.filter(c=>c&&typeof c==="object").slice(0,500).map(c=>({id:okId(c.id)?c.id:uid(),t:str(c.t,2000),d:c.d===2?2:c.d?1:0})):[],
    project:okId(t.project)?t.project:null,heading:okId(t.heading)?t.heading:null,area:okId(t.area)?t.area:null,
    idx:Number.isFinite(+t.idx)?+t.idx:0,tidx:Number.isFinite(+t.tidx)?+t.tidx:0,
    created:int(t.created,0,9e15,now()),u:int(t.u,0,9e15,0),stop:t.stop==null?null:int(t.stop,0,9e15,null),logged:!!t.logged,
    rep:cleanRule(t.rep),tpl:okId(t.tpl)?t.tpl:null,occ:okDate(t.occ)?t.occ:null,col:!!t.col,arch:!!t.arch,tdate:okDate(t.tdate)?t.tdate:null};
  if(o.type==="heading"){o.tags=[];o.cl=[];o.rep=null;o.area=null;o.heading=null}
  if(o.type==="project"){o.project=null;o.heading=null;o.cl=[]}
  if(o.status==="open"){o.stop=null;o.logged=false}
  return o;
}
function cleanArea(a){if(!a||typeof a!=="object"||!okId(a.id))return null;return{id:a.id,title:str(a.title,400),idx:Number.isFinite(+a.idx)?+a.idx:0,tags:Array.isArray(a.tags)?a.tags.filter(okId).slice(0,50):[],col:!!a.col,u:int(a.u,0,9e15,0)}}
function cleanTag(g){if(!g||typeof g!=="object"||!okId(g.id))return null;return{id:g.id,title:str(g.title,200).replace(/[\r\n]/g," ")||"Tag",parent:okId(g.parent)?g.parent:null,key:typeof g.key==="string"&&/^[a-z0-9]$/i.test(g.key)?g.key.toLowerCase():"",idx:Number.isFinite(+g.idx)?+g.idx:0,u:int(g.u,0,9e15,0)}}
function cleanSettings(s){const d=defaultSettings();if(!s||typeof s!=="object")return d;
  return{u:int(s.u,0,9e15,0),logMode:["immediately","daily","manually"].includes(s.logMode)?s.logMode:d.logMode,theme:["system","light","dark"].includes(s.theme)?s.theme:"system",
    groupToday:s.groupToday!==false,weekStart:int(s.weekStart,0,6,d.weekStart),qeKey:typeof s.qeKey==="string"&&/^[A-Za-z+]{3,40}$/.test(s.qeKey)?s.qeKey:d.qeKey,
    remind:s.remind!==false,menubar:!!s.menubar,bringDone:!!s.bringDone,remDone:(s.remDone&&typeof s.remDone==="object")?Object.fromEntries(Object.entries(s.remDone).filter(([k,v])=>okId(k)&&okDate(v)).slice(-500)):{},
    lastLogDay:okDate(s.lastLogDay)?s.lastLogDay:"",sideW:int(s.sideW,180,360,232),textSize:int(s.textSize,-2,4,0),badge:["none","deadlines","today","todayinbox"].includes(s.badge)?s.badge:"today",qeDest:s.qeDest==="today"?"today":"inbox",steps:[0,1,2,3,5].includes(+s.steps)?+s.steps:3}}
function cleanDB(raw){
  const db=emptyDB();if(!raw||typeof raw!=="object")return db;
  const each=(m,f,dst)=>{if(m&&typeof m==="object")for(const v of Object.values(m).slice(0,2000000)) /* QA r2: was 50,000: a bigger library silently lost records on the next start */{const x=f(v);if(x)dst[x.id]=x}};
  each(raw.tasks,cleanTask,db.tasks);each(raw.areas,cleanArea,db.areas);each(raw.tags,cleanTag,db.tags);
  db.settings=cleanSettings(raw.settings);
  if(raw.deleted&&typeof raw.deleted==="object")for(const [k,v] of Object.entries(raw.deleted).slice(-20000))if(okId(k)&&Number.isFinite(+v))db.deleted[k]=+v;
  repair(db);return db;
}
/* broken links point nowhere: fix them instead of failing */
function repair(db){
  for(const t of Object.values(db.tasks)){
    if(t.project&&(!db.tasks[t.project]||db.tasks[t.project].type!=="project"))t.project=null;
    if(t.heading){const h=db.tasks[t.heading];if(!h||h.type!=="heading"||(t.project&&h.project!==t.project))t.heading=null;else if(!t.project)t.project=h.project}
    if(t.type==="heading"&&!t.project){/* a heading must live in a project */delete db.tasks[t.id];continue}
    if(t.area&&!db.areas[t.area])t.area=null;
    if(t.project&&t.type!=="project")t.area=null;
    t.tags=t.tags.filter(g=>db.tags[g]);
    if(t.tpl&&!db.tasks[t.tpl])t.tpl=null;
    if(t.start==="inbox"&&(t.project||t.area))t.start="anytime";
  }
  for(const a of Object.values(db.areas))a.tags=a.tags.filter(g=>db.tags[g]);
  for(const g of Object.values(db.tags)){let p=g.parent,seen=new Set([g.id]);while(p){if(seen.has(p)||!db.tags[p]){g.parent=null;break}seen.add(p);p=db.tags[p].parent}}
}

/* ---------- accessors ---------- */
const TK=id=>id?DB.tasks[id]:null;
const AR=id=>id?DB.areas[id]:null;
const TG=id=>id?DB.tags[id]:null;
const allTasks=()=>Object.values(DB.tasks);
const isTodo=t=>t&&t.type==="todo";
const isOpen=t=>t&&t.status==="open"&&!t.trashed;
const visibleTask=t=>t&&!t.trashed&&!t.logged;
const byIdx=(a,b)=>a.idx-b.idx||a.created-b.created||(a.id<b.id?-1:1);
const byTidx=(a,b)=>a.tidx-b.tidx||byIdx(a,b);
const projects=()=>allTasks().filter(t=>t.type==="project");
const openProjects=()=>projects().filter(p=>!p.trashed&&!p.logged);
const areasSorted=()=>Object.values(DB.areas).sort(byIdx);
const tagsSorted=()=>Object.values(DB.tags).sort((a,b)=>a.idx-b.idx||a.title.localeCompare(b.title));
const tagByTitle=s=>{s=String(s||"").trim().toLowerCase();return Object.values(DB.tags).find(g=>g.title.toLowerCase()===s)};
const tagDesc=id=>{const out=new Set([id]);let grew=true;while(grew){grew=false;for(const g of Object.values(DB.tags))if(g.parent&&out.has(g.parent)&&!out.has(g.id)){out.add(g.id);grew=true}}return out};
const tagPath=id=>{const p=[];let g=TG(id),n=0;while(g&&n++<20){p.unshift(g.title);g=TG(g.parent)}return p.join(" › ")};
const children=pid=>allTasks().filter(t=>t.project===pid&&t.type!=="project");
const headingsOf=pid=>allTasks().filter(t=>t.type==="heading"&&t.project===pid&&!t.trashed).sort(byIdx);
function projectProgress(p){const k=allTasks().filter(t=>t.project===p.id&&t.type==="todo"&&!t.trashed&&!t.rep);const done=k.filter(t=>t.status!=="open").length;return k.length?done/k.length:(p.status!=="open"?1:0)}
function parentName(t){if(t.project){const p=TK(t.project);return p?(p.title||T("New Project","新建项目")):""}if(t.area){const a=AR(t.area);return a?a.title:""}return""}
function projectOf(t){return t.project?TK(t.project):null}
/* a to-do inside a project that is in Someday (or scheduled later) waits with its project */
function parentWaits(t){const p=projectOf(t);if(!p)return false;if(p.status!=="open"||p.trashed)return false;if(p.start==="someday"&&!p.date)return true;if(p.date&&p.date>today())return true;return false}

/* ---------- which built-in list an item belongs to ---------- */
function inTodayList(t,td){td=td||today();if(!t||t.type==="heading"||t.trashed||t.logged||t.rep)return false;
  if(t.status!=="open")return t.tdate===td; /* completed today while in Today: stays until logged */
  return !!((t.date&&t.date<=td)||(t.deadline&&t.deadline<=td))}
function inInbox(t){return t&&t.type==="todo"&&!t.trashed&&!t.logged&&!t.rep&&t.start==="inbox"&&!t.project&&!t.area}
function inAnytime(t,td){td=td||today();if(!t||t.type==="heading"||t.trashed||t.logged||t.rep)return false;if(t.start!=="anytime")return false;if(t.date&&t.date>td)return false;if(parentWaits(t))return false;return true}
function inSomeday(t){if(!t||t.type==="heading"||t.trashed||t.logged||t.rep)return false;if(t.start!=="someday"||t.date)return false;if(t.type==="todo"&&parentWaits(t)&&!(projectOf(t)?.start==="someday"))return false;if(t.type==="todo"&&projectOf(t)?.start==="someday"&&!projectOf(t)?.date)return false;return true}
function upcomingDate(t,td){td=td||today();if(!t||t.type==="heading"||t.trashed||t.logged)return null;if(t.status!=="open")return null;
  if(t.rep){if(t.rep.paused)return null;const n=t.rep.next;if(!n)return null;const s=t.rep.dl?addDays(n,-t.rep.early):n;return s>td?s:addDays(td,1)}
  if(t.date&&t.date>td)return t.date;return null}
function counts(){const td=today();let inbox=0,todayN=0,todayRed=0;for(const t of allTasks()){if(t.type!=="todo")continue;if(inInbox(t)&&t.status==="open")inbox++;if(inTodayList(t,td)&&t.status==="open"){todayN++;if(t.deadline&&t.deadline<=td)todayRed++}}return{inbox,today:todayN,todayRed}}

/* ---------- storage: IndexedDB, then localStorage, then memory ---------- */
const IDB_NAME="things-ai-alt", LS_KEY="things-ai-alt.db", UI_KEY="things-ai-alt.ui";
let loadProblem=false, backend="memory", idb=null, saveTimer=0, lastSavedRev="", myRev="", bc=null;
function openIDB(){return new Promise((res,rej)=>{let r;try{r=indexedDB.open(IDB_NAME,1)}catch(e){rej(e);return}
  r.onupgradeneeded=()=>{try{r.result.createObjectStore("kv")}catch{}};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);r.onblocked=()=>rej(new Error("blocked"))})}
function idbGet(k){return new Promise((res,rej)=>{try{const q=idb.transaction("kv").objectStore("kv").get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)}catch(e){rej(e)}})}
function idbPut(k,v){return new Promise((res,rej)=>{try{const tx=idb.transaction("kv","readwrite");tx.objectStore("kv").put(v,k);tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error)}catch(e){rej(e)}})}
async function loadStored(){
  /* a copy written synchronously when the window closed mid-save wins if it is newer */
  let pend=null;try{const p=localStorage.getItem(LS_KEY+".pending");if(p)pend=JSON.parse(p)}catch{}
  try{idb=await openIDB();backend="idb";const v=await idbGet("db");let d=null;
    /* QA r2: stored data that can't be read used to leave the app unable to save anything, with an empty library and no word why. Keep the unreadable copy, say so, and go on saving. */
    try{d=v?(typeof v==="string"?JSON.parse(v):v):null;if(d&&typeof d!=="object")throw new Error("not an object")}catch(e){loadProblem=true;try{await idbPut("db.unreadable-"+new Date().toISOString().replace(/[:.]/g,"-"),v)}catch{}d=null}
    if(pend&&(!d||(+pend.saved||0)>(+d.saved||0)))return pend;if(d)return d;if(loadProblem){try{const s=localStorage.getItem(LS_KEY);if(s)return JSON.parse(s)}catch{}return null}}catch{idb=null;backend="memory"}
  try{localStorage.setItem("__t","1");localStorage.removeItem("__t");backend=backend==="idb"?"idb":"ls";const s=localStorage.getItem(LS_KEY);if(s)return JSON.parse(s)}catch{if(backend!=="idb")backend="memory"}
  return null;
}
function serial(){return JSON.stringify({v:1,tasks:DB.tasks,areas:DB.areas,tags:DB.tags,settings:DB.settings,deleted:DB.deleted,rev:myRev,saved:now()})}
let saving=false;
/* the window is closing: IndexedDB may not finish, so keep a synchronous copy */
function flushSync(){if(backend!=="idb"||(!saveTimer&&!saving))return;clearTimeout(saveTimer);saveTimer=0;try{localStorage.setItem(LS_KEY+".pending",serial())}catch{}}
function scheduleSave(){clearTimeout(saveTimer);saveTimer=setTimeout(saveNow,250)}
async function saveNow(){
  clearTimeout(saveTimer);saveTimer=0;myRev=uid();const s=serial();lastSavedRev=myRev;
  try{
    if(backend==="idb"){saving=true;try{await idbPut("db",s)}finally{saving=false}try{localStorage.removeItem(LS_KEY+".pending")}catch{}}
    else if(backend==="ls")localStorage.setItem(LS_KEY,s);
    else return;
    try{bc&&bc.postMessage({rev:myRev})}catch{}
    hideBanner("save");
  }catch(e){showBanner("save",/quota/i.test(String(e&&(e.name||e.message)))?T("This computer's storage for the app is full. Download a backup now (File ▸ Back Up), then empty the Trash.","本机给应用的存储空间已满。请立即下载备份（文件 ▸ 备份），再倾倒废纸篓。"):T("Couldn't save your latest changes. Download a backup to keep them.","最近的修改没能保存。请下载备份以免丢失。"),T("Back Up","备份"),()=>backupNow())}
}
/* another window saved: merge by id and change time, deletions win only when newer */
function mergeDB(a,b){
  const out=emptyDB();out.deleted={...a.deleted};for(const [k,v] of Object.entries(b.deleted))out.deleted[k]=Math.max(out.deleted[k]||0,v);
  for(const kind of ["tasks","areas","tags"]){
    const ids=new Set([...Object.keys(a[kind]),...Object.keys(b[kind])]);
    for(const id of ids){const x=a[kind][id],y=b[kind][id];let w=x&&y?(y.u>x.u?y:x):(x||y);if(out.deleted[id]&&out.deleted[id]>=w.u)continue;out[kind][id]=w}
  }
  out.settings=(b.settings.u>a.settings.u?b.settings:a.settings);
  repair(out);return out;
}
async function pullOther(){
  let raw=null;try{if(backend==="idb"){const v=await idbGet("db");raw=v?JSON.parse(v):null}else if(backend==="ls"){const s=localStorage.getItem(LS_KEY);raw=s?JSON.parse(s):null}}catch{}
  if(!raw||raw.rev===lastSavedRev)return;
  const other=cleanDB(raw);const before=JSON.stringify([DB.tasks,DB.areas,DB.tags,DB.settings]);
  DB=mergeDB(DB,other);
  if(JSON.stringify([DB.tasks,DB.areas,DB.tags,DB.settings])!==before){
    for(const id of [...UI.sel])if(!TK(id))UI.sel.delete(id);
    if(UI.open&&!TK(UI.open))UI.open=null;
    if(!validView(UI.view))UI.view={type:"today"};
    applyTheme();if(!isEditing())render();else UI.renderLater=true;
  }
  lastSavedRev=raw.rev||"";
}

/* ---------- undo: one snapshot per user action ---------- */
const undoStack=[],redoStack=[];
/* QA r2: a step keeps only the records it changed (it used to hold two copies of the whole library: 250 MB with 5,000 to-dos) */
function compactStep(e){if(!e||e.compact)return e;try{const a=JSON.parse(e.before),z=JSON.parse(e.after);const B={tasks:{},areas:{},tags:{}},A={tasks:{},areas:{},tags:{}};
  for(const k of ["tasks","areas","tags"]){for(const id of new Set([...Object.keys(a[k]||{}),...Object.keys(z[k]||{})])){const x=a[k]&&a[k][id],y=z[k]&&z[k][id];if(JSON.stringify(x)===JSON.stringify(y))continue;if(x)B[k][id]=x;if(y)A[k][id]=y}}
  e.before=JSON.stringify(B);e.after=JSON.stringify(A);e.compact=true;return e}catch{return e}} /* in place: Ask Claude's Undo button compares the entry object */
undoStack.push=function(...es){return Array.prototype.push.apply(this,es.map(compactStep))};
const snap=()=>JSON.stringify({tasks:DB.tasks,areas:DB.areas,tags:DB.tags});
function restoreSnap(s){const o=JSON.parse(s);const t=now();
  /* records that come back or change get a fresh time so other windows take them */
  const cur={tasks:DB.tasks,areas:DB.areas,tags:DB.tags};
  for(const kind of ["tasks","areas","tags"]){for(const id of Object.keys(cur[kind]))if(!o[kind][id])DB.deleted[id]=t;for(const [id,r] of Object.entries(o[kind])){if(JSON.stringify(cur[kind][id])!==JSON.stringify(r)){r.u=t;delete DB.deleted[id]}}}
  DB.tasks=o.tasks;DB.areas=o.areas;DB.tags=o.tags}
let txDepth=0;
/* run fn as one undoable change; every record it touched gets a new change time */
function mutate(label,fn,opt={}){
  if(txDepth){fn();return true}
  const before=snap();txDepth++;let ok=true;
  try{fn()}catch(e){ok=false;console.error(e);try{restoreSnap(before)}catch{}toast(T("That couldn't be done: ","无法完成：")+String(e&&e.message||e).slice(0,120))}finally{txDepth--}
  if(!ok){render();return false}
  const after=snap();if(after===before){if(!opt.quiet)render();return false}
  stampChanges(before);
  undoStack.push({label,before,after:snap(),sel:[...UI.sel]});if(undoStack.length>60)undoStack.shift();redoStack.length=0;
  scheduleSave();if(!opt.noRender)render();updateUndoBtns();return true;
}
function stampChanges(before){const o=JSON.parse(before),t=now();
  for(const kind of ["tasks","areas","tags"]){const cur=DB[kind];
    for(const [id,r] of Object.entries(cur)){const p=o[kind][id];if(!p||JSON.stringify(p)!==JSON.stringify(r)){r.u=t;delete DB.deleted[id]}}
    for(const id of Object.keys(o[kind]))if(!cur[id])DB.deleted[id]=t}}
/* QA r2: undo / redo put back only the records the step itself changed. Restoring the whole snapshot also reverted
   what happened outside the step (the other window's edits merged in, repeat copies made at midnight, logging) and,
   with fresh change times, pushed that loss back to the other window. */
function applyStep(target,ref){const o=JSON.parse(target),rf=JSON.parse(ref),t=now();
  for(const kind of ["tasks","areas","tags"]){const ids=new Set([...Object.keys(o[kind]),...Object.keys(rf[kind])]);
    for(const id of ids){const a=o[kind][id],b=rf[kind][id];if(JSON.stringify(a)===JSON.stringify(b))continue;
      if(!a){if(DB[kind][id]){delete DB[kind][id];DB.deleted[id]=t}}else{DB[kind][id]={...a,u:t};delete DB.deleted[id]}}}
  repair(DB)}
function undo(){if(!undoStack.length){toast(T("Nothing to undo","没有可撤销的操作"));return}const e=undoStack.pop();applyStep(e.before,e.after);redoStack.push(e);UI.sel=new Set(e.sel.filter(id=>TK(id)));if(UI.open&&!TK(UI.open))UI.open=null;scheduleSave();render();updateUndoBtns();toast(T("Undo ","撤销 ")+e.label)}
function redo(){if(!redoStack.length){toast(T("Nothing to redo","没有可重做的操作"));return}const e=redoStack.pop();applyStep(e.after,e.before);undoStack.push(e);scheduleSave();render();updateUndoBtns();toast(T("Redo ","重做 ")+e.label)}
function updateUndoBtns(){const u=$("undoBtn"),r=$("redoBtn");if(u)u.disabled=!undoStack.length;if(r)r.disabled=!redoStack.length}

/* ---------- creating and changing records ---------- */
function minIdx(list){return list.length?Math.min(...list.map(t=>t.idx))-1:0}
function maxIdx(list){return list.length?Math.max(...list.map(t=>t.idx))+1:0}
function newTask(o={}){const t=cleanTask({id:uid(),type:"todo",title:"",notes:"",status:"open",start:"inbox",created:now(),u:now(),idx:0,tidx:0,...o});DB.tasks[t.id]=t;return t}
function newTag(title,parent){const g={id:uid(),title:str(title,200).trim()||"Tag",parent:parent||null,key:"",idx:maxIdx(tagsSorted()),u:now()};DB.tags[g.id]=g;return g}
function ensureTag(title){const ex=tagByTitle(title);if(ex)return ex;const parts=String(title).split(/\s*(?:›|>|\/)\s*/).filter(Boolean);if(parts.length>1){let p=null;for(const part of parts){let g=Object.values(DB.tags).find(x=>x.title.toLowerCase()===part.toLowerCase()&&x.parent===(p?p.id:null));if(!g)g=newTag(part,p?p.id:null);p=g}return p}return newTag(title)}
/* When: today / evening / date / someday / anytime / clear(back to Anytime, or Inbox for inbox items) */
function setWhen(t,kind,date){
  if(!t||t.type==="heading")return;
  const td=today();
  if(kind==="today"){t.date=td;t.evening=false;if(t.start!=="anytime")t.start="anytime";t.tidx=-now()/1e3}
  else if(kind==="evening"){t.date=td;t.evening=true;if(t.start!=="anytime")t.start="anytime"}
  else if(kind==="date"&&okDate(date)){if(date<=td){t.date=td;t.evening=false}else{t.date=date;t.evening=false}if(t.start==="inbox"||t.start==="someday")t.start="anytime"}
  else if(kind==="someday"){t.date=null;t.evening=false;t.start="someday"}
  else if(kind==="anytime"){t.date=null;t.evening=false;t.start="anytime"}
  else if(kind==="clear"){t.date=null;t.evening=false;if(t.start==="someday")t.start="anytime";if(t.start==="inbox"&&(t.project||t.area))t.start="anytime"}
  if(t.rep&&(kind==="date"||kind==="today")&&okDate(t.date))t.rep.next=t.date;
}
function moveTo(t,dest){ /* dest: {inbox:true} | {project,heading} | {area} | {none:true} */
  if(!t||t.type==="heading")return;
  if(dest.inbox){if(t.type==="project")return;t.project=null;t.heading=null;t.area=null;t.start="inbox";t.date=null;t.evening=false}
  else if(dest.project){if(t.type==="project")return;const p=TK(dest.project);if(!p||p.type!=="project")return;t.project=p.id;t.area=null;t.heading=dest.heading&&TK(dest.heading)?.project===p.id?dest.heading:null;if(t.start==="inbox")t.start="anytime"}
  else if(dest.area){t.project=null;t.heading=null;t.area=AR(dest.area)?dest.area:null;if(t.start==="inbox")t.start="anytime"}
  else if(dest.none){t.project=null;t.heading=null;t.area=null;if(t.start==="inbox")t.start="anytime"}
}
function complete(t,status){ /* status "done" | "canceled" | "open" */
  if(!t||t.type==="heading")return;
  if(t.rep&&status!=="open"){ /* checking a template completes the next copy early */
    const inst=makeInstance(t,t.rep.next||today());if(inst){inst.status=status;inst.stop=now();inst.tdate=today();afterComplete(inst)}return}
  if(status==="open"){t.status="open";t.stop=null;t.logged=false;t.tdate=null;return}
  t.status=status;t.stop=now();t.logged=false;t.tdate=inTodayList({...t,status:"open"})?today():null;
  if(t.type==="project"){for(const c of children(t.id))if(c.type==="todo"&&c.status==="open"&&!c.trashed){c.status=status;c.stop=now();c.logged=false}}
  afterComplete(t);
}
function afterComplete(t){
  if(t.tpl){const tp=TK(t.tpl);if(tp&&tp.rep&&tp.rep.mode==="after"&&!tp.rep.paused){tp.rep.next=addInterval(today(),tp.rep)}}
  if(DB.settings.logMode==="immediately")UI.pendingLog.add(t.id);
}
function logCompleted(ids){let n=0;for(const t of allTasks()){if(ids&&!ids.includes(t.id))continue;if(t.status!=="open"&&!t.logged&&!t.trashed&&t.type!=="heading"){if(t.type==="todo"&&t.project){const p=TK(t.project);if(p&&p.status==="open"&&ids)continue}t.logged=true;n++}}
  /* finished projects take their to-dos and headings with them */
  for(const t of allTasks())if(t.project&&!t.logged){const p=TK(t.project);if(p&&p.logged&&(t.status!=="open"||t.type==="heading")){t.logged=true}}
  return n}
function trashItems(ids){for(const id of ids){const t=TK(id);if(!t)continue;t.trashed=true;/* QA r2: deleting the open copy of an after-completion repeat used to stop the repeat for good; it now schedules the next copy as completing would */if(t.tpl&&t.status==="open"){const tp=TK(t.tpl);if(tp&&tp.rep&&tp.rep.mode==="after"&&!tp.rep.next&&!allTasks().some(x=>x.tpl===tp.id&&x.id!==t.id&&x.status==="open"&&!x.trashed))tp.rep.next=addInterval(today(),tp.rep)}if(t.type==="project"||t.type==="heading")for(const c of allTasks())if((t.type==="project"?c.project===t.id:c.heading===t.id)&&c.type!=="project"){if(t.type==="heading"){c.heading=null}else c.trashed=true}}}
function restoreItems(ids){for(const id of ids){const t=TK(id);if(!t)continue;t.trashed=false;if(t.project&&TK(t.project)?.trashed)t.project=null,t.heading=null;if(t.type==="project")for(const c of children(t.id))c.trashed=false}}
function emptyTrash(){const ids=allTasks().filter(t=>t.trashed).map(t=>t.id);for(const id of ids){delete DB.tasks[id]}for(const t of allTasks()){if(t.project&&!DB.tasks[t.project])t.project=null;if(t.heading&&!DB.tasks[t.heading])t.heading=null}return ids.length}
function duplicate(t){const c=newTask({...JSON.parse(JSON.stringify(t)),id:uid(),created:now(),idx:t.idx+0.5,tidx:t.tidx+0.01,cl:t.cl.map(x=>({...x,id:uid()})),rep:t.rep?{...t.rep}:null});
  if(t.type==="project"){const map={};for(const h of headingsOf(t.id)){const nh=newTask({...JSON.parse(JSON.stringify(h)),id:uid(),project:c.id});map[h.id]=nh.id}
    for(const k of children(t.id).filter(x=>x.type==="todo"&&!x.trashed&&!x.logged))newTask({...JSON.parse(JSON.stringify(k)),id:uid(),project:c.id,heading:k.heading?map[k.heading]||null:null,cl:k.cl.map(x=>({...x,id:uid()}))})}
  return c}
function convertHeadingToProject(hid){const h=TK(hid);if(!h||h.type!=="heading")return null;const pp=TK(h.project);const p=newTask({type:"project",title:h.title,start:pp?.start==="someday"?"someday":"anytime",area:pp?.area||null,idx:maxIdx(openProjects())});
  for(const c of children(pp.id))if(c.heading===hid){c.project=p.id;c.heading=null}delete DB.tasks[hid];return p}
function convertToProject(tid){const t=TK(tid);if(!t||t.type!=="todo")return null;const p=newTask({type:"project",title:t.title,notes:t.notes,start:t.start==="inbox"?"anytime":t.start,date:t.date,deadline:t.deadline,tags:t.tags,area:t.project?TK(t.project)?.area||null:t.area,idx:maxIdx(openProjects())});
  t.cl.forEach((c,i)=>{if(c.t.trim())newTask({title:c.t,status:c.d===1?"done":c.d===2?"canceled":"open",stop:c.d?now():null,project:p.id,start:"anytime",idx:i})});delete DB.tasks[tid];return p}

/* ---------- repeating to-dos ---------- */
function addInterval(d,r){const n=r.every||1;return r.unit==="day"?addDays(d,n):r.unit==="week"?addDays(d,7*n):r.unit==="month"?addMonths(d,n):addMonths(d,12*n)}
function weekIndex(d,anchor,ws){const sw=x=>addDays(x,-((dow(x)-ws+7)%7));return Math.round(dayDiff(sw(anchor),sw(d))/7)}
function matchesRule(d,r){
  if(r.unit==="day")return dayDiff(r.anchor,d)%(r.every||1)===0&&d>=r.anchor;
  if(r.unit==="week"){const w=r.wd.length?r.wd:[dow(r.anchor)];if(!w.includes(dow(d)))return false;const k=weekIndex(d,r.anchor,DB.settings.weekStart);return k>=0&&k%(r.every||1)===0}
  if(r.unit==="month"){const md=r.md.length?r.md:[+r.anchor.slice(8)];const mi=(+d.slice(0,4)-+r.anchor.slice(0,4))*12+(+d.slice(5,7)-+r.anchor.slice(5,7));if(mi<0||mi%(r.every||1))return false;const day=+d.slice(8),last=+lastOfMonth(d).slice(8);
    return md.some(x=>x===-1?day===last:x===day||(x>last&&day===last))}
  if(r.unit==="year"){const yi=+d.slice(0,4)-+r.anchor.slice(0,4);if(yi<0||yi%(r.every||1))return false;const am=r.anchor.slice(5,7),ad=+r.anchor.slice(8);if(d.slice(5,7)!==am)return false;const last=+lastOfMonth(d).slice(8);return +d.slice(8)===Math.min(ad,last)}
  return false;
}
function nextOcc(from,r,inclusive){let d=inclusive?from:addDays(from,1);if(d<r.anchor)d=r.anchor;for(let i=0;i<4000;i++){if(matchesRule(d,r))return(r.end&&d>r.end)?null:d;d=addDays(d,1)}return null}
function makeInstance(tp,occ){
  const r=tp.rep;const start=r.dl?addDays(occ,-r.early):occ;const td=today();
  const ex=allTasks().find(t=>t.tpl===tp.id&&t.occ===occ&&!t.trashed);if(ex)return ex;
  const inst=newTask({title:tp.title,notes:tp.notes,tags:tp.tags.slice(),cl:tp.cl.map(c=>({id:uid(),t:c.t,d:0})),project:tp.project,heading:tp.heading,area:tp.area,
    start:"anytime",date:start<td?td:start,evening:tp.evening,deadline:r.dl?occ:null,reminder:tp.reminder,tpl:tp.id,occ,idx:tp.idx+0.001,tidx:-now()/1e3});
  if(r.mode==="sched")r.next=nextOcc(occ,r);else r.next=null;
  return inst;
}
/* make the copies that are due; one copy per template, the latest one if several were missed */
function runRepeats(){
  const td=today();let made=0;
  for(const tp of allTasks()){
    const r=tp.rep;if(!r||r.paused||tp.trashed||tp.status!=="open"||tp.type==="heading")continue;
    if(r.mode==="sched"){
      if(!r.next)r.next=nextOcc(r.anchor,r,true);
      let occ=null,guard=0;while(r.next&&addDays(r.next,-(r.dl?r.early:0))<=td&&guard++<5000){occ=r.next;const n=nextOcc(r.next,r);if(!n||addDays(n,-(r.dl?r.early:0))>td)break;r.next=n}
      if(occ){makeInstance(tp,occ);made++}
    }else{
      const open=allTasks().some(t=>t.tpl===tp.id&&t.status==="open"&&!t.trashed);
      if(!r.next&&!open&&!allTasks().some(t=>t.tpl===tp.id))r.next=r.anchor;
      if(r.next&&addDays(r.next,-(r.dl?r.early:0))<=td&&!open){makeInstance(tp,r.next);made++}
    }
  }
  return made;
}
function ruleText(r){if(!r)return"";const n=r.every||1;
  const u={day:[T("day","天"),T("days","天")],week:[T("week","周"),T("weeks","周")],month:[T("month","个月"),T("months","个月")],year:[T("year","年"),T("years","年")]}[r.unit];
  if(r.mode==="after")return ZH()?`完成后 ${n} ${u[0]}`:`${n} ${n===1?u[0]:u[1]} after completion`;
  let s=ZH()?(n===1?{day:"每天",week:"每周",month:"每月",year:"每年"}[r.unit]:`每 ${n} ${u[0]}`):(n===1?{day:"Every day",week:"Every week",month:"Every month",year:"Every year"}[r.unit]:`Every ${n} ${u[1]}`);
  if(r.unit==="week"&&r.wd.length)s+=ZH()?"的"+r.wd.map(w=>"周"+WDS_ZH[w]).join("、"):" on "+r.wd.map(w=>WDS_EN[w]).join(", ");
  if(r.unit==="month"&&r.md.length)s+=ZH()?"的"+r.md.map(d=>d===-1?"最后一天":d+"日").join("、"):" on the "+r.md.map(d=>d===-1?"last day":d+(d%10===1&&d!==11?"st":d%10===2&&d!==12?"nd":d%10===3&&d!==13?"rd":"th")).join(", ");
  if(r.unit==="year")s+=ZH()?` ${+r.anchor.slice(5,7)}月${+r.anchor.slice(8)}日`:` on ${MON_EN[+r.anchor.slice(5,7)-1].slice(0,3)} ${+r.anchor.slice(8)}`;
  return s}
