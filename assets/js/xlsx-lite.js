/*! Minimal .xlsx reader (no libraries). Reads the first sheet or a named sheet into row objects. */
(function(){
  "use strict";
  function u16(b,o){return b[o]|(b[o+1]<<8)}
  function u32(b,o){return (b[o]|(b[o+1]<<8)|(b[o+2]<<16)|(b[o+3]<<24))>>>0}
  async function inflate(data){
    if(typeof DecompressionStream==="undefined") throw new Error("Browser too old to read Excel");
    const ds=new DecompressionStream("deflate-raw");
    const s=new Blob([data]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  async function unzip(buf){
    const b=new Uint8Array(buf); let e=b.length-22;
    while(e>=0 && u32(b,e)!==0x06054b50) e--;
    if(e<0) throw new Error("Not a valid xlsx file");
    const n=u16(b,e+10); let p=u32(b,e+16); const files={};
    for(let i=0;i<n;i++){
      if(u32(b,p)!==0x02014b50) break;
      const method=u16(b,p+10), csize=u32(b,p+20), nl=u16(b,p+28), xl=u16(b,p+30), cl=u16(b,p+32), lo=u32(b,p+42);
      const name=new TextDecoder().decode(b.subarray(p+46,p+46+nl));
      const lnl=u16(b,lo+26), lxl=u16(b,lo+28), start=lo+30+lnl+lxl;
      files[name]={method:method,data:b.subarray(start,start+csize)};
      p+=46+nl+xl+cl;
    }
    return {
      text: async function(name){
        const f=files[name]; if(!f) return null;
        const raw=f.method===8? await inflate(f.data) : f.data;
        return new TextDecoder("utf-8").decode(raw);
      }
    };
  }
  function xml(t){return new DOMParser().parseFromString(t,"application/xml")}
  function colIdx(ref){let n=0;for(const ch of ref.replace(/\d+/g,"")) n=n*26+(ch.charCodeAt(0)-64);return n-1}
  async function readWorkbook(buf,sheetName){
    const z=await unzip(buf);
    const shared=[]; const ss=await z.text("xl/sharedStrings.xml");
    if(ss){ xml(ss).querySelectorAll("si").forEach(si=>{ shared.push(Array.from(si.getElementsByTagName("t")).map(t=>t.textContent).join("")); }); }
    const wb=xml(await z.text("xl/workbook.xml")); const rels=xml(await z.text("xl/_rels/workbook.xml.rels"));
    const sheets=Array.from(wb.getElementsByTagName("sheet"));
    let sh=sheets.find(s=>s.getAttribute("name")===sheetName)||sheets[0];
    const rid=sh.getAttribute("r:id")||sh.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships","id");
    const rel=Array.from(rels.getElementsByTagName("Relationship")).find(r=>r.getAttribute("Id")===rid);
    let target=rel.getAttribute("Target").replace(/^\/?xl\//,""); target="xl/"+target.replace(/^\//,"");
    const doc=xml(await z.text(target));
    const rows=[];
    Array.from(doc.getElementsByTagName("row")).forEach(r=>{
      const row=[];
      Array.from(r.getElementsByTagName("c")).forEach(c=>{
        const t=c.getAttribute("t"); const v=c.getElementsByTagName("v")[0]; let val="";
        if(t==="s") val=shared[parseInt(v&&v.textContent,10)]||"";
        else if(t==="inlineStr") val=Array.from(c.getElementsByTagName("t")).map(x=>x.textContent).join("");
        else if(v) val=v.textContent;
        row[colIdx(c.getAttribute("r"))]=String(val).trim();
      });
      rows.push(row);
    });
    const head=(rows.shift()||[]).map(h=>String(h||"").trim().toLowerCase());
    return rows.filter(r=>r.some(x=>x)).map(r=>{const o={};head.forEach((h,i)=>{if(h) o[h]=r[i]==null?"":r[i];});return o;});
  }
  window.XLSXLite={readWorkbook:readWorkbook};
})();
