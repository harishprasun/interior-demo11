/*! Multi-customer engine: picks the customer from ?c=<slug>, loads their row from
 *  data/customers.xlsx and their published edits from data/sites/<slug>.json, then applies them. */
(function(){
  "use strict";
  var C=window.SITE_CONFIG, d=document.documentElement;
  var ROOT=d.getAttribute("data-root")||"";
  var SLUG_RE=/^[a-z0-9][a-z0-9-]{1,48}$/;
  var qs=new URLSearchParams(location.search);
  var EDIT=qs.get("edit")==="1";
  if(window.__SITE_OK===false) return;
  if(d.hasAttribute("data-404")) ROOT=computeRoot404();
  function computeRoot404(){ // GitHub Pages serves 404.html for any path: find the site root from the script URL
    var s=document.querySelector('script[src*="assets/js/tenant.js"]'); if(!s) return "/";
    return s.src.replace(/assets\/js\/tenant\.js.*$/,"");
  }
  // ---------- helpers ----------
  function safeText(v,max){ return String(v==null?"":v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,"").slice(0,max||2000); }
  function digits(v){ return String(v||"").replace(/[^0-9+]/g,"").slice(0,16); }
  function safeUrl(v,allowRel){
    v=String(v||"").trim(); if(!v) return "";
    if(allowRel && /^(media|assets)\/[A-Za-z0-9._\/-]+$/.test(v) && v.indexOf("..")<0) return ROOT+v;
    try{ var u=new URL(v); return (u.protocol==="https:"||u.protocol==="http:")? u.href : ""; }catch(e){ return ""; }
  }
  function safeMedia(v){ v=String(v||""); return (/^(media\/[a-z0-9-]+|assets\/images)\/[A-Za-z0-9._-]+\.(webp|jpe?g|png|avif|mp4|webm)$/i.test(v))? ROOT+v : ""; }
  function color(v,fb){ return /^#[0-9a-fA-F]{3,8}$/.test(String(v||"").trim())? String(v).trim() : fb; }
  function font(v,fb){ v=String(v||"").trim(); return /^[A-Za-z0-9 ]{2,40}$/.test(v)? v : fb; }
  function yes(v){ return /^(y|yes|true|1|on|show)$/i.test(String(v||"").trim()); }
  function $all(s,r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); }
  function reveal(){ d.classList.remove("lock-pending"); }
  function stop(title,msg){
    document.title=title;
    var main=document.getElementById("main")||document.body;
    main.innerHTML=""; var s=document.createElement("section"); s.className="page-hero plain";
    var w=document.createElement("div"); w.className="wrap"; var h=document.createElement("h1"); h.textContent=title; var p=document.createElement("p"); p.className="lead"; p.textContent=msg;
    w.appendChild(h); w.appendChild(p); s.appendChild(w); main.appendChild(s); reveal();
  }
  // ---------- resolve slug ----------
  var asked=qs.get("c"); var slug=asked||"";
  try{ if(!slug) slug=sessionStorage.getItem("tenant")||""; }catch(e){}
  slug=String(slug).toLowerCase();
  if(slug && !SLUG_RE.test(slug)){ stop("Demo link not valid","Please check the link you were sent."); return; }
  if(!slug) slug=C.defaultTenant;
  var DEFAULT_NAME=C.business.name, DEFAULT_CITY=C.business.city;

  function load(){
    if(location.protocol==="file:") return Promise.resolve({row:null,site:null});
    var wb=fetch(ROOT+C.customersWorkbook,{cache:"no-cache"}).then(function(r){ if(!r.ok) throw 0; return r.arrayBuffer(); })
      .then(function(b){ return window.XLSXLite.readWorkbook(b,C.customersSheet); })
      .then(function(rows){ return rows.find(function(r){ return String(r.slug||"").toLowerCase()===slug; })||null; })
      .catch(function(){ return undefined; });
    return wb.then(function(row){
      if(!row) return {row:row,site:null};
      return fetch(ROOT+"data/sites/"+slug+".json",{cache:"no-cache"}).then(function(r){ return r.ok? r.json() : null; }).catch(function(){ return null; }).then(function(site){ return {row:row,site:site}; });
    });
  }

  function build(row,site){
    var b=Object.assign({},C.business), t=Object.assign({},C.theme);
    if(row){
      Object.keys(b).forEach(function(k){ if(row[k]!=null && row[k]!=="") b[k]=row[k]; });
      ["business_name:name"].forEach(function(m){ m=m.split(":"); if(row[m[0]]) b[m[1]]=row[m[0]]; });
      var tm={primary_color:"primary",accent_color:"accent",ink_color:"ink",background_color:"bg",sand_color:"sand",dark_color:"dark",font_heading:"font_heading",font_body:"font_body"};
      Object.keys(tm).forEach(function(k){ if(row[k]) t[tm[k]]=row[k]; });
    }
    site=site||{};
    Object.assign(b,site.business||{}); Object.assign(t,site.theme||{});
    var menu=(site.menu&&site.menu.length)? site.menu : (row&&row.visible_pages&&!/^all$/i.test(row.visible_pages)? row.visible_pages.split(/[,\n]/).map(function(s){return s.trim();}).filter(Boolean) : null);
    var hidden=Object.assign({},site.sections||{});
    if(row&&row.hidden_sections) row.hidden_sections.split(/[,\n]/).forEach(function(s){ s=s.trim(); if(s && !(s in (site.sections||{}))) hidden[s]=false; });
    var stats={}; if(row) Object.keys(row).forEach(function(k){ if(/^stat_\d_(value|label)$/.test(k)&&row[k]) stats[k]=row[k]; });
    return {slug:slug,row:row,business:b,theme:t,menu:menu,sections:hidden,content:site.content||{},images:site.images||{},links:site.links||{},lists:site.lists||{},stats:stats,
            plan:{images:+(row&&row.plan_images)||C.plan.images,videos:+(row&&row.plan_videos)||C.plan.videos,storage_mb:+(row&&row.plan_storage_mb)||C.plan.storage_mb},media:site.media||[],history:site.history||{}};
  }

  function applyTheme(t){
    var s=d.style;
    s.setProperty("--c-primary",color(t.primary,"#c8642a")); s.setProperty("--c-accent",color(t.accent,"#b08d57"));
    s.setProperty("--c-ink",color(t.ink,"#1e1b18")); s.setProperty("--c-bg",color(t.bg,"#faf7f2"));
    s.setProperty("--c-sand",color(t.sand,"#f1ebe2")); s.setProperty("--c-dark",color(t.dark,"#1b1915"));
    var fh=font(t.font_heading,"Playfair Display"), fb=font(t.font_body,"Poppins");
    s.setProperty("--f-head",'"'+fh+'",Georgia,serif'); s.setProperty("--f-body",'"'+fb+'",system-ui,sans-serif');
    var link=document.getElementById("font-link");
    if(link){ var fam=[fh,fb].filter(function(v,i,a){return a.indexOf(v)===i;}).map(function(f){return "family="+f.replace(/ /g,"+")+":wght@400;500;600;700";}).join("&");
      var href="https://fonts.googleapis.com/css2?"+fam+"&display=swap"; if(link.href!==href) link.href=href; }
  }

  function replaceDefaults(b){
    if(b.name===DEFAULT_NAME && b.city===DEFAULT_CITY) return;
    var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,null), n, list=[];
    while((n=w.nextNode())) if(n.nodeValue.indexOf(DEFAULT_NAME)>-1||n.nodeValue.indexOf(DEFAULT_CITY)>-1) list.push(n);
    list.forEach(function(n){ n.nodeValue=n.nodeValue.split(DEFAULT_NAME).join(b.name).split(DEFAULT_CITY).join(b.city); });
    document.title=document.title.split(DEFAULT_NAME).join(b.name).split(DEFAULT_CITY).join(b.city);
    $all('meta[name="description"],meta[property^="og:"],meta[name^="twitter:"]').forEach(function(m){ m.content=m.content.split(DEFAULT_NAME).join(b.name).split(DEFAULT_CITY).join(b.city); });
  }

  function apply(T){
    var b=T.business;
    applyTheme(T.theme);
    replaceDefaults(b);
    var phone=digits(b.phone), wa=digits(b.whatsapp).replace("+","");
    var bind={name:b.name,tagline:b.tagline,phone:b.phone,email:b.email,address:b.address,city:b.city,hours:b.hours,owner:b.owner,year:String(new Date().getFullYear()),city_tag:"Interior Studio · "+b.city};
    $all("[data-bind]").forEach(function(el){ var k=el.getAttribute("data-bind"); if(k in bind) el.textContent=safeText(bind[k],300); });
    $all('[data-bind-list="areas"]').forEach(function(ul){ ul.textContent=""; String(b.areas||"").split(",").map(function(s){return s.trim();}).filter(Boolean).slice(0,40).forEach(function(a){ var li=document.createElement("li"); li.textContent=safeText(a,60); ul.appendChild(li); }); });
    var waText=encodeURIComponent("Hello "+b.name+", I would like to discuss an interior project.");
    var links={tel:phone?"tel:"+phone:"",mailto:/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(b.email||"")?"mailto:"+b.email:"",wa:wa?"https://wa.me/"+wa+"?text="+waText:"",maps:safeUrl(b.maps_url),
      facebook:safeUrl(b.facebook),instagram:safeUrl(b.instagram),youtube:safeUrl(b.youtube),pinterest:safeUrl(b.pinterest),linkedin:safeUrl(b.linkedin)};
    $all("[data-link]").forEach(function(a){ var k=a.getAttribute("data-link"); var v=links[k]; if(v){ a.href=v; a.hidden=false; } else if(k in links){ if(a.closest(".social")) a.hidden=true; else a.removeAttribute("href"); } });
    $all("[data-stat]").forEach(function(el){ var v=T.stats[el.getAttribute("data-stat")]; if(v) el.textContent=safeText(v,40); });
    // dashboard content
    Object.keys(T.content).forEach(function(k){ $all('[data-e="'+CSS.escape(k)+'"]').forEach(function(el){ el.textContent=safeText(T.content[k],5000); }); });
    Object.keys(T.lists).forEach(function(k){ $all('[data-e-list="'+CSS.escape(k)+'"]').forEach(function(ul){ ul.textContent=""; (T.lists[k]||[]).slice(0,30).forEach(function(x){ var li=document.createElement("li"); li.textContent=safeText(x,200); ul.appendChild(li); }); }); });
    Object.keys(T.images).forEach(function(k){ setImage(k,T.images[k]); });
    Object.keys(T.links).forEach(function(k){ var v=T.links[k]; $all('[data-e-link="'+CSS.escape(k)+'"]').forEach(function(el){
      if(el.hasAttribute("data-yt")){ var id=String(v||"").match(/^[A-Za-z0-9_-]{11}$/)? v : (String(v).match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{11})/)||[])[1]; if(id) el.setAttribute("data-yt",id); }
      else { var u=safeUrl(v,true)||(/^[a-z0-9-]+(\/[a-z0-9-]+)?\/index\.html(#[a-z0-9-]+)?$/.test(v)?ROOT+v:""); if(u) el.href=u; } }); });
    if(b.showreel_youtube_id && /^[A-Za-z0-9_-]{11}$/.test(b.showreel_youtube_id)) $all("[data-yt]").forEach(function(el){ if(!T.links[el.getAttribute("data-e-link")]) el.setAttribute("data-yt",b.showreel_youtube_id); });
    // sections
    $all("[data-section]").forEach(function(s){ var k=s.getAttribute("data-section"); s.classList.toggle("hidden-by-admin",T.sections[k]===false); });
    // demo menu control
    if(T.menu){
      var allow=function(id){ if(id==="home"||T.menu.indexOf(id)>-1) return true;
        var g=id.split("/")[0]; if(g!==id && T.menu.indexOf(g)>-1 && !T.menu.some(function(m){return m.indexOf(g+"/")===0;})) return true;
        return T.menu.some(function(m){ return m.slice(-2)==="/*" && id.indexOf(m.slice(0,-1))===0; }); };
      $all("li[data-page]").forEach(function(li){ li.hidden=!allow(li.getAttribute("data-page")); });
    } else $all("li[data-page]").forEach(function(li){ li.hidden=false; });
    // JSON-LD
    var ld=document.getElementById("ld-business");
    if(ld){ try{ var j=JSON.parse(ld.textContent); j.name=b.name; j.description=b.tagline; j.telephone=b.phone; j.email=b.email; j.address.streetAddress=b.address; j.address.addressLocality=b.city; j.address.addressRegion=b.state;
      j.areaServed=String(b.areas||"").split(",").map(function(a){return {"@type":"Place",name:a.trim()+", "+b.city};}); j.sameAs=[links.facebook,links.instagram,links.youtube,links.pinterest,links.linkedin].filter(Boolean); ld.textContent=JSON.stringify(j); }catch(e){} }
    document.dispatchEvent(new CustomEvent("tenant:applied",{detail:T}));
  }

  function setImage(k,v){
    $all('[data-e-img="'+CSS.escape(k)+'"]').forEach(function(el){
      if(!v) return; var m=safeMedia(v.m), t=safeMedia(v.t||v.m), dd=safeMedia(v.d||v.t||v.m);
      if(el.tagName==="PICTURE"){
        var src=el.querySelectorAll("source"), img=el.querySelector("img");
        if(src[0]&&dd) src[0].srcset=dd; if(src[1]&&t) src[1].srcset=t; if(img&&m){ img.src=m; }
        if(img&&v.alt) img.alt=safeText(v.alt,200);
      } else if(m){ el.textContent=""; var i=document.createElement("img"); i.src=m; i.alt=safeText(v.alt||"",200); i.loading="eager"; i.width=200; i.height=200; el.appendChild(i); }
      var gi=el.closest("[data-full]"); if(gi&&dd) gi.setAttribute("data-full",dd);
    });
  }

  function propagate(){
    if(!asked && slug===C.defaultTenant) return;
    $all("a[href]").forEach(function(a){
      var h=a.getAttribute("href"); if(!h||/^(https?:|mailto:|tel:|#|javascript:)/i.test(h)) return;
      var parts=h.split("#"); var base=parts[0]; if(/[?&]c=/.test(base)) return;
      a.setAttribute("href",base+(base.indexOf("?")>-1?"&":"?")+"c="+encodeURIComponent(slug)+(parts[1]!=null?"#"+parts[1]:""));
    });
  }

  load().then(function(r){
    if(asked && r.row===null){ stop("Demo not found","This demo link is not active. Please contact the person who shared it."); return; }
    if(r.row){
      if(r.row.active && !yes(r.row.active)){ stop("Demo paused","This website preview is currently unavailable."); return; }
      if(r.row.expires_on){ var ex=new Date(r.row.expires_on); if(!isNaN(ex) && ex<new Date()){ stop("Demo expired","This website preview has expired. Please contact us to renew it."); return; } }
    }
    try{ sessionStorage.setItem("tenant",slug); }catch(e){}
    var T=build(r.row,r.site); window.Tenant={data:T,apply:apply,setImage:setImage,root:ROOT,slug:slug,build:build};
    apply(T); propagate(); reveal();
    if(EDIT && window.parent!==window){ var s=document.createElement("script"); s.src=ROOT+"assets/js/editor.js"; document.body.appendChild(s); }
  }).catch(function(){ reveal(); });
  setTimeout(reveal,4000); // never leave the page blank
})();
