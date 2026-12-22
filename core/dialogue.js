// NPC dialogue engine: choice generation, meter deltas, register bonk. Engine-agnostic.
import { clamp } from './mastery.js';
export const shuffle=(a,rng=Math.random)=>[...a].sort(()=>rng()-.5);
// Phrase tuple: [npcLine, gloss, correctReply, replyGloss, wrongRegisterReply]
export function buildChoices(npc,index,rng=Math.random){
  const i=index%npc.phrases.length;
  const [line,sub,correct,gloss,register]=npc.phrases[i];
  const others=shuffle(npc.phrases.filter((_,j)=>j!==i),rng).slice(0,2).map(x=>x[2]);
  return { line, sub, correct, gloss, register,
    choices: shuffle([
      {label:correct,kind:'good'},
      {label:register,kind:'bonk'},
      {label:others[0],kind:'wrong'},
      {label:others[1],kind:'wrong'},
    ],rng) };
}
// Meter delta: correct +4, register bonk -2 (floor 0), wrong meaning 0. Cap 100.
export function meterDelta(kind){ return kind==='good'?4:kind==='bonk'?-2:0; }
export function applyMeter(value,kind){ return clamp(value+meterDelta(kind),0,100); }
export function reactionLine(npc,kind){ return npc[kind]; }
