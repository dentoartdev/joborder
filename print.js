/* Dento Art — printed Technician Work Card (same layout + information as the old portal job order):
   A4 page with two identical black-and-white A5 cards and a cut line. Needs qrcode.min.js on the page. */
(function(){
const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
const TOOTH="M20 2 C10 2 6 8 6 16 C6 24 8 28 10 34 C11 38 12 46 15 46 C17 46 17 40 18 36 C18.5 34 21.5 34 22 36 C23 40 23 46 25 46 C28 46 29 38 30 34 C32 28 34 24 34 16 C34 8 30 2 20 2 Z";
const UR=[18,17,16,15,14,13,12,11],UL=[21,22,23,24,25,26,27,28],LR=[48,47,46,45,44,43,42,41],LL=[31,32,33,34,35,36,37,38];
const numDate=t=>{if(!t)return "—";const d=new Date(t),p=n=>String(n).padStart(2,"0");return `${p(d.getDate())}/${p(d.getMonth()+1)}/${d.getFullYear()}`};

function chartMono(assign){
  const order=[],groups={};
  Object.keys(assign).map(Number).sort((a,b)=>a-b).forEach(n=>{const k=assign[n];if(!groups[k]){groups[k]=[];order.push(k)}groups[k].push(n)});
  order.sort((a,b)=>DA.TREAT.findIndex(t=>t.k===a)-DA.TREAT.findIndex(t=>t.k===b));
  const letter={};order.forEach((k,i)=>letter[k]=String.fromCharCode(65+i));
  const cell=(n,lo)=>{const k=assign[n],sel=!!k;return `<div style="display:flex;flex-direction:${lo?"column-reverse":"column"};align-items:center;gap:2px;width:24px;">
    <div style="position:relative;width:21px;height:26px;"><svg width="21" height="26" viewBox="0 0 40 48"${lo?' style="transform:scaleY(-1)"':""}><path d="${TOOTH}" fill="${sel?"#D9D9D9":"#ffffff"}" stroke="${sel?"#111":"#9a9a9a"}" stroke-width="${sel?2.2:1.4}"/></svg>
    ${sel?`<span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#111;">${letter[k]}</span>`:""}</div>
    <span style="font-size:9px;font-weight:${sel?700:400};color:${sel?"#111":"#9a9a9a"};">${n}</span></div>`};
  const div=`<div style="width:1px;align-self:stretch;background:#D2D2D2;margin:0 7px;"></div>`;
  const chart=`<div style="display:flex;justify-content:center;align-items:flex-end;">${UR.map(n=>cell(n)).join("")}${div}${UL.map(n=>cell(n)).join("")}</div>
    <div style="height:1px;background:#E4E4E4;margin:4px 6%;"></div>
    <div style="display:flex;justify-content:center;align-items:flex-start;">${LR.map(n=>cell(n,1)).join("")}${div}${LL.map(n=>cell(n,1)).join("")}</div>`;
  const list=order.length?`<div style="display:flex;flex-direction:column;gap:4px;margin-top:8px;">${order.map(k=>`<div style="display:flex;gap:8px;align-items:baseline;font-size:12px;line-height:1.35;">
    <span style="display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border:1.2px solid #111;border-radius:3px;font-weight:700;font-size:10px;flex-shrink:0;">${letter[k]}</span>
    <span style="font-weight:600;flex:1;">${esc(DA.TK[k]?.l||k)} <span style="font-weight:700;color:#333;">&times;${groups[k].length}</span></span>
    <span style="color:#222;white-space:nowrap;font-weight:600;">${groups[k].join(", ")}</span></div>`).join("")}</div>`:"";
  return chart+list;
}
const frow=(l,v)=>`<div style="display:flex;gap:9px;align-items:baseline;line-height:1.45;"><span style="width:64px;flex-shrink:0;font-size:8.5px;font-weight:600;letter-spacing:.03em;text-transform:uppercase;color:#666;">${l}</span><span style="flex:1;font-size:12.5px;font-weight:600;color:#111;word-break:break-word;">${v||"—"}</span></div>`;

function cardHTML(c,qr,url,logo){
  const prodAt=c.prodAt||(c.events.find(e=>/Handed off to production/.test(e.txt))||{}).t;
  const received=c.imp==="Physical"?(c.impAt?numDate(c.impAt):(c.impReceived?numDate(c.sent):"Awaiting impression")):numDate(c.sent);
  const note=String(c.notes||""),nl=note.trim().length;let nf=14,lh=1.5;if(nl>640){nf=10.5;lh=1.4}else if(nl>440){nf=11.5;lh=1.42}else if(nl>260){nf=12.5;lh=1.46}
  const qrBlock=qr?`<div style="flex-shrink:0;text-align:center;"><img src="${qr}" alt="QR" style="width:27mm;height:27mm;display:block;"/><div style="font-size:7.5px;font-weight:600;color:#333;margin-top:2px;width:27mm;line-height:1.2;">Scan to open case on your phone</div><div style="font-size:5px;color:#AAA;word-break:break-all;width:27mm;line-height:1.1;margin-top:1px;">${esc(url)}</div></div>`:"";
  return `
  <div style="flex-shrink:0;display:flex;justify-content:space-between;align-items:flex-start;gap:16px;border-bottom:2px solid #111;padding-bottom:6px;margin-bottom:7px;">
    <div style="display:flex;align-items:center;gap:11px;"><img src="${logo}" alt="Dento Art" style="height:32px;width:auto;display:block;flex-shrink:0;"/>
      <div><div style="font-size:18px;font-weight:700;color:#111;">Dento Art Dental Lab</div><div style="font-size:9px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:#777;margin-top:2px;">Technician Work Card</div></div></div>
    <div style="display:flex;gap:12px;align-items:flex-start;"><div style="text-align:end;">
      <div style="font-size:23px;font-weight:700;letter-spacing:.02em;color:#111;line-height:1;">${esc(c.no)}</div>
      <div style="display:flex;gap:7px;justify-content:flex-end;align-items:center;margin-top:5px;"><span style="font-size:9.5px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;border:1.4px solid #111;border-radius:3px;padding:2px 8px;">${c.ctype==="Redo"?"Redo / Remake":"New Case"}</span>${c.urgent?`<span style="font-size:9.5px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;background:#111;color:#fff;border-radius:3px;padding:3px 8px;">Urgent</span>`:""}</div>
    </div>${qrBlock}</div>
  </div>
  <div style="flex-shrink:0;display:flex;gap:14px;border:1px solid #C9C9C9;border-radius:3px;padding:6px 12px;margin-bottom:8px;background:#FAFAFA;">
    <div style="flex:1;display:flex;align-items:baseline;gap:8px;"><span style="font-size:8.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#555;white-space:nowrap;">Received Date</span><span style="font-size:13px;font-weight:700;color:#111;">${received}</span></div>
    <div style="width:1px;background:#D8D8D8;align-self:stretch;"></div>
    <div style="flex:1;display:flex;align-items:baseline;gap:8px;"><span style="font-size:8.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#555;white-space:nowrap;">In Production Date</span><span style="font-size:13px;font-weight:700;color:#111;">${numDate(prodAt)}</span></div>
  </div>
  <div style="flex-shrink:0;display:flex;gap:18px;margin-bottom:8px;">
    <div style="flex:1;display:flex;align-items:flex-end;gap:9px;"><span style="font-size:10.5px;font-weight:700;text-transform:uppercase;color:#111;white-space:nowrap;">Technician Name:</span><span style="flex:1;border-bottom:1.4px solid #A9A9A9;height:17px;"></span></div>
    <div style="flex:1;display:flex;align-items:flex-end;gap:9px;"><span style="font-size:10.5px;font-weight:700;text-transform:uppercase;color:#111;white-space:nowrap;">CAD/CAM Designer:</span><span style="flex:1;border-bottom:1.4px solid #A9A9A9;height:17px;font-size:12px;font-weight:600;padding:0 4px;line-height:16px;">${esc(c.designer||"")}</span></div>
  </div>
  <div style="flex-shrink:0;display:flex;gap:16px;align-items:flex-start;margin-bottom:7px;">
    <div style="width:37%;display:flex;flex-direction:column;gap:5px;">
      ${frow("Doctor",esc(c.dr))}${frow("Clinic",esc(c.clinic))}${frow("Patient",esc(c.p))}
      ${frow("Age / Gender",`${esc(c.age??"—")} · ${c.gender==="F"?"Female":c.gender==="M"?"Male":"—"}`)}
      ${frow("Shade",esc(String(c.shade||"").toUpperCase()))}${frow("Units",String(Object.keys(c.assign).length))}
      ${frow("Mock-up",c.mock==="Required"?"Required":"Without")}${frow("Scan",esc(DA.scanTxt(c)+(c.scan&&c.scan.ref&&c.scan.via!=="wetransfer"?" · "+c.scan.ref:"")))}
    </div>
    <div style="width:63%;border-inline-start:1px solid #E2E2E2;padding-inline-start:16px;">${chartMono(c.assign)}</div>
  </div>
  <div style="flex:1;display:flex;flex-direction:column;min-height:0;">
    <div style="flex-shrink:0;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#111;margin-bottom:5px;">Doctor Notes / Instructions</div>
    ${c.redo?`<div style="flex-shrink:0;border:1.4px solid #111;border-radius:3px;padding:5px 10px;font-size:11.5px;margin-bottom:5px;"><b>REDO REASON:</b> ${esc(c.redo)}</div>`:""}
    ${nl>0?`<div style="flex:1;min-height:0;border:1px solid #C9C9C9;border-radius:3px;padding:8px 13px;font-size:${nf}px;line-height:${lh};color:#111;white-space:pre-wrap;word-break:break-word;overflow:hidden;">${esc(note)}</div>`
      :`<div style="flex:1;min-height:30mm;border:1px solid #C9C9C9;border-radius:3px;padding:6px 13px;background-image:repeating-linear-gradient(#fff,#fff calc(8.5mm - 1px),#E6E6E6 calc(8.5mm - 1px),#E6E6E6 8.5mm);background-position:0 7px;"></div>`}
  </div>`;
}
function pageHTML(c,qr,url){
  const logo=new URL("logo-black.png",location.href).href,card=cardHTML(c,qr,url,logo);
  return `<!doctype html><html><head><meta charset="utf-8"><title>Job order ${esc(c.no)}</title><style>
  *{-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box}
  body{margin:0;background:#E9E6DF;color:#111;font-family:-apple-system,"Helvetica Neue",Arial,sans-serif}
  .bar{position:sticky;top:0;display:flex;gap:10px;justify-content:center;padding:12px;background:rgba(244,241,236,.94);border-bottom:1px solid #DCD5C8}
  .bar button{font:inherit;font-size:13.5px;font-weight:600;padding:10px 22px;border-radius:999px;cursor:pointer;border:1px solid #C9C4BA;background:#fff}
  .bar .p{background:#111;color:#fff;border-color:#111}
  .page{width:194mm;margin:18px auto;background:#fff;box-shadow:0 12px 44px -16px rgba(43,35,25,.4)}
  .card{height:137mm;padding:6mm 7mm;overflow:hidden;display:flex;flex-direction:column}
  .cut{display:flex;align-items:center;gap:8px;padding:0 8mm;color:#9a9a9a;font-size:8px;letter-spacing:.1em;text-transform:uppercase}.cut i{flex:1;border-top:1px dashed #B4B4B4}
  @page{size:A4 portrait;margin:8mm}
  @media print{body{background:#fff}.bar{display:none}.page{width:auto;margin:0;box-shadow:none}.card{break-inside:avoid}}
  </style></head><body><div class="bar"><button onclick="window.close()">← Close</button><button class="p" onclick="print()">⎙ Print / Save PDF</button></div>
  <div class="page"><div class="card">${card}</div><div class="cut"><i></i><span>✂ cut here</span><i></i></div><div class="card">${card}</div></div></body></html>`;
}
function qrFor(c){
  const url=new URL("tech.html?t="+encodeURIComponent(c.qt||""),location.href).href;
  let qr="";try{const tmp=document.createElement("div");tmp.style.cssText="position:absolute;left:-9999px";document.body.appendChild(tmp);
    new QRCode(tmp,{text:url,width:320,height:320,correctLevel:QRCode.CorrectLevel.M});const cv=tmp.querySelector("canvas");qr=cv?cv.toDataURL():"";tmp.remove()}catch(e){}
  return{qr,url};
}
function printJobOrder(c,win){
  const {qr,url}=qrFor(c);
  const w=win||window.open("","_blank");
  if(!w){DA.toast("Allow pop-ups to print the job order");return null}
  w.document.open();w.document.write(pageHTML(c,qr,url));w.document.close();
  return w;
}
DA.printJobOrder=printJobOrder;DA.jobCardPage=(c)=>{const {qr,url}=qrFor(c);return pageHTML(c,qr,url)};
})();
