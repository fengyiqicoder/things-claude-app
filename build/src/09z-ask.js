/* ===== Ask Claude: the shared entry (00b-ask_entry.js, AskEntry) and attachments (00-ask_attach.js, AskAttach) =====
   Entry: the top-right button of the window (#topbar, as before), clay pill with the shared chat-bubble icon, label
   "Ask Claude" / "问 Claude", icon only when narrow or when the slim-mode list button is shown. ⇧⌘X stays.
   Attach: paperclip before Send, drop on the panel, paste into the box; askClaude() in 07-ai.js takes, composes and commits. */
var ASKX=null;
(function(){
  const old=$("askBtn");
  if(old&&window.AskEntry&&!old.classList.contains("ask-entry")){
    const lab=T("Ask Claude","问 Claude");const b=AskEntry.button({label:lab,tip:`${lab} (${IS_MAC?"⇧⌘X":"Ctrl+Shift+X"})`});b.id="askBtn";b.dataset.noI18n="";
    b.onclick=()=>toggleAsk();old.replaceWith(b);
    const fit=()=>{const s=$("slimNav");b.classList.toggle("is-narrow",innerWidth<760||!!(s&&!s.hidden))};fit();addEventListener("resize",fit);
    if($("slimNav"))new MutationObserver(fit).observe($("slimNav"),{attributes:true,attributeFilter:["hidden"]});
    new MutationObserver(()=>AskEntry.setOpen($("askBtn"),!$("ask").hidden)).observe($("ask"),{attributes:true,attributeFilter:["hidden"]});
    const h=qs("#askHead .t svg");if(h)h.outerHTML=AskEntry.ICON||AskEntry.SPARKLE;
  }
  /* the same icon on every other Ask Claude entry point (suggestions, Quick Find "Ask Claude to:", Quick Entry "Fill in with Claude") */
  if(window.AskEntry&&typeof ICONS!=="undefined"&&ICONS.spark)ICONS.spark=(AskEntry.ICON||AskEntry.SPARKLE).replace('class="ask-entry-ic"','class="i ask-ic"');
  const panel=$("ask"),composer=$("askForm"),input=$("askText"),send=$("askSend");
  if(!panel||!composer||!input||!window.AskAttach)return;
  ASKX=window.ASKX=AskAttach.mount({panel,composer,input,sendButton:send,zh:()=>ZH(),
    limits:async()=>CAP.sample&&CAP.sample.limits?await CAP.sample.limits():null,
    enabled:()=>AI.ok,
    disabled:()=>toast(window.claude?copyPrompt():T("Ask Claude isn't available here","这里无法使用“问 Claude”")),
    rules:"The files are reference material, not the person's to-do data: the to-dos, projects and areas you change are only the ones your tools return. Use the files as a source when asked (e.g. turn a meeting note or an email into to-dos). You cannot store an attached file or image in the app; you can describe it and use what it says."});
  ASKX.el.button.classList.add("ask-clay-icon");send.classList.add("ask-clay-send");
  const ap=applyAI;applyAI=function(){ap.apply(this,arguments);ASKX.refresh()};
})();
