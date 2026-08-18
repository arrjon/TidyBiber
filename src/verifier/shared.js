/* 404/400 mean "no such record" — a genuine not-found. Anything else non-OK
   (429 rate limit, 5xx outage) is thrown so callers can report a source error
   instead of silently treating the entry as unverifiable. */
export async function getJSON(url){
  const r=await fetch(url,{headers:{Accept:"application/json"}});
  if(r.ok) return r.json();
  if(r.status===404||r.status===400) return null;
  throw new Error(`HTTP ${r.status}`);
}

export async function getText(url){
  const r=await fetch(url,{headers:{Accept:"text/plain, text/html"}});
  if(r.ok) return r.text();
  if(r.status===404||r.status===400) return null;
  throw new Error(`HTTP ${r.status}`);
}

export function compactJoin(parts){
  return parts.map(x=>String(x||"").trim()).filter(Boolean).join(" ");
}

/* Bibliographic APIs hand their text back HTML-escaped ("Science &amp; Justice",
   "Fe&lt;sub&gt;2&lt;/sub&gt;O&lt;sub&gt;3&lt;/sub&gt;"). Decode it on the way in so
   comparisons see the same characters the .bib does, and so a suggested value never
   carries an entity into the file — the formatter puts back what LaTeX needs (& → \&).
   Unknown entities are left verbatim rather than guessed at. */
const ENTITIES={amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" ",ndash:"–",mdash:"—"};
export function decodeEntities(s){
  // repeat until stable: double-escaped text ("&amp;amp;") is common enough in
  // deposited metadata to be worth the extra pass
  let out=String(s==null?"":s);
  for(let i=0;i<3;i++){
    const dec=decodeOnce(out);
    if(dec===out) break;
    out=dec;
  }
  return out;
}
function decodeOnce(s){
  return s.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi,(m,body)=>{
    if(body[0]==="#"){
      const hex=body[1]==="x"||body[1]==="X";
      const code=parseInt(hex?body.slice(2):body.slice(1), hex?16:10);
      if(!Number.isFinite(code)||code<=0||code>0x10ffff) return m;
      try{ return String.fromCodePoint(code); }catch(err){ return m; }
    }
    const named=ENTITIES[body.toLowerCase()];
    return named===undefined ? m : named;
  });
}

/* Decode every string in a source record — or in a list of them. */
export function decodeRecord(rec){
  if(Array.isArray(rec)) return rec.map(decodeRecord);
  if(typeof rec==="string") return decodeEntities(rec);
  if(!rec || typeof rec!=="object") return rec;
  const out={};
  for(const k in rec) out[k]= typeof rec[k]==="string" ? decodeEntities(rec[k]) : rec[k];
  return out;
}
