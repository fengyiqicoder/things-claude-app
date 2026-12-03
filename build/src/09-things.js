/* ===================== Things 3 menus, context menus, settings, Get Info, Share, text tools, NL capture =====================
   Menu order, separators and labels follow the original's menu bar (Things 3.24.2, read on screen 2026-12-01).
   Networked items are not built (Things Cloud, Rate, Support). Items an artifact window cannot do are left out
   (New Things Window, Open in New Window, Services, Autofill, Dictation). Function declarations here replace
   the earlier ones with the same name (later declaration wins). */

/* ---------- extra commands ---------- */
cmd("getInfo","Get Info","信息","",()=>openInfo(),()=>targetIds().length>0);
cmd("share","Share…","分享…","",()=>openShare(),()=>targetIds().length>0||UI.view.type==="project"||UI.view.type==="area");
cmd("findText","Find in Text…","在文本中查找…","⇧⌘F",()=>openFindText(false),()=>!!noteField());
cmd("findReplace","Find and Replace in Text…","在文本中查找与替换…","⌥⇧⌘F",()=>openFindText(true),()=>!!noteField());
cmd("pageSetup","Page Setup…","页面设置…","⇧⌘P",()=>openPrintSetup());
cmd("tutorial","Create Tutorial Project","创建教程项目","",()=>createTutorial());
cmd("md_quote","Quote","引用","⌘'",()=>mdCmd("quote"));
cmd("md_learn","Learn More…","了解详情…","",()=>openMarkdownHelp());
cmd("tUpper","Make Upper Case","变为大写","",()=>transformText("upper"),()=>!!textField());
cmd("tLower","Make Lower Case","变为小写","",()=>transformText("lower"),()=>!!textField());
cmd("tCap","Capitalize","首字母大写","",()=>transformText("cap"),()=>!!textField());
cmd("speak","Start Speaking","开始朗读","",()=>speakSel(),()=>"speechSynthesis" in window);
cmd("speakStop","Stop Speaking","停止朗读","",()=>{try{speechSynthesis.cancel()}catch{}},()=>"speechSynthesis" in window);
cmd("spellAI","Check Spelling","检查拼写","⌘;",()=>aiTextFix("spelling"),()=>!!noteField());
cmd("spellShow","Show Spelling and Grammar","显示拼写和语法","⌘:",()=>aiTextFix("grammar"),()=>!!noteField());
cmd("smartQuotes","Smart Quotes","智能引号","",()=>aiTextFix("quotes"),()=>!!noteField());
cmd("smartDashes","Smart Dashes","智能破折号","",()=>aiTextFix("dashes"),()=>!!noteField());
cmd("toggleToolbar","Hide Toolbar","隐藏工具栏","⌥⌘T",()=>{const b=$("bbar");b.hidden=!b.hidden;lsSet("things-ai-alt.toolbar",b.hidden?"0":"1")});
cmd("markIncomplete","Mark as Incomplete","标记为未完成","",()=>toggleComplete("open"),()=>targetTasks().some(t=>t.status!=="open"));
cmd("emptyTrashNow","Empty Trash","倾倒废纸篓","⇧⌘⌫",()=>askEmptyTrash());
cmd("capture","Capture with Claude…","用 Claude 快速记录…","",()=>openQuickEntry({claude:true}));
cmd("aiBreakProject","Break Project into To-Dos","把项目拆成待办","",()=>aiBreakProject(),()=>UI.view.type==="project");
cmd("ask","Ask Claude","问 Claude","⇧⌘X",()=>toggleAsk());
cmd("logCompleted","Log Completed","归档已完成","⇧⌘Y",()=>{let n=0;closeCard();mutate(T("Log Completed","归档已完成"),()=>{n=logCompleted()});toast(ZH()?`已把 ${n} 项移到日志簿`:`${n} item${n===1?"":"s"} moved to the Logbook`)},()=>allTasks().some(t=>t.status!=="open"&&!t.logged&&!t.trashed&&t.type!=="heading"));
cmd("emptyTrash","Empty Trash…","倾倒废纸篓…","⇧⌘⌫",()=>askEmptyTrash()); /* QA r1: shortcut shown as in the original */
cmd("duplicate","Duplicate","复制","⌘D",()=>duplicateSel(),()=>hasTodo());
cmd("moveHere","Move Here","移动这里","⌥⌘V",()=>pasteItems(true),()=>!!CLIP.ids.length);
cmd("removeParent","Remove From Project/Area","从项目/区域中移除","",()=>{const ts=targetTasks();commitCard();mutate(T("Remove From Project/Area","从项目/区域中移除"),()=>ts.forEach(t=>moveTo(TK(t.id),{none:true})))},()=>targetTasks().some(t=>t.project||t.area));
cmd("toggleSide","Hide Sidebar","隐藏侧边栏","⌘/",()=>toggleSide());
cmd("newRepeating","New Repeating To-Do","新建重复的待办事项","",()=>newRepeating());
cmd("newHeadingSel","New Heading with Selection","通过选择新建标题","⌥⇧⌘N",()=>newHeading(true),()=>UI.view.type==="project"&&UI.sel.size>0);
cmd("complete","Mark as Completed","标记为已完成","⌘K",()=>toggleComplete("done"),hasTodo);
cmd("cancel","Mark as Canceled","标记为已取消","⌥⌘K",()=>toggleComplete("canceled"),hasTodo);
cmd("sClear","Clear","清除","⌘R",()=>quickWhen("anytime"),hasTodo);
cmd("tagsWindow","Tags","标签","⌃⌘T",()=>openTagManager());
cmd("settings","Settings…","设置…","⌘,",()=>openSettings());
cmd("importTodoist","Import From Todoist…","从 Todoist 导入…","",()=>openImport("todoist"));
cmd("importOther","Import From Other Apps…","从其他应用导入…","",()=>openImport());
cmd("reveal","Show in List","在列表中显示","⌘L",()=>{const id=targetIds()[0];if(id){const t=TK(id);if(t&&(t.project||t.area)){go(t.project?{type:"project",id:t.project}:{type:"area",id:t.area});selectOnly(id)}else reveal(id)}},has);
const revealLabel=()=>{const t=TK(targetIds()[0]);return t&&t.project?T("Show in Project","在项目中显示"):t&&t.area?T("Show in Area","在区域中显示"):T("Show in List","在列表中显示")};

/* ---------- the menu bar (installed app: native menus; browser tab: the menu button) ---------- */
function menuTree(){const I=(id,o)=>({cmd:id,...(o||{})});return[
  {en:"Things",zh:"Things",items:[I("settings"),"-",I("emptyTrash"),"-",I("ask")]},
  {en:"File",zh:"文件",items:[I("newTodo"),I("newRepeating"),I("newHeading"),I("newHeadingSel"),I("newProject"),I("newArea"),"-",
    {en:"Import",zh:"导入",items:[I("importTodoist"),I("importOther"),"-",I("restore")]},{en:"Export",zh:"导出",items:[I("exportJSON"),I("exportCSV"),I("exportMD"),"-",I("backup")]},"-",I("pageSetup"),I("print")]},
  {en:"Edit",zh:"编辑",items:[I("undo"),I("redo"),"-",I("cut"),I("copy"),I("paste"),I("moveHere"),I("delete"),I("selectAll"),I("duplicate"),"-",I("quickFind"),I("findText"),I("findReplace"),
    {en:"Markdown",zh:"标记",items:[I("md_b"),I("md_i"),I("md_s"),I("md_hl"),"-",I("md_h1"),I("md_ul"),I("md_ol"),I("md_task"),"-",I("md_link"),I("md_code"),I("md_block"),"-",I("md_in"),I("md_out"),"-",I("md_learn")]},
    {en:"Spelling and Grammar",zh:"拼写和语法",items:[I("spellShow"),I("spellAI")]},{en:"Substitutions",zh:"替换",items:[I("smartQuotes"),I("smartDashes")]},
    {en:"Transformations",zh:"转换",items:[I("tUpper"),I("tLower"),I("tCap")]},{en:"Speech",zh:"语音",items:[I("speak"),I("speakStop")]}]},
  {en:"View",zh:"查看",items:[I("toggleSide",{label:()=>$("app").classList.contains("noside")?T("Show Sidebar","显示侧边栏"):T("Hide Sidebar","隐藏侧边栏")}),I("toggleToolbar",{label:()=>$("bbar").hidden?T("Show Toolbar","显示工具栏"):T("Hide Toolbar","隐藏工具栏")}),
    {en:"Go To",zh:"前往",items:[I("goInbox"),I("goToday"),I("goUpcoming"),I("goAnytime"),I("goSomeday"),I("goLogbook"),"-",I("goProjects"),I("goDeadlines"),I("goRepeating")]},
    {en:"Next Action Steps",zh:"后续操作步骤",items:[{head:T("Number of Remaining Project Steps Displayed","显示的剩余项目步数")},...[1,2,3,5,0].map(n=>({fnItem:true,label:n?String(n):T("All","全部"),check:()=>(DB.settings.steps??3)===n,fn:()=>{DB.settings.steps=n;DB.settings.u=now();scheduleSave();render()}}))]}]},
  {en:"Items",zh:"项",items:[I("when"),I("move"),I("tags"),I("deadline"),{en:"Complete",zh:"完成",items:[I("complete"),I("cancel"),I("markIncomplete")]},
    {en:"Shortcuts",zh:"捷径",items:[{head:T("When","时间")},I("sToday"),I("sEvening"),I("sSomeday"),I("sClear")]},"-",I("getInfo"),I("convertProject"),"-",I("removeParent"),"-",I("reveal",{label:revealLabel}),I("share"),I("logCompleted")]},
  {en:"Window",zh:"窗口",items:[I("tagsWindow"),I("quickEntry"),I("ask")]},
  {en:"Help",zh:"帮助",items:[I("tutorial"),I("shortcuts")]}]}
const cmdLabel=x=>typeof x.label==="function"?x.label():x.label||L_(CMD[x.cmd]);
function toMenuItems(items){return items.map(x=>{if(x==="-")return"-";if(x.head)return{head:x.head};if(x.fnItem)return{label:x.label,check:x.check&&x.check(),fn:x.fn};
  if(x.cmd){const c=CMD[x.cmd];return{label:cmdLabel(x),key:c.key,disabled:!c.enabled(),fn:()=>runCmd(c.id,"menu")}}return{label:T(x.en,x.zh),sub:toMenuItems(x.items)}})}
function openMainMenu(anchor){openMenu(anchor,menuTree().map(m=>({label:T(m.en,m.zh),sub:toMenuItems(m.items)})))}
function nativeMenu(){const conv=items=>items.map(x=>{if(x==="-")return{type:"separator"};if(x.head)return{label:x.head,enabled:false};
    if(x.fnItem)return{label:x.label,type:"checkbox",checked:!!(x.check&&x.check()),click:()=>{x.fn();refreshNativeMenu()}};
    if(x.cmd){const c=CMD[x.cmd];const roleIds={undo:"undo",redo:"redo",cut:"cut",copy:"copy",paste:"paste",selectAll:"selectAll"};
      if(roleIds[c.id])return{role:roleIds[c.id]};return{label:cmdLabel(x),accelerator:accel(c.key),enabled:c.enabled(),click:()=>runCmd(c.id,"menu")}}
    return{label:T(x.en,x.zh),submenu:conv(x.items)}});
  return conv(menuTree())}
let nativeTimer=0;
function refreshNativeMenu(){if(!DESK.app||!DESK.api?.Menu)return;clearTimeout(nativeTimer);nativeTimer=setTimeout(()=>{DESK.api.Menu.setApplicationMenu(nativeMenu()).catch(()=>{})},150)}

/* ---------- context menus, in the original's order ---------- */
function popupMenu(at,items){if(DESK.app&&DESK.api?.Menu?.popup){DESK.api.Menu.popup(toNative(items)).catch(()=>openMenu(at,items));return}openMenu(at,items)}
function toNative(items){return items.filter(Boolean).map(it=>{if(it==="-")return{type:"separator"};if(it.head)return{label:it.head,enabled:false};if(it.sub)return{label:it.label,submenu:toNative(it.sub)};return{label:it.label,enabled:!it.disabled,click:()=>setTimeout(()=>it.fn&&it.fn(),0)}})}
function tidyMenu(items){const out=[];for(const it of items.filter(Boolean)){if(it==="-"&&(!out.length||out[out.length-1]==="-"))continue;out.push(it)}while(out[out.length-1]==="-")out.pop();return out}
const completeSub=()=>[{label:T("Mark as Completed","标记为已完成"),key:"⌘K",fn:()=>toggleComplete("done")},{label:T("Mark as Canceled","标记为已取消"),key:"⌥⌘K",fn:()=>toggleComplete("canceled")},{label:T("Mark as Incomplete","标记为未完成"),disabled:!targetTasks().some(t=>t.status!=="open"),fn:()=>toggleComplete("open")}];
const shortcutsSub=()=>[{head:T("When","时间")},{label:T("Today","今天"),key:"⌘T",fn:()=>quickWhen("today")},{label:T("This Evening","今晚"),key:"⌘E",fn:()=>quickWhen("evening")},{label:T("Someday","某天"),key:"⌘O",fn:()=>quickWhen("someday")},{label:T("Clear","清除"),key:"⌘R",fn:()=>quickWhen("anytime")}];
function listContext(e){let id;if(e.fromMore){id=UI.open;if(!id)return}else{const row=e.target.closest(".row[data-id],.heading[data-hid]");if(!row||e.target.closest(".card"))return;e.preventDefault();id=row.dataset.id||row.dataset.hid;if(!UI.sel.has(id)){UI.sel=new Set([id]);UI.anchor=id;render()}}
  const t=TK(id);const at={x:e.clientX,y:e.clientY};if(!t)return;
  if(e.target&&e.target.closest("[data-cb]")&&t.type!=="heading"){popupMenu(at,completeSub());return}
  if(t.type==="heading"){headingMenu(at,id);return}
  const many=UI.sel.size>1;
  if(t.trashed){popupMenu(at,[{label:T("Put Back","放回"),fn:()=>{const ids=[...UI.sel];mutate(T("Put Back","放回"),()=>restoreItems(ids));UI.sel.clear();render()}},"-",{label:T("Delete Immediately","立即删除"),fn:deleteSel}]);return}
  if(t.logged){popupMenu(at,tidyMenu([{label:T("Mark as Incomplete","标记为未完成"),fn:()=>toggleComplete("open")},{label:T("Get Info","信息"),fn:()=>openInfo()},"-",{label:T("Delete To-Do","删除待办事项"),fn:deleteSel}]));return}
  const isP=t.type==="project";const parent=t.project?T("Remove From Project","从项目中移除"):t.area?T("Remove From Area","从区域中移除"):null;
  popupMenu(at,tidyMenu([{label:T("When…","时间…"),key:"⌘S",fn:()=>openWhen(at)},{label:T("Move…","移动…"),key:"⇧⌘M",fn:()=>openMove(at)},{label:T("Tags…","标签…"),key:"⇧⌘T",fn:()=>openTags(at)},{label:T("Deadline…","截止日期…"),key:"⇧⌘D",fn:()=>openDeadline(at)},
    {label:T("Complete","完成"),sub:completeSub()},{label:T("Shortcuts","捷径"),sub:shortcutsSub()},"-",
    !many?{label:T("Repeat…","重复…"),key:"⇧⌘R",fn:()=>openRepeat(id)}:null,{label:T("Get Info","信息"),fn:()=>openInfo()},
    {label:isP?T("Duplicate Project","复制项目"):T("Duplicate To-Do","复制待办事项"),key:"⌘D",fn:duplicateSel},!many&&!isP?{label:T("Convert to Project…","转换为项目…"),fn:convertSel}:null,
    {label:isP?T("Delete Project","删除项目"):T("Delete To-Do","删除待办事项"),key:"⌫",fn:deleteSel},"-",
    parent?{label:parent,fn:()=>runCmd("removeParent")}:null,"-",
    {label:revealLabel(),key:"⌘L",fn:()=>runCmd("reveal")},{label:T("Share…","分享…"),fn:()=>openShare()},
    {label:T("Log Completed","归档已完成"),key:"⇧⌘Y",disabled:!CMD.logCompleted.enabled(),fn:()=>runCmd("logCompleted")}]))}
function projectMenu(anchor,pid){const p=TK(pid);if(!p)return;const ctx=lab=>({tasks:[p],apply:fn=>mutate(lab,()=>fn(TK(pid)))});
  popupMenu(anchor,tidyMenu([{label:T("When…","时间…"),fn:()=>openWhen(anchor,ctx(T("When","时间")))},{label:T("Move…","移动…"),fn:()=>openMove(anchor,ctx(T("Move","移动")))},{label:T("Tags…","标签…"),fn:()=>openTags(anchor,ctx(T("Tags","标签")))},{label:T("Deadline…","截止日期…"),fn:()=>openDeadline(anchor,ctx(T("Deadline","截止日期")))},
    {label:T("Complete","完成"),sub:[{label:T("Mark as Completed","标记为已完成"),fn:()=>completeProject(pid,"done")},{label:T("Mark as Canceled","标记为已取消"),fn:()=>completeProject(pid,"canceled")},{label:T("Mark as Incomplete","标记为未完成"),disabled:p.status==="open",fn:()=>{mutate(T("Mark as Incomplete","标记为未完成"),()=>{const x=TK(pid);x.status="open";x.stop=null;x.logged=false})}}]},"-",
    {label:T("Rename","重命名"),fn:()=>{if(!(UI.view.type==="project"&&UI.view.id===pid))go({type:"project",id:pid});setTimeout(()=>editTitle(),0)}},{label:T("Get Info","信息"),fn:()=>openInfo([pid])},
    {label:T("Duplicate Project","复制项目"),fn:()=>{let c;mutate(T("Duplicate Project","复制项目"),()=>{c=duplicate(TK(pid))});go({type:"project",id:c.id})}},
    {label:T("Delete Project","删除项目"),fn:()=>{mutate(T("Delete Project","删除项目"),()=>trashItems([pid]));if(UI.view.type==="project"&&UI.view.id===pid)go(p.area?{type:"area",id:p.area}:{type:"anytime"});else render();toast(T("Project moved to Trash","项目已移到废纸篓"),{label:T("Undo","撤销"),fn:undo})}},"-",
    {label:T("Share…","分享…"),fn:()=>openShare([pid])},
    AI.ok?"-":null,AI.ok?{label:T("Break Project into To-Dos","把项目拆成待办"),fn:()=>{if(!(UI.view.type==="project"&&UI.view.id===pid))go({type:"project",id:pid});aiBreakProject()}}:null]))}
function areaMenu(anchor,aid){popupMenu(anchor,tidyMenu([{label:T("Tags…","标签…"),fn:()=>{const a=AR(aid);openTags(anchor,{tasks:[a],apply:fn=>mutate(T("Tags","标签"),()=>fn(AR(aid)))})}},"-",
  {label:T("Rename","重命名"),fn:()=>{if(!(UI.view.type==="area"&&UI.view.id===aid))go({type:"area",id:aid});setTimeout(()=>editTitle(),0)}},
  {label:T("Delete Area","删除区域"),fn:()=>{const n=allTasks().filter(t=>t.area===aid&&!t.trashed).length;confirmDlg(T("Delete Area?","删除区域？"),ZH()?`区域里的 ${n} 个项目和待办事项会移到废纸篓。`:`The ${n} project${n===1?"":"s"} and to-do${n===1?"":"s"} in it move to the Trash.`,T("Delete","删除"),()=>{mutate(T("Delete Area","删除区域"),()=>{trashItems(allTasks().filter(t=>t.area===aid).map(t=>t.id));for(const t of allTasks())if(t.area===aid)t.area=null;delete DB.areas[aid]});go({type:"anytime"});toast(T("Area deleted","区域已删除"),{label:T("Undo","撤销"),fn:undo})},true)}},"-",
  {label:T("Share…","分享…"),fn:()=>openShare(null,aid)}]))}
function sideContext(e){const it=e.target.closest(".sitem");if(!it)return;e.preventDefault();const at={x:e.clientX,y:e.clientY};
  it.classList.add("menuon");const off=()=>it.classList.remove("menuon");setTimeout(()=>{const L=topLayer();if(L){const o=L.onClose;L.onClose=()=>{off();o&&o()}}else off()},0);
  if(it.dataset.proj)projectMenu(at,it.dataset.proj);else if(it.dataset.area)areaMenu(at,it.dataset.area);
  else if(it.dataset.nav==="trash")popupMenu(at,[{label:T("Empty Trash…","倾倒废纸篓…"),fn:askEmptyTrash}]);else if(it.dataset.nav==="logbook")popupMenu(at,[{label:T("Log Completed","归档已完成"),key:"⇧⌘Y",disabled:!CMD.logCompleted.enabled(),fn:()=>runCmd("logCompleted")}]);else off()}

/* ---------- Get Info ---------- */
function openInfo(ids){ids=ids||targetIds();const t=TK(ids[0]);if(!t)return;const f=ms=>ms?new Date(ms).toLocaleString(ZH()?"zh-CN":"en-US",{dateStyle:"medium",timeStyle:"short"}):"—";
  const rows=[[T("Created","创建日期"),f(t.created)],[T("Modified","修改日期"),f(t.u)],t.stop?[t.status==="canceled"?T("Canceled","取消日期"):T("Completed","完成日期"),f(t.stop)]:null].filter(Boolean);
  dialog({title:T("Get Info","信息"),body:`<p class="uc" data-no-i18n><b>${esc(t.title||T("New To-Do","新建待办事项"))}</b></p><table style="border-collapse:collapse">${rows.map(([a,b])=>`<tr><td style="padding:3px 14px 3px 0;color:var(--muted)">${esc(a)}</td><td>${esc(b)}</td></tr>`).join("")}</table>`,enter:true,buttons:[{label:T("OK","好"),cls:"pri"}]})}

/* ---------- Share… (LOCAL: copy as text, save as Markdown) ---------- */
function shareText(ids,aid){const list=ids?ids.map(TK).filter(Boolean):aid?allTasks().filter(t=>t.area===aid&&!t.trashed&&!t.logged):targetIds().length?targetTasks():UI.view.type==="project"?[TK(UI.view.id)]:[];
  const out=[];for(const t of list){out.push(`${t.status==="done"?"[x]":"[ ]"} ${t.title}`);if(t.notes)out.push(t.notes.split("\n").map(l=>"    "+l).join("\n"));for(const c of t.cl)out.push(`    - [${c.d?"x":" "}] ${c.t}`);
    if(t.type==="project")for(const c of children(t.id).filter(x=>x.type==="todo"&&!x.trashed&&!x.logged))out.push(`    - [${c.status==="done"?"x":" "}] ${c.title}`)}
  if(aid)out.unshift(AR(aid)?.title||"");return out.join("\n")}
function openShare(ids,aid){const text=shareText(ids,aid);if(!text.trim()){toast(T("Select a to-do first.","请先选择一个待办事项。"));return}
  dialog({title:T("Share…","分享…"),body:`<textarea readonly class="uc" data-no-i18n style="min-height:120px">${esc(text)}</textarea><p class="muted">${esc(T("Copy the text into a message or save it as a Markdown file.","把文字拷贝到消息里，或存成 Markdown 文件。"))}</p>`,
    buttons:[{label:T("Cancel","取消")},"sp",{label:T("Save as Markdown…","存储为 Markdown…"),fn:()=>{saveFile(`things-${stamp()}.md`,text.replace(/^\[x\]/gm,"- [x]").replace(/^\[ \]/gm,"- [ ]"),"text/markdown")}},{label:T("Copy","拷贝"),cls:"pri",fn:(c,L)=>{const ta=qs("textarea",L.el);ta.focus();ta.select();let ok=false;try{ok=document.execCommand("copy")}catch{}try{navigator.clipboard?.writeText?.(text).catch(()=>{})}catch{}toast(T("Copied","已拷贝"))}}]})}

/* ---------- Find in Text (inside the open to-do's notes) ---------- */
function noteField(){const a=document.activeElement;if(a&&a.classList&&(a.classList.contains("cnotes")||a.id==="pnotesEd"))return a;const c=UI.open&&qs(`.card[data-id="${UI.open}"] .cnotes`);return c||null}
function textField(){const a=document.activeElement;return a&&(a.tagName==="TEXTAREA"||a.tagName==="INPUT"&&a.type==="text")&&a.id!=="kbd"?a:null}
function openFindText(replace){const ta=noteField();if(!ta){toast(T("Open a to-do and click into its notes first.","请先打开待办并点进备注。"));return}
  if(ta.hidden){qs("[data-notesview]",ta.closest(".card"))?.setAttribute("hidden","");ta.hidden=false;autoGrow(ta)}
  const L=dialog({title:replace?T("Find and Replace in Text","在文本中查找与替换"):T("Find in Text","在文本中查找"),body:`<label class="opt">${esc(T("Find","查找"))} <input type="text" data-f autofocus></label>${replace?`<label class="opt">${esc(T("Replace","替换"))} <input type="text" data-r></label>`:""}<p class="muted" data-st></p>`,
    buttons:[{label:T("Done","完成")},"sp",replace?{label:T("Replace All","全部替换"),keep:true,fn:(c,L)=>{const f=qs("[data-f]",L.el).value;if(!f)return false;const r=qs("[data-r]",L.el).value;const n=ta.value.split(f).length-1;ta.value=ta.value.split(f).join(r);ta.dispatchEvent(new Event("input"));qs("[data-st]",L.el).textContent=ZH()?`替换了 ${n} 处`:`${n} replaced`;return false}}:null,
      {label:T("Next","下一个"),cls:"pri",keep:true,fn:(c,L)=>{findNext(ta,qs("[data-f]",L.el).value,qs("[data-st]",L.el));return false}}].filter(Boolean),enter:true});return L}
function findNext(ta,f,st){if(!f)return;let i=ta.value.indexOf(f,ta.selectionEnd);if(i<0)i=ta.value.indexOf(f);if(i<0){st.textContent=T("Not found","未找到");return}ta.focus();ta.setSelectionRange(i,i+f.length);st.textContent="";}
function transformText(k){const ta=textField();if(!ta)return;const s=ta.selectionStart,e=ta.selectionEnd;const sel=s===e?ta.value:ta.value.slice(s,e);
  const out=k==="upper"?sel.toUpperCase():k==="lower"?sel.toLowerCase():sel.replace(/\b\p{L}/gu,c=>c.toUpperCase());if(s===e)ta.value=out;else ta.setRangeText(out,s,e,"select");ta.dispatchEvent(new Event("input"))}
function speakSel(){try{const ta=textField();const s=ta?(ta.value.slice(ta.selectionStart,ta.selectionEnd)||ta.value):(TK(targetIds()[0])?.title||"");if(!s.trim())return;const u=new SpeechSynthesisUtterance(s.slice(0,4000));if(/[一-鿿]/.test(s))u.lang="zh-CN";speechSynthesis.cancel();speechSynthesis.speak(u)}catch{toast(T("Speech isn't available here.","这里无法朗读。"))}}
/* spelling, grammar and substitutions in notes: Claude does it, one undoable change */
async function aiTextFix(kind){const ta=noteField();if(!ta){toast(T("Open a to-do and click into its notes first.","请先打开待办并点进备注。"));return}
  if(!AI.ok||!CAP.sample){toast(window.claude?copyPrompt():T("Claude isn't available here, so this can't run.","这里无法使用 Claude，无法执行。"));return}
  const src=ta.value;if(!src.trim())return;const what={spelling:"Fix spelling mistakes only.",grammar:"Fix spelling and grammar; keep meaning, tone and Markdown.",quotes:"Replace straight quotes with typographic (smart) quotes; change nothing else.",dashes:"Replace -- and spaced hyphens used as dashes with en/em dashes; change nothing else."}[kind];
  toast(T("Claude is checking the notes…","Claude 正在检查备注…"));
  try{const r=await CAP.sample.json(`${what}\nText (keep its language):\n<<<\n${src.slice(0,60000)}\n>>>\nReply with only JSON: {"text":"the corrected text","changes":number}`,{modelTier:"default",cache:false});
    if(!r||typeof r.text!=="string")throw{code:"invalid_json"};if(r.text===src){toast(T("No changes needed.","不需要修改。"));return}
    const id=UI.open;commitCard();const before=snap();ta.value=r.text.slice(0,100000);ta.dispatchEvent(new Event("input"));
    /* QA r1: the correction is its own undo step (it used to fall outside every snapshot, so ⌘Z skipped it) */
    if(id&&TK(id)){TK(id).notes=ta.value;if(snap()!==before){stampChanges(before);undoStack.push({label:T("Correct Notes","修改备注"),before,after:snap(),sel:[id]});if(undoStack.length>60)undoStack.shift();redoStack.length=0;updateUndoBtns()}reopenCardSnap();scheduleSave()}
    toast(T("Notes corrected","备注已修改"),{label:T("Undo","撤销"),fn:()=>{ta.value=src;ta.dispatchEvent(new Event("input"))}})}
  catch(e){toast(aiErr(e)||T("Stopped.","已停止。"))}}
function openMarkdownHelp(){dialog({title:T("Markdown","标记"),body:`<table style="border-collapse:collapse">${[["**bold**",T("Bold","粗体")],["*italic*",T("Italic","斜体")],["~~text~~",T("Strikethrough","删除")],["::text::",T("Highlight","突出显示")],["# ",T("Heading","标题")],["- ",T("List","列表")],["1. ",T("Numbered List","编号的列表")],["- [ ] ",T("Task List","任务列表")],["[text](url)",T("Link","链接")],["`code`",T("Code","代码")],["```",T("Code Block","代码块")],["> ",T("Quote","引用")]].map(([a,b])=>`<tr><td style="padding:3px 14px 3px 0"><code>${esc(a)}</code></td><td>${esc(b)}</td></tr>`).join("")}</table>`,buttons:[{label:T("Done","完成"),cls:"pri"}]})}

/* ---------- Page Setup / Print options ---------- */
function openPrintSetup(){const o=JSON.parse(lsGet("things-ai-alt.print")||"{}");
  dialog({title:T("Page Setup","页面设置"),body:`<label class="opt">${esc(T("Scope:","范围："))} <select data-p="scope"><option value="list">${esc(T("Entire List","整个列表"))}</option><option value="sel" ${o.scope==="sel"?"selected":""}>${esc(T("Selected Items","所选项"))}</option></select></label>
    <label class="opt">${esc(T("Font Size:","字体大小："))} <select data-p="size"><option value="large" ${o.size==="large"?"selected":""}>${esc(T("Large","大"))}</option><option value="normal" ${!o.size||o.size==="normal"?"selected":""}>${esc(T("Normal","正常"))}</option><option value="small" ${o.size==="small"?"selected":""}>${esc(T("Small","小"))}</option></select></label>
    <label class="opt">${esc(T("Notes:","备注："))} <select data-p="notes"><option value="full">${esc(T("Full","完整"))}</option><option value="limit" ${o.notes==="limit"?"selected":""}>${esc(T("Limit Size","限制大小"))}</option><option value="hide" ${o.notes==="hide"?"selected":""}>${esc(T("Hide","隐藏"))}</option></select></label>`,
    buttons:[{label:T("Cancel","取消")},"sp",{label:T("Print","打印"),cls:"pri",fn:(c,L)=>{const n={};qsa("[data-p]",L.el).forEach(s=>n[s.dataset.p]=s.value);lsSet("things-ai-alt.print",JSON.stringify(n));setTimeout(printList,50)}}]})}

/* ---------- Help ▸ Create Tutorial Project (our own words) ---------- */
function createTutorial(){let pid;mutate(T("Create Tutorial Project","创建教程项目"),()=>{const p=newTask({type:"project",title:T("Meet Things AI Alt","认识 Things AI 替代"),start:"anytime",notes:T("A short tour. Complete each to-do when you have tried it.","简短的介绍。试过之后就把每一项勾掉。"),idx:maxIdx(openProjects())});pid=p.id;
  const steps=ZH()?["点 + 或按空格键新建待办","双击一个待办打开它，写备注和检查列表","按 ⌘S 选择时间：今天、今晚或某一天","把待办拖到左侧的项目里","按 ⌘F 或直接打字快速查找","点右上角的 ✦ 或按 ⇧⌘X 问 Claude"]:["Click + or press Space to add a to-do","Double-click a to-do to open it; add notes and a checklist","Press ⌘S to choose When: Today, This Evening or a date","Drag a to-do onto a project in the sidebar","Press ⌘F, or just start typing, to Quick Find","Click ✦ at the top right or press ⇧⌘X to Ask Claude"];
  steps.forEach((s,i)=>newTask({title:s,project:p.id,start:"anytime",idx:i}))});go({type:"project",id:pid})}

/* ---------- Settings: General · Quick Entry (Things Cloud, Reminders and Calendar are not built) ---------- */
function openSettings(tab){tab=tab||"general";const s=DB.settings;const lang=lsGet("appstore.lang")||"auto";const sel=(k,opts)=>`<select data-s="${k}">${opts.map(([v,l])=>`<option value="${v}" ${String(s[k])===String(v)?"selected":""}>${esc(l)}</option>`).join("")}</select>`;
  const general=`<div class="setgrid">
    <span>${esc(T("Move completed items to Logbook:","将完成的项移到日志簿："))}</span>${sel("logMode",[["immediately",T("Immediately","立即")],["daily",T("Daily","每天")],["manually",T("Manually","手动")]])}
    <span>${esc(T("Badge count:","Dock 计数："))}</span>${sel("badge",[["none",T("None","无")],["deadlines",T("Deadlines Only","到期项")],["today",T("Today","到期 + 今天")],["todayinbox",T("Today + Inbox","到期 + 今天 + 收件箱")]])}
    <span>${esc(T("Appearance:","外观："))}</span>${sel("theme",[["system",T("Automatic","自动")],["light",T("Light","浅色")],["dark",T("Dark","深色")]])}
    <span>${esc(T("Text Size:","文字大小："))}</span><span class="tsz"><small>A</small><input type="range" min="-2" max="4" step="1" data-s="textSize" value="${s.textSize||0}"><b>A</b><button class="btn" data-c="textDefault">${esc(T("Default","默认"))}</button></span>
    <span>${esc(T("Week starts on:","每周开始于："))}</span>${sel("weekStart",[0,1,6].map(d=>[d,T(WD_EN[d],WD_ZH[d])]))}
    <span>${esc(T("Language:","语言："))}</span><select data-lang><option value="auto" ${lang==="auto"?"selected":""}>${esc(T("Automatic","自动"))}</option><option value="en" ${lang==="en"?"selected":""}>English</option><option value="zh" ${lang==="zh"?"selected":""}>中文</option></select></div>
    <hr><label class="opt"><input type="checkbox" data-s="groupToday" ${s.groupToday?"checked":""}> ${esc(T("Group to-dos in the Today list by project or area","按项目或区域群组“今天”列表中的待办事项"))}</label>
    <label class="opt"><input type="checkbox" data-perm="notifications" ${(!DESK.app||DESK.perms.notifications==="granted")&&s.remind?"checked":""}> ${esc(T("Show reminders as notifications","以通知显示提醒"))}</label>
    <label class="opt"><input type="checkbox" data-perm="menu-bar" ${DESK.app&&DESK.perms["menu-bar"]==="granted"&&s.menubar?"checked":""}> ${esc(T("Show the Today count in the menu bar","在菜单栏显示“今天”的数量"))}</label>
    ${DESK.app?"":`<p class="muted">${esc(T("Notifications and the menu bar item work in the installed app. In a browser tab reminders show inside the page while it is open.","通知和菜单栏项目在安装后的 app 中可用。在浏览器标签页里，提醒会在页面打开时显示在页面内。"))}</p>`}`;
  const qe=`<label class="opt"><input type="checkbox" data-perm="shortcuts" ${QE.on?"checked":""}> ${esc(T("Enable shortcut for Quick Entry:","为“快速录入”功能启用快捷键"))} <b>${esc(IS_MAC?"⌃⇧Space":"Ctrl+Shift+Space")}</b></label>
    <p class="muted">${esc(T("Quick Entry adds a to-do from anywhere, without switching to this window.","快速输入可以在任何地方添加待办事项，无需切换到这个窗口。"))} ${esc(T("Inside the window ⌃Space works too. A system-wide shortcut needs two modifier keys, so it is ⌃⇧Space; it works in the installed app.","在窗口内 ⌃空格 同样可用。全局快捷键需要两个修饰键，所以是 ⌃⇧空格，在安装后的 app 中可用。"))}</p>
    <label class="opt">${esc(T("Quick Entry saves to","“快速录入”存储位置"))} ${sel("qeDest",[["inbox",T("Inbox","收件箱")],["today",T("Today","今天")]])} ${esc(T("by default","默认"))}</label>`;
  const tabs=`<div class="tabs"><button data-tab="general" class="${tab==="general"?"on":""}">${esc(T("General","常规"))}</button><button data-tab="qe" class="${tab==="qe"?"on":""}">${esc(T("Quick Entry","快速输入"))}</button></div>`;
  dialog({title:T("Settings","设置"),tabs,body:tab==="general"?general:qe,buttons:[{label:T("Done","完成"),cls:"pri"}],init(el,close){
    el.querySelector(".tabs").addEventListener("click",e=>{const b=e.target.closest("[data-tab]");if(b&&b.dataset.tab!==tab){close();openSettings(b.dataset.tab)}});
    el.addEventListener("input",e=>{const x=e.target;if(x.dataset.s==="textSize"){DB.settings.textSize=+x.value;DB.settings.u=now();scheduleSave();applyTheme()}});
    el.addEventListener("change",async e=>{const x=e.target;
      if(x.dataset.s&&x.dataset.s!=="textSize"){const k=x.dataset.s;DB.settings[k]=x.type==="checkbox"?x.checked:k==="weekStart"?+x.value:x.value;DB.settings.u=now();scheduleSave();applyTheme();if(k==="logMode"&&x.value!=="manually")dailyLog();render()}
      if(x.dataset.lang!=null){const v=x.value;if(v==="auto"){try{localStorage.removeItem("appstore.lang")}catch{}}else lsSet("appstore.lang",v);toast(T("Reloading to change the language…","正在重新载入以切换语言…"));setTimeout(()=>location.reload(),600)}
      if(x.dataset.perm){const p=x.dataset.perm;if(x.checked&&DESK.app){const ok=await askPerm(p);if(!ok){x.checked=false;return}}
        if(x.checked&&!DESK.app&&p!=="notifications"){x.checked=false;toast(T("This works in the installed app. Install it from Claude to use it.","这需要安装后的 app。请在 Claude 里安装后使用。"));return}
        if(p==="shortcuts"){x.checked?registerQE():unregisterQE()}if(p==="notifications"){DB.settings.remind=x.checked;DB.settings.u=now();scheduleSave()}if(p==="menu-bar"){DB.settings.menubar=x.checked;DB.settings.u=now();scheduleSave();updateTray()}}});
    el.addEventListener("click",e=>{const b=e.target.closest("[data-c]");if(b&&b.dataset.c==="textDefault"){DB.settings.textSize=0;DB.settings.u=now();scheduleSave();applyTheme();const r=qs("[data-s=textSize]",el);if(r)r.value=0}})}})}
function applyTheme(){const t=DB.settings.theme;if(t==="light"||t==="dark")document.documentElement.dataset.theme=t;else delete document.documentElement.dataset.theme;
  const z=+DB.settings.textSize||0;document.documentElement.style.zoom=z?String(1+z*0.06):"";updateTrayBadge()}
function updateTrayBadge(){const d=DESK.api;if(!DESK.app||!d?.app?.dock)return;const c=counts();const b=DB.settings.badge||"today";let n=0;
  if(b==="deadlines")n=c.todayRed;else if(b==="today")n=c.today;else if(b==="todayinbox")n=c.today+c.inbox;try{d.app.dock.setBadge(n?String(n):"").catch(()=>{})}catch{}}

/* ---------- Claude: natural-language capture ("tomorrow 3pm call dentist #health" → fields) ---------- */
/* local first: #tags, a date phrase and a time are read here; Claude fills in what the local reader cannot (and splits notes/checklist). */
function localCapture(text){let s=String(text||"").trim();const tags=[];s=s.replace(/(^|\s)#([\p{L}\p{N}_-]+)/gu,(m,a,t)=>{tags.push(t);return a}).trim();
  let when=null,time=null;const words=s.split(/\s+/);
  for(let n=Math.min(4,words.length);n>=1&&!when;n--)for(let i=0;i+n<=words.length;i++){const ph=words.slice(i,i+n).join(" ");const r=parseWhen(ph);if(r&&(r.date||r.kind)){when=r;words.splice(i,n);break}}
  let title=words.join(" ").trim();const tm=title.match(/(^|\s)(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i)||title.match(/(^|\s)(\d{1,2}):(\d{2})\b/);
  if(tm){let h=+tm[2],mi=+(tm[3]||0);if(/pm/i.test(tm[4]||"")&&h<12)h+=12;if(/am/i.test(tm[4]||"")&&h===12)h=0;if(h<24&&mi<60){time=pad(h)+":"+pad(mi);title=title.replace(tm[0]," ").replace(/\s+/g," ").trim()}}
  if(when&&when.time&&!time)time=when.time;return{title,tags,when,time}}
function applyCapture(draft,c){if(c.title)draft.title=c.title;if(c.notes)draft.notes=c.notes;
  if(Array.isArray(c.checklist))draft.cl=c.checklist.filter(x=>typeof x==="string"&&x.trim()).slice(0,50).map(x=>({id:uid(),t:x.slice(0,2000),d:0}));
  if(Array.isArray(c.tags))draft.tags=[...new Set([...draft.tags,...c.tags.filter(x=>typeof x==="string"&&x.trim()).slice(0,10).map(x=>ensureTagDraft(x).id)])];
  const w=c.when;if(w){const r=typeof w==="string"?parseWhen(w):w;if(r){setWhen(draft,r.kind==="date"&&r.date===today()?"today":r.kind,r.date)}}
  if(c.time&&okTime(c.time)){draft.reminder=c.time;if(!draft.date&&draft.start!=="someday")setWhen(draft,"today")}
  if(c.deadline){const r=parseWhen(String(c.deadline));if(r&&r.date)draft.deadline=r.date;else if(okDate(c.deadline))draft.deadline=c.deadline}
  if(c.project){const p=openProjects().find(p=>p.title.toLowerCase()===String(c.project).toLowerCase());if(p){draft.project=p.id;if(draft.start==="inbox")draft.start="anytime"}}}
function ensureTagDraft(title){let g=tagByTitle(title);if(!g){mutate(T("New Tag","新建标签"),()=>{g=newTag(title)},{quiet:true,noRender:true})}return g||tagByTitle(title)}
async function claudeCapture(text,draft,status){const loc=localCapture(text);applyCapture(draft,loc);
  if(!AI.ok||!CAP.sample){status&&(status.textContent=window.claude?copyPrompt():T("Read on this computer (Claude isn't available here).","已在本机识别（这里无法使用 Claude）。"));if(!status&&window.claude)copyPrompt();return{local:true}}
  status&&(status.textContent=T("Claude is reading it…","Claude 正在识别…"));
  try{const r=await CAP.sample.json(`Today is ${today()} (${WD_EN[dow(today())]}). Turn this quick note into one to-do for a Things-like app. Keep the person's language.\nNote: ${JSON.stringify(String(text).slice(0,4000))}\nKnown projects: ${JSON.stringify(openProjects().filter(p=>p.status==="open").slice(0,80).map(p=>p.title))}\nReply with only JSON: {"title":string,"when":"today|evening|tomorrow|someday|YYYY-MM-DD"|null,"time":"HH:MM"|null,"deadline":"YYYY-MM-DD"|null,"tags":[string],"notes":string,"checklist":[string],"project":string|null}`,{modelTier:"default",cache:false});
    if(!r||typeof r!=="object"||Array.isArray(r)||typeof r.title!=="string"||!r.title.trim())throw{code:"invalid_json"};
    const c={title:str(r.title,4000).trim(),notes:typeof r.notes==="string"?str(r.notes,100000):"",tags:Array.isArray(r.tags)?r.tags:[],checklist:Array.isArray(r.checklist)?r.checklist:[],time:okTime(r.time)?r.time:null,deadline:okDate(r.deadline)?r.deadline:null,project:typeof r.project==="string"?r.project:null,
      when:r.when==="today"?{kind:"today"}:r.when==="evening"?{kind:"evening"}:r.when==="someday"?{kind:"someday"}:r.when==="tomorrow"?{kind:"date",date:addDays(today(),1)}:okDate(r.when)?{kind:r.when<=today()?"today":"date",date:r.when}:null};
    applyCapture(draft,c);status&&(status.textContent=T("Filled in by Claude. Check it, then Save.","Claude 已填好。检查后存储。"));return{ok:true}}
  catch(e){status&&(status.textContent=(aiErr(e)||T("Stopped.","已停止。"))+" "+T("The fields read on this computer are kept.","已保留本机识别的内容。"));return{error:true}}}

/* ---------- Claude: break the open project into to-dos (review first) ---------- */
function aiBreakProject(){const p=TK(UI.view.id);if(!p||p.type!=="project"){toast(T("Open a project first.","请先打开一个项目。"));return}
  const have=children(p.id).filter(t=>t.type!=="project"&&!t.trashed).map(t=>(t.type==="heading"?"## ":"- ")+t.title).slice(0,200).join("\n");
  aiPropose({title:T("Break Project into To-Dos","把项目拆成待办"),label:T("Break Project into To-Dos","把项目拆成待办"),subtitle:p.title,after:()=>render(),
    prompt:`Today is ${today()}. Break this project into concrete next to-dos (5-15), grouped under headings when useful. Do not repeat items it already has. Use project id "${p.id}" for every create_todo/create_heading (headings: "project":"${p.id}"; to-dos under a new heading: "heading":"$h1" etc).\nProject: ${JSON.stringify(p.title)}\nNotes: ${JSON.stringify(p.notes.slice(0,2000))}\nAlready in it:\n${have||"(nothing)"}`})}

/* ---------- QA r1: Slim Mode navigation (sidebar hidden or narrow window): click the list title, or ⇧⌘O, as in the original ---------- */
function slimMode(){return innerWidth<=560||$("app").classList.contains("noside")}
/* owner bug report 2026-12-02: with the sidebar hidden there was no visible way to switch lists. As in the original: a list-name button in the title bar opens the navigation popover (search field + every list, Type Travel), and a thin strip at the left edge brings the sidebar back. */
function openNav(anchor){
  const items=[];const B=k=>({label:T(BUILTIN[k][0],BUILTIN[k][1]),icon:ic(BUILTIN[k][2]),on:UI.view.type===k,go:()=>go({type:k}),gap:k==="today"||k==="logbook"});
  for(const k of ["inbox","today","upcoming","anytime","someday","logbook","trash"])items.push(B(k));
  const ps=openProjects().filter(p=>p.status==="open");const P=p=>({label:p.title||T("New Project","新建项目"),icon:pie(projectProgress(p)),uc:1,on:UI.view.type==="project"&&UI.view.id===p.id,go:()=>go({type:"project",id:p.id})});
  ps.filter(p=>!p.area).sort(byIdx).forEach((p,i)=>items.push({...P(p),gap:i===0}));
  for(const a of areasSorted()){items.push({label:a.title||T("New Area","新建区域"),icon:ic("area"),uc:1,gap:true,on:UI.view.type==="area"&&UI.view.id===a.id,go:()=>go({type:"area",id:a.id})});ps.filter(p=>p.area===a.id).sort(byIdx).forEach(p=>items.push(P(p)))}
  const extra=[{label:T("Show Sidebar","显示侧边栏"),key:"⌘/",icon:ic("sidebar")||"",act:()=>setTimeout(showSidebar,0),gap:true}];
  if(!$("menuBtn").hidden)extra.push({label:T("Menu","菜单"),icon:"",act:()=>setTimeout(()=>openMainMenu($("slimNav").offsetParent?$("slimNav"):anchor),0)});
  const L=popover(anchor,`<div class="listpop navpop"><input class="q uc" data-no-i18n placeholder="${esc(T("Go to list…","前往列表…"))}" aria-label="${esc(T("Go to list","前往列表"))}"><div class="lst" role="listbox"></div></div>`);
  const inp=qs("input.q",L.el),lst=qs(".lst",L.el);let cur=0,shown=[];
  const draw=()=>{const q=inp.value.trim().toLowerCase();shown=q?items.filter(x=>x.label.toLowerCase().includes(q)):[...items,...extra];if(!q){const k=shown.findIndex(x=>x.on);if(cur<0||cur>=shown.length)cur=k<0?0:k}cur=clamp(cur,0,Math.max(0,shown.length-1));
    lst.innerHTML=shown.map((x,i)=>`${x.gap&&!q&&i?'<div class="navgap"></div>':""}<button class="li${i===cur?" on":""}" role="option" aria-selected="${!!x.on}" data-i="${i}" tabindex="-1"><span class="ic">${x.icon||""}</span><span class="nm${x.uc?" uc":""}" ${x.uc?"data-no-i18n":""}>${esc(x.label)}</span>${x.on?'<span class="ck">✓</span>':x.key?`<span style="opacity:.6;font-size:11px">${esc(K(x.key))}</span>`:""}</button>`).join("")||`<div class="note">${esc(T("No matching list","没有匹配的列表"))}</div>`};
  const fit=()=>{lst.style.maxHeight="";place(L.el,anchor);const r=lst.getBoundingClientRect();const room=innerHeight-r.top-14;if(lst.scrollHeight>room){lst.style.maxHeight=Math.max(80,room)+"px";place(L.el,anchor)}};
  const pick=x=>{if(!x)return;closeLayer(L);(x.go||x.act)()};
  { const k=items.findIndex(x=>x.on);cur=k<0?0:k }
  draw();fit();qs(".li.on",lst)?.scrollIntoView({block:"nearest"});
  inp.addEventListener("input",()=>{cur=0;draw()});
  lst.addEventListener("click",e=>{const b=e.target.closest("[data-i]");if(b)pick(shown[+b.dataset.i])});
  inp.addEventListener("keydown",e=>{if(e.isComposing||e.keyCode===229)return;if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();cur=clamp(cur+(e.key==="ArrowDown"?1:-1),0,shown.length-1);draw();qs(".li.on",lst)?.scrollIntoView({block:"nearest"})}else if(e.key==="Enter"){e.preventDefault();e.stopPropagation();pick(shown[cur])}});
  inp.focus();setTimeout(()=>{if(inp.isConnected&&document.activeElement!==inp)inp.focus()},0);return L}
function showSidebar(){const a=$("app");if(innerWidth<=560){a.classList.add("sideopen");return}if(a.classList.contains("noside")){a.classList.remove("noside");saveUI();syncSideVar();render()}}
function updateSlimNav(){const b=$("slimNav");if(!b)return;const on=slimMode()&&!$("app").classList.contains("sideopen");b.hidden=!on;const e=$("sideEdge");if(e)e.hidden=!on;if(!on)return;const n=viewName(UI.view)||"";if(b.dataset.n!==n){b.dataset.n=n;qs(".nm",b).textContent=n}b.title=T("Go to another list (⇧⌘O)","前往其他列表（⇧⌘O）").replace("⇧⌘O",K("⇧⌘O"))}
(function wireSlim(){const b=$("slimNav"),e=$("sideEdge");if(!b||!e)return;
  b.addEventListener("click",ev=>{ev.stopPropagation();if(topLayer())return;openNav(b)});
  let dn=null;e.addEventListener("pointerdown",ev=>{ev.preventDefault();dn={x:ev.clientX};try{e.setPointerCapture(ev.pointerId)}catch{}});
  e.addEventListener("pointermove",ev=>{if(dn&&ev.clientX-dn.x>12){dn=null;showSidebar();updateSlimNav()}});
  e.addEventListener("pointerup",ev=>{if(dn){dn=null;showSidebar();updateSlimNav()}});
  e.addEventListener("click",ev=>ev.stopPropagation());
  addEventListener("resize",()=>updateSlimNav());
  new MutationObserver(()=>updateSlimNav()).observe($("app"),{attributes:true,attributeFilter:["class"]});
  updateSlimNav()})();
document.addEventListener("click",e=>{const h=e.target.closest&&e.target.closest("#list .lhead h1:not(#ptitle), #list .lhead span.hic");if(h&&slimMode()&&!topLayer()){e.stopPropagation();e.preventDefault();openNav(h)}},true);
