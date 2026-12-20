/*! Category filters and an accessible lightbox (no libraries) */
(function(){
  "use strict";
  document.querySelectorAll(".tabs").forEach(function(tabs){
    var grid=tabs.parentElement.querySelector("[data-gallery]"); if(!grid) return;
    tabs.addEventListener("click",function(e){
      var b=e.target.closest("[data-filter]"); if(!b) return; var f=b.getAttribute("data-filter");
      tabs.querySelectorAll("[data-filter]").forEach(function(x){ x.setAttribute("aria-pressed",String(x===b)); }); grid.classList.toggle("nowide",f!=="all");
      grid.querySelectorAll(".g-item").forEach(function(it){ it.hidden = f!=="all" && (" "+it.getAttribute("data-cat")+" ").indexOf(" "+f+" ")<0; });
    });
  });
  var lb=document.getElementById("lightbox"); if(!lb) return;
  var img=lb.querySelector("img"), cap=lb.querySelector("figcaption"), list=[], idx=0, opener=null;
  function show(i){ idx=(i+list.length)%list.length; var it=list[idx]; img.src=it.getAttribute("data-full"); var a=it.querySelector("img"); img.alt=a?a.alt:""; cap.textContent=img.alt; }
  function open(it){
    var grid=it.closest("[data-gallery]"); list=Array.prototype.slice.call((grid||document).querySelectorAll("[data-full]")).filter(function(x){return !x.hidden;});
    opener=it; show(list.indexOf(it)); lb.classList.add("open"); document.body.classList.add("no-scroll"); lb.querySelector(".lb-close").focus();
  }
  function close(){ lb.classList.remove("open"); document.body.classList.remove("no-scroll"); if(opener) opener.focus(); }
  document.addEventListener("click",function(e){ var it=e.target.closest("[data-full]"); if(it && !document.documentElement.classList.contains("editing")){ e.preventDefault(); open(it); } });
  lb.querySelector(".lb-close").addEventListener("click",close);
  lb.querySelector(".lb-prev").addEventListener("click",function(){ show(idx-1); });
  lb.querySelector(".lb-next").addEventListener("click",function(){ show(idx+1); });
  lb.addEventListener("click",function(e){ if(e.target===lb) close(); });
  document.addEventListener("keydown",function(e){ if(!lb.classList.contains("open")) return;
    if(e.key==="Escape") close(); if(e.key==="ArrowLeft") show(idx-1); if(e.key==="ArrowRight") show(idx+1);
    if(e.key==="Tab"){ var f=Array.prototype.slice.call(lb.querySelectorAll("button")); var i=f.indexOf(document.activeElement); e.preventDefault(); f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus(); } });
  var sx=0; lb.addEventListener("touchstart",function(e){ sx=e.touches[0].clientX; },{passive:true});
  lb.addEventListener("touchend",function(e){ var dx=e.changedTouches[0].clientX-sx; if(Math.abs(dx)>50) show(idx+(dx<0?1:-1)); });
})();
