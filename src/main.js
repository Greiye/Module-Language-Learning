import * as THREE from 'three';
import * as LP from './lowpoly.js';
import { DIRECTIONS as CORE_DIRECTIONS, VOCAB as CORE_VOCAB,
  createMastery, recordSuccess, scaffoldText, ghostLevel as coreGhostLevel,
  dodgeWindowMs, buildChoices, applyMeter, loadContentPack, npcsFromPack, DEFAULT_PACK,
  defaultStorage, stateFromSave, createAutosaver, pendingUnlock, nextThreshold,
  markUnlocked, unlockScene, registerUnlocked, createPairSession, buildPairChoices,
  answerPair, applyPairMeter, REGISTER_MIN, SONGS, createSongSession,
  buildGuessChoices, buildClozeChoices, answerGuess, answerCloze,
  nextSongLine, clozeText, songWords, PATRONS, patronsFromPack, patronReward,
  CELLAR_VOCAB_NEED, CELLAR_ROUNDS, CELLAR_WORD, canEnterCellar,
  createCellarRun, recordCellarRound, cellarReward,
  loadDictionary, EMPTY_DICTIONARY, loadStrokeSet, EMPTY_STROKES,
  strokesForDirection, scoreStrokes, recordReview, dueCards, nextDueAt,
  Grade, toKana, checkTypedAnswer,
  HIRAGANA_ROWS, DAKUTEN_ROWS, COMBO_ROWS, KANA_WORD_BANK, kanaInfo, kanaId,
  kanaProgress, kanaUnlocked, romajiOpacity, buildKanaChoices, buildLesson,
  buildConfusableDrill, strokesForKana,
  idleOffset, feetCompensation, talkBounce, reactionLean }
  from '../core/index.js';
let DIRECTIONS=CORE_DIRECTIONS;
let VOCAB=CORE_VOCAB;
let npcs=npcsFromPack(DEFAULT_PACK);
let registerPairs=DEFAULT_PACK.registerPairs??[];
let songs=SONGS;
let patrons=patronsFromPack(DEFAULT_PACK);
// v1.1.0 adapted free resources (ATTRIBUTION.md): OpenJLPT dictionary +
// KanjiVG stroke data load async; empty fallbacks keep file:// working.
let dictionary=EMPTY_DICTIONARY, strokeSet=EMPTY_STROKES, kanaStrokeSet=EMPTY_STROKES;
loadDictionary().then(d=>{ dictionary=d; });
loadStrokeSet().then(s2=>{ strokeSet=s2; });
loadStrokeSet('data/kanjivg/hiragana.json').then(s2=>{ kanaStrokeSet=s2; });
loadContentPack().then(pack=>{ DIRECTIONS=pack.directions; VOCAB=pack.vocab; npcs=npcsFromPack(pack);
  registerPairs=pack.registerPairs??registerPairs; songs=pack.songs??songs;
  patrons=patronsFromPack(pack).length?patronsFromPack(pack):patrons; });

// v0.5.0 generated art assets. v0.4.0 room build-outs. v0.3.2 recorder. v0.3.0 Af-chan + mom. v0.2.0 kanji drawing + animations 2-7. v0.1.0 vertical slice: HD-2D tavern room + talking training dummy.
// Dodge QTE = comprehension. Riposte = production (reply > translate).
const state = {
  mode:'explore', playerHp:100, dummyHp:100,
  mastery:createMastery(DIRECTIONS.map(d=>d.id)),
  affection:0, approval:0, vocab:new Set(), questDone:false, hasFish:false,
  unlocks:{afu:[],mom:[]}, pairSession:null, registerIdx:0, songSession:null,
  cellarCleared:false, cellarRun:null, patronIdx:{}, cards:{}, drawTarget:null, drawPractice:false,
  hiraganaSeen:new Set(), kanaSession:null, drawKana:null,
  seen:new Set(), current:null, deadline:0, windowMs:0, phase:null, busy:false,
};
// v0.7.0 persistence: restore progress, autosave (debounced) on change.
const saveStorage=defaultStorage();
{
  const restored=stateFromSave(saveStorage.load());
  state.mastery={...state.mastery,...restored.mastery};
  state.affection=restored.affection; state.approval=restored.approval;
  state.vocab=restored.vocab; state.questDone=restored.questDone;
  state.hasFish=restored.hasFish; state.unlocks=restored.unlocks;
  state.cellarCleared=restored.cellarCleared; state.cards=restored.cards??{};
  state.hiraganaSeen=restored.hiraganaSeen??new Set();
  state.seen=new Set(Object.keys(state.mastery).filter(id=>state.mastery[id]>0));
}
const autosaver=createAutosaver(saveStorage,()=>state,500);
const scheduleSave=()=>autosaver.schedule();
// FSRS review hook: good=Good, register bonk=Hard (meaning known,
// register wrong), wrong/timeout=Again. Cards persist in save v1.
function fsrs(id,kind){
  recordReview(state.cards,id,
    kind==='good'?Grade.Good:kind==='bonk'?Grade.Hard:Grade.Again);
}
addEventListener('beforeunload',()=>autosaver.flush());
const $ = id => document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const shuffle=a=>[...a].sort(()=>Math.random()-.5);

function speak(text, rate=.85){
  try{
    const u=new SpeechSynthesisUtterance(text);
    u.lang='ja-JP'; u.rate=rate;
    const v=speechSynthesis.getVoices().find(v=>v.lang.startsWith('ja'));
    if(v) u.voice=v;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  }catch(e){/* TTS optional */}
}

// ---------- Three.js HD-2D room ----------
const canvas=$('game');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true});
const RES_KEY='pixelRes'; // view setting, kept out of the save file
let pixelBase=270; // art pixels on the short screen side, 0 = native
try{ const v=localStorage.getItem(RES_KEY); if(['0','180','270','360','540'].includes(v)) pixelBase=+v; }catch(e){}
renderer.outputColorSpace=THREE.SRGBColorSpace;
const maxAniso=renderer.capabilities.getMaxAnisotropy();
renderer.shadowMap.enabled=true;
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x1a120c);
scene.fog=new THREE.Fog(0x1a120c,14,30);
const camera=new THREE.PerspectiveCamera(50,1,.1,100);

scene.add(new THREE.AmbientLight(0xffe0b3,.55));
const fire=new THREE.PointLight(0xff8c3a,60,18,1.8); fire.position.set(-5.5,2,-4); scene.add(fire);
const lamp=new THREE.PointLight(0xffd9a0,35,16,1.8); lamp.position.set(0,4.4,0); scene.add(lamp);

const mat=(c,r=.9)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
function box(w,h,d,c,x,y,z,ry=0){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));
  m.position.set(x,y,z); m.rotation.y=ry; m.castShadow=m.receiveShadow=true; scene.add(m); return m;
}
// floor planks + walls
for(let i=0;i<12;i++) box(14,.18,1.02,i%2?0x6b4423:0x7a4f28,0,-.09,-5.5+i);
box(14,8,.4,0x8a6a4a,0,4,-6.2); box(.4,8,12,0x7d5f42,-7,4,0); box(.4,8,12,0x7d5f42,7,4,0);
// beams, bar, tables, barrels, fireplace
for(const x of[-5,0,5]) box(.35,8,.35,0x4a2f18,x,4,-5.9);
box(5,1.15,1,0x5a3a1e,4.2,.58,-5.2); box(5.3,.14,1.25,0x8a5a30,4.2,1.22,-5.2);
const tables=[];
for(const [x,z] of [[-4.4,-1.5],[4.6,.8],[-4.8,2.8]]){
  const top=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.05,.14,20),mat(0x8a5a30));
  top.position.set(x,.95,z); top.castShadow=top.receiveShadow=true; scene.add(top); tables.push({top,x,z});
  box(.22,.95,.22,0x4a2f18,x,.48,z);
}
for(const [x,z] of [[6,-3.4],[5.2,-3.6],[-6.2,3.8]]){
  const b=new THREE.Mesh(new THREE.CylinderGeometry(.48,.42,1.05,14),mat(0x7a4f28));
  b.position.set(x,.53,z); b.castShadow=b.receiveShadow=true; scene.add(b);
}
box(2.2,2.4,.8,0x5c5148,-5.7,1.2,-5.6);
const flame=new THREE.Mesh(new THREE.ConeGeometry(.45,1.1,8),
  new THREE.MeshBasicMaterial({color:0xff9a3c,transparent:true,opacity:.9}));
flame.position.set(-5.7,.75,-5.05); scene.add(flame);

// Canvas-drawn sprites (procedural free assets, no external files)
function sprite(draw,w=256,h=320,scale=1.7){
  const c=document.createElement('canvas'); c.width=w; c.height=h;
  draw(c.getContext('2d'),w,h);
  const tex=new THREE.CanvasTexture(c); tex.colorSpace=THREE.SRGBColorSpace; tex.anisotropy=maxAniso;
  // Opaque alpha-cutout (not transparent): proper depth vs furniture,
  // no transparent-sort pop/cut. alphaTest .5 discards AA fringe only.
  const m=new THREE.Mesh(new THREE.PlaneGeometry(scale,scale*h/w),
    new THREE.MeshBasicMaterial({map:tex,transparent:false,side:THREE.DoubleSide,alphaTest:.5}));
  m.layers.set(1); m.castShadow=true; m.renderOrder=10; m.frustumCulled=false;
  m.userData.height=scale*h/w; scene.add(m); return m;
}
const texLoader=new THREE.TextureLoader();
function texSprite(path,scale=1.7,aspect=.62,order=6){
  const tex=texLoader.load(path); tex.colorSpace=THREE.SRGBColorSpace; tex.magFilter=THREE.NearestFilter; tex.minFilter=THREE.NearestFilter; tex.generateMipmaps=false;
  // Opaque alpha-cutout: cleaned PNGs are alpha-binarized, so alphaTest .5
  // keeps the full silhouette; transparent:false gives correct depth
  // against tables/counter/floor instead of sort-order clipping.
  const m=new THREE.Mesh(new THREE.PlaneGeometry(scale*aspect,scale),
    new THREE.MeshBasicMaterial({map:tex,transparent:false,side:THREE.DoubleSide,alphaTest:.5}));
  m.userData.baseAspect=aspect; m.userData.height=scale;
  m.layers.set(1); m.renderOrder=order; m.frustumCulled=false;
  scene.add(m); return m;
}
const DIRS=['south','southeast','east','northeast','north','northwest','west','southwest'];
// true w/h of each sliced direction sprite, same order as DIRS; slices are
// trimmed per direction, so one plane aspect would stretch some facings
const DIR_ASPECT={
  'af-chan':[.289,.289,.258,.286,.289,.292,.292,.292],
  'mom':[.393,.557,.521,.388,.471,.385,.549,.362],
  'innkeeper':[.427,.5,.5,.474,.466,.492,.315,.411],
  'dummy':[.588,.608,.608,.603,.578,.588,.608,.583],
  'player':[.322,.281,.186,.286,.322,.286,.196,.307],
  'cat':[.565,.667,.668,.681,.684,.688,.69,.643]};
function dirTextures(name){ return DIRS.map(d=>{ const t=texLoader.load(`assets/characters/${name}/${d}.png`);
  t.colorSpace=THREE.SRGBColorSpace; t.magFilter=THREE.NearestFilter; t.minFilter=THREE.NearestFilter; t.generateMipmaps=false; return t; }); }
const npcDirs={};
function facePlayer(mesh,name){
  if(!npcDirs[name]) npcDirs[name]=dirTextures(name);
  const dx=player.position.x-mesh.position.x, dz=player.position.z-mesh.position.z;
  let idx=Math.round(Math.atan2(dx,dz)/(Math.PI/4))%8; if(idx<0)idx+=8;
  const map=[0,1,2,3,4,5,6,7];
  if(mesh.userData.dir!==idx){ mesh.userData.dir=idx; mesh.material.map=npcDirs[name][map[idx]]; mesh.material.needsUpdate=true;
    mesh.scale.x=DIR_ASPECT[name][idx]/mesh.userData.baseAspect; }
}
// Player facing follows movement vector (dx east+, dz south+ toward camera);
// idle keeps last facing. Battle sets east explicitly (player left of dummy).
function setPlayerDir(idx){
  if(!npcDirs.player) npcDirs.player=dirTextures('player');
  if(player.userData.dir!==idx){ player.userData.dir=idx; player.material.map=npcDirs.player[idx];
    player.material.needsUpdate=true;
    player.scale.x=DIR_ASPECT.player[idx]/player.userData.baseAspect; }
}
function faceMove(dx,dz){
  let idx=Math.round(Math.atan2(dx,dz)/(Math.PI/4))%8; if(idx<0)idx+=8;
  setPlayerDir(idx);
}
// tile textures: tatami floor overlay, capiz + shoji wall panels
function tilePlane(path,w,h,x,y,z,ry=0,rx=0,repX=1,repY=1){
  const t=texLoader.load(path); t.colorSpace=THREE.SRGBColorSpace;
  t.anisotropy=maxAniso; t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true;
  t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(repX,repY);
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,roughness:.9}));
  m.position.set(x,y,z); m.rotation.y=ry; m.rotation.x=rx; scene.add(m); return m;
}
tilePlane('assets/tiles/tatami.png',14,12,0,.015,0,0,-Math.PI/2,7,6);
tilePlane('assets/tiles/capiz-window.png',4.4,2.6,-4.6,2.7,-5.96,0,0,2,1);
tilePlane('assets/tiles/shoji.png',3.4,2.6,-.6,2.7,-5.96,0,0,2,1);
tilePlane('assets/tiles/banig.png',3,2.2,-6.96,2.5,1.5,Math.PI/2,0,1,1);
tilePlane('assets/tiles/noren-indigo.png',2.2,1.4,6.96,3.1,-2,-Math.PI/2,0,1,1);
// remaining prop sprites placed in room
const propSpots=[['daruma',.55,6.5,1.5,-5.2,.852],['ema-plaque',.6,-6.6,2.9,-1.2,.891],['halo-halo',.5,-3.9,1.0,1.8,.65],
['tokkuri',.45,-4.9,.95,2.1,.826],['palayok',.65,6.3,.45,-3.6,.931],['crate',.8,-6.2,.45,4.4,1.227],
['menu-board',.95,1.6,2.9,-5.9,.846],['sake-barrel',.8,-6.1,.55,-5.2,.891]];
for(const [name,scale,x,y,z,aspect] of propSpots){
  const sp=texSprite(`assets/props/${name}.png`,scale,aspect); sp.position.set(x,y,z);
}
// low-poly concept assets in room
const lpCounter=LP.counter(); lpCounter.position.set(4.2,0,-5.2); scene.add(lpCounter);
const lpNoren=LP.noren(); lpNoren.position.set(4.2,3.6,-4.55); scene.add(lpNoren);
const lpParol=LP.parolLantern(); lpParol.position.set(-3,3.7,-2); scene.add(lpParol);
const lpParol2=LP.parolLantern(); lpParol2.position.set(2.6,3.9,-3.2); lpParol2.scale.setScalar(.8); scene.add(lpParol2);
const lpAndon=LP.andonLantern(); lpAndon.position.set(-4.4,1.15,-1.5); scene.add(lpAndon);
const lpBarrel=LP.sakeBarrel(); lpBarrel.position.set(6.1,0,-4.6); scene.add(lpBarrel);
const lpBarrel2=LP.sakeBarrel(); lpBarrel2.position.set(5.2,0,-4.8); lpBarrel2.scale.setScalar(.85); scene.add(lpBarrel2);
const lpTable=LP.lowTable(); lpTable.position.set(-4.4,0,1.8); scene.add(lpTable);
const lpStool=LP.stool(); lpStool.position.set(3.2,0,-4.1); scene.add(lpStool);
const lpStool2=LP.stool(); lpStool2.position.set(4.3,0,-4.05); scene.add(lpStool2);
const lpFire=LP.fireplace(); lpFire.position.set(-5.7,0,-5.55); scene.add(lpFire);
const lpBoard=LP.noticeBoard(); lpBoard.position.set(-6.68,1.7,-3); lpBoard.rotation.y=Math.PI/2; scene.add(lpBoard);
const lpBilao=LP.bilao(); lpBilao.position.set(-4.4,.62,1.8); scene.add(lpBilao);
const lpManeki=LP.manekiNeko(); lpManeki.position.set(2.6,1.24,-5.1); lpManeki.scale.setScalar(.62); scene.add(lpManeki);
const lpFloor=LP.tatamiFloor(); lpFloor.position.y=.02; scene.add(lpFloor);
// backdrop plate + tatami floor texture
const plateTex=texLoader.load('assets/scene/tavern-plate.jpg'); plateTex.colorSpace=THREE.SRGBColorSpace; plateTex.anisotropy=maxAniso; plateTex.magFilter=THREE.LinearFilter; plateTex.minFilter=THREE.LinearMipmapLinearFilter;
const plate=new THREE.Mesh(new THREE.PlaneGeometry(14,7.84),
  new THREE.MeshBasicMaterial({map:plateTex}));
plate.position.set(0,3.92,-6.05); scene.add(plate);
// Feet planted +.04m above tatami top (y=.02): bottoms at exactly 0 were
// sliced by the floor planes. Positions clear of furniture (see below).
const PLAYER_Y=1.09, DUMMY_Y=1.28; // dummy hovers .18, scarecrow on pole
const player=texSprite('assets/characters/player/south.png',2.1,.322,10);
player.position.set(0,PLAYER_Y,3.4); player.userData.baseAspect=.322;
const dummy=texSprite('assets/characters/dummy/south.png',2.2,.59,10);
dummy.position.set(0,DUMMY_Y,-3.6);
const afuSprite=texSprite('assets/characters/af-chan/south.png',2.35,.289,10);
afuSprite.position.set(-4.4,1.22,.35); // clear of round/low tables
const momSprite=texSprite('assets/characters/mom/south.png',1.9,.393,10);
momSprite.position.set(5.35,1.0,-4.2); // in front of counter, clear of stool/barrels
const innkeeperSprite=texSprite('assets/characters/innkeeper/south.png',2.0,.427,10);
// Was (4.2,-4.9): inside the counter box, lower half occluded. Now at the
// west end of the bar, clear of the counter (x>=1.55), full body visible.
innkeeperSprite.position.set(1.05,1.04,-4.85);
const bardSprite=sprite((g,w,h)=>{
  const robe=g.createLinearGradient(0,h*.3,0,h);
  robe.addColorStop(0,'#6e4685'); robe.addColorStop(1,'#3d274e');
  g.fillStyle=robe; g.beginPath(); g.moveTo(w*.5,h*.34);
  g.quadraticCurveTo(w*.82,h*.62,w*.8,h*.97); g.lineTo(w*.2,h*.97);
  g.quadraticCurveTo(w*.18,h*.62,w*.5,h*.34); g.fill();
  g.strokeStyle='#f2d38a'; g.lineWidth=5;
  g.beginPath(); g.moveTo(w*.5,h*.38); g.lineTo(w*.5,h*.95); g.stroke();
  g.beginPath(); g.moveTo(w*.24,h*.9); g.lineTo(w*.76,h*.9); g.stroke();
  g.fillStyle='#7a4f28'; g.fillRect(w*.3,h*.95,w*.14,h*.04); g.fillRect(w*.56,h*.95,w*.14,h*.04);
  g.fillStyle='#e8b98a'; g.beginPath(); g.arc(w*.5,h*.24,w*.155,0,7); g.fill();
  g.fillStyle='#5a3a22'; g.beginPath(); g.arc(w*.5,h*.285,w*.13,0,Math.PI); g.fill();
  g.fillStyle='#241812';
  g.beginPath(); g.arc(w*.45,h*.23,4,0,7); g.arc(w*.55,h*.23,4,0,7); g.fill();
  g.strokeStyle='#241812'; g.lineWidth=3;
  g.beginPath(); g.arc(w*.5,h*.265,w*.05,.15*Math.PI,.85*Math.PI); g.stroke();
  g.fillStyle='#3a2a4a'; g.beginPath(); g.ellipse(w*.5,h*.14,w*.31,h*.055,0,0,7); g.fill();
  g.beginPath(); g.moveTo(w*.5,h*.01); g.quadraticCurveTo(w*.66,h*.06,w*.67,h*.14);
  g.lineTo(w*.33,h*.14); g.quadraticCurveTo(w*.36,h*.05,w*.5,h*.01); g.fill();
  g.strokeStyle='#f2d38a'; g.lineWidth=6;
  g.beginPath(); g.moveTo(w*.34,h*.135); g.lineTo(w*.66,h*.135); g.stroke();
  g.strokeStyle='#7ec8a9'; g.lineWidth=7; g.lineCap='round';
  g.beginPath(); g.moveTo(w*.62,h*.1); g.quadraticCurveTo(w*.8,h*.02,w*.88,h*.1); g.stroke();
  const lute=g.createRadialGradient(w*.6,h*.6,8,w*.63,h*.63,w*.22);
  lute.addColorStop(0,'#e0aa5e'); lute.addColorStop(1,'#9a6428');
  g.fillStyle=lute; g.beginPath(); g.ellipse(w*.63,h*.63,w*.2,h*.175,-.6,0,7); g.fill();
  g.strokeStyle='#7a4f28'; g.lineWidth=11;
  g.beginPath(); g.moveTo(w*.72,h*.53); g.lineTo(w*.95,h*.29); g.stroke();
  g.fillStyle='#241812'; g.beginPath(); g.arc(w*.63,h*.63,w*.055,0,7); g.fill();
  g.strokeStyle='#f7e7bd'; g.lineWidth=1.6;
  for(let i=-1;i<=1;i++){ g.beginPath();
    g.moveTo(w*.63+i*7,h*.72); g.lineTo(w*.93+i*5,h*.32); g.stroke(); }
  g.fillStyle='#e8b98a'; g.beginPath(); g.arc(w*.52,h*.56,w*.05,0,7); g.fill();
  g.fillStyle='#f2d38a'; g.font='bold 34px sans-serif';
  g.fillText('♪',w*.06,h*.3); g.fillText('♫',w*.84,h*.2); g.fillText('♪',w*.1,h*.52);
},320,400,1.6);
bardSprite.position.set(-4.0,1.04,-4.35);
// v1.0.0 patrons: canvas sprites, distinct colors/hats, seated at tables.
function patronSprite({robe,hat,skin,hatKind,mug},scale=1.35){
  return sprite((g,w,h)=>{
    const grad=g.createLinearGradient(0,h*.3,0,h);
    grad.addColorStop(0,robe); grad.addColorStop(1,'#241812');
    g.fillStyle=grad; g.beginPath(); g.moveTo(w*.5,h*.34);
    g.quadraticCurveTo(w*.84,h*.64,w*.82,h*.97); g.lineTo(w*.18,h*.97);
    g.quadraticCurveTo(w*.16,h*.64,w*.5,h*.34); g.fill();
    g.fillStyle=skin; g.beginPath(); g.arc(w*.5,h*.24,w*.16,0,7); g.fill();
    g.fillStyle='#241812';
    g.beginPath(); g.arc(w*.45,h*.235,4,0,7); g.arc(w*.55,h*.235,4,0,7); g.fill();
    g.strokeStyle='#241812'; g.lineWidth=3;
    g.beginPath(); g.arc(w*.5,h*.27,w*.05,.15*Math.PI,.85*Math.PI); g.stroke();
    g.fillStyle=hat;
    if(hatKind==='bandana'){ g.beginPath(); g.arc(w*.5,h*.2,w*.17,Math.PI,0); g.fill();
      g.beginPath(); g.moveTo(w*.65,h*.18); g.lineTo(w*.82,h*.3); g.lineTo(w*.64,h*.3); g.fill();
      g.fillStyle='#e88a8a'; g.beginPath();
      g.arc(w*.42,h*.28,7,0,7); g.arc(w*.58,h*.28,7,0,7); g.fill(); }
    else if(hatKind==='travel'){ g.beginPath(); g.ellipse(w*.5,h*.15,w*.34,h*.06,0,0,7); g.fill();
      g.beginPath(); g.arc(w*.5,h*.15,w*.17,Math.PI,0); g.fill();
      g.fillStyle='#8a5a30'; g.fillRect(w*.68,h*.5,w*.2,h*.3); }
    else { g.beginPath(); g.arc(w*.5,h*.19,w*.17,Math.PI,0); g.fill();
      g.fillStyle='#e8e2d4'; g.beginPath(); g.arc(w*.5,h*.32,w*.12,0,Math.PI); g.fill(); }
    if(mug){ g.fillStyle='#c9a35f'; g.fillRect(w*.66,h*.58,w*.16,h*.18);
      g.fillStyle='#f7e7bd'; g.beginPath(); g.ellipse(w*.74,h*.58,w*.09,h*.035,0,0,7); g.fill(); }
  },256,320,scale);
}
const patronSprites={
  drunk:patronSprite({robe:'#a34a3a',hat:'#3a5a8a',skin:'#e8a878',hatKind:'bandana',mug:true},1.3),
  traveler:patronSprite({robe:'#3a6e5a',hat:'#c9b078',skin:'#e8b98a',hatKind:'travel'},1.55),
  regular:patronSprite({robe:'#5a5a6e',hat:'#4a4a55',skin:'#d9a878',hatKind:'cap',mug:true},1.3),
};
// Patrons were seated behind tabletops (lower body cut by table discs);
// now standing clear of tables, feet +.05.
patronSprites.drunk.position.set(3.1,.86,-.2);
patronSprites.traveler.position.set(5.95,1.02,2.9);
patronSprites.regular.position.set(-3.3,.86,3.9);
const catSprite=texSprite('assets/characters/cat/south.png',.85,.565,10);
catSprite.position.set(-6.0,.47,1.9); // clear of round table + barrel
box(.18,1.7,1.5,0x8a6a3f,-6.7,1.25,-3);

// ---------- Idle breathing (v1.1.1) ----------
// Every character breathes: scaleY 1.000-1.015, bob +/-.01m, sway ~.01rad,
// period ~2.4s phase-offset per character (core/idle.js). Speaker's breath
// damps while talk bounce carries motion; battle stance breathes faster/
// deeper; dummy slower (hover). prefers-reduced-motion = still.
// Offsets are cleared at tick start and re-applied after lookAt/movement,
// so they compose with tweens instead of being overwritten by lookAt
// (which previously erased every rotation.z reaction tween).
const REDUCED_MOTION=matchMedia('(prefers-reduced-motion: reduce)').matches;
const IDLES=[];
function registerIdle(mesh,opts={}){
  mesh.userData.idle={height:mesh.userData.height??2,lastY:0,talkT0:-1e9,
    talkAmp:.08,reactT0:-1e9,reactKind:null,actionScaleY:1,...opts};
  IDLES.push(mesh); return mesh;
}
registerIdle(player,{period:2.4,phase:0});
registerIdle(dummy,{period:3.8,phase:1.1,bobAmp:.025,breathAmp:.008,swayAmp:.008});
registerIdle(afuSprite,{period:2.6,phase:1.3});
registerIdle(momSprite,{period:2.8,phase:2.6});
registerIdle(innkeeperSprite,{period:2.5,phase:.7});
registerIdle(bardSprite,{period:2.2,phase:2.0,bobAmp:.016,swayAmp:.016});
registerIdle(patronSprites.drunk,{period:2.3,phase:.4,swayAmp:.014});
registerIdle(patronSprites.traveler,{period:2.7,phase:1.9});
registerIdle(patronSprites.regular,{period:2.9,phase:3.1});
registerIdle(catSprite,{period:1.8,phase:.9,bobAmp:.006,breathAmp:.01,swayAmp:.02});
function triggerTalk(mesh,amp=.08){ if(mesh?.userData.idle){
  mesh.userData.idle.talkT0=performance.now(); mesh.userData.idle.talkAmp=amp; } }
function triggerReact(mesh,kind){ if(mesh?.userData.idle){
  mesh.userData.idle.reactT0=performance.now(); mesh.userData.idle.reactKind=kind; } }
function speakerMesh(){
  return {afu:afuSprite,mom:momSprite,bard:bardSprite,innkeeper:innkeeperSprite,
    cat:catSprite,...patronSprites}[state.npc]??null;
}
function clearIdleOffsets(){
  for(const m of IDLES){ m.position.y-=m.userData.idle.lastY; m.userData.idle.lastY=0; }
}
function applyIdle(t){
  const now=performance.now(), speaker=state.mode==='talk'?speakerMesh():null;
  for(const m of IDLES){
    const u=m.userData.idle;
    const o=idleOffset(t,{...u,reduced:REDUCED_MOTION,talk:m===speaker,
      battle:state.mode==='battle'&&(m===player||m===dummy)});
    m.scale.y=u.actionScaleY*o.scaleY;
    const talk=REDUCED_MOTION?0:talkBounce(now-u.talkT0,550,u.talkAmp);
    u.lastY=o.yOffset+feetCompensation(o.scaleY,u.height)*u.actionScaleY+talk;
    m.position.y+=u.lastY;
    m.rotation.z=o.sway+reactionLean(u.reactKind,now-u.reactT0,REDUCED_MOTION);
  }
}
const maneki=texSprite('assets/props/maneki-neko.png',.7,.767); maneki.position.set(2.6,1.65,-5.1);
const parol=texSprite('assets/props/parol-lantern.png',1.1,.839); parol.position.set(-3,3.9,-2);
const parol2=texSprite('assets/props/parol-lantern.png',.9,.839); parol2.position.set(3.4,4.0,-3.4);
const andon=texSprite('assets/props/andon-lantern.png',.8,.722); andon.position.set(-4.4,1.5,-1.5);
box(.16,2.2,1.3,0x3a2617,-6.75,1.1,1.5);

const lantern=new THREE.Mesh(new THREE.SphereGeometry(.22,10,8),
  new THREE.MeshBasicMaterial({color:0xffc978}));
lantern.position.set(0,3.6,-1); scene.add(lantern);
const dustGeo=new THREE.BufferGeometry();
dustGeo.setAttribute('position',new THREE.BufferAttribute(
  new Float32Array(Array.from({length:240},()=> (Math.random()-.5)*12)),3));
const dust=new THREE.Points(dustGeo,new THREE.PointsMaterial({color:0xffe0b3,size:.035,transparent:true,opacity:.55}));
dust.position.y=2; scene.add(dust);
const keys={}; const stickVec={x:0,y:0};
addEventListener('keydown',e=>{
  if(/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName||'')){
    if(e.key==='Escape') e.target.blur();
    return;
  }
  if(e.key==='Escape'){ exitToExplore(); return; }
  keys[e.key.toLowerCase()]=true;
  if(e.key.toLowerCase()==='e') interact();
  if(state.phase==='dodge' && e.key.startsWith('Arrow')){ e.preventDefault(); if(!e.repeat) answerDodge(e.key); }
});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);

// touch stick + swipe dodge (responsive: mouse + touch)
const stick=$('stick'), knob=$('knob'); let stickId=null, swipeStart=null;
stick.addEventListener('pointerdown',e=>{stickId=e.pointerId;stick.setPointerCapture(e.pointerId);moveStick(e);});
stick.addEventListener('pointermove',e=>{if(e.pointerId===stickId)moveStick(e);});
const endStick=()=>{stickId=null;stickVec.x=stickVec.y=0;knob.style.left='32px';knob.style.top='32px';};
stick.addEventListener('pointerup',endStick); stick.addEventListener('pointercancel',endStick);
function moveStick(e){
  const r=stick.getBoundingClientRect();
  let dx=(e.clientX-(r.left+r.width/2))/(r.width/2), dy=(e.clientY-(r.top+r.height/2))/(r.height/2);
  const len=Math.hypot(dx,dy); if(len>1){dx/=len;dy/=len;}
  stickVec.x=dx; stickVec.y=dy;
  knob.style.left=(32+dx*30)+'px'; knob.style.top=(32+dy*30)+'px';
}
canvas.addEventListener('pointerdown',e=>swipeStart={x:e.clientX,y:e.clientY});
canvas.addEventListener('pointerup',e=>{
  if(!swipeStart) return;
  const dx=e.clientX-swipeStart.x, dy=e.clientY-swipeStart.y; swipeStart=null;
  if(state.phase!=='dodge'||Math.hypot(dx,dy)<36) return;
  answerDodge(Math.abs(dx)>Math.abs(dy)?(dx<0?'ArrowLeft':'ArrowRight'):(dy<0?'ArrowUp':'ArrowDown'));
});
$('interactBtn').addEventListener('click',interact);
$('notebookBtn').addEventListener('click',showNotebook);
$('closeNotebook').addEventListener('click',()=>$('notebook').classList.add('hidden'));
$('resetBtn').addEventListener('click',()=>{
  if(!confirm('Reset all progress? Mastery, meters, vocab and quest will be cleared.')) return;
  autosaver.cancel(); saveStorage.clear();
  state.mastery=createMastery(DIRECTIONS.map(d=>d.id));
  state.affection=0; state.approval=0; state.vocab=new Set();
  state.questDone=false; state.hasFish=false; state.seen=new Set();
  state.unlocks={afu:[],mom:[]}; state.pairSession=null; state.songSession=null;
  state.cellarCleared=false; state.cellarRun=null; state.patronIdx={}; state.cards={};
  state.hiraganaSeen=new Set(); state.kanaSession=null; state.drawKana=null;
  $('kanaPanel').classList.add('hidden');
  state.npcIdx={afu:0,mom:0};
  setMeters(); $('notebook').classList.add('hidden');
});

// World renders low-res, then sprites (layer 1) draw on top at full res,
// depth-tested against the upscaled world so furniture still hides them.
let pixelK=0; // screen pixels per art pixel, 0 = native
const worldRT=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,magFilter:THREE.NearestFilter,minFilter:THREE.NearestFilter,depthTexture:new THREE.DepthTexture(1,1)});
const blitCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const blitMat=new THREE.ShaderMaterial({
  uniforms:{color:{value:worldRT.texture},depth:{value:worldRT.depthTexture},size:{value:new THREE.Vector2(1,1)}},
  depthFunc:THREE.AlwaysDepth,
  vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`uniform sampler2D color,depth; uniform vec2 size;
    void main(){ vec2 uv=gl_FragCoord.xy/size; gl_FragColor=texture2D(color,uv); gl_FragDepth=texture2D(depth,uv).x;
    #include <colorspace_fragment>
    }`});
const blit=new THREE.Mesh(new THREE.PlaneGeometry(2,2),blitMat); blit.frustumCulled=false;
function renderFrame(){
  if(!pixelK){ camera.layers.enableAll(); renderer.render(scene,camera); return; }
  camera.layers.set(0); renderer.setRenderTarget(worldRT); renderer.render(scene,camera);
  renderer.setRenderTarget(null); renderer.render(blit,blitCam);
  const bg=scene.background; scene.background=null; renderer.autoClear=false;
  camera.layers.set(1); renderer.render(scene,camera);
  scene.background=bg; renderer.autoClear=true;
}

function resize(){
  pixelK=pixelBase&&Math.max(1,Math.round(Math.min(innerWidth,innerHeight)*devicePixelRatio/pixelBase)); // integer upscale
  renderer.setPixelRatio(pixelK?devicePixelRatio:Math.min(devicePixelRatio,2));
  renderer.setSize(innerWidth,innerHeight,false);
  if(pixelK){
    const buf=renderer.getDrawingBufferSize(new THREE.Vector2());
    worldRT.setSize(Math.ceil(buf.x/pixelK),Math.ceil(buf.y/pixelK));
    blitMat.uniforms.size.value.set(worldRT.width*pixelK,worldRT.height*pixelK);
  }
  camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize',resize); resize();
$('resSelect').value=String(pixelBase);
$('resSelect').addEventListener('change',e=>{ pixelBase=+e.target.value; try{ localStorage.setItem(RES_KEY,e.target.value); }catch(err){} resize(); });
function setNav(open){ const n=$('sidenav'); n.classList.toggle('open',open); n.inert=!open; $('menuBtn').setAttribute('aria-expanded',open); }
$('menuBtn').addEventListener('click',()=>setNav(!$('sidenav').classList.contains('open')));
$('closeNav').addEventListener('click',()=>setNav(false));
$('toolbar').addEventListener('click',e=>{ if(e.target.closest('button')) setNav(false); });
addEventListener('keydown',e=>{ if(e.key==='Escape') setNav(false); });

// ---------- Animation (items 2-7, procedural) ----------
const tweens=[]; let shake=0;
const ease=t=>1-Math.pow(1-t,3);
function tween(dur,fn,done){ tweens.push({t0:performance.now(),dur,fn,done}); }
function moveTo(obj,to,dur,done){
  const from=obj.position.clone();
  tween(dur,k=>obj.position.lerpVectors(from,to,ease(k)),done);
}
const particles=[];
function burst(pos,color=0xc9a35f,n=26){
  for(let i=0;i<n;i++){
    const m=new THREE.Mesh(new THREE.BoxGeometry(.06,.06,.06),
      new THREE.MeshBasicMaterial({color}));
    m.position.copy(pos);
    m.userData.v=new THREE.Vector3((Math.random()-.5)*3,Math.random()*2.6,(Math.random()-.5)*3);
    scene.add(m); particles.push({m,life:1});
  }
}
function flash(obj,color=0xff4444){
  const mat=obj.material; mat.color.set(color);
  setTimeout(()=>mat.color.set(0xffffff),160);
}

// ---------- Game flow ----------
function setBars(){
  $('playerHp').style.width=clamp(state.playerHp,0,100)+'%';
  $('dummyHp').style.width=clamp(state.dummyHp,0,100)+'%';
}
function say(line,sub=''){
  $('dialogue').classList.remove('hidden');
  $('line').textContent=line; $('subline').textContent=sub;
}
function choices(list){
  $('typedRow').classList.add('hidden');
  const boxEl=$('choices'); boxEl.innerHTML='';
  for(const c of list){
    const b=document.createElement('button'); b.type='button';
    b.innerHTML=c.label+(c.dmg?`<span class="dmg">${c.dmg}</span>`:'');
    b.addEventListener('click',()=>{ c.fn(); scheduleSave(); }); boxEl.appendChild(b);
  }
}
// Free-typing reply (WanaKana-style romaji->kana): production instead
// of recognition. Live kana preview; checked vs correct/bonk replies.
let typedHandler=null;
function showTyped(correct,bonk,onKind){
  const row=$('typedRow'), input=$('typedInput');
  input.value=''; $('typedKana').textContent='';
  row.classList.remove('hidden');
  typedHandler=()=>{
    const kind=checkTypedAnswer(input.value,correct,bonk);
    row.classList.add('hidden'); onKind(kind);
  };
}
$('typedInput').addEventListener('input',e=>{
  $('typedKana').textContent=toKana(e.target.value);
});
$('typedInput').addEventListener('keydown',e=>{
  if(e.key==='Enter'&&typedHandler) typedHandler();
});
$('typedBtn').addEventListener('click',()=>typedHandler&&typedHandler());
const BATTLE_X=-.85; // player stands left of dummy so sprites do not overlap in arena camera
function exitToExplore(){
  if(!$('kanaPanel').classList.contains('hidden')){ closeKanaDojo(); return; }
  if(!$('notebook').classList.contains('hidden')){ $('notebook').classList.add('hidden'); return; }
  if(state.mode==='battle') endBattle();
  else if(state.mode==='talk') closeTalk();
}
// Single nearest-interactable resolver: prompt label and E/tap action
// always agree, truly nearest within its radius wins (no fixed priority).
function nearestInteractable(){
  const cands=[
    {pos:afuSprite.position,r:2.4,label:'Af-chan と話す',run:()=>talkNpc('afu')},
    {pos:momSprite.position,r:2.4,label:'お母さんと話す',run:()=>talkNpc('mom')},
    {pos:bardSprite.position,r:2.4,label:'Bard と話す ♪',run:talkBard},
    ...patrons.filter(pt=>patronSprites[pt.id]).map(pt=>({
      pos:patronSprites[pt.id].position,r:2.4,label:`${pt.name} と話す`,
      run:()=>talkPatron(pt.id)})),
    ...examinables.map(e=>({pos:e.pos,r:2.4,label:e.label,run:e.run})),
    {pos:dummy.position,r:3.0,label:'案山子と話す Talk to the dummy',run:null}, // battle, below
  ];
  let best=null,bd=Infinity;
  for(const c of cands){ const d=player.position.distanceTo(c.pos);
    if(d<c.r&&d<bd){bd=d;best=c;} }
  return best;
}
function interact(){
  if(state.mode!=='explore'||state.busy) return;
  const near=nearestInteractable();
  if(!near) return;
  if(near.run) return near.run();
  state.mode='battle'; state.playerHp=100; state.dummyHp=100; setBars(); setPlayerDir(2);
  for(const tb of tables) moveTo(tb.top,new THREE.Vector3(tb.x*1.45,.95,tb.z),900);
  moveTo(player,new THREE.Vector3(BATTLE_X,PLAYER_Y,.6),600);
  triggerReact(dummy,'hop');
  tween(900,k=>{ dummy.position.y=DUMMY_Y+Math.sin(k*Math.PI)*.85; },
    ()=>{dummy.position.y=DUMMY_Y;});
  say('かかしだ。にほんごで たたかおう！','I am the scarecrow. Let us fight in Japanese! Dodge the direction I call.');
  speak('かかしだ。日本語で戦おう！');
  choices([{label:'はじめる Start',fn:()=>nextAttack()},
    {label:'あ ひらがな道場 Hiragana dojo',fn:openKanaDojo},
    ...(strokeSet.size?[{label:'漢字練習 Kanji practice (N5)',fn:startKanjiPractice}]:[]),
    {label:'やめる Leave',fn:endBattle}]);
}
function scaffold(d){ return scaffoldText(d,state.mastery); }
function nextAttack(repeat=null){
  if(state.mode!=='battle') return;
  if(state.dummyHp<=0) return win();
  if(state.playerHp<=0) return lose();
  const d=repeat||DIRECTIONS[Math.floor(Math.random()*DIRECTIONS.length)];
  state.current=d; state.seen.add(d.id); state.phase='dodge'; state.busy=false;
  const m=state.mastery[d.id];
  state.windowMs=dodgeWindowMs(state.mastery,d.id,!!repeat);
  state.deadline=performance.now()+state.windowMs;
  $('timerWrap').classList.remove('hidden');
  say(scaffold(d), repeat?`Slower: ${d.kana} = ${d.gloss}. Dodge ${d.gloss}!`:'Dodge! Arrows / swipe');
  speak(d.kana, repeat?.6:.9);
  choices(DIRECTIONS.map(x=>({label:`${x.kanji} ${x.kana}`,fn:()=>answerDodge(x.key)})));
}
function answerDodge(key){
  if(state.phase!=='dodge'||state.busy) return;
  // Deadline grace: a correct input landing just after the timer frame
  // still counts as a dodge (zero HP loss); timeout only bonks if no
  // correct input arrived within the grace window.
  if(key==='timeout'&&performance.now()<state.deadline+180) return;
  state.busy=true; state.phase=null; $('timerWrap').classList.add('hidden');
  choices([]); // clear stale dodge buttons so they cannot answer twice
  const d=state.current;
  if(key===d.key){
    setBars(); // successful dodge = zero HP loss, bar reasserted
    recordSuccess(state.mastery,d.id); fsrs('direction:'+d.id,'good'); scheduleSave();
    if(state.cellarRun){
      recordCellarRound(state.cellarRun,true);
      const tx2=BATTLE_X+(d.id==='left'?-1.2:d.id==='right'?1.2:0);
      const sx2=player.position.x;
      tween(180,k=>{player.position.x=sx2+(tx2-sx2)*ease(k);});
      if(state.cellarRun.done){ state.cellarRun=null; setTimeout(finishCellar,500); }
      else { say('よけた！',`Echo round ${state.cellarRun.clearedRounds}/${CELLAR_ROUNDS} cleared. Listen…`);
        speak('よけた！');
        setTimeout(()=>{if(state.mode!=='battle')return;
          player.position.set(BATTLE_X,PLAYER_Y,.6); nextAttack();},900); }
      return;
    }
    const tx=BATTLE_X+(d.id==='left'?-1.2:d.id==='right'?1.2:0);
    // down = crouch: y .95 with squash, feet stay above floor (was y .62,
    // bottom -.43m, sliced by floor). up = hop clear of the ground.
    const ty=d.id==='up'?1.72:d.id==='down'?.95:PLAYER_Y;
    const sx=player.position.x;
    tween(180,k=>{ player.position.x=sx+(tx-sx)*ease(k);
      player.position.y=PLAYER_Y+(ty-PLAYER_Y)*ease(k)+Math.sin(k*Math.PI)*.22;
      player.userData.idle.actionScaleY=1-Math.sin(k*Math.PI)*.12; },
      ()=>{player.userData.idle.actionScaleY=1;});
    say('よけた！ こんどは へんじだ。','You dodged! Now riposte: reply in Japanese for more damage, translate for less.');
    speak('よけた！');
    setTimeout(riposte,650);
  }else{
    fsrs('direction:'+d.id,'wrong');
    if(!state.cellarRun) state.playerHp-=12; setBars(); shake=.35; flash(player);
    triggerReact(dummy,'bonkArm');
    moveTo(player,new THREE.Vector3(player.position.x,PLAYER_Y,player.position.z+.6),220);
    say(`ぼん！ ${d.kanji}は「${d.gloss}」だ。`,'Bonk! Listen again, slower.');
    speak(d.kana,.55);
    setTimeout(()=>{if(state.mode!=='battle')return;player.position.y=PLAYER_Y;nextAttack(d);},1300);
  }
}
function riposte(){
  if(state.mode!=='battle') return;
  const d=state.current, others=shuffle(DIRECTIONS.filter(x=>x.id!==d.id));
  state.phase='riposte'; state.busy=false;
  const opts=shuffle([
    {label:d.reply,dmg:'Reply · then draw, 15-35 damage',fn:()=>startDraw()},
    {label:others[0].reply,dmg:'Reply · then draw, 15-35 damage',fn:()=>hit(0,false)},
    {label:`"${d.gloss}"`,dmg:'Translate · 15 damage',fn:()=>hit(15,true)},
    {label:`"${others[1].gloss}"`,dmg:'Translate · 15 damage',fn:()=>hit(0,false)},
  ]);
  choices(opts);
}
function hit(dmg,correct){
  if(state.phase!=='riposte'||state.busy) return;
  state.busy=true; state.phase=null;
  const d=state.current;
  if(correct){
    state.dummyHp-=dmg; recordSuccess(state.mastery,d.id); fsrs('direction:'+d.id,'good'); scheduleSave();
    shake=dmg>=25?.5:.3; flash(dummy,0xffe08a);
    burst(dummy.position.clone().add(new THREE.Vector3(0,.3,0)));
    triggerReact(dummy,'hit');
    tween(320,k=>{ dummy.position.z=-3.6-Math.sin(k*Math.PI)*.35; },
      ()=>{dummy.position.z=-3.6;});
    say(dmg>=25?'いい へんじだ！':'あたった！',`${d.kanji} ${d.kana} = ${d.gloss} · ${dmg} damage`);
    speak(d.reply);
  }else{
    fsrs('direction:'+d.id,'wrong');
    state.playerHp-=8;
    say(`ちがう。${d.kanji}は「${d.gloss}」。`,'Wrong. Bonk. It repeats next round.');
    speak(d.kana,.6);
  }
  setBars(); choices([]);
  setTimeout(()=>{if(state.mode!=='battle')return;player.position.set(BATTLE_X,PLAYER_Y,.6);nextAttack();},1250);
}
function win(){
  state.phase=null; choices([]);
  say('まけた… すごいな。','I lost… impressive. (English leaks through when it is pleased.)');
  speak('負けた。すごいな。');
  choices([{label:'もう一度 Again',fn:()=>{state.dummyHp=100;state.playerHp=100;setBars();nextAttack();}},
           {label:'酒場へ Back to tavern',fn:endBattle}]);
}
function lose(){
  state.phase=null; choices([]);
  say('だいじょうぶか？ ゆっくり やろう。','Are you okay? Let us go slower.');
  choices([{label:'もう一度 Again',fn:()=>{state.dummyHp=100;state.playerHp=100;setBars();nextAttack();}},
           {label:'酒場へ Back to tavern',fn:endBattle}]);
}
function endBattle(){
  state.mode='explore'; state.phase=null; state.busy=false; state.npc=null;
  state.cellarRun=null; setCellarTint(false);
  for(const tb of tables) moveTo(tb.top,new THREE.Vector3(tb.x,.95,tb.z),700);
  $('dialogue').classList.add('hidden'); $('timerWrap').classList.add('hidden');
  $('drawPanel').classList.add('hidden');
  $('speaker').textContent='案山子 (かかし)';
  player.position.set(0,PLAYER_Y,1.2);
}
function cardLabel(id){
  if(id.startsWith('direction:')){ const d=DIRECTIONS.find(x=>x.id===id.slice(10));
    return d?`${d.kanji} ${d.kana} (${d.gloss})`:id; }
  if(id.startsWith('kanji:')) return `漢字 ${id.slice(6)} draw`;
  if(id.startsWith('kana:')){ const k=kanaInfo(id.slice(5));
    return `あ ${id.slice(5)}${k?' ('+k.romaji+')':''}`; }
  if(id.startsWith('vocab:')) return id.slice(6);
  if(id.startsWith('phrase:')) return id.slice(7).replace(':',' #');
  if(id.startsWith('song:')) return `♪ ${id.slice(5)}`;
  return id;
}
function renderDueQueue(){
  const due=dueCards(state.cards), total=Object.keys(state.cards).length;
  const next=nextDueAt(state.cards);
  $('dueQueue').innerHTML=`<b>復習 Review (FSRS)</b> — ${due.length} due now / ${total} cards`+
    (due.length?`<br>${due.slice(0,8).map(c=>cardLabel(c.id)).join(' · ')}`+
      `<br>Daily review at the notice board 掲示板.`:
      total?`<br>Next due ${new Date(next).toLocaleString()}`:
      '<br>Answer in battle/dialogue to start review cards.');
}
$('dictSearch').addEventListener('input',e=>{
  const q=e.target.value.trim(), box=$('dictResults');
  if(!q){ box.innerHTML=''; return; }
  if(!dictionary.size){ box.innerHTML='<div class="dictEntry">Dictionary data not loaded (offline / file://). Tavern vocab below still works.</div>'; return; }
  const hits=dictionary.search(q,6);
  box.innerHTML=hits.length?hits.map(w=>`<div class="dictEntry"><b>${w.word}</b> ${w.reading} · ${w.romaji} · ${w.level}
    <span>${(w.meanings||[]).join('; ')}</span>
    ${w.example?`<span>${w.example.ja}<br>${w.example.en}</span>`:''}</div>`).join('')
    :'<div class="dictEntry">No match in N5+N4 dictionary.</div>';
});
function showNotebook(){
  renderDueQueue();
  const kp=kanaProgress(state.mastery,state.hiraganaSeen);
  $('words').innerHTML=`<div class="word"><b>あ</b><span>hiragana dojo (dummy)</span>
    <span>${kp.introduced}/${kp.total} introduced · ${kp.mastered} mastered · katakana gate 90% mastered${kp.katakanaReady?' — ready ★':''}</span></div>`
    +DIRECTIONS.map(d=>`
    <div class="word"><b>${d.kanji}</b><span>${d.kana} · ${d.romaji}</span>
    <span>${state.seen.has(d.id)?d.gloss:'??? — meet it in battle'}</span>
    <span>Mastery ${state.mastery[d.id]}</span></div>`).join('')
    +VOCAB.map(v=>`<div class="word"><b>${v[0]}</b><span>${v[1]}</span><span>${state.vocab.has(v[0])?v[2]:'??? — find it in the tavern'}</span></div>`).join('')
    +songWords(songs).map(w=>`<div class="word"><b>${w.word}</b><span>${w.kana} · ${w.romaji}</span><span>${state.vocab.has(w.word)?w.gloss+' ♪':'??? — learn it from the bard'}</span><span>Mastery ${state.mastery['song:'+w.word]||0}</span></div>`).join('')
    +patrons.map(pt=>`<div class="word"><b>${pt.word[0]}</b><span>${pt.word[1]}</span><span>${state.vocab.has(pt.word[0])?pt.word[2]+' · '+pt.name:'??? — talk to '+pt.name}</span><span>Mastery ${state.mastery['patron:'+pt.id]||0}</span></div>`).join('')
    +`<div class="word"><b>${CELLAR_WORD[0]}</b><span>${CELLAR_WORD[1]}</span><span>${state.cellarCleared?'★ cellar cleared':'??? — cellar door inscription, '+CELLAR_VOCAB_NEED+' words'}</span></div>`
    +(dictionary.size?dictionary.townWordPool('N4',6).map(w=>
      `<div class="word"><b>${w.word}</b><span>${w.reading} · ${w.romaji} · ${w.level} town preview</span><span>${(w.meanings||[]).join('; ')}</span></div>`).join(''):'')
    +`<div class="word"><b>何と言いますか</b><span>nan to iimasu ka</span>
      <span>How do you say it? — これは日本語で何と言いますか？</span></div>`;
  $('notebook').classList.remove('hidden');
}


// ---------- Kanji drawing strike (v0.2, item 7) ----------
const drawCanvas=$('drawCanvas'), dctx=drawCanvas.getContext('2d');
let drawn=[], drawing=false, drawStart=0;
function drawStrokes(){
  return state.drawTarget?.strokes||strokesForDirection(state.current,strokeSet);
}
function ghostLevel(d){
  const id=state.drawTarget?.masteryId||d?.id;
  return coreGhostLevel(state.mastery,id);
}
function renderGhost(progress=1){
  const d=state.current, lvl=ghostLevel(d), W=drawCanvas.width;
  const ref=drawStrokes();
  dctx.clearRect(0,0,W,W);
  dctx.strokeStyle='#00000018'; dctx.lineWidth=1;
  dctx.beginPath(); dctx.moveTo(W/2,0); dctx.lineTo(W/2,W); dctx.moveTo(0,W/2); dctx.lineTo(W,W/2); dctx.stroke();
  if(lvl>0){
    dctx.strokeStyle='rgba(90,58,30,.35)'; dctx.lineWidth=13; dctx.lineCap='round'; dctx.lineJoin='round';
    ref.forEach((stroke,i)=>{
      if(i/ref.length>progress) return;
      dctx.beginPath();
      stroke.forEach(([x,y],j)=> j?dctx.lineTo(x*W,y*W):dctx.moveTo(x*W,y*W));
      dctx.stroke();
      if(lvl===2){ dctx.fillStyle='#a33'; dctx.font='bold 20px sans-serif';
        dctx.fillText(String(i+1),stroke[0][0]*W+10+(i%2)*22,stroke[0][1]*W-8-Math.floor(i/2)*4); }
    });
  }
  dctx.strokeStyle='#241812'; dctx.lineWidth=11; dctx.lineCap='round'; dctx.lineJoin='round';
  for(const stroke of drawn){
    dctx.beginPath();
    stroke.forEach(([x,y],j)=> j?dctx.lineTo(x*W,y*W):dctx.moveTo(x*W,y*W));
    dctx.stroke();
  }
}
function learnedKanjiChars(){
  const chars=new Set(DIRECTIONS.map(d=>d.kanji));
  for(const w of state.vocab) for(const ch of w) if(strokeSet.has(ch)) chars.add(ch);
  return [...chars];
}
function startDraw(){
  if(state.phase!=='riposte'||state.busy) return;
  state.busy=true; state.phase='draw'; drawn=[]; drawStart=performance.now();
  const d=state.current;
  // Half the time, draw a random learned N5 kanji (KanjiVG) instead of
  // the direction kanji; fallback is the direction's own strokes.
  state.drawTarget=null; state.drawPractice=false;
  if(strokeSet.size&&Math.random()<.5){
    const pick=strokeSet.randomKanji(learnedKanjiChars());
    if(pick) state.drawTarget={char:pick.char,strokes:pick.strokes,
      masteryId:'kanji:'+pick.char};
  }
  const targetChar=state.drawTarget?.char||d.kanji;
  say(`書け！ ${targetChar}`,'Draw it. Stroke order matters. Faster draw, harder strike.');
  speak('書け！');
  choices([]);
  $('drawPanel').classList.remove('hidden');
  $('drawHint').textContent=ghostLevel(d)===2?'Trace the ghost, follow the numbers':
    ghostLevel(d)===1?'Ghost only':'From memory';
  const t0=performance.now();
  (function demo(){
    const k=(performance.now()-t0)/1100;
    if(state.phase!=='draw') return;
    renderGhost(Math.min(k,1));
    if(k<1) requestAnimationFrame(demo);
  })();
}
function canvasPoint(e){
  const r=drawCanvas.getBoundingClientRect();
  return [clamp((e.clientX-r.left)/r.width,0,1),clamp((e.clientY-r.top)/r.height,0,1)];
}
drawCanvas.addEventListener('pointerdown',e=>{drawing=true;drawn.push([canvasPoint(e)]);
  drawCanvas.setPointerCapture(e.pointerId);});
drawCanvas.addEventListener('pointermove',e=>{ if(!drawing) return;
  drawn[drawn.length-1].push(canvasPoint(e)); renderGhost(1); });
drawCanvas.addEventListener('pointerup',()=>{drawing=false;renderGhost(1);});
function scoreDraw(){
  return scoreStrokes(drawn,drawStrokes(),(performance.now()-drawStart)/1000);
}
$('drawDone').addEventListener('click',()=>{
  if(state.phase!=='draw') return;
  const r=scoreDraw();
  $('drawPanel').classList.add('hidden');
  const target=state.drawTarget;
  if(target){ if(!(state.drawKana&&r.grade==='C')) recordSuccess(state.mastery,target.masteryId);
    fsrs(target.masteryId,r.grade==='C'?'bonk':'good'); scheduleSave(); }
  if(state.drawKana){
    const {kana,cb}=state.drawKana; state.drawKana=null;
    state.phase=null; state.busy=false; state.drawTarget=null;
    speak(kana,.7); scheduleSave(); cb(r); return;
  }
  if(state.drawPractice){
    state.drawPractice=false; state.phase=null; state.busy=false;
    const info=dictionary.kanjiInfo(target.char);
    say(`${r.grade}！ ${target.char}`,
      `Grade ${r.grade} (${r.why})${info?` · ${info.level} · ${(info.meanings||[]).join(', ')} · on ${(info.onyomi||[]).join(' ')} kun ${(info.kunyomi||[]).join(' ')}`:''}`);
    choices([{label:'もう一字 Another kanji',fn:startKanjiPractice},
             {label:'酒場へ Back to tavern',fn:endBattle}]);
    return;
  }
  state.phase='riposte'; state.busy=false;
  say(`${r.grade}！`,'');
  hit(r.dmg,true);
  $('subline').textContent=target
    ?`${target.char} · grade ${r.grade} (${r.why}) · ${r.dmg} damage`
    :`${state.current.kanji} ${state.current.kana} = ${state.current.gloss} · grade ${r.grade} (${r.why}) · ${r.dmg} damage`;
  state.drawTarget=null;
});
// Standalone N5 kanji writing practice from the dummy menu.
function startKanjiPractice(){
  const pick=strokeSet.randomKanji(learnedKanjiChars());
  if(!pick) return;
  state.drawTarget={char:pick.char,strokes:pick.strokes,masteryId:'kanji:'+pick.char};
  state.drawPractice=true; state.phase='draw'; state.busy=false;
  drawn=[]; drawStart=performance.now();
  say(`書け！ ${pick.char}`,'Kanji practice (KanjiVG stroke order). Trace, then Strike.');
  choices([]);
  $('drawPanel').classList.remove('hidden');
  $('drawHint').textContent=ghostLevel(null)===2?'Trace the ghost, follow the numbers':
    ghostLevel(null)===1?'Ghost only':'From memory';
  const t0=performance.now();
  (function demo(){
    const k=(performance.now()-t0)/1100;
    if(state.phase!=='draw') return;
    renderGhost(Math.min(k,1));
    if(k<1) requestAnimationFrame(demo);
  })();
}



// ---------- v1.2.0 Hiragana dojo (dummy menu) ----------
// Lesson: 5 new kana/session, see+hear -> trace (KanjiVG strokes) ->
// sound recall (no romaji) -> confusable pairs -> word reading.
// Dakuten/combos unlock after all 46 basic introduced; katakana gates
// at 90% basic mastered (note only, not built). FSRS kana:* cards.
function kanaExtraWords(){
  return [...(dictionary.vocab||[]),
    ...VOCAB.map(v=>({word:v[0],reading:v[1],gloss:v[2]}))];
}
function openKanaDojo(){
  say('ひらがな道場だ。','Hiragana first: 46 basic, then dakuten + combos. Romaji fades as you learn.');
  speak('ひらがなを まなぼう');
  choices([]);
  $('kanaPanel').classList.remove('hidden');
  renderKanaChart();
  kanaStage(`<div class="bigKana">あ</div>
    <div class="kanaPrompt">Lesson = 5 new kana: see + hear, trace the strokes,
    recall by sound (no romaji), read real words. Tap any chart kana to hear + trace it.</div>`);
}
function closeKanaDojo(){
  $('kanaPanel').classList.add('hidden');
  state.kanaSession=null; state.drawKana=null;
  $('drawPanel').classList.add('hidden');
  if(state.mode==='battle') endBattle();
}
$('closeKana').addEventListener('click',closeKanaDojo);
function kanaStage(html){ $('kanaStage').innerHTML=html; }
function kanaMasteryClass(kana){
  const m=state.mastery[kanaId(kana)]||0;
  return m>=3?'m3':m>=2?'m2':m>=1?'m1':'';
}
function renderKanaChart(){
  const p=kanaProgress(state.mastery,state.hiraganaSeen);
  const due=dueCards(state.cards).filter(c=>c.id.startsWith('kana:')).length;
  $('kanaProgress').innerHTML=
    `<b>基本 Basic ${p.introduced}/${p.total} introduced · ${p.mastered} mastered</b>`+
    ` · 濁音 dakuten + 拗音 combos ${p.dakutenUnlocked?'unlocked ★':'locked — introduce all 46 basic first'}`+
    `<br>カタカナ Katakana gate: 90% basic mastered (${Math.ceil(p.total*p.katakanaGate)}/${p.total})`+
    `${p.katakanaReady?' — <b>ready ★</b> (katakana mode comes next)':''}`+
    (due?` · <b>${due} kana due for review</b>`:'');
  const cell=k=>{
    const locked=!kanaUnlocked(k,state.mastery,state.hiraganaSeen);
    const op=romajiOpacity(state.mastery[kanaId(k.kana)]||0);
    return `<button type="button" class="kanaCell ${kanaMasteryClass(k.kana)}${locked?' locked':''}"
      data-kana="${k.kana}" ${locked?'disabled':''}><b>${k.kana}</b>
      <span style="opacity:${op}">${op?k.romaji:'&nbsp;'}</span></button>`;
  };
  const section=(title,rows)=>`<div><div class="kanaSectionTitle">${title}</div>`+
    rows.map(r=>`<div class="kanaRow">${r.kana.map(cell).join('')}</div>`).join('')+'</div>';
  $('kanaChart').innerHTML=
    section('基本 46 Basic — あ か さ た な は ま や ら わ/ん',HIRAGANA_ROWS)+
    section('濁音・半濁音 Dakuten — unlocks after basic',DAKUTEN_ROWS)+
    section('拗音 Combos — unlocks after basic',COMBO_ROWS);
  $('kanaChart').querySelectorAll('.kanaCell:not([disabled])').forEach(b=>
    b.addEventListener('click',()=>kanaCellTap(b.dataset.kana)));
}
function kanaCellTap(kana){
  const info=kanaInfo(kana); if(!info) return;
  state.hiraganaSeen.add(kana); scheduleSave();
  speak(kana,.65);
  const op=romajiOpacity(state.mastery[kanaId(kana)]||0);
  kanaStage(`<div class="bigKana">${kana}</div>
    <div class="kanaRomaji" style="opacity:${op}">${op?info.romaji:'(romaji faded — you know this one)'}</div>
    <div class="kanaPrompt">${info.row} row · mastery ${state.mastery[kanaId(kana)]||0}</div>
    <div class="kanaChoices">
      <button type="button" class="wordChoice" id="kanaHear">聞く Hear</button>
      <button type="button" class="wordChoice" id="kanaTrace">書く Trace strokes</button>
    </div>`);
  $('kanaHear').addEventListener('click',()=>speak(kana,.65));
  $('kanaTrace').addEventListener('click',()=>startKanaTrace(kana,r=>{
    kanaStage(`<div class="bigKana">${kana}</div>
      <div class="kanaPrompt">Grade ${r.grade} (${r.why}) · ${info.romaji}</div>`);
    renderKanaChart();
  }));
  renderKanaChart();
}
function startKanaTrace(kana,cb){
  const strokes=strokesForKana(kana,kanaStrokeSet);
  if(!strokes){ // offline/file:// fallback: no stroke data loaded
    kanaStage(`<div class="bigKana">${kana}</div>
      <div class="kanaPrompt">Stroke data not loaded (offline). Say it aloud, trace it in the air, then continue.</div>
      <div class="kanaChoices"><button type="button" class="wordChoice" id="kanaTraceSkip">つぎ Next</button></div>`);
    speak(kana,.65);
    $('kanaTraceSkip').addEventListener('click',()=>cb({grade:'-',why:'no stroke data'}));
    return;
  }
  state.drawTarget={char:kana,strokes,masteryId:kanaId(kana)};
  state.drawKana={kana,cb}; state.drawPractice=false;
  state.phase='draw'; state.busy=false; drawn=[]; drawStart=performance.now();
  $('drawTitle').textContent=`書け！ ${kana}`;
  $('drawHint').textContent=ghostLevel(null)===2?'Trace the ghost, follow the numbers':
    ghostLevel(null)===1?'Ghost only':'From memory';
  choices([]);
  $('drawPanel').classList.remove('hidden');
  const t0=performance.now();
  (function demo(){
    const k=(performance.now()-t0)/1100;
    if(state.phase!=='draw') return;
    renderGhost(Math.min(k,1));
    if(k<1) requestAnimationFrame(demo);
  })();
}
function startKanaSession(steps,label){
  if(!steps.length){ kanaStage(`<div class="kanaPrompt">${label}</div>`); return; }
  state.kanaSession={steps,idx:0,score:0,total:0,requeued:new Set()};
  nextKanaStep();
}
function kanaFeedback(html,correct){
  const s=state.kanaSession;
  kanaStage(html+`<div class="kanaChoices">
    <button type="button" class="wordChoice" id="kanaNext">${correct?'正解！':'つぎ'} Next</button></div>`);
  $('kanaNext').addEventListener('click',()=>{ s.idx++; nextKanaStep(); });
  renderKanaChart();
}
function nextKanaStep(){
  const s=state.kanaSession;
  if(!s) return;
  if(s.idx>=s.steps.length){
    const p=kanaProgress(state.mastery,state.hiraganaSeen);
    kanaStage(`<div class="bigKana">終</div>
      <div class="kanaPrompt">Lesson done — ${s.score}/${s.total} correct.
      Basic ${p.introduced}/${p.total} introduced, ${p.mastered} mastered.
      ${p.dakutenUnlocked?'Dakuten + combos unlocked ★':''}
      ${p.katakanaReady?'Katakana gate reached ★':''}</div>`);
    state.kanaSession=null; renderKanaChart(); scheduleSave();
    speak('おつかれさま');
    return;
  }
  const step=s.steps[s.idx], info=step.kana?kanaInfo(step.kana):null;
  if(step.type==='intro'){
    state.hiraganaSeen.add(step.kana); scheduleSave();
    speak(step.kana,.65);
    kanaStage(`<div class="bigKana">${step.kana}</div>
      <div class="kanaRomaji">${info.romaji}</div>
      <div class="kanaPrompt">New kana — ${info.row} row. Listen, say it, then trace it.
      Romaji shows this first time only.</div>
      <div class="kanaChoices">
        <button type="button" class="wordChoice" id="kanaHear">聞く Hear again</button>
        <button type="button" class="wordChoice" id="kanaNext">書く Trace</button>
      </div>`);
    $('kanaHear').addEventListener('click',()=>speak(step.kana,.65));
    $('kanaNext').addEventListener('click',()=>{ s.idx++; nextKanaStep(); });
    renderKanaChart();
  }else if(step.type==='trace'){
    startKanaTrace(step.kana,r=>{
      const ok=r.grade!=='C'&&r.grade!=='-';
      if(r.grade!=='-'){ s.total++; if(ok) s.score++; }
      kanaFeedback(`<div class="bigKana">${step.kana}</div>
        <div class="kanaPrompt">Grade ${r.grade} (${r.why}) · ${info.romaji}</div>`,ok);
    });
  }else if(step.type==='recall'||step.type==='confusable'){
    speak(step.kana,.65);
    const opts=buildKanaChoices(step.kana,state.hiraganaSeen);
    kanaStage(`<div class="kanaPrompt">${step.type==='confusable'
      ?'似た字 — look-alike drill. ':'聞いて — listen. '}Which kana did you hear? (no romaji)</div>
      <div class="kanaChoices">${opts.map(k=>
        `<button type="button" data-kana="${k}">${k}</button>`).join('')}
        <button type="button" class="wordChoice" id="kanaHear">聞く Hear again</button></div>`);
    $('kanaHear').addEventListener('click',()=>speak(step.kana,.65));
    $('kanaStage').querySelectorAll('[data-kana]').forEach(b=>
      b.addEventListener('click',()=>{
        const ok=b.dataset.kana===step.kana;
        s.total++; if(ok) s.score++;
        if(ok){ recordSuccess(state.mastery,kanaId(step.kana)); fsrs(kanaId(step.kana),'good'); }
        else{
          fsrs(kanaId(step.kana),'wrong');
          const key=step.type+step.kana;
          if(!s.requeued.has(key)){ s.requeued.add(key); s.steps.push(step); }
        }
        scheduleSave(); speak(step.kana,.65);
        kanaFeedback(`<div class="bigKana">${step.kana}</div>
          <div class="kanaPrompt">${ok?'正解！':'ちがう — it was'} ${step.kana} = ${info.romaji}
          ${step.partner?`· look-alike: ${step.partner} = ${kanaInfo(step.partner).romaji}`:''}</div>`,ok);
      }));
  }else if(step.type==='word'){
    const w=step.word;
    const distractors=shuffle(KANA_WORD_BANK.filter(x=>x.gloss!==w.gloss)).slice(0,3);
    const opts=shuffle([w,...distractors]);
    kanaStage(`<div class="bigKana" style="font-size:clamp(40px,9vw,72px)">${w.reading}</div>
      <div class="kanaPrompt">読んで — read the word. What does it mean?</div>
      <div class="kanaChoices">${opts.map(o=>
        `<button type="button" class="wordChoice" data-gloss="${o.gloss}">${o.gloss}</button>`).join('')}</div>`);
    $('kanaStage').querySelectorAll('[data-gloss]').forEach(b=>
      b.addEventListener('click',()=>{
        const ok=b.dataset.gloss===w.gloss;
        s.total++; if(ok){ s.score++; if(w.word) state.vocab.add(w.word); }
        scheduleSave(); speak(w.reading,.7);
        kanaFeedback(`<div class="bigKana" style="font-size:clamp(40px,9vw,72px)">${w.reading}</div>
          <div class="kanaPrompt">${ok?'正解！':'ちがう —'} ${w.reading} (${w.romaji}) = ${w.gloss}</div>`,ok);
      }));
  }
}
$('kanaLessonBtn').addEventListener('click',()=>{
  const lesson=buildLesson(state.mastery,state.hiraganaSeen,kanaExtraWords());
  startKanaSession(lesson.steps,'Nothing to learn yet.');
});
$('kanaConfusableBtn').addEventListener('click',()=>{
  const steps=buildConfusableDrill(state.hiraganaSeen);
  startKanaSession(steps,
    'Confusable pairs unlock as you meet them: ぬ/め (な/ま rows), れ/わ (ら/わ), は/ほ (は row), る/ろ (ら row). Do a lesson first.');
});
$('kanaReviewBtn').addEventListener('click',()=>{
  const due=dueCards(state.cards).filter(c=>c.id.startsWith('kana:'));
  startKanaSession(due.slice(0,10).map(c=>({type:'recall',kana:c.id.slice(5)})),
    'No kana due. FSRS schedules reviews after lessons — come back later.');
});


// ---------- v0.3.0 Af-chan + mom ----------
state.npc=null; state.npcIdx={afu:0,mom:0};
function speakAs(text,npc){
  try{ const u=new SpeechSynthesisUtterance(text); u.lang='ja-JP';
    u.pitch=npc.pitch; u.rate=npc.rate;
    const v=speechSynthesis.getVoices().find(v=>v.lang.startsWith('ja'));
    if(v)u.voice=v; speechSynthesis.cancel(); speechSynthesis.speak(u);
  }catch(e){}
}
function setMeters(){
  $('affection').style.width=state.affection+'%';
  $('approval').style.width=state.approval+'%';
  const na=nextThreshold(state.affection), nm=nextThreshold(state.approval);
  $('affectionLabel').textContent=na?`Af-chan ♥→${na}`:'Af-chan ♥ MAX';
  $('approvalLabel').textContent=nm?`お母さん→${nm}`:'お母さん MAX';
  const open=registerUnlocked(state.affection,state.approval);
  $('registerBtn').disabled=!open;
  $('registerBtn').title=open?'Paired casual vs respectful practice'
    :`Needs affection and approval ${REGISTER_MIN}+ (now ${state.affection}/${state.approval})`;
}
function talkNpc(kind){
  const npc=npcs[kind]; state.npc=kind; state.mode='talk';
  const pending=pendingUnlock(state[npc.meter],state.unlocks[kind]);
  if(pending!==null&&unlockScene(npc,pending)) return playUnlockScene(kind,pending);
  state.phase='talk';
  const built=buildChoices({phrases:npc.data},state.npcIdx[kind]);
  const {line,sub,gloss}=built;
  $('speaker').textContent=npc.name;
  say(line,`${sub} · Reply: "${gloss}" · phrases unvalidated`);
  speakAs(line,npc);
  const sprite=kind==='afu'?afuSprite:momSprite;
  triggerTalk(sprite,.09);
  choices(built.choices.map(c=>({label:c.label,fn:()=>answerNpc(c.kind)})));
  showTyped(built.correct,built.register,kind=>answerNpc(kind));
}
function answerNpc(kind){
  if(state.phase!=='talk') return;
  state.phase=null;
  fsrs(`phrase:${state.npc}:${state.npcIdx[state.npc]%npcs[state.npc].data.length}`,kind);
  const npc=npcs[state.npc];
  const sprite=state.npc==='afu'?afuSprite:momSprite;
  if(kind==='good'){
    state[npc.meter]=applyMeter(state[npc.meter],'good');
    burst(sprite.position.clone().add(new THREE.Vector3(0,.7,0)),
      state.npc==='afu'?0xff8fb3:0xc5e08a,16);
    triggerReact(sprite,'good');
  }else if(kind==='bonk'){
    state[npc.meter]=applyMeter(state[npc.meter],'bonk');
    triggerReact(sprite,'bonk');
  }
  setMeters(); scheduleSave();
  const [line,sub,correct,gloss]=npc.data[state.npcIdx[state.npc]%npc.data.length];
  say(npc[kind],kind==='good'?`+4 ${npc.meter} · "${correct}" = ${gloss}`:
    kind==='bonk'?`Register bonk −2. Say: 「${correct}」`:`No gain. Say: 「${correct}」= ${gloss}`);
  speakAs(npc[kind],npc);
  state.npcIdx[state.npc]++;
  choices([{label:'つづける Continue',fn:()=>talkNpc(state.npc)},
           {label:'酒場へ Back',fn:()=>{state.mode='explore';state.npc=null;
             $('speaker').textContent='案山子 (かかし)';
             $('dialogue').classList.add('hidden');}}]);
}


// ---------- v0.8.0 unlock scenes + paired register practice ----------
function playUnlockScene(kind,threshold,lineIdx=0){
  const npc=npcs[kind], scene=unlockScene(npc,threshold);
  state.npc=kind; state.mode='talk'; state.phase='unlock';
  const [line,gloss]=scene.lines[lineIdx];
  $('speaker').textContent=`${npc.name} ★${threshold} ${scene.title}`;
  say(line,`${gloss} · scene unvalidated`);
  speakAs(line,npc);
  const sprite=kind==='afu'?afuSprite:momSprite;
  burst(sprite.position.clone().add(new THREE.Vector3(0,.9,0)),
    kind==='afu'?0xff8fb3:0xc5e08a,22);
  const last=lineIdx>=scene.lines.length-1;
  choices([{label:last?'ありがとう Continue':'つづける Continue',fn:()=>{
    if(!last) return playUnlockScene(kind,threshold,lineIdx+1);
    state.unlocks=markUnlocked(state.unlocks,kind,threshold); scheduleSave();
    say('★ 解放！',`Unlocked: ${npc.name} ${threshold} scene "${scene.title}".`);
    choices([{label:'つづける Continue',fn:()=>talkNpc(kind)},
             {label:'酒場へ Back',fn:closeTalk}]);
  }}]);
}
function startRegisterPractice(){
  if(state.mode!=='explore'||state.busy) return;
  if(!registerUnlocked(state.affection,state.approval)) return;
  state.pairSession=createPairSession(registerPairs,state.registerIdx);
  state.registerIdx=(state.registerIdx+1)%Math.max(registerPairs.length,1);
  state.mode='talk';
  nextPairStep();
}
function nextPairStep(){
  const built=buildPairChoices(state.pairSession);
  if(!built) return finishRegisterPractice();
  const npc=npcs[built.npc]; state.npc=built.npc; state.phase='register';
  $('speaker').textContent=`${npc.name} · ${built.register==='casual'?'casual':'respectful'}`;
  say(built.data.line,
    `${built.data.sub} · Say: "${built.pair.meaning}" · ${built.register} register · phrases unvalidated`);
  speakAs(built.data.line,npc);
  choices(built.choices.map(c=>({label:c.label,fn:()=>answerPairStep(c.kind)})));
  showTyped(built.data.correct,built.data.bonk,kind=>answerPairStep(kind));
}
function answerPairStep(kind){
  if(state.phase!=='register') return;
  state.phase=null;
  const r=answerPair(state.pairSession,kind);
  if(!r) return finishRegisterPractice();
  state[r.meter]=applyPairMeter(state[r.meter],kind);
  setMeters(); scheduleSave();
  const npc=npcs[r.npc];
  const sprite=r.npc==='afu'?afuSprite:momSprite;
  if(kind==='good') burst(sprite.position.clone().add(new THREE.Vector3(0,.7,0)),
    r.npc==='afu'?0xff8fb3:0xc5e08a,14);
  else if(kind==='bonk')
    triggerReact(sprite,'bonk');
  say(npc[kind],
    `${kind==='good'?`+2 ${r.meter}`:kind==='bonk'?'Register bonk −2':'No gain'} · 「${r.correct}」= ${r.gloss} · ${r.note}`);
  speakAs(npc[kind],npc);
  choices([{label:r.done?'おわり Finish':'つづける Continue',
    fn:()=>r.done?finishRegisterPractice():nextPairStep()},
           {label:'酒場へ Back',fn:closeTalk}]);
}
function finishRegisterPractice(){
  const s=state.pairSession; state.pairSession=null; state.phase=null;
  const good=s?s.results.filter(r=>r.kind==='good').length:0;
  const total=s?s.results.length:0;
  const waiting=['afu','mom'].filter(k=>
    pendingUnlock(state[npcs[k].meter],state.unlocks[k])!==null)
    .map(k=>npcs[k].name);
  $('speaker').textContent='練習 Register practice';
  say('お疲れさま！',
    `Register practice done: ${good}/${total} correct register.`+
    (waiting.length?` ★ Unlock scene waiting with ${waiting.join(' and ')} — go talk.`:''));
  choices([{label:'酒場へ Back',fn:closeTalk}]);
}
$('registerBtn').addEventListener('click',startRegisterPractice);



// ---------- v1.0.0 patrons (meter-free, register variety) ----------
function talkPatron(id){
  const patron=patrons.find(pt=>pt.id===id); if(!patron) return;
  state.npc=id; state.mode='talk'; state.phase='patron';
  const idx=state.patronIdx[id]||0;
  const built=buildChoices({phrases:patron.data},idx);
  $('speaker').textContent=`${patron.name} · ${patron.register}`;
  say(built.line,`${built.sub} · Reply: "${built.gloss}" · phrases unvalidated`);
  speakAs(built.line,patron);
  const sp=patronSprites[id];
  triggerTalk(sp,.07);
  choices(built.choices.map(c=>({label:c.label,fn:()=>answerPatron(c.kind)})));
  showTyped(built.correct,built.register,kind=>answerPatron(kind));
}
function answerPatron(kind){
  if(state.phase!=='patron') return;
  state.phase=null;
  const patron=patrons.find(pt=>pt.id===state.npc); if(!patron) return closeTalk();
  fsrs(`phrase:${patron.id}:${(state.patronIdx[patron.id]||0)%patron.data.length}`,kind);
  const sp=patronSprites[patron.id];
  const idx=state.patronIdx[patron.id]||0;
  const [, ,correct,gloss]=patron.data[idx%patron.data.length];
  let note='';
  if(kind==='good'){
    const isNew=patronReward(state,patron);
    burst(sp.position.clone().add(new THREE.Vector3(0,.7,0)),0xffd98a,14);
    note=`"${correct}" = ${gloss} · ${patron.word[0]} (${patron.word[1]}) = ${patron.word[2]}${isNew?' added to notebook':''}`;
  }else if(kind==='bonk'){
    triggerReact(sp,'bonk');
    note=`Register bonk. Say: 「${correct}」(${patron.register})`;
  }else note=`No gain. Say: 「${correct}」= ${gloss}`;
  scheduleSave();
  say(patron[kind],note);
  speakAs(patron[kind],patron);
  state.patronIdx[patron.id]=idx+1;
  choices([{label:'つづける Continue',fn:()=>talkPatron(patron.id)},
           {label:'酒場へ Back',fn:closeTalk}]);
}

// ---------- v0.9.0 song-lyrics bard ----------
const BARD={pitch:1.1,rate:.7};
function talkBard(){
  state.npc='bard'; state.mode='talk'; state.phase='songPick';
  $('speaker').textContent='吟遊詩人 Bard ♪';
  say('歌を聞くかい？','Want to hear a song? Listen, guess the meaning, fill the missing word. Lyrics unvalidated.');
  speakAs('歌を聞くかい？',BARD);
  triggerReact(bardSprite,'sway3'); triggerTalk(bardSprite,.05);
  choices([...songs.map(song=>({label:`♪ ${song.title} ${song.romaji}`,
      fn:()=>startSong(song)})),
    {label:'酒場へ Back',fn:closeTalk}]);
}
function startSong(song){
  state.songSession=createSongSession(song,songs);
  say(`♪ ${song.title}`,`${song.romaji} · ${song.origin} · ${song.lines.length} lines`);
  choices([{label:'はじめる Start',fn:nextSongGuess},{label:'やめる Back',fn:talkBard}]);
}
function singLine(line){ speakAs(line.japanese,{pitch:BARD.pitch,rate:.55}); }
function nextSongGuess(){
  const built=buildGuessChoices(state.songSession);
  if(!built) return finishSong();
  state.phase='songGuess';
  const {line}=built, n=state.songSession.index+1, total=state.songSession.song.lines.length;
  $('speaker').textContent=`♪ ${state.songSession.song.title} ${n}/${total}`;
  say(line.japanese,`${line.kana} · ${line.romaji} · What does it mean?`);
  singLine(line);
  burst(bardSprite.position.clone().add(new THREE.Vector3(0,.9,0)),0xf2d38a,12);
  choices([...built.choices.map(c=>({label:c.label,fn:()=>answerSongGuess(c.kind)})),
    {label:'♪ もう一度 Hear again',fn:()=>singLine(line)}]);
}
function answerSongGuess(kind){
  if(state.phase!=='songGuess') return;
  const r=answerGuess(state.songSession,kind);
  if(!r) return;
  state.phase='songGuessFeedback';
  say(r.correct?'正解！':'ちがう…',`"${r.line.japanese}" = ${r.gloss}`);
  speakAs(r.correct?'正解！':'違う',BARD);
  choices([{label:'つづける Continue',fn:nextSongCloze},{label:'酒場へ Back',fn:closeTalk}]);
}
function nextSongCloze(){
  const built=buildClozeChoices(state.songSession);
  if(!built) return finishSong();
  state.phase='songCloze';
  say(clozeText(built.line),
    `${built.line.romaji} · Fill the missing word · "${built.line.gloss}"`);
  choices([...built.choices.map(c=>({label:c.label,fn:()=>answerSongCloze(c.kind)})),
    {label:'♪ もう一度 Hear again',fn:()=>singLine(built.line)}]);
}
function answerSongCloze(kind){
  if(state.phase!=='songCloze') return;
  const r=answerCloze(state.songSession,kind);
  if(!r) return;
  state.phase='songReveal';
  // Word enters vocab/mastery on reveal either way; correct earns point.
  const isNew=!state.vocab.has(r.word.word);
  state.vocab.add(r.word.word);
  if(r.correct) recordSuccess(state.mastery,'song:'+r.word.word);
  fsrs('song:'+r.word.word,r.correct?'good':'wrong');
  scheduleSave();
  say(r.line.japanese,
    `${r.correct?'正解！':'答えは「'+r.word.surface+'」'} · ${r.word.word} (${r.word.kana} · ${r.word.romaji}) = ${r.word.gloss}`+
    `${isNew?' · added to notebook':''} · score ${r.score.points}/${r.score.max}`);
  singLine(r.line);
  burst(bardSprite.position.clone().add(new THREE.Vector3(0,.9,0)),
    r.correct?0xf2d38a:0x9a8a7a,16);
  choices([{label:'つづける Continue',fn:()=>{
      const adv=nextSongLine(state.songSession);
      if(!adv||adv.done) finishSong(); else nextSongGuess(); }},
    {label:'酒場へ Back',fn:closeTalk}]);
}
function finishSong(){
  const s=state.songSession; state.phase=null;
  const score=s?{points:s.results.reduce((n,r)=>n+(r.guess?1:0)+(r.cloze?1:0),0),
    max:s.song.lines.length*2}:{points:0,max:0};
  const title=s?s.song.title:'';
  state.songSession=null;
  $('speaker').textContent='吟遊詩人 Bard ♪';
  say('いい歌だったね。',`"${title}" done: ${score.points}/${score.max}. Cloze words are in your notebook. Replay any time.`);
  speakAs('いい歌だったね',BARD);
  choices([{label:'もう一曲 Another song',fn:talkBard},{label:'酒場へ Back',fn:closeTalk}]);
}

// Daily FSRS review at the notice board: recall check per due card.
function startDailyReview(queue){
  if(!queue.length){
    say('復習おわり！','Review done. Cards rescheduled by FSRS.');
    choices([{label:'酒場へ Back',fn:closeTalk}]); return;
  }
  state.phase='review';
  const card=queue[0];
  $('speaker').textContent='掲示板 復習';
  say(cardLabel(card.id),
    `Due review · reps ${card.reps} · lapses ${card.lapses}. Do you remember it? Say it aloud, then grade honestly.`);
  choices([
    {label:'覚えてる Remembered',fn:()=>{recordReview(state.cards,card.id,Grade.Good);
      scheduleSave(); startDailyReview(queue.slice(1));}},
    {label:'簡単 Easy',fn:()=>{recordReview(state.cards,card.id,Grade.Easy);
      scheduleSave(); startDailyReview(queue.slice(1));}},
    {label:'忘れた Forgot',fn:()=>{recordReview(state.cards,card.id,Grade.Again);
      scheduleSave(); startDailyReview(queue.slice(1));}},
    {label:'酒場へ Back',fn:closeTalk},
  ]);
}
// ---------- v0.4.0 room build-outs ----------
const examinables=[
 {id:'board',pos:new THREE.Vector3(-6.4,1.2,-3),label:'掲示板を読む Read notice board',
  run(){ state.mode='talk'; state.phase='board'; $('speaker').textContent='掲示板';
    const due=dueCards(state.cards);
    say('「猫を探しています。魚を持ってきてください。」',
      'Notice: "Looking for a cat. Please bring fish."'+(due.length?` 復習 ${due.length} review card(s) due (FSRS).`:''));
    choices([...(due.length?[{label:`復習 Daily review (${due.length} due)`,
        fn:()=>startDailyReview(due.slice(0,5))}]:[]),
      ...shuffle([
      {label:'Cat lost, bring fish',fn:()=>{state.questDone=true;state.vocab.add('猫');state.vocab.add('魚');
        say('クエスト開始！','Quest unlocked: find the tavern cat, it wants fish. 猫・魚 added to notebook.');
        choices([{label:'酒場へ Back',fn:closeTalk}]);}},
      {label:'Shop closed, bring money',fn:()=>{say('ちがう…','Wrong reading. 猫 = cat, 魚 = fish.');
        choices([{label:'酒場へ Back',fn:closeTalk}]);}},
      {label:'Sake for sale, cheap',fn:()=>{say('ちがう…','Wrong reading. 探しています = looking for.');
        choices([{label:'酒場へ Back',fn:closeTalk}]);}},
    ])]); }},
 {id:'innkeeper',pos:new THREE.Vector3(1.05,1.04,-4.3),label:'店主と話す Talk to innkeeper',
  run(){ state.mode='talk'; state.phase='inn'; state.npc='innkeeper'; $('speaker').textContent='店主';
    say('いらっしゃい。何にしますか？','Welcome. What will you have? The menu is underspecified on purpose: ask a clarification question.');
    choices(shuffle([
      {label:'魚はありますか？ (Do you have fish?)',fn:()=>{state.vocab.add('魚');
        say('ありますよ。どうぞ。','We do. Here you are. Fish obtained for the cat.');
        state.hasFish=true; choices([{label:'酒場へ Back',fn:closeTalk}]);}},
      {label:'水をください (Water please)',fn:()=>{state.vocab.add('水');
        say('はい、水です。','Here is water. 水 added to notebook.');
        choices([{label:'酒場へ Back',fn:closeTalk}]);}},
      {label:'酒をください (Sake please)',fn:()=>{state.vocab.add('酒');
        say('はい、酒です。飲み過ぎに注意してください。','Sake. Careful not to overdo it. 酒 added.');
        choices([{label:'酒場へ Back',fn:closeTalk}]);}},
      {label:'何がおすすめですか？ (What do you recommend?)',fn:()=>{state.vocab.add('店');
        say('今日は魚がおすすめです。','Fish today. 店 added to notebook.');
        choices([{label:'酒場へ Back',fn:closeTalk}]);}},
    ])); }},
 {id:'cat',pos:new THREE.Vector3(-6.0,.47,1.9),label:'猫と話す Talk to cat',
  run(){ state.mode='talk'; state.phase='cat'; state.npc='cat'; $('speaker').textContent='猫';
    say('にゃあ…','The cat stares. It only responds to correct Japanese.');
    choices(shuffle([
      {label:'魚、どうぞ (Fish, here you go)',fn:()=>{
        if(state.hasFish){ state.vocab.add('猫');
          say('にゃーん！ごろごろ…','Purring. Quest complete. The cat approves of your Japanese.');
          burst(catSprite.position.clone().add(new THREE.Vector3(0,.6,0)),0xffd98a,18);
        }else say('にゃ？','No fish. The cat is unimpressed. Check the notice board and innkeeper.');
        choices([{label:'酒場へ Back',fn:closeTalk}]);}},
      {label:'こんにちは (Hello)',fn:()=>{say('…','Ignored. It wants something specific.');
        choices([{label:'酒場へ Back',fn:closeTalk}]);}},
      {label:'水、どうぞ (Water, here)',fn:()=>{say('ふん。','Sniff. Not water. 魚 = fish.');
        choices([{label:'酒場へ Back',fn:closeTalk}]);}},
    ])); }},
 {id:'barrels',pos:new THREE.Vector3(5.6,.8,-3.5),label:'樽を調べる Examine barrels',
  run(){ state.mode='talk'; state.phase='barrel'; $('speaker').textContent='樽';
    const v=VOCAB[Math.floor(Math.random()*VOCAB.length)];
    say(`「${v[0]}」と書いてある。`,`Written on the barrel: ${v[0]} (${v[1]}). What does it mean?`);
    const others=shuffle(VOCAB.filter(x=>x[0]!==v[0])).slice(0,3);
    choices(shuffle([{label:v[2],fn:()=>{state.vocab.add(v[0]); fsrs('vocab:'+v[0],'good'); scheduleSave();
        say('正解！',`${v[0]} ${v[1]} = ${v[2]}. Added to notebook (${state.vocab.size}/8).`);
        choices([{label:'酒場へ Back',fn:closeTalk}]);}},
      ...others.map(o=>({label:o[2],fn:()=>{fsrs('vocab:'+v[0],'wrong'); scheduleSave(); say('ちがう。',`No. ${v[0]} ${v[1]} = ${v[2]}.`);
        choices([{label:'酒場へ Back',fn:closeTalk}]);}}))]));
  }},
 {id:'cellar',pos:new THREE.Vector3(-6.6,1.1,1.5),label:'地下室の扉 Cellar door',
  run(){ state.mode='talk'; state.phase='cellar'; $('speaker').textContent='地下室';
    if(canEnterCellar(state.vocab.size)){
      say('扉が開いた…',`The inscription accepts your notebook (${state.vocab.size} words). Below, the dummy's echo drills directions: ${CELLAR_ROUNDS} correct dodges to clear.${state.cellarCleared?' ★ Already cleared — drill again any time.':''}`);
      shake=.25;
      choices([{label:'地下へ Enter cellar',fn:enterCellar},
               {label:'酒場へ Back',fn:closeTalk}]);
    }else{
      say(`「言葉を${CELLAR_VOCAB_NEED}つ集めよ」`,`Inscription: "Gather ${CELLAR_VOCAB_NEED} words." You have ${state.vocab.size}. Examine barrels, read the board, order at the bar, talk to patrons.`);
      choices([{label:'酒場へ Back',fn:closeTalk}]);
    } }},
];
// ---------- v1.0.0 cellar drill (dummy echo, darker room) ----------
const roomLight={bg:0x1a120c,fire:60,lamp:35};
function setCellarTint(on){
  scene.background.set(on?0x07060a:roomLight.bg);
  scene.fog.color.set(on?0x07060a:roomLight.bg);
  lamp.intensity=on?7:roomLight.lamp;
}
function enterCellar(){
  state.cellarRun=createCellarRun();
  state.mode='battle'; state.playerHp=100; state.dummyHp=100; setBars(); setPlayerDir(2);
  setCellarTint(true);
  for(const tb of tables) moveTo(tb.top,new THREE.Vector3(tb.x*1.45,.95,tb.z),900);
  moveTo(player,new THREE.Vector3(BATTLE_X,PLAYER_Y,.6),600);
  $('speaker').textContent='地下室のこだま Cellar echo';
  say('こだまが呼ぶ…',`The echo calls directions in the dark. Dodge correctly ${CELLAR_ROUNDS} times to clear the cellar. Esc leaves.`);
  speak('地下へようこそ');
  choices([{label:'はじめる Start',fn:()=>nextAttack()},
           {label:'酒場へ Leave',fn:endBattle}]);
}
function finishCellar(){
  const isNew=cellarReward(state); scheduleSave();
  state.phase=null; choices([]);
  say('地下室クリア！',`Cellar cleared ★ ${CELLAR_WORD[0]} (${CELLAR_WORD[1]}) = ${CELLAR_WORD[2]}${isNew?' added to notebook':''} · stamp saved.`);
  speak('地下室クリア');
  burst(dummy.position.clone().add(new THREE.Vector3(0,.5,0)),0x9ad1ff,30);
  choices([{label:'酒場へ Back to tavern',fn:endBattle}]);
}
function closeTalk(){ state.mode='explore'; state.phase=null; state.npc=null; state.busy=false;
  state.pairSession=null; state.songSession=null;
  $('drawPanel').classList.add('hidden');
  $('speaker').textContent='案山子 (かかし)'; $('dialogue').classList.add('hidden'); }

// Furniture collision (explore only): circle colliders, player radius .3.
// Round tables r1.05, low table, barrels r.48; counter is an AABB.
const COLLIDERS=[[-4.4,-1.5,1.05],[4.6,.8,1.05],[-4.8,2.8,1.05],[-4.4,1.8,.85],
  [6,-3.4,.48],[5.2,-3.6,.48],[-6.2,3.8,.48],[6.1,-4.6,.5],[5.2,-4.8,.45],[-4.0,-4.35,.45],
  [3.1,-.2,.45],[5.95,2.9,.45],[-3.3,3.9,.45],
  [-4.4,.35,.4],[5.35,-4.2,.45],[1.05,-4.85,.45],[0,-3.6,.55],[-6.0,1.9,.3]];
function resolveCollisions(){
  for(const [cx,cz,r] of COLLIDERS){
    const dx=player.position.x-cx, dz=player.position.z-cz, min=r+.3;
    const d2=dx*dx+dz*dz;
    if(d2<min*min&&d2>1e-6){ const d=Math.sqrt(d2);
      player.position.x=cx+dx/d*min; player.position.z=cz+dz/d*min; }
  }
  // counter AABB x[1.7,6.7] z[-5.7,-4.7], expanded by player radius
  if(player.position.x>1.4&&player.position.x<7&&player.position.z>-6&&player.position.z<-4.4)
    player.position.z=-4.4;
}

// ---------- Loop ----------
const clock=new THREE.Clock();
function tick(){
  requestAnimationFrame(tick);
  const dt=Math.min(clock.getDelta(),.05), t=clock.elapsedTime;
  clearIdleOffsets(); // absolute Y logic below, idle re-applied at end
  flame.scale.y=1+Math.sin(t*11)*.18; fire.intensity=(state.cellarRun?16:55)+Math.sin(t*9)*10;
  lantern.position.x=Math.sin(t*.9)*.35; lantern.rotation.z=Math.sin(t*.9)*.2;
  dust.rotation.y=t*.015; dust.position.y=2+Math.sin(t*.4)*.15;
  for(let i=tweens.length-1;i>=0;i--){ const tw=tweens[i];
    const k=clamp((performance.now()-tw.t0)/tw.dur,0,1); tw.fn(k);
    if(k>=1){ tweens.splice(i,1); tw.done&&tw.done(); } }
  for(let i=particles.length-1;i>=0;i--){ const pt=particles[i];
    pt.life-=dt*1.4; pt.m.position.addScaledVector(pt.m.userData.v,dt);
    pt.m.userData.v.y-=6*dt; pt.m.rotation.x+=dt*7;
    if(pt.life<=0){ scene.remove(pt.m); particles.splice(i,1); } }
  if(shake>0) shake=Math.max(0,shake-dt*1.6);
  dummy.lookAt(camera.position.x,dummy.position.y,camera.position.z);
  player.lookAt(camera.position.x,player.position.y,camera.position.z);
  afuSprite.lookAt(camera.position.x,afuSprite.position.y,camera.position.z);
  momSprite.lookAt(camera.position.x,momSprite.position.y,camera.position.z);
  innkeeperSprite.lookAt(camera.position.x,innkeeperSprite.position.y,camera.position.z);
  catSprite.lookAt(camera.position.x,catSprite.position.y,camera.position.z);
  bardSprite.lookAt(camera.position.x,bardSprite.position.y,camera.position.z);
  for(const sp of Object.values(patronSprites))
    sp.lookAt(camera.position.x,sp.position.y,camera.position.z);
  facePlayer(afuSprite,'af-chan'); facePlayer(momSprite,'mom');
  facePlayer(innkeeperSprite,'innkeeper'); facePlayer(catSprite,'cat'); facePlayer(dummy,'dummy');

  if(state.mode==='explore'){
    let dx=(keys['d']||keys['arrowright']?1:0)-(keys['a']||keys['arrowleft']?1:0)+stickVec.x;
    let dz=(keys['s']||keys['arrowdown']?1:0)-(keys['w']||keys['arrowup']?1:0)+stickVec.y;
    const len=Math.hypot(dx,dz); if(len>1){dx/=len;dz/=len;}
    if(len>.1) faceMove(dx,dz);
    player.position.x=clamp(player.position.x+dx*dt*4.2,-6.2,6.2);
    player.position.z=clamp(player.position.z+dz*dt*4.2,-4.6,5.2);
    resolveCollisions();
    player.position.y=PLAYER_Y+(len>.1?Math.abs(Math.sin(t*9))*.07:0);
    const near=nearestInteractable();
    const nearWho=near?near.label:null;
    $('prompt').textContent=nearWho?`E / Tap — ${nearWho}`:'';
    $('prompt').classList.toggle('hidden',!nearWho);
    camera.position.lerp(new THREE.Vector3(player.position.x*.55,5.6,player.position.z+8.2),.06);
    camera.lookAt(player.position.x*.7,1.1,player.position.z-2.4);
  }else if(state.mode==='talk'){
    $('prompt').classList.add('hidden');
    // Dialogue camera: frame the speaker full-body, player over shoulder.
    // Examinables without a speaker frame the player (was: battle camera).
    const sp=speakerMesh()??player;
    const mid=sp.position.clone().add(player.position).multiplyScalar(.5);
    camera.position.lerp(new THREE.Vector3(mid.x,2.35,mid.z+6.0),.08);
    camera.lookAt(sp.position.x,1.15,sp.position.z);
  }else{
    $('prompt').classList.add('hidden');
    // Storm-style arena camera: behind player, dummy centered.
    camera.position.lerp(new THREE.Vector3(player.position.x*.55-.25,2.65,player.position.z+5.8),.08);
    camera.lookAt((player.position.x+dummy.position.x)/2,1.25,dummy.position.z);
    if(state.phase==='dodge'){
      const left=state.deadline-performance.now();
      $('timer').style.width=clamp(left/state.windowMs*100,0,100)+'%';
      if(left<=-180) answerDodge('timeout');
    }
  }
  applyIdle(t); // after lookAt: breathing/sway/reactions actually render
  if(shake>0){ camera.position.x+=(Math.random()-.5)*shake*.35;
    camera.position.y+=(Math.random()-.5)*shake*.35; }
  renderFrame();
}
// In-game recorder: canvas capture to WebM, downloads locally.
let recorder=null, recChunks=[];
$('recordBtn').addEventListener('click',()=>{
  if(recorder){ recorder.stop(); return; }
  try{
    const stream=canvas.captureStream(30);
    recorder=new MediaRecorder(stream,{mimeType:'video/webm'});
    recChunks=[];
    recorder.ondataavailable=e=>e.data.size&&recChunks.push(e.data);
    recorder.onstop=async()=>{
      const blob=new Blob(recChunks,{type:'video/webm'});
      await shareOrDownload(blob,`tavern-dummy-${captureTag()}.webm`,'video/webm');
      recorder=null; $('recordBtn').textContent='● Record';
    };
    recorder.start();
    $('recordBtn').textContent='■ Stop';
  }catch(e){ $('recordBtn').textContent='Record unsupported'; }
});
// Photo & clip sharing: Web Share API with download fallback.
// Gives AI PR review / automated testing direct visual context.
function captureTag(){
  const npc=state.npc?state.npc+'-':'';
  const phase=state.phase?state.phase+'-':'';
  return `${state.mode}-${npc}${phase}${new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')}`;
}
async function shareOrDownload(blob,name,type){
  const file=new File([blob],name,{type});
  if(navigator.canShare&&navigator.canShare({files:[file]})){
    try{ await navigator.share({files:[file],title:'Tavern Dummy',text:'Module Language Learning capture'}); return; }
    catch(e){ if(e.name==='AbortError') return; }
  }
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob); a.download=name; a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
function capturePhoto(){
  renderFrame();
  canvas.toBlob(async blob=>{
    if(blob) await shareOrDownload(blob,`tavern-dummy-${captureTag()}.png`,'image/png');
  },'image/png');
}
$('photoBtn').addEventListener('click',capturePhoto);
addEventListener('keydown',e=>{ if(/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName||'')) return;
  if(e.key==='p'||e.key==='P') capturePhoto(); });
setBars(); setMeters(); tick();
