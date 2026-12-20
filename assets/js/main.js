/*! Video facades, maps, WhatsApp enquiry form, hero video */
(function(){
  "use strict";
  var C=window.SITE_CONFIG;
  function biz(){ return (window.Tenant&&window.Tenant.data.business)||C.business; }
  // YouTube facade: loads the player only when pressed (privacy-enhanced domain)
  document.addEventListener("click",function(e){
    var btn=e.target.closest(".reel-play"); if(!btn||document.documentElement.classList.contains("editing")) return;
    var box=btn.closest("[data-yt]"); var id=box&&box.getAttribute("data-yt"); if(!id||!/^[A-Za-z0-9_-]{11}$/.test(id)) return;
    var f=document.createElement("iframe"); f.src="https://www.youtube-nocookie.com/embed/"+id+"?autoplay=1&rel=0&modestbranding=1&playsinline=1";
    f.title="Video"; f.allow="autoplay; encrypted-media; picture-in-picture"; f.allowFullscreen=true; f.setAttribute("referrerpolicy","strict-origin-when-cross-origin");
    box.textContent=""; box.appendChild(f);
  });
  function maps(){
    var b=biz(); var q=String(b.maps_query||b.address||b.city).slice(0,200);
    document.querySelectorAll("[data-map]").forEach(function(m){
      if(m.querySelector("iframe")) return;
      var f=document.createElement("iframe"); f.src="https://www.google.com/maps?q="+encodeURIComponent(q)+"&output=embed";
      f.title="Map showing "+b.name; f.setAttribute("referrerpolicy","no-referrer-when-downgrade");
      m.appendChild(f); f.addEventListener("load",function(){ var l=m.querySelector(".map-load"); if(l) l.remove(); });
    });
  }
  function heroVideo(){
    var b=biz(); var holder=document.querySelector("[data-hero-media]"); if(!holder) return;
    var mob=window.matchMedia("(max-width:767px)").matches; var src=mob? (b.hero_video_mobile||b.hero_video_desktop) : b.hero_video_desktop;
    if(!src||!/^media\/[a-z0-9-]+\/[A-Za-z0-9._-]+\.(mp4|webm)$/.test(src)) return;
    if(window.matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    var v=document.createElement("video"); v.muted=true; v.loop=true; v.autoplay=true; v.playsInline=true; v.setAttribute("playsinline",""); v.preload="metadata";
    v.src=(window.Tenant?window.Tenant.root:"")+src; v.setAttribute("controlslist","nodownload"); v.disablePictureInPicture=true;
    v.addEventListener("canplay",function(){ holder.appendChild(v); var p=holder.querySelector("picture"); if(p) p.style.opacity="0"; },{once:true});
  }
  document.addEventListener("tenant:applied",function(){ setTimeout(maps,300); heroVideo(); });
  if(location.protocol==="file:") window.addEventListener("load",function(){ setTimeout(maps,300); });
  // Enquiry form -> WhatsApp (and optional free form service)
  document.querySelectorAll("[data-wa-form]").forEach(function(form){
    form.addEventListener("submit",function(e){
      e.preventDefault(); var msg=form.querySelector(".form-msg"); var fd=new FormData(form);
      var name=String(fd.get("name")||"").trim(), phone=String(fd.get("phone")||"").trim();
      msg.classList.remove("err");
      if(name.length<2||!/^[0-9+ -]{8,16}$/.test(phone)){ msg.textContent="Please enter your name and a valid phone number."; msg.classList.add("show","err"); return; }
      var b=biz(); var wa=String(b.whatsapp||"").replace(/[^0-9]/g,"");
      var lines=["Hello "+b.name+", I'd like a consultation.","Name: "+name,"Phone: "+phone];
      if(fd.get("service")) lines.push("Service: "+fd.get("service")); if(fd.get("date")) lines.push("Preferred date: "+fd.get("date"));
      if(fd.get("location")) lines.push("Location: "+fd.get("location")); if(fd.get("message")) lines.push("Details: "+String(fd.get("message")).slice(0,800));
      if(C.formEndpoint && /^https:\/\/formspree\.io\//.test(C.formEndpoint)){ fetch(C.formEndpoint,{method:"POST",body:fd,headers:{Accept:"application/json"}}).catch(function(){}); }
      window.open("https://wa.me/"+wa+"?text="+encodeURIComponent(lines.join("\n")),"_blank","noopener");
      msg.textContent="WhatsApp is opening with your message. Press send to reach us."; msg.classList.add("show");
    });
  });
  // date field: no past dates
  document.querySelectorAll('input[type="date"]').forEach(function(i){ i.min=new Date().toISOString().slice(0,10); });
})();
