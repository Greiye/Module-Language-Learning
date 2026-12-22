// Low-poly tavern assets matching the Japanese-Filipino concept plate.
// Procedural Three.js geometry, flat shading, named builders per prop.
import * as THREE from 'three';

const M = (c, r = .85) => new THREE.MeshStandardMaterial({ color: c, roughness: r, flatShading: true });
function mesh(geo, c, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, M(c));
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
}
const box = (w, h, d, c, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), c, x, y, z);
const cyl = (rt, rb, h, seg, c, x, y, z) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), c, x, y, z);

export function counter() {
  const g = new THREE.Group();
  g.add(box(5, 1.1, 1, 0x6b4423, 0, .55, 0));
  g.add(box(5.3, .14, 1.25, 0x8a5a30, 0, 1.17, 0));
  for (let i = -2; i <= 2; i++) g.add(box(.08, .9, .04, 0x4a2f18, i * 1.05, .55, .52));
  return g;
}
export function noren(color = 0x2e3a5c) {
  const g = new THREE.Group();
  g.add(cyl(.035, .035, 3.4, 6, 0x4a2f18, 0, 0, 0)).children;
  g.children[0].rotation.z = Math.PI / 2;
  for (let i = 0; i < 5; i++) {
    const flap = box(.62, 1.05, .04, i % 2 ? 0xf0e6d2 : color, -1.32 + i * .66, -.58, 0);
    flap.rotation.x = .06; g.add(flap);
  }
  return g;
}
export function parolLantern() {
  const g = new THREE.Group();
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? .22 : .52, a = i * Math.PI / 5 - Math.PI / 2;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    i ? star.lineTo(x, y) : star.moveTo(x, y);
  }
  star.closePath();
  const body = mesh(new THREE.ExtrudeGeometry(star, { depth: .16, bevelEnabled: false }), 0xffd98a);
  body.material = new THREE.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xff9a3c, emissiveIntensity: .75, flatShading: true });
  body.position.z = -.08; g.add(body);
  for (const dx of [-.3, 0, .3]) {
    const tassel = cyl(.01, .07, .42, 5, 0xe8c87a, dx, -.68, 0); g.add(tassel);
  }
  g.add(cyl(.012, .012, .7, 4, 0x4a2f18, 0, .85, 0));
  return g;
}
export function andonLantern() {
  const g = new THREE.Group();
  const glow = box(.42, .55, .42, 0xffe0b3, 0, 0, 0);
  glow.material = new THREE.MeshStandardMaterial({ color: 0xffe0b3, emissive: 0xffb35c, emissiveIntensity: .9, flatShading: true });
  g.add(glow);
  for (const [x, z] of [[-.22, -.22], [.22, -.22], [-.22, .22], [.22, .22]])
    g.add(box(.05, .62, .05, 0x4a2f18, x, 0, z));
  g.add(box(.52, .06, .52, 0x4a2f18, 0, .32, 0));
  g.add(box(.52, .06, .52, 0x4a2f18, 0, -.32, 0));
  return g;
}
export function sakeBarrel() {
  const g = new THREE.Group();
  g.add(cyl(.42, .42, .85, 10, 0xe8dcc0, 0, .43, 0));
  g.add(cyl(.44, .44, .09, 10, 0x7a9e43, 0, .78, 0));
  g.add(cyl(.44, .44, .09, 10, 0x7a9e43, 0, .1, 0));
  g.add(box(.3, .4, .03, 0xf5e9d3, 0, .45, .43));
  return g;
}
export function lowTable() {
  const g = new THREE.Group();
  g.add(box(1.9, .12, 1.15, 0x6b4423, 0, .52, 0));
  for (const [x, z] of [[-.82, -.45], [.82, -.45], [-.82, .45], [.82, .45]])
    g.add(box(.13, .52, .13, 0x4a2f18, x, .26, z));
  for (const [x, z] of [[-.6, -.85], [.6, -.85], [-.6, .85], [.6, .85]])
    g.add(box(.62, .13, .62, 0x36475f, x, .07, z));
  return g;
}
export function stool() {
  const g = new THREE.Group();
  g.add(cyl(.34, .34, .1, 9, 0xc9a35f, 0, .62, 0));
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    const leg = cyl(.045, .045, .62, 5, 0x4a2f18, Math.cos(a) * .22, .31, Math.sin(a) * .22);
    leg.rotation.z = Math.cos(a) * .18; leg.rotation.x = -Math.sin(a) * .18; g.add(leg);
  }
  return g;
}
export function fireplace() {
  const g = new THREE.Group();
  g.add(box(2.1, 2.3, .75, 0x6e6259, 0, 1.15, 0));
  g.add(box(1.25, 1.05, .2, 0x241812, 0, .58, .36));
  g.add(box(2.3, .18, .95, 0x8a7a68, 0, 2.38, 0));
  const log = cyl(.09, .09, .8, 6, 0x4a2f18, 0, .22, .42); log.rotation.z = Math.PI / 2; g.add(log);
  const flame = mesh(new THREE.ConeGeometry(.34, .85, 7), 0xff9a3c, 0, .62, .42);
  flame.material = new THREE.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: .92 });
  flame.name = 'flame'; g.add(flame);
  return g;
}
export function noticeBoard() {
  const g = new THREE.Group();
  g.add(box(1.5, 1.8, .1, 0x8a6a3f, 0, 0, 0));
  g.add(box(1.34, 1.64, .04, 0xc9a35f, 0, 0, .06));
  for (let i = 0; i < 7; i++)
    g.add(box(.32, .42, .02, 0xf5e9d3, -.45 + (i % 3) * .45, .5 - Math.floor(i / 3) * .55, .1));
  return g;
}
export function bilao() {
  const g = new THREE.Group();
  g.add(cyl(.55, .42, .09, 12, 0xc9a35f, 0, .05, 0));
  const fish = mesh(new THREE.ConeGeometry(.13, .62, 7), 0x9db8c4, 0, .16, 0);
  fish.rotation.z = Math.PI / 2; fish.scale.z = .45; g.add(fish);
  return g;
}
export function manekiNeko() {
  const g = new THREE.Group();
  const body = mesh(new THREE.SphereGeometry(.3, 9, 7), 0xf5f0e6, 0, .34, 0); body.scale.y = 1.15; g.add(body);
  g.add(mesh(new THREE.SphereGeometry(.24, 9, 7), 0xf5f0e6, 0, .78, 0));
  for (const dx of [-.15, .15]) {
    const ear = mesh(new THREE.ConeGeometry(.09, .18, 5), 0xf5f0e6, dx, 1.0, 0); g.add(ear);
  }
  const paw = cyl(.07, .07, .42, 6, 0xf5f0e6, .32, .82, 0); paw.rotation.z = -.5; g.add(paw);
  g.add(cyl(.16, .16, .07, 9, 0xad323e, 0, .6, .1));
  const coin = cyl(.13, .13, .04, 10, 0xe8c87a, -.18, .42, .24); coin.rotation.x = Math.PI / 2; g.add(coin);
  return g;
}
export function tatamiFloor(w = 14, d = 12) {
  const g = new THREE.Group();
  const cols = [0xcbb98a, 0xbfb07e];
  for (let x = 0; x < w / 1.75; x++) for (let z = 0; z < d / 1.75; z++)
    g.add(box(1.72, .09, 1.72, cols[(x + z) % 2], -w / 2 + .88 + x * 1.75, -.045, -d / 2 + .88 + z * 1.75));
  return g;
}
export const BUILDERS = { counter, noren, parolLantern, andonLantern, sakeBarrel, lowTable, stool, fireplace, noticeBoard, bilao, manekiNeko, tatamiFloor };
