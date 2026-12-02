"use strict";
/* ===================== core: helpers, words, icons, dates ===================== */
const $=id=>document.getElementById(id);
const qs=(s,r=document)=>r.querySelector(s), qsa=(s,r=document)=>[...r.querySelectorAll(s)];
const ZH=()=>!!window.__ZH;
const T=(en,zh)=>ZH()?zh:en;
const IS_MAC=/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent||"");
const MOD=IS_MAC?"⌘":"Ctrl+", SH=IS_MAC?"⇧":"Shift+", ALT=IS_MAC?"⌥":"Alt+", CTL=IS_MAC?"⌃":"Alt+";
/* Mac labels are written with ⌘ ⇧ ⌥ ⌃; on Windows they read Ctrl, Shift, Alt (Things' ⌃ chords use Alt there) */
function K(s){if(IS_MAC||!s)return s;return String(s).replace(/([⌃⌥⇧⌘]+)([^\s⌃⌥⇧⌘]+)/g,(m,mods,key)=>{const out=[];if(mods.includes("⌘"))out.push("Ctrl");if(mods.includes("⌃")||mods.includes("⌥"))out.push("Alt");if(mods.includes("⇧"))out.push("Shift");return out.concat(key).join("+")})}
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
let _uidN=0;
const uid=()=>{const a=new Uint8Array(9);try{crypto.getRandomValues(a)}catch{for(let i=0;i<9;i++)a[i]=Math.random()*256|0}return Array.from(a,b=>"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"[b%62]).join("")+(++_uidN%10)};
const okId=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const str=(x,max=2000)=>typeof x==="string"?x.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,"").slice(0,max):(typeof x==="number"&&isFinite(x)?String(x).slice(0,max):"");
const int=(x,a,b,d)=>{const n=Number(x);return Number.isFinite(n)?clamp(Math.round(n),a,b):d};
const now=()=>Date.now();
const plural=(n,one,many,zh)=>ZH()?zh.replace("%",n):(n===1?one:many.replace("%",n));
function lsGet(k){try{return localStorage.getItem(k)}catch{return null}}
function lsSet(k,v){try{localStorage.setItem(k,v);return true}catch{return false}}

/* ---------- dates: local calendar days as "YYYY-MM-DD" ---------- */
const pad=n=>String(n).padStart(2,"0");
const fmtD=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const okDate=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&(()=>{const [y,m,d]=s.split("-").map(Number);if(y<1970||y>2200||m<1||m>12||d<1)return false;return d<=new Date(y,m,0).getDate()})();
const parseD=s=>{const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d)};
let _todayOverride=null; /* tests can pin "today" */
const today=()=>_todayOverride||fmtD(new Date());
const addDays=(s,n)=>{const d=parseD(s);d.setDate(d.getDate()+n);return fmtD(d)};
const addMonths=(s,n,keepEnd)=>{const [y,m,d]=s.split("-").map(Number);const t=new Date(y,m-1+n,1);const last=new Date(t.getFullYear(),t.getMonth()+1,0).getDate();return fmtD(new Date(t.getFullYear(),t.getMonth(),keepEnd?last:Math.min(d,last)))};
const dayDiff=(a,b)=>Math.round((Date.UTC(...b.split("-").map((v,i)=>i===1?v-1:+v))-Date.UTC(...a.split("-").map((v,i)=>i===1?v-1:+v)))/864e5); /* b - a in days, DST-proof */
const dow=s=>parseD(s).getDay();
const lastOfMonth=s=>{const [y,m]=s.split("-").map(Number);return fmtD(new Date(y,m,0))};
const WD_EN=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const WD_ZH=["星期日","星期一","星期二","星期三","星期四","星期五","星期六"];
const WDS_EN=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"], WDS_ZH=["日","一","二","三","四","五","六"];
const MON_EN=["January","February","March","April","May","June","July","August","September","October","November","December"];
const wdName=s=>T(WD_EN[dow(s)],WD_ZH[dow(s)]);
const wdShort=s=>T(WDS_EN[dow(s)],"周"+WDS_ZH[dow(s)]);
function niceDate(s,opt={}){ /* "Today", "Tomorrow", "Fri", "Dec 24", "Dec 24, 2027" */
  if(!s)return"";const td=today(),n=dayDiff(td,s);
  if(n===0)return T("Today","今天");if(n===1)return T("Tomorrow","明天");if(n===-1)return T("Yesterday","昨天");
  if(n>1&&n<7&&!opt.long)return wdShort(s);
  const [y,m,d]=s.split("-").map(Number);const sameY=y===Number(td.slice(0,4));
  return T(MON_EN[m-1].slice(0,3)+" "+d+(sameY?"":", "+y),(sameY?"":y+"年")+m+"月"+d+"日");
}
const longDate=s=>{const [y,m,d]=s.split("-").map(Number);return T(`${wdName(s)}, ${MON_EN[m-1]} ${d}, ${y}`,`${y}年${m}月${d}日 ${wdName(s)}`)};
const timeStr=t=>{if(!t)return"";const [h,m]=t.split(":").map(Number);if(ZH())return pad(h)+":"+pad(m);return (h%12||12)+(m?":"+pad(m):"")+(h<12?"am":"pm")};
const okTime=s=>typeof s==="string"&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s);

/* ---------- natural-language When / Deadline (English + Chinese) ---------- */
const WD_KEYS={sun:0,sunday:0,mon:1,monday:1,tue:2,tues:2,tuesday:2,wed:3,weds:3,wednesday:3,thu:4,thur:4,thurs:4,thursday:4,fri:5,friday:5,sat:6,saturday:6};
const MON_KEYS={jan:1,january:1,feb:2,february:2,mar:3,march:3,apr:4,april:4,may:5,jun:6,june:6,jul:7,july:7,aug:8,august:8,sep:9,sept:9,september:9,oct:10,october:10,nov:11,november:11,dec:12,december:12};
const ZH_NUM={"零":0,"一":1,"二":2,"两":2,"三":3,"四":4,"五":5,"六":6,"七":7,"八":8,"九":9,"十":10};
function zhNum(s){if(/^\d+$/.test(s))return+s;if(s.length===1)return ZH_NUM[s]??NaN;if(s[0]==="十")return 10+(ZH_NUM[s[1]]||0);if(s[1]==="十")return ZH_NUM[s[0]]*10+(s[2]?ZH_NUM[s[2]]:0);return NaN}
function nextWd(from,w,forceNext){let n=(w-dow(from)+7)%7;if(n===0||forceNext&&n===0)n=7;return addDays(from,n)}
/* returns {kind:"today"|"evening"|"date"|"someday"|"anytime"|"clear", date?, time?} or null */
function parseWhen(input,base){
  base=base||today();
  let s=String(input||"").trim().toLowerCase().replace(/\s+/g," ");if(!s)return null;
  let time=null;
  /* a time anywhere: "5pm", "17:30", "at 9", "下午3点", "晚上8点半" */
  const tz=s.match(/(?:^|\s|@)(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)(?=\s|$)|(?:^|\s|@)(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)(?=\s|$)/);
  if(tz){let h,m;if(tz[3]){h=+tz[1]%12+(tz[3]==="pm"?12:0);m=+(tz[2]||0)}else{h=+tz[4];m=+tz[5]}if(h<24&&m<60){time=pad(h)+":"+pad(m);s=s.replace(tz[0]," ").trim()}}
  if(!time){const nm=s.match(/(?:^|\s)(?:at\s+)?(noon|midnight)(?=\s|$)/);if(nm){time=nm[1]==="noon"?"12:00":"00:00";s=s.replace(nm[0]," ").trim()}}
  const zt=s.match(/(凌晨|上午|早上|中午|下午|晚上|今晚|明晚)?\s*(\d{1,2}|[一二三四五六七八九十]{1,3})\s*[点點时](?:\s*(半|(\d{1,2})分?))?/);
  if(zt){let h=zhNum(zt[2]);const m=zt[3]==="半"?30:zt[4]?+zt[4]:0;if((zt[1]==="下午"||zt[1]==="晚上"||zt[1]==="今晚"||zt[1]==="明晚")&&h<12)h+=12;else if(zt[1]==="中午"&&h<11)h+=12;else if(zt[1]==="凌晨"&&h===12)h=0;if(h<24&&m<60){time=pad(h)+":"+pad(m);s=s.replace(zt[0],zt[1]==="今晚"||zt[1]==="明晚"?zt[1]:"").trim()}}
  if(!time&&/中午$/.test(s)&&s!=="中午"){time="12:00";s=s.replace(/中午$/,"").trim()}else if(s==="中午"){time="12:00";s=""}
  const R=(kind,date)=>({kind,date:date||null,time});
  if(!s)return time?R("today",base):null;
  if(/^(clear|none|no date|无|清除)$/.test(s))return{kind:"clear"};
  if(/^(tod|toda|today|now|今天|今日)$/.test(s))return R("today",base);
  if(/^(eve|even|eveni|evenin|evening|this evening|tonight|ton|toni|tonig|tonigh|今晚|今天晚上|晚上)$/.test(s))return R("evening",base);
  if(/^(tom|tmr|tmrw|tomo|tomor|tomorr|tomorro|tomorrow|明天|明日)$/.test(s))return R("date",addDays(base,1));
  if(/^(tomorrow evening|tomorrow night|明晚|明天晚上)$/.test(s))return R("date",addDays(base,1));
  if(/^(day after tomorrow|后天|後天)$/.test(s))return R("date",addDays(base,2));
  if(/^大后天$/.test(s))return R("date",addDays(base,3));
  if(/^(yesterday|昨天)$/.test(s))return R("date",addDays(base,-1));
  if(/^(some|somed|someda|someday|later|某天|以后|将来)$/.test(s))return R("someday");
  if(/^(any|anyt|anyti|anytim|anytime|随时)$/.test(s))return R("anytime");
  let m;
  if((m=s.match(/^(?:in\s+)?(\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten)\s*(d|day|days|w|wk|wks|week|weeks|m|mo|mon|month|months|y|yr|year|years)(?:\s+from now)?$/))||(m=s.match(/^\+(\d+)\s*(d|w|m|y)?$/))){
    const words={a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10};const n=words[m[1]]??+m[1];const u=(m[2]||"d")[0];
    if(n>3650)return null;
    return R("date",u==="d"?addDays(base,n):u==="w"?addDays(base,7*n):u==="m"?addMonths(base,n):addMonths(base,12*n));
  }
  if((m=s.match(/^(\d+|[一二两三四五六七八九十]{1,3})\s*(天|日|周|星期|个星期|個星期|个月|個月|月|年)(?:后|後|以后|之后)$/))){const n=zhNum(m[1]);if(!isFinite(n))return null;const u=m[2];
    return R("date",/天|日/.test(u)?addDays(base,n):/周|星期/.test(u)?addDays(base,7*n):/月/.test(u)?addMonths(base,n):addMonths(base,12*n))}
  if(/^(next week|下周|下星期|下个星期)$/.test(s))return R("date",nextWd(base,1,true));
  if(/^(this weekend|weekend|周末|这周末|本周末)$/.test(s))return R("date",dow(base)===6||dow(base)===0?base:nextWd(base,6));
  if(/^(next weekend|下周末)$/.test(s))return R("date",addDays(nextWd(base,6),7));
  if(/^(next month|下个月|下月)$/.test(s))return R("date",addMonths(base.slice(0,8)+"01",1));
  if(/^(next year|明年)$/.test(s))return R("date",(+base.slice(0,4)+1)+"-01-01");
  if(/^(end of (the )?month|eom|月底|月末)$/.test(s))return R("date",lastOfMonth(base));
  if(/^(end of (the )?week|eow|周末前|本周五)$/.test(s))return R("date",dow(base)===5?base:nextWd(base,5));
  if((m=s.match(/^(this |next |coming )?(sun|sunday|mon|monday|tue|tues|tuesday|wed|weds|wednesday|thu|thur|thurs|thursday|fri|friday|sat|saturday)$/))){
    const w=WD_KEYS[m[2]];let d=nextWd(base,w);if(m[1]==="next "){/* "next fri" = the Friday of next week when that is not this week's */const mon=addDays(base,-((dow(base)+6)%7));const nextMon=addDays(mon,7);if(d<nextMon)d=addDays(d,7)}
    if(m[1]==="this "&&dow(base)===w)d=base;return R("date",d)}
  if((m=s.match(/^(这|本|下下|下)?(?:个)?(周|星期|礼拜)([一二三四五六日天1-7])$/))){
    let w="日天".includes(m[3])?0:"一二三四五六".indexOf(m[3])+1;if(/\d/.test(m[3]))w=+m[3]%7;
    const mon=addDays(base,-((dow(base)+6)%7));const off=(w+6)%7;let d=addDays(mon,off);
    if(m[1]==="下")d=addDays(d,7);else if(m[1]==="下下")d=addDays(d,14);else if(!m[1]&&d<base)d=addDays(d,7);
    return R("date",d)}
  if((m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))||(m=s.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/))){const d=m[1]+"-"+pad(+m[2])+"-"+pad(+m[3]);return okDate(d)?R("date",d):null}
  const yearFor=(mo,da)=>{let y=+base.slice(0,4);let d=y+"-"+pad(mo)+"-"+pad(da);if(okDate(d)&&d<base)d=(y+1)+"-"+pad(mo)+"-"+pad(da);if(!okDate(d)&&mo===2&&da===29){for(let k=1;k<8;k++){const dd=(y+k)+"-02-29";if(okDate(dd))return dd}}return okDate(d)?d:null};
  if((m=s.match(/^(\d{1,2})[\/.](\d{1,2})(?:[\/.](\d{2,4}))?$/))){ /* m/d in English, d.m with dots */
    let mo=+m[1],da=+m[2];if(s.includes(".")&&!ZH()){[mo,da]=[da,mo]}if(m[3]){let y=+m[3];if(y<100)y+=2000;const d=y+"-"+pad(mo)+"-"+pad(da);return okDate(d)?R("date",d):null}
    const d=yearFor(mo,da);return d?R("date",d):null}
  if((m=s.match(/^(?:(\d{4})年)?(\d{1,2}|[一二三四五六七八九十]{1,3})月(\d{1,2}|[一二三四五六七八九十]{1,3})[日号號]?$/))){const mo=zhNum(m[2]),da=zhNum(m[3]);if(m[1]){const d=m[1]+"-"+pad(mo)+"-"+pad(da);return okDate(d)?R("date",d):null}const d=yearFor(mo,da);return d?R("date",d):null}
  if((m=s.match(/^(\d{1,2}|[一二三四五六七八九十]{1,3})[日号號]$/))){const da=zhNum(m[1]);let d=base.slice(0,8)+pad(da);if(!okDate(d)||d<base)d=addMonths(base.slice(0,8)+"01",1).slice(0,8)+pad(da);return okDate(d)?R("date",d):null}
  if((m=s.match(/^([a-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?$/))&&MON_KEYS[m[1]]){const mo=MON_KEYS[m[1]],da=+m[2];if(m[3]){const d=m[3]+"-"+pad(mo)+"-"+pad(da);return okDate(d)?R("date",d):null}const d=yearFor(mo,da);return d?R("date",d):null}
  if((m=s.match(/^(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]+)\.?(?:,?\s+(\d{4}))?$/))&&MON_KEYS[m[2]]){const mo=MON_KEYS[m[2]],da=+m[1];if(m[3]){const d=m[3]+"-"+pad(mo)+"-"+pad(da);return okDate(d)?R("date",d):null}const d=yearFor(mo,da);return d?R("date",d):null}
  if((m=s.match(/^(\d{1,2})(?:st|nd|rd|th)$/))){const da=+m[1];let d=base.slice(0,8)+pad(da);if(!okDate(d)||d<base)d=addMonths(base.slice(0,8)+"01",1).slice(0,8)+pad(da);return okDate(d)?R("date",d):null}
  /* prefix match on English words so "fr" → Friday, "dec" handled above */
  if(s.length>=2&&/^[a-z]+$/.test(s)){const hit=Object.keys(WD_KEYS).find(k=>k.length>2&&k.startsWith(s));if(hit)return R("date",nextWd(base,WD_KEYS[hit]))}
  return null;
}
function whenLabel(r){if(!r)return"";if(r.kind==="today")return T("Today","今天");if(r.kind==="evening")return T("This Evening","今晚");if(r.kind==="someday")return T("Someday","某天");if(r.kind==="anytime")return T("Anytime","随时");if(r.kind==="clear")return T("Clear","清除");return longDate(r.date)}

/* ---------- icons (drawn for this app in the spirit of Things' sidebar; not Cultured Code artwork) ---------- */
const ICONS={
  inbox:`<svg class="i" viewBox="0 0 16 16"><path fill-rule="evenodd" fill="var(--inbox)" d="M3.6 1.3h8.8a2.3 2.3 0 012.3 2.3v8.8a2.3 2.3 0 01-2.3 2.3H3.6a2.3 2.3 0 01-2.3-2.3V3.6a2.3 2.3 0 012.3-2.3zM3.2 3.1v5.1h2.5v4.7h4.6V8.2h2.5V3.1z"/></svg>`,
  today:`<svg class="i" viewBox="0 0 16 16"><path d="M8 1.1l2.1 4.3 4.7.65-3.4 3.3.8 4.7L8 11.8l-4.2 2.25.8-4.7-3.4-3.3 4.7-.65z" fill="var(--today)" stroke="var(--today)" stroke-width="1" stroke-linejoin="round"/></svg>`,
  upcoming:`<svg class="i" viewBox="0 0 16 16"><rect x="1.4" y="2.2" width="13.2" height="11.9" rx="2.3" fill="none" stroke="var(--upcoming)" stroke-width="1.4"/><path d="M1.4 4.6a2.3 2.3 0 012.3-2.3h8.6a2.3 2.3 0 012.3 2.3v.9H1.4z" fill="var(--upcoming)"/><g fill="var(--upcoming)"><rect x="4.1" y="7.2" width="1.6" height="1.3" rx=".35"/><rect x="7.2" y="7.2" width="1.6" height="1.3" rx=".35"/><rect x="10.3" y="7.2" width="1.6" height="1.3" rx=".35"/><rect x="4.1" y="10" width="1.6" height="1.3" rx=".35"/><rect x="7.2" y="10" width="1.6" height="1.3" rx=".35"/><rect x="10.3" y="10" width="1.6" height="1.3" rx=".35"/></g></svg>`,
  anytime:`<svg class="i" viewBox="0 0 16 16"><path d="M8 1.3l6.4 3.5L8 8.3 1.6 4.8z" fill="var(--anytime)" stroke="var(--anytime)" stroke-width="1" stroke-linejoin="round"/><path d="M1.7 8.2L8 11.6l6.3-3.4M1.7 11.3L8 14.7l6.3-3.4" fill="none" stroke="var(--anytime)" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  someday:`<svg class="i" viewBox="0 0 16 16"><rect x="1" y="2.6" width="14" height="3.2" rx=".5" fill="var(--someday)"/><path fill-rule="evenodd" fill="var(--someday)" d="M1.6 6.6h12.8v6.5a.9.9 0 01-.9.9H2.5a.9.9 0 01-.9-.9zM5.8 8.6v1.3h4.4V8.6z"/></svg>`,
  logbook:`<svg class="i" viewBox="0 0 16 16"><rect x="4.2" y="0.9" width="10.6" height="13.4" rx="1.8" fill="none" stroke="var(--logbook)" stroke-width="1.2"/><path d="M1.6 2.6a1.3 1.3 0 011.5-1.3l7.6 1.1a1.6 1.6 0 011.4 1.6v10.3a1.3 1.3 0 01-1.5 1.3l-7.6-1.1a1.6 1.6 0 01-1.4-1.6z" fill="var(--logbook)"/><path d="M4.2 8.6l1.7 1.8 3.2-3.8" fill="none" stroke="#183a17" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  trash:`<svg class="i" viewBox="0 0 16 16"><path d="M2.6 2.6h10.8l-1.3 11a1.5 1.5 0 01-1.5 1.3H5.4a1.5 1.5 0 01-1.5-1.3z" fill="var(--trash)"/><ellipse cx="8" cy="3.4" rx="4.5" ry="1.15" fill="#2a2a2a" opacity=".8"/></svg>`,
  area:`<svg class="i" viewBox="0 0 16 16" fill="none" stroke="var(--area)" stroke-width="1.4" stroke-linejoin="round"><path d="M8 1.4l6.1 3.2v6.8L8 14.6l-6.1-3.2V4.6z"/><path d="M1.9 4.6L8 7.9l6.1-3.3"/></svg>`,
  evening:`<svg class="i" viewBox="0 0 16 16"><path d="M12.6 10.4A5.6 5.6 0 015.6 3.4a5.6 5.6 0 107 7z" fill="currentColor"/></svg>`,
  flag:`<svg class="i" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 14.5V2"/><path d="M3.5 2.5h8.2l-1.6 3 1.6 3H3.5"/></svg>`,
  tag:`<svg class="i" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M2 2.5h5.3l6.6 6.6-4.8 4.8-6.6-6.6z"/><circle cx="5.1" cy="5.6" r="1.1"/></svg>`,
  checklist:`<svg class="i" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><circle cx="3.2" cy="4" r="1.3"/><circle cx="3.2" cy="8" r="1.3"/><circle cx="3.2" cy="12" r="1.3"/><path d="M6.5 4h7.5M6.5 8h7.5M6.5 12h7.5"/></svg>`,
  notes:`<svg class="i" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M3.5 1.8h6l3 3v9.4h-9z"/><path d="M5.8 7.5h4.4M5.8 10h4.4" stroke-linecap="round"/></svg>`,
  repeat:`<svg class="i" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M13 6.5A5 5 0 004 5"/><path d="M3.5 2.5V5.3h2.8"/><path d="M3 9.5A5 5 0 0012 11"/><path d="M12.5 13.5v-2.8H9.7"/></svg>`,
  bell:`<svg class="i" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M4 11.2V7.2a4 4 0 018 0v4l1.2 1.3H2.8z"/><path d="M6.5 14a1.6 1.6 0 003 0" stroke-linecap="round"/></svg>`,
  cal:`<svg class="i" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="2" y="3" width="12" height="11" rx="2"/><path d="M2 6.5h12M5 1.8v2.4M11 1.8v2.4"/></svg>`,
  x:`<svg class="i" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg>`,
  check:`<svg class="i" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.6 6.3l2.3 2.3 4.6-5"/></svg>`,
  cancelx:`<svg class="i" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3.3 3.3l5.4 5.4M8.7 3.3L3.3 8.7"/></svg>`,
  more:`<svg class="i" viewBox="0 0 16 16" fill="currentColor"><circle cx="3.5" cy="8" r="1.3"/><circle cx="8" cy="8" r="1.3"/><circle cx="12.5" cy="8" r="1.3"/></svg>`,
  plus:`<svg class="i" viewBox="0 0 16 16"><path d="M8 2.5v11M2.5 8h11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"/></svg>`,
  search:`<svg class="i" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><circle cx="7" cy="7" r="4.3"/><path d="M10.3 10.3L13.5 13.5"/></svg>`,
  arrow:`<svg class="i" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 8h10.5M9 4l4 4-4 4"/></svg>`,
  spark:`<svg class="i" viewBox="0 0 16 16" fill="currentColor"><path d="M8 1.5l1.3 3.9 3.9 1.3-3.9 1.3L8 11.9 6.7 8 2.8 6.7l3.9-1.3z"/></svg>`,
  heading:`<svg class="i" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M2.5 5h11M2.5 8.5h7M2.5 12h9"/></svg>`,
  chev:`<svg class="i" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4l4 4-4 4"/></svg>`,
  chevl:`<svg class="i" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4L6 8l4 4"/></svg>`,
  chevd:`<svg class="i" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l4 4 4-4"/></svg>`,
  grip:`<svg class="i" viewBox="0 0 16 16" fill="currentColor"><circle cx="6" cy="4" r="1"/><circle cx="10" cy="4" r="1"/><circle cx="6" cy="8" r="1"/><circle cx="10" cy="8" r="1"/><circle cx="6" cy="12" r="1"/><circle cx="10" cy="12" r="1"/></svg>`,
  file:`<svg class="i" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M3.5 1.8h6l3 3v9.4h-9z"/><path d="M9.5 1.8v3h3"/></svg>`,
  hash:`<svg class="i" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><path d="M6 2.5L4.8 13.5M11.2 2.5L10 13.5M2.8 6h11M2.2 10h11"/></svg>`,
  cube:`<svg class="i" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M8 1.8l5.6 3v6.4L8 14.2l-5.6-3V4.8z"/><path d="M2.6 4.9L8 7.8l5.4-2.9M8 7.8v6.2"/></svg>`,
  circle:`<svg class="i" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="8" cy="8" r="5.8"/></svg>`,
  cmd:`<svg class="i" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M5.5 5.5h5v5h-5z"/><path d="M5.5 5.5H4a1.5 1.5 0 111.5-1.5zM10.5 5.5V4A1.5 1.5 0 1112 5.5zM10.5 10.5H12a1.5 1.5 0 11-1.5 1.5zM5.5 10.5V12A1.5 1.5 0 114 10.5z"/></svg>`,
  deadlines:`<svg class="i" viewBox="0 0 16 16" fill="none" stroke="var(--deadline)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 14.5V2"/><path d="M3.5 2.5h8.2l-1.6 3 1.6 3H3.5" fill="var(--deadline)"/></svg>`,
};
const ic=n=>ICONS[n]||"";
/* the big dim glyphs of empty lists (own drawings; holes show the background) */
const EMPTY_GLYPH={
  inbox:`<svg class="eg-inbox" viewBox="0 0 78 78"><path fill-rule="evenodd" fill="currentColor" d="M12 0h54a12 12 0 0112 12v54a12 12 0 01-12 12H12A12 12 0 010 66V12A12 12 0 0112 0zM10.5 14.5v27h14v26h29v-26h14v-27a4 4 0 00-4-4h-49a4 4 0 00-4 4z"/></svg>`,
  today:`<svg class="eg-today" viewBox="3.3 0.5 79.4 75.9"><path d="M43 4l11.2 22.7 25 3.6-18.1 17.7 4.3 24.9L43 61.1 20.6 72.9l4.3-24.9L6.8 30.3l25-3.6z" fill="currentColor" stroke="currentColor" stroke-width="7" stroke-linejoin="round"/></svg>`,
  someday:`<svg class="eg-someday" viewBox="0 0 83 70"><rect x="0" y="0" width="83" height="19" rx="2" fill="currentColor"/><path fill-rule="evenodd" fill="currentColor" d="M2.5 24h78v41a5 5 0 01-5 5h-68a5 5 0 01-5-5zM29 32a3.5 3.5 0 000 7h25a3.5 3.5 0 000-7z"/></svg>`,
  logbook:`<svg class="eg-logbook" viewBox="0 0 66 87"><path d="M14 0h44a8 8 0 018 8v66a8 8 0 01-8 8h-2V14a8 8 0 00-8-8H8a8 8 0 016-6z" fill="currentColor" opacity=".9"/><path fill-rule="evenodd" fill="currentColor" d="M8 8l40 3.5a8 8 0 018 8V80a6 6 0 01-6.6 6L8 82a8 8 0 01-8-8V15a7 7 0 018-7z"/><path d="M15 48l9.5 10L41 37" fill="none" stroke="var(--bg)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  other:`<svg class="eg-other" viewBox="0 0 72 72"><circle cx="36" cy="36" r="30" fill="none" stroke="currentColor" stroke-width="6"/></svg>`};
/* progress pie for projects, like Things' circle */
function pie(frac,color){const c=8,r=6.55,rr=4.7;frac=clamp(frac||0,0,1);const col=color||"currentColor";let p="";
  if(frac>=0.999)p=`<circle class="fill" cx="${c}" cy="${c}" r="${rr}" fill="${col}"/>`;else if(frac>0){const a=frac*2*Math.PI,x=c+rr*Math.sin(a),y=c-rr*Math.cos(a);p=`<path d="M${c} ${c}V${c-rr}A${rr} ${rr} 0 ${frac>.5?1:0} 1 ${x.toFixed(2)} ${y.toFixed(2)}Z" fill="${col}"/>`}
  return`<svg class="pie" viewBox="0 0 16 16" style="color:${color||"var(--pie)"}"><circle cx="${c}" cy="${c}" r="${r}" stroke="currentColor" stroke-width="1.5" fill="none"/>${p}</svg>`}
