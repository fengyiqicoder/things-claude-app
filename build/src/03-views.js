/* ===================== views: sidebar, lists, rows, the open to-do card ===================== */
const UI={view:{type:"today"},sel:new Set(),anchor:null,open:null,cardSnap:null,cardNew:false,filter:new Set(),showMore:{},showLogged:{},showLater:{},hist:[],fwd:[],pendingLog:new Set(),renderLater:false,clOpen:false,collapsedDays:{}};
const BUILTIN={inbox:["Inbox","收件箱","inbox"],today:["Today","今天","today"],upcoming:["Upcoming","计划","upcoming"],anytime:["Anytime","随时","anytime"],someday:["Someday","某天","someday"],logbook:["Logbook","日志簿","logbook"],trash:["Trash","废纸篓","trash"],
  tomorrow:["Tomorrow","明天","upcoming"],deadlines:["Deadlines","截止日期","deadlines"],repeating:["Repeating","重复","repeat"],allprojects:["All Projects","所有项目","circle"],loggedprojects:["Logged Projects","已记录的项目","logbook"]};
const viewName=v=>{if(BUILTIN[v.type])return T(BUILTIN[v.type][0],BUILTIN[v.type][1]);if(v.type==="project")return TK(v.id)?.title||T("New Project","新建项目");if(v.type==="area")return AR(v.id)?.title||T("New Area","新建区域");if(v.type==="tag")return TG(v.id)?.title||"";if(v.type==="search")return T("Search","搜索");return""};
function validView(v){if(!v||typeof v!=="object")return false;if(BUILTIN[v.type])return true;if(v.type==="project")return !!(TK(v.id)&&TK(v.id).type==="project");if(v.type==="area")return !!AR(v.id);if(v.type==="tag")return !!TG(v.id);if(v.type==="search")return typeof v.q==="string";return false}
function go(v,opt={}){if(!validView(v))return;closeCard();if(!opt.noHist&&JSON.stringify(v)!==JSON.stringify(UI.view)){UI.hist.push(UI.view);if(UI.hist.length>50)UI.hist.shift();UI.fwd=[]}
  UI.view=v;UI.sel.clear();UI.anchor=null;UI.filter.clear();saveUI();render();$("scroller").scrollTop=0;if(innerWidth<=560)$("app").classList.remove("sideopen");focusList()}
function goBack(){const v=UI.hist.pop();if(v&&validView(v)){UI.fwd.push(UI.view);go(v,{noHist:true})}}
function saveUI(){lsSet(UI_KEY,JSON.stringify({view:UI.view.type==="search"?{type:"today"}:UI.view,side:!$("app").classList.contains("noside"),ask:!$("ask").hidden}))}
function focusList(){const a=document.activeElement;if(isEditing())return;if(a&&(a.closest(".card")||a.closest(".qf")||a.closest(".qe")||a.closest("#ask")||a.closest(".pop")||a.closest(".dlg")))return;$("kbd").focus({preventScroll:true})}
function isEditing(){const a=document.activeElement;return !!(a&&(a.tagName==="TEXTAREA"||a.tagName==="INPUT"||a.isContentEditable)&&a.id!=="kbd")}

/* ---------- sidebar ---------- */
function sideItem(attrs,icon,name,ct,cls=""){return`<div class="sitem ${cls}" role="button" tabindex="-1" ${attrs}>${icon}<span class="nm${cls.includes("uc")?"":""}">${name}</span>${ct||""}</div>`}
function renderSide(){
  const v=UI.view,c=counts(),on=(t,id)=>v.type===t&&(id==null||v.id===id)?" on":"";
  const bi=k=>sideItem(`data-nav="${k}"`,ic(BUILTIN[k][2]),esc(T(BUILTIN[k][0],BUILTIN[k][1])),k==="inbox"&&c.inbox?`<span class="ct">${c.inbox}</span>`:k==="today"&&(c.today)?(c.todayRed?`<span class="ct red">${c.todayRed}</span>`:"")+`<span class="ct">${c.today}</span>`:"",on(k));
  let h=bi("inbox")+`<div class="sgap"></div>`+bi("today")+bi("upcoming")+bi("anytime")+bi("someday")+`<div class="sgap"></div>`+bi("logbook")+bi("trash")+`<div class="sgap"></div>`;
  const ps=openProjects().filter(p=>p.status==="open"||!p.logged).sort(byIdx);
  const projItem=p=>sideItem(`data-proj="${p.id}"`,pie(projectProgress(p),"var(--sidepie)"),p.title?`<span class="uc" data-no-i18n>${esc(p.title)}</span>`:`<span class="ph">${esc(T("New Project","新建项目"))}</span>`,"",`proj${on("project",p.id)}${p.start==="someday"&&!p.date?" dim":""}`);
  const loose=ps.filter(p=>!p.area&&!(p.start==="someday"&&!p.date)&&!(p.date&&p.date>today()));
  for(const p of loose)h+=projItem(p);
  let first=true;
  for(const a of areasSorted()){
    if(!first||loose.length)h+=`<div class="sgap"></div>`;first=false;
    h+=sideItem(`data-area="${a.id}"`,ic("area"),a.title?`<span class="uc" data-no-i18n>${esc(a.title)}</span>`:`<span class="ph">${esc(T("New Area","新建区域"))}</span>`,`<svg class="i tw" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="${a.col?"M6 4l4 4-4 4":"M4 6l4 4 4-4"}"/></svg>`,"area"+on("area",a.id));
    if(!a.col)for(const p of ps.filter(p=>p.area===a.id&&!(p.start==="someday"&&!p.date)&&!(p.date&&p.date>today())))h+=projItem(p);
  }
  $("sideScroll").innerHTML=h;
}

/* ---------- which items each list shows ---------- */
function tagOk(t){if(!UI.filter.size)return true;const own=new Set(t.tags);const p=projectOf(t);if(p)p.tags.forEach(x=>own.add(x));const a=AR(t.area||(p&&p.area));if(a)a.tags.forEach(x=>own.add(x));
  for(const f of UI.filter){const d=tagDesc(f);if(![...own].some(x=>d.has(x)))return false}return true}
function listTags(items){const s=new Set();for(const t of items){t.tags.forEach(x=>s.add(x));const p=projectOf(t);if(p)p.tags.forEach(x=>s.add(x))}const out=new Set();for(const id of s){let g=TG(id),n=0;while(g&&n++<20){out.add(g.id);g=TG(g.parent)}}return tagsSorted().filter(g=>out.has(g.id))}
function groupKey(t){return t.project?"p:"+t.project:t.area?"a:"+t.area:""}
function groupOrder(){const o={"":-1};let i=0;for(const p of openProjects().filter(p=>!p.area).sort(byIdx))o["p:"+p.id]=i++;for(const a of areasSorted()){o["a:"+a.id]=i++;for(const p of openProjects().filter(p=>p.area===a.id).sort(byIdx))o["p:"+p.id]=i++}return o}
/* sections: [{head:{kind,...}, items:[]}] */
function viewSections(){
  const v=UI.view,td=today(),A=allTasks();
  if(v.type==="inbox")return[{items:A.filter(t=>inInbox(t)||(t.type==="todo"&&!t.trashed&&!t.logged&&t.status!=="open"&&t.start==="inbox"&&!t.project&&!t.area)).sort(byIdx)}];
  if(v.type==="today"){
    const all=A.filter(t=>inTodayList(t,td)).sort(byTidx);const day=all.filter(t=>!t.evening),eve=all.filter(t=>t.evening);
    const secs=[];
    if(DB.settings.groupToday){const go=groupOrder();const m=new Map();for(const t of day){const k=t.type==="project"?"":groupKey(t);if(!m.has(k))m.set(k,[]);m.get(k).push(t)}
      for(const k of [...m.keys()].sort((a,b)=>(go[a]??999)-(go[b]??999)))secs.push({head:k?{kind:"group",key:k}:null,items:m.get(k)})}
    else secs.push({items:day});
    if(!secs.length)secs.push({items:[]});
    secs.push({head:{kind:"evening"},items:eve,evening:true});
    return secs;
  }
  if(v.type==="upcoming"){
    const map=new Map();for(const t of A){if(t.type==="heading")continue;const d=upcomingDate(t,td);if(d){if(!map.has(d))map.set(d,[]);map.get(d).push(t)}
      else if(t.type==="todo"&&isOpen(t)&&!t.logged&&!t.rep&&t.deadline&&t.deadline>td&&!(t.date&&t.date>td)&&t.start!=="someday"){const k=t.deadline;if(!map.has(k))map.set(k,[]);map.get(k).push(t)}}
    const secs=[];
    for(let i=1;i<=7;i++){const d=addDays(td,i);secs.push({head:{kind:"day",date:d},items:(map.get(d)||[]).sort(byIdx),date:d})}
    const keys=[...map.keys()].filter(d=>d>addDays(td,7)).sort();
    const end7=addDays(td,7);const restEnd=lastOfMonth(end7);
    if(addDays(end7,1)<=restEnd){const it=keys.filter(d=>d<=restEnd).flatMap(d=>map.get(d).sort(byIdx));secs.push({head:{kind:"range",from:addDays(end7,1),to:restEnd},items:it,date:addDays(end7,1)})}
    let m0=addDays(restEnd,1);for(let i=0;i<4;i++){const e=lastOfMonth(m0);secs.push({head:{kind:"month",date:m0},items:keys.filter(d=>d>=m0&&d<=e).flatMap(d=>map.get(d).sort(byIdx)),date:m0});m0=addDays(e,1)}
    const later=keys.filter(d=>d>=m0);if(later.length){const byY=new Map();for(const d of later){const y=d.slice(0,4);if(!byY.has(y))byY.set(y,[]);byY.get(y).push(...map.get(d).sort(byIdx))}for(const [y,it] of byY)secs.push({head:{kind:"year",y},items:it})}
    return secs;
  }
  if(v.type==="anytime"||v.type==="someday"){
    const f=v.type==="anytime"?t=>inAnytime(t,td)||(t.status!=="open"&&!t.logged&&!t.trashed&&t.start==="anytime"&&t.type==="todo"&&!(t.date>td)):t=>inSomeday(t)||(t.status!=="open"&&!t.logged&&!t.trashed&&t.start==="someday"&&t.type==="todo");
    const items=A.filter(t=>t.type==="todo"&&f(t)&&!t.rep);const projs=A.filter(t=>t.type==="project"&&f(t)&&!t.rep);
    const go=groupOrder();const m=new Map();m.set("",[]);
    for(const t of items){const k=groupKey(t);if(!m.has(k))m.set(k,[]);m.get(k).push(t)}
    /* a project with visible to-dos is a group; one without shows as a row in its area (or at the top) */
    if(v.type==="someday")for(const p of projs){if(m.has("p:"+p.id))continue;const k=p.area?"a:"+p.area:"";if(!m.has(k))m.set(k,[]);m.get(k).push(p)}
    const secs=[];for(const k of [...m.keys()].sort((a,b)=>(go[a]??999)-(go[b]??999))){const it=m.get(k);if(!it.length&&k)continue;
      it.sort((a,b)=>(a.type==="project"?0:1)-(b.type==="project"?0:1)||(a.heading?headIdx(a.heading):-1e9)-(b.heading?headIdx(b.heading):-1e9)||byIdx(a,b));secs.push({head:k?{kind:"group",key:k}:null,items:it,more:k&&k.startsWith("p:")?(DB.settings.steps??3):0,gkey:k})}
    return secs;
  }
  if(v.type==="logbook"){let it=A.filter(t=>t.logged&&!t.trashed&&t.type!=="heading"&&!(t.project&&TK(t.project)?.logged&&t.type==="todo")).sort((a,b)=>(b.stop||0)-(a.stop||0));
    const cut=parseD(addDays(td,-30)).getTime();const recent=it.filter(t=>(t.stop||0)>=cut);const older=it.length-recent.length;if(!UI.logAll)it=recent;const g=logGroups(it);g.older=older;return g}
  if(v.type==="loggedprojects"){return logGroups(A.filter(t=>t.type==="project"&&t.logged&&!t.trashed).sort((a,b)=>(b.stop||0)-(a.stop||0)))}
  if(v.type==="trash")return[{items:A.filter(t=>t.trashed&&t.type!=="heading"&&!(t.project&&TK(t.project)?.trashed)).sort((a,b)=>b.u-a.u)}];
  if(v.type==="tomorrow"){const d=addDays(td,1);return[{items:A.filter(t=>t.type!=="heading"&&upcomingDate(t,td)===d).sort(byIdx)}]}
  if(v.type==="deadlines"){const it=A.filter(t=>t.type!=="heading"&&isOpen(t)&&!t.logged&&t.deadline&&!t.rep).sort((a,b)=>a.deadline<b.deadline?-1:a.deadline>b.deadline?1:byIdx(a,b));return[{items:it}]}
  if(v.type==="repeating"){const it=A.filter(t=>t.rep&&!t.trashed&&t.status==="open");const go=groupOrder();const m=new Map();for(const t of it){const k=groupKey(t);if(!m.has(k))m.set(k,[]);m.get(k).push(t)}
    const so=(a,b)=>(a.rep.paused||!a.rep.next?1:0)-(b.rep.paused||!b.rep.next?1:0)||String(a.rep.next).localeCompare(String(b.rep.next));
    return[...m.keys()].sort((a,b)=>(go[a]??999)-(go[b]??999)).map(k=>({head:k?{kind:"group",key:k}:null,items:m.get(k).sort(so)}))}
  if(v.type==="allprojects"){const secs=[];const ps=openProjects().filter(p=>!p.logged);secs.push({items:ps.filter(p=>!p.area).sort(byIdx)});for(const a of areasSorted())secs.push({head:{kind:"group",key:"a:"+a.id},items:ps.filter(p=>p.area===a.id).sort(byIdx)});return secs.filter((s,i)=>i===0||s.items.length)}
  if(v.type==="tag"){const d=tagDesc(v.id);const it=A.filter(t=>t.type!=="heading"&&!t.trashed&&!t.logged&&t.tags.some(x=>d.has(x)));return[{items:it.sort(byIdx)}]}
  if(v.type==="search"){return[{items:searchTasks(v.q,400)}]}
  if(v.type==="project"){
    const p=TK(v.id);if(!p)return[];const ks=children(p.id).filter(t=>!t.trashed);const later=t=>t.type==="todo"&&t.status==="open"&&!t.rep&&((t.date&&t.date>td)||(t.start==="someday"&&!t.date));
    const showLater=!!UI.showLater[p.id];const vis=t=>t.type==="todo"&&!t.logged&&!t.rep&&(showLater||!later(t))&&(p.status==="open"||true);
    const secs=[{items:ks.filter(t=>vis(t)&&!t.heading).sort(byIdx)}];
    for(const h of headingsOf(p.id))if(!h.logged&&!h.arch)secs.push({head:{kind:"heading",h},items:h.col?[]:ks.filter(t=>vis(t)&&t.heading===h.id).sort(byIdx),hcount:ks.filter(t=>vis(t)&&t.heading===h.id).length});
    const nLater=ks.filter(later).length+ks.filter(t=>t.rep&&t.status==="open").length;
    if(showLater){const reps=ks.filter(t=>t.rep&&t.status==="open");if(reps.length)secs.push({head:{kind:"label",text:T("Repeating","重复")},items:reps.sort(byIdx)})}
    secs.nLater=nLater;
    const logged=ks.filter(t=>t.type==="todo"&&t.logged).sort((a,b)=>(b.stop||0)-(a.stop||0));secs.nLogged=logged.length;
    if(UI.showLogged[p.id]&&logged.length)secs.push({head:{kind:"label",text:T("Logged","已记录")},items:logged,logged:true});
    return secs;
  }
  if(v.type==="area"){
    const a=AR(v.id);if(!a)return[];const later=t=>t.status==="open"&&((t.date&&t.date>td)||(t.start==="someday"&&!t.date));const showLater=!!UI.showLater[a.id];
    const ps=A.filter(t=>t.type==="project"&&t.area===a.id&&!t.trashed&&!t.logged&&!t.rep&&(showLater||!later(t))).sort(byIdx);
    const ks=A.filter(t=>t.type==="todo"&&t.area===a.id&&!t.project&&!t.trashed&&!t.logged&&!t.rep&&(showLater||!later(t))).sort(byIdx);
    const secs=[{items:ps},{items:ks,head:ps.length&&ks.length?{kind:"spacer"}:null}];
    secs.nLater=A.filter(t=>(t.type==="project"||(t.type==="todo"&&!t.project))&&t.area===a.id&&!t.trashed&&!t.logged&&(later(t)||t.rep)).length;
    const lg=A.filter(t=>t.area===a.id&&!t.project&&t.logged&&!t.trashed).length;secs.nLogged=lg;
    if(UI.showLogged[a.id]&&lg)secs.push({head:{kind:"label",text:T("Logged","已记录")},items:A.filter(t=>t.area===a.id&&!t.project&&t.logged&&!t.trashed).sort((x,y)=>(y.stop||0)-(x.stop||0)),logged:true});
    return secs;
  }
  return[{items:[]}];
}
function headIdx(id){const h=TK(id);return h?h.idx:0}
function logGroups(items){const td=today();const secs=[];const m=new Map();
  for(const t of items){const d=t.stop?fmtD(new Date(t.stop)):td;const k=dayDiff(d,td)<7?d:d.slice(0,7);if(!m.has(k))m.set(k,[]);m.get(k).push(t)}
  for(const [k,it] of m)secs.push({head:{kind:"log",key:k},items:it});if(!secs.length)secs.push({items:[]});return secs}
function searchTasks(q,lim){q=String(q||"").trim().toLowerCase();if(!q)return[];const words=q.split(/\s+/);
  return allTasks().filter(t=>t.type!=="heading"&&!t.trashed&&!t.rep&&words.every(w=>(t.title+"\n"+t.notes+"\n"+t.cl.map(c=>c.t).join("\n")+"\n"+t.tags.map(g=>TG(g)?.title||"").join(" ")).toLowerCase().includes(w)))
    .sort((a,b)=>(a.logged?1:0)-(b.logged?1:0)||(a.title.toLowerCase().includes(q)?0:1)-(b.title.toLowerCase().includes(q)?0:1)||byIdx(a,b)).slice(0,lim||200)}

/* ---------- rendering ---------- */
/* the empty-list glyph is centred in the list column: tell CSS where that column is */
function syncSideVar(){try{const r=document.documentElement.style,side=$("side"),ask=$("ask");const sw=innerWidth<=560||$("app").classList.contains("noside")?0:side.getBoundingClientRect().width;r.setProperty("--sidecol",sw+"px");r.setProperty("--askw",(ask&&!ask.hidden&&innerWidth>560?ask.getBoundingClientRect().width:0)+"px")}catch{}}
function render(){
  if(UI.renderLater)UI.renderLater=false;
  if(!validView(UI.view))UI.view={type:"inbox"};if(UI.open&&!TK(UI.open))UI.open=null;
  try{renderSide()}catch(e){console.error(e)}
  try{renderList()}catch(e){console.error(e);$("list").innerHTML=`<div class="empty"><p>${esc(T("This list couldn't be shown. Try another list or undo the last change.","这个列表无法显示。请换一个列表，或撤销上一步。"))}</p></div>`}
  renderBbar();updateUndoBtns();updateTray();syncSideVar();refreshNativeMenu();if(typeof updateSlimNav==="function")updateSlimNav();
}
function viewIcon(v){if(BUILTIN[v.type]){const k=BUILTIN[v.type][2];return ic(k)}if(v.type==="project")return pie(projectProgress(TK(v.id)));if(v.type==="area")return ic("area");if(v.type==="tag")return`<span style="color:var(--muted)">${ic("tag")}</span>`;if(v.type==="search")return`<span style="color:var(--muted)">${ic("search")}</span>`;return""}
function renderList(){
  const v=UI.view,L=$("list"),sc=$("scroller"),top=sc.scrollTop;
  const secs=viewSections();
  /* the open to-do stays where it was until it is closed, even if a change moves it to another list */
  if(UI.open&&TK(UI.open)&&!secs.some(s=>s.items.some(t=>t.id===UI.open))&&secs.length){const t=TK(UI.open);let put=false;
    if(UI.openPrev)for(const s of secs){const i=s.items.findIndex(x=>x.id===UI.openPrev);if(i>=0){s.items.splice(i+1,0,t);put=true;break}}
    if(!put)(secs.find(s=>!s.head||s.head.kind!=="evening")||secs[0]).items.unshift(t)}
  const vis=secs.flatMap(s=>s.items);
  let h=`<div class="lhead">`;
  if(v.type==="project"){const p=TK(v.id);h+=`<button class="hic" data-pcb title="${esc(T("Complete Project","完成项目"))}">${pie(projectProgress(p))}</button><h1 class="uc" data-no-i18n id="ptitle" data-ph="${esc(T("New Project","新建项目"))}" spellcheck="false">${esc(p.title)}</h1><button class="more" data-pmenu title="${esc(T("More","更多"))}">${ic("more")}</button>`}
  else if(v.type==="area"){const a=AR(v.id);h+=`<span class="hic">${ic("area")}</span><h1 class="uc" data-no-i18n id="ptitle" data-ph="${esc(T("New Area","新建区域"))}" spellcheck="false">${esc(a.title)}</h1><button class="more" data-amenu title="${esc(T("More","更多"))}">${ic("more")}</button>`}
  else if(v.type==="search")h+=`<span class="hic">${viewIcon(v)}</span><h1>${esc(T("Search: ","搜索："))}<span class="uc" data-no-i18n>${esc(v.q)}</span></h1>`;
  else if(v.type==="tag")h+=`<span class="hic">${viewIcon(v)}</span><h1 class="uc" data-no-i18n>${esc(tagPath(v.id))}</h1>`;
  else h+=`<span class="hic">${viewIcon(v)}</span><h1>${esc(viewName(v))}</h1>`;
  h+=`</div>`;
  if(v.type==="project"){const p=TK(v.id);h+=`<div class="pnotes uc md" data-no-i18n id="pnotes" data-ph="${esc(T("Notes","备注"))}">${p.notes?mdRender(p.notes):""}</div>`;
    const meta=[];if(p.date&&p.date>today())meta.push(`<span>${ic("cal")}${esc(niceDate(p.date,{long:1}))}</span>`);if(p.start==="someday"&&!p.date)meta.push(`<span>${ic("someday")}${esc(T("Someday","某天"))}</span>`);if(p.deadline)meta.push(`<span class="dl">${ic("flag")}${esc(T("Deadline: ","截止日期：")+niceDate(p.deadline,{long:1}))} · ${esc(dlText(p.deadline))}</span>`);if(p.tags.length)meta.push(p.tags.map(g=>`<span class="chip tag uc" data-no-i18n>${esc(TG(g)?.title||"")}</span>`).join(""));if(p.status!=="open")meta.push(`<span>${esc(p.status==="done"?T("Completed","已完成"):T("Canceled","已取消"))} ${p.stop?esc(niceDate(fmtD(new Date(p.stop)),{long:1})):""}</span>`);
    if(meta.length)h+=`<div class="pmeta">${meta.join("")}</div>`}
  if(v.type==="logbook"||v.type==="loggedprojects"){}
  const tagsHere=listTags(vis.filter(t=>t.type!=="heading"));
  if(tagsHere.length&&!["trash","logbook"].includes(v.type))h+=`<div class="tagbar"><button data-tagf="" class="${UI.filter.size?"":"on"}">${esc(T("All","全部"))}</button>${tagsHere.slice(0,40).map(g=>`<button data-tagf="${g.id}" class="uc ${UI.filter.has(g.id)?"on":""}" data-no-i18n>${esc(g.title)}</button>`).join("")}</div>`;
  if(v.type==="trash"&&vis.length)h+=`<button class="trashbtn" data-emptytrash>${esc(T("Empty Trash","倾倒废纸篓"))}</button>`;
  if(v.type==="logbook"&&secs.older&&!UI.logAll)h+=`<button class="logmore" data-logall>${esc(T("More Items","更多项"))}</button>`;
  let body="",n=0;
  for(const s of secs){
    const items=s.items.filter(t=>tagOk(t));
    if(s.head)body+=sectionHead(s,items);
    if(s.head&&s.head.kind==="day"){body+=`<div class="dz">${rowsHTML(items,s)}</div></div>`;n+=items.length;continue}
    if(s.head&&(s.head.kind==="range"||s.head.kind==="month"||s.head.kind==="year")){body+=`<div class="dz">${rowsHTML(items,s)}</div></div>`;n+=items.length;continue}
    let shown=items;const mk=s.gkey;if(s.more&&!UI.showMore[mk]&&items.length>s.more+1){shown=items.slice(0,s.more)}
    body+=`<div class="rows" data-sec="${esc(s.evening?"evening":s.head&&s.head.kind==="heading"?"h:"+s.head.h.id:s.gkey||"")}">${rowsHTML(shown,s)}</div>`;n+=items.length;
    if(shown.length<items.length)body+=`<button class="showmore" data-more="${esc(mk)}">${esc(ZH()?`还显示 ${items.length-shown.length} 个`:`Show ${items.length-shown.length} more`)}</button>`;
    else if(s.more&&UI.showMore[mk]&&items.length>s.more+1)body+=`<button class="showmore" data-less="${esc(mk)}">${esc(T("Show fewer","收起"))}</button>`;
    if(s.head&&s.head.kind==="group"||s.head&&s.head.kind==="log"||s.head&&s.head.kind==="label")body+=`</div>`;
  }
  if((v.type==="project"||v.type==="area")){const id=v.id;if(secs.nLater)body+=`<button class="showmore" style="margin-top:22px" data-later="${id}">${esc(UI.showLater[id]?T("Hide later items","隐藏以后的项目"):(ZH()?`显示 ${secs.nLater} 个以后的项目`:`Show ${secs.nLater} later item${secs.nLater===1?"":"s"}`))}</button>`;
    if(secs.nLogged)body+=`<button class="showmore" style="margin-top:${secs.nLater?6:22}px" data-logged="${id}">${esc(UI.showLogged[id]?T("Hide logged items","隐藏已记录的项目"):(ZH()?`显示 ${secs.nLogged} 个录入项`:`Show ${secs.nLogged} logged item${secs.nLogged===1?"":"s"}`))}</button>`}
  const nonEmpty=n>0||secs.some(s=>s.head&&s.head.kind==="heading");
  if(!nonEmpty&&!["upcoming"].includes(v.type)&&!UI.open)body+=emptyState(v);
  L.className="v-"+v.type;
  L.innerHTML=h+body;
  sc.scrollTop=top;
  if(UI.open){const c=qs(".card",L);if(c)wireCard(c)}
}
function emptyState(v){const g={inbox:"inbox",today:"today",someday:"someday",logbook:"logbook",loggedprojects:"logbook",anytime:"other",trash:"other"}[v.type];
  const msg=v.type==="search"?T("No results.","没有结果。"):"";
  return (g&&!msg?`<div class="empty" aria-hidden="true">${EMPTY_GLYPH[g]}</div>`:"")+(msg?`<div class="emptymsg">${esc(msg)}</div>`:"")}
function sectionHead(s,items){const k=s.head;
  if(k.kind==="evening")return`<div class="evehead${items.length?"":" empty2"}" data-drop-evening>${ic("evening")}<span>${esc(T("This Evening","今晚"))}</span></div>`;
  if(k.kind==="spacer")return`<div style="height:18px"></div>`;
  if(k.kind==="group"){const [t,id]=k.key.split(":");if(t==="p"){const p=TK(id);return`<div class="grp"><div class="ghead link" data-gproj="${id}">${pie(projectProgress(p))}<span class="gn uc" data-no-i18n>${esc(p.title||T("New Project","新建项目"))}</span>${p.area&&UI.view.type!=="anytime"&&UI.view.type!=="someday"?"":""}</div>`}
    const a=AR(id);return`<div class="grp"><div class="ghead link" data-garea="${id}"><span class="gic">${ic("area")}</span><span class="gn uc" data-no-i18n>${esc(a?a.title:"")}</span></div>`}
  if(k.kind==="heading"){const hh=k.h;return`<div class="heading${UI.sel.has(hh.id)?" sel":""}${hh.col?" collapsed":""}" data-hid="${hh.id}"><span class="gn uc" data-no-i18n data-ph="${esc(T("New Heading","新建标题"))}">${esc(hh.title)||`<span style="color:var(--faint)">${esc(T("New Heading","新建标题"))}</span>`}</span>${hh.col&&s.hcount?`<span class="hct">${s.hcount}</span>`:""}<button class="hm" data-hmenu="${hh.id}" title="${esc(T("Heading options","标题选项"))}">${ic("more")}</button></div>`}
  if(k.kind==="day"){const n=dayDiff(today(),k.date);const [,mm,dd]=k.date.split("-").map(Number);return`<div class="dayblock${n===1?" first":""}" data-day="${k.date}"><div class="dayhead"><b>${ZH()?dd+"日":dd}</b><span>${esc(n===1?T("Tomorrow","明天"):wdName(k.date))}</span></div>`}
  if(k.kind==="range"){const [,m1,d1]=k.from.split("-").map(Number),d2=+k.to.slice(8);return`<div class="dayblock" data-day="${k.from}"><div class="dayhead"><b>${esc(ZH()?`${m1}月${d1}–${d2}日`:`${MON_EN[m1-1].slice(0,3)} ${d1}–${d2}`)}</b><span></span></div>`}
  if(k.kind==="month"){const [y,m]=k.date.split("-").map(Number);return`<div class="dayblock" data-day="${k.date}"><div class="dayhead"><b>${esc(ZH()?m+"月":MON_EN[m-1])}</b><span>${y!==+today().slice(0,4)?y:""}</span></div>`}
  if(k.kind==="year")return`<div class="dayblock"><div class="dayhead"><b>${esc(k.y)}</b><span></span></div>`;
  if(k.kind==="log"){const td=today();let lab;if(k.key.length===10){const n=dayDiff(k.key,td);lab=n===0?T("Today","今天"):n===1?T("Yesterday","昨天"):longDate(k.key)}else{const [y,m]=k.key.split("-").map(Number);lab=ZH()?`${y}年${m}月`:`${MON_EN[m-1]}${y!==+td.slice(0,4)?" "+y:""}`}return`<div class="grp"><div class="loghead">${esc(lab)}</div>`}
  if(k.kind==="label")return`<div class="grp"><div class="loghead">${esc(k.text)}</div>`;
  return"";
}
function dlText(d){const n=dayDiff(today(),d);if(n===0)return T("today","今天");if(n>0)return ZH()?`剩 ${n} 天`:`${n} day${n===1?"":"s"} left`;return ZH()?`${-n} 天前`:`${-n} day${n===-1?"":"s"} ago`}
function rowsHTML(items,s){let h="";for(const t of items)h+=(UI.open===t.id?cardHTML(t):rowHTML(t,s));return h}
function rowHTML(t,s){
  const v=UI.view,td=today();const done=t.status!=="open";
  if(t.type==="project"){const sub=(v.type==="today"||v.type==="upcoming"||v.type==="anytime"||v.type==="someday"||v.type==="logbook"||v.type==="trash"||v.type==="deadlines")&&t.area?esc(AR(t.area)?.title||""):"";
    return`<div class="row proj${UI.sel.has(t.id)?" sel":""}${done?" "+t.status:""}" data-id="${t.id}">${pie(t.status==="done"?1:projectProgress(t))}<div class="tt"><div class="t1">${whenBits(t,v,td)}<span class="tx uc" data-no-i18n data-ph="${esc(T("New Project","新建项目"))}">${esc(t.title)}</span></div>${sub?`<div class="sub uc" data-no-i18n>${sub}</div>`:""}</div><div class="rt">${tagPills(t)}${dlBit(t,td)}</div></div>`}
  const showParent=["today","upcoming","logbook","trash","deadlines","tomorrow","tag","search","repeating"].includes(v.type)||(v.type==="today"&&!DB.settings.groupToday);
  const groupedHere=(v.type==="today"&&DB.settings.groupToday&&s&&s.head&&s.head.kind==="group");
  const sub=showParent&&!groupedHere?parentName(t):"";
  const mi=[];if(t.notes.trim())mi.push(ic("notes"));if(t.cl.length)mi.push(ic("checklist"));if(t.reminder)mi.push(ic("bell"));
  const cb=`<button class="cb${t.status==="done"?" on":t.status==="canceled"?" x":""}" data-cb tabindex="-1" aria-label="${esc(T("Complete","完成"))}">${t.status==="canceled"?ic("cancelx"):ic("check")}</button>`;
  return`<div class="row${UI.sel.has(t.id)?" sel":""}${done?" "+t.status:""}${UI.pendingLog.has(t.id)&&UI.logAnim===t.id?" logging":""}" data-id="${t.id}">${cb}<div class="tt"><div class="t1">${whenBits(t,v,td)}<span class="tx uc" data-no-i18n data-ph="${esc(T("New To-Do","新建待办事项"))}">${esc(t.title)}</span>${mi.length?`<span class="mi">${mi.join("")}</span>`:""}</div>${sub?`<div class="sub uc" data-no-i18n>${esc(sub)}</div>`:""}</div><div class="rt">${tagPills(t)}${dlBit(t,td)}</div></div>`}
function whenBits(t,v,td){let h="";if(t.rep)h+=`<span class="rep" title="${esc(ruleText(t.rep))}">${ic("repeat").replace('class="i"','class="i" style="width:13px;height:13px"')}</span>`;
  if(t.status!=="open")return h;
  const inT=t.date&&t.date<=td;
  if(v.type!=="today"&&inT)h+=t.evening?`<span class="moon">${ic("evening")}</span>`:`<span class="star">${ic("today")}</span>`;
  if(v.type!=="upcoming"&&t.date&&t.date>td&&!t.rep)h+=`<span class="badge">${esc(niceDate(t.date))}</span>`;
  if(t.rep&&v.type!=="upcoming"&&t.rep.next)h+=`<span class="badge">${esc(t.rep.paused?T("Paused","已暂停"):niceDate(t.rep.dl?addDays(t.rep.next,-t.rep.early):t.rep.next))}</span>`;
  if(v.type==="today"&&t.date&&t.date<td&&t.start!=="inbox"&&false)h+="";
  return h}
function tagPills(t){if(!t.tags.length)return"";return t.tags.slice(0,3).map(g=>`<span class="tg uc" data-no-i18n>${esc(TG(g)?.title||"")}</span>`).join("")}
function dlBit(t,td){if(!t.deadline||t.status!=="open")return"";const n=dayDiff(td,t.deadline);return`<span class="dlx${n<=0?" red":""}">${ic("flag")}${esc(UI.view.type==="upcoming"||UI.view.type==="deadlines"||n<=0||n<=14?dlText(t.deadline):niceDate(t.deadline))}</span>`}

/* ---------- the open to-do (card) ---------- */
function cardHTML(t){
  const td=today();const isP=t.type==="project";
  const cl=t.cl.length||UI.clOpen?`<div class="cl">${t.cl.map((c,i)=>`<div class="cli${c.d?" done":""}" data-ci="${c.id}"><span class="grip" title="${esc(T("Drag to reorder","拖动排序"))}">${ic("grip")}</span><button class="cb round${c.d===1?" on":c.d===2?" x":""}" data-clcb tabindex="-1">${c.d===2?ic("cancelx"):ic("check")}</button><input class="uc" data-no-i18n value="${esc(c.t)}" placeholder="${esc(T("Checklist item","检查列表项目"))}" spellcheck="false"></div>`).join("")}</div>`:"";
  const chips=[];
  if(t.rep){chips.push(`<button class="chip" data-crep>${ic("repeat")}<span>${esc(ruleText(t.rep))}</span></button>`)}
  else if(t.date||t.start==="someday"){const lab=t.date&&t.date<=td?(t.evening?`<span class="moon">${ic("evening")}</span>${esc(T("This Evening","今晚"))}`:`<span class="star">${ic("today")}</span>${esc(T("Today","今天"))}`):t.date?`${ic("cal")}${esc(niceDate(t.date,{long:1}))}`:`${ic("someday")}${esc(T("Someday","某天"))}`;
    chips.push(`<button class="chip" data-cwhen>${lab}${t.reminder?` <span style="display:inline-flex;align-items:center;gap:3px;color:var(--muted)">${ic("bell")}${esc(timeStr(t.reminder))}</span>`:""}<span class="x" data-cwhenx title="${esc(T("Clear","清除"))}">${ic("x")}</span></button>`)}
  for(const g of t.tags)chips.push(`<span class="chip tag" data-ctag="${g}"><span class="uc" data-no-i18n>${esc(TG(g)?.title||"")}</span><span class="x" data-ctagx="${g}" title="${esc(T("Remove tag","移除标签"))}">${ic("x")}</span></span>`);
  if(t.deadline)chips.push(`<button class="chip dl" data-cdl>${ic("flag")}${esc(T("Deadline: ","截止日期：")+niceDate(t.deadline,{long:1}))} · ${esc(dlText(t.deadline))}<span class="x" data-cdlx title="${esc(T("Clear","清除"))}">${ic("x")}</span></button>`);
  const rep=t.tpl&&TK(t.tpl)?`<div class="repnote">${ic("repeat")}<span>${esc(T("This is a copy of a repeating to-do.","这是一个重复待办事项的副本。"))}</span><button data-showtpl>${esc(T("Show template","显示模板"))}</button></div>`:"";
  const icons=[!t.date&&t.start!=="someday"&&!t.rep?`<button class="ib" data-cwhen title="${esc(T("When","时间"))} (${esc(K("⌘S"))})">${ic("cal")}</button>`:"",!t.tags.length?`<button class="ib" data-ctags title="${esc(T("Tags","标签"))} (${esc(K("⇧⌘T"))})">${ic("tag")}</button>`:"",!isP&&!t.cl.length&&!UI.clOpen?`<button class="ib" data-ccl title="${esc(T("Checklist","检查列表"))} (${esc(K("⇧⌘C"))})">${ic("checklist")}</button>`:"",!t.deadline?`<button class="ib" data-cdl title="${esc(T("Deadline","截止日期"))} (${esc(K("⇧⌘D"))})">${ic("flag")}</button>`:""].join("");
  return`<div class="card" data-id="${t.id}"><div class="ctop"><button class="cb${t.status==="done"?" on":t.status==="canceled"?" x":""}" data-cb tabindex="-1">${t.status==="canceled"?ic("cancelx"):ic("check")}</button><textarea class="ctitle uc" data-no-i18n rows="1" placeholder="${esc(T("New To-Do","新建待办事项"))}" spellcheck="false">${esc(t.title)}</textarea></div>
  ${t.notes.trim()?`<div class="mdview md uc" data-no-i18n data-notesview>${mdRender(t.notes)}</div><textarea class="cnotes uc" data-no-i18n rows="1" hidden placeholder="${esc(T("Notes","备注"))}">${esc(t.notes)}</textarea>`:`<textarea class="cnotes uc" data-no-i18n rows="1" placeholder="${esc(T("Notes","备注"))}">${esc(t.notes)}</textarea>`}
  ${cl}${rep}<div class="cfoot">${chips.join("")}<span class="sp"></span>${icons}</div></div>`}
function autoGrow(ta){ta.style.height="auto";ta.style.height=Math.max(20,ta.scrollHeight)+"px"}
function wireCard(c){
  const id=c.dataset.id;if(!TK(id))return;const cur=()=>TK(id)||{cl:[],notes:"",title:""};
  qsa("textarea",c).forEach(autoGrow);
  const title=qs(".ctitle",c),notes=qs(".cnotes",c),view=qs("[data-notesview]",c);
  title.addEventListener("input",()=>{cur().title=title.value.replace(/\n+$/,"").replace(/\n/g," ").slice(0,4000);if(title.value.includes("\n"))title.value=cur().title;autoGrow(title);scheduleSave()});
  notes.addEventListener("input",()=>{cur().notes=notes.value.slice(0,100000);autoGrow(notes);scheduleSave()});
  notes.addEventListener("blur",()=>{if(view&&cur().notes.trim()){view.innerHTML=mdRender(cur().notes);view.hidden=false;notes.hidden=true}});
  if(view)view.addEventListener("mousedown",e=>{if(e.target.closest("a")||e.target.matches("input[type=checkbox]"))return;e.preventDefault();view.hidden=true;notes.hidden=false;autoGrow(notes);notes.focus();const p=notes.value.length;notes.setSelectionRange(p,p)});
  if(view)view.addEventListener("click",e=>{const cb=e.target.closest("input[type=checkbox][data-li]");if(cb){e.preventDefault();toggleMdTask(cur(),+cb.dataset.li);view.innerHTML=mdRender(cur().notes);notes.value=cur().notes}});
  qsa(".cli input",c).forEach(inp=>{inp.addEventListener("input",()=>{const it=cur().cl.find(x=>x.id===inp.closest(".cli").dataset.ci);if(it){it.t=inp.value.slice(0,2000);scheduleSave()}});
    /* pasting several lines makes one checklist item per line */
    inp.addEventListener("paste",e=>{const tx=(e.clipboardData&&e.clipboardData.getData("text/plain"))||"";const lines=tx.replace(/\r/g,"").split("\n").map(l=>l.replace(/^\s*(?:[-*+•◦]\s*(?:\[[ xX]\]\s*)?|\d+[.)]\s+|[☐☑]\s*)/u,"").trim()).filter(Boolean);if(lines.length<2)return;e.preventDefault();
      const t=cur();const i=t.cl.findIndex(x=>x.id===inp.closest(".cli").dataset.ci);const it0=t.cl[i];const items=lines.slice(0,200).map(l=>({id:uid(),t:l.slice(0,2000),d:0}));
      if(it0&&!it0.t.trim()){t.cl.splice(i,1,...items)}else t.cl.splice(i+1,0,...items);scheduleSave();render();const ins=qsa(".card .cli input");ins[Math.min(ins.length-1,(it0&&!it0.t.trim()?i:i+1)+items.length-1)]?.focus()})});
}
function toggleMdTask(t,n){let k=-1;t.notes=t.notes.replace(/^(\s*[-*+]\s+\[)( |x|X)(\])/gm,(m,a,b,c)=>{k++;return k===n?a+(b===" "?"x":" ")+c:m});scheduleSave()}
function openCard(id,opt={}){const t=TK(id);if(!t||t.type==="heading")return;if(t.type==="project"){go({type:"project",id});return}
  if(UI.open===id)return;closeCard();{const vr=visibleRows();const i=vr.indexOf(id);UI.openPrev=i>0?vr[i-1]:null}UI.open=id;UI.cardSnap=snap();UI.cardNew=!!opt.isNew;UI.clOpen=false;UI.sel=new Set([id]);render();
  const c=qs(`.card[data-id="${id}"]`);if(c){const ti=qs(".ctitle",c);if(opt.focus==="notes"){const n=qs(".cnotes",c);qs("[data-notesview]",c)?.setAttribute("hidden","");n.hidden=false;autoGrow(n);n.focus()}else{ti.focus();const p=ti.value.length;ti.setSelectionRange(p,p)}c.scrollIntoView({block:"nearest"})}}
function closeCard(){
  if(!UI.open)return;const id=UI.open;const t=TK(id);UI.open=null;UI.clOpen=false;
  if(t){t.cl=t.cl.filter((c,i,a)=>c.t.trim()||i<a.length-1||c.d);t.cl=t.cl.filter(c=>c.t.trim()||c.d);t.title=t.title.trim()===""?t.title.trim():t.title}
  const empty=t&&!t.title.trim()&&!t.notes.trim()&&!t.cl.length&&UI.cardNew;
  if(empty){delete DB.tasks[id];}
  if(UI.cardSnap){const before=UI.cardSnap;UI.cardSnap=null;if(snap()!==before){stampChanges(before);undoStack.push({label:UI.cardNew?T("New To-Do","新建待办事项"):T("Edit To-Do","编辑待办事项"),before,after:snap(),sel:[id]});if(undoStack.length>60)undoStack.shift();redoStack.length=0;scheduleSave()}}
  UI.cardNew=false;if(empty)UI.sel.delete(id);
  if(UI.repeatNext===id){UI.repeatNext=null;if(!empty&&TK(id))setTimeout(()=>{render();openRepeat(id)},0)}
}
/* commit what was typed in the card as its own undo step, keep the card open */
function commitCard(){if(!UI.open||!UI.cardSnap)return;const before=UI.cardSnap;if(snap()!==before){stampChanges(before);undoStack.push({label:UI.cardNew?T("New To-Do","新建待办事项"):T("Edit To-Do","编辑待办事项"),before,after:snap(),sel:[UI.open]});redoStack.length=0;UI.cardNew=false}UI.cardSnap=null}
function reopenCardSnap(){if(UI.open)UI.cardSnap=snap()}

/* ---------- bottom bar ---------- */
function renderBbar(){const v=UI.view,has=UI.sel.size>0||!!UI.open,card=!!UI.open;
  /* with an open to-do the original's toolbar shows Move | Delete | More; otherwise + | (heading) | When | Move | Quick Find */
  $("magic").hidden=card;$("bWhen").hidden=card;$("bFind").hidden=card;$("bDelete").hidden=!card;$("bMore").hidden=!card;
  $("bHeading").hidden=card||v.type!=="project";
  $("bWhen").disabled=!has;$("bMove").disabled=!has;
  $("magic").disabled=["trash","logbook","loggedprojects"].includes(v.type);
}

/* ---------- Markdown for notes (escape first, then a small safe subset) ---------- */
function mdInline(s){
  s=esc(s);
  const codes=[];s=s.replace(/`([^`]+)`/g,(m,a)=>{codes.push(a);return"\u0000"+(codes.length-1)+"\u0000"});
  s=s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,(m,a,u)=>{const url=u.replace(/&amp;/g,"&");return /^(https?:|mailto:|things:)/i.test(url)?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${a}</a>`:m});
  s=s.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g,(m,a,u)=>`${a}<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
  s=s.replace(/\*\*([^*]+)\*\*/g,"<b>$1</b>").replace(/__([^_]+)__/g,"<b>$1</b>").replace(/(^|[^*])\*([^*\s][^*]*)\*/g,"$1<i>$2</i>").replace(/(^|[^\w])_([^_\s][^_]*)_(?!\w)/g,"$1<i>$2</i>")
   .replace(/~~([^~]+)~~/g,"<del>$1</del>").replace(/==([^=]+)==/g,"<mark>$1</mark>").replace(/::([^:]+)::/g,"<mark>$1</mark>");
  s=s.replace(/\u0000(\d+)\u0000/g,(m,i)=>`<code>${codes[+i]}</code>`);
  return s}
function mdRender(src){
  const lines=String(src||"").split("\n");let h="",list=null,taskN=0,inCode=false,code=[];
  const close=()=>{if(list){h+=`</${list}>`;list=null}};
  for(const ln of lines){
    if(/^```/.test(ln)){if(inCode){h+=`<pre>${esc(code.join("\n"))}</pre>`;code=[];inCode=false}else{close();inCode=true}continue}
    if(inCode){code.push(ln);continue}
    let m;
    if((m=ln.match(/^(#{1,3})\s+(.*)$/))){close();h+=`<h${m[1].length}>${mdInline(m[2])}</h${m[1].length}>`;continue}
    if((m=ln.match(/^\s*[-*+]\s+\[( |x|X)\]\s?(.*)$/))){if(list!=="ul"){close();h+="<ul>";list="ul"}h+=`<li class="task"><input type="checkbox" data-li="${taskN++}" ${m[1]!==" "?"checked":""}>${mdInline(m[2])}</li>`;continue}
    if((m=ln.match(/^\s*[-*+]\s+(.*)$/))){if(list!=="ul"){close();h+="<ul>";list="ul"}h+=`<li>${mdInline(m[1])}</li>`;continue}
    if((m=ln.match(/^\s*\d+[.)]\s+(.*)$/))){if(list!=="ol"){close();h+="<ol>";list="ol"}h+=`<li>${mdInline(m[1])}</li>`;continue}
    if((m=ln.match(/^>\s?(.*)$/))){close();h+=`<blockquote>${mdInline(m[1])}</blockquote>`;continue}
    close();h+=ln.trim()?`<p>${mdInline(ln)}</p>`:"";
  }
  if(inCode)h+=`<pre>${esc(code.join("\n"))}</pre>`;close();return h}
