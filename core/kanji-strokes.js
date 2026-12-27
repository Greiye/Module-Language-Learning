// Kanji stroke-order data adapted from KanjiVG (data/kanjivg/n5.json,
// CC BY-SA 3.0, copyright Ulrich Apel — see ATTRIBUTION.md). SVG paths
// were sampled offline to normalized [0..1] polylines, one array per
// stroke, in stroke order. Falls back to the hand-coded direction
// STROKES when data has not loaded (file:// / offline).
import { STROKES } from './lexicon.js';
export function createStrokeSet(kanjiMap={}){
  return {
    kanji:kanjiMap,
    get size(){ return Object.keys(kanjiMap).length; },
    has(ch){ return Array.isArray(kanjiMap[ch]); },
    strokesFor(ch){ return kanjiMap[ch]||null; },
    chars(){ return Object.keys(kanjiMap); },
    // Random practice kanji, optionally restricted to learned chars.
    randomKanji(learned=null,rng=Math.random){
      let pool=Object.keys(kanjiMap);
      if(learned&&learned.length){
        const known=pool.filter(ch=>learned.includes(ch));
        if(known.length) pool=known;
      }
      if(!pool.length) return null;
      const ch=pool[Math.floor(rng()*pool.length)];
      return {char:ch,strokes:kanjiMap[ch]};
    },
  };
}
export const EMPTY_STROKES=createStrokeSet();
export async function loadStrokeSet(url='data/kanjivg/n5.json',fetchFn=globalThis.fetch){
  try{
    if(!fetchFn) throw new Error('no fetch');
    const res=await fetchFn(url);
    if(!res.ok) throw new Error('http '+res.status);
    const data=await res.json();
    return createStrokeSet(data.kanji??data.kana??data);
  }catch(e){ return EMPTY_STROKES; }
}
// Direction battle keeps its hand-coded strokes unless KanjiVG has the
// character; either way the scorer sees normalized polylines.
export function strokesForDirection(direction,strokeSet){
  return (strokeSet&&strokeSet.strokesFor(direction.kanji))||STROKES[direction.id];
}
// Score a drawn attempt against reference strokes: stroke count must
// match, error = mean start/end point distance per stroke. S/A/B/C form
// grade; C still hits weak (never softlock on handwriting).
export function scoreStrokes(drawn,ref,secs=0){
  if(!ref||drawn.length!==ref.length)
    return {grade:'C',dmg:15,err:Infinity,why:`${drawn.length}/${ref?ref.length:0} strokes`};
  let err=0;
  ref.forEach((stroke,i)=>{
    const a=stroke[0], b=stroke[stroke.length-1];
    const da=drawn[i][0], db=drawn[i][drawn[i].length-1];
    err+=Math.hypot(a[0]-da[0],a[1]-da[1])+Math.hypot(b[0]-db[0],b[1]-db[1]);
  });
  err/=ref.length;
  const timeBonus=Math.max(0,Math.min(1,1-(secs-4)/14))*5;
  if(err<.16) return {grade:'S',dmg:Math.round(30+timeBonus),err,why:'clean form'};
  if(err<.3)  return {grade:'A',dmg:Math.round(25+timeBonus),err,why:'good form'};
  if(err<.48) return {grade:'B',dmg:20,err,why:'rough form'};
  return {grade:'C',dmg:15,err,why:'sloppy, still hits'};
}
