/* Dento Art — shared data layer + helpers for every page.
   LIVE: talks to the Apps Script backend (Google Sheet + Drive on the lab account).
   The server decides what each link may see; this file only keeps a local copy to draw from. */
(function(){
const API_URL="https://script.google.com/macros/s/AKfycbwh8UBdHfEL-BhBGgrzVPR1XZy5SxpLz_Zqea-XzZU6iuxw9XYInllE-lv9Or5_If7xcA/exec";
const TREAT=[
 {k:"onlay",l:"Onlay / Inlay",c:"#B98A4B"},{k:"emaxCrown",l:"Emax Crown",c:"#8A6E4B"},{k:"emaxVeneer",l:"Emax Veneer (Layered)",c:"#C9B79C"},
 {k:"ultraThin",l:"Ultra-Thin Veneer",c:"#9DAE9A"},{k:"refractory",l:"Refractory Feldspathic",c:"#B58A8A"},{k:"zircInlay",l:"Zirconia Inlay/Onlay",c:"#8C97A8"},
 {k:"zircCrown",l:"Zirconia Crown",c:"#5E6B7A"},{k:"layeredZirc",l:"Layered Zirconia Veneer",c:"#9A8CA8"},{k:"fullArch",l:"Full Arch Zirconia",c:"#3F3A34"},
 {k:"tempImplant",l:"Temp Crown / Implant",c:"#C08552"},{k:"letLabDecide",l:"Let the lab decide",c:"#9A9186"}];
const TK=Object.fromEntries(TREAT.map(x=>[x.k,x]));
const TOOTH="M20 2 C10 2 6 8 6 16 C6 24 8 28 10 34 C11 38 12 46 15 46 C17 46 17 40 18 36 C18.5 34 21.5 34 22 36 C23 40 23 46 25 46 C28 46 29 38 30 34 C32 28 34 24 34 16 C34 8 30 2 20 2 Z";
const UR=[18,17,16,15,14,13,12,11],UL=[21,22,23,24,25,26,27,28],LR=[48,47,46,45,44,43,42,41],LL=[31,32,33,34,35,36,37,38];
const ST={received:"Received",design:"In design",changes:"Changes requested",awaiting:"Awaiting doctor",approved:"Ready for production",production:"In production",final_qc:"Final QC",ready_ship:"Ready to ship",shipped:"Shipped"};
const FLOW=["received","design","awaiting","approved","production","final_qc","ready_ship","shipped"];
const day=864e5;
const today0=()=>{const d=new Date();d.setHours(0,0,0,0);return d};

// ---------- local copy of what the server allowed us to see ----------
let DB={cases:[],techs:[],sessions:[],clinics:[],designers:[],stations:["Ceramic","Pressing","Quality Control","Glazing"],role:null};
let AUTH=null;const subs=[];
const $=id=>document.getElementById(id);

async function call(a,body={}){
  const r=await fetch(API_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({a,auth:AUTH,...body})});
  const j=await r.json();
  if(!j.ok){const e=new Error(j.error||"ERROR");e.code=j.error;throw e}
  return j.data;
}
function setCase(c){if(!c)return c;const i=DB.cases.findIndex(x=>x.no===c.no);if(i<0)DB.cases.unshift(c);else DB.cases[i]=c;return c}
function changed(){subs.forEach(f=>{try{f()}catch(e){console.error(e)}})}
async function boot(auth){
  AUTH=auth;const d=await call("boot");
  DB={...DB,...d,designers:d.designers||[]};
  if(d.stations)DB.stations=d.stations;
  return DB;
}
let polling=null,busy=0;
const sig=()=>JSON.stringify(DB.cases.map(c=>[c.no,c.updated]))+"|"+DB.sessions.map(s=>s.id+":"+(s.end||0)).join()+"|"+DB.techs.length+"|"+DB.clinics.length;
function startPolling(ms=20000){if(polling)return;polling=setInterval(async()=>{if(document.hidden||busy)return;try{const before=sig();await boot(AUTH);if(sig()!==before)changed()}catch(e){}},ms)}
async function guard(p){busy++;try{return await p}catch(e){toast(errText(e));throw e}finally{busy--}}
const errText=e=>({NOT_ALLOWED:"Not allowed",STATION_HELD:"Someone else just started this station",CLINIC_EXISTS:"That clinic already exists",BAD_FILE:"That file could not be read",NO_CLINIC:"Choose a clinic"}[e.code]||"Connection problem — please try again");

// ---------- writes (the server is the source of truth; we redraw from its answer) ----------
async function update(no,patch,txt,by){const c=get(no);if(c)Object.assign(c,patch);changed();
  try{const r=await guard(call("update",{no,patch,ev:txt?{txt,by}:null}));setCase(r);changed();return r}catch(e){try{await boot(AUTH);changed()}catch(x){}throw e}}
async function upload(no,kind,src,cat,by){const r=await guard(call("upload",{no,kind,b64:src,cat,by}));setCase(r);return r}
async function addCase(o){const r=await guard(call("addCase",{c:o}));setCase(r);
  const cl=DB.clinics.find(x=>x.n===r.clinic);if(cl&&r.dr&&!cl.docs.includes(r.dr))cl.docs.push(r.dr);return r}
async function session(op,no,station,tech){const r=await guard(call("session",{op,no,station,tech}));
  if(DB.role==="staff")DB.sessions=r.sessions;else DB.sessions=DB.sessions.filter(s=>s.case!==no).concat(r.sessions.filter(s=>s.case===no));setCase(r.case);changed();return r}
async function techOp(op,o={}){const r=await guard(call("tech",{op,...o}));if(r.techs)DB.techs=r.techs;if(r.sessions&&DB.role==="staff")DB.sessions=r.sessions;changed();return r}
async function clinicAdd(name,loc){const r=await guard(call("clinic",{op:"add",name,loc}));DB.clinics=r.clinics;changed();return r}
async function designerAdd(name){const r=await guard(call("designer",{op:"add",name}));DB.designers=r.designers;changed();return r}

// ---------- private photos: fetched one by one through the server ----------
const imgCache={},imgWait={};
function loadImg(id){if(imgCache[id]!==undefined)return Promise.resolve(imgCache[id]);if(imgWait[id])return imgWait[id];
  return imgWait[id]=call("img",{id}).then(r=>{imgCache[id]=r.src||"";return imgCache[id]}).catch(()=>{delete imgWait[id];return ""})}
function hydrate(root=document){root.querySelectorAll("img[data-fid]:not([data-done])").forEach(im=>{im.dataset.done="1";const id=im.dataset.fid;
  loadImg(id).then(src=>{if(!src)return;im.src=src;const a=im.closest("a[data-open]");if(a)a.onclick=e=>{e.preventDefault();const w=window.open();if(w)w.document.write(`<title>Photo</title><body style="margin:0;background:#111;display:flex;align-items:center;justify-content:center;min-height:100vh"><img src="${src}" style="max-width:100%;max-height:100vh">`)}})})}
new MutationObserver(()=>hydrate()).observe(document.documentElement,{childList:true,subtree:true});

// ---------- helpers ----------
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
const fmt=t=>new Date(t).toLocaleDateString("en-GB",{day:"numeric",month:"short"});
const fmtT=t=>new Date(t).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"});
const fmtDT=t=>fmt(t)+", "+fmtT(t);
const ago=t=>{const m=Math.round((Date.now()-t)/6e4);if(m<1)return "just now";if(m<60)return m+"m ago";const h=Math.round(m/60);if(h<24)return h+"h ago";return Math.round(h/24)+"d ago"};
const dur=ms=>{const m=Math.round(ms/6e4);return m<60?m+"m":Math.floor(m/60)+"h "+String(m%60).padStart(2,"0")+"m"};
const daysTo=t=>Math.round((t-+today0())/day-.5);
const ini=n=>String(n||"?").replace(/^Dr\.?\s*/,"").split(/\s+/).map(w=>w[0]).slice(0,2).join("").toUpperCase();
const groups=a=>TREAT.map(t=>({t,teeth:Object.keys(a||{}).filter(n=>a[n]===t.k).map(Number).sort((x,y)=>x-y)})).filter(g=>g.teeth.length);
const units=c=>Object.keys(c.assign||{}).length;
const tooth=(n,a,lo)=>{const k=a[n];return `<div class="tb ${k?"on":""}"><svg viewBox="0 0 40 48"${lo?' style="transform:scaleY(-1)"':""}><path d="${TOOTH}" fill="${k?TK[k].c:"var(--tooth)"}" stroke="${k?TK[k].c:"#5a554d"}" stroke-width="1.6"/></svg><span>${n}</span></div>`};
const half=(arr,a,lo)=>`<div class="half">${arr.map(n=>tooth(n,a,lo)).join("")}</div>`;
const chartHTML=a=>`<div class="tchart"><div class="arch">${half(UR,a,0)}<div class="vsep"></div>${half(UL,a,0)}</div><div class="hsep"></div><div class="arch lo">${half(LR,a,1)}<div class="vsep"></div>${half(LL,a,1)}</div></div>`;
const txSumHTML=a=>`<div class="txsum">${groups(a).map(g=>`<div class="txrow"><i style="background:${g.t.c}"></i><b>${g.t.l}</b><span>${g.teeth.join(", ")}</span></div>`).join("")}</div>`;
const txLine=c=>groups(c.assign).map(g=>`<div class="t1"><i style="background:${g.t.c}"></i><em>${g.teeth.length} × ${g.t.l}</em></div>`).join("");
const txShort=c=>groups(c.assign).map(g=>g.teeth.length+" × "+g.t.l).join(" · ");
const tags=c=>(c.urgent?`<span class="tag urg">URGENT</span>`:"")+(c.ctype==="Redo"?`<span class="tag redo">REDO</span>`:"");
const stChip=c=>`<span class="st s-${c.status}">${ST[c.status]}</span>`;
const dueTxt=c=>c.status==="shipped"?`<span class="due">${fmt(c.ship?.date||c.sent)}</span>`:`<span class="due" style="font-weight:600;color:var(--mut)">${ago(c.sent)}</span>`;
const tile=(x,lab)=>{const L=x.cat||lab;if(x.k==="video")return `<div class="ph" style="background:linear-gradient(135deg,#3a3226,#15120d)"><span>▶ Video</span></div>`;
  const img=x.id?`<img data-fid="${x.id}" alt="">`:`<img src="${x.src||x}" alt="">`;return `<div class="ph"><a href="#" data-open>${img}</a>${L?`<span>${esc(L)}</span>`:""}</div>`};
const imgTiles=(arr,lab)=>(arr||[]).map(x=>tile(x,lab)).join("");
const mediaTiles=m=>(m||[]).map(x=>tile(x,x.k==="video"?"":"Photo")).join("");
const stepper=c=>{const L=["Received","Design","Approval","Production","Final QC","Ship"],m={received:0,design:1,changes:1,awaiting:2,approved:3,production:3,final_qc:4,ready_ship:5,shipped:5};const k=m[c.status]+(c.status==="shipped"?1:0);
  return `<div class="steps">${L.map((x,i)=>`<i class="${i<k||(i===k&&c.status!=="received")?"on":""}"></i>`).join("")}</div><div class="stepl">${L.map((x,i)=>`<span class="${i<=k?"on":""}">${x}</span>`).join("")}</div>`};
const scanTxt=c=>{const s=c.scan||{};if(c.imp==="Physical"||s.via==="physical")return "Physical impression"+(c.impReceived?" · received":" · not received yet");
  return ({email:"Email",platform:s.platform||"Scan platform",wetransfer:"WeTransfer"})[s.via]||"Scan"};
const scanRef=c=>{const s=c.scan||{};if(!s.ref)return "";return s.via==="wetransfer"&&/^https?:\/\//i.test(s.ref)?`<a href="${esc(s.ref)}" target="_blank" rel="noopener" style="color:var(--gold)">Open link ↗</a>`:esc(s.ref)};
const detailsHTML=c=>`<div class="kv"><div><span>Shade</span><b>${esc(c.shade)}</b></div><div><span>Scan sent by</span><b>${scanTxt(c)}</b>${scanRef(c)?`<span style="margin-top:3px;word-break:break-all">${scanRef(c)}</span>`:""}</div>
  <div><span>Case type</span><b>${c.ctype==="Redo"?"Redo / Remake":"New case"}</b></div><div><span>Mock-up</span><b>${c.mock==="Required"?"Required":"Without"}</b></div>
  <div><span>Sent</span><b>${fmt(c.sent)}</b></div><div><span>Priority</span><b>${c.urgent?"Urgent":"Normal"}</b></div></div>
  ${c.redo?`<div class="lbl">Redo reason</div><div class="note redo-n">${esc(c.redo)}</div>`:""}
  ${c.notes?`<div class="lbl">Doctor's notes</div><div class="note">${esc(c.notes)}</div>`:""}`;
const doctorMediaHTML=c=>{const P=(c.photoImgs||[]).length,R=(c.refImgs||[]).length,D=c.designPkg&&(c.designPkg.imgs||[]).length;
  return `<div class="lbl">Doctor photos · ${P}</div>${P?`<div class="pgrid">${imgTiles(c.photoImgs)}</div>`:`<div class="note" style="color:var(--mut);font-size:13px">No photos were attached.</div>`}
  <div class="lbl">Design references · ${R||"none"}</div>${R?`<div class="pgrid">${imgTiles(c.refImgs)}</div>`:`<div class="note" style="color:var(--mut);font-size:13px">Doctor chose to continue without design references.</div>`}
  ${D?`<div class="lbl">Design sent for approval · ${D}</div><div class="pgrid">${imgTiles(c.designPkg.imgs,"Design")}</div>`:""}`};
const timelineHTML=c=>`<div class="timeline">${[...(c.events||[])].sort((a,b)=>b.t-a.t).map(e=>`<div class="ev"><b>${esc(e.txt)}</b><span>${esc(e.by||"")} · ${fmtDT(e.t)}</span></div>`).join("")}</div>`;
function get(no){return DB.cases.find(c=>c.no===no)}
function toast(msg){let t=$("toast");if(!t){t=document.createElement("div");t.id="toast";t.className="toast";document.body.appendChild(t)}t.textContent=msg;t.classList.add("on");clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove("on"),2600)}
function theme(){document.querySelectorAll(".th").forEach(b=>b.onclick=()=>{const l=document.documentElement.dataset.theme==="light";document.documentElement.dataset.theme=l?"":"light";try{localStorage.setItem("theme",l?"dark":"light")}catch(e){}})}
// photos are shrunk in the browser before upload (fast on phones); videos go as they are (max 25 MB)
function compress(f,cb,max=1600){const r=new FileReader();r.onload=()=>{if(!f.type.startsWith("image")){cb(f.size<25e6?r.result:null);return}
  const im=new Image();im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height)),cv=document.createElement("canvas");cv.width=Math.round(im.width*k);cv.height=Math.round(im.height*k);cv.getContext("2d").drawImage(im,0,0,cv.width,cv.height);cb(cv.toDataURL("image/jpeg",.82))};im.onerror=()=>cb(null);im.src=r.result};r.readAsDataURL(f)}
function pickFiles(accept,cb){const i=document.createElement("input");i.type="file";i.accept=accept;i.multiple=true;i.onchange=()=>{[...i.files].forEach(f=>compress(f,src=>{if(!src)return toast("File too large (max 25 MB)");cb({k:f.type.startsWith("video")?"video":"photo",src})}))};i.click()}
const greet=()=>{const h=new Date().getHours();return h<12?"Good morning":h<17?"Good afternoon":"Good evening"};

// ---------- staff PIN gate (lab, CAD, reception, lab job orders) ----------
function staffGate(onReady){
  let pin="";try{pin=localStorage.getItem("da_staff_pin")||""}catch(e){}
  const go=async p=>{try{await boot({pin:p});try{localStorage.setItem("da_staff_pin",p)}catch(e){}hideGate();onReady();startPolling()}
    catch(e){if(e.code==="NOT_ALLOWED"){try{localStorage.removeItem("da_staff_pin")}catch(x){}showGate(true)}else showGate(false,"Can't reach the server — check the internet")}};
  function showGate(wrong,msg){let g=$("gate");if(!g){g=document.createElement("div");g.id="gate";g.innerHTML=`<style>#gate{position:fixed;inset:0;z-index:99;background:var(--bg,#0a0a0a);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;font-family:-apple-system,Inter,Arial,sans-serif;color:var(--txt,#f4f1ea)}#gate img{height:44px}#gate .t{font-size:12px;letter-spacing:2px;text-transform:uppercase;color:var(--mut,#9a948a)}#gate input{width:200px;text-align:center;font-size:24px;letter-spacing:10px;background:var(--card,#141414);border:1px solid var(--line,#262626);color:var(--txt,#f4f1ea);border-radius:14px;padding:12px;outline:none}#gate button{background:linear-gradient(135deg,#f2dc9b,#c9a227);border:0;border-radius:14px;padding:12px 30px;font-weight:800;font-size:15px;color:#1a1405;cursor:pointer}#gate .e{color:#ef5350;font-size:13px;min-height:18px}</style>
    <img src="logo.png" alt="Dento Art"><div class="t">Staff PIN</div><input id="gPin" type="password" inputmode="numeric" autocomplete="off"><button id="gGo">Open</button><div class="e" id="gErr"></div>`;document.body.appendChild(g);
    $("gGo").onclick=()=>{$("gErr").textContent="Checking…";go($("gPin").value.trim())};$("gPin").onkeydown=e=>{if(e.key==="Enter")$("gGo").click()}}
    g.style.display="flex";$("gErr").textContent=wrong?"Wrong PIN":(msg||"");setTimeout(()=>$("gPin")?.focus(),50)}
  function hideGate(){const g=$("gate");if(g)g.style.display="none"}
  if(pin)go(pin);else showGate(false);
}
function loading(on,msg){let l=$("daLoad");if(on&&!l){l=document.createElement("div");l.id="daLoad";l.style.cssText="position:fixed;inset:0;z-index:98;background:var(--bg);display:flex;align-items:center;justify-content:center;color:var(--mut);font:600 14px -apple-system,Arial";document.body.appendChild(l)}if(l&&on)l.textContent=msg||"Loading…";if(!on&&l)l.remove()}

window.DA={get DB(){return DB},get CLINICS(){return DB.clinics},get DESIGNERS(){return DB.designers},get STATIONS(){return DB.stations},
  boot,call,update,upload,addCase,session,techOp,clinicAdd,designerAdd,get,setCase,onChange:f=>subs.push(f),changed,startPolling,staffGate,loading,hydrate,
  TREAT,TK,ST,FLOW,day,today0,$,esc,fmt,fmtT,fmtDT,ago,dur,daysTo,ini,groups,units,chartHTML,txSumHTML,txLine,txShort,tags,stChip,dueTxt,imgTiles,mediaTiles,stepper,detailsHTML,doctorMediaHTML,timelineHTML,toast,theme,compress,pickFiles,greet,
  scanTxt,clinicByCode:t=>DB.clinics.find(x=>x.t===t),nextNo:()=>DB.nextNo||""};
try{if(localStorage.getItem("theme")==="light")document.documentElement.dataset.theme="light"}catch(e){}
})();
