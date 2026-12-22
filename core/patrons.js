// Tavern patrons: meter-free dialogue NPCs at different levels/registers.
// Same phrase tuple shape as meter NPCs so buildChoices() is reused as-is.
// Engine-agnostic.
export function validatePatrons(patrons){
  if(!Array.isArray(patrons)||!patrons.length) return false;
  const ids=new Set();
  for(const p of patrons){
    if(!p||typeof p.id!=='string'||!p.id||ids.has(p.id)) return false;
    ids.add(p.id);
    if(typeof p.name!=='string'||typeof p.register!=='string') return false;
    if(!Array.isArray(p.word)||p.word.length!==3||
       !p.word.every(w=>typeof w==='string'&&w)) return false;
    if(!Array.isArray(p.phrases)||p.phrases.length<4) return false;
    for(const phrase of p.phrases)
      if(!Array.isArray(phrase)||phrase.length!==5||
         !phrase.every(w=>typeof w==='string'&&w)) return false;
    // Correct and wrong-register replies must differ, or the bonk is unfair.
    if(p.phrases.some(phrase=>phrase[2]===phrase[4])) return false;
  }
  return true;
}
// Normalize pack patrons to host shape (data = phrases, like npcsFromPack).
export function patronsFromPack(pack){
  return (pack.patrons??[]).map(p=>({id:p.id,name:p.name,register:p.register,
    pitch:p.pitch??1,rate:p.rate??.9,good:p.good,bonk:p.bonk,wrong:p.wrong,
    word:p.word,data:p.phrases}));
}
// Reward for a correct patron reply: teach the patron's word once,
// mastery counter per patron. Returns true if the word is newly learned.
export function patronReward(state,patron){
  const isNew=!state.vocab.has(patron.word[0]);
  state.vocab.add(patron.word[0]);
  const key='patron:'+patron.id;
  state.mastery[key]=(state.mastery[key]||0)+1;
  return isNew;
}
