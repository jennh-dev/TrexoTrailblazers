// Trexo Trailblazers: park environment (themed zones, paths, gardens, signs, sky, scenery, water, ambient life,
// time of day, walkability). Everything repeated is instanced; static path geometry is merged into one mesh.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Walkability grid baked offline from the park model (buildings, hedges, tree trunks, beds, benches, kiosks,
// fountain basin, finish-arch posts at child height). 1 = blocked. Cells are 0.4 m.
const WALK = {"x0":-32,"z0":-32,"cell":0.4,"w":160,"h":175,"bits":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAcAAB8AAAAAAAAAAAAAAAAAAAAAD4AAHwAAAAAAAAAAAAAAAAAAAAAPgAA/P////////////////////8/AAD8/////////////////////z8AAPz/////////////////////PwAA/P////////////////////8/AAD8/////////////////////z8AAPz/////////////////////PwAAfAAAAAAAAAAAAAAAAAAAAAA+AAB8AAAAAAAAAAAAAAAAAAAAAD4AAHwAAAAAAAAAAAAAAAAAAAAAPgAAfAAAAAAAAAAAAAAAAAAAAAA+AAB8AAAAAAAAAAAAAAAAAAAAAD4AAHwAAAAAAAAAAAAAAAAAAAAAPgAAfAAAAAAAAAAAAAAAAAAAAAA+AAB8AAAAAAAAAAAAAAAAAAAAAD4AAHwAAAAAAAAAAAAAAAAAAAAAPgAAfAAAAAAAAAAAAAAAAAAAAAA+AAB8AAAAAAAAAAAAAAAAAAAAAD4AAHwAAAAAAAAAAAAAAAAAAAAAPgAAfAAAAAAAAAAAAAAAAAAAAAA+AAB8AAAAAAAAAAAAAAAAAAAAAD4AAHwAAAAAAAAAAAAAAAAAAAAAPgAAfAAAAAAAAAAAAAAAAAAAAAA+AAB8AAAAAAAAAAAAAAAAAAAAAD4AAHwAAAAAAAAAAAAAAAAAAAAAPgAAfAAAAAAAAAAAAAAAAwAAAAA+AAB8AAAAAAAAAAAAAIAHACAAAD4AAHwAAAAAwAAAAAAAAAMAfwAAPgAAfAAAAADgAQAAAAAAAPj/AAA+AAB8AAAAAOABAAAAAAAD/v8AAD4AAHwAAAAAwAAAAAAAgAf/4QAAPgAAfAAABAAAAMAAAAOABw/gAAA+AAB8AAD+AAAA4AGAB4AHD+AAAD4AAHwAAP8fAADgAYAHAAMO4AEAPgAAfAAA/38AAMAAAAMAAA7AAQA+AAB8AACH/wAAAAAAAAAADsABAD4AAHwAAAfwAAAAAAAAAAAOwAEAPgAAfAAAB/AAAAAAAAAAAB7AAQA+AAB8AIAHcAAAAAAAAAAAHIADAD4AAHwAgANwAAAAAAAAAAAcgAMAPgAAfACAA3AAAAAAAAAAAByAAwA+AAB8AIADcAAAwAAAAwAAPMADAD4AAHwAgAN4AADgAYD/AAA8/AMAPgAAfADAATgAAMYAAP8BAPj/AQA+AAB8AMABOAAADwAA/AEA+H8AAD4AAHwAwAE4AIAPBmD8AQD4AwAAPgAAfADAAzwAgB8P8PwBABAAAAA+AAB8AMA/PAAAHwZg/AEAAAAAAD4AAHwAgP8fAB8fAAD8AQAAAAAAPgAAfAAA/h+APw4AAPz5AQAAAAA+AAB8AADAH5A/PwZg/P8HAAAAAD4AAHwAAAAIuL9/D/D+/x8AAAAAPgAAfAAAAACQv38P8P6PPwAAAAA+AAB8AAAAAIC/fw/w/wN8AAAAAD4AAHwAAAAAAJ9/D/D/AfAAAADAPgAAfAAAAABwgD8P8P8A4AEAAPA/AAB8AAAAAPj/ww/wOwDAAQAA+D8AAHwAAAAA/P/nB2A8AMADAAD4PwAAfAAAAAD+/88AABwAgAMAAPg/AAB8AAAAAP7/DwAACACAAwAA8D8AAHwAAAB4/P8HBmAAAIADAABAPgAAfAAAAPz4/wMP8AAAgAMAAAA+AAB8AAAA/Pj/BwZgAACAAwAAAD4AAHwAAAD8+P8HAAAIAIADAAAAPgAAfAAAAPz4/wcAABwAgAMAAAA+AAB8ABwA/Pj/BwAAPADAAwAAAD4AAHwAPgD8+P8DBmA4AMABAAAAPgAAfAA+APz8/wcP8HgA4AEAAAA+AAB8AD4AeP7/Dw/w8ADwAAAAAD4AAHwAPgAA/v8PD/DgA3wAAAAwPgAAfAAcAAD8/wcP8MCPPwYAgHg+AAB8AAAAAPj/wwZgg/8fDwDAeT4AAHwAAAAAcIDhAYAH/wcHAMAxPgAAfAAgAAAAAOABgAf4AQIAgAA+AAD8A/gAAAAAwAAAAwAAAAAAAD4AAPwH/AEABgAABmAAAAAAAAAAPgAA/AP8AQAPAPwP8D8AAAAAAAA+AAD8AfwBAAYA/gfgfwAAAAAAAD4AAHwA/AEAAAD+AYB/AAAAAAAIPgAAfAD4AAAAAP4BgH8AAAAAABw+AAB8AHAAAAAA/gGAfwAAAAAgHD4AAHwAAAAAAAD+AYB/AAAAAHAIPgAAfAAAAAAAAP4BgH8AAAAAIAA+AAB8AAAAAAAA/gGAfwAAAAAAAD4AAHwA4P8HAGD8DDA/BgAAAAAAPgAAfADw/w8A8AAeeAAPAAAAAAA+AAD8AeD/D/DzABw4AM8P4P8HAD4AAPwD4AAO+GcAHDgA5h/w/w8AfgAA/APgAA74BwAcOADgH/D/DwB+AAB8AeAADvgHAB54AOAfcAAOAD4AAHwA4AAO+AcAHDgA4B9wAA4APgAAfADgAA7wwwAcOADAD3AADgA+AAB8AOAADgDgARw4AAEAcAAOAD4AAHwA4AAOAOABHniAAwBwAA4APgAAfADwAA4AwAAcOIAHAHAADgA+AAB8APAADgAAABw4AAMAcAAOAD4AAHwA8AAOAAAAHngAAABwAA4APgAAfADwAA4AAAAeeAAAAHAADgA+AAB8APAADgAAABw4AAAAcAAOAD4AAHwA4AAOAAAAHDgAAABwAA4APgAAfADgAA4AAAAeeAAAAHAADgA+AAB8APD/DwAAABw4AAAAcAAOAD4AAHwA8P8PAAAAHDgAAABwAA4APgAAfADg/wcAAAAeeAAAAHAADgA+AAB8AAAAAAAAAB/4AAAA8P8PAD4AAHwAAAAABgAAH/gAAGDw/w8APgAAfAAAAAAPAAAOcAAA8OD/BwA+AAB8AAAAAAYAAAAAAABgAAAAAD4AAHwAAAAAAAAAAAAAAAAAAAAAPgAA/AAAAAAAAPAP8A8AAAAAAAA+AAD8AQAAAAAA/h/4fwAAAAAAAD4AAPwAAAAAAGD/H/j/BgAAAAAAPgAAfAAAAAAA8P8f+P8PAAAAAAA+AAB8AAAAAADw/h/4fw8AAAAAAD4AAHwAAAAAAGDwD/APBgAAAAAAPgAAfAAYAAAAAAAAAAAAAAAAAAA+AAB8ADwAAAAAAAAAAAAADAAAAD4AAHwAPAAAAAD4AQAAAAAeAAAAPgAAfAAYAGAA8P8DAAAAADwAAAA+AAB8AAAA8MD//wcAAAAAPAAAAD4AAHwAAADw4P8PBwAAAAAYAYABPgAAfAAAAGDwHwAHAAAAAIADwAM+AAB8AAAAAHAAAAcAAAAAsAPgAz4AAHwAAAAAcAAABwAAAAB4AcADPgAAfAAAAABwAAAHAAAAAHgAgAE+AAB8AAAAAHAAAAcAAAAAMDAAAD4AAHwAAAAAcAAADgAAgAMAeAAAPgAAfAAAAADwAAAOAADABwD4AAA+AAB8AAAAAOAAwA8AAMAPAPwBAD4AAHwAAAAA4ID/DwAAwAcA/gMAPgAAfAAAAADg/v8HAACADwD/AwA+AAB8AAAAAOD/PwAAAIAPAP4BAD4AAHwAAAAA4P8AAAAAgAcAfgAAPgAAfAAAAADAAQAAAAAAAwA8AAA+AAB8AAAAAAAAAAAAAAAAAAAAAD4AAHwAAIADAAAAAAAAAAAAAAAAPgAA/P//////////HwAAAPj///8/AAD8//////////8/AAAA/P///z8AAPz//////////z8AAAD8////PwAA+P//////////PwAAAPz///8fAADA//////////8/AAAA/P///wMAAID//////////x8AAAD4////AQAAAAAAAAQAeADAAwAAAPgHAAAAAAAAAAAAAAB4AIABAAAA+AMAAAAAAAAAAAAAADAAAAD+/3/wAQAAAAAAAAAAAAAAAAAAAP///+AAAAAAAAAAAAAAAEAAAAAA////AAAAAAAAAAAAAAAA4AAAAAD///8AAAAAAAAAAAAAAADgAQAAAP7/fwAAAAAAAAAAAAAAAMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP7//z8AAAAAAAAAAAAAAAAAAAAA////fwAAAAAAAAAAAAAAAAAAAAD///9/AAAAAAAAAAAAAAAAAAAAAP///3AAAAAAAAAAAAAAAAAAAAAA/v//cAAAAAAAAAAAAAAAAAAAAAAAAOBwAAAAAAAAAAAAAAAAAAAAAAAA4HAAAAAAAAAAAAAAAAAAAAAAAADgfwAAAAAAAAAAAAAAAAAAAAAAAOB/AAAAAAAAAAAAAAAAAAAAAAAAwD8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="};

export const ZONES = [
  { id: 'adventure', name: 'Adventure Plaza', color: '#ffb703', blurb: 'Where every trail begins. The Scenic Railroad runs here.' },
  { id: 'fantasy', name: 'Fantasy Garden', color: '#ff5d8f', blurb: 'Flowers, butterflies, the Splash Fountain, the Photo Spot and the Duck Pond.' },
  { id: 'water', name: 'Water Adventure Zone', color: '#1fb6c9', blurb: 'The Riverboat lake and the splash pad.' },
  { id: 'family', name: 'Family Discovery Area', color: '#2fbf71', blurb: 'The Carousel, the Monorail and snack stalls.' },
  { id: 'celebration', name: 'Celebration Plaza', color: '#9b5de5', blurb: 'The cheering crowd, the finish arch and the Show Stage.' },
  { id: 'storybook', name: 'Storybook Meadow', color: '#c77dff', blurb: 'The Storybook Castle, the Trexo booth and the garden paths.' }
];
export function zoneAt(x, z) {
  if (z > 26.5) return ZONES[5];
  if (z < -18.5 && Math.abs(x) < 13) return ZONES[0];
  if (x < -5 && z < 3) return ZONES[1];
  if (x > 13 && z < -8) return ZONES[2];
  if (x > 5 && z < 3) return ZONES[3];
  if (z >= 3) return ZONES[4];
  return ZONES[0];
}

const TOD = {
  day: { top: '#3fa9ef', hor: '#c6f0fb', bot: '#dff5d6', fog: '#c6f0fb', near: 60, far: 170, hemiSky: '#ffffff', hemiGround: '#6a8f5a', hemi: 1.5, sun: '#fff4dd', sunI: 2.0, sunDir: [18, 30, 12], glow: 0.15, stars: 0, exposure: 1 },
  sunset: { top: '#36508f', hor: '#ffb27a', bot: '#d8957a', fog: '#f0b08b', near: 50, far: 150, hemiSky: '#ffd9b0', hemiGround: '#6b5a4a', hemi: 1.05, sun: '#ffa463', sunI: 1.7, sunDir: [40, 12, 8], glow: 1.2, stars: 0.15, exposure: 1 },
  night: { top: '#071233', hor: '#22356a', bot: '#152238', fog: '#1d2d55', near: 40, far: 130, hemiSky: '#8fa6ff', hemiGround: '#1e2b2b', hemi: 0.6, sun: '#9fb4ff', sunI: 0.5, sunDir: [-14, 30, -10], glow: 3, stars: 1, exposure: 1 }
};
export const TIMES = Object.keys(TOD);

export function createEnvironment({ world, hemi, sun, obstacles, block, decor = 1, onZone }) {
  const timeU = { value: 0 };
  const rand = (() => { let s = 1234567; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const bits = Uint8Array.from(atob(WALK.bits), c => c.charCodeAt(0));
  const gridAt = (x, z) => { const i = Math.floor((x - WALK.x0) / WALK.cell), j = Math.floor((z - WALK.z0) / WALK.cell); if (i < 0 || j < 0 || i >= WALK.w || j >= WALK.h) return 1; const k = j * WALK.w + i; return (bits[k >> 3] >> (k & 7)) & 1; };
  const extraBlocked = []; // [x, z, r] added by this module (also pushed to obstacles via block)
  const blk = (x, z, r) => { block(x, z, r); extraBlocked.push([x, z, r]); };

  // ---------- shared materials ----------
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });
  const white = std('#ffffff');
  const flat = c => std(c, { flatShading: true });

  // ---------- SKY ----------
  const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0.5, 0.6, 0.3).normalize() }, sunCol: { value: new THREE.Color() } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(450, 32, 16), new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform vec3 top, hor, bot, sunDir, sunCol; varying vec3 vP;
      void main(){ float h = vP.y; vec3 c = h > 0. ? mix(hor, top, pow(h, 0.55)) : mix(hor, bot, pow(-h, 0.4));
        float s = max(dot(vP, sunDir), 0.); c += sunCol * (pow(s, 600.) * 2.5 + pow(s, 12.) * 0.25); gl_FragColor = vec4(c, 1.); }`
  }));
  sky.renderOrder = -10; world.add(sky); world.background = null;
  // night stars
  const starPos = []; for (let i = 0; i < 500; i++) { const a = rand() * Math.PI * 2, y = 0.12 + rand() * 0.88, r = Math.sqrt(1 - y * y); starPos.push(Math.cos(a) * r * 420, y * 420, Math.sin(a) * r * 420); }
  const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  const nightStars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  world.add(nightStars);

  // ---------- GROUND beyond the park + distant scenery ----------
  const grassTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); c.fillStyle = '#62b05a'; c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) { c.fillStyle = ['#58a352', '#6dbb63', '#5ea956', '#74c26a'][i % 4]; c.fillRect(rand() * 128, rand() * 128, 2, 3); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(90, 90); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const outer = new THREE.Mesh(new THREE.CircleGeometry(300, 48), std('#ffffff', { map: grassTex, roughness: 1 }));
  outer.rotation.x = -Math.PI / 2; outer.position.y = -0.06; outer.receiveShadow = true; world.add(outer);
  const hillGeo = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const inst = (geo, mat, list, shadow = false) => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); const o = new THREE.Object3D(); m.count = list.length;
    list.forEach((p, i) => { o.position.set(p.x, p.y || 0, p.z); o.rotation.set(p.rx || 0, p.ry || 0, 0); if (p.sv) o.scale.set(...p.sv); else o.scale.setScalar(p.s || 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (p.c) m.setColorAt(i, new THREE.Color(p.c)); });
    m.castShadow = shadow; m.receiveShadow = !shadow; world.add(m); return m;
  };
  const hills = []; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + rand() * 0.2, r = 95 + rand() * 60; hills.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, sv: [18 + rand() * 22, 6 + rand() * 12, 14 + rand() * 18], ry: rand() * 3, c: ['#5fae5a', '#6cbf63', '#4f9a4f', '#7cc56e'][i % 4] }); }
  inst(hillGeo, flat('#ffffff'), hills);
  const mounts = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + 0.3, r = 210 + rand() * 30; mounts.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, sv: [40 + rand() * 30, 45 + rand() * 40, 40 + rand() * 30], c: ['#8fb2c9', '#9cbcd2', '#7fa3bd'][i % 3] }); }
  inst(new THREE.ConeGeometry(1, 1, 7), flat('#ffffff'), mounts.map(m => ({ ...m, y: m.sv[1] / 2 - 2 })));
  // tree line outside the hedge (no collision needed: the hedge is the boundary)
  const ring = []; const nRing = Math.round(170 * decor);
  for (let i = 0; i < nRing; i++) { let x, z; do { x = (rand() - 0.5) * 110; z = (rand() - 0.5) * 115 + 3; } while (Math.abs(x) < 36 && z > -30 && z < 88); ring.push({ x, z, s: 0.8 + rand() * 0.9, c: ['#3f9a4b', '#4cae55', '#2f8a45', '#5bb760'][i % 4] }); }
  const treeTop = new THREE.IcosahedronGeometry(1.6, 0), treeTrunk = new THREE.CylinderGeometry(0.18, 0.26, 2, 6);
  inst(treeTop, flat('#ffffff'), ring.map(t => ({ ...t, y: 3.2 * t.s, sv: [t.s, t.s * 1.15, t.s] })));
  inst(treeTrunk, flat('#8b5a2b'), ring.map(t => ({ x: t.x, z: t.z, y: t.s, s: t.s })));

  // ---------- CLOUDS + BIRDS (rotate as groups: one matrix update per frame) ----------
  const clouds = new THREE.Group(); world.add(clouds);
  const cl = []; for (let i = 0; i < 14; i++) { const a = rand() * Math.PI * 2, r = 70 + rand() * 120, y = 45 + rand() * 25; for (let k = 0; k < 4; k++) cl.push({ x: Math.cos(a) * r + (k - 1.5) * 5, y: y + (k % 2) * 2, z: Math.sin(a) * r + rand() * 3, sv: [6 + rand() * 3, 3 + rand() * 2, 5 + rand() * 2] }); }
  const cloudMesh = inst(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, flatShading: true, fog: false }), cl); world.remove(cloudMesh); clouds.add(cloudMesh);
  const birds = new THREE.Group(); world.add(birds);
  const birdGeo = new THREE.BufferGeometry(); birdGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.9, 0.25, 0, 0, 0, 0.2, 0, 0, -0.2, 0.9, 0.25, 0, 0, 0, -0.2, 0, 0, 0.2], 3)); birdGeo.computeVertexNormals();
  const birdMesh = inst(birdGeo, new THREE.MeshBasicMaterial({ color: '#33415c', side: THREE.DoubleSide }), Array.from({ length: 9 }, (_, i) => ({ x: Math.cos(i * 0.7) * (40 + i), y: 22 + (i % 3) * 2, z: Math.sin(i * 0.7) * (40 + i), ry: -i * 0.7 }))); world.remove(birdMesh); birds.add(birdMesh);

  // ---------- PATHS (merged, one draw call) ----------
  const W_PATH = 2.2;
  const PATHS = [
    [[0, -15.8], [0, -20.6]],                        // plaza to the railroad promenade
    [[-19.5, -21.2], [17, -21.2]],                   // railroad promenade
    [[-19.5, -21.2], [-22.3, -19.2]], [[-22.3, -19.2], [-22.3, -14.6]], // to Duck Pond and Photo Spot
    [[-12.6, -4.2], [-20.3, -4.2]], [[-20.3, -4.2], [-22.3, -7]], [[-22.3, -7], [-22.3, -14.6]], // Fantasy Garden loop
    [[13.2, -4.6], [21.6, -4.6]], [[21.6, -4.6], [21.6, -17.4]],     // Family Discovery to Water Adventure
    [[0.3, 14.2], [1.8, 16.2]]                        // finish to Show Stage
  ];
  const pavTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'); c.fillStyle = '#e9d3a3'; c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const ox = (y % 2) * 16; c.fillStyle = ['#f3dfb2', '#ead09a', '#f6e6c1', '#e4c88f'][(x * 7 + y * 3) % 4]; c.beginPath(); c.roundRect(x * 32 + ox + 2, y * 32 + 2, 28, 28, 7); c.fill(); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
  const pg = [];
  for (const [a, b] of PATHS) {
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    const g = new THREE.PlaneGeometry(W_PATH, len); g.rotateX(-Math.PI / 2); g.rotateY(Math.atan2(dx, dz)); g.translate((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2); pg.push(g);
    for (const p of [a, b]) { const c = new THREE.CircleGeometry(W_PATH / 2, 18); c.rotateX(-Math.PI / 2); c.translate(p[0], 0, p[1]); pg.push(c); }
  }
  const pathGeo = mergeGeometries(pg.map(g => g.toNonIndexed()));
  { const p = pathGeo.attributes.position, uv = pathGeo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2.5, p.getZ(i) / 2.5); }
  const paths = new THREE.Mesh(pathGeo, std('#ffffff', { map: pavTex, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1 }));
  paths.position.y = 0.03; paths.receiveShadow = true; world.add(paths);
  const segDist = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz; const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L)); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); };
  const nearPath = (x, z, m) => PATHS.some(([a, b]) => segDist(x, z, a, b) < W_PATH / 2 + m);
  const nearObstacle = (x, z, m) => obstacles.some(([ox, oz, r]) => Math.hypot(x - ox, z - oz) < r + m);
  const gridNear = (x, z, m) => { for (const [dx, dz] of [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]]) if (gridAt(x + dx, z + dz)) return true; return false; };
  // the park model's own paving (central corridor and plazas), kept clear of new decoration
  const PAVED = [[0, -14.8, 4.2], [-8.5, -4, 6.2], [8.8, -5, 6.6], [0, -1, 3.4], [0, 10, 8.4]];
  const onPaving = (x, z, m) => PAVED.some(([px, pz, r]) => Math.hypot(x - px, z - pz) < r + m) || (Math.abs(x) < 2.6 + m && z > -18 && z < 15);
  const free = (x, z, m = 0.6) => !onPaving(x, z, m * 0.5) && Math.abs(x) < 26 && z > -27 && z < 24.5 && !gridNear(x, z, m) && !nearObstacle(x, z, m) && !nearPath(x, z, m * 0.5);

  // ---------- FLOWERS (instanced heads + leaves) ----------
  const FL = { fantasy: ['#ff5d8f', '#ffd1e3', '#c77dff', '#ffffff', '#ff8fab'], adventure: ['#ffb703', '#fb8500', '#ffd166'], water: ['#4cc9f0', '#90e0ef', '#ffffff'], family: ['#2fbf71', '#ffd166', '#ef476f'], celebration: ['#9b5de5', '#f15bb5', '#fee440'] };
  const heads = [], leaves = [];
  const bed = (x, z, n, spread) => { const pal = FL[zoneAt(x, z).id]; for (let k = 0; k < n; k++) { const fx = x + (rand() - 0.5) * spread, fz = z + (rand() - 0.5) * spread; if (!free(fx, fz, 0.2)) continue; const s = 0.7 + rand() * 0.6; heads.push({ x: fx, y: 0.32 * s + 0.05, z: fz, s: s, c: pal[k % pal.length] }); leaves.push({ x: fx, y: 0.12 * s, z: fz, s, ry: rand() * 3 }); } };
  for (const [a, b] of PATHS) { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); const nx = -(b[1] - a[1]) / len, nz = (b[0] - a[0]) / len;
    for (let d = 1.5; d < len - 1; d += 2.6 / decor) for (const side of [-1, 1]) { const t = d / len; bed(a[0] + (b[0] - a[0]) * t + nx * side * (W_PATH / 2 + 0.8), a[1] + (b[1] - a[1]) * t + nz * side * (W_PATH / 2 + 0.8), 4, 0.9); } }
  for (let i = 0; i < 60 * decor; i++) { const x = -26 + rand() * 20, z = -26 + rand() * 28; if (zoneAt(x, z).id === 'fantasy' && free(x, z, 0.8)) bed(x, z, 7, 1.6); }
  inst(new THREE.IcosahedronGeometry(0.11, 0), flat('#ffffff'), heads);
  inst(new THREE.ConeGeometry(0.14, 0.28, 5), flat('#3e9b4f'), leaves);

  // ---------- EXTRA TREES inside the park (with collision) + Fantasy topiary and giant mushrooms ----------
  const inTrees = []; for (let i = 0; i < 140 && inTrees.length < 18 * decor; i++) { const x = -25 + rand() * 50, z = -26 + rand() * 50; if (free(x, z, 2.6) && !nearPath(x, z, 2.2)) { const s = 0.7 + rand() * 0.5; inTrees.push({ x, z, s }); blk(x, z, 0.45); } }
  inst(new THREE.IcosahedronGeometry(1.3, 1), flat('#ffffff'), inTrees.map(t => ({ x: t.x, y: 2.6 * t.s + 0.6, z: t.z, s: t.s, c: zoneAt(t.x, t.z).id === 'fantasy' ? '#e48bb5' : ['#4cae55', '#3f9a4b', '#5bb760'][Math.floor(t.x * 7) & 1] })), true);
  inst(treeTrunk, flat('#8b5a2b'), inTrees.map(t => ({ x: t.x, z: t.z, y: t.s, s: t.s })), true);
  const topi = [], mush = [], mushStem = [];
  for (let i = 0; i < 80 && topi.length < 10; i++) { const x = -26 + rand() * 18, z = -24 + rand() * 26; if (zoneAt(x, z).id === 'fantasy' && free(x, z, 1.1)) { topi.push({ x, z }); blk(x, z, 0.5); } }
  for (let i = 0; i < 80 && mush.length < 7; i++) { const x = -26 + rand() * 18, z = -24 + rand() * 26; if (zoneAt(x, z).id === 'fantasy' && free(x, z, 1.2)) { const s = 0.7 + rand() * 0.6; mush.push({ x, y: 1.1 * s, z, s, c: ['#ff5d8f', '#ff9f1c', '#c77dff'][mush.length % 3] }); mushStem.push({ x, y: 0.55 * s, z, s }); blk(x, z, 0.45 * s + 0.1); } }
  inst(new THREE.SphereGeometry(0.75, 12, 10), flat('#3fae5a'), topi.map(t => ({ x: t.x, y: 1.3, z: t.z })), true);
  inst(new THREE.SphereGeometry(0.45, 10, 8), flat('#2f9a4a'), topi.map(t => ({ x: t.x, y: 2.15, z: t.z })), true);
  inst(new THREE.CylinderGeometry(0.1, 0.12, 1, 6), flat('#8b5a2b'), topi.map(t => ({ x: t.x, y: 0.5, z: t.z })));
  inst(new THREE.SphereGeometry(0.8, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), flat('#ffffff'), mush, true);
  inst(new THREE.CylinderGeometry(0.22, 0.3, 1.1, 8), flat('#fff3df'), mushStem, true);

  // ---------- LAMPS (instanced posts + glowing bulbs + night halos) ----------
  const lamps = [];
  for (const [a, b] of PATHS) { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); const nx = -(b[1] - a[1]) / len, nz = (b[0] - a[0]) / len; let side = 1;
    for (let d = 2; d < len; d += 7) { const t = d / len, x = a[0] + (b[0] - a[0]) * t + nx * side * (W_PATH / 2 + 0.35), z = a[1] + (b[1] - a[1]) * t + nz * side * (W_PATH / 2 + 0.35); if (!gridNear(x, z, 0.3) && !nearObstacle(x, z, 0.3)) { lamps.push({ x, z }); blk(x, z, 0.18); } side *= -1; } }
  inst(new THREE.CylinderGeometry(0.06, 0.09, 3, 8), std('#2b3a55', { metalness: 0.4, roughness: 0.4 }), lamps.map(l => ({ x: l.x, y: 1.5, z: l.z })));
  const bulbMat = std('#fff3c4', { emissive: new THREE.Color('#ffcf6b'), emissiveIntensity: 0.15 });
  inst(new THREE.SphereGeometry(0.2, 12, 8), bulbMat, lamps.map(l => ({ x: l.x, y: 3.1, z: l.z })));
  const haloGeo = new THREE.BufferGeometry(); haloGeo.setAttribute('position', new THREE.Float32BufferAttribute(lamps.flatMap(l => [l.x, 3.1, l.z]), 3));
  const halos = new THREE.Points(haloGeo, new THREE.PointsMaterial({ color: '#ffd27a', size: 2.2, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, map: glowSprite() }));
  world.add(halos);

  // ---------- BENCHES along the promenade and by the lake ----------
  const benches = [];
  for (const x of [-15, -8, 5, 10]) { const z = -19.4; if (free(x, z, 0.5)) { benches.push({ x, z, ry: Math.PI }); blk(x, z, 0.7); } }
  for (const [x, z, ry] of [[19.8, -9, Math.PI / 2], [19.8, -14, Math.PI / 2], [-20.2, -10, -Math.PI / 2]]) if (free(x, z, 0.4)) { benches.push({ x, z, ry }); blk(x, z, 0.7); }
  const seat = new THREE.BoxGeometry(1.6, 0.08, 0.45), back = new THREE.BoxGeometry(1.6, 0.4, 0.06), leg = new THREE.BoxGeometry(0.08, 0.42, 0.4);
  const bmat = flat('#c0723f'), lmat = flat('#2b3a55'); const o = new THREE.Object3D();
  const bparts = [[seat, bmat, 0, 0.45, 0], [back, bmat, 0, 0.72, -0.2], [leg, lmat, -0.7, 0.21, 0], [leg, lmat, 0.7, 0.21, 0]];
  for (const [g, m, px, py, pz] of bparts) { const im = new THREE.InstancedMesh(g, m, Math.max(1, benches.length)); im.count = benches.length; benches.forEach((b, i) => { o.position.set(b.x, 0, b.z); o.rotation.set(0, b.ry, 0); o.updateMatrix(); const local = new THREE.Matrix4().makeTranslation(px, py, pz); im.setMatrixAt(i, o.matrix.clone().multiply(local)); }); im.castShadow = true; im.receiveShadow = true; world.add(im); }

  // ---------- FENCE between the promenade and the railway (visual reason for the track's collision) ----------
  const posts = []; for (let x = -12; x <= 12; x += 1.2) posts.push({ x, y: 0.4, z: -22.6 });
  inst(new THREE.BoxGeometry(0.1, 0.8, 0.1), flat('#ffffff'), posts, true);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(24.2, 0.08, 0.06), flat('#ffffff')); rail.position.set(0, 0.62, -22.6); world.add(rail);
  const rail2 = rail.clone(); rail2.position.y = 0.3; world.add(rail2);

  // ---------- SIGNS, ARCHES, FLAGS, SIGNPOSTS ----------
  function signTex(title, sub, bg) {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const c = cv.getContext('2d');
    c.fillStyle = bg; c.beginPath(); c.roundRect(8, 8, 1008, 240, 60); c.fill(); c.lineWidth = 14; c.strokeStyle = '#ffffff'; c.stroke();
    c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `800 ${sub ? 104 : 120}px "Baloo 2", sans-serif`; c.fillText(title, 512, sub ? 110 : 132);
    if (sub) { c.font = '700 52px "Baloo 2", sans-serif'; c.fillText(sub, 512, 196); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  const signs = [];
  function arch(x, z, ry, zone, title, sub, wide = 3.6) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; world.add(g);
    const col = std(zone.color, { roughness: 0.5 });
    for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 5.6, 10), col); p.position.set(sx * wide / 2, 2.8, 0); p.castShadow = true; g.add(p); const ball = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), white); ball.position.set(sx * wide / 2, 5.8, 0); g.add(ball); }
    const top = new THREE.Mesh(new THREE.TorusGeometry(wide / 2, 0.13, 8, 24, Math.PI), col); top.position.y = 5.6; g.add(top);
    const sm = new THREE.MeshBasicMaterial({ map: signTex(title, sub, zone.color), transparent: true }); signs.push(sm);
    const sh = Math.min(1.1, wide * 0.26), sw = sh / 0.25;
    for (const back of [0, 1]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), sm); s.position.set(0, 5.05, back ? -0.02 : 0.02); s.rotation.y = back ? Math.PI : 0; g.add(s); } // two faces so the text never reads backwards
    const v = new THREE.Vector3(); for (const sx of [-1, 1]) { v.set(sx * wide / 2, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry); blk(x + v.x, z + v.z, 0.25); }
    return g;
  }
  arch(0, -10.4, 0, ZONES[0], 'TRAILBLAZER PARK', 'Adventure Plaza', 4.2);
  arch(-13.4, -4.2, Math.PI / 2, ZONES[1], 'FANTASY GARDEN', null, 3.4);
  arch(16.6, -4.6, Math.PI / 2, ZONES[3], 'FAMILY DISCOVERY', null, 3.4);
  arch(21.6, -11.5, 0, ZONES[2], 'WATER ADVENTURE', null, 3.4);
  arch(0, 3.6, 0, ZONES[4], 'CELEBRATION PLAZA', null, 6.4);
  // waving zone flags on tall poles: landmarks you can see from anywhere
  const flagMats = [];
  function flag(x, z, zone) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 8, 8), std('#ffffff', { metalness: 0.3 })); pole.position.set(x, 4, z); pole.castShadow = true; world.add(pole);
    const fm = std(zone.color, { side: THREE.DoubleSide, roughness: 0.6 });
    fm.onBeforeCompile = sh => { sh.uniforms.uTime = timeU; sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float k = (position.x + 0.9); transformed.z += sin(position.x * 3.2 - uTime * 5.0) * 0.13 * k; transformed.y += sin(position.x * 2.0 - uTime * 3.0) * 0.04 * k;'); };
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1, 10, 4), fm); f.position.set(x + 0.95, 7.3, z); world.add(f); flagMats.push(fm); blk(x, z, 0.2);
  }
  flag(-3.2, -16.8, ZONES[0]); flag(-14.4, -6.2, ZONES[1]); flag(18.6, -12.6, ZONES[2]); flag(15.6, -2.4, ZONES[3]); flag(4.6, 16.4, ZONES[4]);
  // fingerposts with arrows toward each area
  function signpost(x, z, targets) {
    const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g); blk(x, z, 0.2);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.9, 8), flat('#8b5a2b')); p.position.y = 1.45; p.castShadow = true; g.add(p);
    const boardTex = (label, zone, flip) => { // flip = arrow on the left, for the back of the board
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const c = cv.getContext('2d');
      c.fillStyle = zone.color; c.beginPath();
      if (!flip) { c.moveTo(0, 8); c.lineTo(440, 8); c.lineTo(508, 48); c.lineTo(440, 88); c.lineTo(0, 88); } else { c.moveTo(512, 8); c.lineTo(72, 8); c.lineTo(4, 48); c.lineTo(72, 88); c.lineTo(512, 88); }
      c.closePath(); c.fill(); c.fillStyle = '#fff'; c.font = '800 46px "Baloo 2", sans-serif'; c.textBaseline = 'middle';
      if (flip) { c.textAlign = 'right'; c.fillText(label, 494, 52); } else c.fillText(label, 18, 52);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; };
    targets.forEach(([label, zone, tx, tz], i) => {
      const ang = Math.atan2(tx - x, tz - z);
      const holder = new THREE.Group(); holder.position.y = 2.55 - i * 0.42; holder.rotation.y = ang - Math.PI / 2; g.add(holder);
      const front = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.28), new THREE.MeshBasicMaterial({ map: boardTex(label, zone, false), transparent: true })); front.position.set(0.78, 0, 0.01); holder.add(front);
      const back = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.28), new THREE.MeshBasicMaterial({ map: boardTex(label, zone, true), transparent: true })); back.position.set(0.78, 0, -0.01); back.rotation.y = Math.PI; holder.add(back);
    });
  }
  signpost(2.6, -11.2, [['Railroad', ZONES[0], 0, -24], ['Fantasy Garden', ZONES[1], -14, -4], ['Water Adventure', ZONES[2], 21.6, -18], ['Family Discovery', ZONES[3], 14, -4.6], ['Celebration', ZONES[4], 0, 10]]);
  signpost(-12.2, -7, [['Photo Spot', ZONES[1], -22.5, -16.5], ['Duck Pond', ZONES[1], -22.5, -23.5], ['Fountain', ZONES[1], -8.5, -4]]);
  signpost(14.2, -7.4, [['Monorail', ZONES[3], 24.5, -2], ['Riverboat', ZONES[2], 21.5, -23], ['Carousel', ZONES[3], 8.8, -5]]);

  // ---------- WATER (animated material for ponds and the lake) ----------
  function waterMaterial(color) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.93, side: THREE.DoubleSide });
    m.onBeforeCompile = sh => {
      sh.uniforms.uTime = timeU;
      sh.vertexShader = 'uniform float uTime; varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = position; transformed.z += sin(position.x * 1.7 + uTime * 1.6) * 0.035 + cos(position.y * 2.1 + uTime * 1.3) * 0.035;');
      sh.fragmentShader = 'uniform float uTime; varying vec3 vW;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float r = sin(vW.x * 5.0 + uTime * 2.0) * sin(vW.y * 4.0 - uTime * 1.6); diffuseColor.rgb += smoothstep(0.75, 1.0, r) * 0.22 - 0.03;');
    };
    return m;
  }
  const waterify = (mesh, color = '#3fa7d6') => { mesh.traverse(o => { if (o.isMesh) { if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); o.material = waterMaterial(color); } }); }; // some exported meshes have no normals, which renders black
  // lily pads and splash pad in the Water Adventure Zone
  const lily = []; for (let i = 0; i < 9; i++) { const a = rand() * Math.PI * 2, r = 3 + rand() * 0.9; lily.push({ x: 21.5 + Math.cos(a) * r, y: 0.07, z: -23.3 + Math.sin(a) * r, s: 0.6 + rand() * 0.4 }); }
  inst(new THREE.CircleGeometry(0.35, 10).rotateX(-Math.PI / 2), flat('#4caf50'), lily);
  const SPLASH = { x: 14.6, z: -21.2 };
  const jets = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.1, 1, 8), new THREE.MeshStandardMaterial({ color: '#bfe9ff', transparent: true, opacity: 0.75, roughness: 0.1 }), 8); world.add(jets);
  const splashBase = new THREE.Mesh(new THREE.CircleGeometry(1.6, 24).rotateX(-Math.PI / 2), flat('#7fd3ef')); splashBase.position.set(SPLASH.x, 0.045, SPLASH.z); world.add(splashBase);

  // ---------- PARTICLES (one instanced mesh, pooled) ----------
  const MAXP = Math.round(500 * Math.max(0.6, decor));
  const pMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: '#ffffff' }), MAXP);
  pMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); pMesh.count = 0; pMesh.frustumCulled = false; world.add(pMesh);
  const P = Array.from({ length: MAXP }, () => ({ live: false, p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, max: 1, s: 0.1, g: 9.8, grow: 0 }));
  const pColor = new THREE.Color(); let pNext = 0;
  const particles = {
    spawn(p, v, { life = 1.3, color = '#ffffff', size = 0.08, g = 9.8, grow = 0 } = {}) {
      const q = P[pNext]; const idx = pNext; pNext = (pNext + 1) % MAXP;
      q.live = true; q.p.copy(p); q.v.copy(v); q.life = q.max = life; q.s = size; q.g = g; q.grow = grow; pMesh.setColorAt(idx, pColor.set(color)); if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true;
    }
  };
  const spray = (x, z, h, n, col = '#cfefff') => { for (let i = 0; i < n; i++) { const a = rand() * Math.PI * 2, s = rand() * 0.7; particles.spawn(new THREE.Vector3(x, h, z), new THREE.Vector3(Math.cos(a) * s, 3 + rand() * 2, Math.sin(a) * s), { life: 1.1, color: col, size: 0.06 }); } };

  // ---------- AMBIENT LIFE ----------
  const bf = Array.from({ length: Math.round(16 * decor) }, (_, i) => ({ cx: -22 + rand() * 14, cz: -20 + rand() * 20, r: 1 + rand() * 2, sp: 0.4 + rand() * 0.6, ph: rand() * 6, c: ['#ffd166', '#ff8fab', '#c77dff', '#90e0ef'][i % 4] }));
  const wingGeo = new THREE.BufferGeometry(); wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.16, 0.02, 0.1, -0.14, 0, -0.1, 0, 0, 0, 0.14, 0, -0.1, 0.16, 0.02, 0.1], 3)); wingGeo.computeVertexNormals();
  const bfMesh = new THREE.InstancedMesh(wingGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }), Math.max(1, bf.length)); bfMesh.count = bf.length;
  bf.forEach((b, i) => bfMesh.setColorAt(i, new THREE.Color(b.c))); bfMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); bfMesh.frustumCulled = false; world.add(bfMesh);
  const pollenN = Math.round(140 * decor); const pollenPos = new Float32Array(pollenN * 3); const pollenSeed = [];
  for (let i = 0; i < pollenN; i++) pollenSeed.push([-25 + rand() * 20, 0.3 + rand() * 3, -26 + rand() * 28, rand() * 6]);
  const pollenGeo = new THREE.BufferGeometry(); pollenGeo.setAttribute('position', new THREE.BufferAttribute(pollenPos, 3));
  const pollen = new THREE.Points(pollenGeo, new THREE.PointsMaterial({ color: '#fff6c9', size: 0.09, transparent: true, opacity: 0.85, depthWrite: false })); pollen.frustumCulled = false; world.add(pollen);
  // balloons drifting up from the balloon cart (position is set by the game once the park is loaded)
  const balloonHome = new THREE.Vector3(-5.6, 0, -11);
  const balloons = Array.from({ length: 6 }, (_, i) => ({ y: rand() * 14, x: (rand() - 0.5), z: (rand() - 0.5), sp: 0.6 + rand() * 0.6, c: ['#ff5d8f', '#ffc93c', '#1fb6c9', '#2fbf71', '#9b5de5', '#ff9f1c'][i] }));
  const bMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.25, 12, 10), std('#ffffff', { roughness: 0.3 }), balloons.length);
  balloons.forEach((b, i) => bMesh.setColorAt(i, new THREE.Color(b.c))); bMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); bMesh.frustumCulled = false; world.add(bMesh);

  // ---------- ATTRACTION MARKERS (floating star until visited) ----------
  const markerTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); c.translate(64, 64); c.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 24 : 56, a = i / 10 * Math.PI * 2 - Math.PI / 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = '#ffd60a'; c.fill(); c.lineWidth = 8; c.strokeStyle = '#133047'; c.stroke();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const markers = [];
  function addMarkers(attrs) { for (const a of attrs) { if (!a.star) continue; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: markerTex, depthTest: true, fog: false })); s.scale.setScalar(1.6); s.position.set(a.at.x, a.markerY || 5.5, a.at.z); world.add(s); markers.push({ s, a, y: s.position.y }); } }

  // ---------- TIME OF DAY ----------
  let tod = 'day';
  function setTimeOfDay(name) {
    const T = TOD[name] || TOD.day; tod = name;
    skyU.top.value.set(T.top); skyU.hor.value.set(T.hor); skyU.bot.value.set(T.bot); skyU.sunCol.value.set(name === 'night' ? '#cfd8ff' : T.sun);
    world.fog = new THREE.Fog(T.fog, T.near, T.far);
    if (hemi) { hemi.color.set(T.hemiSky); hemi.groundColor.set(T.hemiGround); hemi.intensity = T.hemi; }
    if (sun) { sun.color.set(T.sun); sun.intensity = T.sunI; }
    skyU.sunDir.value.set(...T.sunDir).normalize(); env.sunOffset.set(...T.sunDir);
    bulbMat.emissiveIntensity = T.glow; halos.material.opacity = Math.min(1, T.glow / 3); nightStars.material.opacity = T.stars;
    signs.forEach(m => m.color.setScalar(name === 'night' ? 0.8 : 1));
  }

  // ---------- PER-FRAME ----------
  const tmpO = new THREE.Object3D(); let lastZone = null, zoneT = 0;
  // the baked park grid ends at z 37.6; north of that (the Storybook Meadow) other modules supply collision
  const extra = []; const B = (x, z) => (z < 37.6 ? !!gridAt(x, z) : false) || extra.some(f => f(x, z));
  const env = {
    pathMaterial: paths.material, addBlocker: f => extra.push(f), paths: PATHS, paved: PAVED,
    zones: ZONES, zoneAt, particles, spray, waterify, addMarkers, setTimeOfDay, sunOffset: new THREE.Vector3(18, 30, 12),
    get timeOfDay() { return tod; },
    blocked: B,
    solid: (x, z) => { for (let dx = -0.8; dx <= 0.81; dx += 0.4) for (let dz = -0.8; dz <= 0.81; dz += 0.4) if (!B(x + dx, z + dz)) return false; return true; }, // large solid areas (walls, hedges)
    setBalloonHome: v => balloonHome.copy(v),
    update(dt, t, pos) {
      timeU.value = t;
      clouds.rotation.y += dt * 0.004; birds.rotation.y -= dt * 0.12; birds.position.y = Math.sin(t * 0.3) * 2;
      // splash pad jets
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, h = 0.4 + Math.abs(Math.sin(t * 2.2 + i * 0.8)) * 1.3; tmpO.position.set(SPLASH.x + Math.cos(a) * 1.1, h / 2, SPLASH.z + Math.sin(a) * 1.1); tmpO.scale.set(1, h, 1); tmpO.rotation.set(0, 0, 0); tmpO.updateMatrix(); jets.setMatrixAt(i, tmpO.matrix); }
      jets.instanceMatrix.needsUpdate = true;
      if (Math.random() < dt * 6) spray(SPLASH.x + (Math.random() - 0.5) * 2, SPLASH.z + (Math.random() - 0.5) * 2, 0.2, 3);
      // butterflies
      bf.forEach((b, i) => { const k = t * b.sp + b.ph; tmpO.position.set(b.cx + Math.cos(k) * b.r, 0.9 + Math.sin(k * 2.3) * 0.4, b.cz + Math.sin(k * 1.3) * b.r); tmpO.rotation.set(0, -k, 0); tmpO.scale.set(0.3 + Math.abs(Math.sin(t * 14 + i)) * 0.9, 1, 1); tmpO.updateMatrix(); bfMesh.setMatrixAt(i, tmpO.matrix); });
      bfMesh.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < pollenN; i++) { const s = pollenSeed[i]; pollenPos[i * 3] = s[0] + Math.sin(t * 0.3 + s[3]) * 0.6; pollenPos[i * 3 + 1] = s[1] + Math.sin(t * 0.5 + s[3]) * 0.3; pollenPos[i * 3 + 2] = s[2] + Math.cos(t * 0.25 + s[3]) * 0.6; }
      pollenGeo.attributes.position.needsUpdate = true;
      balloons.forEach((b, i) => { b.y += dt * b.sp; if (b.y > 16) b.y = 0; tmpO.position.set(balloonHome.x + b.x + Math.sin(t + i) * 0.3, 1.6 + b.y, balloonHome.z + b.z); tmpO.scale.set(1, 1.2, 1); tmpO.rotation.set(0, 0, 0); tmpO.updateMatrix(); bMesh.setMatrixAt(i, tmpO.matrix); });
      bMesh.instanceMatrix.needsUpdate = true;
      markers.forEach((m, i) => { m.s.visible = !m.a.visited; m.s.position.y = m.y + Math.sin(t * 2 + i) * 0.25; });
      // particles
      let n = 0; const sc = new THREE.Vector3();
      for (let i = 0; i < MAXP; i++) { const q = P[i]; if (!q.live) { tmpO.scale.setScalar(0); } else { q.life -= dt; q.v.y -= q.g * dt; q.p.addScaledVector(q.v, dt); if (q.life <= 0 || q.p.y < 0) q.live = false;
        const k = Math.max(0, q.life / q.max); tmpO.position.copy(q.p); tmpO.scale.setScalar(q.s * (q.grow ? 1 + (1 - k) * q.grow * 2 : Math.min(1, k * 2.5))); n = i + 1; }
        if (q.live || i < pMesh.count) { tmpO.rotation.set(0, 0, 0); tmpO.updateMatrix(); pMesh.setMatrixAt(i, tmpO.matrix); } }
      pMesh.count = n; pMesh.instanceMatrix.needsUpdate = true;
      // zone banner
      if (pos) { const zn = zoneAt(pos.x, pos.z); zoneT -= dt; if (zn !== lastZone && zoneT <= 0) { if (lastZone && onZone) onZone(zn); lastZone = zn; zoneT = 2.5; } }
    }
  };
  setTimeOfDay('day');
  return env;
}

function glowSprite() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d');
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,220,150,0.6)'); g.addColorStop(1, 'rgba(255,200,120,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(cv); return t;
}
