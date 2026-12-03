// Trexo Trailblazers: Storybook Meadow, the park extension north of the old hedge.
// Reached through the existing gap in the north hedge (x 2..13, beside the Ferris wheel). Holds the Storybook Castle,
// the Trexo booth, lawns, gardens and a path loop. Collision comes from grids baked from the castle and booth models.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CASTLE_GRID, BOOTH_GRID } from './meadow-grids.js';

export const MEADOW = { x0: -29.2, x1: 29.2, z0: 25, z1: 79.2 };
export const CASTLE_AT = { x: 0, z: 60, ry: Math.PI };    // gate faces south, toward the park
export const BOOTH_AT = { x: -13.2, z: 37, ry: Math.PI / 2 }; // counter faces east, toward the main path
export const MEADOW_PATHS = [
  [[3, 24.6], [3, 37]], [[3, 37], [0.6, 42]], [[0.6, 42], [0, 46.2]],          // gap -> castle approach
  [[3, 37], [-9.6, 37]],                                                          // to the Trexo booth
  [[-20, 44], [20, 44]], [[-20, 44], [-20, 76]], [[-20, 76], [20, 76]], [[20, 76], [20, 44]], // castle garden loop
  [[-20, 44], [-20, 31]], [[-20, 31], [-5, 31]], [[-5, 31], [1.9, 33.5]],         // west lawn walk
  [[20, 44], [21, 31]], [[21, 31], [14, 37.5]], [[14, 37.5], [3.5, 37.5]]         // east lawn walk, behind the Ferris wheel
];

function grid(G) {
  const bits = Uint8Array.from(atob(G.bits), c => c.charCodeAt(0)), hts = Uint8Array.from(atob(G.heights), c => c.charCodeAt(0));
  const idx = (lx, lz) => { const i = Math.floor((lx - G.x0) / G.cell), j = Math.floor((lz - G.z0) / G.cell); return (i < 0 || j < 0 || i >= G.w || j >= G.h) ? -1 : j * G.w + i; };
  return { blocked: (lx, lz) => { const k = idx(lx, lz); return k >= 0 && ((bits[k >> 3] >> (k & 7)) & 1) === 1; }, height: (lx, lz) => { const k = idx(lx, lz); return k >= 0 ? hts[k] / 100 : 0; } };
}
// world -> model-local for a model placed at (x, z) and turned by ry about y
const toLocal = (P, x, z) => { const dx = x - P.x, dz = z - P.z, c = Math.cos(P.ry), s = Math.sin(P.ry); return [dx * c - dz * s, dx * s + dz * c]; };
const toWorld = (P, lx, lz) => { const c = Math.cos(P.ry), s = Math.sin(P.ry); return [P.x + lx * c + lz * s, P.z - lx * s + lz * c]; };

export function createMeadow({ world, G, block, decor = 1, pathMaterial }) {
  const rand = (() => { let s = 98765; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const cg = grid(CASTLE_GRID), bg = grid(BOOTH_GRID);
  const circles = [];
  const blk = (x, z, r) => { block(x, z, r); circles.push([x, z, r]); };
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
  const flat = c => std(c, { flatShading: true });
  const o3 = new THREE.Object3D();
  const inst = (geo, mat, list, shadow = true) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); m.count = list.length;
    list.forEach((p, i) => { o3.position.set(p.x, p.y || 0, p.z); o3.rotation.set(0, p.ry || 0, 0); if (p.sv) o3.scale.set(...p.sv); else o3.scale.setScalar(p.s || 1); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); if (p.c) m.setColorAt(i, new THREE.Color(p.c)); });
    m.castShadow = shadow; m.receiveShadow = true; world.add(m); return m; };

  // ---------- ground: a lawn inside the new hedge ----------
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(MEADOW.x1 - MEADOW.x0 + 2, MEADOW.z1 - MEADOW.z0 + 1), std('#6cbf5f', { roughness: 1 }));
  lawn.rotation.x = -Math.PI / 2; lawn.position.set(0, -0.02, (MEADOW.z0 + MEADOW.z1) / 2 + 0.5); lawn.receiveShadow = true; world.add(lawn);

  // ---------- hedge around the meadow (joins the park hedge at z 25) ----------
  const hedge = [];
  const run = (x0, z0, x1, z1) => { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 2); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; hedge.push({ x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, sv: [Math.abs(x1 - x0) > 1 ? len / n + 0.05 : 1.2, 1.6, Math.abs(z1 - z0) > 1 ? len / n + 0.05 : 1.2], y: 0.8 }); } };
  run(MEADOW.x0 - 0.6, 25.5, MEADOW.x0 - 0.6, MEADOW.z1 + 0.6); run(MEADOW.x1 + 0.6, 25.5, MEADOW.x1 + 0.6, MEADOW.z1 + 0.6); run(MEADOW.x0 - 0.6, MEADOW.z1 + 0.6, MEADOW.x1 + 0.6, MEADOW.z1 + 0.6);
  inst(new THREE.BoxGeometry(1, 1, 1), flat('#2f8a45'), hedge);

  // ---------- paths ----------
  const W = 2.4, pg = [];
  for (const [a, b] of MEADOW_PATHS) { const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    const g = new THREE.PlaneGeometry(W, len); g.rotateX(-Math.PI / 2); g.rotateY(Math.atan2(dx, dz)); g.translate((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2); pg.push(g.toNonIndexed());
    for (const p of [a, b]) { const c = new THREE.CircleGeometry(W / 2, 18); c.rotateX(-Math.PI / 2); c.translate(p[0], 0, p[1]); pg.push(c.toNonIndexed()); } }
  const pathGeo = mergeGeometries(pg); { const p = pathGeo.attributes.position, uv = pathGeo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2.5, p.getZ(i) / 2.5); }
  const paths = new THREE.Mesh(pathGeo, pathMaterial || std('#e9d3a3')); paths.position.y = 0.035; paths.receiveShadow = true; world.add(paths);
  const segDist = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz; const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L)); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); };
  const nearPath = (x, z, m) => MEADOW_PATHS.some(([a, b]) => segDist(x, z, a, b) < W / 2 + m);

  // ---------- the castle ----------
  let castle = null;
  if (G.castle) { castle = G.castle.scene; castle.position.set(CASTLE_AT.x, 0, CASTLE_AT.z); castle.rotation.y = CASTLE_AT.ry;
    castle.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (/^NAV_/.test(o.name)) o.visible = false; } }); world.add(castle); }
  const inCastle = (x, z) => { const [lx, lz] = toLocal(CASTLE_AT, x, z); return lx > -13.2 && lx < 13.2 && lz > -12 && lz < 13.6 ? [lx, lz] : null; };

  // ---------- the Trexo booth (3 staff handing out flyers) ----------
  let booth = null, bmix = null, bIdle = null, bHand = null;
  if (G.booth) { booth = G.booth.scene; booth.position.set(BOOTH_AT.x, 0, BOOTH_AT.z); booth.rotation.y = BOOTH_AT.ry;
    booth.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.isSkinnedMesh) o.frustumCulled = false; if (/^NAV_/.test(o.name)) o.visible = false; } }); world.add(booth);
    const clip = n => G.booth.animations.find(a => a.name === n);
    bmix = new THREE.AnimationMixer(booth); if (clip('Idle')) { bIdle = bmix.clipAction(clip('Idle')); bIdle.play(); } if (clip('HandOutFlyers')) { bHand = bmix.clipAction(clip('HandOutFlyers')); bHand.play(); bHand.weight = 0; }
    for (const [lx, lz] of [[-1.3, 1.85], [1.9, 1.8], [0, 0.6]]) { const [x, z] = toWorld(BOOTH_AT, lx, lz); blk(x, z, 0.32); } }
  const inBooth = (x, z) => { const [lx, lz] = toLocal(BOOTH_AT, x, z); return lx > -3.6 && lx < 3.6 && lz > -2.4 && lz < 3.0 ? [lx, lz] : null; };
  const boothEntry = (() => { const [x, z] = toWorld(BOOTH_AT, 0, 3.6); return { x, z }; })();

  // ---------- welcome arch at the hedge gap ----------
  const arch = new THREE.Group(); arch.position.set(3, 0, 28.4); world.add(arch);
  const post = flat('#ffffff'), roofM = flat('#9b5de5');
  for (const x of [-1.9, 1.9]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 4, 10), post); p.position.set(x, 2, 0); p.castShadow = true; arch.add(p); blk(3 + x, 28.4, 0.3); }
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const c = cv.getContext('2d');
  const drawSign = () => { c.fillStyle = '#fffdf6'; c.fillRect(0, 0, 512, 128); c.strokeStyle = '#9b5de5'; c.lineWidth = 12; c.strokeRect(6, 6, 500, 116); c.fillStyle = '#133047'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 58px "Baloo 2", sans-serif'; c.fillText('Storybook Meadow', 256, 66); tex.needsUpdate = true; };
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; drawSign(); if (document.fonts) document.fonts.ready.then(drawSign);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.05), std('#ffffff', { map: tex })); board.position.set(0, 4.1, 0.05); arch.add(board);
  const board2 = board.clone(); board2.rotation.y = Math.PI; board2.position.z = -0.05; arch.add(board2);
  const top = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.25, 0.5), roofM); top.position.y = 4.75; arch.add(top);

  // ---------- gardens: trees, flower beds, benches, lamps ----------
  const freeSpot = (x, z, m) => x > MEADOW.x0 + 1.5 && x < MEADOW.x1 - 1.5 && z > 29.5 && z < MEADOW.z1 - 1.5 && !nearPath(x, z, m) && !inCastle(x, z) && !inBooth(x, z) && !(x > -2 && x < 18 && z < 37) && !circles.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + m);
  const trees = [];
  for (let i = 0; i < 600 && trees.length < 46 * decor; i++) { const x = MEADOW.x0 + 2 + rand() * (MEADOW.x1 - MEADOW.x0 - 4), z = 30 + rand() * (MEADOW.z1 - 32); if (freeSpot(x, z, 2.2)) { const s = 0.75 + rand() * 0.6; trees.push({ x, z, s, c: ['#4cae55', '#3f9a4b', '#5bb760', '#e48bb5'][Math.floor(rand() * 4)] }); blk(x, z, 0.45); } }
  inst(new THREE.IcosahedronGeometry(1.4, 1), flat('#ffffff'), trees.map(t => ({ x: t.x, y: 2.7 * t.s + 0.6, z: t.z, s: t.s, c: t.c })));
  inst(new THREE.CylinderGeometry(0.18, 0.26, 2, 6), flat('#8b5a2b'), trees.map(t => ({ x: t.x, z: t.z, y: t.s, s: t.s })));
  const heads = [], leaves = [], PAL = ['#ff5d8f', '#ffd166', '#c77dff', '#ffffff', '#4cc9f0', '#ff924c'];
  for (const [a, b] of MEADOW_PATHS) { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); const nx = -(b[1] - a[1]) / len, nz = (b[0] - a[0]) / len;
    for (let d = 1.5; d < len - 1; d += 2.8 / decor) for (const side of [-1, 1]) { const t = d / len, bx = a[0] + (b[0] - a[0]) * t + nx * side * (W / 2 + 0.8), bz = a[1] + (b[1] - a[1]) * t + nz * side * (W / 2 + 0.8);
      for (let k = 0; k < 4; k++) { const fx = bx + (rand() - 0.5) * 0.9, fz = bz + (rand() - 0.5) * 0.9; if (nearPath(fx, fz, 0.15) || inCastle(fx, fz) || inBooth(fx, fz) || fz < 27.5) continue; const s = 0.7 + rand() * 0.6; heads.push({ x: fx, y: 0.32 * s + 0.05, z: fz, s, c: PAL[(k + Math.floor(d)) % PAL.length] }); leaves.push({ x: fx, y: 0.12 * s, z: fz, s, ry: rand() * 3 }); } } }
  inst(new THREE.IcosahedronGeometry(0.11, 0), flat('#ffffff'), heads, false);
  inst(new THREE.ConeGeometry(0.14, 0.28, 5), flat('#3e9b4f'), leaves, false);
  const lamps = [];
  for (const [a, b] of MEADOW_PATHS) { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); const nx = -(b[1] - a[1]) / len, nz = (b[0] - a[0]) / len; let side = 1;
    for (let d = 3; d < len; d += 8) { const t = d / len, x = a[0] + (b[0] - a[0]) * t + nx * side * (W / 2 + 0.35), z = a[1] + (b[1] - a[1]) * t + nz * side * (W / 2 + 0.35); if (!inCastle(x, z) && !inBooth(x, z) && z > 29) { lamps.push({ x, z }); blk(x, z, 0.18); } side *= -1; } }
  inst(new THREE.CylinderGeometry(0.06, 0.09, 3, 8), std('#2b3a55', { metalness: 0.4, roughness: 0.4 }), lamps.map(l => ({ x: l.x, y: 1.5, z: l.z })), false);
  const bulbMat = std('#fff3c4', { emissive: new THREE.Color('#ffcf6b'), emissiveIntensity: 0.4 });
  inst(new THREE.SphereGeometry(0.2, 12, 8), bulbMat, lamps.map(l => ({ x: l.x, y: 3.1, z: l.z })), false);
  const benches = [];
  for (const [x, z, ry] of [[-17.8, 52, Math.PI / 2], [-17.8, 66, Math.PI / 2], [17.8, 52, -Math.PI / 2], [17.8, 66, -Math.PI / 2], [-8, 42.2, 0], [8, 42.2, 0], [-12, 32.8, 0], [12, 39.7, Math.PI]]) if (!circles.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + 0.8)) { benches.push({ x, z, ry }); blk(x, z, 0.7); }
  const seat = new THREE.BoxGeometry(1.6, 0.08, 0.45), back = new THREE.BoxGeometry(1.6, 0.4, 0.06);
  inst(seat, flat('#c0723f'), benches.map(b => ({ x: b.x, y: 0.45, z: b.z, ry: b.ry })));
  inst(back, flat('#c0723f'), benches.map(b => ({ x: b.x - Math.sin(b.ry) * 0.2, y: 0.72, z: b.z - Math.cos(b.ry) * 0.2, ry: b.ry })));
  inst(new THREE.BoxGeometry(1.5, 0.42, 0.36), flat('#2b3a55'), benches.map(b => ({ x: b.x, y: 0.21, z: b.z, ry: b.ry, sv: [1, 1, 1] })));

  // ---------- collision + floor height ----------
  function blocked(x, z) {
    if (z < MEADOW.z0 + 1) return false; // the park grid handles the old hedge band
    if (x < MEADOW.x0 || x > MEADOW.x1 || z > MEADOW.z1) return true;
    const c = inCastle(x, z); if (c && cg.blocked(c[0], c[1])) return true;
    const b = inBooth(x, z); if (b && bg.blocked(b[0], b[1])) return true;
    return false;
  }
  function height(x, z) { const c = inCastle(x, z); return c ? cg.height(c[0], c[1]) : 0; }
  let near = 0;
  function update(dt, pos) {
    if (!bmix) return; const d = pos ? Math.hypot(pos.x - boothEntry.x, pos.z - boothEntry.z) : 99; near += ((d < 7 ? 1 : 0) - near) * Math.min(1, dt * 2);
    if (bHand) { bHand.weight = near; if (bIdle) bIdle.weight = 1 - near; } bmix.update(dt);
  }
  return { blocked, height, update, boothEntry, castleGate: (() => { const [x, z] = toWorld(CASTLE_AT, 0, 13.6); return { x, z }; })(), lamps: bulbMat, paths: MEADOW_PATHS };
}
