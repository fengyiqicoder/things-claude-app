/* ===================== Ask Claude: plain words in, typed operations on the data out ===================== */
const CAP={sample:null,downloads:null};
const AI={ok:false,tools:false,busy:false,ctl:null,turns:[]};
const DESK={api:null,app:false,perms:{}};
/* Claude off inside a Claude window: this is someone else's shared copy (Claude is switched off there), so point to Share > Create a copy */
const COPYMSG=()=>T("Claude is switched off in this shared copy. Click Share at the top right, then Create a copy. Ask Claude works in your own copy.","这是别人分享的副本，里面的 Claude 是关着的。点右上角的「分享」，再选「创建副本」，在你自己的副本里就能用 Ask Claude。");
function copyPrompt(){window.AppStoreCopyPrompt&&AppStoreCopyPrompt.show();return COPYMSG()}
function aiErr(e){const c=e&&e.code;
  if(c==="not_granted"&&window.claude){AI.ok=false;applyAI();return copyPrompt()}
  if(c==="cancelled")return"";
  if(["not_granted","sampling_disabled","not_declared","capability_disabled","capability_removed"].includes(c)){AI.ok=false;applyAI();return T("Claude isn't allowed for this app here, so Ask Claude is turned off. Everything else keeps working.","这里不允许本应用使用 Claude，所以“问 Claude”已关闭。其他功能照常。")}
  if(c==="tools_unavailable"){AI.tools=false;return T("This view can't let Claude use the to-do tools. Try again: it will use a simpler way.","这个视图不能让 Claude 使用待办工具。再试一次，会改用简单方式。")}
  if(c==="rate_limited")return e.reason==="usage_limit"?T("You've reached your Claude usage limit. Try again later.","你的 Claude 用量已达上限，请稍后再试。"):T("Claude is busy with too many requests. Wait a moment and try again.","Claude 请求太多，请稍等再试。");
  if(c==="session_expired")return T("Your Claude session expired. Sign in again, then retry.","Claude 会话已过期。请重新登录后再试。");
  if(c==="refused")return T("Claude declined this request. Try wording it differently.","Claude 拒绝了这个请求。换个说法试试。");
  if(c==="images_unavailable"){window.ASKX&&ASKX.refresh();return T("Claude can't see images in this view. Remove the images and ask again.","这里 Claude 看不了图片。移除图片后再问一次。")}
  if(c==="image_rejected")return T("Claude couldn't take one of the attached images. Remove it and ask again.","Claude 接收不了其中一张附加的图片。移除它后再问一次。");
  if(c==="prompt_too_large")return T("That's too much for one request. Try a smaller part.","一次请求的内容太多。请缩小范围。");
  if(c==="empty_completion")return T("Claude returned nothing. Try asking in a simpler way.","Claude 没有回答。换个简单的说法试试。");
  if(c==="invalid_json")return T("Claude's answer couldn't be read. Nothing was changed. Try again.","无法读取 Claude 的回答，没有做任何修改。请再试一次。");
  return T("Claude couldn't be reached. Check your connection and try again.","无法连接 Claude。请检查网络后重试。")}
function applyAI(){const off=!AI.ok&&!window.claude;/* in a Claude window the composer stays usable so Send can explain how to turn Claude on */$("askText").disabled=off;$("askSend").disabled=off||AI.busy;if(!$("ask").hidden&&!qs(".msg",$("askLog")))drawAskIntro()}

/* ---------- operations engine ---------- */
const OP_NAMES=["create_todo","create_project","create_heading","create_area","update_items","complete_items","cancel_items","reopen_items","trash_items","restore_items","move_items","update_project","rename_area","convert_heading_to_project","create_tag","rename_tag","delete_tag","set_repeat","stop_repeat","log_completed","reorder"];
const OPS_DOC=`Operations are JSON objects with an "op" field. Ids are the strings the app gives you; a "ref" like "$p1" names something you create so later operations in the same batch can use it.
- {"op":"create_todo","ref":"$t1","title":"…","notes":"…","when":WHEN,"deadline":DATE,"reminder":"HH:MM","tags":["name"],"checklist":["…"],"project":PROJECT,"heading":HEADING,"area":AREA}  (no project and no area = Inbox unless "when" is set)
- {"op":"create_project","ref":"$p1","title":"…","notes":"…","area":AREA,"when":WHEN,"deadline":DATE,"tags":["…"]}
- {"op":"create_heading","ref":"$h1","project":PROJECT,"title":"…"}
- {"op":"create_area","ref":"$a1","title":"…"}
- {"op":"update_items","ids":[…] or "query":QUERY,"set":{"title","notes","when":WHEN,"deadline":DATE|null,"reminder":"HH:MM"|null},"append_notes":"…","add_tags":["…"],"remove_tags":["…"],"add_checklist":["…"],"clear_checklist":true}
- {"op":"move_items","ids":[…] or "query":QUERY,"to":"Inbox" | PROJECT | AREA | "none","heading":HEADING}
- {"op":"complete_items"|"cancel_items"|"reopen_items"|"trash_items"|"restore_items","ids":[…] or "query":QUERY}
- {"op":"reorder","ids":[…in the new order…]}  (order inside their list)
- {"op":"update_project","id":PROJECT,"set":{"title","notes","area":AREA|null,"when":WHEN,"deadline":DATE|null}}
- {"op":"rename_area","id":AREA,"title":"…"}
- {"op":"convert_heading_to_project","id":HEADING}
- {"op":"create_tag","name":"…","parent":"tag name"}, {"op":"rename_tag","name":"…","new_name":"…"}, {"op":"delete_tag","name":"…"}
- {"op":"set_repeat","id":TODO,"mode":"after"|"schedule","unit":"day|week|month|year","every":1,"weekdays":["mon",…],"month_days":[1,15,-1],"start":"YYYY-MM-DD","deadlines":false,"days_earlier":0}, {"op":"stop_repeat","id":TODO}
- {"op":"log_completed"}
WHEN is "today", "evening" (This Evening), "anytime", "someday", "clear", "YYYY-MM-DD", or a phrase like "tomorrow", "next friday", "in 3 days". DATE is "YYYY-MM-DD" or such a phrase.
PROJECT / AREA / HEADING: an id, a ref, or the exact title. QUERY is an object: {"list":"inbox|today|evening|upcoming|anytime|someday|logbook|trash|deadlines|repeating","project":…,"area":…,"heading":…,"tag":"name","text":"words","deadline_before":DATE,"deadline_after":DATE,"start_before":DATE,"start_after":DATE,"include_completed":false}. All given fields must match.`;
function resolveDate(v){if(v==null||v==="")return null;const r=parseWhen(String(v));if(r&&r.date)return r.date;if(r&&(r.kind==="today"||r.kind==="evening"))return today();if(okDate(String(v)))return String(v);throw new Error("Not a date: "+String(v).slice(0,40))}
function opsEngine(){
  const refs={};const E=m=>{throw new Error(m)};
  const findProject=x=>{if(x==null||x==="")return null;x=String(x);if(refs[x]&&TK(refs[x])?.type==="project")return TK(refs[x]);const t=TK(x);if(t&&t.type==="project")return t;const lx=x.toLowerCase();return projects().filter(p=>!p.trashed).find(p=>p.title.toLowerCase()===lx)||null};
  const findArea=x=>{if(x==null||x==="")return null;x=String(x);if(refs[x]&&AR(refs[x]))return AR(refs[x]);if(AR(x))return AR(x);const lx=x.toLowerCase();return areasSorted().find(a=>a.title.toLowerCase()===lx)||null};
  const findHeading=(x,pid)=>{if(x==null||x==="")return null;x=String(x);if(refs[x]&&TK(refs[x])?.type==="heading")return TK(refs[x]);const t=TK(x);if(t&&t.type==="heading")return t;const lx=x.toLowerCase();return allTasks().find(h=>h.type==="heading"&&!h.trashed&&(!pid||h.project===pid)&&h.title.toLowerCase()===lx)||null};
  const findTask=x=>{x=String(x??"");if(refs[x])return TK(refs[x]);return TK(x)};
  const tagIds=names=>(Array.isArray(names)?names:typeof names==="string"?[names]:[]).map(n=>String(n).replace(/^#/,"").trim()).filter(Boolean).slice(0,30).map(n=>ensureTag(n.slice(0,200)).id);
  const applyWhen=(t,w)=>{if(w==null)return;const s=String(w).trim().toLowerCase();if(s==="evening"||s==="this evening"){setWhen(t,"evening");return}if(s==="clear"||s==="none"){setWhen(t,"clear");return}const r=parseWhen(s);if(!r)E("Not a date: "+String(w).slice(0,40));if(r.kind==="date")setWhen(t,"date",r.date);else setWhen(t,r.kind);if(r.time)t.reminder=r.time};
  const select=o=>{let ids=[];if(Array.isArray(o.ids)){for(const id of o.ids.slice(0,2000)){const t=findTask(id);if(!t)E("Unknown id "+String(id).slice(0,30));ids.push(t.id)}return ids}if(o.query&&typeof o.query==="object"){/* QA r1: an unknown or empty query used to match every open item, so one bad operation could reschedule, move or trash the whole library */
      const QK=["list","project","area","heading","tag","text","deadline_before","deadline_after","start_before","start_after","include_completed"];const keys=Object.keys(o.query);const bad=keys.filter(k=>!QK.includes(k));if(bad.length)E("Unknown query field "+bad[0].slice(0,30)+" (use "+QK.slice(0,10).join(", ")+")");
      if(!keys.some(k=>k!=="include_completed"&&o.query[k]!=null&&o.query[k]!==""))E("An empty query would select everything; give ids or a filter");
      if(o.query.list&&!["inbox","today","evening","upcoming","anytime","someday","logbook","trash","deadlines","repeating"].includes(String(o.query.list).toLowerCase()))E("Unknown list "+String(o.query.list).slice(0,30));
      return queryItems(o.query,{engine:{findProject,findArea,findHeading}}).map(t=>t.id)}if(o.id!=null){const t=findTask(o.id);if(!t)E("Unknown id");return[t.id]}E("Give ids or a query")};
  const H={
    create_todo(o){const p=o.project!=null&&o.project!==""?findProject(o.project):null;if(o.project&&!p)E("No project "+String(o.project).slice(0,60));const a=!p&&o.area?findArea(o.area):null;if(o.area&&!p&&!a)E("No area "+String(o.area).slice(0,60));const h=p&&o.heading?findHeading(o.heading,p.id):null;
      const t=newTask({title:str(o.title,4000).replace(/[\r\n]+/g," "),notes:str(o.notes,100000),project:p?p.id:null,heading:h?h.id:null,area:a?a.id:null,start:p||a?"anytime":"inbox",idx:p?maxIdx(children(p.id)):a?maxIdx(allTasks().filter(x=>x.area===a.id&&!x.project)):maxIdx(allTasks().filter(inInbox)),tidx:-now()/1e3});
      if(o.when)applyWhen(t,o.when);if(o.deadline)t.deadline=resolveDate(o.deadline);if(okTime(o.reminder))t.reminder=o.reminder;t.tags=tagIds(o.tags);if(Array.isArray(o.checklist))t.cl=o.checklist.slice(0,100).map(x=>({id:uid(),t:str(x,2000),d:0}));
      if(o.ref)refs[String(o.ref)]=t.id;return{id:t.id}},
    create_project(o){const a=o.area?findArea(o.area):null;if(o.area&&!a)E("No area "+String(o.area).slice(0,60));const p=newTask({type:"project",title:str(o.title,4000),notes:str(o.notes,100000),area:a?a.id:null,start:"anytime",idx:maxIdx(openProjects())});if(o.when)applyWhen(p,o.when);if(o.deadline)p.deadline=resolveDate(o.deadline);p.tags=tagIds(o.tags);if(o.ref)refs[String(o.ref)]=p.id;return{id:p.id}},
    create_heading(o){const p=findProject(o.project);if(!p)E("No project "+String(o.project).slice(0,60));const h=newTask({type:"heading",project:p.id,title:str(o.title,400),start:"anytime",idx:maxIdx(headingsOf(p.id))});if(o.ref)refs[String(o.ref)]=h.id;return{id:h.id}},
    create_area(o){const a=newArea_(str(o.title,400));if(o.ref)refs[String(o.ref)]=a.id;return{id:a.id}},
    update_items(o){const ids=select(o);const s=o.set&&typeof o.set==="object"?o.set:{};for(const id of ids){const t=TK(id);if(t.type==="heading"){if(s.title!=null)t.title=str(s.title,400);continue}
      if(s.title!=null)t.title=str(s.title,4000).replace(/[\r\n]+/g," ");if(s.notes!=null)t.notes=str(s.notes,100000);if(o.append_notes)t.notes=(t.notes?t.notes+"\n":"")+str(o.append_notes,20000);
      if("when" in s)applyWhen(t,s.when===null?"clear":s.when);if("deadline" in s)t.deadline=s.deadline==null||s.deadline===""?null:resolveDate(s.deadline);if("reminder" in s)t.reminder=okTime(s.reminder)?s.reminder:null;
      if(o.add_tags){for(const g of tagIds(o.add_tags))if(!t.tags.includes(g))t.tags.push(g)}if(o.remove_tags){const rm=(Array.isArray(o.remove_tags)?o.remove_tags:[o.remove_tags]).map(n=>tagByTitle(String(n).replace(/^#/,""))?.id).filter(Boolean);t.tags=t.tags.filter(g=>!rm.includes(g))}
      if(o.clear_checklist)t.cl=[];if(Array.isArray(o.add_checklist))t.cl.push(...o.add_checklist.slice(0,100).map(x=>({id:uid(),t:str(x,2000),d:0})))}return{count:ids.length}},
    move_items(o){const ids=select(o);const to=o.to;let dest;if(to==null||/^inbox$/i.test(String(to)))dest={inbox:true};else if(/^none$/i.test(String(to)))dest={none:true};else{const p=findProject(to);if(p){const h=o.heading?findHeading(o.heading,p.id):null;if(o.heading&&!h)E("No heading "+String(o.heading).slice(0,60));dest={project:p.id,heading:h?h.id:null}}else{const a=findArea(to);if(!a)E("No project or area "+String(to).slice(0,60));dest={area:a.id}}}
      for(const id of ids){const t=TK(id);if(t.type==="project"&&(dest.project||dest.inbox))E("A project can only move to an area");moveTo(t,dest)}return{count:ids.length}},
    complete_items(o){const ids=select(o);for(const id of ids)complete(TK(id),"done");return{count:ids.length}},
    cancel_items(o){const ids=select(o);for(const id of ids)complete(TK(id),"canceled");return{count:ids.length}},
    reopen_items(o){const ids=select({...o,query:o.query?{...o.query,include_completed:true}:undefined});for(const id of ids)complete(TK(id),"open");return{count:ids.length}},
    trash_items(o){const ids=select(o);trashItems(ids);return{count:ids.length}},
    restore_items(o){const ids=select(o);restoreItems(ids);return{count:ids.length}},
    reorder(o){const ids=select(o);ids.forEach((id,i)=>{const t=TK(id);t.idx=i;t.tidx=i});return{count:ids.length}},
    update_project(o){const p=findProject(o.id);if(!p)E("No project");const s=o.set||{};if(s.title!=null)p.title=str(s.title,4000);if(s.notes!=null)p.notes=str(s.notes,100000);if("area" in s){if(s.area==null)p.area=null;else{const a=findArea(s.area);if(!a)E("No area");p.area=a.id}}if("when" in s)applyWhen(p,s.when);if("deadline" in s)p.deadline=s.deadline?resolveDate(s.deadline):null;return{id:p.id}},
    rename_area(o){const a=findArea(o.id);if(!a)E("No area");a.title=str(o.title,400);return{id:a.id}},
    convert_heading_to_project(o){const h=findHeading(o.id);if(!h)E("No heading");const p=convertHeadingToProject(h.id);return{id:p.id}},
    create_tag(o){const par=o.parent?tagByTitle(o.parent):null;const ex=tagByTitle(o.name);if(ex)return{id:ex.id};const g=newTag(str(o.name,200),par?par.id:null);return{id:g.id}},
    rename_tag(o){const g=tagByTitle(o.name)||TG(String(o.name));if(!g)E("No tag "+String(o.name).slice(0,40));g.title=str(o.new_name,200).trim()||g.title;return{id:g.id}},
    delete_tag(o){const g=tagByTitle(o.name)||TG(String(o.name));if(!g)E("No tag");for(const c of Object.values(DB.tags))if(c.parent===g.id)c.parent=g.parent;delete DB.tags[g.id];for(const t of allTasks())t.tags=t.tags.filter(x=>x!==g.id);return{}},
    set_repeat(o){const t=findTask(o.id);if(!t||t.type!=="todo")E("No to-do");const wd=(Array.isArray(o.weekdays)?o.weekdays:[]).map(w=>typeof w==="number"?w:WD_KEYS[String(w).toLowerCase().slice(0,3)]).filter(x=>x>=0&&x<7);
      const start=o.start?resolveDate(o.start):today();const r=cleanRule({mode:o.mode==="after"?"after":"sched",unit:o.unit,every:o.every,wd,md:o.month_days,anchor:start,dl:!!o.deadlines,early:o.days_earlier});if(r.unit==="week"&&!r.wd.length)r.wd=[dow(start)];r.next=r.mode==="after"?start:nextOcc(start,r,true);t.rep=r;t.date=null;t.evening=false;if(t.start==="inbox")t.start="anytime";return{id:t.id}},
    stop_repeat(o){const t=findTask(o.id);if(!t||!t.rep)E("Not repeating");t.rep=null;return{id:t.id}},
    log_completed(){return{count:logCompleted()}}
  };
  return{apply(ops){const res=[];for(const op of ops.slice(0,500)){if(!op||typeof op!=="object"||!H[op.op]){res.push({ok:false,error:"Unknown operation "+String(op&&op.op).slice(0,30)});continue}try{res.push({ok:true,...H[op.op](op)})}catch(e){res.push({ok:false,error:String(e&&e.message||e).slice(0,200)})}}repair(DB);runRepeats();return res},refs}}
function queryItems(q,ctx={}){
  const td=today();const eng=ctx.engine||{};let list=allTasks().filter(t=>t.type!=="heading");
  const L=String(q.list||"").toLowerCase();
  if(!q.include_completed&&L!=="logbook")list=list.filter(t=>t.status==="open"&&!t.logged);
  if(L!=="trash")list=list.filter(t=>!t.trashed);
  const lists={inbox:inInbox,today:t=>inTodayList(t,td),evening:t=>inTodayList(t,td)&&t.evening,upcoming:t=>!!upcomingDate(t,td),anytime:t=>inAnytime(t,td),someday:inSomeday,logbook:t=>t.logged,trash:t=>t.trashed,deadlines:t=>!!t.deadline,repeating:t=>!!t.rep};
  if(L&&lists[L])list=list.filter(lists[L]);
  if(q.project!=null&&q.project!==""){const p=(eng.findProject||(x=>projects().find(p=>p.id===x||p.title.toLowerCase()===String(x).toLowerCase())))(q.project);if(!p)throw new Error("No project "+String(q.project).slice(0,60));list=list.filter(t=>t.project===p.id||t.id===p.id&&false)}
  if(q.area!=null&&q.area!==""){const a=(eng.findArea||(x=>areasSorted().find(a=>a.id===x||a.title.toLowerCase()===String(x).toLowerCase())))(q.area);if(!a)throw new Error("No area "+String(q.area).slice(0,60));list=list.filter(t=>t.area===a.id||(t.project&&TK(t.project)?.area===a.id))}
  if(q.heading){const h=(eng.findHeading||(x=>allTasks().find(h=>h.type==="heading"&&(h.id===x||h.title.toLowerCase()===String(x).toLowerCase()))))(q.heading);if(!h)throw new Error("No heading");list=list.filter(t=>t.heading===h.id)}
  if(q.tag){const g=tagByTitle(String(q.tag).replace(/^#/,""));if(!g)return[];const d=tagDesc(g.id);list=list.filter(t=>t.tags.some(x=>d.has(x))||(t.project&&TK(t.project)?.tags.some(x=>d.has(x))))}
  if(q.text!=null&&q.text!==""){const w=String(q.text).toLowerCase().split(/\s+/).filter(Boolean);if(!w.length)throw new Error("The text filter is empty; it would select everything"); /* QA r2: a blank text matched every item */list=list.filter(t=>w.every(x=>(t.title+" "+t.notes).toLowerCase().includes(x)))}
  if(q.deadline_before){const d=resolveDate(q.deadline_before);list=list.filter(t=>t.deadline&&t.deadline<=d)}
  if(q.deadline_after){const d=resolveDate(q.deadline_after);list=list.filter(t=>t.deadline&&t.deadline>=d)}
  if(q.start_before){const d=resolveDate(q.start_before);list=list.filter(t=>(t.date||upcomingDate(t,td))&&(t.date||upcomingDate(t,td))<=d)}
  if(q.start_after){const d=resolveDate(q.start_after);list=list.filter(t=>(t.date||upcomingDate(t,td))&&(t.date||upcomingDate(t,td))>=d)}
  return list.sort(byIdx)}
function brief(t){const o={id:t.id,type:t.type,title:t.title.slice(0,200)};if(t.notes)o.notes=t.notes.slice(0,160);const td=today();
  o.when=t.rep?"repeating: "+ruleText(t.rep):inInbox(t)?"inbox":t.date&&t.date<=td?(t.evening?"this evening":"today"):t.date?t.date:t.start;
  if(t.deadline)o.deadline=t.deadline;if(t.project)o.project=TK(t.project)?.title;if(t.heading)o.heading=TK(t.heading)?.title;if(t.area)o.area=AR(t.area)?.title;if(t.tags.length)o.tags=t.tags.map(g=>TG(g)?.title);if(t.cl.length)o.checklist=t.cl.map(c=>(c.d?"[x] ":"[ ] ")+c.t).slice(0,20);if(t.status!=="open")o.status=t.status;if(t.logged)o.logged=true;if(t.trashed)o.trashed=true;return o}
function aiContext(){const td=today();const L=[`Today is ${td} (${WD_EN[dow(td)]}). Weeks start on ${WD_EN[DB.settings.weekStart]}.`];
  L.push("Areas (id | title): "+(areasSorted().map(a=>`${a.id} | ${a.title}`).join(" ; ")||"none"));
  L.push("Projects (id | title | area | open to-dos | headings id:title):");for(const p of openProjects().filter(p=>!p.logged).slice(0,300))L.push(`- ${p.id} | ${p.title} | ${AR(p.area)?.title||"-"} | ${children(p.id).filter(t=>t.type==="todo"&&isOpen(t)&&!t.rep).length} | ${headingsOf(p.id).map(h=>h.id+":"+h.title).join("; ")||"-"}`);
  L.push("Tags: "+(tagsSorted().map(g=>g.title).join(", ")||"none"));
  const c=counts();L.push(`Inbox ${c.inbox}, Today ${c.today}.`);
  L.push("The person is looking at: "+viewName(UI.view)+(UI.view.id?` (id ${UI.view.id})`:""));
  const sel=targetIds();if(sel.length)L.push("Selected: "+JSON.stringify(sel.slice(0,40).map(id=>TK(id)).filter(Boolean).map(brief)).slice(0,6000));
  return L.join("\n")}
function askRules(){return`You are the assistant built into a to-do app that works like Things 3 (Inbox, Today with This Evening, Upcoming, Anytime, Someday, Logbook, Trash; projects with headings; areas; tags; deadlines; repeating to-dos). The person asks in plain words; you change their data with the tools.
How to work:
- Read what you need with query_items, then change it with apply_operations. Change the data; don't just describe it.
- Never say something changed unless apply_operations reported it. If something can't be done with these operations, say so and offer the closest thing.
- Answer in one or two short sentences. No tables.
- Put as much as possible in one apply_operations call.
${ZH()?"- Reply in Simplified Chinese. Keep to-do text in the language it is written in.\n":""}
${OPS_DOC}

Current data:
${aiContext()}`}
/* QA r2: remember the state each record had before Claude first touched it */
function aiTrack(run,pre){const o=JSON.parse(pre);for(const k of ["tasks","areas","tags"])for(const id of new Set([...Object.keys(o[k]),...Object.keys(DB[k])])){if(id in run.touched[k])continue;const a=o[k][id],b=DB[k][id];if(JSON.stringify(a)!==JSON.stringify(b))run.touched[k][id]=a?JSON.parse(JSON.stringify(a)):null}}
function aiTools(run){return[
  {name:"query_items",description:"Read to-dos and projects. Returns {total, items:[{id,type,title,notes,when,deadline,project,heading,area,tags,checklist,status}]}. Pass a query object (see the rules), e.g. {\"list\":\"today\"} or {\"tag\":\"errand\"}; empty means all open items. Use offset to page.",
    inputSchema:{type:"object",properties:{query:{type:"object"},limit:{type:"number"},offset:{type:"number"}}},
    execute(input){run.steps.push(T("Read to-dos","读取待办"));run.onStep();const q=input&&typeof input.query==="object"&&input.query?input.query:{};const list=queryItems(q);const off=int(input.offset,0,1e6,0),lim=int(input.limit,1,200,150);let out=list.slice(off,off+lim).map(brief);while(JSON.stringify(out).length>28000&&out.length>5)out=out.slice(0,Math.floor(out.length*.8));return{total:list.length,offset:off,returned:out.length,items:out}}},
  {name:"apply_operations",description:"Change the person's data with a batch of typed operations. Returns one result per operation (ok, or an error) and a verified summary of what really changed. Everything in one request is undone together.",
    inputSchema:{type:"object",properties:{operations:{type:"array",items:{type:"object"}}},required:["operations"]},
    execute(input,ctx){if(ctx&&ctx.signal&&ctx.signal.aborted)throw new Error("Stopped");const ops=Array.isArray(input.operations)?input.operations:null;if(!ops)throw new Error("operations must be an array");
      const pre=snap();txDepth++;let res;try{res=run.engine.apply(ops)}finally{txDepth--}if(run.touched)aiTrack(run,pre);run.ops+=ops.length;run.failed.push(...res.filter(r=>!r.ok).map(r=>r.error));const d=diffSummary(pre);run.steps.push(d.changed?d.text:T("No change","没有变化"));run.onStep();render();
      return{results:res.map(r=>r.ok?{ok:true,...(r.id?{id:r.id}:{}),...(r.count!=null?{count:r.count}:{})}:{ok:false,error:r.error}),changed:d.text||"nothing changed"}}}]}
/* what really changed, counted from the data before and after */
function diffSummary(before){const o=JSON.parse(before);const c={};const add=(k,n=1)=>c[k]=(c[k]||0)+n;
  for(const [id,t] of Object.entries(DB.tasks)){const p=o.tasks[id];if(!p){add(t.type==="project"?"newP":t.type==="heading"?"newH":"newT");continue}
    if(p.status!==t.status)add(t.status==="done"?"done":t.status==="canceled"?"canceled":"reopened");
    if(!p.trashed&&t.trashed)add("trashed");if(p.trashed&&!t.trashed)add("restored");if(!p.logged&&t.logged&&t.status===p.status)add("logged");
    if(p.date!==t.date||p.evening!==t.evening||p.start!==t.start)add("when");if(p.project!==t.project||p.heading!==t.heading||p.area!==t.area)add("moved");
    if(p.title!==t.title)add("renamed");if(p.notes!==t.notes)add("notes");if(JSON.stringify(p.tags)!==JSON.stringify(t.tags))add("tags");if(p.deadline!==t.deadline)add("deadline");if(JSON.stringify(p.cl)!==JSON.stringify(t.cl))add("cl");if(JSON.stringify(p.rep)!==JSON.stringify(t.rep))add("rep");if((p.idx!==t.idx||p.tidx!==t.tidx)&&p.date===t.date&&p.evening===t.evening&&p.project===t.project&&p.heading===t.heading&&p.area===t.area&&p.status===t.status)add("order")}
  for(const id of Object.keys(o.tasks))if(!DB.tasks[id])add("deleted");
  for(const id of Object.keys(DB.areas))if(!o.areas[id])add("newA");else if(o.areas[id].title!==DB.areas[id].title)add("renA");for(const id of Object.keys(o.areas))if(!DB.areas[id])add("delA");
  for(const id of Object.keys(DB.tags))if(!o.tags[id])add("newG");else if(o.tags[id].title!==DB.tags[id].title||o.tags[id].parent!==DB.tags[id].parent)add("renG");for(const id of Object.keys(o.tags))if(!DB.tags[id])add("delG");
  const W={newT:["created % to-do","created % to-dos","新建 % 个待办"],newP:["created % project","created % projects","新建 % 个项目"],newH:["added % heading","added % headings","新增 % 个标题"],newA:["created % area","created % areas","新建 % 个区域"],done:["completed %","completed %","完成 % 项"],canceled:["canceled %","canceled %","取消 % 项"],reopened:["reopened %","reopened %","重新打开 % 项"],trashed:["moved % to the Trash","moved % to the Trash","% 项移到废纸篓"],restored:["put back %","put back %","放回 % 项"],logged:["logged %","logged %","记录 % 项"],when:["rescheduled %","rescheduled %","重新安排 % 项"],moved:["moved %","moved %","移动 % 项"],renamed:["renamed %","renamed %","重命名 % 项"],notes:["edited notes of %","edited notes of %","修改 % 项备注"],tags:["changed tags on %","changed tags on %","修改 % 项标签"],deadline:["changed % deadline","changed % deadlines","修改 % 个截止日期"],cl:["changed % checklist","changed % checklists","修改 % 个检查列表"],rep:["changed % repeat","changed % repeats","修改 % 个重复"],order:["reordered %","reordered %","调整 % 项顺序"],deleted:["deleted %","deleted %","删除 % 项"],renA:["renamed % area","renamed % areas","重命名 % 个区域"],delA:["deleted % area","deleted % areas","删除 % 个区域"],newG:["created % tag","created % tags","新建 % 个标签"],renG:["changed % tag","changed % tags","修改 % 个标签"],delG:["deleted % tag","deleted % tags","删除 % 个标签"]};
  const parts=[];for(const k of Object.keys(W))if(c[k]){const w=W[k];parts.push(ZH()?w[2].replace("%",c[k]):(c[k]===1?w[0]:w[1]).replace("%",c[k]))}
  const text=parts.length?(ZH()?parts.join("，"):parts.join(", ").replace(/^./,x=>x.toUpperCase())):"";return{changed:parts.length>0,text,c}}

/* ---------- the panel ---------- */
function toggleAsk(open){const a=$("ask");const show=open==null?a.hidden:open;a.hidden=!show;$("askBtn").classList.toggle("on",show);saveUI();syncSideVar();if(show){if(!qs(".msg",$("askLog")))drawAskIntro();setTimeout(()=>$("askText").focus(),0)}else focusList()}
function drawAskIntro(){const log=$("askLog");if(qs(".msg",log))return;
  if(!AI.ok){log.innerHTML=`<div class="ask-intro"><b>${esc(T("Ask Claude isn't available here","这里无法使用“问 Claude”"))}</b>${esc(window.claude?COPYMSG():T("Open this app inside Claude and allow it to use Claude. Everything else works without it.","在 Claude 里打开本应用并允许它使用 Claude。其他功能不受影响。"))}</div>`;return}
  const ex=ZH()?["把所有带“跑腿”标签的待办放进今晚","把这个项目按周拆成标题","本周到期的所有事项：改到今天","收件箱里像购物的东西都移到“生活”区域"]:["Move every to-do tagged errand into This Evening","Split this project into headings by week","Everything with a deadline this week: today","Move anything in the Inbox that looks like shopping to my Home area"];
  log.innerHTML=`<div class="ask-intro"><b>${esc(T("Tell Claude what to do with your to-dos","告诉 Claude 要怎么处理你的待办"))}</b>${esc(T("It changes the lists directly, says what changed, and every request undoes in one step.","它会直接修改列表，说明改了什么，每次请求都能一步撤销。"))}
   <div class="sh">${esc(T("Try","试试"))}</div>${ex.map(x=>`<button class="sg" data-ask="${esc(x)}">${ic("spark")}<span>${esc(x)}</span></button>`).join("")}
   <div class="sh">${esc(T("Create","生成"))}</div>
   <button class="sg" data-gen="notes">${ic("notes")}<span>${esc(T("Turn pasted notes or an email into to-dos","把粘贴的笔记或邮件变成待办"))}</span></button>
   <button class="sg" data-gen="plan">${ic("today")}<span>${esc(T("Plan my Today from Anytime","从“随时”规划我的今天"))}</span></button>
   <button class="sg" data-gen="project">${ic("circle")}<span>${esc(T("Write a project from a goal","根据目标写一个项目"))}</span></button>
   <button class="sg" data-gen="checklist">${ic("checklist")}<span>${esc(T("Break the selected to-do into a checklist","把选中的待办拆成检查列表"))}</span></button>
   <button class="sg" data-gen="review">${ic("logbook")}<span>${esc(T("Weekly review of my Logbook","回顾本周的日志簿"))}</span></button></div>`}
function bubble(cls,text){const d=document.createElement("div");d.className="msg "+cls;if(text!=null){d.classList.add("uc");d.setAttribute("data-no-i18n","");d.textContent=text}$("askLog").append(d);$("askLog").scrollTop=1e9;return d}
function setBusy(b){AI.busy=b;$("askSend").hidden=b;$("askStop").hidden=!b;$("askSend").disabled=!AI.ok&&!window.claude;$("askText").disabled=!AI.ok&&!window.claude}
async function askClaude(text,ao){
  text=String(text||"").trim();const AX=window.ASKX||null;let att=ao&&ao.att||null;if(!text&&!att&&!(AX&&AX.count()))return;toggleAsk(true); /* ASK_ATTACH: files in the composer go with this request */
  if(!AI.ok){if(window.claude){copyPrompt();if(!$("askText").value)$("askText").value=text;if(qs(".msg",$("askLog"))){const w=bubble("ai"),m=document.createElement("div");m.className="errm";m.textContent=COPYMSG();w.append(m)}}drawAskIntro();return}
  if(AI.busy){toast(T("Claude is still working on the last request. Stop it first, or wait.","Claude 还在处理上一个请求。请先停止或稍等。"));return}
  commitCard();closeCard();render();
  if(!att&&AX)att=AX.take();if(!text&&att)text=AX.defaultQuestion(att);if(!text)return;
  qs(".ask-intro",$("askLog"))?.remove();{const me=bubble("me",text);if(att)me.append(AX.sentChips(att))}
  const b=bubble("ai");b.innerHTML=`<span class="dots">${esc(T("Thinking","思考中"))}</span>`;
  const ctl=new AbortController();AI.ctl=ctl;setBusy(true);
  const before=snap();const run={engine:opsEngine(),touched:{tasks:{},areas:{},tags:{}},steps:[],ops:0,failed:[],text:"",onStep(){if(!run.text)b.innerHTML=`<div class="steps2">${run.steps.map(s=>"· "+esc(s)).join("<br>")}</div><span class="dots">${esc(T("Working","处理中"))}</span>`;$("askLog").scrollTop=1e9}};
  const hist=AI.turns.slice(-6);const mkTurns=ax=>{const q=(ax.text?ax.text+"\n\nRequest:\n":"")+text;return hist.length?[{role:"user",content:askRules()+"\n\nFirst request:\n"+hist[0].content},...hist.slice(1),{role:"user",content:q}]:[{role:"user",content:askRules()+"\n\n"+(ax.text?q:"Request:\n"+text)}]};
  let result=null,err=null;
  try{
    if(att&&att.files.some(f=>f.state==="reading"))b.innerHTML=`<span class="dots">${esc(T("Reading the attached files","正在读取附加的文件"))}</span>`;
    const ax=AX?await Promise.race([AX.compose(att),new Promise((_,rej)=>{if(ctl.signal.aborted)rej({code:"cancelled"});ctl.signal.addEventListener("abort",()=>rej({code:"cancelled"}))})]):{text:"",images:[]};
    const turns=mkTurns(ax),imgOpt=ax.images.length?{images:ax.images}:{};
    if(AI.tools){result=await CAP.sample(turns,{...imgOpt,tools:aiTools(run),signal:ctl.signal,modelTier:"default",onText:({text:t2})=>{run.text=t2;b.innerHTML=`<div class="uc md" data-no-i18n>${mdRender(t2)}</div>`;$("askLog").scrollTop=1e9}})}
    else{const list=allTasks().filter(t=>t.type!=="heading"&&isOpen(t)&&!t.logged).slice(0,400).map(brief);
      const data=await CAP.sample.json([{role:"user",content:askRules()+"\n\nYou cannot call tools here. The open items are:\n"+JSON.stringify(list).slice(0,150000)+'\n\nReply with only JSON: {"reply":"one or two sentences","operations":[…]} (operations may be empty).\n\n'+(ax.text?ax.text+'\n\n':'')+'Request:\n'+text}],{...imgOpt,signal:ctl.signal,modelTier:"default",cache:false});
      if(!data||typeof data!=="object"||Array.isArray(data))throw{code:"invalid_json"};const ops=Array.isArray(data.operations)?data.operations:[];
      if(ops.length){const pre=snap();txDepth++;let res;try{res=run.engine.apply(ops)}finally{txDepth--}aiTrack(run,pre);run.ops+=ops.length;run.failed.push(...res.filter(r=>!r.ok).map(r=>r.error))}
      result={text:str(data.reply,4000)||T("Done.","完成。"),truncated:false}}
  }catch(e){err=e||{code:"upstream_error"}}
  /* whatever happened, the changes made so far are one undo step, described from the real difference */
  /* QA r2: the step holds only what Claude's operations changed; what the person did in the list meanwhile stays out of it (Undo of Claude's step used to remove it) */
  const tk=run.touched,KS=["tasks","areas","tags"];const bv=JSON.parse(snap());for(const k of KS)for(const [id,rec] of Object.entries(tk[k])){if(rec)bv[k][id]=rec;else delete bv[k][id]}const bs=JSON.stringify(bv);
  const d=diffSummary(bs);let entry=null;
  if(snap()!==bs){const t=now(),B={tasks:{},areas:{},tags:{}},A={tasks:{},areas:{},tags:{}};for(const k of KS)for(const [id,rec] of Object.entries(tk[k])){const cur=DB[k][id];if(cur){cur.u=t;delete DB.deleted[id];A[k][id]=JSON.parse(JSON.stringify(cur))}else DB.deleted[id]=t;if(rec)B[k][id]=rec}
    entry={label:T("Ask Claude","问 Claude"),before:JSON.stringify(B),after:JSON.stringify(A),sel:[],compact:true};undoStack.push(entry);if(undoStack.length>60)undoStack.shift();redoStack.length=0;scheduleSave()}
  render();
  const finalText=result?result.text:(err&&err.text&&err.code!=="refused"?err.text:"");
  b.innerHTML="";if(finalText){const t=document.createElement("div");t.className="uc md";t.setAttribute("data-no-i18n","");t.innerHTML=mdRender(finalText);b.append(t)}
  if(d.changed){const card=document.createElement("div");card.className="done";card.innerHTML=`${ic("check")}<span class="tx" data-no-i18n></span><button class="btn">${esc(T("Undo","撤销"))}</button>`;qs(".tx",card).textContent=d.text;
    qs("button",card).onclick=()=>{if(AI.busy)return;if(undoStack[undoStack.length-1]!==entry){toast(T("Newer changes were made after this. Use Undo to step back to it.","之后又有新的修改。请用撤销一步步退回。"));return}undo();card.classList.add("undone");qs("button",card).remove()};b.append(card)}
  else if(!err){/* a reply must never claim changes that did not happen */const w=document.createElement("div");w.className=run.ops?"warn":"note";w.textContent=T("No changes were made to your to-dos.","你的待办没有被修改。");b.append(w)}
  if(run.failed.length){const w=document.createElement("div");w.className="warn";w.textContent=(ZH()?`有 ${run.failed.length} 项操作没能执行：`:`${run.failed.length} operation${run.failed.length===1?"":"s"} could not be applied: `)+run.failed[0];b.append(w)}
  if(result&&result.truncated){const w=document.createElement("div");w.className="warn";w.textContent=T("The answer was cut short. The changes listed are complete; ask again for anything missing.","回答被截断了。上面列出的修改已完成；缺的部分请再问一次。");b.append(w)}
  if(err){const stopped=err.code==="cancelled";const w=document.createElement("div");w.className=stopped?"warn":"errm";w.textContent=stopped?(d.changed?T("Stopped. The changes made before you stopped are kept and can be undone.","已停止。停止前的修改保留，可以撤销。"):T("Stopped. Nothing was changed.","已停止。没有做任何修改。")):aiErr(err);b.append(w);
    if(!stopped&&AI.ok){const r=document.createElement("button");r.className="btn retry";r.textContent=T("Try again","重试");r.onclick=()=>{r.remove();askClaude(text,{att})};b.append(r)}}
  if(att&&AX)AX.commit(att);
  if(result){AI.turns.push({role:"user",content:text+(att&&att.names.length?` [attached: ${att.names.join(", ")}]`:"")},{role:"assistant",content:(finalText||"Done.")+(d.changed?"\n[Applied: "+d.text+"]":"")});if(AI.turns.length>12)AI.turns.splice(0,AI.turns.length-12)}
  if(!b.childNodes.length)b.textContent=T("Done.","完成。");
  AI.ctl=null;setBusy(false);$("askLog").scrollTop=1e9}

/* ---------- generation with review: Claude proposes operations, the person ticks what to apply ---------- */
function opLine(o){const w=o.when?` · ${o.when}`:"",dl=o.deadline?` · ⚑ ${o.deadline}`:"";
  if(o.op==="create_todo")return{icon:"check",text:o.title,sub:[o.project?(TK(o.project)?.title||o.project):"",o.heading||"",(o.when||""),o.deadline?"⚑ "+o.deadline:"",(o.tags||[]).map(x=>"#"+x).join(" "),o.checklist&&o.checklist.length?`☰ ${o.checklist.length}`:""].filter(Boolean).join(" · "),indent:o.project&&String(o.project).startsWith("$")?1:0};
  if(o.op==="create_project")return{icon:"circle",text:o.title,sub:T("New project","新项目")+(o.area?` · ${o.area}`:"")+w+dl};
  if(o.op==="create_heading")return{icon:"heading",text:o.title,sub:T("Heading","标题"),indent:1};
  if(o.op==="update_items"){const ids=(o.ids||[]).map(id=>TK(id)?.title).filter(Boolean);const s=o.set||{};const what=[s.when?T("When: ","时间：")+s.when:"",s.deadline?T("Deadline: ","截止：")+s.deadline:"",o.add_checklist?T("Checklist: ","检查列表：")+o.add_checklist.join(" / "):"",o.add_tags?T("Tags: ","标签：")+o.add_tags.join(", "):"",s.title?T("Title: ","标题：")+s.title:""].filter(Boolean).join(" · ");return{icon:"cal",text:ids.join(", ").slice(0,200)||T("Selected items","选中的项目"),sub:what}}
  return{icon:"spark",text:o.op,sub:""}}
function aiPropose(o){
  if(!AI.ok){toast(window.claude?copyPrompt():T("Ask Claude isn't available in this view.","这个视图里不能用“问 Claude”。"));return}
  if(AI.busy){toast(T("Claude is still working on the last request. Stop it first, or wait.","Claude 还在处理上一个请求。请先停止或稍等。"));return}
  const ctl=new AbortController();let finished=false;AI.busy=true;
  const L=dialog({title:o.title,wide:true,body:`<div data-ap><p class="muted uc" data-no-i18n>${esc(o.subtitle||"")}</p><p class="dots muted">${esc(T("Claude is thinking","Claude 正在思考"))}</p></div>`,buttons:[{label:T("Stop","停止"),fn:()=>{ctl.abort()}}],onClose:()=>{if(!finished)ctl.abort();AI.busy=false}});
  const body=qs("[data-ap]",L.el),foot=qs(".df",L.el);
  const fail=msg=>{finished=true;AI.busy=false;if(!layers.includes(L))return;body.innerHTML=`<p class="err">${esc(msg)}</p>`;foot.innerHTML=`<button class="btn" data-x>${esc(T("Close","关闭"))}</button>${AI.ok?`<button class="btn pri" data-retry>${esc(T("Try again","重试"))}</button>`:""}`;qs("[data-x]",foot).onclick=()=>closeLayer(L);const r=qs("[data-retry]",foot);if(r)r.onclick=()=>{closeLayer(L);aiPropose(o)}};
  CAP.sample.json(o.prompt+`\n\n${OPS_DOC}\n\nReply with only JSON of this shape: {"summary":"one sentence for the person${ZH()?" in Simplified Chinese":""}","operations":[ … ]}. Use only create_todo, create_project, create_heading and update_items. ${ZH()?"Write new to-do titles in Simplified Chinese unless the source text is in another language.":""}`,{signal:ctl.signal,cache:false,modelTier:o.tier||"default"}).then(data=>{
    finished=true;AI.busy=false;if(!layers.includes(L))return;
    const ops=data&&Array.isArray(data.operations)?data.operations.filter(x=>x&&typeof x==="object"&&["create_todo","create_project","create_heading","update_items"].includes(x.op)).slice(0,300):null;
    if(!ops){fail(T("Claude's answer couldn't be read. Nothing was changed. Try again.","无法读取 Claude 的回答，没有做任何修改。请再试一次。"));return}
    if(!ops.length){body.innerHTML=`<p class="uc" data-no-i18n>${esc(str(data.summary,600)||T("Claude has nothing to suggest here.","Claude 这里没有建议。"))}</p>`;foot.innerHTML=`<button class="btn pri" data-x>${esc(T("Close","关闭"))}</button>`;qs("[data-x]",foot).onclick=()=>closeLayer(L);return}
    body.innerHTML=`<p class="uc" data-no-i18n>${esc(str(data.summary,600))}</p><div>${ops.map((x,i)=>{const l=opLine(x);return`<label class="rv" style="padding-left:${(l.indent||0)*22}px"><input type="checkbox" checked data-op="${i}"><span style="color:var(--muted);margin-top:2px">${ic(l.icon)}</span><span class="rd"><span class="uc" data-no-i18n>${esc(str(l.text,400))}</span>${l.sub?`<div class="rs uc" data-no-i18n>${esc(str(l.sub,400))}</div>`:""}</span></label>`}).join("")}</div>`;
    body.addEventListener("change",e=>{const cb=e.target.closest("[data-op]");if(!cb)return;const op=ops[+cb.dataset.op];if(op.ref&&!cb.checked)qsa("[data-op]",body).forEach(x=>{const y=ops[+x.dataset.op];if(y.project===op.ref||y.heading===op.ref){x.checked=false}})});
    foot.innerHTML=`<button class="btn" data-x>${esc(T("Cancel","取消"))}</button><button class="btn pri" data-apply>${esc(T("Add Selected","添加所选"))}</button>`;qs("[data-x]",foot).onclick=()=>closeLayer(L);
    qs("[data-apply]",foot).onclick=()=>{const pick=qsa("[data-op]",body).filter(x=>x.checked).map(x=>ops[+x.dataset.op]);closeLayer(L);if(!pick.length)return;const eng=opsEngine();let res=[];const before=snap();
      mutate(o.label||T("Claude","Claude"),()=>{res=eng.apply(pick)});const d=diffSummary(before);const bad=res.filter(r=>!r.ok);
      if(d.changed)toast(d.text+(bad.length?(ZH()?`（${bad.length} 项失败）`:` (${bad.length} failed)`):""),{label:T("Undo","撤销"),fn:undo});else toast(T("Nothing was changed.","没有做任何修改。")+(bad[0]?" "+bad[0].error:""));o.after&&o.after()}
  }).catch(e=>{if(e&&e.code==="cancelled"){finished=true;AI.busy=false;closeLayer(L);return}fail(aiErr(e))})}
function aiNotesToTodos(prefill){
  dialog({title:T("Turn Notes into To-Dos","把笔记变成待办"),wide:true,body:`<p>${esc(T("Paste meeting notes, an email or a brain dump. Claude finds the to-dos, with When and Deadline where the text says so. You choose what to add.","粘贴会议记录、邮件或随手记。Claude 会找出待办，文字里提到时间或截止日期也会带上。由你决定添加哪些。"))}</p><textarea data-src class="uc" data-no-i18n autofocus>${esc(prefill||"")}</textarea>
    <label class="opt">${esc(T("Put them in","放到"))} <select data-dest><option value="">${esc(T("Inbox","收件箱"))}</option>${openProjects().filter(p=>p.status==="open").map(p=>`<option value="${p.id}" ${UI.view.type==="project"&&UI.view.id===p.id?"selected":""}>${esc(p.title)}</option>`).join("")}</select></label>`,
    buttons:[{label:T("Cancel","取消")},{label:T("Find To-Dos","找出待办"),cls:"pri",fn:(c,L)=>{const src=qs("[data-src]",L.el).value.trim();if(!src){toast(T("Paste some text first.","请先粘贴文字。"));return false}const dest=qs("[data-dest]",L.el).value;
      setTimeout(()=>aiPropose({title:T("To-dos from your notes","从笔记中找到的待办"),label:T("Notes to To-Dos","笔记转待办"),subtitle:src.slice(0,200),prompt:`Today is ${today()} (${WD_EN[dow(today())]}). Turn the text below into to-dos for a Things-style app. One create_todo per real action (start titles with a verb). Use "when" only if the text implies a start day ("today", "evening", a date), "deadline" only if the text names a due date. Add "notes" with the useful context from the text. Use a checklist for sub-steps.${dest?` Put every to-do in project "${dest}".`:""} Existing tags: ${tagsSorted().map(g=>g.title).join(", ")||"none"}.\n\nTEXT:\n${src.slice(0,60000)}`}),0)}}]})}
function aiBreakChecklist(){const t=targetTasks()[0];if(!t||t.type!=="todo"){toast(T("Select a to-do first.","请先选择一个待办事项。"));return}
  aiPropose({title:T("Break into Checklist","拆成检查列表"),label:T("Checklist","检查列表"),subtitle:t.title,tier:"default",prompt:`Break this to-do into a short checklist of 3-10 concrete steps, in order. Reply with one update_items operation: {"op":"update_items","ids":["${t.id}"],"add_checklist":["step", …]}. Keep the language of the to-do.\n\nTo-do: ${JSON.stringify(brief(t))}`})}
function aiPlanToday(){const td=today();const cand=allTasks().filter(t=>t.type==="todo"&&inAnytime(t,td)&&!inTodayList(t,td)).slice(0,250).map(brief);const now_=allTasks().filter(t=>t.type==="todo"&&inTodayList(t,td)&&t.status==="open").map(brief);
  if(!cand.length){toast(T("Nothing in Anytime to plan from.","“随时”里没有可以规划的待办。"));return}
  aiPropose({title:T("Plan My Today","规划我的今天"),label:T("Plan Today","规划今天"),subtitle:ZH()?`从“随时”的 ${cand.length} 个待办里挑选`:`Picking from ${cand.length} to-dos in Anytime`,prompt:`Today is ${td} (${WD_EN[dow(td)]}). Already in Today (${now_.length}): ${JSON.stringify(now_).slice(0,20000)}\n\nPick a realistic set (about 3-7, fewer if Today is already full) from these Anytime to-dos to do today. Prefer near deadlines and things that unblock projects. Put errands and calls you can do later in the day into "evening". Reply with update_items operations setting "when" to "today" or "evening" (ids from the list).\n\nANYTIME:\n${JSON.stringify(cand).slice(0,120000)}`})}
function aiProjectFromGoal(){dialog({title:T("Write a Project from a Goal","根据目标写项目"),body:`<p>${esc(T("Describe what you want to achieve. Claude drafts a project with headings and to-dos; you choose what to keep.","描述你想达成的目标。Claude 会起草一个带标题和待办的项目，由你决定保留哪些。"))}</p><textarea data-goal class="uc" data-no-i18n autofocus style="min-height:90px" placeholder="${esc(T("e.g. Move to a new apartment by March","例如：三月前搬进新公寓"))}"></textarea><label class="opt">${esc(T("Area","区域"))} <select data-area><option value="">${esc(T("No Area","无区域"))}</option>${areasSorted().map(a=>`<option value="${a.id}">${esc(a.title)}</option>`).join("")}</select></label>`,
  buttons:[{label:T("Cancel","取消")},{label:T("Draft Project","起草项目"),cls:"pri",fn:(c,L)=>{const g=qs("[data-goal]",L.el).value.trim();if(!g){toast(T("Describe the goal first.","请先描述目标。"));return false}const a=qs("[data-area]",L.el).value;
    setTimeout(()=>aiPropose({title:T("Project draft","项目草稿"),label:T("New Project","新建项目"),subtitle:g,after:()=>{const p=projects().sort((x,y)=>y.created-x.created)[0];if(p)go({type:"project",id:p.id})},prompt:`Today is ${today()}. Write a Things project for this goal. One create_project with ref "$p1"${a?` and "area":"${a}"`:""}, a short "notes" line with the outcome, 2-6 create_heading (refs "$h1"…, project "$p1") for phases, and 3-8 create_todo per heading (project "$p1", heading the heading ref), each starting with a verb. Use deadlines only where the goal implies a date.\n\nGOAL:\n${g.slice(0,4000)}`}),0)}}]})}
async function aiWeeklyReview(){
  const td=today(),from=addDays(td,-7);const done=allTasks().filter(t=>t.status!=="open"&&!t.trashed&&t.stop&&fmtD(new Date(t.stop))>=from).slice(0,300).map(brief);
  const next=allTasks().filter(t=>t.type!=="heading"&&isOpen(t)&&!t.logged&&((t.deadline&&t.deadline<=addDays(td,7))||upcomingDate(t)&&upcomingDate(t)<=addDays(td,7))).slice(0,200).map(brief);
  const stale=allTasks().filter(t=>t.type==="todo"&&inAnytime(t)&&now()-t.created>30*864e5).slice(0,80).map(brief);
  askClaude(ZH()?`请做一次每周回顾（只读，不要修改数据）：本周完成了什么（按项目归类）、下周有哪些截止和计划、哪些放了很久的待办该处理。数据：完成 ${JSON.stringify(done).slice(0,40000)}；下周 ${JSON.stringify(next).slice(0,20000)}；搁置 ${JSON.stringify(stale).slice(0,10000)}`:`Do a weekly review (read only, don't change anything): what I finished this week grouped by project, what's due or scheduled next week, and which old to-dos need a decision. Data: finished ${JSON.stringify(done).slice(0,40000)}; next week ${JSON.stringify(next).slice(0,20000)}; stale ${JSON.stringify(stale).slice(0,10000)}`)}
