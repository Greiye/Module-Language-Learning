import * as THREE from 'three';

// v0.1.0 vertical slice: HD-2D tavern room + talking training dummy.
// Dodge QTE = comprehension. Riposte = production (reply > translate).
const DIRECTIONS = [
  { id:'left',  kanji:'左', kana:'ひだり', romaji:'hidari', gloss:'left',       reply:'左ですね！', key:'ArrowLeft' },
  { id:'right', kanji:'右', kana:'みぎ',   romaji:'migi',   gloss:'right',      reply:'右ですね！', key:'ArrowRight' },
  { id:'up',    kanji:'上', kana:'うえ',   romaji:'ue',     gloss:'up / above', reply:'上ですね！', key:'ArrowUp' },
  { id:'down',  kanji:'下', kana:'した',   romaji:'shita',  gloss:'down / below',reply:'下ですね！', key:'ArrowDown' },
];
const state = {
  mode:'explore', playerHp:100, dummyHp:100,
  mastery:Object.fromEntries(DIRECTIONS.map(d=>[d.id,0])),
  seen:new Set(), current:null, deadline:0, windowMs:0, phase:null, busy:false,
};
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
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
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
box(14,5,.4,0x8a6a4a,0,2.5,-6.2); box(.4,5,12,0x7d5f42,-7,2.5,0); box(.4,5,12,0x7d5f42,7,2.5,0);
// beams, bar, tables, barrels, fireplace
for(const x of[-5,0,5]) box(.35,5,.35,0x4a2f18,x,2.5,-5.9);
box(5,1.15,1,0x5a3a1e,4.2,.58,-5.2); box(5.3,.14,1.25,0x8a5a30,4.2,1.22,-5.2);
for(const [x,z] of [[-4.4,-1.5],[4.6,.8],[-4.8,2.8]]){
  const top=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.05,.14,20),mat(0x8a5a30));
  top.position.set(x,.95,z); top.castShadow=top.receiveShadow=true; scene.add(top);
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
  const tex=new THREE.CanvasTexture(c); tex.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(scale,scale*h/w),
    new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide}));
  m.castShadow=true; scene.add(m); return m;
}
const player=sprite((g,w,h)=>{
  g.fillStyle='#2e4a6b'; g.beginPath(); g.moveTo(w*.5,h*.34); g.lineTo(w*.78,h*.96); g.lineTo(w*.22,h*.96); g.fill();
  g.fillStyle='#e8b98a'; g.beginPath(); g.arc(w*.5,h*.24,w*.17,0,7); g.fill();
  g.fillStyle='#241812'; g.beginPath(); g.arc(w*.5,h*.18,w*.18,Math.PI,0); g.fill();
  g.strokeStyle='#c9a35f'; g.lineWidth=13; g.beginPath(); g.moveTo(w*.72,h*.55); g.lineTo(w*.98,h*.28); g.stroke();
});
player.position.set(0,1.05,3.4);
const dummy=sprite((g,w,h)=>{
  g.strokeStyle='#6b4423'; g.lineWidth=17;
  g.beginPath(); g.moveTo(w*.5,h*.12); g.lineTo(w*.5,h*.97); g.stroke();
  g.beginPath(); g.moveTo(w*.08,h*.4); g.lineTo(w*.92,h*.4); g.stroke();
  g.fillStyle='#c9a35f'; g.beginPath(); g.ellipse(w*.5,h*.48,w*.27,h*.24,0,0,7); g.fill();
  g.strokeStyle='#8a6a3f'; g.lineWidth=6;
  for(let i=-2;i<3;i++){g.beginPath();g.moveTo(w*(.5+i*.1),h*.27);g.lineTo(w*(.5+i*.1),h*.69);g.stroke();}
  g.fillStyle='#e3c98f'; g.beginPath(); g.arc(w*.5,h*.15,w*.19,0,7); g.fill();
  g.fillStyle='#3a2617'; g.beginPath(); g.ellipse(w*.5,h*.05,w*.34,h*.07,0,0,7); g.fill();
  g.fillStyle='#241812'; g.beginPath(); g.arc(w*.43,h*.14,7,0,7); g.arc(w*.57,h*.14,7,0,7); g.fill();
  g.strokeStyle='#241812'; g.lineWidth=5; g.beginPath(); g.arc(w*.5,h*.19,w*.08,.2,Math.PI-.2); g.stroke();
  g.fillStyle='#a33'; g.fillRect(w*.36,h*.4,w*.28,16);
},256,340,1.9);
dummy.position.set(0,1.25,-3.6);

const keys={}; const stickVec={x:0,y:0};
addEventListener('keydown',e=>{
  keys[e.key.toLowerCase()]=true;
  if(e.key.toLowerCase()==='e') interact();
  if(state.phase==='dodge' && e.key.startsWith('Arrow')){ e.preventDefault(); answerDodge(e.key); }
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

function resize(){
  renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize',resize); resize();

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
  const boxEl=$('choices'); boxEl.innerHTML='';
  for(const c of list){
    const b=document.createElement('button'); b.type='button';
    b.innerHTML=c.label+(c.dmg?`<span class="dmg">${c.dmg}</span>`:'');
    b.addEventListener('click',c.fn); boxEl.appendChild(b);
  }
}
function nearDummy(){ return player.position.distanceTo(dummy.position)<2.6; }
function interact(){
  if(state.mode!=='explore'||!nearDummy()||state.busy) return;
  state.mode='battle'; state.playerHp=100; state.dummyHp=100; setBars();
  player.position.set(0,1.05,.6);
  say('かかしだ。にほんごで たたかおう！','I am the scarecrow. Let us fight in Japanese! Dodge the direction I call.');
  speak('かかしだ。日本語で戦おう！');
  choices([{label:'はじめる Start',fn:()=>nextAttack()},{label:'やめる Leave',fn:endBattle}]);
}
function scaffold(d){
  const m=state.mastery[d.id];
  if(m>=4) return `${d.kanji}！`;
  if(m>=2) return `${d.kanji}（${d.kana}）！`;
  return `${d.kanji}（${d.kana} · ${d.romaji}）！`;
}
function nextAttack(repeat=null){
  if(state.dummyHp<=0) return win();
  if(state.playerHp<=0) return lose();
  const d=repeat||DIRECTIONS[Math.floor(Math.random()*DIRECTIONS.length)];
  state.current=d; state.seen.add(d.id); state.phase='dodge'; state.busy=false;
  const m=state.mastery[d.id];
  state.windowMs=repeat?5200:clamp(4200-m*450,1800,4200);
  state.deadline=performance.now()+state.windowMs;
  $('timerWrap').classList.remove('hidden');
  say(scaffold(d), repeat?`Slower: ${d.kana} = ${d.gloss}. Dodge ${d.gloss}!`:'Dodge! Arrows / swipe');
  speak(d.kana, repeat?.6:.9);
  choices(DIRECTIONS.map(x=>({label:`${x.kanji} ${x.kana}`,fn:()=>answerDodge(x.key)})));
}
function answerDodge(key){
  if(state.phase!=='dodge'||state.busy) return;
  state.busy=true; state.phase=null; $('timerWrap').classList.add('hidden');
  const d=state.current;
  if(key===d.key){
    state.mastery[d.id]++;
    player.position.x=clamp(player.position.x+(d.id==='left'?-1.1:d.id==='right'?1.1:0),-2.4,2.4);
    player.position.y=d.id==='up'?1.55:d.id==='down'?.65:1.05;
    say('よけた！ こんどは へんじだ。','You dodged! Now riposte: reply in Japanese for more damage, translate for less.');
    speak('よけた！');
    setTimeout(riposte,650);
  }else{
    state.playerHp-=12; setBars();
    say(`ぼん！ ${d.kanji}は「${d.gloss}」だ。`,'Bonk! Listen again, slower.');
    speak(d.kana,.55);
    setTimeout(()=>{player.position.y=1.05;nextAttack(d);},1300);
  }
}
function riposte(){
  const d=state.current, others=shuffle(DIRECTIONS.filter(x=>x.id!==d.id));
  state.phase='riposte'; state.busy=false;
  const opts=shuffle([
    {label:d.reply,dmg:'Reply · 25 damage',fn:()=>hit(25,true)},
    {label:others[0].reply,dmg:'Reply · 25 damage',fn:()=>hit(0,false)},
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
    state.dummyHp-=dmg; state.mastery[d.id]++;
    dummy.rotation.z=.28; setTimeout(()=>dummy.rotation.z=0,260);
    say(dmg===25?'いい へんじだ！':'あたった！',`${d.kanji} ${d.kana} = ${d.gloss} · ${dmg} damage`);
    speak(d.reply);
  }else{
    state.playerHp-=8;
    say(`ちがう。${d.kanji}は「${d.gloss}」。`,'Wrong. Bonk. It repeats next round.');
    speak(d.kana,.6);
  }
  setBars(); choices([]);
  setTimeout(()=>{player.position.set(0,1.05,.6);nextAttack();},1250);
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
  state.mode='explore'; state.phase=null;
  $('dialogue').classList.add('hidden'); $('timerWrap').classList.add('hidden');
  player.position.set(0,1.05,1.2);
}
function showNotebook(){
  $('words').innerHTML=DIRECTIONS.map(d=>`
    <div class="word"><b>${d.kanji}</b><span>${d.kana} · ${d.romaji}</span>
    <span>${state.seen.has(d.id)?d.gloss:'??? — meet it in battle'}</span>
    <span>Mastery ${state.mastery[d.id]}</span></div>`).join('')
    +`<div class="word"><b>何と言いますか</b><span>nan to iimasu ka</span>
      <span>How do you say it? — これは日本語で何と言いますか？</span></div>`;
  $('notebook').classList.remove('hidden');
}

// ---------- Loop ----------
const clock=new THREE.Clock();
function tick(){
  requestAnimationFrame(tick);
  const dt=Math.min(clock.getDelta(),.05), t=clock.elapsedTime;
  flame.scale.y=1+Math.sin(t*11)*.18; fire.intensity=55+Math.sin(t*9)*10;
  dummy.position.y=1.25+Math.sin(t*1.6)*.05;
  dummy.lookAt(camera.position.x,dummy.position.y,camera.position.z);
  player.lookAt(camera.position.x,player.position.y,camera.position.z);

  if(state.mode==='explore'){
    let dx=(keys['d']||keys['arrowright']?1:0)-(keys['a']||keys['arrowleft']?1:0)+stickVec.x;
    let dz=(keys['s']||keys['arrowdown']?1:0)-(keys['w']||keys['arrowup']?1:0)+stickVec.y;
    const len=Math.hypot(dx,dz); if(len>1){dx/=len;dz/=len;}
    player.position.x=clamp(player.position.x+dx*dt*4.2,-6.2,6.2);
    player.position.z=clamp(player.position.z+dz*dt*4.2,-4.6,5.2);
    player.position.y=1.05+(len>.1?Math.abs(Math.sin(t*9))*.07:0);
    $('prompt').classList.toggle('hidden',!nearDummy());
    camera.position.lerp(new THREE.Vector3(player.position.x*.55,5.6,player.position.z+8.2),.06);
    camera.lookAt(player.position.x*.7,1.1,player.position.z-2.4);
  }else{
    $('prompt').classList.add('hidden');
    // Storm-style arena camera: behind player, dummy centered.
    camera.position.lerp(new THREE.Vector3(player.position.x*.7,2.5,player.position.z+5.4),.08);
    camera.lookAt(dummy.position.x,1.35,dummy.position.z);
    if(state.phase==='dodge'){
      const left=state.deadline-performance.now();
      $('timer').style.width=clamp(left/state.windowMs*100,0,100)+'%';
      if(left<=0) answerDodge('timeout');
    }
  }
  renderer.render(scene,camera);
}
setBars(); tick();
