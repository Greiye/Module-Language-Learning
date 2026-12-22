// Mastery counters, scaffold fading, SRS-lite scheduling. Engine-agnostic.
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function createMastery(ids){ return Object.fromEntries(ids.map(id=>[id,0])); }
export function recordSuccess(mastery,id){ mastery[id]=(mastery[id]||0)+1; return mastery[id]; }
// Scaffold fade: mastery>=4 kanji only, >=2 kanji+kana, else kanji+kana+romaji.
export function scaffoldText(d,mastery){
  const m=mastery[d.id]||0;
  if(m>=4) return `${d.kanji}！`;
  if(m>=2) return `${d.kanji}（${d.kana}）！`;
  return `${d.kanji}（${d.kana} · ${d.romaji}）！`;
}
// Kanji ghost guidance: 2=numbers+ghost, 1=ghost, 0=blank.
export function ghostLevel(mastery,id){ const m=mastery[id]||0; return m>=5?0:m>=3?1:2; }
// Dodge window shrinks with mastery; repeat is slower.
export function dodgeWindowMs(mastery,id,repeat=false){
  if(repeat) return 5200;
  return clamp(4200-(mastery[id]||0)*450,1800,4200);
}
// SRS-lite: next due interval in days by mastery count (expanding).
export function nextIntervalDays(mastery,id){
  const m=mastery[id]||0;
  return [0,1,2,4,7,14,30][Math.min(m,6)];
}
export function dueIds(mastery,lastSeen={},now=Date.now()){
  return Object.keys(mastery).filter(id=>{
    const seen=lastSeen[id]; if(!seen) return true;
    return now-seen >= nextIntervalDays(mastery,id)*86400000;
  });
}
