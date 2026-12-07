// Job order page — clinic link (?c=<code>) or lab view (no code). Uses the shared store in data.js.
const CODE=new URLSearchParams(location.search).get("c");
function badLink(msg){document.querySelector(".wrap").innerHTML=`<header><img src="logo.png" alt="Dento Art"></header><div class="bad"><b>${msg||"Link not valid"}</b>${msg?"Check the internet connection and try again.":"Please ask Dento Art for your clinic's job-order link."}</div>`;document.querySelector(".bb")?.remove()}
// clinic link → the server checks the code and returns only that clinic; no code → staff PIN
if(CODE){DA.loading(true);DA.boot({c:CODE}).then(()=>{DA.loading(false);main();DA.startPolling(30000)}).catch(e=>{DA.loading(false);badLink(e.code==="NOT_ALLOWED"?"":"Can't reach the server")})}
else DA.staffGate(main);
function main(){
const {TREAT,TK}=DA;
const TOOTH="M20 2 C10 2 6 8 6 16 C6 24 8 28 10 34 C11 38 12 46 15 46 C17 46 17 40 18 36 C18.5 34 21.5 34 22 36 C23 40 23 46 25 46 C28 46 29 38 30 34 C32 28 34 24 34 16 C34 8 30 2 20 2 Z";
const groups=DA.groups,esc=DA.esc,fmt=DA.fmt;
const S={clinic:null,doc:null,newDoc:false,assign:{},active:"emaxVeneer",ctype:"New",mock:"Required",refs:[],refAck:false,shade:null,photos:[],gender:null,via:null,plat:null};
const $=id=>document.getElementById(id);
const ini=DA.ini;

$("today").textContent=new Date().toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
$("caseNo").textContent=DA.nextNo()||"(new)";
$("th").onclick=()=>{const l=document.documentElement.dataset.theme==="light";document.documentElement.dataset.theme=l?"":"light";try{localStorage.setItem("theme",l?"dark":"light")}catch(e){}};

// ---------- clinic + doctor ----------
function drawClinics(q=""){
  q=q.toLowerCase();
  $("dlist").innerHTML=DA.CLINICS.filter(x=>(x.n+x.c).toLowerCase().includes(q)).map(x=>
   `<div class="doc ${S.clinic===x?"on":""}" data-t="${x.t}"><div class="av">${ini(x.n)}</div><div><b>${esc(x.n)}</b><span>${esc(x.c)}</span></div><div class="ck">✓</div></div>`).join("")||`<div class="sel">No clinic found</div>`;
  document.querySelectorAll(".doc").forEach(e=>e.onclick=()=>{S.clinic=DA.clinicByCode(e.dataset.t);S.doc=null;S.newDoc=false;drawClinics($("dq").value);drawDrs();upd()});
}
function drawDrs(){
  if(!S.clinic){$("drs").innerHTML=`<div class="sel" style="margin:0">Choose the clinic first</div>`;$("newDr").hidden=true;$("drHint").textContent="";return}
  const list=S.clinic.docs;
  $("drHint").textContent=list.length?"Tap your name":"";
  $("drs").innerHTML=list.map(n=>`<div class="chip ${S.doc===n&&!S.newDoc?"on":""}" data-n="${esc(n)}">${esc(n)}</div>`).join("")+`<div class="chip add ${S.newDoc?"on":""}" data-new="1">＋ New doctor</div>`;
  $("drs").querySelectorAll(".chip").forEach(c=>c.onclick=()=>{
    if(c.dataset.new){S.newDoc=true;S.doc=null;$("newDr").hidden=false;$("drName").value="";$("drName").focus()}
    else{S.newDoc=false;S.doc=c.dataset.n;$("newDr").hidden=true}
    drawDrs();upd()});
  $("newDr").hidden=!S.newDoc;
}
$("drName").oninput=()=>{const v=$("drName").value.trim().replace(/\s+/g," ");S.doc=v?(/^dr\.?\s/i.test(v)?v.replace(/^dr\.?\s*/i,"Dr. "):"Dr. "+v):null;upd()};

const ME=CODE?DA.DB.clinic:null;
if(ME){
  S.clinic=ME;
  $("secDoc").remove();
  $("welcome").hidden=false;$("wav").textContent=ini(ME.n);$("wname").textContent=ME.n;$("wclinic").textContent=ME.c;
  try{const last=localStorage.getItem("last_"+ME.t);if(last&&ME.docs.includes(last))S.doc=last}catch(e){}
}else{$("dq").oninput=e=>drawClinics(e.target.value);drawClinics();}
drawDrs();
document.querySelectorAll(".sec .sh .n").forEach((e,i)=>e.textContent=i+1);

// ---------- teeth ----------
const UR=[18,17,16,15,14,13,12,11],UL=[21,22,23,24,25,26,27,28],LR=[48,47,46,45,44,43,42,41],LL=[31,32,33,34,35,36,37,38];
const tsvg=(fill,stroke,lower)=>`<svg viewBox="0 0 40 48"${lower?' style="transform:scaleY(-1)"':""}><path d="${TOOTH}" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/></svg>`;
function toothHTML(n,a,lower){const k=a[n];return `<button class="tb ${k?"on":""}" data-t="${n}">${tsvg(k?TK[k].c:"var(--tooth)",k?TK[k].c:"#5a554d",lower)}<span>${n}</span></button>`}
function drawTx(){
  $("tx").innerHTML=TREAT.map(t=>`<div class="chip tx ${S.active===t.k?"on":""}" data-k="${t.k}"><i style="background:${t.c}"></i>${t.l}</div>`).join("")+`<div class="chip er ${S.active==="__erase"?"on":""}" data-k="__erase">Erase</div>`;
  $("tx").querySelectorAll(".chip").forEach(c=>c.onclick=()=>{S.active=c.dataset.k;drawTx()});
}
function drawChart(){
  $("up").innerHTML=`<div class="half">${UR.map(n=>toothHTML(n,S.assign,0)).join("")}</div><div class="vsep"></div><div class="half">${UL.map(n=>toothHTML(n,S.assign,0)).join("")}</div>`;
  $("lo").innerHTML=`<div class="half">${LR.map(n=>toothHTML(n,S.assign,1)).join("")}</div><div class="vsep"></div><div class="half">${LL.map(n=>toothHTML(n,S.assign,1)).join("")}</div>`;
  document.querySelectorAll("#up .tb,#lo .tb").forEach(e=>e.onclick=()=>{const n=e.dataset.t;
    if(S.active==="__erase"||S.assign[n]===S.active)delete S.assign[n];else S.assign[n]=S.active;drawChart();upd()});
  $("txsum").innerHTML=groups(S.assign).map(g=>`<div class="txrow"><i style="background:${g.t.c}"></i><b>${g.t.l}</b><span>${g.teeth.join(", ")}</span></div>`).join("");
}
drawTx();drawChart();
$("clr").onclick=()=>{S.assign={};drawChart();upd()};

$("ctype").querySelectorAll("button").forEach(b=>b.onclick=()=>{S.ctype=b.dataset.v;$("ctype").querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));$("redoBox").hidden=S.ctype!=="Redo";upd()});

// ---------- photos (compressed in the browser; the live version uploads originals to Drive) ----------
$("rdrop").onclick=()=>$("rfile").click();
$("rfile").onchange=e=>{[...e.target.files].forEach(f=>DA.compress(f,src=>{if(src){S.refs.push(src);drawRefs();upd()}}));e.target.value=""};
function drawRefs(){$("rgrid").innerHTML=S.refs.map((src,i)=>`<div class="ph"><img src="${src}"><button class="x" data-i="${i}">✕</button></div>`).join("");
  $("rgrid").querySelectorAll(".x").forEach(b=>b.onclick=()=>{S.refs.splice(+b.dataset.i,1);drawRefs();upd()})}
$("rack").onchange=()=>{S.refAck=$("rack").checked;upd()};
$("shade").oninput=()=>{S.shade=$("shade").value.trim()||null;upd()};
function seg(el,key){$(el).querySelectorAll("button").forEach(b=>b.onclick=()=>{S[key]=b.dataset.v;$(el).querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));upd()})}
seg("gender","gender");seg("mock","mock");
// how the scan reaches the lab — required (direct upload comes later as another option here)
const VIA=[["email","Email"],["platform","Scan platform"],["wetransfer","WeTransfer"],["physical","Physical impression"]];
const PLATS=["iTero","3Shape TRIOS","Medit","Dentsply Sirona Connect","Carestream","Shining 3D"];
function drawVia(){
  $("via").innerHTML=VIA.map(([k,l])=>`<div class="chip ${S.via===k?"on":""}" data-v="${k}">${l}</div>`).join("");
  $("via").querySelectorAll(".chip").forEach(c=>c.onclick=()=>{S.via=c.dataset.v;drawVia();upd()});
  $("plat").innerHTML=PLATS.map(p=>`<div class="chip ${S.plat===p?"on":""}" data-v="${p}">${p}</div>`).join("");
  $("plat").querySelectorAll(".chip").forEach(c=>c.onclick=()=>{S.plat=c.dataset.v;drawVia();upd()});
  $("viaPlat").hidden=S.via!=="platform";$("viaWT").hidden=S.via!=="wetransfer";$("viaMail").hidden=S.via!=="email";$("viaPhys").hidden=S.via!=="physical";
}
drawVia();
$("copyMail").onclick=()=>{const m="digital.dentoart@gmail.com";(navigator.clipboard?navigator.clipboard.writeText(m):Promise.reject()).then(()=>{$("copyMail").textContent="Copied ✓";setTimeout(()=>$("copyMail").textContent="Copy email",1800)}).catch(()=>prompt("Copy this email",m))};
// the email subject carries the patient + doctor so the lab can match it to the case
$("mailTo").onclick=()=>{const p=$("pname").value.trim(),d=S.doc||"";$("mailTo").href="mailto:digital.dentoart@gmail.com?subject="+encodeURIComponent("Scan — "+[p,d,S.clinic&&S.clinic.n].filter(Boolean).join(" · "))};
const CATS=["Smile","Retracted","Shade tab","X-ray","Other"];
$("drop").onclick=()=>$("file").click();
$("file").onchange=e=>{[...e.target.files].forEach(f=>DA.compress(f,src=>{if(src){S.photos.push({src,cat:CATS[Math.min(S.photos.length,4)]});drawPh();upd()}}));e.target.value=""};
function drawPh(){$("grid").innerHTML=S.photos.map((p,i)=>`<div class="ph"><img src="${p.src}"><button class="x" data-i="${i}">✕</button><select data-i="${i}">${CATS.map(c=>`<option ${c===p.cat?"selected":""}>${c}</option>`).join("")}</select><div class="bar"></div></div>`).join("");
  $("grid").querySelectorAll(".x").forEach(b=>b.onclick=()=>{S.photos.splice(+b.dataset.i,1);drawPh();upd()});
  $("grid").querySelectorAll("select").forEach(s=>s.onchange=()=>S.photos[+s.dataset.i].cat=s.value)}

// ---------- summary ----------
function upd(){
  const p=$("pname").value.trim(),g=groups(S.assign),n=Object.keys(S.assign).length;
  const refsOk=S.refs.length>0||S.refAck;
  const miss=[!S.clinic&&"clinic",!S.doc&&"doctor",!p&&"patient name",!S.gender&&"gender",!n&&"teeth",!S.shade&&"shade",!S.via&&"how the scan is sent",S.via==="platform"&&!S.plat&&"scan platform",!refsOk&&"design references"].filter(Boolean);
  [!!S.doc,!!(p&&S.gender),n>0,!!S.shade,refsOk].forEach((v,i)=>$("s"+(i+1))?.classList.toggle("on",!!v));
  $("go").disabled=miss.length>0;
  const work=g.map(x=>x.teeth.length+" × "+x.t.l).join(" · ");
  const who=ME?(S.doc?S.doc+" · ":"")+(p||"New case"):(S.doc?S.doc+(p?" · "+p:""):(S.clinic?S.clinic.n:"Choose a clinic"));
  $("sum").innerHTML=`<b>${esc(who)}</b>${miss.length?`<span class="miss">Missing: ${miss.join(", ")}</span>`:esc(work+(S.shade?" · "+S.shade:""))}`;
}
$("pname").oninput=upd;

// ---------- submit → a real case in the shared store ----------
$("go").onclick=async()=>{
  const go=$("go");go.disabled=true;go.textContent="Sending…";
  const isNewDoc=!S.clinic.docs.includes(S.doc);
  let c;
  try{
    c=await DA.addCase({clinicCode:S.clinic.t,dr:S.doc,p:$("pname").value.trim().replace(/\s+/g," "),gender:S.gender,age:$("page").value.trim()||"—",
      assign:{...S.assign},shade:S.shade,urgent:false,ctype:S.ctype,redo:S.ctype==="Redo"?$("redo").value.trim():"",mock:S.mock,imp:S.via==="physical"?"Physical":"Scan",
      scan:{via:S.via,platform:S.via==="platform"?S.plat:"",ref:S.via==="platform"?$("platRef").value.trim():S.via==="wetransfer"?$("wtLink").value.trim():S.via==="email"?$("mailFrom").value.trim():""},
      notes:$("notes").value.trim()});
  }catch(e){go.disabled=false;go.textContent="Send order";return}
  // photos → the case folder in the lab Drive, one at a time with progress
  const files=S.photos.map((x,i)=>({kind:"photo",src:x.src,cat:x.cat,bar:i})).concat(S.refs.map(src=>({kind:"ref",src})));
  let failed=0;
  for(let i=0;i<files.length;i++){go.textContent=`Uploading ${i+1}/${files.length}…`;const f=files[i];
    try{c=await DA.upload(c.no,f.kind,f.src,f.cat||"",S.doc);if(f.bar!==undefined){const b=document.querySelectorAll("#grid .bar")[f.bar];if(b)b.style.width="100%"}}catch(e){failed++}}
  try{localStorage.setItem("last_"+S.clinic.t,S.doc)}catch(e){}
  $("dcn").textContent=c.no;
  $("dmsg").textContent=`${S.doc} · ${c.p} — ${c.photos} photo${c.photos===1?"":"s"} saved in the lab Drive.${failed?` ${failed} file(s) failed — please send them on WhatsApp.`:""}${isNewDoc?` ${S.doc} is now saved for next time.`:""}`;
  if(!ME)$("done").querySelector(".row").innerHTML=`<button class="ghost" onclick="location.reload()">New order</button><button class="ghost" onclick="location.href='reception.html'">Reception</button>`;
  else $("done").querySelector(".row").innerHTML=`<button class="ghost" onclick="location.reload()">New order</button><button class="ghost" onclick="location.href=location.pathname+'?c=${CODE}&tab=cases'">Our cases</button>`;
  $("done").classList.add("on");
};

// ---------- clinic: our cases + approvals ----------
const CL_ST=c=>c.status==="awaiting"?"Your approval needed":c.status==="final_qc"?(c.finalApproval==="sent"?"Final approval needed":"Final check"):
  ({received:"Received",design:"In design",changes:"In design",approved:"Design approved",production:"In production",ready_ship:"Ready to ship",shipped:"Shipped"})[c.status];
const chip=c=>`<span class="st s-${c.status}">${CL_ST(c)}</span>`;
const mineCases=()=>DA.DB.cases.filter(c=>c.clinic===ME.n);
const needsMe=c=>c.status==="awaiting"||(c.status==="final_qc"&&c.finalApproval==="sent");
let CF="All";
function drawApprovals(){
  const L=mineCases().filter(needsMe);
  $("apBd").hidden=!L.length;$("apBd").textContent=L.length;
  $("approvals").innerHTML=L.length?`<div class="aph">● Needs your approval · ${L.length}</div>`+L.map(c=>{const fin=c.status==="final_qc";
    const imgs=fin?c.finalMedia:(c.designPkg?.imgs||[]);
    return `<div class="apc" data-no="${c.no}"><div class="apt"><div><div class="k">${fin?"Final case":"Design"} approval</div><h4>${esc(c.p)}</h4><p>${c.no} · ${esc(c.dr)} · ${DA.txShort(c)}</p></div></div>
      ${!fin&&c.designPkg?.msg?`<div class="msg">💬 ${esc(c.designPkg.msg)}</div>`:""}
      ${imgs.length?`<div class="pgrid" style="margin-top:10px">${DA.mediaTiles(imgs)}</div>`:`<div class="msg" style="color:var(--mut)">${fin?"Final photos are with the lab.":"Design sent — no screenshots attached."}</div>`}
      <div class="btns2"><button class="btn green" data-a="ok">✓ Approve</button><button class="btn" data-a="chg">Ask for changes</button></div>
      <div class="chgBox" hidden style="margin-top:8px"><textarea class="in" placeholder="What should we change?"></textarea><button class="btn gold" data-a="send" style="margin-top:8px">Send to the lab</button></div></div>`}).join(""):"";
  $("approvals").querySelectorAll(".apc").forEach(card=>{const no=card.dataset.no,c=DA.get(no),fin=c.status==="final_qc";
    card.querySelector('[data-a="ok"]').onclick=()=>{
      if(fin)DA.update(no,{status:"ready_ship",finalApproval:"approved"},"Doctor approved the final case",c.dr);
      else DA.update(no,{status:"approved"},"Design approved by the doctor",c.dr);
      DA.toast&&DA.toast("Approved — thank you");drawCasesAll()};
    card.querySelector('[data-a="chg"]').onclick=()=>{card.querySelector(".chgBox").hidden=false;card.querySelector("textarea").focus()};
    card.querySelector('[data-a="send"]').onclick=()=>{const m=card.querySelector("textarea").value.trim();if(!m)return card.querySelector("textarea").focus();
      if(fin)DA.update(no,{status:"production",finalApproval:null,printed:true},"Doctor asked for final changes: "+m,c.dr);
      else DA.update(no,{status:"changes",changesNote:m},"Doctor asked for changes: "+m,c.dr);
      DA.toast&&DA.toast("Sent to the lab");drawCasesAll()};
  });
}
function drawCases(){
  const q=($("cq").value||"").toLowerCase();
  const list=mineCases().filter(c=>(CF==="All"||(CF==="Active"?c.status!=="shipped":c.status==="shipped"))&&(c.p+c.no+c.dr).toLowerCase().includes(q)).sort((a,b)=>b.sent-a.sent);
  $("clist").innerHTML=list.map(c=>{const ph=c.photoImgs&&c.photoImgs[0];return `<div class="case" data-no="${c.no}"><div class="thumb" style="background:linear-gradient(135deg,#e8d3a8,#8a6a3a);overflow:hidden">${ph?`<img data-fid="${ph.id}" style="width:100%;height:100%;object-fit:cover;display:block">`:""}</div>
   <div class="mid2"><div class="cno">${c.no} · ${fmt(c.sent)}</div><div class="pn">${esc(c.p)}</div><div class="ds">${esc(c.dr)} · ${DA.txShort(c)}</div></div>${chip(c)}</div>`}).join("")||`<div class="sel" style="text-align:center;padding:30px">No cases yet — send your first order from “New order”.</div>`;
  document.querySelectorAll(".case").forEach(e=>e.onclick=()=>openCase(e.dataset.no));
  const L=mineCases(),act=L.filter(c=>c.status!=="shipped").length;
  $("cTotal").innerHTML=`${L.length} <span class="no" style="font-size:15px">cases</span>`;
  $("cStats").innerHTML=`<div class="stat"><b>${act}</b>In progress</div><div class="stat"><b>${L.filter(needsMe).length}</b>Need approval</div><div class="stat"><b>${L.length-act}</b>Shipped</div>`;
}
function drawCasesAll(){drawApprovals();drawCases();if(OPEN)openCase(OPEN)}
let OPEN=null;
function openCase(no){
  const c=DA.get(no);OPEN=no;
  $("spanel").innerHTML=`<div class="grab"></div>
   <div class="dh"><div><div class="cno">${c.no} · ${esc(c.dr)}</div><h3>${esc(c.p)}</h3></div>${chip(c)}</div>
   ${DA.stepper(c)}
   ${needsMe(c)?`<div class="note" style="margin-top:12px;border-color:rgba(220,188,106,.45)">This case needs your approval — see the top of “Our cases”.</div>`:""}
   ${c.status==="shipped"&&c.ship?`<div class="note" style="margin-top:12px;border-color:rgba(62,207,142,.4)"><b>Shipped · ${esc(c.ship.courier)}</b><br><span style="color:var(--mut)">Tracking ${esc(c.ship.tracking||"—")} · ${fmt(c.ship.date)}</span></div>`:""}
   <div class="lbl">Teeth &amp; treatment</div>${DA.chartHTML(c.assign)}${DA.txSumHTML(c.assign)}
   <div class="lbl">Details</div>${DA.detailsHTML(c)}
   ${DA.doctorMediaHTML(c)}
   ${c.finalMedia.length&&["ready_ship","shipped"].includes(c.status)?`<div class="lbl">Final case · ${c.finalMedia.length}</div><div class="pgrid">${DA.mediaTiles(c.finalMedia)}</div>`:""}
   <div class="lbl">Activity</div>${DA.timelineHTML(c)}`;
  $("sheet").classList.add("on");
}
function closeCase(){$("sheet").classList.remove("on");OPEN=null}
window.openCase=openCase;window.closeCase=closeCase;  // used by the sheet backdrop (onclick in index.html)
if(ME){
  $("tabs").hidden=false;
  $("cf").innerHTML=["All","Active","Shipped"].map(x=>`<div class="chip ${x===CF?"on":""}" data-v="${x}">${x}</div>`).join("");
  $("cf").querySelectorAll(".chip").forEach(c=>c.onclick=()=>{CF=c.dataset.v;$("cf").querySelectorAll(".chip").forEach(x=>x.classList.toggle("on",x===c));drawCases()});
  $("cq").oninput=drawCases;
  const show=cs=>{$("tabs").querySelectorAll("button").forEach(x=>x.classList.toggle("on",(x.dataset.v==="cases")===cs));
    $("newView").hidden=cs;$("casesView").hidden=!cs;$("heroNew").hidden=cs;$("heroCases").hidden=!cs;
    document.querySelector(".bb").style.display=cs?"none":"";if(cs)drawCasesAll();scrollTo(0,0)};
  $("tabs").querySelectorAll("button").forEach(b=>b.onclick=()=>show(b.dataset.v==="cases"));
  drawApprovals();
  if(new URLSearchParams(location.search).get("tab")==="cases")show(true);
}
DA.onChange(()=>{if(ME){drawApprovals();if(!$("casesView").hidden)drawCasesAll()}});
upd();
}
