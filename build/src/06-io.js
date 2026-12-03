/* ===================== import and export ===================== */
const SQLJS_VER="1.10.3", SQLJS_BASE=`https://cdnjs.cloudflare.com/ajax/libs/sql.js/${SQLJS_VER}/`;
let SQLmod=null,sqlNote="";
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement("script");s.src=src;s.async=true;s.onload=()=>res();s.onerror=()=>rej(new Error("load "+src));document.head.append(s)})}
function withTimeout(p,ms,what){return Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error(what+" timed out")),ms))])}
/* sql.js: the WebAssembly build first; if the page may not fetch the .wasm, the plain-JavaScript build */
async function getSQL(){
  if(SQLmod)return SQLmod;
  try{if(typeof WebAssembly!=="object")throw new Error("no WebAssembly");
    /* fetch the .wasm ourselves first: where the page may not fetch, this fails at once instead of hanging */
    const bin=await withTimeout(fetch(SQLJS_BASE+"sql-wasm.wasm").then(r=>{if(!r.ok)throw new Error("HTTP "+r.status);return r.arrayBuffer()}),15000,"wasm download");
    await withTimeout(loadScript(SQLJS_BASE+"sql-wasm.js"),20000,"sql-wasm.js");const init=window.initSqlJs;SQLmod=await withTimeout(init({wasmBinary:bin}),15000,"wasm");sqlNote="wasm";return SQLmod}
  catch(e){sqlNote="asm ("+String(e&&e.message||e).slice(0,80)+")";try{delete window.initSqlJs}catch{window.initSqlJs=undefined}}
  try{await withTimeout(loadScript(SQLJS_BASE+"sql-asm-memory-growth.js"),40000,"sql-asm.js");SQLmod=await withTimeout(window.initSqlJs(),40000,"asm");return SQLmod}
  catch(e){console.info("sql.js could not load:",e&&e.message);throw new Error(T("The database reader couldn’t be loaded (it comes from cdnjs.cloudflare.com). Check the internet connection and try again. Or, in Things, select the to-dos (⌘A), copy them (⌘C) and paste them in the box under “Other ways in”.","读取数据库的组件加载失败（它来自 cdnjs.cloudflare.com）。请检查网络后重试。也可以在 Things 里全选待办（⌘A）、复制（⌘C），粘贴到下面“其他导入方式”的框里。"))}}
/* Things stores dates as year<<16 | month<<12 | day<<7 (newer) or as seconds (older) */
function thingsDate(v){if(v==null||v==="")return null;const n=Number(v);if(!Number.isFinite(n)||n<=0)return null;
  if(n<4294967296&&n>=(1970<<16)){const y=(n>>16)&0x7ff,m=(n>>12)&0xf,d=(n>>7)&0x1f;const s=`${y}-${pad(m)}-${pad(d)}`;if(okDate(s))return s}
  const ms=n>978307200?n*1000:(n+978307200)*1000;const s=fmtD(new Date(ms));return okDate(s)?s:null}
function thingsTime(v){const n=Number(v);if(!Number.isFinite(n)||n<=0)return null;const h=(n>>>26)&0x1f,m=(n>>>20)&0x3f;return h<24&&m<60?pad(h)+":"+pad(m):null}
function unixMs(v){const n=Number(v);if(!Number.isFinite(n)||n<=0)return null;const ms=n<1e11?(n>978307200?n*1000:(n+978307200)*1000):n;return ms>0&&ms<9e15?Math.round(ms):null}
/* repeat rules: Things keeps a property list (binary or XML) */
function parseBplist(u8){
  const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);const n=u8.length;if(n<40)throw new Error("short");
  const offSize=u8[n-26],refSize=u8[n-25];const num=Number(dv.getBigUint64(n-24)),top=Number(dv.getBigUint64(n-16)),tbl=Number(dv.getBigUint64(n-8));
  if(num>100000||tbl>=n)throw new Error("bad trailer");
  const rd=(o,sz)=>{let v=0;for(let i=0;i<sz;i++)v=v*256+u8[o+i];return v};
  const offs=[];for(let i=0;i<num;i++)offs.push(rd(tbl+i*offSize,offSize));
  let depth=0;
  const obj=i=>{if(++depth>200)throw new Error("deep");try{const o=offs[i];if(o==null||o>=n)throw new Error("ref");const m=u8[o],t=m>>4,l=m&15;
    const len=()=>{if(l!==15)return[l,o+1];const im=u8[o+1]&15,sz=1<<im;return[rd(o+2,sz),o+2+sz]};
    if(t===0)return m===8?false:m===9?true:null;
    if(t===1){const sz=1<<l;if(sz===8)return Number(dv.getBigInt64(o+1));return rd(o+1,sz)}
    if(t===2)return l===3?dv.getFloat64(o+1):dv.getFloat32(o+1);
    if(t===3)return dv.getFloat64(o+1);
    if(t===5){const [c,s]=len();return String.fromCharCode(...u8.subarray(s,s+c))}
    if(t===6){const [c,s]=len();let r="";for(let k=0;k<c;k++)r+=String.fromCharCode(dv.getUint16(s+k*2));return r}
    if(t===10){const [c,s]=len();const a=[];for(let k=0;k<Math.min(c,1000);k++)a.push(obj(rd(s+k*refSize,refSize)));return a}
    if(t===13){const [c,s]=len();const d={};for(let k=0;k<Math.min(c,1000);k++){const key=obj(rd(s+k*refSize,refSize));d[String(key)]=obj(rd(s+(c+k)*refSize,refSize))}return d}
    return null}finally{depth--}};
  return obj(top)}
function parseXmlPlist(s){const doc=new DOMParser().parseFromString(s,"application/xml");const walk=el=>{if(!el)return null;const t=el.tagName;
  if(t==="dict"){const o={};const ch=[...el.children];for(let i=0;i<ch.length-1;i+=2)o[ch[i].textContent]=walk(ch[i+1]);return o}if(t==="array")return[...el.children].map(walk);if(t==="integer"||t==="real")return Number(el.textContent);if(t==="string")return el.textContent;if(t==="true")return true;if(t==="false")return false;return null};
  return walk(doc.querySelector("plist > *"))}
function thingsRule(blob,nextV){
  let p=null;try{if(blob instanceof Uint8Array){if(String.fromCharCode(...blob.subarray(0,8))==="bplist00")p=parseBplist(blob);else p=parseXmlPlist(new TextDecoder().decode(blob))}else if(typeof blob==="string")p=parseXmlPlist(blob)}catch{p=null}
  if(!p||typeof p!=="object")return{mode:"after",unit:"week",every:1,approx:true};
  const fu=Number(p.fu),fa=Number(p.fa)||1,tp=Number(p.tp);const unit=fu===16?"day":fu===256||fu===8192||fu===4096?"week":fu===8?"month":fu===4?"year":"week";
  const r={mode:tp===1?"after":"sched",unit,every:clamp(fa,1,999),wd:[],md:[]};
  if(Array.isArray(p.of))for(const o of p.of){if(o&&o.wd!=null)r.wd.push((Number(o.wd)+6)%7);if(o&&o.dy!=null)r.md.push(Number(o.dy)===-1?-1:clamp(Number(o.dy),1,31))}
  const sr=thingsDate(p.sr);if(sr)r.anchor=sr;const ed=thingsDate(p.ed);if(ed&&ed<"4000-01-01")r.end=ed;
  if(p.dl!=null&&Number(p.dl)!==0){r.dl=true;r.early=clamp(Math.abs(Number(p.dl))||0,0,365)}
  const nx=thingsDate(nextV);if(nx)r.next=nx;return r}
async function importThingsSqlite(file){
  const SQL=await getSQL();const buf=new Uint8Array(await file.arrayBuffer());
  let db;try{db=new SQL.Database(buf)}catch(e){throw new Error(T("This file isn't a database Things wrote.","这个文件不是 Things 写的数据库。"))}
  try{
    const cols=tb=>{try{const r=db.exec(`PRAGMA table_info("${tb}")`);return new Set((r[0]?.values||[]).map(x=>String(x[1])))}catch{return new Set()}};
    const tc=cols("TMTask");if(!tc.has("uuid")||!tc.has("type"))throw new Error(T("No Things to-dos table (TMTask) found in this file.","这个文件里没有 Things 的待办表（TMTask）。"));
    const pick=(set,names)=>names.filter(n=>set.has(n));
    const want=["uuid","type","title","notes","status","trashed","start","startDate","startBucket","deadline","reminderTime","todayIndex","index","project","heading","actionGroup","area","creationDate","stopDate","userModificationDate","rt1_recurrenceRule","rt1_repeatingTemplate","rt1_nextInstanceStartDate","rt1_instanceCreationStartDate"];
    const sel=pick(tc,want);const rows=q(db,`SELECT ${sel.map(c=>`"${c}"`).join(",")} FROM TMTask`);
    const ac=cols("TMArea"),areas=ac.has("uuid")?q(db,`SELECT ${pick(ac,["uuid","title","index"]).map(c=>`"${c}"`).join(",")} FROM TMArea`):[];
    const gc=cols("TMTag"),tags=gc.has("uuid")?q(db,`SELECT ${pick(gc,["uuid","title","shortcut","parent","index"]).map(c=>`"${c}"`).join(",")} FROM TMTag`):[];
    const ttc=cols("TMTaskTag"),tt=ttc.has("tasks")?q(db,`SELECT tasks,tags FROM TMTaskTag`):[];
    const atc=cols("TMAreaTag"),at=atc.has("areas")?q(db,`SELECT areas,tags FROM TMAreaTag`):[];
    const cc=cols("TMChecklistItem"),cl=cc.has("uuid")?q(db,`SELECT ${pick(cc,["uuid","title","status","task","index"]).map(c=>`"${c}"`).join(",")} FROM TMChecklistItem`):[];
    return fromThingsRows({rows,areas,tags,tt,at,cl})}
  finally{try{db.close()}catch{}}}
function q(db,sql){const r=db.exec(sql);if(!r.length)return[];const c=r[0].columns;return r[0].values.slice(0,200000).map(v=>Object.fromEntries(c.map((k,i)=>[k,v[i]])))}
/* rows from the database become clean records; every id is replaced, every field checked by type */
function fromThingsRows({rows,areas,tags,tt,at,cl}){
  const td=today();const map=new Map();const nid=x=>{const k=String(x??"");if(!k)return null;if(!map.has(k))map.set(k,uid());return map.get(k)};
  const out={tasks:{},areas:{},tags:{}};const s=(x,m)=>str(x==null?"":typeof x==="string"?x:String(x),m);
  for(const a of areas){const id=nid(a.uuid);out.areas[id]={id,title:s(a.title,400),idx:Number(a.index)||0,tags:[],col:false,u:now()}}
  for(const g of tags){const id=nid(g.uuid);out.tags[id]={id,title:s(g.title,200).replace(/[\r\n]/g," ")||"Tag",parent:g.parent?nid(g.parent):null,key:typeof g.shortcut==="string"&&/^[a-z0-9]$/i.test(g.shortcut)?g.shortcut.toLowerCase():"",idx:Number(g.index)||0,u:now()}}
  for(const g of Object.values(out.tags))if(g.parent&&!out.tags[g.parent])g.parent=null;
  const notesText=x=>{let v=s(x,100000);if(/^<note[\s>]/.test(v)){try{v=new DOMParser().parseFromString(v,"application/xml").documentElement.textContent||""}catch{v=v.replace(/<[^>]*>/g,"")}}return v.replace(/​/g,"")};
  for(const r of rows){const type=+r.type===1?"project":+r.type===2?"heading":"todo";const id=nid(r.uuid);
    const st=+r.status===3?"done":+r.status===2?"canceled":"open";const start=+r.start===0?"inbox":+r.start===2?"someday":"anytime";
    let date=thingsDate(r.startDate);const o={id,type,title:s(r.title,4000).replace(/[\r\n]+/g," "),notes:notesText(r.notes),status:st,trashed:!!+r.trashed,start,date:null,evening:false,deadline:thingsDate(r.deadline),reminder:thingsTime(r.reminderTime),tags:[],cl:[],
      project:r.project?nid(r.project):null,heading:(r.heading||r.actionGroup)?nid(r.heading||r.actionGroup):null,area:r.area?nid(r.area):null,idx:Number(r.index)||0,tidx:Number(r.todayIndex)||0,created:unixMs(r.creationDate)||now(),u:unixMs(r.userModificationDate)||now(),stop:st!=="open"?(unixMs(r.stopDate)||now()):null,logged:st!=="open",rep:null,tpl:r.rt1_repeatingTemplate?nid(r.rt1_repeatingTemplate):null,occ:null,col:false,arch:false};
    if(date){if(start==="someday"&&date>td){o.start="anytime";o.date=date}else if(start==="someday"&&date<=td){o.start="anytime";o.date=td}else{o.date=date>td?date:td}if(r.startBucket!=null&&+r.startBucket===1&&o.date===td)o.evening=true}
    if(type==="heading"&&o.status!=="open")o.arch=true;
    if(r.rt1_recurrenceRule!=null&&r.rt1_recurrenceRule!==""){const rr=thingsRule(r.rt1_recurrenceRule,r.rt1_nextInstanceStartDate);const anchor=rr.anchor||date||td;o.rep={...rr,anchor};o.date=null;o.evening=false;if(o.start==="inbox")o.start="anytime"}
    out.tasks[id]=o}
  for(const x of tt){const t=out.tasks[map.get(String(x.tasks))],g=map.get(String(x.tags));if(t&&g&&out.tags[g]&&!t.tags.includes(g))t.tags.push(g)}
  for(const x of at){const a=out.areas[map.get(String(x.areas))],g=map.get(String(x.tags));if(a&&g&&out.tags[g])a.tags.push(g)}
  const byTask=new Map();for(const c of cl){const t=out.tasks[map.get(String(c.task))];if(!t)continue;if(!byTask.has(t.id))byTask.set(t.id,[]);byTask.get(t.id).push(c)}
  for(const [tid,list] of byTask){list.sort((a,b)=>(Number(a.index)||0)-(Number(b.index)||0));out.tasks[tid].cl=list.slice(0,500).map(c=>({id:uid(),t:s(c.title,2000),d:+c.status===3?1:+c.status===2?2:0}))}
  return out}
/* ---------- Things JSON (things:///json / add-json) ---------- */
function decodeThingsJSONInput(text){text=String(text||"").trim();
  const m=text.match(/^things:\/\/\/(?:add-)?json\?(.*)$/i);if(m){const p=new URLSearchParams(m[1]);text=p.get("data")||"";}
  return JSON.parse(text)}
function fromThingsJSON(arr){
  if(arr&&!Array.isArray(arr)&&Array.isArray(arr.items))arr=arr.items;if(!Array.isArray(arr))throw new Error(T("Things JSON is a list of items.","Things JSON 应该是一个项目数组。"));
  const out={tasks:{},areas:{},tags:{}};const td=today();let n=0;
  const tagId=name=>{name=str(name,200).trim();if(!name)return null;let g=Object.values(out.tags).find(x=>x.title.toLowerCase()===name.toLowerCase());if(!g){g={id:uid(),title:name,parent:null,key:"",idx:Object.keys(out.tags).length,u:now()};out.tags[g.id]=g}return g.id};
  const areaId=name=>{name=str(name,400).trim();if(!name)return null;let a=Object.values(out.areas).find(x=>x.title===name);if(!a){a={id:uid(),title:name,idx:Object.keys(out.areas).length,tags:[],col:false,u:now()};out.areas[a.id]=a}return a.id};
  const when=(o,w)=>{if(typeof w!=="string"||!w)return;let [d,tm]=w.split("@");d=d.trim().toLowerCase();if(tm&&/^\d{1,2}:\d{2}$/.test(tm.trim())){const [h,mi]=tm.trim().split(":").map(Number);if(h<24&&mi<60)o.reminder=pad(h)+":"+pad(mi)}
    const r=d==="evening"?{kind:"evening"}:parseWhen(d);if(!r)return;if(r.kind==="today")o.date=td,o.start="anytime";else if(r.kind==="evening")o.date=td,o.evening=true,o.start="anytime";else if(r.kind==="someday")o.start="someday";else if(r.kind==="anytime")o.start="anytime";else if(r.kind==="date"){o.date=r.date<td?td:r.date;o.start="anytime"}};
  const dl=v=>{if(typeof v!=="string")return null;const r=parseWhen(v);return r&&r.date?r.date:okDate(v)?v:null};
  const dateMs=v=>{if(typeof v!=="string")return null;const t=Date.parse(v);return Number.isFinite(t)?t:null};
  const todo=(a,extra,i)=>{a=a&&typeof a==="object"?a:{};const o={id:uid(),type:"todo",title:str(a.title,4000).replace(/[\r\n]+/g," "),notes:str(a.notes,100000),status:a.canceled===true?"canceled":a.completed===true?"done":"open",start:"inbox",date:null,evening:false,deadline:dl(a.deadline),reminder:null,tags:[],cl:[],project:null,heading:null,area:null,idx:i,tidx:i,created:dateMs(a["creation-date"])||now(),u:now(),stop:null,logged:false,...extra};
    when(o,a.when);if(Array.isArray(a.tags))o.tags=[...new Set(a.tags.map(tagId).filter(Boolean))];
    if(Array.isArray(a["checklist-items"]))o.cl=a["checklist-items"].slice(0,500).map(c=>{const ca=c&&c.attributes||c||{};return{id:uid(),t:str(ca.title,2000),d:ca.canceled===true?2:ca.completed===true?1:0}});
    if(o.status!=="open"){o.stop=dateMs(a["completion-date"])||now();o.logged=true}
    if((o.project||o.area)&&o.start==="inbox")o.start="anytime";n++;return o};
  const projects={};
  arr.slice(0,500000).forEach((it,i)=>{if(!it||typeof it!=="object")return;const a=it.attributes||{};
    if(it.type==="project"){const p=todo(a,{type:"project",area:a.area?areaId(a.area):null},i);p.cl=[];if(p.start==="inbox")p.start="anytime";out.tasks[p.id]=p;projects[p.title]=p.id;
      let h=null,k=0;for(const c of Array.isArray(a.items)?a.items.slice(0,5000):[]){if(!c||typeof c!=="object")continue;const ca=c.attributes||{};
        if(c.type==="heading"){h={id:uid(),type:"heading",title:str(ca.title,400),notes:"",status:ca.archived===true?"done":"open",start:"anytime",date:null,project:p.id,idx:k++,tidx:0,tags:[],cl:[],created:now(),u:now(),arch:ca.archived===true};out.tasks[h.id]=h}
        else if(c.type==="to-do"){const t=todo(ca,{project:p.id,heading:h?h.id:null,start:"anytime"},k++);if(!ca.when)t.start=p.start==="someday"?"anytime":"anytime";out.tasks[t.id]=t}}}
    else if(it.type==="to-do"){const t=todo(a,{},i);const list=typeof a.list==="string"?a.list:"";if(list){const pid=projects[list]||Object.values(out.tasks).find(x=>x.type==="project"&&x.title===list)?.id;if(pid){t.project=pid;if(t.start==="inbox")t.start="anytime";const hn=typeof a.heading==="string"?a.heading:"";if(hn){const hh=Object.values(out.tasks).find(x=>x.type==="heading"&&x.project===pid&&x.title===hn);if(hh)t.heading=hh.id}}else{t.area=areaId(list);if(t.start==="inbox")t.start="anytime"}}out.tasks[t.id]=t}});
  return out}
function toThingsJSON(opt={}){
  const inc=t=>!t.trashed&&(opt.all||!t.logged)&&(!t.rep||!allTasks().some(x=>x.tpl===t.id&&x.status==="open"&&!x.trashed)); /* QA r2: a repeating to-do with no open copy was dropped; the dialog promises it comes in as a plain to-do */
  const whenOf=t=>{const td=today();if(t.rep)return t.rep.next&&t.rep.next>td?t.rep.next:t.rep.next?"today":undefined;if(t.date&&t.date<=td)return(t.evening?"evening":"today")+(t.reminder?"@"+t.reminder:""); /* QA r1: Things reads today@18:30 too */if(t.date)return t.date+(t.reminder?"@"+t.reminder:"");if(t.start==="someday")return"someday";if(t.start==="anytime"&&!t.project&&!t.area)return"anytime";return undefined};
  const attrs=t=>{const a={title:t.title};if(t.notes)a.notes=t.notes.slice(0,10000);const w=whenOf(t);if(w)a.when=w;if(t.deadline)a.deadline=t.deadline;if(t.tags.length)a.tags=t.tags.map(g=>TG(g)?.title).filter(Boolean);
    if(t.cl&&t.cl.length)a["checklist-items"]=t.cl.slice(0,100).map(c=>({type:"checklist-item",attributes:{title:c.t,...(c.d===1?{completed:true}:c.d===2?{canceled:true}:{})}}));
    if(t.status==="done")a.completed=true;if(t.status==="canceled")a.canceled=true;a["creation-date"]=new Date(t.created).toISOString();if(t.stop)a["completion-date"]=new Date(t.stop).toISOString();return a};
  const out=[];
  for(const p of projects().filter(inc).sort(byIdx)){const a=attrs(p);if(p.area&&AR(p.area))a.area=AR(p.area).title;const items=[];
    for(const t of children(p.id).filter(t=>t.type==="todo"&&inc(t)&&!t.heading).sort(byIdx))items.push({type:"to-do",attributes:attrs(t)});
    for(const h of headingsOf(p.id)){items.push({type:"heading",attributes:{title:h.title,...(h.arch?{archived:true}:{})}});for(const t of children(p.id).filter(t=>t.type==="todo"&&inc(t)&&t.heading===h.id).sort(byIdx))items.push({type:"to-do",attributes:attrs(t)})}
    a.items=items;out.push({type:"project",attributes:a})}
  for(const t of allTasks().filter(t=>t.type==="todo"&&inc(t)&&!t.project).sort(byIdx)){const a=attrs(t);if(t.area&&AR(t.area))a.list=AR(t.area).title;out.push({type:"to-do",attributes:a})}
  return out}
/* ---------- plain text, Reminders, Todoist ---------- */
function parsePlainList(text){const out=[];let cur=null;
  for(const raw of String(text).replace(/\r/g,"").split("\n").slice(0,20000)){if(!raw.trim())continue;const ind=raw.match(/^[\t ]*/)[0].replace(/\t/g,"    ").length;
    let line=raw.trim();let done=false;let m;
    if((m=line.match(/^[-*+•◦▪]\s*\[( |x|X)\]\s*(.*)$/))){done=m[1]!==" ";line=m[2]}else if((m=line.match(/^[☐☑✓✔☒]\s*(.*)$/u))){done=/[☑✓✔]/u.test(line[0]);line=m[1]}else if((m=line.match(/^(?:[-*+•◦▪]|\d+[.)])\s+(.*)$/)))line=m[1];
    line=line.slice(0,4000);if(!line)continue;
    if(ind>0&&cur){cur.cl.push({t:line,d:done});continue}
    cur={title:line,notes:"",cl:[],done};out.push(cur)}
  return out}
function parseCSV(text){const rows=[];let row=[],f="",q=false;text=String(text).replace(/^﻿/,"");for(let i=0;i<text.length;i++){const c=text[i];if(q){if(c==='"'){if(text[i+1]==='"'){f+='"';i++}else q=false}else f+=c}else if(c==='"')q=true;else if(c===","){row.push(f);f=""}else if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;row.push(f);rows.push(row);row=[];f="";if(rows.length>50000)break}else f+=c}if(f||row.length){row.push(f);rows.push(row)}return rows}
function fromTodoistCSV(text,name){const rows=parseCSV(text);if(!rows.length)throw new Error(T("The CSV file is empty.","CSV 文件是空的。"));const head=rows[0].map(h=>h.trim().toUpperCase());const ix=k=>head.indexOf(k);
  if(ix("TYPE")<0||ix("CONTENT")<0)throw new Error(T("This doesn't look like a Todoist CSV export (needs TYPE and CONTENT columns).","这看起来不是 Todoist 导出的 CSV（需要 TYPE 和 CONTENT 列）。"));
  const out={tasks:{},areas:{},tags:{}};const p={id:uid(),type:"project",title:str(name||"Todoist",400),notes:"",status:"open",start:"anytime",idx:0,created:now(),u:now(),tags:[],cl:[]};out.tasks[p.id]=p;
  let h=null,last=null,k=0;const tagId=n=>{let g=Object.values(out.tags).find(x=>x.title===n);if(!g){g={id:uid(),title:n,parent:null,key:"",idx:0,u:now()};out.tags[g.id]=g}return g.id};
  for(const r of rows.slice(1)){const type=(r[ix("TYPE")]||"").trim().toLowerCase();let content=str(r[ix("CONTENT")],4000);if(!content&&type!=="note")continue;
    if(type==="section"){h={id:uid(),type:"heading",title:content,project:p.id,idx:k++,status:"open",start:"anytime",created:now(),u:now()};out.tasks[h.id]=h;continue}
    if(type==="note"){if(last)last.notes=(last.notes?last.notes+"\n\n":"")+content;continue}
    if(type!=="task")continue;const indent=+(r[ix("INDENT")]||1);
    const labels=[];content=content.replace(/(^|\s)@([\p{L}\p{N}_-]+)/gu,(m,a,l)=>{labels.push(l);return a}).trim();
    if(indent>1&&last){last.cl.push({id:uid(),t:content,d:0});continue}
    const t={id:uid(),type:"todo",title:content,notes:str(r[ix("DESCRIPTION")],100000),status:"open",start:"anytime",project:p.id,heading:h?h.id:null,idx:k++,created:now(),u:now(),tags:labels.map(tagId),cl:[]};
    const ds=ix("DATE")>=0?(r[ix("DATE")]||"").trim():"";if(ds){const pr=parseWhen(ds.replace(/^every!?\s.*$/i,""))||(okDate(ds.slice(0,10))?{kind:"date",date:ds.slice(0,10)}:null);if(pr&&pr.date){t.date=pr.date<today()?today():pr.date}else if(pr&&pr.kind==="today")t.date=today();if(/^every/i.test(ds))t.notes=(t.notes?t.notes+"\n":"")+"Todoist repeat: "+ds.slice(0,200)}
    const dd=ix("DEADLINE")>=0?(r[ix("DEADLINE")]||"").trim():"";if(okDate(dd.slice(0,10)))t.deadline=dd.slice(0,10);
    out.tasks[t.id]=t;last=t}
  return out}
/* ---------- bring parsed data in ---------- */
function importSummary(data){const ts=Object.values(data.tasks);return{todos:ts.filter(t=>t.type==="todo").length,projects:ts.filter(t=>t.type==="project").length,headings:ts.filter(t=>t.type==="heading").length,areas:Object.keys(data.areas).length,tags:Object.keys(data.tags).length,
  checklist:ts.reduce((a,t)=>a+(t.cl?t.cl.length:0),0),repeating:ts.filter(t=>t.rep).length,logged:ts.filter(t=>t.logged&&!t.trashed).length,trashed:ts.filter(t=>t.trashed).length,open:ts.filter(t=>t.type==="todo"&&t.status==="open"&&!t.trashed).length}}
function mergeImported(data,replace){
  const clean=cleanDB({tasks:data.tasks,areas:data.areas,tags:data.tags,settings:DB.settings});
  mutate(T("Import","导入"),()=>{
    if(replace){for(const id of Object.keys(DB.tasks))delete DB.tasks[id];for(const id of Object.keys(DB.areas))delete DB.areas[id];for(const id of Object.keys(DB.tags))delete DB.tags[id]}
    /* tags with the same name are the same tag */
    const tmap={};const tdepth=g=>{let n=0,x=g;while(x&&x.parent&&n<30){x=clean.tags[x.parent];n++}return n};/* QA r2: parents first, so a child tag matches its existing twin instead of being duplicated */for(const g of Object.values(clean.tags).sort((x,y)=>tdepth(x)-tdepth(y))){const ex=!replace&&(Object.values(DB.tags).find(x=>x.title.toLowerCase()===g.title.toLowerCase()&&(x.parent||null)===(g.parent?(tmap[g.parent]||g.parent):null))||(!g.parent&&Object.values(DB.tags).find(x=>x.title.toLowerCase()===g.title.toLowerCase()))); /* QA r2: Things JSON and CSV tags have no parent: match by name */tmap[g.id]=ex?ex.id:g.id;if(!ex)DB.tags[g.id]={...g}}
    for(const g of Object.values(DB.tags))if(g.parent&&tmap[g.parent])g.parent=tmap[g.parent];
    const amap={};for(const a of Object.values(clean.areas)){const ex=!replace&&Object.values(DB.areas).find(x=>x.title===a.title&&a.title);amap[a.id]=ex?ex.id:a.id;if(!ex)DB.areas[a.id]={...a,tags:a.tags.map(x=>tmap[x]||x),idx:a.idx+(replace?0:maxIdx(areasSorted()))}}
    for(const t of Object.values(clean.tasks)){t.tags=t.tags.map(x=>tmap[x]||x);if(t.area)t.area=amap[t.area]||t.area;DB.tasks[t.id]=t}
    repair(DB);runRepeats()});
}
/* ---------- the import dialog ---------- */
function openImport(tab){
  const path="~/Library/Group Containers/JLMPQHK86H.com.culturedcode.ThingsMac/";
  const body=`<div data-tab="things">
    <p>${esc(T("Things keeps your lists in one database file. Pick it here; it is read on this computer and never uploaded.","Things 把你的列表存在一个数据库文件里。在这里选中它；只在本机读取，不会上传。"))}</p>
    <ol class="steps"><li>${esc(T("Quit Things (Things ▸ Quit Things), so the file is complete.","退出 Things（Things ▸ 退出 Things），保证文件完整。"))}</li>
    <li>${esc(T("Click “Choose main.sqlite…” below. In the file window press ⌘⇧G and paste:","点下面的“选择 main.sqlite…”。在选择文件窗口里按 ⌘⇧G，粘贴："))}<br><code class="uc" data-no-i18n>${esc(path)}</code></li>
    <li>${esc(T("Open the folder that starts with ThingsData-, then “Things Database.thingsdatabase”, and choose main.sqlite.","打开以 ThingsData- 开头的文件夹，再打开“Things Database.thingsdatabase”，选择 main.sqlite。"))}</li>
    <li>${esc(T("If the .thingsdatabase opens as one item, right-click it in Finder ▸ Show Package Contents, or drag main.sqlite here.","如果 .thingsdatabase 显示为一个整体，在访达里右键它 ▸ 显示包内容，或者把 main.sqlite 拖到这里。"))}</li></ol>
    <div class="drop" data-dz>${esc(T("Drop main.sqlite here","把 main.sqlite 拖到这里"))}</div>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="btn pri" data-pick="sqlite">${esc(T("Choose main.sqlite…","选择 main.sqlite…"))}</button><label class="opt" style="padding:0"><input type="checkbox" data-replace> ${esc(T("Replace what's in this app now","替换本应用里现有的内容"))}</label></div>
    <div class="sec">${esc(T("Other ways in","其他导入方式"))}</div>
    <p class="muted">${esc(T("Paste or drop: Things JSON (the things:///json format, or a things:/// link), a plain list (one to-do per line, indented lines become checklist items, “- [x]” is done), a Reminders list, or a Todoist CSV export. A backup from this app restores everything.","粘贴或拖入：Things JSON（things:///json 格式或 things:/// 链接）、纯文本列表（一行一个待办，缩进的行变成检查列表项目，“- [x]” 表示已完成）、提醒事项列表，或 Todoist 导出的 CSV。本应用的备份可以完整恢复。"))}</p>
    <textarea data-paste class="uc" data-no-i18n placeholder="${esc(T("Paste here…","粘贴到这里…"))}"></textarea>
    <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><button class="btn" data-importtext>${esc(T("Import Pasted Text","导入粘贴的内容"))}</button><button class="btn" data-pick="any">${esc(T("Choose a File…","选择文件…"))}</button></div>
    <div data-status style="margin-top:10px"></div></div>`;
  const L=dialog({title:T("Bring your Things data","导入你的 Things 数据"),wide:true,body,buttons:[{label:T("Close","关闭")}],init(el){
    const status=qs("[data-status]",el);const replace=()=>qs("[data-replace]",el).checked;
    const run=async(fn)=>{status.innerHTML=`<p class="dots">${esc(T("Reading","正在读取"))}</p>`;try{const data=await fn();if(!data)return;showImportResult(el,data,replace())}catch(e){status.innerHTML=`<p class="err">${esc(String(e&&e.message||e).slice(0,300))}</p>`}};
    el.addEventListener("click",e=>{const b=e.target.closest("[data-pick]");if(b){pickFile(b.dataset.pick==="sqlite"?".sqlite,.db,application/x-sqlite3,application/vnd.sqlite3":"",f=>run(()=>importAnyFile(f[0])))}
      if(e.target.closest("[data-importtext]")){const v=qs("[data-paste]",el).value;if(!v.trim()){status.innerHTML=`<p class="err">${esc(T("Paste something first.","请先粘贴内容。"))}</p>`;return}run(async()=>importText(v,"pasted"))}});
    const dz=qs("[data-dz]",el);dz.addEventListener("dragover",e=>{e.preventDefault();dz.classList.add("over")});dz.addEventListener("dragleave",()=>dz.classList.remove("over"));dz.addEventListener("drop",e=>{e.preventDefault();e.stopPropagation();dz.classList.remove("over");const f=e.dataTransfer.files[0];if(f)run(()=>importAnyFile(f))});
    UI.importRun=run}});
  if(!DB.settings.bringDone){DB.settings.bringDone=true;DB.settings.u=now();scheduleSave()}
  return L}
function showImportResult(el,data,replace){const s=importSummary(data);const status=qs("[data-status]",el);
  status.innerHTML=`<div class="sec">${esc(T("Found","找到"))}</div><div class="stat">${[[s.todos,T("to-dos","个待办")],[s.projects,T("projects","个项目")],[s.areas,T("areas","个区域")],[s.headings,T("headings","个标题")],[s.tags,T("tags","个标签")],[s.checklist,T("checklist items","个检查列表项目")],[s.repeating,T("repeating","个重复")],[s.logged,T("in the Logbook","个在日志簿")],[s.trashed,T("in the Trash","个在废纸篓")]].map(([n,l])=>`<div><b>${n}</b>${esc(l)}</div>`).join("")}</div>
   ${replace?`<div class="warn">${esc(T("Everything currently in this app will be replaced. You can undo right after.","本应用现有的内容会被替换。导入后可以立即撤销。"))}</div>`:""}<button class="btn pri" data-doimport>${esc(ZH()?`导入 ${s.todos+s.projects} 项`:`Import ${s.todos+s.projects} items`)}</button>`;
  qs("[data-doimport]",status).onclick=()=>{mergeImported(data,replace);closeAllLayers();go({type:s.open&&allTasks().some(t=>inTodayList(t))?"today":"anytime"});toast(ZH()?`已导入 ${s.todos} 个待办、${s.projects} 个项目、${s.areas} 个区域`:`Imported ${s.todos} to-dos, ${s.projects} projects, ${s.areas} areas`,{label:T("Undo","撤销"),fn:undo})}}
async function importAnyFile(f){if(!f)return null;if(f.size>300*1048576)throw new Error(T("That file is larger than 300 MB.","这个文件超过 300 MB。"));
  const head=new Uint8Array(await f.slice(0,16).arrayBuffer());const sig=String.fromCharCode(...head);
  if(sig.startsWith("SQLite format 3")){const r=await importThingsSqlite(f);if(sqlNote&&sqlNote!=="wasm")console.info("sql.js fallback:",sqlNote);return r}
  if(/\.(sqlite|db)$/i.test(f.name))throw new Error(T("This file isn't a SQLite database.","这个文件不是 SQLite 数据库。"));
  if(f.size>60*1048576)throw new Error(T("That text file is too large (over 60 MB).","这个文本文件太大（超过 60 MB）。"));
  const text=await f.text();return importText(text,f.name.replace(/\.[^.]+$/,""))}
function importText(text,name){const t=String(text).trim();
  if(/^\s*[\[{]/.test(t)||/^things:\/\/\//i.test(t)){let j;try{j=decodeThingsJSONInput(t)}catch{throw new Error(T("The JSON couldn't be read.","无法读取这段 JSON。"))}
    if(j&&typeof j==="object"&&!Array.isArray(j)&&j.app==="things-ai-alt"){return{...cleanDB(j.data),backup:true}}
    return fromThingsJSON(j)}
  const first=t.split(/\r?\n/)[0]||"";if(/^"?TYPE"?,/i.test(first))return fromTodoistCSV(t,name);
  if(/[,;\t]/.test(first)&&parseCSV(t).length>1&&parseCSV(t)[0].length>1)return fromGenericCSV(t);
  const items=parsePlainList(t);if(!items.length)throw new Error(T("Nothing to import was found.","没有找到可导入的内容。"));
  const out={tasks:{},areas:{},tags:{}};items.forEach((it,i)=>{const id=uid();out.tasks[id]={id,type:"todo",title:it.title,notes:"",status:it.done?"done":"open",stop:it.done?now():null,logged:it.done,start:"inbox",idx:i,created:now(),u:now(),tags:[],cl:it.cl.map(c=>({id:uid(),t:c.t.slice(0,2000),d:c.d?1:0}))}});return out}
/* any other CSV: map its columns to to-do fields. Header names are matched here; when that is unsure, Claude maps them (the data stays local: only the header row and two sample rows are sent). */
const CSV_FIELDS={title:/^(title|name|task|to-?do|content|subject|标题|名称|任务|待办)/i,notes:/^(notes?|description|details|body|备注|描述)/i,when:/^(when|start|scheduled|date|do date|开始|日期|时间)/i,deadline:/^(deadline|due|due date|截止)/i,tags:/^(tags?|labels?|标签)/i,project:/^(project|list|folder|项目|列表)/i,area:/^(area|category|区域|分类)/i,status:/^(status|done|completed|state|状态|完成)/i,type:/^(type|kind|类型)$/i,heading:/^(heading|section|小标题)$/i,checklist:/^(checklist|subtasks?|检查列表)/i};
function guessCSVMap(head){const m={};head.forEach((h,i)=>{for(const [k,re] of Object.entries(CSV_FIELDS))if(m[k]==null&&re.test(String(h).trim())){m[k]=i;break}});return m}
async function fromGenericCSV(text){const rows=parseCSV(text).filter(r=>r.some(c=>String(c).trim()));const head=rows[0];let map=guessCSVMap(head);
  if(map.title==null&&AI.ok&&CAP.sample){try{const r=await CAP.sample.json(`Map the columns of this CSV to to-do fields. Header: ${JSON.stringify(head.slice(0,40))}\nSample rows: ${JSON.stringify(rows.slice(1,3).map(r=>r.slice(0,40).map(c=>String(c).slice(0,80))))}\nFields: title, notes, when, deadline, tags, project, area, status. Reply with only JSON: {"title":columnIndex,"notes":columnIndex|null,...} using 0-based indexes, null when absent.`,{modelTier:"default",cache:false});
      if(r&&typeof r==="object")for(const k of Object.keys(CSV_FIELDS)){const v=r[k];if(Number.isInteger(v)&&v>=0&&v<head.length)map[k]=v}}catch{}}
  if(map.title==null)map.title=0;
  const out={tasks:{},areas:{},tags:{}};const projByName={},areaByName={},tagByName={};
  const area=n=>{n=String(n).trim();if(!n)return null;if(!areaByName[n]){const id=uid();areaByName[n]=id;out.areas[id]={id,title:n.slice(0,400),idx:Object.keys(out.areas).length,tags:[],col:false,u:now()}}return areaByName[n]};
  const proj=(n,a)=>{n=String(n).trim();if(!n)return null;if(!projByName[n]){const id=uid();projByName[n]=id;out.tasks[id]={id,type:"project",title:n.slice(0,4000),notes:"",status:"open",start:"anytime",area:a,idx:Object.keys(projByName).length,created:now(),u:now(),tags:[],cl:[]}}return projByName[n]};
  const tag=n=>{n=String(n).trim();if(!n)return null;if(!tagByName[n]){const id=uid();tagByName[n]=id;out.tags[id]={id,title:n.slice(0,200),parent:null,key:"",idx:Object.keys(out.tags).length,u:now()}}return tagByName[n]};
  const col=(r,k)=>map[k]!=null?String(r[map[k]]??"").replace(/^'(?=[=+\-@\t\r])/,""):""; /* QA r2: drop the apostrophe our export adds against spreadsheet formulas */
  /* QA r1: our own CSV export reads back with projects, headings, checklists and logged/canceled items intact */
  const heads={};const head_=(pid,n)=>{n=String(n).trim();if(!n||!pid)return null;const k=pid+"\u0001"+n;if(!heads[k]){const id=uid();heads[k]=id;out.tasks[id]={id,type:"heading",title:n.slice(0,400),notes:"",status:"open",start:"anytime",project:pid,idx:Object.keys(heads).length,created:now(),u:now(),tags:[],cl:[]}}return heads[k]};
  rows.slice(1,500001).forEach((r,i)=>{const title=col(r,"title").trim();if(!title)return;
    if(/^(project|项目)$/i.test(col(r,"type").trim())){const a=area(col(r,"area"));const pid=proj(title,a);const pp=out.tasks[pid];pp.notes=col(r,"notes").slice(0,100000);const st=col(r,"status").trim().toLowerCase();if(/^(done|completed|logged|canceled|cancelled)( logged)?$/.test(st)){pp.status=st.startsWith("cancel")?"canceled":"done";pp.stop=now();pp.logged=/logged$/.test(st)}{const dl=col(r,"deadline").trim();const dr=dl?parseWhen(dl):null;pp.deadline=dr&&dr.date?dr.date:okDate(dl)?dl:null;pp.tags=col(r,"tags").split(/[,;#]/).map(tag).filter(Boolean)}const w=col(r,"when").trim();const wr=w?parseWhen(w):null;if(wr&&wr.kind==="someday")pp.start="someday";else if(wr&&wr.date)pp.date=wr.date;return}
    const id=uid();const a=area(col(r,"area"));const pn=col(r,"project").trim();const p=/^(inbox|收件箱)$/i.test(pn)?null:proj(pn,a);
    const w=col(r,"when").trim();const wr=w?parseWhen(w):null;const dl=col(r,"deadline").trim();const dr=dl?parseWhen(dl):null;const st=col(r,"status").trim().toLowerCase();const done=/^(done|completed|complete|true|yes|x|1|logged|canceled|cancelled|已完成|完成)( logged)?$/.test(st);
    const t={id,type:"todo",title:title.slice(0,4000),notes:col(r,"notes").slice(0,100000),status:done?(st.startsWith("cancel")?"canceled":"done"):"open",stop:done?now():null,logged:done&&(/logged$/.test(st)||!/^(done|completed|canceled|cancelled)$/.test(st)),heading:head_(p,col(r,"heading")),start:p||a?"anytime":"inbox",project:p,area:p?null:a,idx:i,created:now(),u:now(),tags:col(r,"tags").split(/[,;#]/).map(tag).filter(Boolean),cl:col(r,"checklist").split(/\r?\n/).map(l=>l.trim()).filter(Boolean).slice(0,500).map(l=>{const m=l.match(/^\[([ xX-])\]\s*(.*)$/);return{id:uid(),t:(m?m[2]:l).slice(0,2000),d:m&&/x/i.test(m[1])?1:m&&m[1]==="-"?2:0}}),deadline:dr&&dr.date?dr.date:okDate(dl)?dl:null};
    if(wr){if(wr.kind==="someday")t.start="someday";else if(wr.date||wr.kind==="today"||wr.kind==="evening"){t.date=wr.date||today();t.start="anytime";if(wr.kind==="evening"||/^this evening$/i.test(w))t.evening=true}}else if(okDate(w)){t.date=w;t.start="anytime"}else if(/^(this evening|今晚)$/i.test(w)){t.date=today();t.evening=true;t.start="anytime"}
    out.tasks[id]=t});
  return out}
function pickFile(accept,cb){const inp=$("filePick");inp.accept=accept||"";inp.value="";inp.onchange=()=>{const f=[...inp.files];inp.value="";if(!f.length)return;if(cb==="restore")restoreFile(f[0]);else cb(f)};inp.click()}
/* ---------- export ---------- */
async function saveFile(filename,data,mime){
  if(CAP.downloads){try{await CAP.downloads.save({filename,data});toast(T("Saved ","已保存 ")+filename);return true}catch(e){if(e&&(e.code==="declined"||/declin|cancel/i.test(String(e.message||e))))return false;}}
  dialog({title:filename,body:`<p>${esc(T("Saving files isn't available in this view. Copy the text below instead.","这个视图里不能保存文件。请复制下面的文字。"))}</p><textarea class="uc" data-no-i18n readonly style="min-height:240px">${esc(typeof data==="string"?data.slice(0,2000000):"")}</textarea>`,buttons:[{label:T("Close","关闭"),cls:"pri"}],init(el){const ta=qs("textarea",el);ta.focus();ta.select()}});return false}
function stamp(){return today()}
function exportData(kind){
  if(kind==="json"){const body=`<label class="opt"><input type="checkbox" data-all> ${esc(T("Include completed and logged items","包含已完成和已记录的项目"))}</label><p class="muted">${esc(T("This is the format of Things' URL scheme (things:///json). Real Things can read it back: areas must exist there with the same names; repeating to-dos come in as plain to-dos.","这是 Things URL scheme（things:///json）的格式。真正的 Things 可以读回：区域需要在那边用同样的名字存在；重复待办会变成普通待办。"))}</p>`;
    dialog({title:T("Export as Things JSON","导出为 Things JSON"),body,buttons:[{label:T("Cancel","取消")},{label:T("Copy things:/// Link","拷贝 things:/// 链接"),fn:(c,L)=>{const j=JSON.stringify(toThingsJSON({all:qs("[data-all]",L.el).checked}));const url="things:///json?data="+encodeURIComponent(j);try{navigator.clipboard.writeText(url).then(()=>toast(T("Link copied","链接已拷贝")),()=>saveFile(`things-${stamp()}.txt`,url))}catch{saveFile(`things-${stamp()}.txt`,url)}}},{label:T("Save File","保存文件"),cls:"pri",fn:(c,L)=>{saveFile(`things-${stamp()}.json`,JSON.stringify(toThingsJSON({all:qs("[data-all]",L.el).checked}),null,1))}}]});return}
  if(kind==="csv"){const rows=[["Title","Notes","Type","List","Heading","Area","When","Deadline","Tags","Checklist","Status","Created","Completed"]];
    const csvq=v=>{v=String(v??"");if(/^[=+\-@\t\r]/.test(v))v="'"+v;return /[",\n\r]/.test(v)?`"${v.replace(/"/g,'""')}"`:v};
    for(const t of allTasks().filter(t=>t.type!=="heading"&&!t.trashed)){const p=projectOf(t);rows.push([t.title,t.notes,t.type==="project"?"project":"to-do",p?p.title:inInbox(t)?"Inbox":"",t.heading?TK(t.heading)?.title||"":"",AR(t.area||(p&&p.area))?.title||"",t.rep?ruleText(t.rep):t.date?(t.date<=today()?(t.evening?"This Evening":"Today"):t.date):t.start==="someday"?"Someday":"",t.deadline||"",t.tags.map(g=>TG(g)?.title).join(", "),t.cl.map(c=>(c.d===2?"[-] ":c.d?"[x] ":"[ ] ")+c.t).join("\n"),t.logged?(t.status==="canceled"?"canceled logged":"logged"):t.status,new Date(t.created).toISOString(),t.stop?new Date(t.stop).toISOString():""])}
    saveFile(`things-${stamp()}.csv`,"﻿"+rows.map(r=>r.map(csvq).join(",")).join("\r\n"));return}
  if(kind==="md"){saveFile(`${(viewName(UI.view)||"things").replace(/[\\/:*?"<>|]/g,"-")}-${stamp()}.md`,listMarkdown());return}}
function listMarkdown(){const v=UI.view;let md=`# ${viewName(v)}\n`;const line=t=>{let s=`- [${t.status==="done"?"x":t.status==="canceled"?"-":" "}] ${t.title||""}`;const bits=[];if(t.date&&t.date>today())bits.push(t.date);if(t.deadline)bits.push("deadline "+t.deadline);if(t.tags.length)bits.push(t.tags.map(g=>"#"+(TG(g)?.title||"")).join(" "));if(bits.length)s+=` _(${bits.join(", ")})_`;
  if(t.notes)s+="\n"+t.notes.split("\n").map(l=>"    "+l).join("\n");for(const c of t.cl)s+=`\n    - [${c.d?"x":" "}] ${c.t}`;return s};
  for(const s of viewSections()){if(s.head){const h=s.head;const tt=h.kind==="heading"?h.h.title:h.kind==="evening"?T("This Evening","今晚"):h.kind==="day"?longDate(h.date):h.kind==="group"?(h.key.startsWith("p:")?TK(h.key.slice(2))?.title:AR(h.key.slice(2))?.title):h.kind==="label"?h.text:h.kind==="log"?h.key:h.kind==="month"?h.date.slice(0,7):"";if(tt)md+=`\n## ${tt}\n`}
    for(const t of s.items)md+=line(t)+"\n"}
  return md}
function backupNow(){const data=JSON.parse(serial());delete data.rev;saveFile(`things-ai-alt-backup-${stamp()}.json`,JSON.stringify({app:"things-ai-alt",v:1,saved:new Date().toISOString(),data}))}
async function restoreFile(f){try{if(f.size>200*1048576)throw new Error("too large");const j=JSON.parse(await f.text());if(!j||j.app!=="things-ai-alt"||!j.data)throw new Error(T("This isn't a backup from this app.","这不是本应用的备份。"));const clean=cleanDB(j.data);const s=importSummary(clean);
  confirmDlg(T("Restore from Backup?","从备份恢复？"),ZH()?`备份里有 ${s.todos} 个待办、${s.projects} 个项目、${s.areas} 个区域。现有内容会被替换，恢复后可以撤销。`:`The backup has ${s.todos} to-dos, ${s.projects} projects and ${s.areas} areas. What's here now is replaced; you can undo right after.`,T("Restore","恢复"),()=>{mutate(T("Restore","恢复"),()=>{DB.tasks=clean.tasks;DB.areas=clean.areas;DB.tags=clean.tags});go({type:"today"})})}
  catch(e){toast(T("Couldn't restore: ","无法恢复：")+String(e&&e.message||e).slice(0,120))}}
