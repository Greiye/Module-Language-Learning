// Content pack loader with embedded fallback (file:// safety).
import { DEFAULT_PACK } from './lexicon.js';
import { validateSongs } from './songs.js';
import { validatePatrons } from './patrons.js';
export function validatePack(pack){
  if(!pack||typeof pack!=='object') return false;
  if(!Array.isArray(pack.directions)||!pack.directions.length) return false;
  if(!pack.npcs||!pack.npcs.afu||!pack.npcs.mom) return false;
  if(!Array.isArray(pack.vocab)) return false;
  // v0.8.0 scenes optional for older packs; validated when present.
  if(pack.registerPairs!==undefined&&!Array.isArray(pack.registerPairs)) return false;
  // v0.9.0 songs optional for older packs; validated when present.
  if(pack.songs!==undefined&&!validateSongs(pack.songs)) return false;
  // v1.0.0 patrons optional for older packs; validated when present.
  if(pack.patrons!==undefined&&!validatePatrons(pack.patrons)) return false;
  for(const n of Object.values(pack.npcs))
    if(n.unlocks!==undefined&&!Array.isArray(n.unlocks)) return false;
  return true;
}
export async function loadContentPack(url='content/ja-tavern.json',fetchFn=globalThis.fetch){
  try{
    if(!fetchFn) throw new Error('no fetch');
    const res=await fetchFn(url);
    if(!res.ok) throw new Error('http '+res.status);
    const pack=await res.json();
    if(!validatePack(pack)) throw new Error('invalid pack');
    return pack;
  }catch(e){ return DEFAULT_PACK; }
}
// Normalize pack NPCs to host shape {name,data,meter,pitch,rate,good,bonk,wrong}.
export function npcsFromPack(pack){
  const out={};
  for(const [id,n] of Object.entries(pack.npcs))
    out[id]={name:n.name,data:n.phrases,meter:n.meter,pitch:n.pitch,rate:n.rate,
      good:n.good,bonk:n.bonk,wrong:n.wrong,unlocks:n.unlocks??[]};
  return out;
}
