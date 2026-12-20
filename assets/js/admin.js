/*! Website dashboard: visual editing, sections, business info, theme, media with quota and
 *  size checks, demo menu, per-section undo/redo (3 steps) and publishing. Vanilla JS. */
(function(){
"use strict";
var C=window.SITE_CONFIG, ROOT="../";
var $=function(s,r){return (r||document).querySelector(s);}, $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));};
var SLUG_RE=/^[a-z0-9][a-z0-9-]{1,48}$/;
var S={slug:null,row:null,published:null,draft:null,pages:[],blobs:{},sel:null,sections:[],page:null,tab:"edit",token:null};
var EMPTY=function(){return {business:{},theme:{},content:{},images:{},links:{},lists:{},sections:{},menu:[],media:[],history:{}};};
function clone(o){return JSON.parse(JSON.stringify(o));}
function h(tag,attrs,kids){ var e=document.createElement(tag); attrs=attrs||{};
  Object.keys(attrs).forEach(function(k){ var v=attrs[k]; if(k==="text") e.textContent=v; else if(k.indexOf("on")===0) e.addEventListener(k.slice(2),v); else if(v===true) e.setAttribute(k,""); else if(v!==false&&v!=null) e.setAttribute(k,v); });
  (kids||[]).forEach(function(c){ if(c) e.appendChild(typeof c==="string"?document.createTextNode(c):c); }); return e; }
function toast(m){ var t=$("#toast"); t.textContent=m; t.classList.add("show"); clearTimeout(toast.t); toast.t=setTimeout(function(){t.classList.remove("show");},3200); }
function status(m){ $("#status").textContent=m; }
async function sha256(s){ var b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)); return Array.prototype.map.call(new Uint8Array(b),function(x){return x.toString(16).padStart(2,"0");}).join(""); }
function fmtMB(b){ return (b/1048576).toFixed(1)+" MB"; }

// ---------- IndexedDB for unpublished media ----------
var idb=null;
function db(){ if(idb) return idb; idb=new Promise(function(res,rej){ var r=indexedDB.open("site-dashboard",1); r.onupgradeneeded=function(){ r.result.createObjectStore("files"); }; r.onsuccess=function(){res(r.result);}; r.onerror=function(){rej(r.error);}; }); return idb; }
function idbPut(k,v){ return db().then(function(d){ return new Promise(function(res){ var t=d.transaction("files","readwrite"); t.objectStore("files").put(v,k); t.oncomplete=res; }); }); }
function idbGet(k){ return db().then(function(d){ return new Promise(function(res){ var r=d.transaction("files").objectStore("files").get(k); r.onsuccess=function(){res(r.result);}; r.onerror=function(){res(null);}; }); }); }
function idbDel(k){ return db().then(function(d){ return new Promise(function(res){ var t=d.transaction("files","readwrite"); t.objectStore("files").delete(k); t.oncomplete=res; }); }); }

// ---------- login ----------
var attempts=0, lockUntil=0;
async function loadRow(slug){
  var r=await fetch(ROOT+C.customersWorkbook,{cache:"no-cache"}); if(!r.ok) throw new Error("Customer workbook missing");
  var rows=await window.XLSXLite.readWorkbook(await r.arrayBuffer(),C.customersSheet);
  return rows.find(function(x){return String(x.slug||"").toLowerCase()===slug;})||null;
}
async function login(e){
  e.preventDefault(); var err=$("#lg-err"); err.textContent="";
  if(location.protocol==="file:"){ err.textContent="Open the dashboard from your website address (GitHub Pages or a local web server), not from a saved file."; return; }
  if(Date.now()<lockUntil){ err.textContent="Too many attempts. Please wait a moment."; return; }
  var slug=$("#lg-slug").value.trim().toLowerCase(), pass=$("#lg-pass").value;
  if(!SLUG_RE.test(slug)){ err.textContent="Check your website ID."; return; }
  try{
    var ok=false, token=null;
    if(C.publishEndpoint){
      var r=await fetch(C.publishEndpoint.replace(/\/$/,"")+"/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({slug:slug,password:pass})});
      if(r.ok){ token=(await r.json()).token; ok=!!token; }
    } else {
      var row=await loadRow(slug); ok=!!(row && row.admin_password_sha256 && (await sha256(slug+":"+pass))===String(row.admin_password_sha256).toLowerCase());
    }
    if(!ok){ attempts++; if(attempts>=5){ lockUntil=Date.now()+60000; attempts=0; } err.textContent="Website ID or password is incorrect."; return; }
    sessionStorage.setItem("adm",JSON.stringify({slug:slug,token:token,at:Date.now()}));
    start(slug,token);
  }catch(x){ err.textContent="Could not sign in: "+x.message; }
}
async function start(slug,token){
  S.slug=slug; S.token=token;
  S.row=await loadRow(slug).catch(function(){return null;});
  if(!S.row){ sessionStorage.removeItem("adm"); $("#lg-err").textContent="This website ID is not set up."; return; }
  S.published=await fetch(ROOT+"data/sites/"+slug+".json",{cache:"no-cache"}).then(function(r){return r.ok?r.json():EMPTY();}).catch(EMPTY);
  S.published=Object.assign(EMPTY(),S.published);
  var saved=localStorage.getItem("draft:"+slug);
  S.draft=saved? Object.assign(EMPTY(),JSON.parse(saved)) : clone(S.published);
  S.pages=await fetch(ROOT+"data/pages.json").then(function(r){return r.json();});
  for(var i=0;i<S.draft.media.length;i++){ var m=S.draft.media[i]; if(!m.published){ var blob=await idbGet(m.path); if(blob) S.blobs[m.path]=URL.createObjectURL(blob); } }
  $("#login").hidden=true; $("#app").hidden=false;
  $("#site-name").textContent=S.row.business_name||slug;
  var sel=$("#page-select"); sel.textContent="";
  var groups={}; S.pages.forEach(function(p){ (groups[p.group]=groups[p.group]||[]).push(p); });
  Object.keys(groups).forEach(function(g){ var og=h("optgroup",{label:g}); groups[g].forEach(function(p){ og.appendChild(h("option",{value:p.id,text:p.title})); }); sel.appendChild(og); });
  sel.onchange=function(){ openPage(sel.value); };
  openPage("home"); renderTab();
  if(saved) status("Unpublished draft restored");
}
function logout(){ sessionStorage.removeItem("adm"); location.reload(); }

// ---------- preview ----------
function pageById(id){ return S.pages.find(function(p){return p.id===id;})||S.pages[0]; }
function openPage(id){
  var p=pageById(id); S.page=p; S.sel=null; $("#page-select").value=p.id;
  $("#preview").src=ROOT+(p.path?p.path+"/":"")+"index.html?c="+encodeURIComponent(S.slug)+"&edit=1";
  if(S.tab==="edit") renderTab();
}
function frameWin(){ return $("#preview").contentWindow; }
function push(){ var w=frameWin(); if(w) w.postMessage({type:"apply",draft:S.draft,blobs:S.blobs},location.origin); }
function saveDraft(){ localStorage.setItem("draft:"+S.slug,JSON.stringify(S.draft)); status("Draft saved · not published"); }
window.addEventListener("message",function(e){
  if(e.origin!==location.origin||e.source!==frameWin()) return; var m=e.data||{};
  if(m.type==="ready"){ S.sections=m.sections; push(); if(S.tab==="sections") renderTab(); }
  if(m.type==="sections"){ S.sections=m.list; if(S.tab==="sections") renderTab(); }
  if(m.type==="select"){ S.sel=m; switchTab("edit"); }
  if(m.type==="deselect"){ S.sel=null; if(S.tab==="edit") renderTab(); }
  if(m.type==="input"){ S.draft.content[m.key]=m.value; var ta=$("#ins-text"); if(ta&&S.sel&&S.sel.key===m.key) ta.value=m.value; }
  if(m.type==="commit"){ record(m.section,"content",m.key,m.before,m.after); }
});

// ---------- per-section history (3 undo steps, redo supported) ----------
function getVal(kind,key){
  var d=S.draft; if(kind==="content") return d.content[key]; if(kind==="image") return d.images[key]?clone(d.images[key]):null;
  if(kind==="link") return d.links[key]; if(kind==="list") return d.lists[key]?d.lists[key].slice():null;
  if(kind==="section") return d.sections[key]!==false; if(kind==="menu") return (d.menu||[]).slice(); if(kind==="business") return d.business[key]; if(kind==="theme") return d.theme[key];
}
function setVal(kind,key,v){
  var d=S.draft, map={content:"content",image:"images",link:"links",list:"lists",business:"business",theme:"theme"};
  if(kind==="section"){ if(v===false) d.sections[key]=false; else delete d.sections[key]; return; }
  if(kind==="menu"){ d.menu=v||[]; return; }
  if(v==null||v==="") delete d[map[kind]][key]; else d[map[kind]][key]=v;
}
function record(section,kind,key,before,after){
  var hst=S.draft.history[section]||(S.draft.history[section]={ops:[],i:0});
  hst.ops=hst.ops.slice(0,hst.i); hst.ops.push({kind:kind,key:key,before:before==null?null:before,after:after==null?null:after});
  while(hst.ops.length>3) hst.ops.shift(); hst.i=hst.ops.length;
  setVal(kind,key,after); saveDraft(); push(); if(S.tab!=="edit"||!S.sel||S.sel.kind!=="text") renderTab(); else refreshHist(section);
}
function undo(section){ var hst=S.draft.history[section]; if(!hst||hst.i<=0) return; hst.i--; var op=hst.ops[hst.i]; setVal(op.kind,op.key,op.before); saveDraft(); push(); renderTab(); toast("Undone: "+label(op.key)); }
function redo(section){ var hst=S.draft.history[section]; if(!hst||hst.i>=hst.ops.length) return; var op=hst.ops[hst.i]; hst.i++; setVal(op.kind,op.key,op.after); saveDraft(); push(); renderTab(); toast("Redone: "+label(op.key)); }
function histBtns(section){
  var hst=S.draft.history[section]||{ops:[],i:0};
  return [h("button",{class:"b sm",type:"button",title:"Undo (up to 3 steps)","aria-label":"Undo "+label(section),disabled:hst.i<=0,onclick:function(){undo(section);}},["↶"]),
          h("span",{class:"cnt",text:hst.i+"/"+hst.ops.length}),
          h("button",{class:"b sm",type:"button",title:"Redo","aria-label":"Redo "+label(section),disabled:hst.i>=hst.ops.length,onclick:function(){redo(section);}},["↷"])];
}
function refreshHist(section){ $$('.sec-row[data-sec="'+CSS.escape(section)+'"]').forEach(function(row){ $$("button,.cnt",row).forEach(function(x){x.remove();}); histBtns(section).forEach(function(x){row.appendChild(x);}); }); }
function label(k){ var p=String(k).split("."); return p.slice(-2).join(" ").replace(/-/g," "); }

// ---------- tabs ----------
function switchTab(t){ S.tab=t; $$(".tabs [data-tab]").forEach(function(b){ b.classList.toggle("on",b.getAttribute("data-tab")===t); b.setAttribute("aria-selected",String(b.getAttribute("data-tab")===t)); }); renderTab(); }
function renderTab(){ var p=$("#panel"); p.textContent=""; ({edit:tEdit,sections:tSections,business:tBusiness,theme:tTheme,media:tMedia,menu:tMenu,publish:tPublish})[S.tab](p); }

function tEdit(p){
  p.appendChild(h("h2",{text:"Edit content"}));
  if(!S.sel){ p.appendChild(h("p",{class:"hint",text:"Click any heading, paragraph, button, image or video on the page to edit it. Text can be typed directly on the page. Hover a section to see its name."}));
    p.appendChild(h("div",{class:"empty",text:"Nothing selected"})); return; }
  var s=S.sel; var row=h("div",{class:"sec-row","data-sec":s.section},[h("span",{class:"nm",text:"Section: "+label(s.section)})].concat(histBtns(s.section)));
  p.appendChild(row);
  if(s.kind==="text"){
    p.appendChild(h("h3",{text:"Text"}));
    var cur=S.draft.content[s.key]!=null?S.draft.content[s.key]:s.value;
    var ta=h("textarea",{id:"ins-text",maxlength:"5000"}); ta.value=cur; var before=cur;
    ta.oninput=function(){ S.draft.content[s.key]=ta.value; push(); };
    ta.onchange=function(){ if(ta.value===before) return; record(s.section,"content",s.key,before,ta.value); before=ta.value; };
    p.appendChild(ta);
    p.appendChild(h("button",{class:"b sm",type:"button",text:"Reset to original",onclick:function(){ record(s.section,"content",s.key,S.draft.content[s.key],null); toast("Reset. Reload page to see the original text."); openPage(S.page.id); }}));
  }
  if(s.kind==="list"){
    p.appendChild(h("h3",{text:"List items (one per line)"}));
    var lt=h("textarea",{maxlength:"3000"}); lt.value=(S.draft.lists[s.key]||s.value).join("\n");
    lt.onchange=function(){ record(s.section,"list",s.key,getVal("list",s.key),lt.value.split("\n").map(function(x){return x.trim();}).filter(Boolean).slice(0,30)); };
    p.appendChild(lt);
  }
  if(s.kind==="link"){
    p.appendChild(h("h3",{text:"Button link"}));
    var sel=h("select",{}); sel.appendChild(h("option",{value:"",text:"— Choose a page —"}));
    S.pages.forEach(function(pg){ sel.appendChild(h("option",{value:(pg.path?pg.path+"/":"")+"index.html",text:pg.title})); });
    var inp=h("input",{type:"url",placeholder:"or paste a full https:// link"}); inp.value=/^https?:/.test(S.draft.links[s.key]||"")?S.draft.links[s.key]:"";
    sel.onchange=function(){ if(sel.value) record(s.section,"link",s.key,getVal("link",s.key),sel.value); };
    inp.onchange=function(){ if(!/^https:\/\/[^\s<>"']+$/.test(inp.value)){ toast("Links must start with https://"); return; } record(s.section,"link",s.key,getVal("link",s.key),inp.value); };
    p.appendChild(h("div",{class:"stack"},[sel,inp]));
  }
  if(s.kind==="video"){
    p.appendChild(h("h3",{text:"Video"}));
    p.appendChild(h("p",{class:"hint",text:"Paste a YouTube link. YouTube streams the video in the best size for each device and keeps the file off your storage quota."}));
    var v=h("input",{type:"url",placeholder:"https://www.youtube.com/watch?v=…"}); v.value=S.draft.links[s.key]?"https://youtu.be/"+S.draft.links[s.key]:"";
    v.onchange=function(){ var id=(v.value.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/)||[])[1]; if(!id){ toast("That does not look like a YouTube link."); return; } record(s.section,"link",s.key,getVal("link",s.key),id); };
    p.appendChild(v);
  }
  if(s.kind==="image") imageEditor(p,s);
}

// ---------- images: per-device upload with dimension checks ----------
var DEV={d:"Laptop / desktop",t:"Tablet",m:"Mobile"};
function ratioName(w,h){ var g=function(a,b){return b?g(b,a%b):a;}; var x=g(w,h); return (w/x)+":"+(h/x); }
function quota(){
  var imgs={}, vids=0, bytes=0; S.draft.media.forEach(function(m){ bytes+=m.bytes||0; if(m.type==="video") vids++; else imgs[m.group||m.path]=1; });
  var plan={images:+S.row.plan_images||C.plan.images,videos:+S.row.plan_videos||C.plan.videos,storage_mb:+S.row.plan_storage_mb||C.plan.storage_mb};
  return {images:Object.keys(imgs).length,videos:vids,bytes:bytes,plan:plan};
}
function canAdd(type,bytes,group){
  var q=quota();
  if(type==="image" && !S.draft.media.some(function(m){return m.group===group;}) && q.images>=q.plan.images) return "You have used all "+q.plan.images+" images in your plan. Remove unused images or ask us to add more (billed extra).";
  if(type==="video" && q.videos>=q.plan.videos) return "You have used all "+q.plan.videos+" videos in your plan. Extra videos are billed separately.";
  if(q.bytes+bytes>q.plan.storage_mb*1048576) return "This upload would exceed your "+q.plan.storage_mb+" MB storage. Extra storage is billed separately.";
  return "";
}
function imageEditor(p,s){
  var cur=S.draft.images[s.key]||{}; var sizes=C.mediaSizes;
  p.appendChild(h("h3",{text:s.value.avatar?"Photo":"Image for each screen size"}));
  p.appendChild(h("p",{class:"hint",text:"Phones, tablets and laptops show different crops so photos always fit the screen. Upload a version for each, or upload one and let the dashboard make the other sizes."}));
  var devs=s.value.avatar?["m"]:["d","t","m"];
  devs.forEach(function(v){
    var req=s.value.avatar?[400,400]:sizes[v]; var curSrc=cur[v]?(S.blobs[cur[v]]||ROOT+cur[v]):s.value[v];
    var box=h("div",{class:"slot "+v},[h("strong",{text:s.value.avatar?"Profile photo":DEV[v]}),h("span",{class:"req",text:"Required: "+req[0]+" × "+req[1]+" px ("+ratioName(req[0],req[1])+")"}),
      curSrc?h("img",{class:"thumb",src:curSrc,alt:""}):null]);
    var inp=h("input",{type:"file",accept:"image/jpeg,image/png,image/webp,image/avif","aria-label":"Upload "+DEV[v]+" image"});
    var out=h("div",{});
    inp.onchange=function(){ if(inp.files[0]) checkImage(inp.files[0],req,out,function(blob,w,hh){ saveImage(s,v,blob,w,hh); },devs.length>1? function(file){ autoAll(s,file); } : null); };
    box.appendChild(inp); box.appendChild(out); p.appendChild(box);
  });
  p.appendChild(h("h3",{text:"Description (alt text)"}));
  var alt=h("input",{maxlength:"200"}); alt.value=cur.alt||s.value.alt||"";
  alt.onchange=function(){ var nv=Object.assign({},S.draft.images[s.key]||{},{alt:alt.value}); record(s.section,"image",s.key,getVal("image",s.key),nv); };
  p.appendChild(alt); p.appendChild(h("p",{class:"hint",text:"Describe the photo for visually impaired visitors and search engines, e.g. “L-shaped kitchen with white quartz counter”."}));
}
function loadImg(file){ return new Promise(function(res,rej){ var u=URL.createObjectURL(file); var i=new Image(); i.onload=function(){res(i);}; i.onerror=function(){rej(new Error("This file could not be read as an image."));}; i.src=u; }); }
function cropTo(img,w,hh){ var c=document.createElement("canvas"); c.width=w; c.height=hh; var x=c.getContext("2d");
  var sr=img.naturalWidth/img.naturalHeight, tr=w/hh, sw,sh,sx,sy;
  if(sr>tr){ sh=img.naturalHeight; sw=sh*tr; sx=(img.naturalWidth-sw)/2; sy=0; } else { sw=img.naturalWidth; sh=sw/tr; sx=0; sy=(img.naturalHeight-sh)/2; }
  x.imageSmoothingQuality="high"; x.drawImage(img,sx,sy,sw,sh,0,0,w,hh);
  return new Promise(function(res){ c.toBlob(function(b){res(b);},"image/webp",0.82); }); }
async function checkImage(file,req,out,done,autoAllFn){
  out.textContent="";
  if(!/^image\/(jpeg|png|webp|avif)$/.test(file.type)){ out.appendChild(h("div",{class:"check bad",text:"Please upload a JPG, PNG, WebP or AVIF image."})); return; }
  if(file.size>15*1048576){ out.appendChild(h("div",{class:"check bad",text:"This file is "+fmtMB(file.size)+". Please use an image under 15 MB."})); return; }
  var img; try{ img=await loadImg(file); }catch(e){ out.appendChild(h("div",{class:"check bad",text:e.message})); return; }
  var w=img.naturalWidth, hh=img.naturalHeight, rr=req[0]/req[1], r=w/hh, off=Math.abs(r-rr)/rr;
  var small=w<req[0]*0.9||hh<req[1]*0.9;
  if(off<=0.02 && !small){
    var b=await cropTo(img,req[0],req[1]); out.appendChild(h("div",{class:"check ok",text:"✓ Size matches ("+w+" × "+hh+"). Optimised to "+req[0]+" × "+req[1]+" ("+fmtMB(b.size)+")."})); done(b,req[0],req[1]); return;
  }
  var probs=[]; if(off>0.02) probs.push("its shape is "+ratioName(w,hh)+" ("+w+" × "+hh+") but this spot needs "+ratioName(req[0],req[1])+" ("+req[0]+" × "+req[1]+")");
  if(small) probs.push("it is smaller than "+req[0]+" × "+req[1]+", so it may look blurry");
  var ol=h("ol",{},[
    h("li",{text:"Easiest: press “Fix it for me” below. The dashboard crops the centre of your photo and resizes it to exactly "+req[0]+" × "+req[1]+"."}),
    h("li",{text:"Free website: open squoosh.app or iloveimg.com → Crop/Resize → set width "+req[0]+" and height "+req[1]+" → download → upload here."}),
    h("li",{text:"On your phone: open the photo → Edit → Crop → choose ratio "+ratioName(req[0],req[1])+" (or “Custom”) → save → upload."}),
    h("li",{text:"Canva: Create design → Custom size "+req[0]+" × "+req[1]+" px → place photo → Download as JPG."})]);
  var box=h("div",{class:"check bad"},[h("strong",{text:"This image needs adjusting: "+probs.join("; ")+"."}),h("p",{style:"margin:6px 0 0",text:"How to fix it:"}),ol]);
  var fix=h("button",{class:"b sm primary",type:"button",text:"Fix it for me",onclick:async function(){ var b=await cropTo(img,req[0],req[1]); out.textContent=""; out.appendChild(h("div",{class:"check ok",text:"✓ Cropped and resized to "+req[0]+" × "+req[1]+"."+(small?" Note: the original was small, so it may look soft on large screens.":"")})); done(b,req[0],req[1]); }});
  box.appendChild(h("div",{style:"display:flex;gap:6px;margin-top:8px;flex-wrap:wrap"},[fix, autoAllFn?h("button",{class:"b sm",type:"button",text:"Use this photo for all 3 sizes",onclick:function(){ autoAllFn(file); }}):null]));
  out.appendChild(box);
}
async function autoAll(s,file){ var img=await loadImg(file); for(var v of ["d","t","m"]){ var r=C.mediaSizes[v]; var b=await cropTo(img,r[0],r[1]); await saveImage(s,v,b,r[0],r[1],true); } record(s.section,"image",s.key,S._imgBefore||null,clone(S.draft.images[s.key])); S._imgBefore=undefined; toast("Created laptop, tablet and mobile versions."); }
async function saveImage(s,v,blob,w,hh,batch){
  var group=s.key; var err=canAdd("image",blob.size,group); if(err){ toast(err); return; }
  var name=s.key.replace(/[^a-z0-9]+/gi,"-").toLowerCase().slice(0,60)+"-"+v+"-"+Date.now().toString(36)+".webp";
  var path="media/"+S.slug+"/"+name;
  await idbPut(path,blob); S.blobs[path]=URL.createObjectURL(blob);
  S.draft.media.push({path:path,type:"image",group:group,device:v,bytes:blob.size,w:w,h:hh,published:false,added:new Date().toISOString()});
  var before=getVal("image",s.key); if(batch&&S._imgBefore===undefined) S._imgBefore=before;
  var nv=Object.assign({},S.draft.images[s.key]||{}); nv[v]=path;
  if(batch){ S.draft.images[s.key]=nv; saveDraft(); push(); } else { record(s.section,"image",s.key,before,nv); toast("✓ "+DEV[v]+" image updated ("+w+" × "+hh+"). Publish to make it live."); }
}

// ---------- sections tab ----------
function tSections(p){
  p.appendChild(h("h2",{text:"Sections on this page"}));
  p.appendChild(h("p",{class:"hint",text:"Switch a section off to hide it from visitors. Each section keeps its last 3 changes, so you can undo (↶) and redo (↷)."}));
  if(!S.sections.length){ p.appendChild(h("div",{class:"empty",text:"Loading page…"})); return; }
  var list=h("div",{class:"stack"});
  S.sections.forEach(function(sec){
    var on=S.draft.sections[sec.key]!==false;
    var sw=h("label",{class:"switch",title:on?"Visible":"Hidden"},[h("input",{type:"checkbox",checked:on,"aria-label":"Show "+sec.label,onchange:function(e){ record(sec.key,"section",sec.key,on,e.target.checked); }}),h("span",{})]);
    list.appendChild(h("div",{class:"sec-row"+(on?"":" off")},[sw,h("span",{class:"nm",text:sec.label,title:"Scroll to section",onclick:function(){ frameWin().postMessage({type:"scrollTo",section:sec.key},location.origin); }})].concat(histBtns(sec.key))));
  });
  p.appendChild(list);
}

// ---------- business tab ----------
var BIZ=[["name","Business name"],["tagline","Tagline"],["owner","Owner / lead designer"],["phone","Phone number"],["whatsapp","WhatsApp number (with 91)"],["email","Email"],["address","Full address"],["city","City"],["state","State"],["areas","Areas served (comma separated)"],["hours","Opening hours"],["maps_url","Google Maps link"],["maps_query","Map search text (for the embedded map)"],["facebook","Facebook page"],["instagram","Instagram page"],["youtube","YouTube channel"],["pinterest","Pinterest"],["linkedin","LinkedIn"],["showreel_youtube_id","Showreel YouTube link"]];
function bizVal(k){ var d=S.draft.business; if(d[k]!=null) return d[k]; if(k==="name") return S.row.business_name||C.business.name; return S.row[k]||C.business[k]||""; }
function validBiz(k,v){
  if(!v) return "";
  if(/^(facebook|instagram|youtube|pinterest|linkedin|maps_url)$/.test(k) && !/^https:\/\/[^\s<>"']+$/.test(v)) return "Must be a full link starting with https://";
  if(k==="email" && !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(v)) return "Enter a valid email address";
  if((k==="phone"||k==="whatsapp") && !/^[0-9+ ()-]{8,18}$/.test(v)) return "Use digits only, e.g. 919876543210";
  return "";
}
function tBusiness(p){
  p.appendChild(h("h2",{text:"Business details"}));
  p.appendChild(h("p",{class:"hint",text:"Used across every page: header, footer, contact buttons, map and Google business data."}));
  p.appendChild(h("div",{class:"sec-row"},[h("span",{class:"nm",text:"Business details history"})].concat(histBtns("business"))));
  var st=h("div",{class:"stack",style:"margin-top:12px"});
  BIZ.forEach(function(f){
    var k=f[0], inp=k==="address"||k==="areas"?h("textarea",{maxlength:"400",style:"min-height:60px"}):h("input",{maxlength:"300"});
    inp.value=bizVal(k); var msg=h("small",{class:"err"});
    inp.onchange=function(){ var v=inp.value.trim(); if(k==="showreel_youtube_id"){ v=(v.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/)||[])[1]||(/^[A-Za-z0-9_-]{11}$/.test(v)?v:""); }
      var e=validBiz(k,v); msg.textContent=e; if(e) return; record("business","business",k,S.draft.business[k],v); };
    st.appendChild(h("label",{},[f[1],inp,msg]));
  });
  p.appendChild(st);
}

// ---------- theme tab ----------
var PRESETS=[["Terracotta & brass",{primary:"#c8642a",accent:"#b08d57",ink:"#1e1b18",bg:"#faf7f2",sand:"#f1ebe2",dark:"#1b1915"}],["Teal & sand",{primary:"#1f6f6b",accent:"#c9a46a",ink:"#14201f",bg:"#f7f5f0",sand:"#ece6da",dark:"#102624"}],["Maroon & gold",{primary:"#7a1f2b",accent:"#c8a24a",ink:"#221416",bg:"#fbf7f2",sand:"#f2e8dc",dark:"#1d1012"}],["Charcoal & olive",{primary:"#5b6b3a",accent:"#a68a5b",ink:"#1d1f1a",bg:"#f6f5f0",sand:"#e9e7dc",dark:"#1a1c17"}],["Navy & copper",{primary:"#b4643c",accent:"#8fa3b8",ink:"#14213d",bg:"#f7f8fa",sand:"#e8ecf2",dark:"#0f1a2e"}],["Blush & stone",{primary:"#b5655d",accent:"#a39081",ink:"#2a2220",bg:"#fbf8f6",sand:"#f1e9e4",dark:"#231c1a"}]];
function themeVal(k){ var d=S.draft.theme; if(d[k]) return d[k]; var m={primary:"primary_color",accent:"accent_color",ink:"ink_color",bg:"background_color",sand:"sand_color",dark:"dark_color",font_heading:"font_heading",font_body:"font_body"}; return S.row[m[k]]||C.theme[k]; }
function tTheme(p){
  p.appendChild(h("h2",{text:"Colours & fonts"}));
  p.appendChild(h("div",{class:"sec-row"},[h("span",{class:"nm",text:"Theme history"})].concat(histBtns("theme"))));
  p.appendChild(h("h3",{text:"Ready-made palettes"}));
  var pr=h("div",{class:"presets"});
  PRESETS.forEach(function(x){ var b=h("button",{class:"preset",type:"button",onclick:function(){ Object.keys(x[1]).forEach(function(k){ record("theme","theme",k,S.draft.theme[k],x[1][k]); }); }});
    ["primary","accent","dark","sand"].forEach(function(k){ var sp=h("span",{}); sp.style.background=x[1][k]; b.appendChild(sp); }); b.appendChild(document.createTextNode(" "+x[0])); pr.appendChild(b); });
  p.appendChild(pr);
  p.appendChild(h("h3",{text:"Custom colours"}));
  var sw=h("div",{class:"swatches"});
  [["primary","Buttons & highlights"],["accent","Accent / patterns"],["ink","Text"],["bg","Page background"],["sand","Soft sections"],["dark","Dark sections"]].forEach(function(c){
    var i=h("input",{type:"color"}); i.value=themeVal(c[0]); i.onchange=function(){ record("theme","theme",c[0],S.draft.theme[c[0]],i.value); };
    sw.appendChild(h("label",{},[i,c[1]]));
  });
  p.appendChild(sw);
  p.appendChild(h("h3",{text:"Fonts"}));
  [["font_heading","Headings"],["font_body","Body text"]].forEach(function(f){
    var s=h("select",{}); C.fonts.forEach(function(n){ s.appendChild(h("option",{value:n,text:n})); }); s.value=themeVal(f[0]);
    s.onchange=function(){ record("theme","theme",f[0],S.draft.theme[f[0]],s.value); };
    p.appendChild(h("label",{style:"margin-bottom:10px"},[f[1],s]));
  });
}

// ---------- media tab ----------
function meter(label,used,total,fmt){ var pct=Math.min(100,Math.round(used/total*100)); var m=h("div",{class:"meter"+(pct>=100?" full":pct>=80?" warn":"")},[h("i",{})]); m.firstChild.style.width=pct+"%";
  return h("div",{class:"quota"},[h("span",{text:label+": "+(fmt?fmt(used):used)+" of "+(fmt?fmt(total):total)}),m]); }
function tMedia(p){
  var q=quota();
  p.appendChild(h("h2",{text:"Media library"}));
  p.appendChild(h("div",{class:"stack"},[meter("Images",q.images,q.plan.images),meter("Videos",q.videos,q.plan.videos),meter("Storage",q.bytes,q.plan.storage_mb*1048576,fmtMB)]));
  p.appendChild(h("p",{class:"hint",text:"Your plan includes "+q.plan.images+" images, "+q.plan.videos+" videos and "+q.plan.storage_mb+" MB. Each photo spot counts as one image even though it stores 3 screen sizes. Extra media is billed separately."}));
  p.appendChild(h("h3",{text:"Homepage background video (optional)"}));
  p.appendChild(h("p",{class:"hint",text:"A short silent loop (6–10 seconds) plays behind the homepage headline. Laptop: 1920 × 1080 (16:9). Mobile: 1080 × 1350 (4:5) or 1080 × 1920 (9:16). MP4 (H.264), under 8 MB each."}));
  ["hero_video_desktop","hero_video_mobile"].forEach(function(k){
    var cur=S.draft.business[k]||"";
    var out=h("div",{}), inp=h("input",{type:"file",accept:"video/mp4,video/webm","aria-label":k});
    inp.onchange=function(){ if(inp.files[0]) checkVideo(inp.files[0],k,out); };
    p.appendChild(h("div",{class:"slot"},[h("strong",{text:k==="hero_video_desktop"?"Laptop video":"Mobile video"}),h("span",{class:"req",text:cur?"Current: "+cur.split("/").pop():"No video – the photo is shown"}),inp,out,
      cur?h("button",{class:"b sm danger",type:"button",text:"Remove video",onclick:function(){ record("business","business",k,cur,""); renderTab(); }}):null]));
  });
  p.appendChild(h("h3",{text:"Uploaded files"}));
  if(!S.draft.media.length){ p.appendChild(h("div",{class:"empty",text:"No uploads yet. Click an image on the page and upload a replacement."})); return; }
  var g=h("div",{class:"media-grid"});
  S.draft.media.slice().reverse().forEach(function(m){ var src=S.blobs[m.path]||ROOT+m.path;
    g.appendChild(h("figure",{},[m.type==="video"?h("video",{src:src,muted:true}):h("img",{src:src,alt:""}),h("figcaption",{text:(m.device||"")+" "+m.w+"×"+m.h+" · "+fmtMB(m.bytes)+(m.published?"":" · draft")})])); });
  p.appendChild(g);
  p.appendChild(h("button",{class:"b sm",type:"button",style:"margin-top:10px",text:"Remove unused files",onclick:cleanup}));
}
function used(path){ var s=JSON.stringify([S.draft.images,S.draft.business]); return s.indexOf(path)>-1; }
async function cleanup(){ var keep=[],rm=0; for(var m of S.draft.media){ if(used(m.path)) keep.push(m); else { rm++; if(!m.published) await idbDel(m.path); else (S.draft.removed=S.draft.removed||[]).push(m.path); } } S.draft.media=keep; saveDraft(); renderTab(); toast(rm+" unused file(s) removed."); }
function checkVideo(file,k,out){
  out.textContent="";
  if(!/^video\/(mp4|webm)$/.test(file.type)){ out.appendChild(h("div",{class:"check bad",text:"Please upload an MP4 or WebM video."})); return; }
  var err=canAdd("video",file.size); if(err){ out.appendChild(h("div",{class:"check bad",text:err})); return; }
  var v=document.createElement("video"); v.preload="metadata"; v.muted=true; v.src=URL.createObjectURL(file);
  v.onloadedmetadata=async function(){
    var w=v.videoWidth, hh=v.videoHeight, dur=v.duration, desk=k==="hero_video_desktop", probs=[];
    var r=w/hh; if(desk && Math.abs(r-16/9)>0.03) probs.push("shape is "+ratioName(w,hh)+"; laptop needs 16:9 (1920 × 1080)");
    if(!desk && !(Math.abs(r-0.8)<0.03||Math.abs(r-9/16)<0.03)) probs.push("shape is "+ratioName(w,hh)+"; mobile needs 4:5 (1080 × 1350) or 9:16 (1080 × 1920)");
    if(w<(desk?1280:720)) probs.push("resolution "+w+" × "+hh+" is too low");
    if(file.size>8*1048576) probs.push("file is "+fmtMB(file.size)+"; keep it under 8 MB for fast loading on phones");
    if(dur>15) probs.push("it is "+Math.round(dur)+" s long; 6–10 s works best");
    if(probs.length){
      out.appendChild(h("div",{class:"check bad"},[h("strong",{text:"Please adjust this video: "+probs.join("; ")+"."}),h("ol",{},[
        h("li",{text:"Free on a computer: HandBrake → Dimensions: set "+(desk?"1920 × 1080":"1080 × 1350")+" with cropping → Video: H.264, Constant Quality 26 → Audio: none → Start."}),
        h("li",{text:"Online: Clipchamp or Canva → Custom size "+(desk?"16:9":"4:5")+" → trim to 6–10 s → Export 1080p."}),
        h("li",{text:"On your phone: CapCut → Ratio "+(desk?"16:9":"4:5")+" → trim → Export 1080p, 30 fps."})])]));
      return;
    }
    var path="media/"+S.slug+"/"+(desk?"hero-desktop":"hero-mobile")+"-"+Date.now().toString(36)+"."+(file.type==="video/webm"?"webm":"mp4");
    await idbPut(path,file); S.blobs[path]=URL.createObjectURL(file);
    S.draft.media.push({path:path,type:"video",bytes:file.size,w:w,h:hh,published:false,added:new Date().toISOString()});
    record("business","business",k,S.draft.business[k],path);
    out.appendChild(h("div",{class:"check ok",text:"✓ Video looks good ("+w+" × "+hh+", "+Math.round(dur)+" s). It will play after you publish."}));
  };
  v.onerror=function(){ out.appendChild(h("div",{class:"check bad",text:"This video could not be read. Export it again as MP4 (H.264)."})); };
}

// ---------- menu tab ----------
function tMenu(p){
  p.appendChild(h("h2",{text:"Menu pages (demo control)"}));
  p.appendChild(h("p",{class:"hint",text:"Choose which pages appear in the menu, footer and sitemap. Leave everything ticked to show all pages. You can also set this in the Excel sheet (visible_pages column)."}));
  var menu=S.draft.menu&&S.draft.menu.length?S.draft.menu:null;
  var list=h("div",{class:"page-list"}), groups={};
  S.pages.forEach(function(pg){ (groups[pg.group]=groups[pg.group]||[]).push(pg); });
  Object.keys(groups).forEach(function(g){ list.appendChild(h("div",{class:"grp",text:g}));
    groups[g].forEach(function(pg){ var on=!menu||menu.indexOf(pg.id)>-1||pg.id==="home"; list.appendChild(h("label",{},[h("input",{type:"checkbox",value:pg.id,checked:on,disabled:pg.id==="home"}),pg.title])); }); });
  p.appendChild(list);
  var count=h("p",{class:"hint"});
  var upd=function(){ var n=$$("input:checked",list).length; count.textContent=n+" of "+S.pages.length+" pages shown"; };
  list.onchange=upd; upd(); p.appendChild(count);
  p.appendChild(h("div",{style:"display:flex;gap:8px;flex-wrap:wrap"},[
    h("button",{class:"b primary",type:"button",text:"Apply menu",onclick:function(){ var ids=$$("input:checked",list).map(function(i){return i.value;}); var all=ids.length===S.pages.length; record("menu","menu","menu",(S.draft.menu||[]).slice(),all?[]:ids); toast("Menu updated"); }}),
    h("button",{class:"b",type:"button",text:"Show all",onclick:function(){ $$("input",list).forEach(function(i){i.checked=true;}); upd(); }}),
    h("button",{class:"b",type:"button",text:"Untick all",onclick:function(){ $$("input:not([disabled])",list).forEach(function(i){i.checked=false;}); upd(); }})]));
}

// ---------- publish tab ----------
function pending(){ return S.draft.media.filter(function(m){return !m.published && used(m.path);}); }
function siteJson(){ var d=clone(S.draft); delete d.removed; d.media=d.media.filter(function(m){return used(m.path);}).map(function(m){ m.published=true; return m; }); d.updated=new Date().toISOString(); return d; }
function tPublish(p){
  var changed=JSON.stringify(S.draft)!==JSON.stringify(S.published);
  p.appendChild(h("h2",{text:"Publish"}));
  p.appendChild(h("p",{class:"hint",text:changed?"You have unpublished changes. Visitors see the last published version until you publish.":"Everything is published."}));
  p.appendChild(h("p",{class:"hint",text:pending().length+" new file(s) to upload."}));
  var mode=C.publishEndpoint?"worker":"export";
  if(mode==="worker") p.appendChild(h("button",{class:"b primary",type:"button",text:"Publish to live website",onclick:publishWorker}));
  else {
    p.appendChild(h("div",{class:"check bad",text:"Live publishing is not connected yet. Use “Download publish package” and send it to your website manager, or connect a publish service (see README)."}));
    p.appendChild(h("button",{class:"b primary",type:"button",style:"margin-top:10px",text:"Download publish package (.zip)",onclick:exportZip}));
    p.appendChild(h("h3",{text:"Site owner: publish with GitHub"}));
    p.appendChild(h("p",{class:"hint",text:"For the website owner only. The token is kept in this browser tab and never saved."}));
    var o=h("input",{placeholder:"GitHub owner (username)"}), r=h("input",{placeholder:"Repository name"}), b=h("input",{placeholder:"Branch",value:"main"}), t=h("input",{type:"password",placeholder:"Fine-grained token (Contents: read & write)",autocomplete:"off"});
    var gh=JSON.parse(sessionStorage.getItem("gh")||"{}"); o.value=gh.o||""; r.value=gh.r||""; b.value=gh.b||"main"; t.value=gh.t||"";
    p.appendChild(h("div",{class:"stack"},[o,r,b,t,h("button",{class:"b",type:"button",text:"Publish via GitHub",onclick:function(){ sessionStorage.setItem("gh",JSON.stringify({o:o.value,r:r.value,b:b.value,t:t.value})); publishGitHub(o.value.trim(),r.value.trim(),b.value.trim(),t.value.trim()); }})]));
  }
  p.appendChild(h("h3",{text:"Other actions"}));
  p.appendChild(h("div",{style:"display:flex;gap:8px;flex-wrap:wrap"},[h("button",{class:"b danger",type:"button",text:"Discard unpublished changes",onclick:function(){ if(!window.confirm("Discard all unpublished changes?")) return; S.draft=clone(S.published); saveDraft(); push(); renderTab(); }})]));
}
async function b64(blob){ var buf=new Uint8Array(await blob.arrayBuffer()), s=""; for(var i=0;i<buf.length;i+=0x8000) s+=String.fromCharCode.apply(null,buf.subarray(i,i+0x8000)); return btoa(s); }
async function afterPublish(site){ for(var m of pending()) { await idbDel(m.path); } S.draft=site; S.published=clone(site); saveDraft(); localStorage.removeItem("draft:"+S.slug); status("Published "+new Date().toLocaleTimeString()); renderTab(); toast("Published! Changes appear on the live site within about a minute."); }
async function publishWorker(){
  try{ status("Publishing…"); var files=[]; for(var m of pending()){ var bl=await idbGet(m.path); files.push({path:m.path,content:await b64(bl)}); }
    var site=siteJson();
    var r=await fetch(C.publishEndpoint.replace(/\/$/,"")+"/publish",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+S.token},body:JSON.stringify({slug:S.slug,site:site,files:files,remove:S.draft.removed||[]})});
    if(!r.ok) throw new Error((await r.text())||r.status); await afterPublish(site);
  }catch(e){ status("Publish failed"); toast("Publish failed: "+e.message); }
}
async function ghPut(o,r,b,t,path,contentB64,msg){
  var api="https://api.github.com/repos/"+encodeURIComponent(o)+"/"+encodeURIComponent(r)+"/contents/"+path.split("/").map(encodeURIComponent).join("/");
  var hd={"Authorization":"Bearer "+t,"Accept":"application/vnd.github+json"}; var sha;
  var g=await fetch(api+"?ref="+encodeURIComponent(b),{headers:hd}); if(g.ok) sha=(await g.json()).sha;
  var res=await fetch(api,{method:"PUT",headers:hd,body:JSON.stringify({message:msg,content:contentB64,branch:b,sha:sha})});
  if(!res.ok) throw new Error("GitHub said "+res.status+" for "+path);
}
async function publishGitHub(o,r,b,t){
  if(!o||!r||!b||!t){ toast("Fill in owner, repository, branch and token."); return; }
  try{ status("Publishing to GitHub…");
    for(var m of pending()){ await ghPut(o,r,b,t,m.path,await b64(await idbGet(m.path)),"Upload media for "+S.slug); }
    var site=siteJson(); var json=new TextEncoder().encode(JSON.stringify(site,null,1)); var s=""; json.forEach(function(c){s+=String.fromCharCode(c);});
    await ghPut(o,r,b,t,"data/sites/"+S.slug+".json",btoa(s),"Publish website changes for "+S.slug);
    await afterPublish(site);
  }catch(e){ status("Publish failed"); toast(e.message); }
}
// minimal ZIP writer (stored, no compression)
var CRC=(function(){ var t=[]; for(var n=0;n<256;n++){ var c=n; for(var k=0;k<8;k++) c=c&1?0xEDB88320^(c>>>1):c>>>1; t[n]=c>>>0; } return t; })();
function crc32(u){ var c=0xFFFFFFFF; for(var i=0;i<u.length;i++) c=CRC[(c^u[i])&0xFF]^(c>>>8); return (c^0xFFFFFFFF)>>>0; }
function zip(files){ var parts=[], cent=[], off=0, enc=new TextEncoder();
  files.forEach(function(f){ var name=enc.encode(f.name), d=f.data, crc=crc32(d), lh=new DataView(new ArrayBuffer(30));
    lh.setUint32(0,0x04034b50,true); lh.setUint16(4,20,true); lh.setUint32(14,crc,true); lh.setUint32(18,d.length,true); lh.setUint32(22,d.length,true); lh.setUint16(26,name.length,true);
    parts.push(new Uint8Array(lh.buffer),name,d);
    var ch=new DataView(new ArrayBuffer(46)); ch.setUint32(0,0x02014b50,true); ch.setUint16(4,20,true); ch.setUint16(6,20,true); ch.setUint32(16,crc,true); ch.setUint32(20,d.length,true); ch.setUint32(24,d.length,true); ch.setUint16(28,name.length,true); ch.setUint32(42,off,true);
    cent.push(new Uint8Array(ch.buffer),name); off+=30+name.length+d.length; });
  var size=cent.reduce(function(a,b){return a+b.length;},0), end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true); end.setUint16(8,files.length,true); end.setUint16(10,files.length,true); end.setUint32(12,size,true); end.setUint32(16,off,true);
  return new Blob(parts.concat(cent,[new Uint8Array(end.buffer)]),{type:"application/zip"}); }
async function exportZip(){
  var files=[], site=siteJson();
  files.push({name:"data/sites/"+S.slug+".json",data:new TextEncoder().encode(JSON.stringify(site,null,1))});
  for(var m of pending()){ var bl=await idbGet(m.path); if(bl) files.push({name:m.path,data:new Uint8Array(await bl.arrayBuffer())}); }
  files.push({name:"HOW-TO-PUBLISH.txt",data:new TextEncoder().encode("Upload these files into the website repository, keeping the same folders, and commit. data/sites/"+S.slug+".json holds the text, theme, section and menu changes; media/ holds new images and videos.\n")});
  var a=document.createElement("a"); a.href=URL.createObjectURL(zip(files)); a.download="publish-"+S.slug+"-"+new Date().toISOString().slice(0,10)+".zip"; a.click();
  toast("Package downloaded. Upload it to the website repository to go live.");
}

// ---------- wiring ----------
document.addEventListener("DOMContentLoaded",function(){
  $("#login-form").addEventListener("submit",login);
  var qs=new URLSearchParams(location.search); var c=qs.get("c"); if(c&&SLUG_RE.test(c)) $("#lg-slug").value=c;
  $$(".tabs [data-tab]").forEach(function(b){ b.addEventListener("click",function(){ switchTab(b.getAttribute("data-tab")); }); });
  $$(".devices button").forEach(function(b){ b.addEventListener("click",function(){ $$(".devices button").forEach(function(x){x.classList.toggle("on",x===b);}); var w=+b.getAttribute("data-w"); $("#frame-wrap").style.width=w?w+"px":"100%"; }); });
  $("#btn-logout").addEventListener("click",logout);
  $("#btn-publish").addEventListener("click",function(){ switchTab("publish"); });
  $("#btn-view").addEventListener("click",function(){ window.open(ROOT+(S.page&&S.page.path?S.page.path+"/":"")+"index.html?c="+encodeURIComponent(S.slug),"_blank","noopener"); });
  var ss=JSON.parse(sessionStorage.getItem("adm")||"null"); if(ss&&SLUG_RE.test(ss.slug)&&Date.now()-ss.at<8*3600e3) start(ss.slug,ss.token);
});
})();
