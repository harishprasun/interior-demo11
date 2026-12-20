/*! Header, mega menu and mobile drawer */
(function(){
  "use strict";
  var header=document.querySelector(".site-header");
  var onScroll=function(){ if(header) header.classList.toggle("scrolled",window.scrollY>10); };
  window.addEventListener("scroll",onScroll,{passive:true}); onScroll();
  // ----- desktop mega / dropdowns -----
  var triggers=Array.prototype.slice.call(document.querySelectorAll(".primary-nav button.top"));
  function panelOf(btn){ return document.getElementById(btn.getAttribute("aria-controls")); }
  function closeAll(except){ triggers.forEach(function(b){ if(b!==except){ b.setAttribute("aria-expanded","false"); var p=panelOf(b); if(p) p.classList.remove("open"); } }); }
  function open(btn){ closeAll(btn); btn.setAttribute("aria-expanded","true"); var p=panelOf(btn); if(p) p.classList.add("open"); }
  var hoverTimer;
  var canHover=window.matchMedia("(hover:hover) and (pointer:fine)").matches;
  triggers.forEach(function(btn){
    var li=btn.parentElement, p=panelOf(btn);
    btn.addEventListener("click",function(e){ e.stopPropagation(); btn.getAttribute("aria-expanded")==="true"? closeAll() : open(btn); });
    btn.addEventListener("keydown",function(e){ if(e.key==="ArrowDown"){ e.preventDefault(); open(btn); var f=p&&p.querySelector("a"); if(f) f.focus(); } });
    if(canHover){
      li.addEventListener("mouseenter",function(){ clearTimeout(hoverTimer); open(btn); });
      li.addEventListener("mouseleave",function(){ hoverTimer=setTimeout(function(){ closeAll(); },180); });
    }
    if(p){
      p.addEventListener("keydown",function(e){
        var links=Array.prototype.slice.call(p.querySelectorAll("a")); var i=links.indexOf(document.activeElement);
        if(e.key==="ArrowDown"||e.key==="ArrowRight"){ e.preventDefault(); links[(i+1)%links.length].focus(); }
        if(e.key==="ArrowUp"||e.key==="ArrowLeft"){ e.preventDefault(); links[(i-1+links.length)%links.length].focus(); }
      });
      p.addEventListener("focusout",function(e){ if(!li.contains(e.relatedTarget)) { btn.setAttribute("aria-expanded","false"); p.classList.remove("open"); } });
    }
  });
  document.addEventListener("click",function(e){ if(!e.target.closest(".primary-nav")) closeAll(); });
  document.addEventListener("keydown",function(e){ if(e.key==="Escape"){ var openBtn=triggers.find(function(b){return b.getAttribute("aria-expanded")==="true";}); closeAll(); if(openBtn) openBtn.focus(); closeDrawer(); } });
  // ----- mobile drawer -----
  var drawer=document.getElementById("drawer"), burger=document.querySelector(".burger"), scrollY=0, lastFocus=null;
  function openDrawer(){
    if(!drawer) return; lastFocus=document.activeElement; scrollY=window.scrollY;
    document.body.style.position="fixed"; document.body.style.top=(-scrollY)+"px"; document.body.style.left="0"; document.body.style.right="0";
    document.body.classList.add("no-scroll"); drawer.classList.add("open"); drawer.setAttribute("aria-hidden","false"); burger.setAttribute("aria-expanded","true");
    setTimeout(function(){ var c=drawer.querySelector(".drawer-close"); if(c) c.focus({preventScroll:true}); },50);
  }
  function closeDrawer(){
    if(!drawer||!drawer.classList.contains("open")) return;
    drawer.classList.remove("open"); drawer.setAttribute("aria-hidden","true"); burger.setAttribute("aria-expanded","false");
    document.body.classList.remove("no-scroll"); document.body.style.position=""; document.body.style.top=""; document.body.style.left=""; document.body.style.right="";
    window.scrollTo({top:scrollY,left:0,behavior:"instant"}); if(lastFocus) lastFocus.focus({preventScroll:true});
  }
  window.__closeDrawer=closeDrawer;
  if(burger) burger.addEventListener("click",openDrawer);
  if(drawer){
    drawer.querySelectorAll("[data-close]").forEach(function(el){ el.addEventListener("click",closeDrawer); });
    drawer.querySelectorAll(".m-acc").forEach(function(b){
      b.addEventListener("click",function(){ var ex=b.getAttribute("aria-expanded")==="true"; b.setAttribute("aria-expanded",String(!ex)); var s=document.getElementById(b.getAttribute("aria-controls")); if(s) s.classList.toggle("open",!ex); });
    });
    drawer.querySelectorAll("a").forEach(function(a){ a.addEventListener("click",function(){ closeDrawer(); }); });
    drawer.addEventListener("keydown",function(e){ // focus trap
      if(e.key!=="Tab") return; var f=Array.prototype.slice.call(drawer.querySelectorAll("a[href],button")).filter(function(x){return x.offsetParent!==null;});
      if(!f.length) return; var first=f[0], last=f[f.length-1];
      if(e.shiftKey&&document.activeElement===first){ e.preventDefault(); last.focus(); } else if(!e.shiftKey&&document.activeElement===last){ e.preventDefault(); first.focus(); }
    });
    window.addEventListener("resize",function(){ if(window.innerWidth>=1280) closeDrawer(); });
  }
})();
