/* ===================== popovers, menus, dialogs, pickers ===================== */
const layers=[];
function topLayer(){return layers[layers.length-1]||null}
function closeLayer(L){const i=layers.indexOf(L);if(i<0)return;layers.splice(i,1);L.els.forEach(e=>e.remove());L.onClose&&L.onClose();if(!layers.length)setTimeout(()=>{if(!layers.length&&!UI.open)focusList()},0)}
function closeAllLayers(){while(layers.length)closeLayer(layers[layers.length-1])}
function place(el,anchor,opt={}){
  const r=anchor&&anchor.getBoundingClientRect?anchor.getBoundingClientRect():anchor&&anchor.x!=null?{left:anchor.x,right:anchor.x,top:anchor.y,bottom:anchor.y,width:0,height:0}:{left:innerWidth/2,right:innerWidth/2,top:80,bottom:80,width:0};
  const w=el.offsetWidth,h=el.offsetHeight;
  if(opt.side){let x=r.right+2,y=r.top-5;if(x+w>innerWidth-8)x=r.left-w-2;y=clamp(y,8,Math.max(8,innerHeight-h-8));el.style.left=clamp(x,8,Math.max(8,innerWidth-w-8))+"px";el.style.top=y+"px";return}
  let x=opt.alignRight?r.right-w:r.left,y=r.bottom+4;
  if(opt.above||y+h>innerHeight-8){const ya=r.top-h-4;y=ya>8?ya:Math.max(8,innerHeight-h-8)}
  x=clamp(x,8,Math.max(8,innerWidth-w-8));el.style.left=x+"px";el.style.top=y+"px"}
function popover(anchor,html,opt={}){
  const scrim=document.createElement("div");scrim.className="layer";const el=document.createElement("div");el.className="pop "+(opt.cls||"");el.innerHTML=html;
  document.body.append(scrim,el);place(el,anchor,opt);
  const L={els:[scrim,el],el,onClose:opt.onClose,kind:"pop"};layers.push(L);
  scrim.addEventListener("mousedown",e=>{e.preventDefault();closeLayer(L)});scrim.addEventListener("contextmenu",e=>{e.preventDefault();closeLayer(L)});
  return L}
/* items: {label, key, fn, disabled, danger, sub:[...], check} | "-" | {head} */
function openMenu(anchor,items,opt={}){
  const html=`<div class="menu" role="menu">${items.filter(Boolean).map((it,i)=>it==="-"?"<hr>":it.head?`<div class="mh">${esc(it.head)}</div>`:`<button class="mi${it.danger?" danger":""}" role="menuitem" data-i="${i}" ${it.disabled?"disabled":""}><span style="width:12px;display:inline-block">${it.check?"✓":""}</span><span class="lb">${esc(it.label)}</span>${it.key?`<span class="k">${esc(K(it.key))}</span>`:""}${it.sub?`<span class="ar">›</span>`:""}</button>`).join("")}</div>`;
  const L=popover(anchor,html,{cls:"",...opt});const list=items.filter(Boolean);
  L.el.addEventListener("mousedown",e=>e.preventDefault()); /* QA r1: keep focus in the text field, so Edit ▸ Markdown / Transformations / Find in Text act on it */
  const btns=qsa(".mi",L.el);let cur=-1;
  const act=b=>{const it=list[+b.dataset.i];if(!it||it.disabled)return;if(it.sub){openMenu(b,it.sub,{...opt,sub:true,side:true});return}closeAllLayersOf(L,opt);it.fn&&it.fn()};
  L.el.addEventListener("click",e=>{const b=e.target.closest(".mi");if(b)act(b)});
  L.el.addEventListener("mousemove",e=>{const b=e.target.closest(".mi");if(b){btns.forEach(x=>x.classList.remove("on"));cur=btns.indexOf(b)}});
  L.key=e=>{const en=btns.filter(b=>!b.disabled);if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();let i=en.indexOf(btns[cur]);i=e.key==="ArrowDown"?(i+1)%en.length:(i-1+en.length)%en.length;btns.forEach(x=>x.classList.remove("on"));const b=en[i];if(b){b.classList.add("on");cur=btns.indexOf(b);b.scrollIntoView({block:"nearest"})}return true}
    if(e.key==="Enter"||e.key==="ArrowRight"&&btns[cur]&&list[+btns[cur].dataset.i]?.sub){e.preventDefault();if(btns[cur])act(btns[cur]);return true}return false};
  return L}
function closeAllLayersOf(L,opt){if(opt&&opt.sub){closeAllLayers();return}closeLayer(L)}
function toast(msg,action,ms=4000){const t=document.createElement("div");t.className="toast";const s=document.createElement("span");s.textContent=msg;t.append(s);
  if(action){const b=document.createElement("button");b.textContent=action.label;b.onclick=()=>{t.remove();action.fn()};t.append(b)}
  $("toasts").append(t);while($("toasts").children.length>3)$("toasts").firstChild.remove();setTimeout(()=>t.remove(),action?Math.max(ms,6000):ms)}
const banners={};
function showBanner(key,msg,btn,fn){banners[key]=1;const b=$("banner");b.innerHTML="";const s=document.createElement("span");s.textContent=msg;b.append(s);if(btn){const x=document.createElement("button");x.textContent=btn;x.onclick=fn;b.append(x)}b.hidden=false;b.dataset.key=key}
function hideBanner(key){if($("banner").dataset.key===key)$("banner").hidden=true}
/* dialog: {title, body (html), buttons:[{label, cls, fn(close), keep}], wide, onClose, init(el)} */
function dialog(o){
  const sc=document.createElement("div");sc.className="scrim";sc.innerHTML=`<div class="dlg${o.wide?" wide":""}" role="dialog" aria-modal="true"><div class="dh">${esc(o.title||"")}</div>${o.tabs||""}<div class="db">${o.body||""}</div>${o.buttons&&o.buttons.length?`<div class="df">${o.buttons.map((b,i)=>b==="sp"?`<span class="sp"></span>`:`<button class="btn ${b.cls||""}" data-b="${i}" ${b.disabled?"disabled":""}>${esc(b.label)}</button>`).join("")}</div>`:""}</div>`;
  document.body.append(sc);const L={els:[sc],el:sc.querySelector(".dlg"),onClose:o.onClose,kind:"dlg"};layers.push(L);
  sc.addEventListener("mousedown",e=>{if(e.target===sc){L._down=true}});sc.addEventListener("mouseup",e=>{if(e.target===sc&&L._down&&!o.modal)closeLayer(L);L._down=false});
  const close=()=>closeLayer(L);
  L.el.querySelector(".df")?.addEventListener("click",e=>{const b=e.target.closest("[data-b]");if(!b)return;const def=o.buttons[+b.dataset.b];if(def.fn){const r=def.fn(close,L);if(r===false)return}if(!def.keep)close()});
  L.key=e=>{if(e.key==="Enter"&&!e.isComposing&&e.keyCode!==229&&o.enter&&!(e.target.tagName==="TEXTAREA")){e.preventDefault();const i=o.buttons.findIndex(b=>b.cls&&b.cls.includes("pri"));if(i>=0)L.el.querySelector(`[data-b="${i}"]`)?.click();return true}return false};
  o.init&&o.init(L.el,close,L);
  setTimeout(()=>{const f=L.el.querySelector("[autofocus]")||L.el.querySelector(".df .pri");f&&f.focus()},0);
  return L}
function confirmDlg(title,body,okLabel,fn,danger){return dialog({title,body:`<p>${esc(body)}</p>`,enter:true,buttons:[{label:T("Cancel","取消")},{label:okLabel,cls:danger?"danger pri":"pri",fn}]})}

/* ---------- targets of item commands ---------- */
function targetIds(){if(UI.open)return[UI.open];return[...UI.sel].filter(id=>TK(id))}
function targetTasks(){return targetIds().map(TK).filter(t=>t&&t.type!=="heading")}
function defaultCtx(label){const tasks=targetTasks();return{tasks,apply:fn=>{commitCard();mutate(label,()=>tasks.forEach(t=>{const cur=TK(t.id);if(cur)fn(cur)}));reopenCardSnap()}}}
function anchorFor(){const id=UI.open||[...UI.sel][0];const el=id&&qs(`[data-id="${id}"]`,$("list"));if(el){const r=el.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight)return{x:Math.min(r.left+40,innerWidth-280),y:Math.min(r.bottom,innerHeight-60)}}return $("bWhen")}

/* ---------- calendar grid used by When and Deadline ---------- */
function calHTML(month,sel,opt={}){
  const td=today();const [y,m]=month.split("-").map(Number);const first=`${y}-${pad(m)}-01`;const ws=DB.settings.weekStart;
  let d=addDays(first,-((dow(first)-ws+7)%7));const wd=[...Array(7)].map((_,i)=>T(WDS_EN[(i+ws)%7],WDS_ZH[(i+ws)%7]));
  let h=`<div class="cal"><div class="ch"><button data-calp title="${esc(T("Previous month","上个月"))}">${ic("chevl")}</button><span>${esc(ZH()?`${y}年${m}月`:`${MON_EN[m-1]} ${y}`)}</span><button data-caln title="${esc(T("Next month","下个月"))}">${ic("chev")}</button></div><div class="cg">${wd.map(w=>`<div class="wd">${esc(w)}</div>`).join("")}`;
  for(let i=0;i<42;i++){const inM=d.slice(0,7)===month.slice(0,7);if(i>=35&&!inM&&d.slice(0,7)>month.slice(0,7))break;
    const cls=["d"];if(d<td&&!opt.allowPast)cls.push("past");if(d===td)cls.push("today");if(d===sel)cls.push("on");
    h+=`<button class="${cls.join(" ")}" data-d="${d}" ${d<td&&!opt.allowPast?"disabled":""} style="${inM?"":"opacity:.45"}">${d===td&&d!==sel?ic("today"):+d.slice(8)}</button>`;d=addDays(d,1)}
  return h+`</div></div>`}
function wireCal(root,state,onPick,opt){const draw=()=>{qs(".calwrap",root).innerHTML=calHTML(state.month,state.sel,opt)};draw();
  root.addEventListener("click",e=>{if(e.target.closest("[data-calp]")){state.month=addMonths(state.month,-1);draw()}else if(e.target.closest("[data-caln]")){state.month=addMonths(state.month,1);draw()}else{const b=e.target.closest("[data-d]");if(b&&!b.disabled)onPick(b.dataset.d)}});return draw}

/* ---------- When ---------- */
function openWhen(anchor,ctx){
  ctx=ctx||defaultCtx(T("When","时间"));if(!ctx.tasks.length){toast(T("Select a to-do first.","请先选择一个待办事项。"));return}
  const t0=ctx.tasks[0],td=today();const cur=t0.date&&t0.date>td?t0.date:null;
  const html=`<div class="whenpop"><div class="wt">${esc(T("When","时间"))}</div><input class="nl uc" data-no-i18n placeholder="${esc(T("Type a date: tom, next fri, in 3 days…","输入日期：明天、下周五、3天后…"))}" autofocus><div class="nlr"></div>
   <button class="opt" data-w="today"><span class="star" style="color:var(--today)">${ic("today")}</span>${esc(T("Today","今天"))}${t0.date&&t0.date<=td&&!t0.evening?`<span class="ck">✓</span>`:""}</button>
   <button class="opt" data-w="evening"><span style="color:var(--evening)">${ic("evening")}</span>${esc(T("This Evening","今晚"))}${t0.date&&t0.date<=td&&t0.evening?`<span class="ck">✓</span>`:""}</button>
   <div class="calwrap"></div>
   <button class="opt" data-w="someday"><span>${ic("someday")}</span>${esc(T("Someday","某天"))}${t0.start==="someday"&&!t0.date?`<span class="ck">✓</span>`:""}</button>
   <div class="rem"><span style="color:var(--muted)">${ic("bell")}</span><span>${esc(T("Reminder","提醒"))}</span><input type="time" data-rem value="${t0.reminder||""}"></div>
   <div class="row2"><button data-w="clear">${esc(T("Clear","清除"))}</button></div></div>`;
  const L=popover(anchor,html,{cls:""});const root=L.el;const inp=qs("input.nl",root),out=qs(".nlr",root);
  const state={month:(cur||td).slice(0,7)+"-01",sel:cur};
  let finished=false;
  const finish=(kind,date,time)=>{finished=true;closeLayer(L);ctx.apply(t=>{setWhen(t,kind,date);if(time!==undefined)t.reminder=time||null;else if(remPend!==undefined&&kind!=="someday"&&kind!=="clear")t.reminder=remPend||null});ctx.after&&ctx.after()};
  wireCal(root,state,d=>finish(d===td?"today":"date",d));
  place(root,anchor); /* QA r1: re-place once the calendar is drawn, so the popover never runs off the bottom */
  root.addEventListener("click",e=>{const b=e.target.closest("[data-w]");if(b)finish(b.dataset.w)});
  /* QA r1: a typed time fires change after the first minute digit (0930 gave 09:03); keep it pending and commit on Enter or when the popover closes */
  const remIn=qs("[data-rem]",root);let remPend;let remDone=false;
  const remCommit=()=>{if(remDone||remPend===undefined)return;remDone=true;const tm=remPend||null;ctx.apply(t=>{t.reminder=tm;if(tm&&!t.date&&!t.rep)setWhen(t,"today")});ctx.after&&ctx.after()};
  remIn.addEventListener("change",()=>{const v=remIn.value;if(!v||okTime(v))remPend=v});
  remIn.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.isComposing&&e.keyCode!==229){e.preventDefault();e.stopPropagation();const v=remIn.value;if(!v||okTime(v))remPend=v;closeLayer(L)}});
  L.onClose=()=>{if(!finished)remCommit()};
  let parsed=null;
  inp.addEventListener("input",()=>{parsed=parseWhen(inp.value);out.innerHTML=parsed?`→ <b>${esc(whenLabel(parsed))}</b>${parsed.time?" · "+esc(timeStr(parsed.time)):""}`:inp.value.trim()?esc(T("Not a date I know","无法识别的日期")):"";if(parsed&&parsed.date){state.month=parsed.date.slice(0,7)+"-01";state.sel=parsed.date;qs(".calwrap",root).innerHTML=calHTML(state.month,state.sel)}});
  inp.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.isComposing&&e.keyCode!==229){e.preventDefault();e.stopPropagation();if(parsed)finish(parsed.kind,parsed.date,parsed.time||undefined);else if(!inp.value.trim())closeLayer(L)}});
  inp.focus();setTimeout(()=>{if(document.activeElement!==inp&&inp.isConnected&&!document.activeElement.closest(".pop"))inp.focus()},0);return L}
/* ---------- Deadline ---------- */
function openDeadline(anchor,ctx){
  ctx=ctx||defaultCtx(T("Deadline","截止日期"));if(!ctx.tasks.length){toast(T("Select a to-do first.","请先选择一个待办事项。"));return}
  const t0=ctx.tasks[0],td=today();
  const html=`<div class="whenpop"><div class="wt">${esc(T("Deadline","截止日期"))}</div><input class="nl uc" data-no-i18n placeholder="${esc(T("Type a date: fri, dec 24, in 2 weeks…","输入日期：周五、12月24日…"))}"><div class="nlr"></div><div class="calwrap"></div><div class="row2"><button data-dclear>${esc(T("Clear","清除"))}</button></div></div>`;
  const L=popover(anchor,html);const root=L.el;const inp=qs("input.nl",root),out=qs(".nlr",root);
  const state={month:(t0.deadline||td).slice(0,7)+"-01",sel:t0.deadline};
  const finish=d=>{closeLayer(L);ctx.apply(t=>{t.deadline=d});ctx.after&&ctx.after()};
  wireCal(root,state,finish,{allowPast:true});
  place(root,anchor); /* QA r1: same as When */
  qs("[data-dclear]",root).onclick=()=>finish(null);
  let parsed=null;
  inp.addEventListener("input",()=>{parsed=parseWhen(inp.value);if(parsed&&(parsed.kind==="today"||parsed.kind==="evening"))parsed={kind:"date",date:td};if(parsed&&parsed.kind!=="date"&&parsed.kind!=="clear")parsed=null;out.innerHTML=parsed?`→ <b>${esc(parsed.kind==="clear"?T("Clear","清除"):longDate(parsed.date))}</b>`:inp.value.trim()?esc(T("Not a date I know","无法识别的日期")):"";if(parsed&&parsed.date){state.month=parsed.date.slice(0,7)+"-01";state.sel=parsed.date;qs(".calwrap",root).innerHTML=calHTML(state.month,state.sel,{allowPast:true})}});
  inp.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.isComposing&&e.keyCode!==229){e.preventDefault();e.stopPropagation();if(parsed)finish(parsed.kind==="clear"?null:parsed.date)}});
  inp.focus();setTimeout(()=>{if(document.activeElement!==inp&&inp.isConnected&&!document.activeElement.closest(".pop"))inp.focus()},0);return L}
/* ---------- Move ---------- */
function moveTargets(){const out=[{k:"inbox",label:T("Inbox","收件箱"),icon:ic("inbox"),dest:{inbox:true}}];
  const ps=openProjects().filter(p=>p.status==="open");
  for(const p of ps.filter(p=>!p.area).sort(byIdx)){out.push({k:"p:"+p.id,label:p.title||T("New Project","新建项目"),icon:pie(projectProgress(p)),dest:{project:p.id},uc:1});for(const h of headingsOf(p.id).filter(h=>!h.arch))out.push({k:"h:"+h.id,label:h.title||T("New Heading","新建标题"),icon:"",dest:{project:p.id,heading:h.id},ind:2,uc:1})}
  for(const a of areasSorted()){out.push({k:"a:"+a.id,label:a.title||T("New Area","新建区域"),icon:ic("area"),dest:{area:a.id},uc:1});for(const p of ps.filter(p=>p.area===a.id).sort(byIdx)){out.push({k:"p:"+p.id,label:p.title||T("New Project","新建项目"),icon:pie(projectProgress(p)),dest:{project:p.id},ind:1,uc:1});for(const h of headingsOf(p.id).filter(h=>!h.arch))out.push({k:"h:"+h.id,label:h.title||T("New Heading","新建标题"),icon:"",dest:{project:p.id,heading:h.id},ind:2,uc:1})}}
  return out}
function openMove(anchor,ctx){
  ctx=ctx||defaultCtx(T("Move","移动"));if(!ctx.tasks.length){toast(T("Select a to-do first.","请先选择一个待办事项。"));return}
  const onlyProjects=ctx.tasks.every(t=>t.type==="project");
  let all=moveTargets();if(onlyProjects)all=[{k:"none",label:T("No Area","无区域"),icon:ic("circle"),dest:{none:true}},...all.filter(x=>x.k.startsWith("a:"))];
  const L=popover(anchor,`<div class="listpop"><input class="q uc" data-no-i18n placeholder="${esc(T("Move to…","移动到…"))}"><div class="lst"></div></div>`);
  const inp=qs("input.q",L.el),lst=qs(".lst",L.el);let cur=0,shown=[];
  /* QA r1: the original's Move popover also has No Project (remove the parent) and New Project “…” for a typed name */
  if(!onlyProjects&&ctx.tasks.some(t=>t.project||t.area))all.splice(1,0,{k:"none",label:T("No Project","没有项目"),icon:ic("circle"),dest:{none:true}});
  const draw=()=>{const raw=inp.value.trim(),q=raw.toLowerCase();shown=q?all.filter(x=>x.label.toLowerCase().includes(q)):all;
    if(raw&&!onlyProjects&&!all.some(x=>x.k.startsWith("p:")&&x.label.toLowerCase()===q))shown=[...shown,{k:"new",label:(ZH()?`新建项目 “${raw}”`:`New Project “${raw}”`),icon:ic("plus"),newProj:raw.slice(0,400)}];
    cur=clamp(cur,0,Math.max(0,shown.length-1));
    lst.innerHTML=shown.map((x,i)=>`<button class="li${x.ind===1?" ind":x.ind===2?" ind2":""}${i===cur?" on":""}" data-i="${i}">${x.icon}<span class="nm${x.uc?" uc":""}" ${x.uc?"data-no-i18n":""}>${esc(x.label)}</span></button>`).join("")||`<div class="note">${esc(T("No matching list","没有匹配的列表"))}</div>`};
  const pick=x=>{if(!x)return;closeLayer(L);if(x.newProj){let pid=null;ctx.apply(t=>{if(!pid)pid=newTask({type:"project",title:x.newProj,start:"anytime",idx:maxIdx(openProjects())}).id;moveTo(t,{project:pid})});ctx.after&&ctx.after();if(!ctx.quiet)toast(T("Moved to ","已移动到 ")+x.newProj);return}
    ctx.apply(t=>moveTo(t,x.dest));ctx.after&&ctx.after();if(!ctx.quiet)toast(T("Moved to ","已移动到 ")+x.label)};
  draw();inp.addEventListener("input",()=>{cur=0;draw()});
  lst.addEventListener("click",e=>{const b=e.target.closest("[data-i]");if(b)pick(shown[+b.dataset.i])});
  inp.addEventListener("keydown",e=>{if(e.isComposing||e.keyCode===229)return;if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();cur=clamp(cur+(e.key==="ArrowDown"?1:-1),0,shown.length-1);draw();qs(".li.on",lst)?.scrollIntoView({block:"nearest"})}else if(e.key==="Enter"){e.preventDefault();e.stopPropagation();pick(shown[cur])}});
  inp.focus();setTimeout(()=>{if(document.activeElement!==inp&&inp.isConnected&&!document.activeElement.closest(".pop"))inp.focus()},0);return L}
/* ---------- Tags ---------- */
function openTags(anchor,ctx){
  ctx=ctx||defaultCtx(T("Tags","标签"));if(!ctx.tasks.length){toast(T("Select a to-do first.","请先选择一个待办事项。"));return}
  const L=popover(anchor,`<div class="listpop"><input class="q uc" data-no-i18n placeholder="${esc(T("Tags","标签"))}"><div class="lst"></div><div class="foot"><button class="btn" data-mgr>${esc(T("Manage Tags…","管理标签…"))}</button></div></div>`);
  const inp=qs("input.q",L.el),lst=qs(".lst",L.el);let cur=0,shown=[];
  const has=g=>ctx.tasks.every(t=>t.tags.includes(g));
  const depth=g=>{let n=0,x=TG(g.parent);while(x&&n<10){n++;x=TG(x.parent)}return n};
  const ordered=()=>{const out=[];const walk=(p,d)=>{for(const g of tagsSorted().filter(g=>(g.parent||null)===p)){out.push(g);walk(g.id,d+1)}};walk(null,0);return out};
  const draw=()=>{const q=inp.value.trim().toLowerCase();shown=ordered().filter(g=>!q||g.title.toLowerCase().includes(q)).map(g=>({g}));if(q&&!tagByTitle(q))shown.push({nw:inp.value.trim()});cur=clamp(cur,0,Math.max(0,shown.length-1));
    lst.innerHTML=shown.map((x,i)=>x.nw?`<button class="li${i===cur?" on":""}" data-i="${i}"><span class="ck">+</span><span class="nm">${esc(T("New Tag ","新建标签 "))}“<span class="uc" data-no-i18n>${esc(x.nw)}</span>”</span></button>`:`<button class="li${i===cur?" on":""}" data-i="${i}" style="padding-left:${8+depth(x.g)*16}px"><span class="ck">${has(x.g.id)?"✓":""}</span><span class="nm uc" data-no-i18n>${esc(x.g.title)}</span>${x.g.key?`<span style="opacity:.6;font-size:11px">${esc(K("⌃"))}${esc(x.g.key.toUpperCase())}</span>`:""}</button>`).join("")||`<div class="note">${esc(T("Type to create a tag","输入名字新建标签"))}</div>`};
  const toggle=x=>{if(!x)return;let gid;if(x.nw){commitCard();mutate(T("New Tag","新建标签"),()=>{const g=ensureTag(x.nw);gid=g.id;ctx.tasks.forEach(t=>{const c=TK(t.id)||t;if(!c.tags.includes(g.id))c.tags.push(g.id)})},{noRender:!!ctx.draft});if(ctx.draft){const g=tagByTitle(x.nw);if(g&&!ctx.tasks[0].tags.includes(g.id))ctx.tasks[0].tags.push(g.id)}reopenCardSnap();inp.value=""}
    else{const on=has(x.g.id);ctx.apply(t=>{if(on)t.tags=t.tags.filter(z=>z!==x.g.id);else if(!t.tags.includes(x.g.id))t.tags.push(x.g.id)})}
    ctx.after&&ctx.after();ctx.tasks=ctx.tasks.map(t=>ctx.draft?t:(TK(t.id)||t));draw();inp.focus()};
  draw();place(L.el,anchor);/* QA r2: placed after the tag list is drawn, so Manage Tags… stays on screen for the last rows */inp.addEventListener("input",()=>{cur=0;draw()});
  lst.addEventListener("click",e=>{const b=e.target.closest("[data-i]");if(b){cur=+b.dataset.i;toggle(shown[cur])}});
  qs("[data-mgr]",L.el).onclick=()=>{closeLayer(L);openTagManager()};
  inp.addEventListener("keydown",e=>{if(e.isComposing||e.keyCode===229)return;if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();cur=clamp(cur+(e.key==="ArrowDown"?1:-1),0,shown.length-1);draw()}else if(e.key==="Enter"){e.preventDefault();e.stopPropagation();toggle(shown[cur])}});
  inp.focus();setTimeout(()=>{if(document.activeElement!==inp&&inp.isConnected&&!document.activeElement.closest(".pop"))inp.focus()},0);return L}
/* ---------- Repeat ---------- */
function openRepeat(tid){
  const t=TK(tid);if(!t||t.type==="heading"){toast(T("Select a to-do first.","请先选择一个待办事项。"));return}
  if(t.tpl&&TK(t.tpl)){openRepeat(t.tpl);return}
  if(t.type==="todo"&&t.project&&TK(t.project)?.rep){toast(T("To-dos inside a repeating project can't repeat on their own.","重复项目里的待办不能单独重复。"));return}
  const r=t.rep?{...t.rep}:{mode:"sched",unit:"week",every:1,wd:[dow(t.date&&t.date>today()?t.date:today())],md:[],anchor:t.date&&t.date>today()?t.date:today(),dl:false,early:0,paused:false};
  const ws=DB.settings.weekStart;const wdBtns=[...Array(7)].map((_,i)=>(i+ws)%7);
  const body=`<div style="display:flex;gap:6px;margin-bottom:10px"><button class="btn${r.mode==="after"?" pri":""}" data-mode="after">${esc(T("After Completion","完成后"))}</button><button class="btn${r.mode==="sched"?" pri":""}" data-mode="sched">${esc(T("On a Schedule","按计划"))}</button></div>
   <p class="muted" data-expl></p>
   <label class="opt">${esc(T("Every","每"))} <input type="number" min="1" max="999" value="${r.every}" data-every style="width:64px"> <select data-unit>${UNITS.map(u=>`<option value="${u}" ${u===r.unit?"selected":""}>${esc({day:T("day(s)","天"),week:T("week(s)","周"),month:T("month(s)","个月"),year:T("year(s)","年")}[u])}</option>`).join("")}</select></label>
   <div data-wdrow style="display:flex;gap:4px;flex-wrap:wrap;margin:6px 0">${wdBtns.map(w=>`<button class="btn${r.wd.includes(w)?" pri":""}" data-wd="${w}" style="padding:0 8px">${esc(T(WDS_EN[w],"周"+WDS_ZH[w]))}</button>`).join("")}</div>
   <div data-mdrow style="margin:6px 0"><label class="opt">${esc(T("On day","在每月"))} <input type="text" data-md value="${esc(r.md.map(d=>d===-1?"last":d).join(", "))}" placeholder="${esc(T("e.g. 1, 15, last","例如 1, 15, last"))}" style="width:140px"> <span class="muted">${esc(T("of the month","日"))}</span></label></div>
   <label class="opt">${esc(T("Starting","开始于"))} <input type="date" data-anchor value="${r.anchor}"></label>
   <label class="opt"><input type="checkbox" data-dl ${r.dl?"checked":""}> ${esc(T("Add deadlines","添加截止日期"))} · <input type="number" min="0" max="365" value="${r.early}" data-early style="width:56px"> ${esc(T("days earlier in Today","天前出现在今天"))}</label>
   <label class="opt">${esc(T("Ends","结束于"))} <input type="date" data-end value="${r.end||""}"> <span class="muted">${esc(T("(optional)","（可选）"))}</span></label>
   ${t.rep?`<div class="sec">${esc(T("This template","此模板"))}</div><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn" data-next>${esc(T("Create Next Copy","创建下一个副本"))}</button><button class="btn" data-pause>${esc(r.paused?T("Resume","继续"):T("Pause","暂停"))}</button><button class="btn" data-stop>${esc(T("Stop Repeating","停止重复"))}</button></div>`:""}`;
  const L=dialog({title:T("Repeat","重复"),body,enter:true,buttons:[{label:T("Cancel","取消")},{label:T("OK","好"),cls:"pri",fn:()=>save()}],init(el){
    const sync=()=>{qsa("[data-mode]",el).forEach(b=>b.classList.toggle("pri",b.dataset.mode===r.mode));qs("[data-wdrow]",el).hidden=!(r.mode==="sched"&&r.unit==="week");qs("[data-mdrow]",el).hidden=!(r.mode==="sched"&&r.unit==="month");
      qs("[data-expl]",el).textContent=r.mode==="after"?T("You'll get a new copy a set time after you complete the previous one.","完成上一个后，过一段时间会出现新的副本。"):T("You'll get a new copy regularly, no matter if you've completed the previous one or not.","无论上一个是否完成，都会按计划出现新的副本。")};
    el.addEventListener("click",e=>{const m=e.target.closest("[data-mode]");if(m){r.mode=m.dataset.mode;sync()}const w=e.target.closest("[data-wd]");if(w){const n=+w.dataset.wd;r.wd=r.wd.includes(n)?r.wd.filter(x=>x!==n):[...r.wd,n];w.classList.toggle("pri")}
      if(e.target.closest("[data-next]")){closeLayer(L);mutate(T("Create Next Copy","创建下一个副本"),()=>{const tp=TK(tid);const occ=tp.rep.next||nextOcc(today(),tp.rep,true);if(occ)makeInstance(tp,occ)});}
      if(e.target.closest("[data-pause]")){closeLayer(L);mutate(r.paused?T("Resume","继续"):T("Pause","暂停"),()=>{const tp=TK(tid);tp.rep.paused=!tp.rep.paused;if(!tp.rep.paused)runRepeats()})}
      if(e.target.closest("[data-stop]")){closeLayer(L);mutate(T("Stop Repeating","停止重复"),()=>{const tp=TK(tid);tp.rep=null;if(!tp.date)tp.start="anytime"})}});
    qs("[data-unit]",el).onchange=e=>{r.unit=e.target.value;sync()};sync()}});
  function save(){const el=L.el;r.every=int(qs("[data-every]",el).value,1,999,1);const a=qs("[data-anchor]",el).value;r.anchor=okDate(a)?a:today();r.dl=qs("[data-dl]",el).checked;r.early=int(qs("[data-early]",el).value,0,365,0);const en=qs("[data-end]",el).value;r.end=okDate(en)?en:null;
    r.md=qs("[data-md]",el).value.split(/[,，\s]+/).map(x=>/^(last|最后)/i.test(x)?-1:int(x,1,31,0)).filter(Boolean);
    if(r.unit==="week"&&!r.wd.length)r.wd=[dow(r.anchor)];
    commitCard();if(UI.open===tid)closeCard();
    mutate(T("Repeat","重复"),()=>{const tp=TK(tid);const was=!!tp.rep;tp.rep=cleanRule({...r,next:null});if(tp.rep.mode==="after")tp.rep.next=r.anchor;else tp.rep.next=nextOcc(r.anchor,tp.rep,true);tp.date=null;tp.evening=false;if(tp.start==="inbox")tp.start="anytime";if(!was)tp.status="open";runRepeats()});
    toast(T("Repeating: ","重复：")+ruleText(TK(tid).rep))}
}

/* ---------- Quick Find ---------- */
let QF=null;
function openQuickFind(initial=""){
  if(QF){qs("input",QF.el).focus();return}
  closeCard();
  const el=document.createElement("div");el.className="qf";el.innerHTML=`<div class="qin">${ic("search")}<input class="uc" data-no-i18n placeholder="${esc(T("Quick Find","快速查找"))}" spellcheck="false" autocomplete="off"></div><div class="res"></div><div class="hint">${esc(T("Lists, tags and to-dos · ↑↓ to choose · Return to open","列表、标签和待办 · ↑↓ 选择 · 回车打开"))}</div>`;
  const scrim=document.createElement("div");scrim.className="layer";document.body.append(scrim,el);
  const L={els:[scrim,el],el,kind:"qf",onClose:()=>{QF=null}};layers.push(L);QF=L;
  scrim.addEventListener("mousedown",e=>{e.preventDefault();closeLayer(L)});
  const inp=qs("input",el),res=qs(".res",el);inp.value=initial;let rows=[],cur=0;
  const draw=()=>{rows=quickFindResults(inp.value);cur=clamp(cur,0,Math.max(0,rows.length-1));let h="",last="";
    rows.forEach((r,i)=>{if(r.group!==last){h+=`<div class="rh">${esc(r.group)}</div>`;last=r.group}h+=`<button class="r${i===cur?" on":""}${r.ai?" ai":""}" data-i="${i}">${r.icon||""}<span class="nm${r.uc?" uc":""}" ${r.uc?"data-no-i18n":""}>${r.html||esc(r.label)}</span>${r.sub?`<span class="sub uc" data-no-i18n>${esc(r.sub)}</span>`:""}${r.key?`<span class="k">${esc(K(r.key))}</span>`:""}</button>`});
    res.innerHTML=h||`<div class="rh">${esc(T("Type to find lists, tags and to-dos, or a command.","输入以查找列表、标签、待办或命令。"))}</div>`};
  const pick=r=>{if(!r)return;closeLayer(L);r.fn()};
  inp.addEventListener("input",()=>{cur=0;draw()});
  res.addEventListener("click",e=>{const b=e.target.closest("[data-i]");if(b)pick(rows[+b.dataset.i])});
  res.addEventListener("mousemove",e=>{const b=e.target.closest("[data-i]");if(b&&+b.dataset.i!==cur){cur=+b.dataset.i;qsa(".r",res).forEach((x,i)=>x.classList.toggle("on",i===cur))}});
  inp.addEventListener("keydown",e=>{if(e.isComposing||e.keyCode===229)return;if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();cur=clamp(cur+(e.key==="ArrowDown"?1:-1),0,rows.length-1);qsa(".r",res).forEach((x,i)=>x.classList.toggle("on",i===cur));qsa(".r",res)[cur]?.scrollIntoView({block:"nearest"})}
    else if(e.key==="Enter"){e.preventDefault();e.stopPropagation();pick(rows[cur])}else if(e.key==="Escape"){e.preventDefault();e.stopPropagation();closeLayer(L)}});
  draw();inp.focus();{const p=inp.value.length;inp.setSelectionRange(p,p)}
}
function quickFindResults(q){
  q=String(q||"").trim();const ql=q.toLowerCase();const out=[];const m=s=>s&&s.toLowerCase().includes(ql);
  const lists=[["inbox","⌘1"],["today","⌘2"],["upcoming","⌘3"],["anytime","⌘4"],["someday","⌘5"],["logbook","⌘6"],["trash"],["tomorrow"],["deadlines"],["repeating"],["allprojects"],["loggedprojects"]];
  const enNames={inbox:"inbox",today:"today",upcoming:"upcoming scheduled",anytime:"anytime",someday:"someday",logbook:"logbook logged",trash:"trash",tomorrow:"tomorrow",deadlines:"deadlines",repeating:"repeating repeat",allprojects:"all projects",loggedprojects:"logged projects"};
  if(!q){for(const [k,key] of lists.slice(0,6))out.push({group:T("Lists","列表"),label:T(BUILTIN[k][0],BUILTIN[k][1]),icon:ic(BUILTIN[k][2]),key,fn:()=>go({type:k})});return out}
  for(const [k,key] of lists){if(enNames[k].startsWith(ql)||enNames[k].split(" ").some(w=>w.startsWith(ql))||BUILTIN[k][1].includes(q)||T(BUILTIN[k][0],BUILTIN[k][1]).toLowerCase().startsWith(ql))out.push({group:T("Lists","列表"),label:T(BUILTIN[k][0],BUILTIN[k][1]),icon:ic(BUILTIN[k][2]),key,fn:()=>go({type:k})})}
  for(const p of projects().filter(p=>!p.trashed&&m(p.title)).slice(0,8))out.push({group:T("Projects and Areas","项目和区域"),label:p.title,uc:1,icon:pie(projectProgress(p)),sub:p.area?AR(p.area)?.title:p.logged?T("Logbook","日志簿"):"",fn:()=>go({type:"project",id:p.id})});
  for(const a of areasSorted().filter(a=>m(a.title)).slice(0,6))out.push({group:T("Projects and Areas","项目和区域"),label:a.title,uc:1,icon:ic("area"),fn:()=>go({type:"area",id:a.id})});
  for(const h of allTasks().filter(h=>h.type==="heading"&&!h.trashed&&m(h.title)).slice(0,5))out.push({group:T("Headings","标题"),label:h.title,uc:1,icon:`<span style="color:var(--accent)">${ic("heading")}</span>`,sub:TK(h.project)?.title,fn:()=>{go({type:"project",id:h.project});selectOnly(h.id)}});
  for(const g of tagsSorted().filter(g=>m(g.title)).slice(0,6))out.push({group:T("Tags","标签"),label:g.title,uc:1,icon:`<span style="color:var(--muted)">${ic("tag")}</span>`,fn:()=>go({type:"tag",id:g.id})});
  const ts=searchTasks(q,8);for(const t of ts)out.push({group:T("To-Dos","待办事项"),label:t.title||T("New To-Do","新建待办事项"),uc:1,icon:t.type==="project"?pie(projectProgress(t)):`<span class="cb${t.status==="done"?" on":""}" style="width:13px;height:13px">${ic("check")}</span>`,sub:t.logged?T("Logbook","日志簿"):parentName(t),fn:()=>reveal(t.id)});
  for(const c of commandMatches(ql).slice(0,6))out.push({group:T("Commands","命令"),label:c.label,icon:`<span style="color:var(--muted)">${ic("cmd")}</span>`,key:c.key,fn:c.fn});
  out.push({group:T("More","更多"),label:T("Continue Search","继续搜索"),icon:`<span style="color:var(--muted)">${ic("search")}</span>`,fn:()=>go({type:"search",q})});
  out.push({group:T("More","更多"),html:`${esc(T("Ask Claude to: ","让 Claude："))}<span class="uc" data-no-i18n>${esc(q)}</span>`,label:q,ai:1,icon:ic("spark"),key:"⌘J",fn:()=>askClaude(q)});
  return out}
function reveal(id){const t=TK(id);if(!t)return;let v;
  if(t.trashed)v={type:"trash"};else if(t.logged)v={type:"logbook"};else if(t.type==="project")v={type:"project",id:t.id};else if(t.project)v={type:"project",id:t.project};else if(t.area)v={type:"area",id:t.area};else if(t.rep)v={type:"repeating"};else if(inInbox(t))v={type:"inbox"};else if(inTodayList(t))v={type:"today"};else if(upcomingDate(t))v={type:"upcoming"};else if(t.start==="someday")v={type:"someday"};else v={type:"anytime"};
  if(t.type==="project"&&!t.trashed){go(v);return}
  if(t.type==="todo"&&t.project&&!t.trashed&&!t.logged){const later=(t.date&&t.date>today())||(t.start==="someday"&&!t.date)||t.rep;if(later)UI.showLater[t.project]=true}
  go(v);selectOnly(id)}
function selectOnly(id){UI.sel=new Set([id]);UI.anchor=id;render();const el=qs(`[data-id="${id}"],[data-hid="${id}"]`,$("list"));if(el)el.scrollIntoView({block:"center"})}

/* ---------- Quick Entry ---------- */
function openQuickEntry(opt={}){
  if(topLayer()&&topLayer().kind==="qe"){qs(".ctitle",topLayer().el)?.focus();return}
  closeCard();
  const v=UI.view;const draft={id:"draft",type:"todo",title:opt.title||"",notes:opt.notes||"",tags:[],cl:[],start:"inbox",date:null,evening:false,deadline:null,reminder:null,project:null,heading:null,area:null,status:"open"};
  if(v.type==="project"&&TK(v.id)){draft.project=v.id;draft.start="anytime"}else if(v.type==="area"){draft.area=v.id;draft.start="anytime"}else if(DB.settings.qeDest==="today")setWhen(draft,"today");
  const el=document.createElement("div");el.className="qe";const scrim=document.createElement("div");scrim.className="scrim";scrim.style.background="transparent";scrim.style.zIndex=74;
  document.body.append(scrim,el);const L={els:[scrim,el],el,kind:"qe"};layers.push(L);
  scrim.addEventListener("mousedown",e=>{if(e.target===scrim){e.preventDefault();if(!draft.title.trim()&&!draft.notes.trim())closeLayer(L)}});
  const ctx={draft:true,get tasks(){return[draft]},set tasks(x){},apply:fn=>{fn(draft);draw()},after:()=>{},quiet:true};
  const dest=()=>draft.project?{icon:pie(0),label:TK(draft.project)?.title||T("New Project","新建项目")}:draft.area?{icon:ic("area"),label:AR(draft.area)?.title||""}:{icon:ic("inbox"),label:T("Inbox","收件箱")};
  function draw(){const keepT=qs(".ctitle",el)?.value,keepN=qs(".cnotes",el)?.value;const focusN=document.activeElement&&document.activeElement.classList.contains("cnotes");
    const td=today();const chips=[];if(draft.date||draft.start==="someday")chips.push(`<button class="chip" data-qw>${draft.date&&draft.date<=td?(draft.evening?`<span class="moon">${ic("evening")}</span>${esc(T("This Evening","今晚"))}`:`<span class="star">${ic("today")}</span>${esc(T("Today","今天"))}`):draft.date?ic("cal")+esc(niceDate(draft.date,{long:1})):ic("someday")+esc(T("Someday","某天"))}${draft.reminder?" · "+esc(timeStr(draft.reminder)):""}</button>`);
    for(const g of draft.tags)chips.push(`<span class="chip tag"><span class="uc" data-no-i18n>${esc(TG(g)?.title||"")}</span><span class="x" data-qtagx="${g}">${ic("x")}</span></span>`);
    if(draft.deadline)chips.push(`<button class="chip dl" data-qd>${ic("flag")}${esc(niceDate(draft.deadline,{long:1}))}</button>`);
    const d=dest();
    el.innerHTML=`<div class="card"><div class="ctop"><span class="cb"></span><textarea class="ctitle uc" data-no-i18n rows="1" placeholder="${esc(T("New To-Do","新建待办事项"))}"></textarea></div><textarea class="cnotes uc" data-no-i18n rows="2" placeholder="${esc(T("Notes","备注"))}"></textarea>
      ${draft.cl.length?`<div class="cl">${draft.cl.map((c,i)=>`<div class="cli"><span class="cb round"></span><input class="uc" data-no-i18n data-qci="${i}" value="${esc(c.t)}" placeholder="${esc(T("Checklist item","检查列表项目"))}"></div>`).join("")}</div>`:""}
      ${chips.length?`<div class="crow">${chips.join("")}</div>`:""}</div>
      <div class="qefoot"><button class="qelist" data-qlist>${d.icon}<span class="uc" data-no-i18n>${esc(d.label)}</span></button><span class="sp"></span>
      <button class="ib" data-qwhen title="${esc(T("When","时间"))}">${ic("cal")}</button><button class="ib" data-qtags title="${esc(T("Tags","标签"))}">${ic("tag")}</button><button class="ib" data-qcl title="${esc(T("Checklist","检查列表"))}">${ic("checklist")}</button><button class="ib" data-qdl title="${esc(T("Deadline","截止日期"))}">${ic("flag")}</button>
      <button class="ib" data-qai title="${esc(T("Fill in with Claude","用 Claude 填写"))}">${ic("spark")}</button><button class="btn pri" data-qsave>${esc(T("Save","存储"))}</button></div><div class="qestatus muted" data-qst></div>`;
    const ti=qs(".ctitle",el),no=qs(".cnotes",el);ti.value=keepT??draft.title;no.value=keepN??draft.notes;autoGrow(ti);autoGrow(no);
    ti.oninput=()=>{draft.title=ti.value.replace(/\n/g," ");autoGrow(ti)};no.oninput=()=>{draft.notes=no.value;autoGrow(no)};
    qsa("[data-qci]",el).forEach(inp=>{inp.oninput=()=>{draft.cl[+inp.dataset.qci].t=inp.value};inp.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing&&e.keyCode!==229){e.preventDefault();const i=+inp.dataset.qci;draft.cl.splice(i+1,0,{id:uid(),t:"",d:0});draw();qs(`[data-qci="${i+1}"]`,el)?.focus()}else if(e.key==="Backspace"&&!inp.value){e.preventDefault();const i=+inp.dataset.qci;draft.cl.splice(i,1);draw();(qs(`[data-qci="${Math.max(0,i-1)}"]`,el)||qs(".cnotes",el)).focus()}}});
    ti.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing&&e.keyCode!==229){e.preventDefault();e.stopPropagation();save()}};
    if(focusN)no.focus();
  }
  function save(){if(!draft.title.trim()&&!draft.notes.trim()&&!draft.cl.some(c=>c.t.trim())){closeLayer(L);return}
    mutate(T("Quick Entry","快速输入"),()=>{const sib=allTasks().filter(t=>t.start===draft.start&&!t.project===!draft.project);const t=newTask({...draft,id:uid(),title:draft.title.trim(),cl:draft.cl.filter(c=>c.t.trim()).map(c=>({id:uid(),t:c.t,d:0})),idx:draft.project?maxIdx(children(draft.project)):draft.start==="inbox"?maxIdx(allTasks().filter(inInbox)):minIdx(sib),created:now()});if(draft.project)t.start=draft.start==="inbox"?"anytime":draft.start});
    closeLayer(L);toast(T("Saved to ","已保存到 ")+dest().label);if(opt.fromShortcut&&DESK.app){/* leave the window where it is */}}
  el.addEventListener("click",e=>{
    if(e.target.closest("[data-qsave]"))save();
    else if(e.target.closest("[data-qwhen]")||e.target.closest("[data-qw]"))openWhen(e.target.closest("button"),ctx);
    else if(e.target.closest("[data-qdl]")||e.target.closest("[data-qd]"))openDeadline(e.target.closest("button"),ctx);
    else if(e.target.closest("[data-qtags]"))openTags(e.target.closest("button"),{...ctx,after:draw});
    else if(e.target.closest("[data-qtagx]")){const g=e.target.closest("[data-qtagx]").dataset.qtagx;draft.tags=draft.tags.filter(x=>x!==g);draw()}
    else if(e.target.closest("[data-qai]")){const txt=[draft.title,draft.notes].filter(Boolean).join("\n");if(!txt.trim()){toast(T("Type what you need to do first.","请先输入要做的事。"));return}const st=qs("[data-qst]",el);draft.title="";claudeCapture(txt,draft,st).then(()=>{if(layers.includes(L)){const keep=st.textContent;qs(".ctitle",el).value=draft.title;qs(".cnotes",el).value=draft.notes;draw();qs("[data-qst]",el).textContent=keep}})}
    else if(e.target.closest("[data-qcl]")){draft.cl.push({id:uid(),t:"",d:0});draw();qsa("[data-qci]",el).pop()?.focus()}
    else if(e.target.closest("[data-qlist]"))openMove(e.target.closest("button"),{...ctx,apply:fn=>{fn(draft);if(draft.project||draft.area){if(draft.start==="inbox")draft.start="anytime"}draw()}});
  });
  L.key=e=>{if(e.key==="Enter"&&(e.metaKey||e.ctrlKey)){e.preventDefault();save();return true}if(e.key==="Escape"){e.preventDefault();closeLayer(L);return true}return false};
  draw();qs(".ctitle",el)?.focus();return L}

/* ---------- Tags manager (Window ▸ Tags) ---------- */
function openTagManager(){
  const L=dialog({title:T("Tags","标签"),wide:false,body:`<div class="tagtree"></div><div style="margin-top:10px;display:flex;gap:6px"><input type="text" data-nt class="uc" data-no-i18n placeholder="${esc(T("New tag name","新标签名称"))}" style="flex:1"><button class="btn" data-add>${esc(T("Add Tag","添加标签"))}</button></div><p class="muted" style="margin-top:10px">${esc(T("Drag a tag onto another to nest it. The shortcut key toggles the tag with ⌃ + key on a selected to-do.","把标签拖到另一个标签上即可嵌套。快捷键：选中待办后按 ⌃ + 键切换该标签。"))}</p>`,buttons:[{label:T("Done","完成"),cls:"pri"}],init(el){
    const draw=()=>{const out=[];const walk=(p,d)=>{for(const g of tagsSorted().filter(g=>(g.parent||null)===p)){out.push([g,d]);walk(g.id,d+1)}};walk(null,0);
      qs(".tagtree",el).innerHTML=out.map(([g,d])=>`<div class="tr" draggable="true" data-tg="${g.id}" style="padding-left:${6+d*18}px">${ic("tag")}<span class="nm uc" data-no-i18n>${esc(g.title)}</span><input class="k" maxlength="1" data-key="${g.id}" value="${esc(g.key)}" title="${esc(T("Shortcut key","快捷键"))}"><button class="ib" data-show="${g.id}" title="${esc(T("Show items","显示项目"))}">${ic("arrow")}</button><button class="ib" data-ren="${g.id}" title="${esc(T("Rename","重命名"))}">${ic("notes")}</button>${d?`<button class="ib" data-unnest="${g.id}" title="${esc(T("Move to top level","移到顶层"))}">${ic("chevl")}</button>`:""}<button class="ib" data-del="${g.id}" title="${esc(T("Delete","删除"))}">${ic("x")}</button></div>`).join("")||`<p class="muted">${esc(T("No tags yet.","还没有标签。"))}</p>`};
    draw();
    el.addEventListener("click",e=>{let b;
      if((b=e.target.closest("[data-add]"))){const inp=qs("[data-nt]",el);const v=inp.value.trim();if(!v)return;if(tagByTitle(v)){toast(T("That tag already exists.","这个标签已存在。"));return}mutate(T("New Tag","新建标签"),()=>newTag(v));inp.value="";draw()}
      else if((b=e.target.closest("[data-del]"))){const id=b.dataset.del;const n=allTasks().filter(t=>t.tags.includes(id)).length;mutate(T("Delete Tag","删除标签"),()=>{for(const c of Object.values(DB.tags))if(c.parent===id)c.parent=TG(id).parent;delete DB.tags[id];for(const t of allTasks())t.tags=t.tags.filter(x=>x!==id);for(const a of Object.values(DB.areas))a.tags=a.tags.filter(x=>x!==id)});UI.filter.delete(id);draw();toast(ZH()?`已删除标签（${n} 个项目）`:`Tag deleted (${n} item${n===1?"":"s"})`,{label:T("Undo","撤销"),fn:undo})}
      else if((b=e.target.closest("[data-unnest]"))){mutate(T("Move Tag","移动标签"),()=>{TG(b.dataset.unnest).parent=null});draw()}
      else if((b=e.target.closest("[data-show]"))){closeLayer(L);go({type:"tag",id:b.dataset.show})}
      else if((b=e.target.closest("[data-ren]"))){const id=b.dataset.ren;const row=b.closest(".tr");const nm=qs(".nm",row);const inp=document.createElement("input");inp.className="rn uc";inp.value=TG(id).title;nm.replaceWith(inp);inp.focus();inp.select();
        const done=ok=>{if(!inp.isConnected)return;const v=inp.value.trim();if(ok&&v&&v!==TG(id).title){const ex=tagByTitle(v);if(ex&&ex.id!==id){toast(T("That tag already exists.","这个标签已存在。"));draw();return}mutate(T("Rename Tag","重命名标签"),()=>{TG(id).title=v.slice(0,200)})}draw()};
        inp.onkeydown=e2=>{if(e2.isComposing||e2.keyCode===229)return;if(e2.key==="Enter"){e2.preventDefault();e2.stopPropagation();done(true)}if(e2.key==="Escape"){e2.preventDefault();e2.stopPropagation();done(false)}};inp.onblur=()=>done(true)}});
    el.addEventListener("change",e=>{const k=e.target.closest("[data-key]");if(!k)return;const v=k.value.trim().toLowerCase();if(v&&!/^[a-z0-9]$/.test(v)){k.value="";return}mutate(T("Tag Shortcut","标签快捷键"),()=>{for(const g of Object.values(DB.tags))if(v&&g.key===v)g.key="";TG(k.dataset.key).key=v});draw()});
    let dragId=null;el.addEventListener("dragstart",e=>{const r=e.target.closest("[data-tg]");if(r){dragId=r.dataset.tg;e.dataTransfer.effectAllowed="move";try{e.dataTransfer.setData("text/plain","tag")}catch{}}});
    el.addEventListener("dragover",e=>{if(dragId&&e.target.closest("[data-tg]"))e.preventDefault()});
    el.addEventListener("drop",e=>{const r=e.target.closest("[data-tg]");if(!r||!dragId)return;e.preventDefault();const tgt=r.dataset.tg;if(tgt===dragId||tagDesc(dragId).has(tgt)){dragId=null;return}mutate(T("Nest Tag","嵌套标签"),()=>{TG(dragId).parent=tgt});dragId=null;draw()});
    qs("[data-nt]",el).addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.isComposing&&e.keyCode!==229){e.preventDefault();e.stopPropagation();qs("[data-add]",el).click()}});
  }});return L}
