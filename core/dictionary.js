// Dictionary over adapted OpenJLPT data (data/openjlpt/, CC BY-SA 4.0 —
// see ATTRIBUTION.md). Data files stay separate from code; this module is
// engine-agnostic and works with any entries in the same shape.
// Offline/file://: loadDictionary fails soft to an empty dictionary and
// the game keeps its embedded tavern vocab.
export function createDictionary({vocab=[],kanji=[],grammar=[]}={}){
  const byWord=new Map(), byReading=new Map();
  for(const e of vocab){
    if(!byWord.has(e.word)) byWord.set(e.word,e);
    if(e.reading&&!byReading.has(e.reading)) byReading.set(e.reading,e);
  }
  const kanjiByChar=new Map(kanji.map(k=>[k.character,k]));
  return {
    vocab,kanji,grammar,
    get size(){ return vocab.length; },
    lookup(query){
      if(!query) return null;
      const q=String(query).trim();
      return byWord.get(q)||byReading.get(q)||
        vocab.find(e=>e.romaji===q.toLowerCase())||null;
    },
    // Ranked search across word / reading / romaji / English meaning.
    search(query,limit=8){
      if(!query) return [];
      const q=String(query).trim(), ql=q.toLowerCase();
      const scored=[];
      for(const e of vocab){
        let s=0;
        if(e.word===q||e.reading===q) s=100;
        else if(e.word.startsWith(q)||(e.reading&&e.reading.startsWith(q))) s=60;
        else if(e.romaji===ql) s=80;
        else if(e.romaji&&e.romaji.startsWith(ql)) s=40;
        else if((e.meanings||[]).some(m=>m.toLowerCase().includes(ql))) s=20;
        if(s) scored.push([s,e]);
      }
      return scored.sort((a,b)=>b[0]-a[0]).slice(0,limit).map(([,e])=>e);
    },
    kanjiInfo(ch){ return kanjiByChar.get(ch)||null; },
    grammarFor(level){ return grammar.filter(g=>g.level===level); },
    // Word pool for the upcoming town/market/station expansion.
    townWordPool(level='N4',n=12,rng=Math.random){
      const pool=vocab.filter(e=>e.level===level&&e.example);
      const shuffled=[...pool].sort(()=>rng()-.5);
      const out=[], seen=new Set();
      for(const e of shuffled){
        if(out.length>=n) break;
        if(seen.has(e.word)) continue;
        seen.add(e.word); out.push(e);
      }
      return out;
    },
  };
}
export const EMPTY_DICTIONARY=createDictionary();
async function fetchJson(url,fetchFn){
  const res=await fetchFn(url);
  if(!res.ok) throw new Error('http '+res.status);
  const data=await res.json();
  return data.entries??data;
}
export async function loadDictionary(base='data/openjlpt/',fetchFn=globalThis.fetch){
  try{
    if(!fetchFn) throw new Error('no fetch');
    const [vocab,kanji,grammar]=await Promise.all([
      fetchJson(base+'vocab.json',fetchFn),
      fetchJson(base+'kanji.json',fetchFn),
      fetchJson(base+'grammar.json',fetchFn)]);
    return createDictionary({vocab,kanji,grammar});
  }catch(e){ return EMPTY_DICTIONARY; }
}
