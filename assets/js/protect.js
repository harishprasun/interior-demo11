/*! Copy-deterrence and host lock. Runs before the page renders. */
(function(){
  "use strict";
  var C=window.SITE_CONFIG||{}; var d=document.documentElement;
  var qs=new URLSearchParams(location.search);
  var editing=qs.get("edit")==="1";
  function hostOK(){
    if(location.protocol==="file:") return !!C.allowFileProtocol;
    var h=location.hostname.toLowerCase();
    return (C.allowedHosts||[]).some(function(p){p=String(p).toLowerCase();return p.indexOf("*.")===0? (h===p.slice(2)||h.slice(-(p.length-1))===p.slice(1)) : h===p;});
  }
  var ok=hostOK();
  // Refuse to render inside someone else's frame (clickjacking / framing clones)
  var framedByOther=false;
  try{ if(window.top!==window.self){ framedByOther = window.top.location.origin!==location.origin; } }catch(e){ framedByOther=true; }
  if(framedByOther) ok=false;
  window.__SITE_OK=ok;
  if(!ok){
    document.addEventListener("DOMContentLoaded",function(){
      document.body.innerHTML="";
      var s=document.createElement("div"); s.className="lock-screen";
      s.innerHTML="<div><h1 style='color:#fff;font-family:Georgia,serif'>Unlicensed copy</h1><p>This website design is licensed for its original address only.</p></div>";
      document.body.appendChild(s); d.classList.remove("lock-pending");
      document.querySelectorAll("link[rel=stylesheet]").forEach(function(l){l.disabled=true;});
    });
    return;
  }
  if(editing) return; // dashboard editor needs normal browser behaviour
  // Deterrents (they slow casual copying; nothing displayed in a browser can be made 100% copy-proof)
  var block=function(e){e.preventDefault();return false;};
  document.addEventListener("contextmenu",function(e){ if(!e.target.closest("input,textarea")) block(e); });
  document.addEventListener("dragstart",function(e){ if(e.target.tagName==="IMG"||e.target.closest("picture,video")) block(e); });
  document.addEventListener("keydown",function(e){
    var k=(e.key||"").toLowerCase(); var mod=e.ctrlKey||e.metaKey;
    if(k==="f12"||(mod&&(k==="s"||k==="u"||k==="p"))||(mod&&e.shiftKey&&(k==="i"||k==="j"||k==="c"))||(e.metaKey&&e.altKey&&(k==="i"||k==="u"||k==="j"))) block(e);
  });
  document.addEventListener("copy",function(e){
    var sel=String(window.getSelection()||""); if(sel.length<40||!e.clipboardData) return;
    e.clipboardData.setData("text/plain",sel.slice(0,200)+"\n\nSource: "+location.href); e.preventDefault();
  });
  try{ console.log("%cStop.","font:700 32px sans-serif;color:#c8642a"); console.log("%cThis site's content, design and media are protected. Changes made here affect only your own screen and are never saved.","font:14px sans-serif"); }catch(e){}
})();
