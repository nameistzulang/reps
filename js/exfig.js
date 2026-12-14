// REPS Übungsfigur v2: glatte Studio-Figur (Xbot-Modell), Bewegung per IK aus den Keyframes,
// nur die Hauptmuskeln glühen weich in der Akzentfarbe. Weniger ist mehr.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EXERCISES, poseAt, ANIM } from './exdata.js';
export { EXERCISES, ANIM };

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const DEG = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sm = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const qFrom = (p, y, r) => new THREE.Quaternion().setFromEuler(new THREE.Euler(p * DEG, y * DEG, r * DEG, 'YXZ'));

function ik(a, c, l1, l2, pole) {
  const d = c.clone().sub(a);
  const L = clamp(d.length(), Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-4);
  d.normalize();
  const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
  return { b: a.clone().addScaledVector(d, x).addScaledVector(p, h), c: a.clone().addScaledVector(d, L) };
}

// ---------- Muskel-Zonen (im Bind-Pose des Modells berechnet) ----------
function zones(mesh) {
  const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
  const names = mesh.skeleton.bones.map((b) => b.name.replace('mixamorig', '').replace(/^(Left|Right)/, ''));
  const n = P.count;
  const Z = {};
  const keys = ['quads', 'hamstrings', 'glutes', 'adductors', 'calves', 'abs', 'chest', 'lats', 'lowerback', 'traps', 'shoulders', 'biceps', 'triceps', 'forearms'];
  for (const k of keys) Z[k] = new Float32Array(n);
  const w = {};
  for (let i = 0; i < n; i++) {
    for (const k in w) w[k] = 0;
    for (let j = 0; j < 4; j++) { const nm = names[SI.getComponent(i, j)]; w[nm] = (w[nm] || 0) + SW.getComponent(i, j); }
    const x = P.getX(i), y = P.getY(i), nx = N.getX(i), nz = N.getZ(i);
    const ax = Math.abs(x), front = sm(-0.05, 0.55, nz), back = sm(-0.05, 0.55, -nz), inward = sm(0.15, 0.7, -Math.sign(x) * nx);
    const up = w.UpLeg || 0, leg = w.Leg || 0, hips = w.Hips || 0, sp = w.Spine || 0, sp1 = w.Spine1 || 0, sp2 = w.Spine2 || 0, arm = w.Arm || 0, fa = w.ForeArm || 0, sh = w.Shoulder || 0, nk = w.Neck || 0;
    Z.quads[i] = up * front * sm(0.56, 0.64, y) * (1 - sm(0.86, 0.93, y)) * (1 - inward * 0.6);
    Z.hamstrings[i] = up * back * sm(0.58, 0.66, y) * (1 - sm(0.84, 0.9, y));
    Z.glutes[i] = Math.min(1, hips + up) * back * sm(0.8, 0.86, y) * (1 - sm(1.0, 1.06, y)) * sm(0.01, 0.05, ax);
    Z.adductors[i] = up * inward * sm(0.66, 0.74, y) * (1 - sm(0.88, 0.93, y));
    Z.calves[i] = leg * back * sm(0.22, 0.3, y) * (1 - sm(0.44, 0.5, y));
    Z.abs[i] = Math.min(1, sp + sp1 + hips * 0.4) * sm(0.35, 0.8, nz) * sm(1.0, 1.05, y) * (1 - sm(1.28, 1.33, y)) * (1 - sm(0.08, 0.12, ax));
    Z.chest[i] = Math.min(1, sp2 + sh * 0.5) * sm(0.25, 0.7, nz) * sm(1.3, 1.34, y) * (1 - sm(1.42, 1.46, y)) * (1 - sm(0.15, 0.18, ax));
    Z.lats[i] = Math.min(1, sp1 + sp2) * sm(-0.2, 0.35, -nz) * sm(0.25, 0.7, Math.abs(nx)) * sm(1.16, 1.22, y) * (1 - sm(1.38, 1.42, y));
    Z.lowerback[i] = Math.min(1, sp + hips) * sm(0.3, 0.8, -nz) * sm(1.02, 1.07, y) * (1 - sm(1.2, 1.25, y)) * (1 - sm(0.07, 0.1, ax));
    Z.traps[i] = Math.min(1, nk + sp2 + sh) * sm(-0.1, 0.5, -nz + Math.max(0, N.getY(i)) * 0.6) * sm(1.4, 1.45, y) * (1 - sm(0.13, 0.17, ax));
    Z.shoulders[i] = Math.min(1, arm + sh) * sm(0.11, 0.15, ax) * (1 - sm(0.24, 0.28, ax)) * sm(1.33, 1.38, y);
    Z.biceps[i] = arm * sm(-0.1, 0.5, nz) * sm(0.22, 0.26, ax) * (1 - sm(0.38, 0.42, ax));
    Z.triceps[i] = arm * sm(-0.1, 0.5, -nz) * sm(0.2, 0.24, ax) * (1 - sm(0.38, 0.42, ax));
    Z.forearms[i] = fa * sm(0.47, 0.52, ax) * (1 - sm(0.66, 0.7, ax));
  }
  return Z;
}

// ---------- Bauch ----------
const lerpTab = (tab, y) => {
  if (y <= tab[0][0]) return tab[0].slice(1);
  for (let i = 0; i < tab.length - 1; i++) {
    const [y0, ...a] = tab[i], [y1, ...b] = tab[i + 1];
    if (y <= y1) { const u = (y - y0) / (y1 - y0); const s = u * u * (3 - 2 * u); return a.map((v, k) => v + (b[k] - v) * s); }
  }
  return tab.at(-1).slice(1);
};
// Höhe → [halbe Breite, vorne, hinten, Mitte z]
const ABD = [[0.93, 0.15, 0.1, 0.12, 0.0], [0.97, 0.155, 0.102, 0.12, 0.0], [1.06, 0.145, 0.095, 0.115, 0.0], [1.16, 0.135, 0.104, 0.105, 0.004], [1.26, 0.137, 0.118, 0.1, 0.006], [1.34, 0.148, 0.125, 0.105, 0.004], [1.42, 0.165, 0.118, 0.115, 0.0]];
function abdomen(surf, mat) {
  const R = 44, M = 64, y0 = 0.93, y1 = 1.42;
  const pos = [], skI = [], skW = [], idx = [];
  const names = surf.skeleton.bones.map((b) => b.name);
  const bi = (n) => names.indexOf('mixamorig' + n);
  const chain = [[1.04, bi('Hips')], [1.142, bi('Spine')], [1.243, bi('Spine1')], [1.334, bi('Spine2')]];
  for (let r = 0; r <= R; r++) {
    const y = y0 + (y1 - y0) * (r / R);
    const [hw, zf, zb, cz] = lerpTab(ABD, y);
    let w = [[chain[0][1], 1]];
    if (y > chain[0][0]) for (let k = 0; k < chain.length - 1; k++) {
      if (y <= chain[k + 1][0]) { const u = (y - chain[k][0]) / (chain[k + 1][0] - chain[k][0]); w = [[chain[k][1], 1 - u], [chain[k + 1][1], u]]; break; }
      if (k === chain.length - 2) w = [[chain.at(-1)[1], 1]];
    }
    for (let m = 0; m < M; m++) {
      const a = (m / M) * Math.PI * 2;
      const c = Math.cos(a), sn = Math.sin(a);
      const ex = 2.4; // etwas eckiger als eine Ellipse
      const sx = Math.sign(sn) * Math.pow(Math.abs(sn), 2 / ex), sz = Math.sign(c) * Math.pow(Math.abs(c), 2 / ex);
      pos.push(hw * sx, y, cz + (c > 0 ? zf : zb) * sz);
      skI.push(w[0][0], (w[1] || [0])[0], 0, 0); skW.push(w[0][1], (w[1] || [0, 0])[1], 0, 0);
    }
  }
  for (let r = 0; r < R; r++) for (let m = 0; m < M; m++) {
    const a = r * M + m, b = r * M + ((m + 1) % M), c = a + M, d = b + M;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skI, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skW, 4));
  g.setIndex(idx); g.computeVertexNormals();
  // Bauch-Zone für Rumpf-Übungen
  const n = pos.length / 3, glow = new Float32Array(n);
  g.setAttribute('aGlow', new THREE.BufferAttribute(glow, 1));
  const m = new THREE.SkinnedMesh(g, mat);
  surf.parent.add(m);
  m.position.copy(surf.position); m.quaternion.copy(surf.quaternion); m.scale.copy(surf.scale);
  m.bind(surf.skeleton, surf.bindMatrix);
  m.castShadow = true; m.frustumCulled = false;
  return m;
}
function hideWaistBall(fig) {
  let j = null; fig.traverse((o) => { if (o.name === 'Beta_Joints') j = o; });
  if (!j) return;
  const g = j.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
  const names = j.skeleton.bones.map((b) => b.name.replace('mixamorig', ''));
  const hide = new Uint8Array(P.count);
  for (let i = 0; i < P.count; i++) {
    let best = 0, bn = '';
    for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > best) { best = w; bn = names[SI.getComponent(i, k)]; } }
    const y = P.getY(i), ax = Math.abs(P.getX(i));
    if (ax < 0.125 && y > 0.86 && y < 1.4 && /^(Hips|Spine|Spine1|Spine2)$/.test(bn)) hide[i] = 1;
  }
  const I = g.index.array, keep = [];
  for (let t = 0; t < I.length; t += 3) if (!(hide[I[t]] || hide[I[t + 1]] || hide[I[t + 2]])) keep.push(I[t], I[t + 1], I[t + 2]);
  g.setIndex(keep);
}

// ---------- Glüh-Shader in das Material einhängen ----------
function glowMaterial(base, accent) {
  const m = base;
  m.userData.uGlowCol = { value: new THREE.Color(accent) };
  m.userData.uGlowK = { value: 0 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uGlowCol = m.userData.uGlowCol; sh.uniforms.uGlowK = m.userData.uGlowK;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow;\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;\nuniform vec3 uGlowCol;\nuniform float uGlowK;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float gFr = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 2.2);
        float gW = pow(smoothstep(0.0, 1.0, vGlow), 1.4);
        totalEmissiveRadiance += uGlowCol * gW * uGlowK * (0.06 + 2.2 * gFr);`);
  };
  return m;
}

// ---------- Geräte ----------
function buildProps(M) {
  const P = {};
  const sh = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
  // Hantelscheibe als Drehkörper: gerundeter Rand, vertiefte Mitte, Nabe
  const prof = (R, W) => [[0.026, -W * 0.42], [0.058, -W * 0.42], [0.066, -W * 0.36], [R * 0.86, -W * 0.36], [R * 0.9, -W * 0.5], [R - 0.008, -W * 0.5], [R, -W * 0.38], [R, W * 0.38], [R - 0.008, W * 0.5], [R * 0.9, W * 0.5], [R * 0.86, W * 0.36], [0.066, W * 0.36], [0.058, W * 0.42], [0.026, W * 0.42], [0.026, -W * 0.42]];
  const plateGeo = (R, W) => { const g = new THREE.LatheGeometry(prof(R, W).map(([r, y]) => new THREE.Vector2(r, y)), 72); g.rotateZ(Math.PI / 2); return g; };
  const bigPlate = plateGeo(0.225, 0.05), smallPlate = plateGeo(0.165, 0.036);
  const bar = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.75, 24), M.metal); shaft.rotation.z = Math.PI / 2; bar.add(shaft);
  for (const s of [1, -1]) {
    const pl = new THREE.Mesh(bigPlate, M.plate); pl.position.x = s * 0.66; bar.add(pl);
    const pl2 = new THREE.Mesh(smallPlate, M.plate); pl2.position.x = s * 0.708; bar.add(pl2);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 24), M.metal); sleeve.rotation.z = Math.PI / 2; sleeve.position.x = s * 0.72; bar.add(sleeve);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.03, 24), M.metal); col.rotation.z = Math.PI / 2; col.position.x = s * 0.6; bar.add(col);
  }
  P.bar = sh(bar);
  const head = new RoundedBoxGeometry(0.1, 0.07, 0.1, 3, 0.012);
  const db = () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 16), M.metal));
    for (const s of [1, -1]) { const w = new THREE.Mesh(head, M.plate); w.position.y = s * 0.11; g.add(w); }
    return sh(g);
  };
  P.dbL = db(); P.dbR = db(); P.db1 = db(); P.db1.scale.setScalar(1.25);
  const bench = new THREE.Group();
  const top = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.08, 1.1, 4, 0.025), M.pad); top.position.y = 0.42; bench.add(top);
  for (const z of [-0.42, 0.42]) { const leg = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.38, 0.05, 2, 0.01), M.frame); leg.position.set(0, 0.19, z); bench.add(leg); }
  P.bench = sh(bench);
  P.step = sh(new THREE.Mesh(new RoundedBoxGeometry(0.6, 0.1, 0.34, 3, 0.018), M.pad));
  P.mat = sh(new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.012, 1.9, 2, 0.005), new THREE.MeshStandardMaterial({ color: 0x060607, roughness: 1, metalness: 0 })));
  return P;
}

// ---------- Studio ----------
function envMap(renderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.MeshBasicMaterial({ color: 0x050506, side: THREE.BackSide })));
  const panel = (w, h, c, x, y, z, rx, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); s.add(m); };
  panel(4, 2.2, 0xffffff, 0, 4.8, 0.5, Math.PI / 2, 0);          // Softbox oben
  panel(0.5, 4, 0xbfc8d8, -4.6, 2, -1.5, 0, Math.PI / 2);        // Streifenlicht links hinten
  panel(0.5, 4, 0xe8dccc, 4.6, 2, -1.5, 0, -Math.PI / 2);        // Streifenlicht rechts hinten
  panel(2.5, 1.5, 0x3a3d44, 0, 1.6, 4.8, 0, Math.PI);            // schwache Front
  const tex = pm.fromScene(s, 0.03).texture;
  pm.dispose();
  return tex;
}
function bgTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 320;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(128, 120, 0, 128, 140, 230);
  r.addColorStop(0, '#1c1d21'); r.addColorStop(0.6, '#08080a'); r.addColorStop(1, '#000');
  g.fillStyle = r; g.fillRect(0, 0, 256, 320);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function floorTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, 'rgba(255,255,255,0.075)'); r.addColorStop(0.6, 'rgba(255,255,255,0.02)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

export async function createStage(canvas, { accent = '#ededef', pixelRatio = Math.min(2.5, window.devicePixelRatio || 1), interactive = true, model = './models/Xbot.glb' } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(pixelRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.environment = envMap(renderer); scene.environmentIntensity = 0.9;
  scene.background = bgTex();
  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(1.2, 4.5, 2.2); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -1.8, right: 1.8, top: 2.4, bottom: -0.8, near: 0.5, far: 10 }); key.shadow.bias = -0.0005; key.shadow.radius = 6;
  scene.add(key);
  const rimL = new THREE.DirectionalLight(0xc9d6ff, 4.2); rimL.position.set(-3, 2.5, -3.2); scene.add(rimL);
  const rimR = new THREE.DirectionalLight(0xffe6cc, 3.0); rimR.position.set(3.2, 2, -2.6); scene.add(rimR);
  const glowFloor = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: floorTex(), transparent: true, depthWrite: false }));
  glowFloor.rotation.x = -Math.PI / 2; glowFloor.position.y = 0.001; scene.add(glowFloor);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.6 }));
  shadow.rotation.x = -Math.PI / 2; shadow.receiveShadow = true; scene.add(shadow);

  // Modell laden und Materialien ersetzen
  const gltf = await new GLTFLoader().loadAsync(model);
  const fig = gltf.scene;
  scene.add(fig);
  const accentCol = new THREE.Color(accent);
  const surfMat = glowMaterial(new THREE.MeshPhysicalMaterial({ color: 0x26272c, roughness: 0.4, metalness: 0.1, clearcoat: 0.9, clearcoatRoughness: 0.28, sheen: 0.35, sheenColor: new THREE.Color(0x8a93a3), sheenRoughness: 0.6 }), accentCol);
  const jointMat = new THREE.MeshPhysicalMaterial({ color: 0x232429, roughness: 0.34, metalness: 0.45, clearcoat: 0.9, clearcoatRoughness: 0.25 });
  let surf = null;
  fig.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    o.castShadow = true; o.frustumCulled = false;
    if (o.name === 'Beta_Surface') { o.material = surfMat; surf = o; } else o.material = jointMat;
  });
  // Durchgehender Bauch: eigenes, mitgeskinntes Stück zwischen Becken und Brustkorb,
  // die Kugel an der Taille wird ausgeblendet
  const ab = abdomen(surf, surfMat);
  hideWaistBall(fig);
  const Z = zones(surf);
  const glowAttr = new THREE.BufferAttribute(new Float32Array(surf.geometry.attributes.position.count), 1);
  surf.geometry.setAttribute('aGlow', glowAttr);

  // Skelett
  const B = {};
  fig.traverse((o) => { if (o.isBone) B[o.name.replace('mixamorig', '')] = o; });
  fig.updateMatrixWorld(true);
  const rest = {};
  for (const [n, b] of Object.entries(B)) rest[n] = { q: b.quaternion.clone(), wq: b.getWorldQuaternion(new THREE.Quaternion()), wp: b.getWorldPosition(V()) };
  const len = (a, b) => rest[a].wp.distanceTo(rest[b].wp);
  const L = { thigh: len('LeftUpLeg', 'LeftLeg'), shin: len('LeftLeg', 'LeftFoot'), up: len('LeftArm', 'LeftForeArm'), fore: len('LeftForeArm', 'LeftHand') };
  // Ziel-Richtung im lokalen Knochen-Raum (zum Kind) und Vorwärts-Achse
  const aimInfo = {};
  const childOf = { UpLeg: 'Leg', Leg: 'Foot', Arm: 'ForeArm', ForeArm: 'Hand' };
  for (const side of ['Left', 'Right']) for (const [a, c] of Object.entries(childOf)) {
    const b = B[side + a], ch = B[side + c];
    const aimL = ch.position.clone().normalize();
    const invW = rest[side + a].wq.clone().invert();
    aimInfo[side + a] = { aimL, fwdL: V(0, 0, 1).applyQuaternion(invW) };
  }
  const _m1 = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _pq = new THREE.Quaternion();
  function aim(name, dir, ant) {
    const b = B[name], info = aimInfo[name];
    const a = dir.clone().normalize();
    const f = ant.clone().addScaledVector(a, -ant.dot(a)).normalize();
    const s = V().crossVectors(a, f);
    const aL = info.aimL, fL = info.fwdL.clone().addScaledVector(aL, -info.fwdL.dot(aL)).normalize(), sL = V().crossVectors(aL, fL);
    _m1.makeBasis(a, f, s); _m2.makeBasis(aL, fL, sL).transpose();
    _q.setFromRotationMatrix(_m1.multiply(_m2));
    b.parent.getWorldQuaternion(_pq);
    b.quaternion.copy(_pq.invert().multiply(_q));
    b.updateMatrixWorld(true);
  }
  function setWorldQ(name, wq) {
    const b = B[name];
    b.parent.getWorldQuaternion(_pq);
    b.quaternion.copy(_pq.invert().multiply(wq));
    b.updateMatrixWorld(true);
  }
  // Finger zur Faust (für Stange/Hanteln)
  function fist(side, amt) {
    for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) for (let k = 1; k <= 3; k++) {
      const n = `${side}Hand${f}${k}`; if (!B[n]) continue;
      B[n].quaternion.copy(rest[n].q).multiply(qFrom(0, 0, (side === 'Left' ? -1 : 1) * amt * (k === 1 ? 55 : 70)));
    }
    for (let k = 2; k <= 3; k++) { const n = `${side}HandThumb${k}`; if (B[n]) B[n].quaternion.copy(rest[n].q).multiply(qFrom(0, 0, (side === 'Left' ? -1 : 1) * amt * 30)); }
  }

  const P = buildProps({
    metal: new THREE.MeshPhysicalMaterial({ color: 0xd0d2d7, roughness: 0.16, metalness: 1, clearcoat: 0.5 }),
    plate: new THREE.MeshPhysicalMaterial({ color: 0x101012, roughness: 0.5, metalness: 0.15, clearcoat: 0.45, clearcoatRoughness: 0.4 }),
    pad: new THREE.MeshPhysicalMaterial({ color: 0x151518, roughness: 0.62, sheen: 0.6, sheenColor: new THREE.Color(0x5a606b), sheenRoughness: 0.5 }),
    frame: new THREE.MeshPhysicalMaterial({ color: 0x2b2d32, roughness: 0.35, metalness: 0.8 }),
  });
  for (const k of ['bar', 'dbL', 'dbR', 'db1', 'bench', 'step', 'mat']) { P[k].visible = false; scene.add(P[k]); }

  let ex = null, fit = null, orbit = 0, orbitV = 0, dragX = null, playing = false, raf = 0, t0 = 0;
  const effortK = { v: 0 };

  function setExercise(id) {
    ex = EXERCISES[id];
    P.bench.visible = !!ex.bench; if (ex.bench) P.bench.position.set(...ex.bench);
    P.step.visible = !!ex.step; if (ex.step) P.step.position.set(...ex.step);
    P.mat.visible = !!ex.mat; if (ex.mat) P.mat.position.set(0, 0.006, -0.25);
    // Glühen nur für Hauptmuskeln (Gewicht ≥ 0,6), Nebenmuskeln ganz leicht
    const a = glowAttr.array; a.fill(0);
    for (const [m, wt] of Object.entries(ex.musc || {})) {
      const z = Z[m]; if (!z) continue;
      const k = wt >= 0.6 ? 1 : wt * 0.25;
      for (let i = 0; i < a.length; i++) a[i] = Math.max(a[i], z[i] * k);
    }
    glowAttr.needsUpdate = true;
    orbit = 0; fit = null; resize();
  }

  let clock = 0;
  function posed(t) {
    const pose = poseAt(ex, t);
    // ruhige Atmung im Oberkörper
    const br = Math.sin(clock * 1.6) * 1.1;
    pose.c = [(pose.c?.[0] || 0) + br, pose.c?.[1] || 0, pose.c?.[2] || 0];
    const qp = qFrom(...(pose.pr || [0, 0, 0]));
    // Becken
    const hips = B.Hips;
    hips.position.copy(hips.parent.worldToLocal(V(...pose.p)));
    setWorldQ('Hips', qp.clone().multiply(rest.Hips.wq));
    // Wirbelsäule: Neigung auf drei Wirbel verteilt
    const qc = qFrom(...(pose.c || [0, 0, 0]));
    const I = new THREE.Quaternion();
    ['Spine', 'Spine1', 'Spine2'].forEach((n, i) => setWorldQ(n, qp.clone().multiply(I.clone().slerp(qc, (i + 1) / 3)).multiply(rest[n].wq)));
    setWorldQ('Neck', qp.clone().multiply(qc).multiply(qFrom((pose.h || 0) * 0.4, 0, 0)).multiply(rest.Neck.wq));
    setWorldQ('Head', qp.clone().multiply(qc).multiply(qFrom(pose.h || 0, 0, 0)).multiply(rest.Head.wq));
    const qwc = qp.clone().multiply(qc);
    // Stange: auf dem oberen Rücken, auf der Hüfte oder frei aus den Keyframes
    const A = ex.attach || {};
    let barPos = pose.bar ? V(...pose.bar) : null;
    if (A.bar === 'back') barPos = B.Spine2.getWorldPosition(V()).add(V(0, 0.14, -0.1).applyQuaternion(qwc));
    if (A.bar === 'hips') barPos = B.Hips.getWorldPosition(V()).add(V(0, -0.05, 0.16).applyQuaternion(qp));
    // Beine
    const out = {};
    for (const [s, side, key] of [[1, 'Left', 'fl'], [-1, 'Right', 'fr']]) {
      const f = pose[key];
      const hip = B[side + 'UpLeg'].getWorldPosition(V());
      const ankle = V(f[0], f[1], f[2]);
      const pk = pose['k' + side[0].toLowerCase()];
      const pole = (pk ? V(...pk) : V(s * 0.15, 0, 1)).normalize();
      const r = ik(hip, ankle, L.thigh, L.shin, pole);
      aim(side + 'UpLeg', r.b.clone().sub(hip), pole);
      aim(side + 'Leg', r.c.clone().sub(r.b), pole);
      let fq = qFrom(f[3] || 0, f[4] ?? s * 8, 0);
      if (f[5]) fq = qFrom(f[5], 0, 0).multiply(fq);
      setWorldQ(side + 'Foot', fq.multiply(rest[side + 'Foot'].wq));
    }
    // Arme
    const chestP = B.Spine2.getWorldPosition(V()), gripAx = {};
    for (const [s, side, key] of [[1, 'Left', 'hl'], [-1, 'Right', 'hr']]) {
      const shp = B[side + 'Arm'].getWorldPosition(V());
      let target, grip = 0, pole = V(s * 0.45, -0.3, -1).normalize();
      const h = pose[key];
      if (A.bar === 'back') { target = barPos.clone().add(V(s * 0.4, -0.04, -0.005)); grip = 1; pole = V(s * 0.35, -1, -0.55).normalize(); }
      else if (A.bar === 'hips') { target = barPos.clone().add(V(s * 0.27, 0.0, 0.02)); grip = 1; pole = V(s * 0.8, -0.2, 0).normalize(); }
      else if (pose.db === 'goblet') { target = chestP.clone().add(V(s * 0.045, -0.02, 0.24).applyQuaternion(qwc)); grip = 1; pole = V(s * 0.6, -1, 0.1).applyQuaternion(qwc).normalize(); }
      else if (Array.isArray(h) && h[0] === 'run') { target = shp.clone().add(V(s * 0.05, -0.37, 0.04 + h[1] * 0.2).applyQuaternion(qwc)); grip = 0.8; pole = V(s * 0.25, -0.3, -1).applyQuaternion(qwc).normalize(); }
      else if (Array.isArray(h) && h[0] === 'sh') { target = shp.clone().add(V(s * h[1], h[2], h[3])); grip = (pose.db || A.bar === 'hands') ? 1 : 0.6; const ea = pose.ea; if (ea) pole = V(s * ea[0], ea[1], ea[2]).normalize(); }
      else if (Array.isArray(h)) { target = V(...h); grip = pose.bar ? 1 : 0.15; const ep = pose['e' + side[0].toLowerCase()]; if (ep) pole = V(...ep).normalize(); }
      else { target = shp.clone().add(V(s * 0.035, -(L.up + L.fore - 0.02), 0.03)); grip = pose.db ? 1 : 0.25; }
      const r = ik(shp, target, L.up, L.fore, pole);
      const ant = pole.clone().negate();
      aim(side + 'Arm', r.b.clone().sub(shp), ant);
      let antF = ant;
      if (ex.hinge) { // Unterarm dreht sich mit dem Ellenbogen-Scharnier mit (Curls, Rudern)
        const u = r.b.clone().sub(shp).normalize(), f = r.c.clone().sub(r.b).normalize();
        antF = ant.clone().addScaledVector(u, -ant.dot(u)).normalize().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(u, f));
      }
      const fdir = r.c.clone().sub(r.b).normalize();
      antF = antF.clone().addScaledVector(fdir, -antF.dot(fdir)).normalize();
      if (pose.sup) antF.applyAxisAngle(fdir, s * pose.sup * DEG); // Unterarm drehen: + = Handfläche nach vorn/oben, − = Obergriff
      aim(side + 'ForeArm', fdir, antF);
      gripAx[side] = antF.clone();
      fist(side, grip);
      out[side] = B[side + 'Hand'];
    }
    fig.updateMatrixWorld(true);
    if (A.bar === 'hands') barPos = B.LeftHandMiddle1.getWorldPosition(V()).add(B.RightHandMiddle1.getWorldPosition(V())).multiplyScalar(0.5).add(V(0, -0.012, 0.0));
    // Geräte
    P.bar.visible = !!barPos; if (barPos) P.bar.position.copy(barPos);
    for (const [side, k] of [['Left', 'dbL'], ['Right', 'dbR']]) {
      const show = pose.db === 1 || (pose.db === 'L' && side === 'Left') || (pose.db === 'R' && side === 'Right');
      P[k].visible = !!show;
      if (show) {
        P[k].position.copy(B[side + 'HandMiddle1'].getWorldPosition(V()));
        P[k].quaternion.setFromUnitVectors(V(0, 1, 0), gripAx[side]); // Griff quer durch die Faust
      }
    }
    P.db1.visible = pose.db === 'goblet';
    if (P.db1.visible) {
      P.db1.position.copy(B.LeftHandMiddle1.getWorldPosition(V()).add(B.RightHandMiddle1.getWorldPosition(V())).multiplyScalar(0.5)).add(V(0, -0.02, 0.02).applyQuaternion(qwc));
      P.db1.quaternion.copy(qwc);
    }
    return pose;
  }

  function computeFit() {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      posed(i / 10);
      for (const n of ['Hips', 'HeadTop_End', 'LeftFoot', 'RightFoot', 'LeftToe_End', 'RightToe_End', 'LeftHand', 'RightHand', 'LeftForeArm', 'RightForeArm', 'LeftLeg', 'RightLeg', 'LeftArm', 'RightArm']) pts.push(B[n].getWorldPosition(V()));
      pts.push(B.HeadTop_End.getWorldPosition(V()).add(V(0, 0.03, 0)));
      if (P.bar.visible) for (const sx of [-0.73, 0.73]) for (const dy of [-0.23, 0.23]) for (const dz of [-0.23, 0.23]) pts.push(P.bar.position.clone().add(V(sx, dy, dz)));
    }
    if (P.bench.visible) { const b = P.bench.position; for (const x of [-0.16, 0.16]) for (const z of [-0.55, 0.55]) for (const y of [0, 0.46]) pts.push(V(b.x + x, y, b.z + z)); }
    if (P.step.visible) { const b = P.step.position; for (const x of [-0.3, 0.3]) for (const z of [-0.16, 0.16]) pts.push(V(b.x + x, 0.1, b.z + z)); }
    if (P.mat.visible) for (const z of [-1.1, 0.6]) pts.push(V(0, 0, z));
    const box = new THREE.Box3().setFromPoints(pts);
    const c = box.getCenter(V());
    const dir = V(...ex.cam.pos).sub(V(...ex.cam.look)).normalize();
    fit = { c, dir, pts };
  }
  let drift = 0, view = { margin: 0.9, shift: 0 }, glowScale = 1;
  function camAt() {
    const dir = fit.dir.clone().applyAxisAngle(V(0, 1, 0), orbit + drift);
    const right = V().crossVectors(V(0, 1, 0), dir).normalize(), u = V().crossVectors(dir, right);
    const tv = Math.tan((cam.fov / 2) * DEG) * view.margin, th = tv * cam.aspect;
    let d = 0;
    for (const p of fit.pts) { const q = p.clone().sub(fit.c); const z = q.dot(dir); d = Math.max(d, z + Math.abs(q.dot(right)) / th, z + Math.abs(q.dot(u)) / tv); }
    cam.position.copy(fit.c).addScaledVector(dir, d);
    const sh = u.clone().multiplyScalar(view.shift * 2 * d * Math.tan((cam.fov / 2) * DEG));
    cam.position.add(sh);
    cam.lookAt(fit.c.clone().add(sh));
  }
  function frame(t) {
    if (!ex) return;
    if (!fit) computeFit();
    const pose = posed(t);
    surfMat.userData.uGlowK.value = (0.55 + 0.45 * pose._effort) * glowScale;
    camAt();
    glowFloor.position.set(fit.c.x, 0.001, fit.c.z);
    renderer.render(scene, cam);
  }
  function resize() {
    const w = canvas.clientWidth || canvas.width, h = canvas.clientHeight || canvas.height;
    renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  function loop(now) {
    if (!playing) return;
    if (!canvas.isConnected) { playing = false; return; }
    if (dragX === null) { orbitV *= 0.94; orbit += orbitV; }
    clock = (now - t0) / 1000;
    drift = 0.13 * Math.sin(clock * 0.22);
    frame(((now - t0) / 1000) / ex.dur);
    raf = requestAnimationFrame(loop);
  }
  if (interactive) {
    canvas.style.touchAction = 'pan-y';
    canvas.addEventListener('pointerdown', (e) => { dragX = e.clientX; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => { if (dragX === null) return; const dx = e.clientX - dragX; dragX = e.clientX; orbit -= dx * 0.01; orbitV = -dx * 0.01; });
    const up = () => { dragX = null; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  }
  return {
    setExercise, resize, setOrbit: (a) => { orbit = a; },
    L, setView(v) { Object.assign(view, v); fit = null; }, setGlow(k) { glowScale = k; },
    seek: (t, sec) => { if (sec != null) { clock = sec; drift = 0.13 * Math.sin(sec * 0.22); } frame(t); },
    setAccent(c) { accentCol.set(c); surfMat.userData.uGlowCol.value.set(c); },
    play() { if (playing) return; playing = true; t0 = performance.now(); raf = requestAnimationFrame(loop); },
    stop() { playing = false; cancelAnimationFrame(raf); },
    dispose() { playing = false; cancelAnimationFrame(raf); renderer.dispose(); },
  };
}

// ---------- Für die App: eine Bühne, die zwischen Seiten wandert ----------
let stageP = null, cv = null;
export async function mountFigure(container, key, accent = '#e8eaf0') {
  if (!cv) { cv = document.createElement('canvas'); cv.className = 'fig3d-cv'; }
  container.appendChild(cv);
  if (!stageP) stageP = createStage(cv, { accent, model: './models/Xbot.glb' });
  const st = await stageP;
  if (!cv.isConnected) return st;
  st.setAccent(accent); st.setExercise(key); st.resize(); st.play();
  return st;
}
