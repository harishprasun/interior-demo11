/*! Visual editor bridge. Loaded only inside the dashboard preview (?edit=1, same origin). */
(function(){
  "use strict";
  if(window.parent===window) return;
  try{ if(window.parent.location.origin!==location.origin) return; }catch(e){ return; }
  var d=document.documentElement; d.classList.add("editing");
  var P=window.parent, ORIGIN=location.origin, blobs={}, selected=null;
  var css=document.createElement("style");
  css.textContent=
   "html.editing [data-e],html.editing [data-e-img],html.editing [data-e-link],html.editing [data-e-list]{outline:1px dashed transparent;outline-offset:3px;cursor:pointer;transition:outline-color .15s}"+
   "html.editing [data-e]:hover,html.editing [data-e-img]:hover,html.editing [data-e-link]:hover,html.editing [data-e-list]:hover{outline-color:#3b82f6}"+
   "html.editing .ed-sel{outline:2px solid #3b82f6!important;outline-offset:3px}"+
   "html.editing [data-e][contenteditable]{cursor:text;outline:2px solid #22c55e!important}"+
   "html.editing [data-section]{position:relative}"+
   "html.editing [data-section]:hover{box-shadow:inset 0 0 0 2px rgba(59,130,246,.55)}"+
   "html.editing [data-section]:hover::before{content:attr(data-ed-label);position:absolute;top:0;left:0;z-index:50;background:#3b82f6;color:#fff;font:600 11px/1 system-ui;padding:6px 8px;border-radius:0 0 6px 0;letter-spacing:.04em;text-transform:uppercase}"+
   "html.editing .hidden-by-admin{display:block!important;opacity:.35;filter:grayscale(1)}"+
   "html.editing .hidden-by-admin::after{content:'Hidden from visitors';position:absolute;inset:0;display:grid;place-items:center;font:700 14px system-ui;color:#111;background:repeating-linear-gradient(45deg,rgba(255,255,255,.6) 0 10px,rgba(255,255,255,.3) 10px 20px);z-index:40}"+
   "html.editing .shield::after{display:none}html.editing .action-bar{pointer-events:none;opacity:.6}";
  document.head.appendChild(css);
  function label(k){ var p=k.split("."); var s=p[p.length-1]; return s.replace(/-/g," "); }
  function sections(){ return Array.prototype.map.call(document.querySelectorAll("[data-section]"),function(s){ var k=s.getAttribute("data-section"); s.setAttribute("data-ed-label",label(k)); return {key:k,label:label(k),hidden:s.classList.contains("hidden-by-admin")}; }); }
  function secOf(el){ var s=el.closest("[data-section]"); return s? s.getAttribute("data-section") : "global"; }
  function send(m){ P.postMessage(m,ORIGIN); }
  function imgInfo(el){
    var r={}; if(el.tagName==="PICTURE"){ var s=el.querySelectorAll("source"), i=el.querySelector("img"); r.d=s[0]&&s[0].srcset; r.t=s[1]&&s[1].srcset; r.m=i&&i.currentSrc||i.src; r.alt=i&&i.alt; }
    else { var im=el.querySelector("img"); r.m=im&&im.src; r.alt=im&&im.alt; r.avatar=true; }
    return r;
  }
  function deselect(){ if(selected){ selected.classList.remove("ed-sel"); if(selected.isContentEditable){ selected.removeAttribute("contenteditable"); } selected=null; } }
  document.addEventListener("click",function(e){
    var el=e.target.closest("[data-e],[data-e-img],[data-e-link],[data-e-list]");
    var a=e.target.closest("a[href]");
    if(a||el||e.target.closest("button,summary")) e.preventDefault();
    if(!el) { deselect(); send({type:"deselect"}); return; }
    // innermost editable wins; a text label inside a link edits the text
    if(selected===el && el.isContentEditable) return;
    deselect(); selected=el; el.classList.add("ed-sel");
    var sec=secOf(el);
    if(el.hasAttribute("data-e")){
      var key=el.getAttribute("data-e"); var before=el.textContent;
      el.setAttribute("contenteditable","plaintext-only"); if(el.contentEditable!=="plaintext-only") el.setAttribute("contenteditable","true");
      el.focus();
      el.oninput=function(){ send({type:"input",key:key,value:el.textContent,section:sec}); };
      el.onblur=function(){ var v=el.textContent; if(v!==before) send({type:"commit",kind:"content",key:key,before:before,after:v,section:sec}); el.removeAttribute("contenteditable"); };
      el.onkeydown=function(ev){ if(ev.key==="Enter"&&!/^(P|BLOCKQUOTE|DIV)$/.test(el.tagName)){ ev.preventDefault(); el.blur(); } if(ev.key==="Escape"){ el.textContent=before; el.blur(); } };
      send({type:"select",kind:"text",key:key,value:before,section:sec,tag:el.tagName.toLowerCase()});
    } else if(el.hasAttribute("data-e-img")){
      send({type:"select",kind:"image",key:el.getAttribute("data-e-img"),value:imgInfo(el),section:sec});
    } else if(el.hasAttribute("data-e-list")){
      send({type:"select",kind:"list",key:el.getAttribute("data-e-list"),value:Array.prototype.map.call(el.querySelectorAll("li"),function(li){return li.textContent;}),section:sec});
    } else {
      var isVid=el.hasAttribute("data-yt");
      send({type:"select",kind:isVid?"video":"link",key:el.getAttribute("data-e-link"),value:isVid?el.getAttribute("data-yt"):el.getAttribute("href"),section:sec});
    }
  },true);
  document.addEventListener("submit",function(e){ e.preventDefault(); },true);
  window.addEventListener("message",function(e){
    if(e.origin!==ORIGIN||e.source!==P) return; var m=e.data||{};
    if(m.type==="apply"){
      blobs=m.blobs||{};
      var T=window.Tenant.build(window.Tenant.data.row,m.draft); T.images={}; window.Tenant.apply(T);
      Object.keys(m.draft.images||{}).forEach(function(k){
        var v=m.draft.images[k], r={}; ["d","t","m"].forEach(function(x){ if(v[x]) r[x]=blobs[v[x]]||v[x]; }); r.alt=v.alt;
        document.querySelectorAll('[data-e-img="'+CSS.escape(k)+'"]').forEach(function(el){
          if(el.tagName==="PICTURE"){ var s=el.querySelectorAll("source"), i=el.querySelector("img"); if(r.d&&s[0]) s[0].srcset=src(r.d); if(r.t&&s[1]) s[1].srcset=src(r.t); if(r.m&&i) i.src=src(r.m); if(r.alt&&i) i.alt=r.alt; }
          else if(r.m){ el.textContent=""; var im=document.createElement("img"); im.src=src(r.m); im.alt=r.alt||""; el.appendChild(im); }
        });
      });
      send({type:"sections",list:sections()});
    }
    if(m.type==="scrollTo"){ var s=document.querySelector('[data-section="'+CSS.escape(m.section)+'"]'); if(s) s.scrollIntoView({behavior:"smooth",block:"start"}); }
  });
  function src(v){ if(/^blob:/.test(v)&&v.indexOf("blob:"+ORIGIN)===0) return v; if(/^(media|assets)\//.test(v)) return window.Tenant.root+v; return v; }
  send({type:"ready",page:d.getAttribute("data-page"),title:document.title,sections:sections(),slug:window.Tenant.slug});
})();
