// Cellar inscription gate + direction-drill run state. Engine-agnostic:
// host renders the dark room and reuses its battle dodge machinery.
export const CELLAR_VOCAB_NEED=6;
export const CELLAR_ROUNDS=3;
export const CELLAR_WORD=['地下','ちか','cellar / underground'];
export function canEnterCellar(vocabSize,need=CELLAR_VOCAB_NEED){
  return vocabSize>=need;
}
export function createCellarRun(rounds=CELLAR_ROUNDS){
  return {rounds,clearedRounds:0,done:false,cleared:false};
}
// One drill round resolved. Correct dodge advances; wrong repeats the round
// (no softlock, no HP). Clearing all rounds ends the run cleared.
export function recordCellarRound(run,correct){
  if(!run||run.done) return run;
  if(correct) run.clearedRounds++;
  if(run.clearedRounds>=run.rounds){ run.done=true; run.cleared=true; }
  return run;
}
// Reward on clear: cellar word into vocab + mastery stamp. Idempotent.
export function cellarReward(state){
  const isNew=!state.vocab.has(CELLAR_WORD[0]);
  state.vocab.add(CELLAR_WORD[0]);
  if(!state.cellarCleared) state.mastery['cellar']=(state.mastery['cellar']||0)+1;
  state.cellarCleared=true;
  return isNew;
}
