// Trexo Trailblazers: the living crowd.
// - Standing visitors use the animated crowd pack (adult_01..03, child_01). Those GLBs animate separate body-part nodes
//   (rotation tracks on arms/head), not a skeleton, so each visitor is a plain scene.clone() driven by its own AnimationMixer.
//   Clips: Idle_Loop, Clap_Loop, Cheer_Loop, Wave_Loop. Shirts are recoloured by swapping the shirt material (cached per colour).
// - Strolling visitors reuse the skinned adult from the character pair (clips Idle, WalkTest), with the hidden child's tracks removed.
// - Visitors queue at stations, watch attractions, wave when the player comes close, and cheer at celebrations.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const SHIRTS = ['#e63946', '#2a9d8f', '#f4a261', '#457b9d', '#8338ec', '#ffbe0b', '#06d6a0', '#ef476f', '#3a86ff'];
const SKINS = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#b87955', '#ffdbac'];

export function createCrowd({ world, G, obstacles, block, env, spots, walkRoutes, maxStanding = 24, maxWalkers = 4, onWave, onHello, prepCompanion }) {
  const rand = Math.random;
  const variants = ['adult_01', 'adult_02', 'adult_03', 'child_01'].filter(n => G[n]);
  const matCache = new Map();
  const tinted = (base, hex) => { const k = base.uuid + hex; if (!matCache.has(k)) { const m = base.clone(); m.color.set(hex); matCache.set(k, m); } return matCache.get(k); };
  const people = [];
  const occupied = (x, z, m) => people.some(p => Math.hypot(p.o.position.x - x, p.o.position.z - z) < m) || (env && env.blocked(x, z)) || obstacles.some(([ox, oz, r]) => Math.hypot(x - ox, z - oz) < r + 0.35);

  // ---------- standing visitors ----------
  function addStanding(x, z, faceX, faceZ, role, attraction) {
    if (people.length >= maxStanding || !variants.length) return null;
    if (occupied(x, z, 0.75)) return null;
    const isChild = role === 'child' || (role !== 'adult' && rand() < 0.3);
    const name = isChild ? 'child_01' : variants.filter(v => v !== 'child_01')[Math.floor(rand() * 3)] || variants[0];
    const g = G[name]; if (!g) return null;
    const o = g.scene.clone(true);
    const sc = (isChild ? 0.72 : 1) * (0.94 + rand() * 0.12);
    o.scale.setScalar(sc); o.position.set(x, 0.8 * sc, z);
    const shirt = SHIRTS[Math.floor(rand() * SHIRTS.length)], skin = SKINS[Math.floor(rand() * SKINS.length)];
    o.traverse(m => { if (!m.isMesh) return; m.castShadow = true;
      const n = m.material.name || '';
      if (/2676a8/.test(n)) m.material = tinted(m.material, shirt); else if (/b87955/.test(n)) m.material = tinted(m.material, skin); });
    const yaw = Math.atan2(faceX - x, faceZ - z); o.rotation.y = yaw;
    world.add(o); block(x, z, 0.32);
    const mixer = new THREE.AnimationMixer(o); const clips = Object.fromEntries(g.animations.map(c => [c.name, c]));
    const acts = {}; for (const k of ['Idle_Loop', 'Clap_Loop', 'Cheer_Loop', 'Wave_Loop']) if (clips[k]) acts[k] = mixer.clipAction(clips[k]);
    const p = { id: 'v' + people.length, o, mixer, acts, state: null, isChild, yaw, baseYaw: yaw, role, attraction, waveCool: rand() * 3, timer: 0, acc: 0, phase: rand() * 10, home: new THREE.Vector3(x, 0, z), met: false };
    play(p, 'Idle_Loop', 0); mixer.update(rand() * 1.0); // desync idle loops
    people.push(p); return p;
  }
  function play(p, key, fade = 0.35, dur = 0) {
    const to = p.acts[key] || p.acts.Idle_Loop; if (!to) return;
    if (p.state !== key) { const from = p.acts[p.state]; to.reset().setEffectiveWeight(1).play(); to.timeScale = 0.85 + Math.random() * 0.3; if (from && fade) to.crossFadeFrom(from, fade, false); else if (from) from.stop(); p.state = key; }
    p.timer = dur;
  }

  // queues and watchers at each attraction; spots = { id: { queue:[x,z,dirX,dirZ,n], watch:[x,z,r,n,a0,a1], face:[x,z] } }
  // candidates are handed out one spot at a time, so a small crowd budget still reaches every attraction
  const lists = Object.entries(spots).map(([id, s]) => { const L = [];
    if (s.queue) { const [qx, qz, dx, dz, n] = s.queue; for (let i = 0; i < (n || 3); i++) L.push([qx + dx * i * 0.95, qz + dz * i * 0.95, qx - dx * 5, qz - dz * 5, rand() < 0.3 ? 'child' : 'adult', id]); }
    if (s.watch) { const [wx, wz, r, n, a0 = 0, a1 = Math.PI * 2] = s.watch; const f = s.face || [wx, wz];
      for (let i = 0; i < (n || 3) * 2; i++) { const a = a0 + (a1 - a0) * ((i % (n || 3)) + 0.5) / (n || 3) + (rand() - 0.5) * 0.25, rr = r + (i >= (n || 3) ? 0.9 : 0) + rand() * 0.4; L.push([wx + Math.cos(a) * rr, wz + Math.sin(a) * rr, f[0], f[1], null, id]); } }
    return L; });
  for (let i = 0; i < 12; i++) for (const L of lists) if (L[i]) addStanding(...L[i]);

  // ---------- strolling visitors ----------
  const walkers = [];
  if (G.pair && walkRoutes.length) {
    const rig = G.pair.scene.getObjectByName('CHR_Companion_Rig'); const keep = new Set(); rig && rig.traverse(o => keep.add(o.name));
    const clipFor = n => { const c = G.pair.animations.find(a => new RegExp(n, 'i').test(a.name)); return c ? new THREE.AnimationClip(c.name, c.duration, c.tracks.filter(t => keep.has(t.name.split('.')[0]))) : null; };
    const walkClip = clipFor('walk'), idleClip = clipFor('idle');
    const atlasImg = (() => { let im = null; G.pair.scene.traverse(o => { if (!im && o.isMesh && o.material.map) im = o.material.map.image; }); return im; })();
    for (let i = 0; i < Math.min(maxWalkers, walkRoutes.length); i++) {
      const root = SkeletonUtils.clone(G.pair.scene); const g = new THREE.Group(); g.add(root);
      if (prepCompanion) prepCompanion(root); // strollers enjoy the park: no tablet
      root.traverse(o => { if (o.isMesh) { if (/Child|Trexo/.test(o.name)) o.visible = false; o.castShadow = true; if (o.isSkinnedMesh) o.frustumCulled = false; } });
      if (atlasImg) { const cv = document.createElement('canvas'); cv.width = atlasImg.width; cv.height = atlasImg.height; const c = cv.getContext('2d'); c.drawImage(atlasImg, 0, 0);
        c.fillStyle = SHIRTS[(i * 3 + 1) % SHIRTS.length]; c.fillRect(7 * 16, 2 * 16, 16, 16); c.fillStyle = SKINS[(i * 2 + 1) % SKINS.length]; c.fillRect(16, 2 * 16, 16, 16);
        const t = new THREE.CanvasTexture(cv); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; const mats = new Map();
        root.traverse(o => { if (o.isMesh) { if (!mats.has(o.material)) { const m = o.material.clone(); m.map = t; mats.set(o.material, m); } o.material = mats.get(o.material); } }); }
      let hips = null; rig && root.traverse(o => { if (!hips && /^Hips_/.test(o.name)) hips = o; });
      root.updateMatrixWorld(true); const hp = new THREE.Vector3(); if (hips) hips.getWorldPosition(hp); root.position.set(-hp.x, 0, -hp.z);
      g.scale.setScalar(0.95 + rand() * 0.08); world.add(g);
      const mixer = new THREE.AnimationMixer(root); const wa = walkClip ? mixer.clipAction(walkClip) : null, ia = idleClip ? mixer.clipAction(idleClip) : null;
      if (wa) wa.play(); if (ia) { ia.play(); ia.weight = 0; }
      const route = walkRoutes[i % walkRoutes.length]; const w = { g, mixer, wa, ia, route, seg: 0, dir: 1, t: rand(), pause: 0, speed: 1.0 + rand() * 0.3 };
      const a = route[0], b = route[1]; g.position.set(a[0] + (b[0] - a[0]) * w.t, 0, a[1] + (b[1] - a[1]) * w.t);
      walkers.push(w);
    }
  }

  // ---------- reactions ----------
  const v = new THREE.Vector3();
  function cheerAt(at, radius = 10, dur = 3) { for (const p of people) if (!p.locked && p.o.position.distanceTo(v.set(at.x, p.o.position.y, at.z)) < radius) { play(p, p.isChild ? 'Cheer_Loop' : (Math.random() < 0.6 ? 'Clap_Loop' : 'Cheer_Loop'), 0.25, dur + Math.random()); } }
  function attractionActive(id, on) { for (const p of people) if (p.attraction === id) { if (on) play(p, p.isChild || Math.random() < 0.4 ? 'Cheer_Loop' : 'Clap_Loop', 0.3, 0); else play(p, 'Idle_Loop', 0.4); p.locked = on; } }
  function nearest(pos, r = 2.6) { let best = null, bd = r; for (const p of people) { const d = Math.hypot(p.o.position.x - pos.x, p.o.position.z - pos.z); if (d < bd) { bd = d; best = p; } } return best; }

  let frame = 0;
  function update(dt, player, camPos, reduced) {
    frame++;
    for (const p of people) {
      const dPlayer = player ? Math.hypot(p.o.position.x - player.x, p.o.position.z - player.z) : 99;
      const dCam = camPos ? p.o.position.distanceTo(camPos) : 0;
      // react: wave and turn toward the player when they come close
      p.waveCool -= dt;
      if (player && dPlayer < 3.6 && p.waveCool <= 0 && !p.locked) { play(p, 'Wave_Loop', 0.25, 2.6); p.waveCool = 9 + Math.random() * 4; if (onHello) onHello(p, dPlayer); if (onWave) onWave(p); }
      const lookAt = (p.state === 'Wave_Loop' && player && dPlayer < 6) ? Math.atan2(player.x - p.o.position.x, player.z - p.o.position.z) : p.baseYaw;
      let dy = lookAt - p.o.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); p.o.rotation.y += dy * Math.min(1, dt * 4);
      if (p.timer > 0) { p.timer -= dt; if (p.timer <= 0 && !p.locked) play(p, 'Idle_Loop', 0.4); }
      // little idle shifts so groups don't look frozen
      if (!reduced && p.state === 'Idle_Loop') p.o.position.y = p.o.scale.x * 0.8 + Math.max(0, Math.sin(p.phase += dt * 0.7)) * 0.015;
      // animation LOD: skip far visitors, update mid-range ones every other frame
      p.o.visible = dCam < 38; // far visitors are tiny; hiding them saves ~12 draw calls each
      if (dCam > 38) continue;
      p.acc += dt; if (dCam > 22 && (frame & 1)) continue;
      p.mixer.update(p.acc); p.acc = 0;
    }
    for (const w of walkers) {
      const a = w.route[w.seg], b = w.route[w.seg + 1]; const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      let speed = w.speed;
      if (player) { const dx = player.x - w.g.position.x, dz = player.z - w.g.position.z, d = Math.hypot(dx, dz); const fwd = (b[0] - a[0]) * w.dir * dx + (b[1] - a[1]) * w.dir * dz; if (d < 1.6 && fwd > 0) speed = 0; } // let the player pass
      w.pause -= dt; if (w.pause > 0) speed = 0;
      w.t += w.dir * speed * dt / len;
      if (w.t > 1 || w.t < 0) { w.t = Math.min(1, Math.max(0, w.t)); const next = w.seg + w.dir; if (w.dir > 0 && w.seg >= w.route.length - 2) { w.dir = -1; w.t = 1; w.pause = 1.5 + Math.random() * 2; } else if (w.dir < 0 && w.seg <= 0) { w.dir = 1; w.t = 0; w.pause = 1.5 + Math.random() * 2; } else { w.seg = next; w.t = w.dir > 0 ? 0 : 1; } }
      const A = w.route[w.seg], B = w.route[w.seg + 1];
      w.g.position.set(A[0] + (B[0] - A[0]) * w.t, 0, A[1] + (B[1] - A[1]) * w.t);
      const want = Math.atan2((B[0] - A[0]) * w.dir, (B[1] - A[1]) * w.dir); let dy = want - w.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); w.g.rotation.y += dy * Math.min(1, dt * 5);
      const k = speed > 0 ? 1 : 0; if (w.wa) w.wa.weight += (k - w.wa.weight) * Math.min(1, dt * 5); if (w.ia) w.ia.weight = 1 - (w.wa ? w.wa.weight : 0);
      if (!camPos || w.g.position.distanceTo(camPos) < 50) w.mixer.update(dt);
    }
  }
  return { people, walkers, update, cheerAt, attractionActive, nearest, play };
}
