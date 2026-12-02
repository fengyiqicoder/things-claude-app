/* ===================== commands, menus, keyboard, selection, drag and drop ===================== */
function visibleRows(){return qsa(".row[data-id],.card[data-id],.heading[data-hid]",$("list")).map(e=>e.dataset.id||e.dataset.hid)}
function selTasks(){return[...UI.sel].map(TK).filter(Boolean)}
const has=()=>UI.sel.size>0||!!UI.open;
const hasTodo=()=>targetTasks().length>0;

/* ---------- creating ---------- */
function contextFor(){ /* where a new to-do goes in the current list, next to the selection */
  const v=UI.view,td=today();const ref=TK(UI.open||[...UI.sel].slice(-1)[0]);const o={};
  if(v.type==="project"){o.project=v.id;o.start="anytime";if(ref&&ref.project===v.id){o.heading=ref.heading||null}else if(ref&&ref.type==="heading"){o.heading=ref.id}const p=TK(v.id);if(p&&p.start==="someday")o.start="anytime"}
  else if(v.type==="area"){o.area=v.id;o.start="anytime"}
  else if(v.type==="today"){o.start="anytime";o.date=td;o.evening=!!(ref&&ref.evening)}
  else if(v.type==="upcoming"||v.type==="tomorrow"){o.start="anytime";o.date=ref&&upcomingDate(ref)?upcomingDate(ref):addDays(td,1)}
  else if(v.type==="anytime"){o.start="anytime";if(ref&&ref.type==="todo"){o.project=ref.project;o.area=ref.area;o.heading=ref.heading}}
  else if(v.type==="someday"){o.start="someday";if(ref&&ref.type==="todo"){o.project=ref.project;o.area=ref.area}}
  else if(v.type==="tag"){o.start="inbox";o.tags=[v.id]}
  else o.start="inbox";
  if(v.type==="deadlines")o.deadline=td;
  return{o,ref}}
function newTodo(opt={}){
  if(["trash","logbook","loggedprojects","search","allprojects","repeating"].includes(UI.view.type))go({type:"inbox"});
  commitCard();closeCard();
  const {o,ref}=contextFor();const before=snap();let t;
  txDepth++;try{
    let idx,tidx;
    if(opt.at){idx=opt.at.idx;tidx=opt.at.tidx;Object.assign(o,opt.at.o||{})}
    else if(ref&&ref.type==="todo"&&!opt.top){idx=ref.idx+0.5;tidx=ref.tidx+0.5}
    else if(ref&&ref.type==="heading"){idx=minIdx(children(ref.project).filter(c=>c.heading===ref.id))}
    else{const sib=UI.view.type==="inbox"?allTasks().filter(inInbox):viewSections().flatMap(s=>s.items);idx=UI.view.type==="inbox"?maxIdx(sib):minIdx(sib);tidx=minIdx(sib.map(x=>({idx:x.tidx})))}
    t=newTask({...o,title:opt.title||"",idx:idx??0,tidx:tidx??0});
    if(t.project&&!t.heading&&o.heading)t.heading=o.heading;
    renumber(t);
  }finally{txDepth--}
  UI.sel=new Set([t.id]);UI.open=null;
  /* the creation and the typing that follows are one undo step */
  UI.cardSnap=null;openCard(t.id,{isNew:true});UI.cardSnap=before;UI.cardNew=true;
  return t}
/* keep idx values tidy around a newly placed item */
function renumber(t){const sib=t.project?children(t.project).filter(c=>c.heading===t.heading&&c.type==="todo"):t.area?allTasks().filter(c=>c.area===t.area&&!c.project&&c.type===t.type):allTasks().filter(c=>c.type===t.type&&!c.project&&!c.area&&c.start===t.start);
  sib.sort(byIdx).forEach((c,i)=>{c.idx=i})}
function newHeading(withSel){const v=UI.view;if(v.type!=="project"){toast(T("Headings live in projects. Open a project first.","标题只能放在项目里。请先打开一个项目。"));return}
  commitCard();closeCard();let hid;const ids=withSel?selTasks().filter(t=>t.type==="todo"&&t.project===v.id).map(t=>t.id):[];
  mutate(T("New Heading","新建标题"),()=>{const ref=TK([...UI.sel][0]);const hs=headingsOf(v.id);let idx=maxIdx(hs);if(ref&&ref.type==="heading")idx=ref.idx+0.5;else if(ref&&ref.heading)idx=TK(ref.heading).idx+0.5;else if(ref&&ref.project===v.id&&!ref.heading)idx=minIdx(hs);
    const h=newTask({type:"heading",project:v.id,title:"",start:"anytime",idx});hid=h.id;hs.concat([h]).sort(byIdx).forEach((x,i)=>x.idx=i);for(const id of ids){TK(id).heading=h.id}});
  UI.sel=new Set([hid]);render();editHeading(hid)}
function editHeading(hid){const el=qs(`[data-hid="${hid}"] .gn`,$("list"));if(!el)return;const h=TK(hid);el.textContent=h.title;el.contentEditable="true";el.focus();const r=document.createRange();r.selectNodeContents(el);r.collapse(false);const s=getSelection();s.removeAllRanges();s.addRange(r);
  const before=snap();let done=false;
  const fin=ok=>{if(done)return;done=true;el.contentEditable="false";const v=el.textContent.replace(/\s+/g," ").trim().slice(0,400);if(ok&&v!==h.title){const b=before;h.title=v;stampChanges(b);undoStack.push({label:T("Rename Heading","重命名标题"),before:b,after:snap(),sel:[hid]});redoStack.length=0;scheduleSave()}render();focusList()};
  el.onkeydown=e=>{if(e.isComposing||e.keyCode===229)return;if(e.key==="Enter"){e.preventDefault();e.stopPropagation();fin(true)}else if(e.key==="Escape"){e.preventDefault();e.stopPropagation();fin(false)}};el.onblur=()=>fin(true)}
function newProject(areaId){commitCard();closeCard();let id;mutate(T("New Project","新建项目"),()=>{const a=areaId||(UI.view.type==="area"?UI.view.id:null);const sib=openProjects().filter(p=>(p.area||null)===a);id=newTask({type:"project",title:"",start:"anytime",area:a,idx:maxIdx(sib)}).id});go({type:"project",id});editTitle(true)}
function newArea(){commitCard();closeCard();let id;mutate(T("New Area","新建区域"),()=>{id=newAreaRec().id});go({type:"area",id});editTitle(true)}
function newAreaRec(){return newArea_(...arguments)}
const newArea_=(title)=>{const a={id:uid(),title:title||"",idx:maxIdx(areasSorted()),tags:[],col:false,u:now()};DB.areas[a.id]=a;return a};
function editTitle(isNew){const h=$("ptitle");if(!h)return;h.contentEditable="true";h.focus();const r=document.createRange();r.selectNodeContents(h);r.collapse(false);const s=getSelection();s.removeAllRanges();s.addRange(r)}
function newRepeating(){const t=newTodo();UI.repeatNext=t&&t.id;toast(T("Type the title, then press Esc to set how it repeats.","输入标题，然后按 Esc 设置重复方式。"))} /* QA r1: closing the empty new card deleted it, so the Repeat dialog never opened */

/* ---------- the command list: one place for menus, palette and shortcuts ---------- */
const CMD={};
function cmd(id,en,zh,key,run,en2){CMD[id]={id,en,zh,key,run,enabled:en2||(()=>true)}}
const L_=c=>T(c.en,c.zh);
cmd("newTodo","New To-Do","新建待办事项","⌘N",()=>newTodo());
cmd("newRepeating","New Repeating To-Do","新建重复待办事项","",()=>newRepeating());
cmd("newHeading","New Heading","新建标题","⇧⌘N",()=>newHeading(false),()=>UI.view.type==="project");
cmd("newHeadingSel","New Heading with Selection","用所选内容新建标题","⌥⇧⌘N",()=>newHeading(true),()=>UI.view.type==="project"&&UI.sel.size>0);
cmd("newProject","New Project","新建项目","⌥⌘N",()=>newProject());
cmd("newArea","New Area","新建区域","",()=>newArea());
cmd("import","Import…","导入…","",()=>openImport());
cmd("exportJSON","Export as Things JSON…","导出为 Things JSON…","",()=>exportData("json"));
cmd("exportCSV","Export as CSV…","导出为 CSV…","",()=>exportData("csv"));
cmd("exportMD","Export as Markdown…","导出为 Markdown…","",()=>exportData("md"));
cmd("backup","Back Up…","备份…","",()=>backupNow());
cmd("restore","Restore from Backup…","从备份恢复…","",()=>pickFile(".json,application/json","restore"));
cmd("print","Print…","打印…","⌘P",()=>printList());
cmd("undo","Undo","撤销","⌘Z",()=>undo(),()=>undoStack.length>0);
cmd("redo","Redo","重做","⇧⌘Z",()=>redo(),()=>redoStack.length>0);
cmd("copy","Copy","拷贝","⌘C",()=>copyItems(false),()=>UI.sel.size>0);
cmd("cut","Cut","剪切","⌘X",()=>copyItems(true),()=>UI.sel.size>0);
cmd("paste","Paste","粘贴","⌘V",()=>pasteItems(false));
cmd("moveHere","Move Here","移到这里","⌥⌘V",()=>pasteItems(true),()=>!!CLIP.ids.length);
cmd("delete","Delete","删除","⌫",()=>deleteSel(),()=>UI.sel.size>0);
cmd("selectAll","Select All","全选","⌘A",()=>{UI.sel=new Set(visibleRows());render()});
cmd("duplicate","Duplicate","复制","⌘D",()=>duplicateSel(),()=>hasTodo());
cmd("quickFind","Quick Find…","快速查找…","⌘F",()=>openQuickFind());
cmd("goInbox","Inbox","收件箱","⌘1",()=>go({type:"inbox"}));
cmd("goToday","Today","今天","⌘2",()=>go({type:"today"}));
cmd("goUpcoming","Upcoming","计划","⌘3",()=>go({type:"upcoming"}));
cmd("goAnytime","Anytime","随时","⌘4",()=>go({type:"anytime"}));
cmd("goSomeday","Someday","某天","⌘5",()=>go({type:"someday"}));
cmd("goLogbook","Logbook","日志簿","⌘6",()=>go({type:"logbook"}));
cmd("goTrash","Trash","废纸篓","",()=>go({type:"trash"}));
cmd("goProjects","All Projects","所有项目","",()=>go({type:"allprojects"}));
cmd("goDeadlines","Deadlines","截止日期","",()=>go({type:"deadlines"}));
cmd("goRepeating","Repeating","重复","",()=>go({type:"repeating"}));
cmd("goTomorrow","Tomorrow","明天","",()=>go({type:"tomorrow"}));
cmd("goLoggedProjects","Logged Projects","已记录的项目","",()=>go({type:"loggedprojects"}));
cmd("back","Back","返回","⌘←",()=>goBack(),()=>UI.hist.length>0);
cmd("toggleSide","Show/Hide Sidebar","显示/隐藏侧边栏","⌘/",()=>toggleSide());
cmd("toggleLater","Show/Hide Later Items","显示/隐藏以后的项目","⇧⌘E",()=>{const v=UI.view;if(v.type==="project"||v.type==="area"){UI.showLater[v.id]=!UI.showLater[v.id];render()}},()=>UI.view.type==="project"||UI.view.type==="area");
cmd("when","When…","时间…","⌘S",()=>openWhen(anchorFor()),hasTodo);
cmd("move","Move…","移动…","⇧⌘M",()=>openMove(anchorFor()),hasTodo);
cmd("tags","Tags…","标签…","⇧⌘T",()=>openTags(anchorFor()),hasTodo);
cmd("deadline","Deadline…","截止日期…","⇧⌘D",()=>openDeadline(anchorFor()),hasTodo);
cmd("repeat","Repeat…","重复…","⇧⌘R",()=>openRepeat(targetIds()[0]),()=>targetTasks().length===1);
cmd("complete","Complete","完成","⌘K",()=>toggleComplete("done"),hasTodo);
cmd("cancel","Cancel","取消","⌥⌘K",()=>toggleComplete("canceled"),hasTodo);
cmd("sToday","Today","今天","⌘T",()=>quickWhen("today"),hasTodo);
cmd("sEvening","This Evening","今晚","⌘E",()=>quickWhen("evening"),hasTodo);
cmd("sAnytime","Anytime","随时","⌘R",()=>quickWhen("anytime"),hasTodo);
cmd("sSomeday","Someday","某天","⌘O",()=>quickWhen("someday"),hasTodo);
cmd("sClear","Clear","清除","",()=>quickWhen("clear"),hasTodo);
cmd("dayPlus","Start Date +1 Day","开始日期 +1 天","⌃]",()=>shiftDate(1),hasTodo);
cmd("dayMinus","Start Date −1 Day","开始日期 −1 天","⌃[",()=>shiftDate(-1),hasTodo);
cmd("weekPlus","Start Date +1 Week","开始日期 +1 周","⌃⇧]",()=>shiftDate(7),hasTodo);
cmd("weekMinus","Start Date −1 Week","开始日期 −1 周","⌃⇧[",()=>shiftDate(-7),hasTodo);
cmd("dlPlus","Deadline +1 Day","截止日期 +1 天","⌃.",()=>shiftDeadline(1),hasTodo);
cmd("dlMinus","Deadline −1 Day","截止日期 −1 天","⌃,",()=>shiftDeadline(-1),hasTodo);
cmd("convertProject","Convert to Project…","转换为项目…","",()=>convertSel(),()=>targetTasks().length===1&&targetTasks()[0].type==="todo"||selTasks().some(t=>t.type==="heading"));
cmd("removeParent","Remove From Parent","从上级移除","",()=>{const ts=targetTasks();commitCard();mutate(T("Remove From Parent","从上级移除"),()=>ts.forEach(t=>moveTo(TK(t.id),{none:true})))},hasTodo);
cmd("reveal","Reveal in List","在列表中显示","⌘L",()=>{const id=targetIds()[0];if(id){const t=TK(id);if(t&&(t.project||t.area))go(t.project?{type:"project",id:t.project}:{type:"area",id:t.area}),selectOnly(id);else reveal(id)}},has);
cmd("logCompleted","Log Completed","归档已完成","⇧⌘Y",()=>{let n=0;closeCard();mutate(T("Log Completed","归档已完成"),()=>{n=logCompleted()});toast(ZH()?`已把 ${n} 项移到日志簿`:`${n} item${n===1?"":"s"} moved to the Logbook`)});
cmd("moveUp","Move Up","上移","⌘↑",()=>reorderSel(-1),has);
cmd("moveDown","Move Down","下移","⌘↓",()=>reorderSel(1),has);
cmd("moveTop","Move to Top","移到顶部","⌥⌘↑",()=>reorderSel(-1e6),has);
cmd("moveBottom","Move to Bottom","移到底部","⌥⌘↓",()=>reorderSel(1e6),has);
cmd("newChecklist","New Checklist","新建检查列表","⇧⌘C",()=>{const id=targetIds()[0];const t=TK(id);if(!t||t.type!=="todo")return;if(UI.open!==id)openCard(id);addChecklistItem(id,-1)},()=>targetTasks().length===1);
cmd("tagsWindow","Tags","标签","⌃⌘T",()=>openTagManager());
cmd("quickEntry","Quick Entry","快速输入","⌃Space",()=>openQuickEntry());
cmd("ask","Ask Claude","问 Claude","⌘J",()=>toggleAsk());
cmd("settings","Settings…","设置…","⌘,",()=>openSettings());
cmd("emptyTrash","Empty Trash…","倾倒废纸篓…","",()=>askEmptyTrash());
cmd("shortcuts","Keyboard Shortcuts","键盘快捷键","",()=>openShortcuts());
cmd("bring","Bring your Things data…","导入你的 Things 数据…","",()=>openImport());
cmd("aiNotes","Turn Notes into To-Dos…","把笔记变成待办…","",()=>aiNotesToTodos());
cmd("aiChecklist","Break into Checklist","拆成检查列表","",()=>aiBreakChecklist(),()=>targetTasks().length===1&&targetTasks()[0].type==="todo");
cmd("aiPlanToday","Plan My Today","规划我的今天","",()=>aiPlanToday());
cmd("aiProject","Write a Project from a Goal…","根据目标写项目…","",()=>aiProjectFromGoal());
cmd("aiReview","Weekly Review","每周回顾","",()=>aiWeeklyReview());
cmd("md_b","Bold","粗体","⌘B",()=>mdCmd("b"));cmd("md_i","Italic","斜体","⌘I",()=>mdCmd("i"));cmd("md_s","Strikethrough","删除","⌥⌘U",()=>mdCmd("s"));cmd("md_hl","Highlight","突出显示","⇧⌘U",()=>mdCmd("hl"));
cmd("md_h1","Heading","标题","⌃⌘1",()=>mdCmd("h1"));cmd("md_ul","List","列表","⇧⌘L",()=>mdCmd("ul"));cmd("md_ol","Numbered List","编号的列表","⌥⌘L",()=>mdCmd("ol"));cmd("md_task","Task List","任务列表","⌃⌘L",()=>mdCmd("task"));
cmd("md_link","Link","链接","⇧⌘K",()=>mdCmd("link"));cmd("md_code","Code","代码","⇧⌘J",()=>mdCmd("code"));cmd("md_block","Code Block","代码块","⌥⇧⌘J",()=>mdCmd("block"));cmd("md_in","Increase Indent","增加缩进","⌘]",()=>mdCmd("in"));cmd("md_out","Decrease Indent","减少缩进","⌘[",()=>mdCmd("out"));
function commandMatches(q){if(!q)return[];const out=[];const seen=new Set();for(const c of Object.values(CMD)){if(c.id.startsWith("md_")||c.id.startsWith("go"))continue;const lab=L_(c);if((c.en.toLowerCase().includes(q)||c.zh.includes(q)||lab.toLowerCase().includes(q))&&!seen.has(lab)){seen.add(lab);if(c.enabled())out.push({label:lab,key:c.key,fn:()=>runCmd(c.id)})}}return out}
let lastCmd={id:"",t:0};
function runCmd(id,src){const c=CMD[id];if(!c)return;if(lastCmd.id===id&&now()-lastCmd.t<350&&src!==lastCmd.src)return;lastCmd={id,t:now(),src};if(!c.enabled()){if(["when","move","tags","deadline","complete","cancel","sToday","sEvening","sAnytime","sSomeday"].includes(id))toast(T("Select a to-do first.","请先选择一个待办事项。"));return}c.run()}
/* the menu tree, as Things names it */
function menuTree(){const I=id=>({cmd:id});return[
  {en:"File",zh:"文件",items:[I("newTodo"),I("newRepeating"),I("newHeading"),I("newHeadingSel"),I("newProject"),I("newArea"),"-",I("quickEntry"),"-",{en:"Import",zh:"导入",items:[I("bring"),I("import")]},{en:"Export",zh:"导出",items:[I("exportJSON"),I("exportCSV"),I("exportMD")]},I("backup"),I("restore"),"-",I("print")]},
  {en:"Edit",zh:"编辑",items:[I("undo"),I("redo"),"-",I("cut"),I("copy"),I("paste"),I("moveHere"),I("delete"),I("selectAll"),I("duplicate"),"-",I("quickFind"),{en:"Markdown",zh:"Markdown",items:["md_b","md_i","md_s","md_hl","md_h1","md_ul","md_ol","md_task","md_link","md_code","md_block","md_in","md_out"].map(I)}]},
  {en:"View",zh:"显示",items:[{en:"Go To",zh:"前往",items:[I("goInbox"),I("goToday"),I("goUpcoming"),I("goAnytime"),I("goSomeday"),I("goLogbook"),"-",I("goProjects"),I("goDeadlines"),I("goRepeating"),I("goTomorrow"),I("goLoggedProjects"),I("goTrash")]},I("back"),"-",I("toggleSide"),I("toggleLater")]},
  {en:"Items",zh:"项目",items:[I("when"),I("move"),I("tags"),I("deadline"),I("repeat"),"-",I("complete"),I("cancel"),{en:"Shortcuts",zh:"捷径",items:[I("sToday"),I("sEvening"),I("sAnytime"),I("sSomeday"),I("sClear"),"-",I("dayPlus"),I("dayMinus"),I("weekPlus"),I("weekMinus"),I("dlPlus"),I("dlMinus")]},"-",I("newChecklist"),I("convertProject"),I("removeParent"),I("reveal"),"-",I("moveUp"),I("moveDown"),"-",I("logCompleted")]},
  {en:"Claude",zh:"Claude",items:[I("ask"),"-",I("aiNotes"),I("aiChecklist"),I("aiPlanToday"),I("aiProject"),I("aiReview")]},
  {en:"Window",zh:"窗口",items:[I("tagsWindow"),I("quickEntry"),I("ask"),"-",I("settings"),I("emptyTrash")]},
  {en:"Help",zh:"帮助",items:[I("shortcuts"),I("bring")]}]}
function toMenuItems(items){return items.map(x=>{if(x==="-")return"-";if(x.cmd){const c=CMD[x.cmd];return{label:L_(c),key:c.key,disabled:!c.enabled(),fn:()=>runCmd(c.id,"menu")}}return{label:T(x.en,x.zh),sub:toMenuItems(x.items)}})}
function openMainMenu(anchor){openMenu(anchor,menuTree().map(m=>({label:T(m.en,m.zh),sub:toMenuItems(m.items)})),{alignRight:true})}

/* ---------- item actions ---------- */
function toggleComplete(status,ids){
  ids=ids||targetIds();const ts=ids.map(TK).filter(t=>t&&t.type!=="heading");if(!ts.length)return;
  const allOn=ts.every(t=>t.status===status);
  if(ts.length===1&&ts[0].type==="project"&&!allOn){completeProject(ts[0].id,status);return}
  commitCard();
  mutate(allOn?T("Reopen","重新打开"):status==="done"?T("Complete","完成"):T("Cancel","取消"),()=>{for(const t of ts)complete(TK(t.id),allOn?"open":status);runRepeats()});
  reopenCardSnap();
  qsa(".cb",$("list")).forEach(b=>{const r=b.closest("[data-id]");if(r&&ids.includes(r.dataset.id)&&!allOn)b.classList.add("pop")});
  scheduleLogging();
  if(!allOn&&ts.length>1)toast(ZH()?`已完成 ${ts.length} 项`:`${ts.length} items ${status==="done"?"completed":"canceled"}`,{label:T("Undo","撤销"),fn:undo});
}
function completeProject(pid,status){const p=TK(pid);const open=children(pid).filter(t=>t.type==="todo"&&t.status==="open"&&!t.trashed&&!t.rep).length;
  const doIt=st=>{closeCard();mutate(status==="done"?T("Complete Project","完成项目"):T("Cancel Project","取消项目"),()=>{const pp=TK(pid);pp.status=status;pp.stop=now();for(const c of children(pid))if(c.type==="todo"&&c.status==="open"&&!c.trashed){c.status=st;c.stop=now()}if(DB.settings.logMode==="immediately"){pp.logged=true;for(const c of children(pid))if(c.status!=="open"||c.type==="heading")c.logged=true}});toast(status==="done"?T("Project completed","项目已完成"):T("Project canceled","项目已取消"),{label:T("Undo","撤销"),fn:undo})};
  if(!open){doIt(status);return}
  dialog({title:T("Complete Project","完成项目"),body:`<p>${esc(ZH()?`这个项目还有 ${open} 个未完成的待办事项。要怎么处理它们？`:`This project still has ${open} open to-do${open===1?"":"s"}. What should happen to ${open===1?"it":"them"}?`)}</p>`,buttons:[{label:T("Cancel","取消")},"sp",{label:T("Mark as Canceled","标为已取消"),fn:()=>doIt("canceled")},{label:T("Mark as Completed","标记为已完成"),cls:"pri",fn:()=>doIt("done")}]})}
let logTimer=0;
function scheduleLogging(){if(DB.settings.logMode!=="immediately"||!UI.pendingLog.size)return;clearTimeout(logTimer);logTimer=setTimeout(()=>{
  const ids=[...UI.pendingLog].filter(id=>{const t=TK(id);return t&&t.status!=="open"&&!t.logged});UI.pendingLog.clear();if(!ids.length)return;
  if(UI.open&&ids.includes(UI.open))return; /* still looking at it */
  ids.forEach(id=>qs(`.row[data-id="${id}"]`,$("list"))?.classList.add("logging"));
  setTimeout(()=>{const tx=ids.filter(id=>{const t=TK(id);return t&&t.status!=="open"&&!t.logged});if(!tx.length)return;
    /* logging is part of completing: fold it into the completion's undo step */
    for(const id of tx){const t=TK(id);t.logged=true;t.u=now()}/* QA r2: fold each logged item into the step that completed it, not into whatever step is on top now */for(let k=undoStack.length-1,left=new Set(tx);k>=0&&k>=undoStack.length-8&&left.size;k--){const e=undoStack[k];const a=JSON.parse(e.after),bf=JSON.parse(e.before);let hit=false;for(const id of [...left]){if(a.tasks[id]&&a.tasks[id].status!=="open"&&(!bf.tasks[id]||bf.tasks[id].status!==a.tasks[id].status)){a.tasks[id]=JSON.parse(JSON.stringify(TK(id)));left.delete(id);hit=true}}if(hit)e.after=JSON.stringify(a)}scheduleSave();render()},520)},1300)}
function dailyLog(){const td=today();if(DB.settings.logMode==="daily"&&DB.settings.lastLogDay!==td){let n=0;for(const t of allTasks())if(t.status!=="open"&&!t.logged&&t.stop&&fmtD(new Date(t.stop))<td){t.logged=true;t.u=now();n++}DB.settings.lastLogDay=td;DB.settings.u=now();if(n)scheduleSave()}
  if(DB.settings.logMode==="immediately"){let n=0;for(const t of allTasks())if(t.status!=="open"&&!t.logged&&t.type!=="heading"&&t.stop&&now()-t.stop>60000){t.logged=true;t.u=now();n++}if(n)scheduleSave()}}
function quickWhen(kind){const ts=targetTasks();if(!ts.length)return;commitCard();mutate(T("When","时间"),()=>ts.forEach(t=>setWhen(TK(t.id),kind)));reopenCardSnap();
  const lab={today:T("Today","今天"),evening:T("This Evening","今晚"),anytime:T("Anytime","随时"),someday:T("Someday","某天"),clear:T("Clear","清除")}[kind];toast(lab+(ts.length>1?` · ${ts.length}`:""))}
function shiftDate(n){const ts=targetTasks();commitCard();mutate(T("Start Date","开始日期"),()=>ts.forEach(t=>{t=TK(t.id);const base=t.date||today();const d=addDays(base,n);setWhen(t,d<=today()?"today":"date",d)}));reopenCardSnap()}
function shiftDeadline(n){const ts=targetTasks();commitCard();mutate(T("Deadline","截止日期"),()=>ts.forEach(t=>{t=TK(t.id);t.deadline=addDays(t.deadline||today(),n)}));reopenCardSnap()}
function deleteSel(){const ids=UI.open?[UI.open]:[...UI.sel];if(!ids.length)return;const ts=ids.map(TK).filter(Boolean);closeCard();
  if(UI.view.type==="trash"){confirmDlg(T("Delete Permanently?","永久删除？"),ZH()?`这 ${ts.length} 项会被永久删除，无法撤销以外的方式找回。`:`${ts.length} item${ts.length===1?"":"s"} will be deleted for good. You can still undo right after.`,T("Delete","删除"),()=>{mutate(T("Delete","删除"),()=>{for(const t of ts){delete DB.tasks[t.id];for(const c of allTasks())if(c.project===t.id)delete DB.tasks[c.id]}});UI.sel.clear();render()},true);return}
  const vis=visibleRows();const after=vis[Math.min(vis.indexOf(ids[ids.length-1])+1,vis.length-1)];
  mutate(T("Delete","删除"),()=>{const hs=ts.filter(t=>t.type==="heading").map(t=>t.id);trashItems(ts.filter(t=>t.type!=="heading").map(t=>t.id));for(const h of hs){for(const c of allTasks())if(c.heading===h)c.trashed=true;TK(h).trashed=true}});
  UI.sel=new Set(after&&!ids.includes(after)&&TK(after)?[after]:[]);render();
  toast(ZH()?`已移到废纸篓（${ts.length}）`:`Moved to Trash (${ts.length})`,{label:T("Undo","撤销"),fn:undo})}
function askEmptyTrash(){const n=allTasks().filter(t=>t.trashed).length;if(!n){toast(T("The Trash is empty.","废纸篓是空的。"));return}
  confirmDlg(T("Empty Trash?","倾倒废纸篓？"),ZH()?`废纸篓里的 ${n} 项会被永久删除。`:`The ${n} item${n===1?"":"s"} in the Trash will be deleted permanently.`,T("Empty Trash","倾倒废纸篓"),()=>{mutate(T("Empty Trash","倾倒废纸篓"),()=>emptyTrash());toast(T("Trash emptied","废纸篓已清空"),{label:T("Undo","撤销"),fn:undo})},true)}
function duplicateSel(){const ts=targetTasks();commitCard();closeCard();const ids=[];mutate(T("Duplicate","复制"),()=>{for(const t of ts)ids.push(duplicate(TK(t.id)).id)});UI.sel=new Set(ids);render()}
function convertSel(){const ts=targetTasks();const hs=selTasks().filter(t=>t.type==="heading");
  if(hs.length){const h=hs[0];confirmDlg(T("Convert to Project","转换为项目"),T("The heading becomes a project with its to-dos.","这个标题会变成一个项目，带上它下面的待办。"),T("Convert","转换"),()=>{let p;mutate(T("Convert to Project","转换为项目"),()=>{p=convertHeadingToProject(h.id)});if(p)go({type:"project",id:p.id})});return}
  const t=ts[0];if(!t)return;closeCard();let p;mutate(T("Convert to Project","转换为项目"),()=>{p=convertToProject(t.id)});if(p){go({type:"project",id:p.id});toast(T("Converted to a project; checklist items became to-dos.","已转换为项目；检查列表项目变成了待办。"))}}
/* reorder in the visible list: ⌘↑ ⌘↓ ⌥⌘↑ ⌥⌘↓ */
function reorderSel(dir){const vis=visibleRows();const ids=vis.filter(id=>UI.sel.has(id));if(!ids.length)return;
  const first=TK(ids[0]);if(first&&first.type==="heading"){moveHeading(first.id,dir);return}
  const key=UI.view.type==="today"?"tidx":"idx";const row=id=>qs(`[data-id="${id}"]`,$("list"));const sec=row(ids[0])?.closest(".rows,.dz");if(!sec)return;
  const peers=qsa(".row[data-id],.card[data-id]",sec).map(e=>e.dataset.id);const rest=peers.filter(id=>!UI.sel.has(id));let pos=peers.indexOf(ids[0]);
  pos=dir<-1e5?0:dir>1e5?rest.length:clamp(pos+(dir<0?-1:1),0,rest.length);
  if(peers.indexOf(ids[0])===pos&&Math.abs(dir)===1&&(pos===0&&dir<0||pos===rest.length&&dir>0))return;
  const order=[...rest.slice(0,pos),...ids.filter(id=>peers.includes(id)),...rest.slice(pos)];
  mutate(T("Move","移动"),()=>order.forEach((id,i)=>{const t=TK(id);if(t)t[key]=i}))}
function moveHeading(hid,dir){const h=TK(hid);const hs=headingsOf(h.project);const i=hs.indexOf(h);const j=dir<-1e5?0:dir>1e5?hs.length-1:clamp(i+(dir<0?-1:1),0,hs.length-1);if(i===j)return;hs.splice(i,1);hs.splice(j,0,h);mutate(T("Move Heading","移动标题"),()=>hs.forEach((x,k)=>{TK(x.id).idx=k}))}
/* copy / paste to-dos */
const CLIP={ids:[],cut:false};
function copyItems(cut){const ts=selTasks().filter(t=>t.type!=="heading");if(!ts.length)return;CLIP.ids=ts.map(t=>t.id);CLIP.cut=cut;
  const text=ts.map(t=>t.title+(t.notes?"\n"+t.notes.split("\n").map(l=>"  "+l).join("\n"):"")).join("\n");
  CLIP.text=text;try{navigator.clipboard?.writeText?.(text).catch(()=>{})}catch{}
  toast(cut?(ZH()?`已剪切 ${ts.length} 项。到别处按 ${K("⌥⌘V")} 移到那里`:`Cut ${ts.length}. Press ${K("⌥⌘V")} where they should go.`):(ZH()?`已拷贝 ${ts.length} 项`:`Copied ${ts.length}`))}
function pasteItems(move){if(!CLIP.ids.length){toast(T("Copy to-dos first, or paste text to make new to-dos.","先拷贝待办，或粘贴文字来新建待办。"));return}
  const {o}=contextFor();const ids=[];
  mutate(move||CLIP.cut?T("Move Here","移到这里"):T("Paste","粘贴"),()=>{for(const id of CLIP.ids){const t=TK(id);if(!t)continue;const x=move||CLIP.cut?t:duplicate(t);
    if(o.project)moveTo(x,{project:o.project,heading:o.heading});else if(o.area)moveTo(x,{area:o.area});else if(o.start==="inbox"&&x.type==="todo")moveTo(x,{inbox:true});
    if(o.date)setWhen(x,o.date<=today()?(o.evening?"evening":"today"):"date",o.date);else if(o.start==="someday")setWhen(x,"someday");x.trashed=false;ids.push(x.id)}});
  if(move||CLIP.cut){CLIP.ids=[];CLIP.cut=false}UI.sel=new Set(ids);render()}
function pasteText(text){const lines=String(text).replace(/\r/g,"").split("\n");const items=parsePlainList(lines.join("\n"));if(!items.length)return;
  if(items.length===1&&!items[0].cl.length){newTodo({title:items[0].title.slice(0,4000)});return}
  const {o}=contextFor();const ids=[];mutate(T("Paste","粘贴"),()=>{let i=0;const base=UI.view.type==="inbox"?maxIdx(allTasks().filter(inInbox)):minIdx(viewSections().flatMap(s=>s.items))-items.length;
    for(const it of items){const t=newTask({...o,title:it.title.slice(0,4000),notes:it.notes||"",cl:it.cl.map(c=>({id:uid(),t:c.t,d:c.d?1:0})),status:it.done?"done":"open",stop:it.done?now():null,idx:base+i,tidx:-1e6+i});i++;ids.push(t.id)}});
  UI.sel=new Set(ids);render();toast(ZH()?`已从剪贴板新建 ${ids.length} 个待办`:`${ids.length} to-dos created from the clipboard`,{label:T("Undo","撤销"),fn:undo})}
/* checklist */
function addChecklistItem(tid,afterIdx,text){const t=TK(tid);if(!t)return;const it={id:uid(),t:text||"",d:0};if(afterIdx<0||afterIdx>=t.cl.length)t.cl.push(it);else t.cl.splice(afterIdx+1,0,it);UI.clOpen=true;render();const inp=qs(`.cli[data-ci="${it.id}"] input`,$("list"));if(inp){inp.focus();inp.setSelectionRange(inp.value.length,inp.value.length)}}
/* Markdown commands act on the notes field being edited */
function mdCmd(k){const ta=document.activeElement;if(!ta||!ta.classList||!ta.classList.contains("cnotes")&&!(ta.id==="pnotesEd")){toast(T("Click into a to-do's notes first.","请先点进待办的备注。"));return}
  const s=ta.selectionStart,e=ta.selectionEnd,v=ta.value,sel=v.slice(s,e);const ls=v.lastIndexOf("\n",s-1)+1;let le=v.indexOf("\n",e);if(le<0)le=v.length;
  const wrap=(a,b)=>{ta.setRangeText(a+(sel||"")+b,s,e,"end");if(!sel){const p=s+a.length;ta.setSelectionRange(p,p)}};
  const lines=f=>{const block=v.slice(ls,le).split("\n").map(f).join("\n");ta.setRangeText(block,ls,le,"end")};
  if(k==="b")wrap("**","**");else if(k==="i")wrap("*","*");else if(k==="s")wrap("~~","~~");else if(k==="hl")wrap("==","==");else if(k==="code")wrap("`","`");else if(k==="block")wrap("```\n","\n```");
  else if(k==="link"){ta.setRangeText(`[${sel||T("text","文字")}](https://)`,s,e,"end")}
  else if(k==="h1")lines(l=>/^#\s/.test(l)?l.replace(/^#\s/,""):"# "+l.replace(/^#+\s/,""));
  else if(k==="ul")lines(l=>/^\s*[-*]\s(?!\[)/.test(l)?l.replace(/^(\s*)[-*]\s/,"$1"):"- "+l);
  else if(k==="ol")lines((l,i)=>/^\s*\d+\.\s/.test(l)?l.replace(/^(\s*)\d+\.\s/,"$1"):`${i+1}. `+l);
  else if(k==="task")lines(l=>/^\s*[-*]\s\[[ xX]\]\s/.test(l)?l.replace(/^(\s*)[-*]\s\[[ xX]\]\s/,"$1"):"- [ ] "+l.replace(/^\s*[-*]\s/,""));
  else if(k==="quote")lines(l=>/^>\s?/.test(l)?l.replace(/^>\s?/,""):"> "+l);else if(k==="in")lines(l=>"  "+l);else if(k==="out")lines(l=>l.replace(/^ {1,2}|\t/,""));
  ta.dispatchEvent(new Event("input"))}
function toggleSide(){const a=$("app");if(innerWidth<=560){a.classList.toggle("sideopen");return}a.classList.toggle("noside");saveUI();syncSideVar()}
function printList(){if(DESK.app&&DESK.api?.window?.print){DESK.api.window.print().catch(()=>toast(T("Printing isn't available right now.","现在无法打印。")))}else{exportData("md");toast(T("Printing works in the installed app. Here the list was exported as Markdown instead.","安装成 app 后可以打印。这里改为导出 Markdown。"))}}

/* ---------- keyboard ---------- */
function isMod(e){return IS_MAC?e.metaKey:e.ctrlKey}
function isCtl(e){return IS_MAC?e.ctrlKey&&!e.metaKey:e.altKey&&!e.ctrlKey} /* Things' ⌃ chords; Alt on Windows */
let composing=false;
function onKey(e){
  if(e.key==="Escape"&&typeof DRAG!=="undefined"&&DRAG){e.preventDefault();e.stopPropagation();cancelDrag();return} /* QA r2: Esc cancels a drag, as in the original */
  if(e.isComposing||e.keyCode===229||composing)return; /* IME composition: let it finish */
  const L=topLayer();
  if(L){if(e.key==="Escape"){e.preventDefault();closeLayer(L);return}if(L.key&&L.key(e))return;
    if(L.kind==="dlg"||L.kind==="qf"||L.kind==="qe"){if(isMod(e)&&e.key.toLowerCase()==="z"&&!isEditing()){e.preventDefault()}return}if(L.kind==="pop")return}
  const k=e.key,lk=k.length===1?k.toLowerCase():k,mod=isMod(e),sh=e.shiftKey,alt=IS_MAC?e.altKey:(e.altKey&&mod),ctl=isCtl(e);
  {const ae=document.activeElement;if((e.key==="Enter"||e.key===" ")&&!isMod(e)&&ae&&ae.tagName==="BUTTON"&&!ae.closest(".card")&&(ae.id==="slimNav"||ae.matches(":focus-visible")))return} /* a focused button (title-bar list button, toolbar) activates itself */
  const ed=isEditing();const inCard=!!(document.activeElement&&document.activeElement.closest&&document.activeElement.closest(".card"));
  const inAsk=!!(document.activeElement&&document.activeElement.closest&&document.activeElement.closest("#ask"));
  const R=id=>{e.preventDefault();e.stopPropagation();runCmd(id,"key")};
  /* app-wide chords that work while typing too */
  if(mod&&sh&&!alt&&lk==="x"){R("ask");return}
  if(inAsk){if(k==="Escape"&&!isEditing()){e.preventDefault();toggleAsk(false)}return}
  if((ctl&&!mod||e.ctrlKey&&e.shiftKey&&!e.metaKey&&!e.altKey)&&(k===" "||e.code==="Space")){R("quickEntry");return}
  if(mod&&!sh&&!alt&&lk==="f"){R("quickFind");return}
  if(mod&&sh&&!alt&&lk==="o"&&!inCard){e.preventDefault();e.stopPropagation();openNav($("slimNav")&&!$("slimNav").hidden?$("slimNav"):qs("#list .lhead h1")||$("bFind"));return} /* QA r1: ⇧⌘O navigation popover */
  if(mod&&!sh&&!alt&&/^[1-6]$/.test(lk)){R(["goInbox","goToday","goUpcoming","goAnytime","goSomeday","goLogbook"][+lk-1]);return}
  if(mod&&!sh&&!alt&&lk===","){R("settings");return}
  if(mod&&!sh&&!alt&&lk==="/"){R("toggleSide");return}
  if(e.ctrlKey&&e.metaKey&&!e.altKey&&(lk==="t"||e.code==="KeyT")&&IS_MAC){R("tagsWindow");return}
  if(!IS_MAC&&e.ctrlKey&&e.altKey&&lk==="t"){R("tagsWindow");return}
  if(inCard&&ed){
    const ta=document.activeElement;
    if(e.key==="Escape"||(mod&&k==="Enter")){e.preventDefault();const id=UI.open;closeCard();render();if(id&&TK(id)){UI.sel=new Set([id])}render();focusList();return}
    if(ta.classList.contains("cnotes")&&mod){if(sh&&lk==="f"&&!alt){R("findText");return}if(sh&&alt&&(lk==="f"||e.code==="KeyF")){R("findReplace");return}if(!sh&&!alt&&k==="'"){R("md_quote");return}if(!sh&&!alt&&k===";"){R("spellAI");return}const map={b:"md_b",i:"md_i"};if(!sh&&!alt&&map[lk]){R(map[lk]);return}if(alt&&lk==="u"&&!sh){R("md_s");return}if(sh&&lk==="u"){R("md_hl");return}if(sh&&lk==="l"){R("md_ul");return}if(alt&&lk==="l"){R("md_ol");return}if(e.ctrlKey&&IS_MAC&&lk==="l"){R("md_task");return}if(sh&&lk==="k"){R("md_link");return}if(sh&&alt&&lk==="j"){R("md_block");return}if(sh&&lk==="j"){R("md_code");return}if(k==="]"){R("md_in");return}if(k==="["){R("md_out");return}if(e.ctrlKey&&IS_MAC&&(lk==="1"||lk==="2")){R("md_h1");return}}
    if(ta.classList.contains("ctitle")&&k==="Enter"&&!sh){e.preventDefault();const n=qs(".cnotes",ta.closest(".card"));qs("[data-notesview]",ta.closest(".card"))?.setAttribute("hidden","");n.hidden=false;autoGrow(n);n.focus();return}
    if(ta.closest(".cli")&&k==="Enter"){e.preventDefault();const id=ta.closest(".cli").dataset.ci;const t=TK(UI.open);const i=t.cl.findIndex(c=>c.id===id);if(!ta.value.trim()&&i===t.cl.length-1){t.cl.splice(i,1);UI.clOpen=t.cl.length>0;render();qs(".card .cnotes")?.focus();return}addChecklistItem(UI.open,i);return}
    if(ta.closest(".cli")&&k==="Backspace"&&!ta.value){e.preventDefault();const id=ta.closest(".cli").dataset.ci;const t=TK(UI.open);const i=t.cl.findIndex(c=>c.id===id);t.cl.splice(i,1);UI.clOpen=t.cl.length>0;render();const ins=qsa(".card .cli input");(ins[Math.max(0,i-1)]||qs(".card .cnotes"))?.focus();return}
    if(ta.closest(".cli")&&(k==="ArrowDown"||k==="ArrowUp")&&!mod){const ins=qsa(".card .cli input");const i=ins.indexOf(ta)+(k==="ArrowDown"?1:-1);if(ins[i]){e.preventDefault();ins[i].focus()}return}
    if(mod&&sh&&lk==="c"){R("newChecklist");return}
    if(mod&&!sh&&!alt&&["s","t","e","r","o","k"].includes(lk)){R({s:"when",t:"sToday",e:"sEvening",r:"sAnytime",o:"sSomeday",k:"complete"}[lk]);return}
    if(mod&&sh&&["d","m","t","r"].includes(lk)){R({d:"deadline",m:"move",t:"tags",r:"repeat"}[lk]);return}
    return;
  }
  if(ed)return; /* typing in a heading, project title, dialog… */
  /* list-level shortcuts */
  if(k==="Escape"&&!$("ask").hidden&&(innerWidth<=560||document.activeElement&&document.activeElement.closest&&document.activeElement.closest("#ask"))){toggleAsk(false);return}
  if(k==="Escape"&&$("app").classList.contains("sideopen")){$("app").classList.remove("sideopen");return}
  if(k==="Escape"&&UI.open){const id=UI.open;closeCard();UI.sel=new Set([id]);render();focusList();return}
  if(k==="Escape"){if(UI.filter.size&&e.ctrlKey){UI.filter.clear();render();return}if(UI.filter.size){UI.filter.clear();render();return}if(UI.sel.size){UI.sel.clear();render()}return}
  if(mod&&!alt&&lk==="z"){e.preventDefault();sh?redo():undo();return}
  if(mod&&!IS_MAC&&lk==="y"&&!sh){e.preventDefault();redo();return}
  if(mod&&!sh&&!alt&&lk==="n"){R("newTodo");return}
  if(mod&&sh&&!alt&&lk==="n"){R("newHeading");return}
  if(mod&&sh&&alt&&lk==="n"){R("newHeadingSel");return}
  if(mod&&alt&&!sh&&lk==="n"){R("newProject");return}
  if(mod&&!sh&&!alt&&lk==="a"){R("selectAll");return}
  if(mod&&!sh&&!alt&&lk==="d"){R("duplicate");return}
  if(mod&&!sh&&!alt&&lk==="c"){if(getSelection()&&String(getSelection()).length)return;R("copy");return}
  if(mod&&!sh&&!alt&&lk==="x"){R("cut");return}
  if(mod&&alt&&lk==="v"){R("moveHere");return}
  if(mod&&!sh&&!alt&&lk==="k"){R("complete");return}
  if(mod&&alt&&lk==="k"){R("cancel");return}
  if(mod&&sh&&lk==="y"){R("logCompleted");return}
  if(mod&&sh&&lk==="e"){R("toggleLater");return}
  if(mod&&sh&&!alt&&lk==="p"){R("pageSetup");return}
  if(mod&&alt&&!sh&&(lk==="t"||e.code==="KeyT")){R("toggleToolbar");return}
  if(mod&&sh&&(k==="Backspace"||k==="Delete")){R("emptyTrashNow");return}
  if(mod&&!sh&&!alt&&["s","t","e","r","o","l","p"].includes(lk)){R({s:"when",t:"sToday",e:"sEvening",r:"sAnytime",o:"sSomeday",l:"reveal",p:"print"}[lk]);return}
  if(mod&&sh&&["d","m","t","r","c"].includes(lk)){R({d:"deadline",m:"move",t:"tags",r:"repeat",c:"newChecklist"}[lk]);return}
  if(mod&&(k==="ArrowUp"||k==="ArrowDown")){R(alt?(k==="ArrowUp"?"moveTop":"moveBottom"):(k==="ArrowUp"?"moveUp":"moveDown"));return}
  if(mod&&k==="ArrowLeft"){R("back");return}
  if(mod&&k==="ArrowRight"){const t=TK([...UI.sel][0]);if(t&&t.type==="project"){e.preventDefault();go({type:"project",id:t.id})}return}
  if(ctl&&!mod){const code=e.code;if(code==="BracketRight"){R(sh?"weekPlus":"dayPlus");return}if(code==="BracketLeft"){R(sh?"weekMinus":"dayMinus");return}if(code==="Period"){e.preventDefault();shiftDeadline(sh?7:1);return}if(code==="Comma"){e.preventDefault();shiftDeadline(sh?-7:-1);return}
    if(/^Key[A-Z]$|^Digit\d$/.test(code)){const ch=code.slice(-1).toLowerCase();const g=Object.values(DB.tags).find(x=>x.key===ch);if(g){e.preventDefault();if(e.altKey&&IS_MAC||(!IS_MAC&&e.shiftKey)){UI.filter.has(g.id)?UI.filter.delete(g.id):UI.filter.add(g.id);render()}else if(hasTodo()){const ts=targetTasks();const on=ts.every(t=>t.tags.includes(g.id));mutate(T("Tags","标签"),()=>ts.forEach(t=>{t=TK(t.id);t.tags=on?t.tags.filter(x=>x!==g.id):[...t.tags,g.id]}));toast((on?T("Removed ","已移除 "):T("Tagged ","已加标签 "))+g.title)}return}}}
  if(k==="Backspace"||k==="Delete"){if(UI.sel.size){e.preventDefault();R("delete")}return}
  if(k==="Enter"){const id=[...UI.sel][0];if(!id)return;e.preventDefault();const t=TK(id);if(!t)return;if(t.type==="heading"){editHeading(id);return}if(t.type==="project"){go({type:"project",id});return}openCard(id);return}
  if(k===" "&&!mod){e.preventDefault();if(["trash","logbook","loggedprojects"].includes(UI.view.type))return;newTodo();return}
  if(k==="ArrowDown"||k==="ArrowUp"){e.preventDefault();navSel(k==="ArrowDown"?1:-1,sh,e.altKey);return}
  if(k==="Tab"&&!mod){/* let focus move */return}
  /* typing anywhere starts Quick Find */
  if(!mod&&!e.ctrlKey&&!e.altKey&&k.length===1&&/\S/.test(k)){e.preventDefault();openQuickFind(k);return}
}
function navSel(d,ext,toEnd){const vis=visibleRows();if(!vis.length)return;let cur=[...UI.sel];let base=UI.anchorMove&&UI.sel.has(UI.anchorMove)?UI.anchorMove:(d>0?cur[cur.length-1]:cur[0]);
  let i=base?vis.indexOf(base):-1;let j=toEnd?(d>0?vis.length-1:0):i<0?(d>0?0:vis.length-1):clamp(i+d,0,vis.length-1);
  if(ext&&UI.sel.size){const a=UI.anchor&&vis.includes(UI.anchor)?vis.indexOf(UI.anchor):i;const lo=Math.min(a,j),hi=Math.max(a,j);UI.sel=new Set(vis.slice(lo,hi+1));UI.anchorMove=vis[j]}
  else{UI.sel=new Set([vis[j]]);UI.anchor=vis[j];UI.anchorMove=vis[j]}
  if(UI.open){closeCard();render()}else updateSel();const el=qs(`[data-id="${vis[j]}"],[data-hid="${vis[j]}"]`,$("list"));el&&el.scrollIntoView({block:"nearest"})}

/* ---------- mouse on the list ---------- */
function listClick(e){
  const L=$("list");let b;
  if((b=e.target.closest("[data-cb]"))){e.stopPropagation();const r=b.closest("[data-id]");if(!r)return;const t=TK(r.dataset.id);if(!t)return;if(t.trashed){toast(T("Put it back from the Trash first.","请先把它从废纸篓移出。"));return}
    b.classList.add("pop");toggleComplete(t.status!=="open"&&t.type!=="project"?t.status:e.altKey?"canceled":"done",[t.id]);return} /* QA r1: a canceled item's checkbox reopens it, as in the original */
  if((b=e.target.closest("[data-clcb]"))){const t=TK(UI.open);const it=t&&t.cl.find(c=>c.id===b.closest(".cli").dataset.ci);if(it){it.d=it.d?0:e.altKey?2:1;b.classList.toggle("on",it.d===1);b.classList.add("pop");b.closest(".cli").classList.toggle("done",!!it.d);scheduleSave()}return}
  if((b=e.target.closest("[data-pcb]"))){const p=TK(UI.view.id);if(p)toggleComplete("done",[p.id]);return}
  if((b=e.target.closest("[data-pmenu]"))){projectMenu(b,UI.view.id);return}
  if((b=e.target.closest("[data-amenu]"))){areaMenu(b,UI.view.id);return}
  if((b=e.target.closest("[data-hmenu]"))){headingMenu(b,b.dataset.hmenu);return}
  if((b=e.target.closest("[data-tagf]"))){const id=b.dataset.tagf;if(!id)UI.filter.clear();else if(e.metaKey||e.ctrlKey){UI.filter.has(id)?UI.filter.delete(id):UI.filter.add(id)}else{UI.filter=UI.filter.has(id)&&UI.filter.size===1?new Set():new Set([id])}render();return}
  if((b=e.target.closest("[data-logall]"))){UI.logAll=true;render();return}
  if((b=e.target.closest("[data-more]"))){UI.showMore[b.dataset.more]=true;render();return}
  if((b=e.target.closest("[data-less]"))){UI.showMore[b.dataset.less]=false;render();return}
  if((b=e.target.closest("[data-later]"))){UI.showLater[b.dataset.later]=!UI.showLater[b.dataset.later];render();return}
  if((b=e.target.closest("[data-logged]"))){UI.showLogged[b.dataset.logged]=!UI.showLogged[b.dataset.logged];render();return}
  if((b=e.target.closest("[data-emptytrash]"))){askEmptyTrash();return}
  if((b=e.target.closest("[data-logcompleted]"))){runCmd("logCompleted");return}
  if((b=e.target.closest("[data-go]"))){go({type:b.dataset.go});return}
  if((b=e.target.closest("[data-bring]"))){openImport();return}
  if((b=e.target.closest("[data-gproj]"))){go({type:"project",id:b.dataset.gproj});return}
  if((b=e.target.closest("[data-garea]"))){go({type:"area",id:b.dataset.garea});return}
  /* card controls */
  const card=e.target.closest(".card");
  if(card){const t=TK(card.dataset.id);if(!t)return;
    if(e.target.closest("[data-cwhenx]")){e.stopPropagation();commitCard();mutate(T("When","时间"),()=>{const x=TK(t.id);setWhen(x,"clear");x.reminder=null});reopenCardSnap();return}
    if(e.target.closest("[data-cdlx]")){e.stopPropagation();commitCard();mutate(T("Deadline","截止日期"),()=>{TK(t.id).deadline=null});reopenCardSnap();return}
    if((b=e.target.closest("[data-ctagx]"))){e.stopPropagation();const g=b.dataset.ctagx;commitCard();mutate(T("Tags","标签"),()=>{const x=TK(t.id);x.tags=x.tags.filter(z=>z!==g)});reopenCardSnap();return}
    if((b=e.target.closest("[data-cwhen]"))){openWhen(b);return}
    if((b=e.target.closest("[data-cdl]"))){openDeadline(b);return}
    if((b=e.target.closest("[data-ctags]"))||(b=e.target.closest("[data-ctag]"))){openTags(b);return}
    if((b=e.target.closest("[data-ccl]"))){addChecklistItem(t.id,-1);return}
    if((b=e.target.closest("[data-crep]"))){openRepeat(t.id);return}
    if((b=e.target.closest("[data-showtpl]"))){const tp=t.tpl;closeCard();reveal(tp);return}
    return}
  const row=e.target.closest(".row[data-id]"),head=e.target.closest(".heading[data-hid]");
  const id=row?row.dataset.id:head?head.dataset.hid:null;
  if(!id){if(e.target.closest("#ptitle,#pnotes"))return;if(UI.open){const oid=UI.open;closeCard();UI.sel=new Set([oid]);render()}else if(UI.sel.size&&!e.target.closest(".dayhead,.ghead,.lhead,.tagbar,button")){UI.sel.clear();render()}return}
  if(UI.open&&UI.open!==id){closeCard();UI.sel=new Set([id]);UI.anchor=id;UI.dblFix={id,t:Date.now()};render();focusList();return} /* QA r2: the closing card moves the rows; remember which row was clicked so the double-click opens it, not the row that slid under the pointer */
  const vis=visibleRows();
  if(e.metaKey||e.ctrlKey){UI.sel.has(id)?UI.sel.delete(id):UI.sel.add(id);UI.anchor=id}
  else if(e.shiftKey&&UI.anchor&&vis.includes(UI.anchor)){const a=vis.indexOf(UI.anchor),b2=vis.indexOf(id);UI.sel=new Set(vis.slice(Math.min(a,b2),Math.max(a,b2)+1))}
  else{UI.sel=new Set([id]);UI.anchor=id}
  UI.anchorMove=id;if(qs(".card",$("list")))render();else updateSel();focusList()}
/* selection changes only touch classes, so a double-click lands on the same row */
function updateSel(){qsa(".row[data-id],.heading[data-hid]",$("list")).forEach(el=>el.classList.toggle("sel",UI.sel.has(el.dataset.id||el.dataset.hid)));renderBbar()}
function listDblClick(e){if(UI.dblFix&&Date.now()-UI.dblFix.t<700&&TK(UI.dblFix.id)){const id=UI.dblFix.id;UI.dblFix=null;const t=TK(id);if(t.type==="project")go({type:"project",id});else openCard(id);return}UI.dblFix=null;if(e.target.closest("[data-cb],.card,button"))return;const row=e.target.closest(".row[data-id]");if(row){const t=TK(row.dataset.id);if(!t)return;if(t.type==="project"){go({type:"project",id:t.id});return}openCard(t.id);return}
  const head=e.target.closest(".heading[data-hid]");if(head&&e.target.closest(".gn")){editHeading(head.dataset.hid);return}
  if(e.target.closest("#ptitle")){editTitle()}}
function listContext(e){const row=e.target.closest(".row[data-id],.heading[data-hid]");if(!row||e.target.closest(".card"))return;e.preventDefault();const id=row.dataset.id||row.dataset.hid;if(!UI.sel.has(id)){UI.sel=new Set([id]);UI.anchor=id;render()}
  const t=TK(id);const at={x:e.clientX,y:e.clientY};
  if(t.type==="heading"){headingMenu(at,id);return}
  const many=UI.sel.size>1;
  if(t.trashed){openMenu(at,[{label:T("Put Back","放回"),fn:()=>{const ids=[...UI.sel];mutate(T("Put Back","放回"),()=>restoreItems(ids));UI.sel.clear();render()}},{label:T("Delete Permanently","永久删除"),danger:true,fn:deleteSel}]);return}
  const items=[{label:T("When…","时间…"),key:"⌘S",fn:()=>openWhen(at)},{label:T("Move…","移动…"),key:"⇧⌘M",fn:()=>openMove(at)},{label:T("Tags…","标签…"),key:"⇧⌘T",fn:()=>openTags(at)},{label:T("Deadline…","截止日期…"),key:"⇧⌘D",fn:()=>openDeadline(at)},!many&&t.type==="todo"?{label:T("Repeat…","重复…"),key:"⇧⌘R",fn:()=>openRepeat(id)}:null,"-",
    {label:t.status==="done"?T("Mark as Open","标记为未完成"):T("Complete","完成"),key:"⌘K",fn:()=>toggleComplete("done")},{label:T("Cancel","取消"),key:"⌥⌘K",fn:()=>toggleComplete("canceled")},
    {label:T("Shortcuts","捷径"),sub:[{label:T("Today","今天"),key:"⌘T",fn:()=>quickWhen("today")},{label:T("This Evening","今晚"),key:"⌘E",fn:()=>quickWhen("evening")},{label:T("Anytime","随时"),key:"⌘R",fn:()=>quickWhen("anytime")},{label:T("Someday","某天"),key:"⌘O",fn:()=>quickWhen("someday")},{label:T("Clear","清除"),fn:()=>quickWhen("clear")}]},"-",
    !many&&t.type==="todo"?{label:T("Convert to Project…","转换为项目…"),fn:convertSel}:null,(t.project||t.area)?{label:T("Remove From Parent","从上级移除"),fn:()=>runCmd("removeParent")}:null,{label:T("Duplicate","复制"),key:"⌘D",fn:duplicateSel},
    {label:T("Reveal in List","在列表中显示"),key:"⌘L",fn:()=>runCmd("reveal")},AI.ok&&!many&&t.type==="todo"?{label:T("Break into Checklist (Claude)","拆成检查列表（Claude）"),fn:()=>aiBreakChecklist()}:null,"-",{label:T("Delete","删除"),key:"⌫",danger:true,fn:deleteSel}];
  if(DESK.app&&DESK.api?.Menu?.popup){DESK.api.Menu.popup(toNative(items)).catch(()=>openMenu(at,items));return}
  openMenu(at,items)}
function projectMenu(anchor,pid){const p=TK(pid);if(!p)return;openMenu(anchor,[
  {label:p.status==="open"?T("Complete Project","完成项目"):T("Mark as Open","标记为未完成"),fn:()=>p.status==="open"?completeProject(pid,"done"):(mutate(T("Reopen","重新打开"),()=>{const x=TK(pid);x.status="open";x.stop=null;x.logged=false}),render())},
  {label:T("When…","时间…"),fn:()=>openWhen(anchor,{tasks:[p],apply:fn=>mutate(T("When","时间"),()=>fn(TK(pid)))})},{label:T("Add Tags…","添加标签…"),fn:()=>openTags(anchor,{tasks:[p],apply:fn=>mutate(T("Tags","标签"),()=>fn(TK(pid)))})},
  {label:T("Add Deadline…","添加截止日期…"),fn:()=>openDeadline(anchor,{tasks:[p],apply:fn=>mutate(T("Deadline","截止日期"),()=>fn(TK(pid)))})},
  {label:T("Move…","移动…"),fn:()=>openMove(anchor,{tasks:[p],apply:fn=>mutate(T("Move","移动"),()=>fn(TK(pid)))})},"-",
  {label:T("Edit Notes","编辑备注"),fn:()=>editProjectNotes()},{label:T("Rename","重命名"),fn:()=>editTitle()},{label:T("New Heading","新建标题"),key:"⇧⌘N",fn:()=>newHeading(false)},
  {label:T("Duplicate Project","复制项目"),fn:()=>{let c;mutate(T("Duplicate","复制"),()=>{c=duplicate(TK(pid))});go({type:"project",id:c.id})}},
  {label:T("Cancel Project","取消项目"),fn:()=>completeProject(pid,"canceled")},AI.ok?{label:T("Split into Headings (Claude)…","拆分成标题（Claude）…"),fn:()=>askClaude(T("Organise this project into sensible headings and put each to-do under the right one.","把这个项目整理成合适的标题，并把每个待办放到对应标题下。"))}:null,"-",
  {label:T("Delete Project","删除项目"),danger:true,fn:()=>{mutate(T("Delete Project","删除项目"),()=>trashItems([pid]));go({type:p.area?"area":"anytime",id:p.area||undefined});toast(T("Project moved to Trash","项目已移到废纸篓"),{label:T("Undo","撤销"),fn:undo})}}])}
function areaMenu(anchor,aid){openMenu(anchor,[{label:T("New Project in Area","在此区域新建项目"),fn:()=>newProject(aid)},{label:T("Rename","重命名"),fn:()=>editTitle()},
  {label:T("Tags…","标签…"),fn:()=>{const a=AR(aid);openTags(anchor,{tasks:[a],apply:fn=>mutate(T("Tags","标签"),()=>fn(AR(aid)))})}},"-",
  {label:T("Delete Area","删除区域"),danger:true,fn:()=>{const n=allTasks().filter(t=>t.area===aid&&!t.trashed).length;confirmDlg(T("Delete Area?","删除区域？"),ZH()?`区域里的 ${n} 个项目和待办会移到废纸篓。`:`The ${n} project${n===1?"":"s"} and to-do${n===1?"":"s"} in it move to the Trash.`,T("Delete","删除"),()=>{mutate(T("Delete Area","删除区域"),()=>{trashItems(allTasks().filter(t=>t.area===aid).map(t=>t.id));for(const t of allTasks())if(t.area===aid)t.area=null;delete DB.areas[aid]});go({type:"anytime"});toast(T("Area deleted","区域已删除"),{label:T("Undo","撤销"),fn:undo})},true)}}])}
function headingMenu(anchor,hid){const h=TK(hid);if(!h)return;openMenu(anchor,[{label:T("Rename","重命名"),fn:()=>editHeading(hid)},{label:h.col?T("Expand","展开"):T("Collapse","折叠"),fn:()=>{mutate(T("Collapse","折叠"),()=>{TK(hid).col=!TK(hid).col})}},
  {label:T("New To-Do Under Heading","在标题下新建待办"),fn:()=>{UI.sel=new Set([hid]);newTodo()}},
  {label:T("Archive","归档"),fn:()=>{mutate(T("Archive Heading","归档标题"),()=>{const x=TK(hid);x.arch=true;for(const c of allTasks())if(c.heading===hid&&c.status!=="open"){c.logged=true}for(const c of allTasks())if(c.heading===hid&&c.status==="open")c.heading=null});toast(T("Heading archived; open to-dos stay in the project.","标题已归档；未完成的待办留在项目里。"))}},
  {label:T("Convert to Project…","转换为项目…"),fn:()=>{let p;mutate(T("Convert to Project","转换为项目"),()=>{p=convertHeadingToProject(hid)});if(p)go({type:"project",id:p.id})}},
  {label:T("Move Up","上移"),fn:()=>moveHeading(hid,-1)},{label:T("Move Down","下移"),fn:()=>moveHeading(hid,1)},"-",
  {label:T("Delete Heading","删除标题"),danger:true,fn:()=>{const n=allTasks().filter(c=>c.heading===hid&&!c.trashed).length;const doIt=keep=>{mutate(T("Delete Heading","删除标题"),()=>{for(const c of allTasks())if(c.heading===hid){if(keep)c.heading=null;else c.trashed=true}delete DB.tasks[hid]});toast(T("Heading deleted","标题已删除"),{label:T("Undo","撤销"),fn:undo})};
    if(!n){doIt(true);return}dialog({title:T("Delete Heading","删除标题"),body:`<p>${esc(ZH()?`标题下有 ${n} 个待办。`:`There ${n===1?"is 1 to-do":`are ${n} to-dos`} under this heading.`)}</p>`,buttons:[{label:T("Cancel","取消")},"sp",{label:T("Delete To-Dos Too","连待办一起删除"),cls:"danger",fn:()=>doIt(false)},{label:T("Keep To-Dos","保留待办"),cls:"pri",fn:()=>doIt(true)}]})}}])}
function editProjectNotes(){const el=$("pnotes");if(!el)return;const isP=UI.view.type==="project";const p=TK(UI.view.id);if(!p)return;
  const ta=document.createElement("textarea");ta.id="pnotesEd";ta.className="cnotes uc";ta.style.cssText="margin:6px 0 4px 58px;width:calc(100% - 58px);display:block;border:0;background:transparent;outline:none;resize:none;color:var(--fg2);font:inherit;font-size:14px;line-height:1.5";ta.value=p.notes;ta.placeholder=T("Notes","备注");ta.setAttribute("data-no-i18n","");el.replaceWith(ta);autoGrow(ta);ta.focus();
  const before=snap();ta.oninput=()=>{p.notes=ta.value.slice(0,100000);autoGrow(ta)};ta.onblur=()=>{if(snap()!==before){stampChanges(before);undoStack.push({label:T("Edit Notes","编辑备注"),before,after:snap(),sel:[]});redoStack.length=0;scheduleSave()}render()};
  ta.onkeydown=e=>{if(e.isComposing||e.keyCode===229)return;if(e.key==="Escape"||(isMod(e)&&e.key==="Enter")){e.preventDefault();e.stopPropagation();ta.blur()}}}
function wireTitleEditing(){
  $("list").addEventListener("mousedown",e=>{const pn=e.target.closest("#pnotes");if(pn&&!e.target.closest("a")){e.preventDefault();editProjectNotes()}});
  $("list").addEventListener("focusout",e=>{const h=e.target.closest&&e.target.closest("#ptitle");if(!h||h.contentEditable!=="true")return;h.contentEditable="false";const v=h.textContent.replace(/\s+/g," ").trim().slice(0,400);
    if(UI.view.type==="project"){const p=TK(UI.view.id);if(p&&v!==p.title)mutate(T("Rename","重命名"),()=>{TK(UI.view.id).title=v})}else if(UI.view.type==="area"){const a=AR(UI.view.id);if(a&&v!==a.title)mutate(T("Rename","重命名"),()=>{AR(UI.view.id).title=v})}else render()});
  $("list").addEventListener("keydown",e=>{const h=e.target.closest&&e.target.closest("#ptitle");if(!h)return;if(e.isComposing||e.keyCode===229)return;if(e.key==="Enter"){e.preventDefault();h.blur();if(UI.view.type==="project"&&!TK(UI.view.id).notes)editProjectNotes()}else if(e.key==="Escape"){e.preventDefault();const v=UI.view;h.textContent=v.type==="project"?TK(v.id).title:AR(v.id).title;h.blur()}});
  $("list").addEventListener("click",e=>{const h=e.target.closest("#ptitle");if(h&&h.contentEditable!=="true"){editTitle()}});
}
function sideClick(e){const it=e.target.closest(".sitem");if(!it)return;
  if(it.dataset.nav)go({type:it.dataset.nav});else if(it.dataset.proj)go({type:"project",id:it.dataset.proj});else if(it.dataset.area){if(e.target.closest(".tw")){mutate(T("Collapse","折叠"),()=>{AR(it.dataset.area).col=!AR(it.dataset.area).col},{quiet:true});render();return}go({type:"area",id:it.dataset.area})}}
function sideContext(e){const it=e.target.closest(".sitem");if(!it)return;e.preventDefault();const at={x:e.clientX,y:e.clientY};
  if(it.dataset.proj){go({type:"project",id:it.dataset.proj});projectMenu(at,it.dataset.proj)}else if(it.dataset.area){go({type:"area",id:it.dataset.area});areaMenu(at,it.dataset.area)}
  else if(it.dataset.nav==="trash")openMenu(at,[{label:T("Empty Trash…","倾倒废纸篓…"),fn:askEmptyTrash}]);else if(it.dataset.nav==="logbook")openMenu(at,[{label:T("Log Completed","归档已完成"),key:"⇧⌘Y",fn:()=>runCmd("logCompleted")}])}

/* ---------- drag and drop (pointer based: rows, headings, sidebar projects, Magic Plus, checklist) ---------- */
let DRAG=null;
function dragDown(e){
  if(e.button!==0||e.target.closest("button,input,textarea,[contenteditable=true],a,.card .ctop,.mdview,.cnotes"))return;
  const cli=e.target.closest(".cli .grip");if(cli){DRAG={kind:"cl",id:cli.closest(".cli").dataset.ci,x:e.clientX,y:e.clientY,started:false};return}
  if(e.target.closest(".card"))return;
  const row=e.target.closest(".row[data-id]"),head=e.target.closest(".heading[data-hid]"),side=e.target.closest(".sitem[data-proj],.sitem[data-area]");
  if(row)DRAG={kind:"rows",id:row.dataset.id,x:e.clientX,y:e.clientY,started:false};
  else if(head)DRAG={kind:"heading",id:head.dataset.hid,x:e.clientX,y:e.clientY,started:false};
  else if(side)DRAG={kind:side.dataset.proj?"sproj":"sarea",id:side.dataset.proj||side.dataset.area,x:e.clientX,y:e.clientY,started:false};
}
function magicDown(e){if(e.button!==0||$("magic").disabled)return;e.preventDefault();DRAG={kind:"magic",x:e.clientX,y:e.clientY,started:false}}
function dragMove(e){
  if(!DRAG)return;
  if(!DRAG.started){if(Math.hypot(e.clientX-DRAG.x,e.clientY-DRAG.y)<5)return;startDrag(e)}
  if(DRAG.chip){DRAG.chip.style.left=(e.clientX+12)+"px";DRAG.chip.style.top=(e.clientY+8)+"px"}
  if(DRAG.ghost){DRAG.ghost.style.left=e.clientX+"px";DRAG.ghost.style.top=e.clientY+"px"}
  clearDropMarks();DRAG.drop=findDrop(e);showDrop(DRAG.drop);
  const sc=$("scroller"),r=sc.getBoundingClientRect();if(e.clientY<r.top+40)sc.scrollTop-=12;else if(e.clientY>r.bottom-40)sc.scrollTop+=12;
}
function startDrag(e){DRAG.started=true;document.body.classList.add("dragging");closeAllLayers();
  if(DRAG.kind==="rows"){if(!UI.sel.has(DRAG.id)){UI.sel=new Set([DRAG.id]);UI.anchor=DRAG.id;closeCard();render()}DRAG.ids=visibleRows().filter(id=>UI.sel.has(id)&&TK(id)&&TK(id).type!=="heading");
    const t=TK(DRAG.id);DRAG.chip=document.createElement("div");DRAG.chip.className="dragchip";DRAG.chip.innerHTML=`<span class="uc" data-no-i18n>${esc(t.title||T("New To-Do","新建待办事项"))}</span>${DRAG.ids.length>1?`<b>${DRAG.ids.length}</b>`:""}`;document.body.append(DRAG.chip);
    DRAG.ids.forEach(id=>qs(`[data-id="${id}"]`,$("list"))?.classList.add("dragging"))}
  else if(DRAG.kind==="heading"){qs(`[data-hid="${DRAG.id}"]`)?.classList.add("dragging");DRAG.chip=document.createElement("div");DRAG.chip.className="dragchip";DRAG.chip.textContent=TK(DRAG.id).title||T("New Heading","新建标题");document.body.append(DRAG.chip)}
  else if(DRAG.kind==="magic"){$("magic").classList.add("dragging");DRAG.ghost=document.createElement("div");DRAG.ghost.className="magicGhost";DRAG.ghost.innerHTML=ic("plus");document.body.append(DRAG.ghost)}
  else if(DRAG.kind==="sproj"||DRAG.kind==="sarea"){qs(`.sitem[data-${DRAG.kind==="sproj"?"proj":"area"}="${DRAG.id}"]`)?.classList.add("dragging");DRAG.chip=document.createElement("div");DRAG.chip.className="dragchip";DRAG.chip.textContent=DRAG.kind==="sproj"?TK(DRAG.id).title:AR(DRAG.id).title;document.body.append(DRAG.chip)}
  else if(DRAG.kind==="cl"){qs(`.cli[data-ci="${DRAG.id}"]`)?.classList.add("dragging")}}
function clearDropMarks(){qsa(".dropline").forEach(x=>x.remove());qsa(".drop,.drop-into").forEach(x=>x.classList.remove("drop","drop-into"))}
/* where would a drop land: {type:"list",before:id|null,sec,el} | {type:"side",nav|proj|area,el} | {type:"day",date,el} | {type:"evening"} | {type:"heading",hid} */
function findDrop(e){
  const el=document.elementFromPoint(e.clientX,e.clientY);if(!el)return null;
  if(DRAG.kind==="cl"){const c=el.closest(".cli");if(!c)return null;const r=c.getBoundingClientRect();return{type:"cl",before:e.clientY<r.top+r.height/2?c.dataset.ci:(c.nextElementSibling?.dataset.ci||null),el:c,after:e.clientY>=r.top+r.height/2}}
  const si=el.closest(".sitem");
  if(si){if(DRAG.kind==="sproj"){if(si.dataset.area)return{type:"side",area:si.dataset.area,el:si};if(si.dataset.proj&&si.dataset.proj!==DRAG.id){const r=si.getBoundingClientRect();return{type:"sideorder",proj:si.dataset.proj,before:e.clientY<r.top+r.height/2,el:si}}if(si.dataset.nav==="trash"||si.dataset.nav==="someday"||si.dataset.nav==="anytime"||si.dataset.nav==="today")return{type:"side",nav:si.dataset.nav,el:si};return null}
    if(DRAG.kind==="sarea"){if(si.dataset.area&&si.dataset.area!==DRAG.id){const r=si.getBoundingClientRect();return{type:"areaorder",area:si.dataset.area,before:e.clientY<r.top+r.height/2,el:si}}return null}
    if(DRAG.kind==="heading"){if(si.dataset.proj&&si.dataset.proj!==TK(DRAG.id).project)return{type:"side",proj:si.dataset.proj,el:si};return null}
    if(DRAG.kind==="magic")return null;
    if(si.dataset.nav&&["upcoming"].includes(si.dataset.nav))return null;
    return{type:"side",nav:si.dataset.nav,proj:si.dataset.proj,area:si.dataset.area,el:si}}
  if(DRAG.kind==="sproj"||DRAG.kind==="sarea")return null;
  if(!el.closest("#list"))return null;
  if(DRAG.kind==="heading"){const h=el.closest(".heading[data-hid]");const pid=UI.view.id;const hs=qsa(".heading[data-hid]",$("list"));if(!hs.length)return null;
    let before=null;for(const x of hs){const r=x.getBoundingClientRect();if(e.clientY<r.top+r.height/2){before=x.dataset.hid;break}}return{type:"hord",before,el:before?qs(`[data-hid="${before}"]`):null,pid}}
  const day=el.closest(".dayblock[data-day]");
  if(day&&DRAG.kind!=="magic"){return{type:"day",date:day.dataset.day,el:day}}
  if(el.closest(".evehead"))return{type:"evening",el:el.closest(".evehead")};
  const hd=el.closest(".heading[data-hid]");if(hd&&DRAG.kind!=="magic")return{type:"heading",hid:hd.dataset.hid,el:hd};
  if(DRAG.kind==="rows"){const pr=el.closest(".row.proj[data-id]");if(pr&&!DRAG.ids.includes(pr.dataset.id)&&TK(pr.dataset.id)?.type==="project"){const r=pr.getBoundingClientRect();if(e.clientY>r.top+6&&e.clientY<r.bottom-6)return{type:"into",proj:pr.dataset.id,el:pr}}}
  /* a position between rows */
  const rows=qsa(".rows",$("list"));let best=null;
  for(const sec of rows){const r=sec.getBoundingClientRect();if(e.clientY<r.top-14||e.clientY>r.bottom+14)continue;
    const items=qsa(".row[data-id],.card[data-id]",sec).filter(x=>!(DRAG.ids||[]).includes(x.dataset.id));let before=null,y=r.bottom;
    for(const x of items){const rr=x.getBoundingClientRect();if(e.clientY<rr.top+rr.height/2){before=x.dataset.id;y=rr.top;break}y=rr.bottom}
    if(!items.length)y=r.top;best={type:"list",sec:sec.dataset.sec,before,y,secEl:sec};break}
  if(!best){const secs=qsa(".rows",$("list"));if(secs.length){const last=secs[secs.length-1];const r=last.getBoundingClientRect();if(e.clientY>r.bottom)best={type:"list",sec:last.dataset.sec,before:null,y:r.bottom,secEl:last};else if(e.clientY<secs[0].getBoundingClientRect().top){const f=secs[0];const first=qs(".row[data-id]",f);best={type:"list",sec:f.dataset.sec,before:first?first.dataset.id:null,y:f.getBoundingClientRect().top,secEl:f}}}}
  return best}
function showDrop(d){if(!d)return;
  if(d.type==="side"||d.type==="into")d.el.classList.add(d.type==="side"?"drop":"drop-into");
  else if(d.type==="day")d.el.classList.add("drop");else if(d.type==="evening"||d.type==="heading")d.el.classList.add("drop-into");
  else if(d.type==="sideorder"||d.type==="areaorder"){const r=d.el.getBoundingClientRect();line(r.left,d.before?r.top:r.bottom,r.width)}
  else if(d.type==="list"){const lr=$("list").getBoundingClientRect();line(lr.left+18,d.y,lr.width-36)}
  else if(d.type==="hord"){const lr=$("list").getBoundingClientRect();const y=d.el?d.el.getBoundingClientRect().top-8:(qsa(".rows",$("list")).pop()?.getBoundingClientRect().bottom||lr.bottom-100)+8;line(lr.left+18,y,lr.width-36)}
  else if(d.type==="cl"){const r=d.el.getBoundingClientRect();line(r.left,d.after?r.bottom:r.top,r.width)}
  function line(x,y,w){const l=document.createElement("div");l.className="dropline";l.style.position="fixed";l.style.left=x+"px";l.style.top=(y-1)+"px";l.style.width=w+"px";document.body.append(l)}}
function cancelDrag(){const D=DRAG;DRAG=null;if(!D)return;document.body.classList.remove("dragging");D.chip&&D.chip.remove();D.ghost&&D.ghost.remove();$("magic").classList.remove("dragging");clearDropMarks();qsa(".dragging").forEach(x=>x.classList.remove("dragging"));if(D.started){suppressClick=true;setTimeout(()=>suppressClick=false,0)}render()}
function dragUp(e){
  const D=DRAG;DRAG=null;if(!D)return;
  if(!D.started){if(D.kind==="magic")newTodo();return}
  document.body.classList.remove("dragging");D.chip&&D.chip.remove();D.ghost&&D.ghost.remove();$("magic").classList.remove("dragging");clearDropMarks();qsa(".dragging").forEach(x=>x.classList.remove("dragging"));
  const d=D.drop;if(!d){render();return}
  suppressClick=true;setTimeout(()=>suppressClick=false,0);
  if(D.kind==="cl"){const t=TK(UI.open);if(!t)return;const it=t.cl.find(c=>c.id===D.id);if(!it)return;const rest=t.cl.filter(c=>c.id!==D.id);let i=d.before?rest.findIndex(c=>c.id===d.before):rest.length;if(i<0)i=rest.length;rest.splice(i,0,it);t.cl=rest;scheduleSave();render();return}
  if(D.kind==="magic"){dropMagic(d);return}
  if(D.kind==="sproj"){const pid=D.id;if(d.type==="side"&&d.area)mutate(T("Move","移动"),()=>{TK(pid).area=d.area});else if(d.type==="side"&&d.nav==="trash")mutate(T("Delete","删除"),()=>trashItems([pid]));else if(d.type==="side"&&d.nav==="someday")mutate(T("Someday","某天"),()=>setWhen(TK(pid),"someday"));else if(d.type==="side"&&d.nav==="today")mutate(T("Today","今天"),()=>setWhen(TK(pid),"today"));else if(d.type==="side"&&d.nav==="anytime")mutate(T("Anytime","随时"),()=>setWhen(TK(pid),"anytime"));
    else if(d.type==="sideorder"){const tgt=TK(d.proj);mutate(T("Move","移动"),()=>{const p=TK(pid);p.area=tgt.area;const sib=openProjects().filter(x=>(x.area||null)===(tgt.area||null)&&x.id!==pid).sort(byIdx);let i=sib.findIndex(x=>x.id===d.proj);if(!d.before)i++;sib.splice(i,0,p);sib.forEach((x,k)=>{TK(x.id).idx=k})})}return}
  if(D.kind==="sarea"){if(d.type==="areaorder"){mutate(T("Move","移动"),()=>{const as=areasSorted().filter(a=>a.id!==D.id);let i=as.findIndex(a=>a.id===d.area);if(!d.before)i++;as.splice(i,0,AR(D.id));as.forEach((a,k)=>{a.idx=k})})}return}
  if(D.kind==="heading"){if(d.type==="hord"){const h=TK(D.id);const hs=headingsOf(h.project).filter(x=>x.id!==D.id);let i=d.before?hs.findIndex(x=>x.id===d.before):hs.length;hs.splice(i<0?hs.length:i,0,h);mutate(T("Move Heading","移动标题"),()=>hs.forEach((x,k)=>{TK(x.id).idx=k}))}
    else if(d.type==="side"&&d.proj){mutate(T("Move Heading","移动标题"),()=>{const h=TK(D.id);const old=h.project;for(const c of allTasks())if(c.heading===h.id)c.project=d.proj;h.project=d.proj;h.idx=maxIdx(headingsOf(d.proj))})}return}
  /* rows */
  const ids=D.ids.filter(id=>TK(id));if(!ids.length)return;const n=ids.length;
  if(d.type==="side"){const lab=d.nav?T(BUILTIN[d.nav][0],BUILTIN[d.nav][1]):d.proj?TK(d.proj).title:AR(d.area).title;
    mutate(T("Move","移动"),()=>{for(const id of ids){const t=TK(id);if(d.nav==="inbox")moveTo(t,{inbox:true});else if(d.nav==="today")setWhen(t,"today");else if(d.nav==="anytime")setWhen(t,"anytime");else if(d.nav==="someday")setWhen(t,"someday");else if(d.nav==="logbook"){complete(t,"done");t.logged=true}else if(d.nav==="trash")trashItems([id]);else if(d.proj)moveTo(t,{project:d.proj});else if(d.area)moveTo(t,{area:d.area})}});
    UI.sel.clear();render();toast((ZH()?`已移动 ${n} 项到 `:`Moved ${n} to `)+lab,{label:T("Undo","撤销"),fn:undo});return}
  if(d.type==="day"){mutate(T("When","时间"),()=>ids.forEach(id=>setWhen(TK(id),"date",d.date)));toast(T("Scheduled for ","已安排在 ")+longDate(d.date));return}
  if(d.type==="evening"){mutate(T("This Evening","今晚"),()=>ids.forEach(id=>setWhen(TK(id),"evening")));return}
  if(d.type==="heading"){const h=TK(d.hid);mutate(T("Move","移动"),()=>ids.forEach(id=>moveTo(TK(id),{project:h.project,heading:h.id})));return}
  if(d.type==="into"){mutate(T("Move","移动"),()=>ids.forEach(id=>moveTo(TK(id),{project:d.proj})));toast(T("Moved to ","已移动到 ")+(TK(d.proj).title||""));return}
  if(d.type==="list")dropInList(ids,d)}
let suppressClick=false;
/* reorder inside the list, and change heading / evening / group by where the rows land */
function dropInList(ids,d){const v=UI.view;const key=v.type==="today"?"tidx":"idx";const sec=d.sec||"";
  const peers=qsa(".row[data-id],.card[data-id]",d.secEl).map(x=>x.dataset.id).filter(id=>!ids.includes(id));let i=d.before?peers.indexOf(d.before):peers.length;if(i<0)i=peers.length;const order=[...peers.slice(0,i),...ids,...peers.slice(i)];
  mutate(T("Move","移动"),()=>{
    for(const id of ids){const t=TK(id);
      if(v.type==="project"){if(sec.startsWith("h:"))moveTo(t,{project:v.id,heading:sec.slice(2)});else if(t.project!==v.id||t.heading)moveTo(t,{project:v.id})}
      else if(v.type==="today"){if(sec==="evening"&&!t.evening)setWhen(t,"evening");else if(sec!=="evening"&&t.evening)setWhen(t,"today");if(sec.startsWith("p:")&&t.project!==sec.slice(2)&&t.type==="todo")moveTo(t,{project:sec.slice(2)});else if(sec.startsWith("a:")&&t.area!==sec.slice(2)&&t.type==="todo"&&!t.project)moveTo(t,{area:sec.slice(2)})}
      else if((v.type==="anytime"||v.type==="someday")&&t.type==="todo"){if(sec.startsWith("p:")&&t.project!==sec.slice(2))moveTo(t,{project:sec.slice(2)});else if(sec.startsWith("a:")&&(t.area!==sec.slice(2)||t.project))moveTo(t,{area:sec.slice(2)});else if(sec===""&&(t.project||t.area))moveTo(t,{none:true})}
    }
    order.forEach((id,k)=>{const t=TK(id);if(t)t[key]=k})})}
function dropMagic(d){
  if(!d){return}
  if(d.type==="heading"){UI.sel=new Set([d.hid]);newTodo();return}
  if(d.type==="evening"){UI.sel.clear();const t=newTodo();t.evening=true;render();openCardFocus(t.id);return}
  if(d.type==="day"){const before=snap();UI.sel.clear();const t=newTodo();t.date=d.date;t.start="anytime";render();openCardFocus(t.id);return}
  if(d.type!=="list")return;
  const v=UI.view;const sec=d.sec||"";const key=v.type==="today"?"tidx":"idx";
  const peers=qsa(".row[data-id],.card[data-id]",d.secEl).map(x=>TK(x.dataset.id)).filter(Boolean);let i=d.before?peers.findIndex(t=>t.id===d.before):peers.length;if(i<0)i=peers.length;
  const prev=peers[i-1],next=peers[i];const val=prev&&next?(prev[key]+next[key])/2:prev?prev[key]+1:next?next[key]-1:0;
  const o={};if(v.type==="project"&&sec.startsWith("h:"))o.heading=sec.slice(2);if(v.type==="today"&&sec==="evening")o.evening=true;if(sec.startsWith("p:")){o.project=sec.slice(2)}if(sec.startsWith("a:"))o.area=sec.slice(2);
  UI.sel.clear();newTodo({at:{idx:key==="idx"?val:undefined,tidx:key==="tidx"?val:undefined,o}})}
function openCardFocus(id){const c=qs(`.card[data-id="${id}"] .ctitle`);c&&c.focus()}
