import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as CANNON from 'cannon-es';

const PALETTE = [0xDDA6B5, 0xF5E6D2, 0xF3C5AD, 0xD9C9E9, 0xD1DFCA, 0xF6E5AD];
const TH = 0.22, FLOOR = 0.95, SC = 1.28;
const outerR = y => y <= 7.4 ? 4.7 : y <= 11.4 ? (() => { const t = (y - 7.4) / 4, s = t * t * (3 - 2 * t); return 4.7 + (2.78 - 4.7) * s })() : 2.78;
const innerR = y => outerR(y) - TH;
const rnd = (a, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);

function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
function tex(c, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t }

// ---------- procedural textures ----------
function paperCanvas(o = {}) {
  const S = 256, c = mkCanvas(S, S), g = c.getContext('2d');
  g.fillStyle = '#f5f0e6'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${120 + rnd(90) | 0},${100 + rnd(80) | 0},${80 + rnd(60) | 0},${rnd(.02, .08)})`; g.fillRect(rnd(S), rnd(S), rnd(1, 2.2), rnd(1, 2.2)) }
  g.lineWidth = .6; for (let i = 0; i < 900; i++) { g.strokeStyle = `rgba(${150 + rnd(70) | 0},${130 + rnd(70) | 0},${110 + rnd(60) | 0},${rnd(.05, .17)})`; const x = rnd(S), y = rnd(S), a = rnd(6.28), l = rnd(3, 11); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke() }
  const crease = (y, v = true) => { g.strokeStyle = 'rgba(70,45,35,.30)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, y); g.lineTo(S, y + rnd(-1.5, 1.5)); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, y + 2.4); g.lineTo(S, y + 2.4); g.stroke() };
  if (o.creases) { crease(S * .34); crease(S * .67) }
  if (o.ink) { g.strokeStyle = 'rgba(52,40,92,.7)'; g.lineWidth = 1.7; g.lineCap = 'round'; for (let r = 0; r < 3; r++) { let x = 38 + rnd(10), y = 98 + r * 20 + rnd(4); g.beginPath(); g.moveTo(x, y); const L = 120 + rnd(70); while (x < 38 + L) { x += rnd(5, 9); g.quadraticCurveTo(x - 3, y - rnd(2, 8), x, y + rnd(-2, 2)) } g.stroke() } }
  const heartSeal = (cx, cy, r) => { g.fillStyle = '#a3202f'; g.beginPath(); g.arc(cx, cy, r, 0, 6.28); g.fill(); g.fillStyle = '#c93a4a'; g.beginPath(); const s = r / 14; g.moveTo(cx, cy + 8 * s); g.bezierCurveTo(cx - 14 * s, cy - 2 * s, cx - 9 * s, cy - 12 * s, cx, cy - 5 * s); g.bezierCurveTo(cx + 9 * s, cy - 12 * s, cx + 14 * s, cy - 2 * s, cx, cy + 8 * s); g.fill() };
  if (o.seal) heartSeal(S / 2, S * .52, 22);
  if (o.envelope) { g.strokeStyle = 'rgba(80,50,40,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(S / 2, S * .56); g.lineTo(S, 0); g.moveTo(0, S); g.lineTo(S * .42, S * .54); g.moveTo(S, S); g.lineTo(S * .58, S * .54); g.stroke(); if (o.heart) heartSeal(S / 2, S * .56, 19) }
  if (o.band) { g.fillStyle = '#d99aaa'; g.fillRect(0, S * .42, S, S * .16); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, S * .44, S, 3) }
  // paper edge shading
  const gr = g.createRadialGradient(S / 2, S / 2, S * .35, S / 2, S / 2, S * .75); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(90,60,40,.22)'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  return c;
}
function corkCanvas() {
  const S = 256, c = mkCanvas(S, S), g = c.getContext('2d'); g.fillStyle = '#b98b5c'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 1400; i++) { const l = rnd(0, 1) < .5; g.fillStyle = l ? `rgba(225,185,130,${rnd(.15, .5)})` : `rgba(90,55,28,${rnd(.15, .5)})`; g.beginPath(); g.ellipse(rnd(S), rnd(S), rnd(1, 4.5), rnd(1, 3), rnd(6), 0, 6.28); g.fill() }
  for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(60,35,18,.55)'; g.beginPath(); g.arc(rnd(S), rnd(S), rnd(.6, 1.8), 0, 6.28); g.fill() }
  return c;
}
function woodCanvas() {
  const W = 1024, H = 1024, c = mkCanvas(W, H), g = c.getContext('2d'); g.fillStyle = '#3b2216'; g.fillRect(0, 0, W, H);
  const pw = 170; for (let p = 0; p * pw < W + pw; p++) { const x0 = p * pw, tone = rnd(-14, 14); g.fillStyle = `rgb(${58 + tone | 0},${35 + tone * .6 | 0},${22 + tone * .4 | 0})`; g.fillRect(x0, 0, pw - 3, H);
    for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${20 + rnd(30) | 0},${10 + rnd(15) | 0},5,${rnd(.06, .22)})`; g.lineWidth = rnd(.6, 2.2); const x = x0 + rnd(pw - 4); g.beginPath(); g.moveTo(x, 0); let y = 0; while (y < H) { y += 40; g.lineTo(x + Math.sin(y * .01 + p) * rnd(2, 7), y) } g.stroke() }
    g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x0 + pw - 3, 0, 3, H); }
  return c;
}
function glowTex(color = '255,200,130') { const c = mkCanvas(128, 128), g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, `rgba(${color},1)`); gr.addColorStop(.25, `rgba(${color},.55)`); gr.addColorStop(1, `rgba(${color},0)`); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return tex(c) }
function tagCanvas() {
  const W = 360, H = 480, c = mkCanvas(W, H), g = c.getContext('2d');
  g.fillStyle = '#f1e2c4'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${110 + rnd(60) | 0},${80 + rnd(50) | 0},${50 + rnd(40) | 0},${rnd(.02, .08)})`; g.fillRect(rnd(W), rnd(H), rnd(1, 3), rnd(1, 3)) }
  g.strokeStyle = 'rgba(150,90,70,.45)'; g.lineWidth = 3; g.setLineDash([2, 7]); g.lineCap = 'round'; g.strokeRect(20, 20, W - 40, H - 40); g.setLineDash([]);
  g.fillStyle = '#2a1a12'; g.beginPath(); g.arc(W / 2, 46, 11, 0, 6.28); g.fill(); g.fillStyle = '#fff'; g.globalAlpha = .2; g.beginPath(); g.arc(W / 2 - 3, 43, 4, 0, 6.28); g.fill(); g.globalAlpha = 1;
  g.fillStyle = '#6a2430'; g.textAlign = 'center'; g.font = "600 62px Caveat, 'Segoe Script', cursive";
  g.fillText('100 little', W / 2, 168); g.fillText('reasons', W / 2, 238); g.font = "600 46px Caveat, cursive"; g.fillText('why I love u,', W / 2, 330); g.fillText('baby ♡', W / 2, 392);
  return c;
}
function gradBg() { const c = mkCanvas(8, 512), g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#070d24'); gr.addColorStop(.55, '#0e1638'); gr.addColorStop(1, '#190f26'); g.fillStyle = gr; g.fillRect(0, 0, 8, 512); return tex(c) }

// ---------- geometry ----------
function heartGeo() {
  const s = new THREE.Shape(); s.moveTo(0, -1); s.bezierCurveTo(-1.8, -.2, -1.4, 1.3, 0, .7); s.bezierCurveTo(1.4, 1.3, 1.8, -.2, 0, -1);
  const g = new THREE.ExtrudeGeometry(s, { depth: .42, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 3, curveSegments: 14 });
  g.center(); g.rotateX(-Math.PI / 2); g.scale(.46 * SC, .46 * SC, .46 * SC); return g;
}
function triGeo() {
  const s = new THREE.Shape(); s.moveTo(-.95, -.7); s.lineTo(.95, -.7); s.lineTo(0, .85); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: .38, bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 2 });
  g.center(); g.rotateX(-Math.PI / 2); g.scale(.9 * SC, .9 * SC, .9 * SC); return g;
}
const TYPES = () => [
  { n: 14, half: [1.0, .26, .70], geo: () => new RoundedBoxGeometry(2 * SC, .52 * SC, 1.4 * SC, 3, .15), tex: { creases: 1 } },
  { n: 14, half: [1.0, .26, .70], geo: () => new RoundedBoxGeometry(2 * SC, .52 * SC, 1.4 * SC, 3, .15), tex: { creases: 1, ink: 1 } },
  { n: 14, half: [1.0, .26, .70], geo: () => new RoundedBoxGeometry(2 * SC, .52 * SC, 1.4 * SC, 3, .15), tex: { creases: 1, seal: 1 } },
  { n: 16, half: [.8, .26, .65], geo: triGeo, tex: {} },
  { n: 8, half: [1.1, .16, .75], geo: () => new RoundedBoxGeometry(2.2 * SC, .32 * SC, 1.5 * SC, 3, .08), tex: { envelope: 1 } },
  { n: 8, half: [1.1, .16, .75], geo: () => new RoundedBoxGeometry(2.2 * SC, .32 * SC, 1.5 * SC, 3, .08), tex: { envelope: 1, heart: 1 } },
  { n: 12, half: [1.0, .4, .4], geo: () => { const g = new THREE.CylinderGeometry(.4 * SC, .4 * SC, 2.1 * SC, 20); g.rotateZ(Math.PI / 2); return g }, tex: { band: 1 } },
  { n: 14, half: [.8, .24, .75], geo: heartGeo, tex: {} }
];

export function createJar(container, opt = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); if (!renderer.getContext()) return null } catch (e) { return null }
  const mobile = matchMedia('(max-width:700px)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.6 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .92;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const cv = renderer.domElement; cv.style.cssText = 'width:100%;height:100%;display:block;touch-action:pan-y;border-radius:inherit'; container.prepend(cv);

  const scene = new THREE.Scene(); scene.background = gradBg(); scene.fog = new THREE.FogExp2(0x0b1030, .0085);
  const pm = new THREE.PMREMGenerator(renderer); const envS = new RoomEnvironment(); const sb = (w, h, x, y, z, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 4, 0); envS.add(m) }; sb(3, 12, -9, 5, 4, new THREE.Color(9, 5.5, 2.2)); sb(1.6, 12, 9, 5, -3, new THREE.Color(4, 1.6, 2.4)); sb(10, 2, 0, 14, 2, new THREE.Color(3, 2.6, 2.2)); scene.environment = pm.fromScene(envS, .04).texture; scene.environmentIntensity = .5;
  const camera = new THREE.PerspectiveCamera(30, 1, .5, 400);
  const jar = new THREE.Group(); scene.add(jar);

  // ---------- lights ----------
  const key = new THREE.DirectionalLight(0xffb468, 2.1); key.position.set(-20, 30, 18); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 5, far: 80 }); key.shadow.radius = 5; key.shadow.bias = -.0004; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xff8fb3, 1.5); rim.position.set(16, 12, -22); scene.add(rim);
  const fill = new THREE.HemisphereLight(0x6f86c8, 0x2a1220, .55); scene.add(fill);
  const glow = new THREE.PointLight(0xffc27a, 0, 60, 1.6); glow.position.set(0, 6, 3); jar.add(glow);
  const baseI = { key: key.intensity, rim: rim.intensity, fill: fill.intensity };

  // ---------- floor / contact shadow ----------
  const wt = tex(woodCanvas()); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(6, 4);
  const floorMat = new THREE.MeshStandardMaterial({ map: wt, roughness: .62, metalness: 0, color: 0xe6bf99 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 100), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -10); floor.receiveShadow = true; scene.add(floor);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(160, 100), new THREE.ShadowMaterial({ opacity: .5 })); sh.rotation.x = -Math.PI / 2; sh.position.set(0, .02, -10); sh.receiveShadow = true; scene.add(sh);
  const cc = mkCanvas(256, 256), cg = cc.getContext('2d'); const cgr = cg.createRadialGradient(128, 128, 20, 128, 128, 128); cgr.addColorStop(0, 'rgba(0,0,0,.75)'); cgr.addColorStop(.6, 'rgba(0,0,0,.3)'); cgr.addColorStop(1, 'rgba(0,0,0,0)'); cg.fillStyle = cgr; cg.fillRect(0, 0, 256, 256);
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 14.5), new THREE.MeshBasicMaterial({ map: tex(cc), transparent: true, depthWrite: false })); contact.rotation.x = -Math.PI / 2; contact.position.y = .03; scene.add(contact);

  // ---------- glass jar ----------
  const P = [[0, 0], [3.5, 0], [4.1, .08], [4.5, .35], [4.66, .8], [4.7, 1.3]];
  for (let y = 1.6; y <= 13.3; y += .25) P.push([outerR(y), y]);
  P.push([2.86, 13.42], [2.92, 13.55], [2.86, 13.68], [2.72, 13.72], [2.6, 13.66]);
  for (let y = 13.5; y >= 1.5; y -= .25) P.push([innerR(y), y]);
  P.push([4.35, 1.2], [4.0, 1.0], [3.4, FLOOR], [0, FLOOR]);
  const glassGeo = new THREE.LatheGeometry(P.map(p => new THREE.Vector2(p[0], p[1])), 96);
  const bump = (() => { const c = mkCanvas(256, 256), g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(${rnd(1) < .5 ? 255 : 0},${rnd(1) < .5 ? 255 : 0},${rnd(1) < .5 ? 255 : 0},${rnd(.02, .06)})`; g.beginPath(); g.ellipse(rnd(256), rnd(256), rnd(2, 20), rnd(1, 6), rnd(6), 0, 6.28); g.fill() } return tex(c, false) })();
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xe9f3ff, transparent: true, opacity: .16, roughness: .035, metalness: 0, envMapIntensity: 1.7, clearcoat: 1, clearcoatRoughness: .04, specularIntensity: 1, ior: 1.5, bumpMap: bump, bumpScale: .12, depthWrite: false });
  glassMat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', `float fr=pow(1.0-abs(dot(normalize(normal),normalize(vViewPosition))),2.6);\n gl_FragColor.a=clamp(gl_FragColor.a*.6+fr*.75,0.,1.);\n#include <dithering_fragment>`) };
  const glass = new THREE.Mesh(glassGeo, glassMat); glass.renderOrder = 5; jar.add(glass);
  const proxy = new THREE.Mesh(glassGeo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); proxy.castShadow = true; jar.add(proxy);

  // ---------- cork ----------
  const ct = tex(corkCanvas()); ct.wrapS = ct.wrapT = THREE.RepeatWrapping;
  const cp = [[0, 0], [2.2, 0], [2.34, .08], [2.44, .5], [2.62, 1.3], [2.8, 2.0], [2.78, 2.35], [2.64, 2.58], [0, 2.62]];
  const cork = new THREE.Mesh(new THREE.LatheGeometry(cp.map(p => new THREE.Vector2(p[0], p[1])), 56), new THREE.MeshStandardMaterial({ map: ct, bumpMap: ct, bumpScale: 1.4, roughness: .92, color: 0xffffff })); cork.castShadow = true;
  const corkG = new THREE.Group(); corkG.add(cork); corkG.position.y = 12.18; jar.add(corkG);
  const corkHome = { y: 12.18 };

  // ---------- ribbon + bow + tag ----------
  const satin = new THREE.MeshPhysicalMaterial({ color: 0xDDA6B5, roughness: .36, metalness: 0, sheen: 1, sheenColor: new THREE.Color(0xffd9e3), sheenRoughness: .4, side: THREE.DoubleSide });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(2.86, 2.86, .8, 64, 1, true), satin); band.position.y = 12.0; jar.add(band);
  const bow = new THREE.Group(); bow.position.set(0, 12.0, 2.95); jar.add(bow);
  const loopG = new THREE.TorusGeometry(.62, .17, 12, 30); loopG.scale(1, 1.15, .55);
  const lp1 = new THREE.Mesh(loopG, satin); lp1.position.set(-.62, .08, 0); lp1.rotation.z = .35; const lp2 = new THREE.Mesh(loopG, satin); lp2.position.set(.62, .08, 0); lp2.rotation.z = -.35;
  const disc = new THREE.CircleGeometry(.58, 24); disc.scale(1, 1.1, 1); const satin2 = satin.clone(); satin2.color = new THREE.Color(0xc98ea0); const d1 = new THREE.Mesh(disc, satin2), d2 = new THREE.Mesh(disc, satin2); d1.position.copy(lp1.position); d2.position.copy(lp2.position); d1.rotation.z = .35; d2.rotation.z = -.35; d1.position.z = d2.position.z = -.02; bow.add(d1, d2);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(.26, 16, 12), satin); knot.scale.set(1, 1.1, .8); bow.add(lp1, lp2, knot);
  class Tail {
    constructor(dx, n = 10, len = 3.3, w = .56) { this.n = n; this.L = len / (n - 1); this.w = w; this.dx = dx; this.p = []; this.q = [];
      for (let i = 0; i < n; i++) { const y = 12.0 - i * this.L, x = dx * (1 + i * .35), r = outerR(y) + .12, z = Math.sqrt(Math.max(.1, r * r - x * x)); this.p.push(new THREE.Vector3(x, y, z)); this.q.push(new THREE.Vector3(x, y, z)) }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3)); const idx = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } g.setIndex(idx);
      this.mesh = new THREE.Mesh(g, satin); this.mesh.frustumCulled = false; jar.add(this.mesh); this.anchor = new THREE.Vector3(dx * .3, 12.0, 2.95); }
    step(dt, g) { const p = this.p, q = this.q, n = this.n; p[0].copy(this.anchor); q[0].copy(this.anchor);
      for (let i = 1; i < n; i++) { const v = p[i].clone().sub(q[i]).multiplyScalar(.972); q[i].copy(p[i]); p[i].add(v).addScaledVector(g, dt * dt * .35) }
      for (let k = 0; k < 5; k++) { for (let i = 1; i < n; i++) { const a = p[i - 1], b = p[i], d = b.clone().sub(a), l = d.length() || 1e-4; const c = (l - this.L) / l; if (i - 1 === 0) b.addScaledVector(d, -c); else { a.addScaledVector(d, c * .5); b.addScaledVector(d, -c * .5) } p[0].copy(this.anchor) }
        for (let i = 1; i < n; i++) { const b = p[i], r = Math.hypot(b.x, b.z), R = outerR(b.y) + .1; if (r < R) { const kk = R / Math.max(r, 1e-3); b.x *= kk; b.z *= kk } if (b.y < 4.2) b.y = 4.2 } }
      const pos = this.mesh.geometry.attributes.position;
      for (let i = 0; i < n; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], t = b.clone().sub(a).normalize(), nr = new THREE.Vector3(p[i].x, 0, p[i].z).normalize(), s = new THREE.Vector3().crossVectors(t, nr).normalize().multiplyScalar(this.w * .5 * (1 - i * .035));
        pos.setXYZ(i * 2, p[i].x - s.x, p[i].y - s.y, p[i].z - s.z); pos.setXYZ(i * 2 + 1, p[i].x + s.x, p[i].y + s.y, p[i].z + s.z) }
      pos.needsUpdate = true; this.mesh.geometry.computeVertexNormals(); }
  }
  const tails = [new Tail(-.55, 9, 2.3, .5), new Tail(.62, 9, 1.9, .5)];
  const tagTex = tex(tagCanvas()); const tag = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.8), new THREE.MeshStandardMaterial({ map: tagTex, roughness: .9, side: THREE.DoubleSide })); tag.castShadow = true; jar.add(tag);
  const stringGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, -1, 0)]); const string = new THREE.Line(stringGeo, new THREE.LineBasicMaterial({ color: 0xd9c7a3 })); string.frustumCulled = false; jar.add(string);
  const pivot = new THREE.Vector3(-1.55, 11.9, 2.4); const pend = { th: .12, w: 0, L: 2.1 };
  function stepTag(dt, g) { const gx = g.x, gy = g.y; const a = (gx * Math.cos(pend.th) + gy * Math.sin(pend.th)) / pend.L - 1.6 * pend.w; pend.w += a * dt; pend.th += pend.w * dt; pend.th = Math.max(-1.0, Math.min(1.0, pend.th));
    const x = pivot.x + pend.L * Math.sin(pend.th), y = pivot.y - pend.L * Math.cos(pend.th), zs = (yy, xx) => Math.sqrt(Math.max(.1, Math.pow(outerR(yy) + .16, 2) - xx * xx)), z = Math.max(zs(y, x), pivot.z);
    const slope = (zs(y - .8, x) - zs(y + .8, x)) / 1.6; const tilt = Math.atan(slope);
    tag.position.set(x + Math.sin(pend.th) * 1.4, y - Math.cos(pend.th) * 1.4, Math.max(zs(y - 1.4, x), z) + .05); tag.rotation.set(tilt * .9 - .02, 0, pend.th * .6);
    const arr = string.geometry.attributes.position; arr.setXYZ(0, pivot.x, pivot.y, pivot.z); arr.setXYZ(1, x, y, z); arr.needsUpdate = true; }

  // ---------- fairy lights / dust ----------
  const gt = glowTex(), gt2 = glowTex('255,170,190'); const fairy = [];
  for (let i = 0; i < 34; i++) { const t = i / 33, x = -60 + t * 120, y = 21 + Math.sin(t * Math.PI * 3) * 3 - Math.sin(t * Math.PI) * 6 + rnd(-.8, .8), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: i % 4 ? gt : gt2, color: 0xffffff, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.position.set(x, y, -42 + rnd(-6, 8)); const sz = rnd(4.5, 8); s.scale.set(sz, sz, 1); s.userData = { o: rnd(.5, .95), ph: rnd(6.28), sp: rnd(.6, 2.2) }; scene.add(s); fairy.push(s) }
  const dustN = 130, dg = new THREE.BufferGeometry(), dp = new Float32Array(dustN * 3), dv = []; for (let i = 0; i < dustN; i++) { dp.set([rnd(-18, 18), rnd(.5, 24), rnd(-12, 10)], i * 3); dv.push(rnd(.15, .5), rnd(6.28)) }
  dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); const dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: gt, size: .55, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true })); scene.add(dust);

  // ---------- notes: physics + instancing ----------
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -90, 0) }); world.allowSleep = true; world.solver.iterations = 10; world.solver.tolerance = .002;
  const pmat = new CANNON.Material('p'); world.defaultContactMaterial = new CANNON.ContactMaterial(pmat, pmat, { friction: .55, restitution: .04, contactEquationStiffness: 2e6, contactEquationRelaxation: 3 });
  const fb = new CANNON.Body({ mass: 0, shape: new CANNON.Plane(), position: new CANNON.Vec3(0, FLOOR, 0) }); fb.quaternion.setFromEuler(-Math.PI / 2, 0, 0); world.addBody(fb);
  const types = TYPES(); const insts = []; const notes = [];
  types.forEach((T, ti) => {
    const tc = paperCanvas(T.tex), mt = tex(tc), mbump = tex(tc, false);
    const mat = new THREE.MeshStandardMaterial({ map: mt, bumpMap: mbump, bumpScale: .55, roughness: .82, color: 0xffffff });
    const im = new THREE.InstancedMesh(T.geo(), mat, T.n); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.castShadow = false; jar.add(im); insts.push(im);
    for (let i = 0; i < T.n; i++) { const col = new THREE.Color(PALETTE[(i * 5 + ti * 3 + (i >> 1)) % PALETTE.length]); col.offsetHSL(rnd(-.012, .012), rnd(-.04, .04), rnd(-.03, .03)); im.setColorAt(i, col); notes.push({ ti, i, col, body: null, active: false, spawned: false, half: T.half.map(v => v * SC) }) }
  });
  for (let k = notes.length - 1; k > 0; k--) { const j = Math.floor(rnd(k + 1)); [notes[k], notes[j]] = [notes[j], notes[k]] }
  const D = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  insts.forEach(im => { for (let i = 0; i < im.count; i++) im.setMatrixAt(i, ZERO); im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true });
  let wantN = 0, spawnT = 0, spawnI = 0, simT = 0;
  const active = () => notes.filter(n => n.active);
  function spawn(n) { const h = n.half; const b = new CANNON.Body({ mass: .05, shape: new CANNON.Box(new CANNON.Vec3(h[0], h[1], h[2])), material: pmat, linearDamping: .28, angularDamping: .45, allowSleep: true, sleepSpeedLimit: 1.2, sleepTimeLimit: .4 });
    b.position.set(rnd(-.8, .8), 15.5 + rnd(0, 1.5), rnd(-.8, .8)); b.quaternion.setFromEuler(rnd(6.28), rnd(6.28), rnd(6.28)); b.rad = Math.hypot(h[0], h[2]) * .8; world.addBody(b); n.body = b; n.active = true; n.spawned = true }
  function contain(b) { const p = b.position; if (p.y > 13.9) return; const y = Math.max(p.y, FLOOR); const lim = Math.max(.4, innerR(y) - b.rad), d = Math.hypot(p.x, p.z); if (d > lim) { const k = lim / d; p.x *= k; p.z *= k; const nx = p.x / lim, nz = p.z / lim, vn = b.velocity.x * nx + b.velocity.z * nz; if (vn > 0) { b.velocity.x -= vn * 1.1 * nx; b.velocity.z -= vn * 1.1 * nz } } }
  function syncInst() { const dirty = new Set(); for (const n of notes) { if (!n.active) continue; const b = n.body, im = insts[n.ti]; D.position.copy(b.position); D.quaternion.copy(b.quaternion); D.scale.set(1, 1, 1); D.updateMatrix(); im.setMatrixAt(n.i, D.matrix); dirty.add(im) } dirty.forEach(im => im.instanceMatrix.needsUpdate = true) }

  // ---------- state, tweens, jar motion ----------
  const tweens = []; function tw(dur, fn, e = ease) { return new Promise(res => tweens.push({ t: 0, dur, fn, e, res })) }
  const camS = { az: 0, azT: 0, dist: 52, distT: 52, ty: 7.6, tyT: 7.6, el: .2 };
  let dim = 0, glowK = 0, shakeT = 99, shakeAmp = 1, lastPos = new THREE.Vector3(), lastVel = new THREE.Vector3(), accel = new THREE.Vector3(), gLocal = new THREE.Vector3(0, -90, 0), dragging = false, running = false, last = 0;
  const reduce = !!opt.reduce, baseDist = () => { const asp = camera.aspect, tn = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); const dh = (17.5 / .6) / (2 * tn), dw = (11 / .88) / (2 * tn * asp); return Math.max(dh, dw) };
  function layout() { const w = container.clientWidth || 600, h = container.clientHeight || 520; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); camS.distT = camS.dist = baseDist(); placeHeart(); }
  const hv = new THREE.Vector3();
  function placeHeart() { hv.set(2.0, 1.9, 3.3).applyMatrix4(jar.matrixWorld); camera.updateMatrixWorld(); hv.project(camera); container.style.setProperty('--hx', ((hv.x * .5 + .5) * 100).toFixed(2) + '%'); container.style.setProperty('--hy', ((-hv.y * .5 + .5) * 100).toFixed(2) + '%') }
  function updateCamera() { const d = camS.dist, c = Math.cos(camS.el); camera.position.set(Math.sin(camS.az) * c * d, camS.ty + Math.sin(camS.el) * d, Math.cos(camS.az) * c * d); camera.lookAt(0, camS.ty, 0) }
  function shake(amp = 1) { shakeT = 0; shakeAmp = amp; if (reduce) return; for (const n of active()) { const b = n.body; b.wakeUp(); b.angularVelocity.set(rnd(-4, 4) * amp, rnd(-4, 4) * amp, rnd(-4, 4) * amp); b.velocity.y += rnd(4, 14) * amp } opt.onShake && opt.onShake() }
  const qInv = new THREE.Quaternion(), vtmp = new THREE.Vector3();
  function step(dt) {
    for (let i = tweens.length - 1; i >= 0; i--) { const t = tweens[i]; t.t += dt; const k = Math.min(1, t.t / t.dur); t.fn(t.e(k)); if (k >= 1) { tweens.splice(i, 1); t.res() } }
    // jar shake (spring-like damped oscillation)
    if (shakeT < 3) { shakeT += dt; const e = Math.exp(-shakeT / .75), w = 2 * Math.PI * 4.6; jar.position.x = .85 * shakeAmp * e * Math.sin(w * shakeT); jar.rotation.z = -.09 * shakeAmp * e * Math.sin(w * shakeT + .9); jar.rotation.x = .025 * shakeAmp * e * Math.sin(w * shakeT * 1.3) } else { jar.position.x = 0; jar.rotation.set(0, 0, 0) }
    jar.updateMatrixWorld(); vtmp.copy(jar.position); const vel = vtmp.clone().sub(lastPos).divideScalar(Math.max(dt, 1e-3)); accel.copy(vel).sub(lastVel).divideScalar(Math.max(dt, 1e-3)); lastVel.copy(vel); lastPos.copy(jar.position); accel.clampLength(0, 1500);
    gLocal.set(0, -90, 0).sub(accel); qInv.copy(jar.quaternion).invert(); gLocal.applyQuaternion(qInv); world.gravity.set(gLocal.x, gLocal.y, gLocal.z);
    // spawn
    simT += dt; while (spawnI < Math.min(wantN, notes.length) && simT > spawnT) { const n = notes.filter(x => !x.spawned && !x.removed)[0]; if (!n) break; spawn(n); spawnI++; spawnT = simT + .05 }
    world.step(1 / 60, dt, 3); for (const n of notes) if (n.active) contain(n.body); syncInst();
    tails.forEach(t => t.step(dt, gLocal)); stepTag(dt, gLocal);
    // camera spring
    camS.az += (camS.azT - camS.az) * Math.min(1, dt * 6); camS.dist += (camS.distT - camS.dist) * Math.min(1, dt * 4); camS.ty += (camS.tyT - camS.ty) * Math.min(1, dt * 4); updateCamera();
    // lights
    const t = performance.now() / 1000; key.intensity = baseI.key * (1 - .55 * dim) * (1 + .03 * Math.sin(t * .6)); rim.intensity = baseI.rim * (1 - .5 * dim); fill.intensity = baseI.fill * (1 - .5 * dim); glow.intensity = glowK * 260;
    fairy.forEach(s => { const u = s.userData; s.material.opacity = u.o * (1 - .65 * dim) * (.78 + .22 * Math.sin(t * u.sp + u.ph) * Math.sin(t * u.sp * .37 + u.ph)) }); const dpA = dg.attributes.position; for (let i = 0; i < dustN; i++) { dpA.array[i * 3 + 1] += dv[i * 2] * dt; dpA.array[i * 3] += Math.sin(t * .3 + dv[i * 2 + 1]) * .004; if (dpA.array[i * 3 + 1] > 24) dpA.array[i * 3 + 1] = .5 } dpA.needsUpdate = true; placeHeart();
  }
  function render() { renderer.render(scene, camera) }
  function loop(now) { if (!running) return; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; step(dt); render(); requestAnimationFrame(loop) }
  const io = new IntersectionObserver(e => { const v = e[0].isIntersecting; if (v && !running) { running = true; last = performance.now(); requestAnimationFrame(loop) } else if (!v) running = false }, { threshold: .05 }); io.observe(container);
  new ResizeObserver(layout).observe(container); layout();

  // ---------- pointer: tap = shake, drag = limited orbit ----------
  let px = 0, py = 0, moved = 0, downAz = 0;
  cv.addEventListener('pointerdown', e => { dragging = true; px = e.clientX; py = e.clientY; moved = 0; downAz = camS.azT; cv.setPointerCapture(e.pointerId) });
  cv.addEventListener('pointermove', e => { if (!dragging) return; const dx = e.clientX - px; moved = Math.max(moved, Math.abs(dx) + Math.abs(e.clientY - py)); if (moved > 7) camS.azT = Math.max(-.7, Math.min(.7, downAz + dx * .006)) });
  cv.addEventListener('pointerup', () => { dragging = false; if (moved <= 7) shake(1) });
  cv.addEventListener('pointercancel', () => { dragging = false });

  // ---------- public api ----------
  const api = {
    ready: true, canvas: cv, THREE, noteCount: () => active().length,
    setRemaining(n, instant) { wantN = n; for (const x of notes) if (x.removed) { } const spawnedN = notes.filter(x => x.spawned).length; if (instant) { /* spawn all immediately and settle */ while (notes.filter(x => x.spawned && !x.removed).length < n) { const m = notes.filter(x => !x.spawned && !x.removed)[0]; if (!m) break; spawn(m); spawnI++ } this.advance(7) } },
    removeCount: 0,
    shake, async advanceAsync(sec) { for (let i = 0; i < sec * 60; i++) { step(1 / 60); await Promise.resolve(); await Promise.resolve() } render() }, advance(sec) { for (let i = 0; i < sec * 60; i++) step(1 / 60); render() }, render, layout,
    reset() { /* refill */ for (const n of notes) { if (n.body) { world.removeBody(n.body); n.body = null } n.active = false; n.spawned = false; n.removed = false } insts.forEach(im => { for (let i = 0; i < im.count; i++) im.setMatrixAt(i, ZERO); im.instanceMatrix.needsUpdate = true }); wantN = 100; spawnI = 0; simT = 0; spawnT = 0 },
    reading(on) { container.classList.toggle('reading', on) },
    async pick() {
      if (reduce) { const n = active().sort((a, b) => b.body.position.y - a.body.position.y)[0]; if (n) { world.removeBody(n.body); n.active = false; n.removed = true; insts[n.ti].setMatrixAt(n.i, ZERO); insts[n.ti].instanceMatrix.needsUpdate = true; wantN-- } return { color: '#' + n.col.getHexString() } }
      // 1 anticipation
      const a = tw(.9, k => { dim = k; glowK = k; camS.distT = baseDist() * (1 - .12 * k); camS.tyT = 7.6 + 1.6 * k }); shake(.9); await a;
      // 2 opening
      const r0 = corkG.rotation.y; await tw(.9, k => { corkG.position.y = corkHome.y + 5.4 * k; corkG.position.x = 1.9 * k; corkG.rotation.y = r0 + 1.6 * k; corkG.rotation.z = -.35 * k });
      // 3 select the top-most note, lift through the opening
      const n = active().sort((x, y) => y.body.position.y - x.body.position.y)[0]; const b = n.body; const s0 = b.position.clone(), q0 = new THREE.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
      world.removeBody(b); n.active = false; n.removed = true; wantN--; insts[n.ti].setMatrixAt(n.i, ZERO); insts[n.ti].instanceMatrix.needsUpdate = true;
      const mat = insts[n.ti].material.clone(); mat.emissive = new THREE.Color(0xffb85a); mat.emissiveIntensity = .0; mat.color = n.col.clone();
      const m = new THREE.Mesh(insts[n.ti].geometry, mat); m.castShadow = true; scene.add(m);
      const pl = new THREE.PointLight(0xffc77a, 0, 22, 1.5); m.add(pl);
      const cur = new THREE.CatmullRomCurve3([new THREE.Vector3(s0.x, s0.y, s0.z), new THREE.Vector3(s0.x * .4, Math.max(s0.y + 2.5, 8.5), s0.z * .4), new THREE.Vector3(0, 12.6, 0), new THREE.Vector3(0, 15.5, 0), new THREE.Vector3(0, 19, 0)]);
      const qUp = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.3, .6, .25)), tmp = new THREE.Vector3(), q = new THREE.Quaternion();
      await tw(1.7, k => { cur.getPoint(k, tmp); m.position.copy(jar.localToWorld(tmp.clone())); q.copy(q0).slerp(qUp, Math.min(1, k * 1.6)); m.quaternion.copy(jar.quaternion).multiply(q); mat.emissiveIntensity = .55 * Math.min(1, k * 2.2); pl.intensity = 140 * Math.min(1, k * 2.2); m.scale.setScalar(1 + .25 * k) });
      // 4 floating towards the camera
      container.classList.add('reading'); const from = m.position.clone(), dirv = new THREE.Vector3(); camera.getWorldDirection(dirv); const to = camera.position.clone().addScaledVector(dirv, 22).add(new THREE.Vector3(0, 0, 0));
      const qs = m.quaternion.clone(), qe = camera.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, -.2)));
      await tw(1.25, k => { m.position.lerpVectors(from, to, k).y += Math.sin(k * Math.PI) * 1.4; m.quaternion.slerpQuaternions(qs, qe, k); m.scale.setScalar(1.25 + 2.4 * k) });
      camera.updateMatrixWorld(); const c = m.position.clone().project(camera); const rt = new THREE.Vector3(1, 0, 0).applyQuaternion(m.quaternion).multiplyScalar(n.half[0] * m.scale.x); const e = m.position.clone().add(rt).project(camera);
      const W = container.getBoundingClientRect(); const cvr = cv.getBoundingClientRect();
      const sx = cvr.left + (c.x * .5 + .5) * cvr.width, sy = cvr.top + (-c.y * .5 + .5) * cvr.height, wpx = Math.abs(e.x - c.x) * .5 * cvr.width * 2;
      const res = { color: '#' + n.col.getHexString(), screen: { x: sx, y: sy, w: Math.max(80, wpx), rot: 0 } };
      scene.remove(m); mat.dispose(); return res;
    },
    async finishPick() {
      container.classList.remove('reading'); const dd = dim, gg = glowK, cd = camS.distT, ty = camS.tyT;
      const c1 = tw(1.1, k => { dim = dd * (1 - k); glowK = gg * (1 - k); camS.distT = cd + (baseDist() - cd) * k; camS.tyT = ty + (7.6 - ty) * k });
      await tw(.5, () => { }); await tw(.9, k => { const kk = 1 - k; corkG.position.y = corkHome.y + 5.4 * kk; corkG.position.x = 1.9 * kk; corkG.rotation.y *= (1 - k * .25); corkG.rotation.z = -.35 * kk });
      corkG.position.set(0, corkHome.y, 0); corkG.rotation.set(0, 0, 0); await c1;
    },
    project: (x, y, z) => { const v = new THREE.Vector3(x, y, z); jar.localToWorld(v); v.project(camera); return v }
  };
  window.__jarDbg = { notes, jar, camera, camS, scene, step, api };
  return api;
}
