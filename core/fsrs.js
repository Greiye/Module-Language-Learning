// FSRS spaced-repetition scheduler, implemented from the published FSRS
// algorithm (open-spaced-repetition/ts-fsrs, MIT; algorithm by Jarrett
// Ye / open-spaced-repetition — see ATTRIBUTION.md). Default FSRS-5
// weights, desired retention 0.9. Engine-agnostic, no DOM.
// Grades: 1 Again, 2 Hard, 3 Good, 4 Easy.
export const FSRS_WEIGHTS=[0.40255,1.18385,3.173,15.69105,7.1949,0.5345,
  1.4604,0.0046,1.54575,0.1192,1.01925,1.9395,0.11,0.29605,2.2698,0.2315,
  2.9898,0.51655,0.6621];
const DECAY=-0.5, FACTOR=19/81, DAY=86400000;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const Grade={Again:1,Hard:2,Good:3,Easy:4};
export function createCard(id,now=Date.now()){
  return {id,stability:0,difficulty:0,due:now,lastReview:null,
    reps:0,lapses:0,state:'new'};
}
const initStability=g=>Math.max(FSRS_WEIGHTS[g-1],0.1);
const initDifficulty=g=>clamp(FSRS_WEIGHTS[4]-Math.exp(FSRS_WEIGHTS[5]*(g-1))+1,1,10);
export function retrievability(card,now=Date.now()){
  if(!card.lastReview||!card.stability) return 0;
  const t=Math.max(0,(now-card.lastReview)/DAY);
  return Math.pow(1+FACTOR*t/card.stability,DECAY);
}
export function intervalDays(stability,retention=0.9){
  return Math.max(1,Math.round(
    stability/FACTOR*(Math.pow(retention,1/DECAY)-1)));
}
function nextDifficulty(d,g){
  const delta=-FSRS_WEIGHTS[6]*(g-3);
  const damped=d+delta*(10-d)/9;
  return clamp(FSRS_WEIGHTS[7]*initDifficulty(4)+(1-FSRS_WEIGHTS[7])*damped,1,10);
}
function recallStability(d,s,r,g){
  const hard=g===2?FSRS_WEIGHTS[15]:1, easy=g===4?FSRS_WEIGHTS[16]:1;
  return s*(Math.exp(FSRS_WEIGHTS[8])*(11-d)*Math.pow(s,-FSRS_WEIGHTS[9])*
    (Math.exp(FSRS_WEIGHTS[10]*(1-r))-1)*hard*easy+1);
}
function forgetStability(d,s,r){
  return FSRS_WEIGHTS[11]*Math.pow(d,-FSRS_WEIGHTS[12])*
    (Math.pow(s+1,FSRS_WEIGHTS[13])-1)*Math.exp(FSRS_WEIGHTS[14]*(1-r));
}
// Review a card; returns a new card (input untouched). Again = relearn
// in 10 minutes, everything else schedules by FSRS interval.
export function reviewCard(card,grade,now=Date.now()){
  const g=clamp(Math.round(grade),1,4), w=FSRS_WEIGHTS;
  const c={...card,reps:card.reps+1,lastReview:now};
  if(card.state==='new'||!card.stability){
    c.stability=initStability(g); c.difficulty=initDifficulty(g);
  }else{
    const elapsed=(now-card.lastReview)/DAY;
    const r=retrievability(card,now);
    c.difficulty=nextDifficulty(card.difficulty,g);
    if(elapsed<1){ // same-day review: short-term stability formula
      c.stability=Math.max(0.1,card.stability*Math.exp(w[17]*(g-3+w[18])));
    }else if(g===1){
      c.stability=Math.max(0.1,forgetStability(card.difficulty,card.stability,r));
    }else{
      c.stability=recallStability(card.difficulty,card.stability,r,g);
    }
  }
  if(g===1){ c.lapses=card.lapses+1; c.state='relearning'; c.due=now+10*60000; }
  else{ c.state='review'; c.due=now+intervalDays(c.stability)*DAY; }
  return c;
}
// Map a game outcome to a grade: wrong = Again, correct = Good,
// correct + fast/clean = Easy, correct but shaky = Hard.
export function gradeFromOutcome(correct,quality=0){
  if(!correct) return Grade.Again;
  return quality>=2?Grade.Easy:quality<=-1?Grade.Hard:Grade.Good;
}
// Cards due now, most overdue first. cards: {id: card} map or array.
export function dueCards(cards,now=Date.now()){
  const list=Array.isArray(cards)?cards:Object.values(cards||{});
  return list.filter(c=>c&&c.due<=now).sort((a,b)=>a.due-b.due);
}
export function nextDueAt(cards){
  const list=Array.isArray(cards)?cards:Object.values(cards||{});
  return list.length?Math.min(...list.map(c=>c.due)):null;
}
// Record a review into a {id: card} map (creates the card if new).
export function recordReview(cards,id,grade,now=Date.now()){
  cards[id]=reviewCard(cards[id]||createCard(id,now),grade,now);
  return cards[id];
}
// Sanitize persisted cards (save format additive field).
export function normalizeCards(raw){
  const out={};
  if(!raw||typeof raw!=='object'||Array.isArray(raw)) return out;
  for(const [id,c] of Object.entries(raw)){
    if(!c||typeof c!=='object') continue;
    const num=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
    if(num(c.stability)===null||num(c.due)===null) continue;
    out[id]={id,stability:Math.max(0,c.stability),
      difficulty:clamp(num(c.difficulty)??0,0,10),due:c.due,
      lastReview:num(c.lastReview),reps:Math.max(0,Math.floor(num(c.reps)??0)),
      lapses:Math.max(0,Math.floor(num(c.lapses)??0)),
      state:['new','review','relearning'].includes(c.state)?c.state:'review'};
  }
  return out;
}
