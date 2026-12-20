document.getElementById("go").addEventListener("click",async function(){
  var s=document.getElementById("s").value.trim().toLowerCase(), p=document.getElementById("p").value;
  if(!/^[a-z0-9][a-z0-9-]{1,48}$/.test(s)){ alert("Slug: lowercase letters, numbers and hyphens only."); return; }
  if(p.length<10){ alert("Use at least 10 characters."); return; }
  var b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s+":"+p));
  var h=Array.from(new Uint8Array(b)).map(function(x){return x.toString(16).padStart(2,"0");}).join("");
  document.getElementById("o").textContent=h;
  document.getElementById("t").textContent=JSON.stringify({[s]:{hash:h,images:200,videos:30,mb:1024}});
});
