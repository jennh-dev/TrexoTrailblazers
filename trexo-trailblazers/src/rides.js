// Trexo Trailblazers: attraction experiences (Prompt 4).
// All of these are pretend, in-game experiences. Nothing here shows or implies that a real Trexo device can be used for
// real amusement-ride boarding or transfers: during camera rides the player character is not shown on the vehicle.
import * as THREE from 'three';

export const RIDE_NOTE = 'Pretend ride in the game only. It is not a guide to real ride access.';

export function createRides(ctx) {
  const { world, camera, SFX, env, parts, ui } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  let cur = null; // the running experience
  const list = {};

  // ---------- helpers ----------
  const smooth = k => k * k * (3 - 2 * k);
  function camTo(p, l, dt, rate = 3) { camera.position.lerp(p, Math.min(1, dt * rate)); ctx.camLook.lerp(l, Math.min(1, dt * rate)); camera.lookAt(ctx.camLook); }
  function camSet(p, l) { camera.position.copy(p); ctx.camLook.copy(l); camera.lookAt(l); }
  async function fade(fn) { await ui.fade(true); fn && fn(); await ui.fade(false); }

  // ===================================================================================
  // MONORAIL: guided tour on an elevated loop that runs just outside the park hedge
  // ===================================================================================
  if (parts.monorail) {
    const { root, car } = parts.monorail;
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(car); const carC = box.getCenter(V()); const y0 = box.min.y;
    // a copy of the car for the tour, centred on a pivot whose +z is the direction of travel
    const pivot = new THREE.Group(); const body = new THREE.Group(); pivot.add(body); world.add(pivot); pivot.visible = false;
    car.children.forEach(c => body.add(c.clone(true)));
    // car children are in the station root's local space (rotated pi/2); copy that rotation, then centre
    body.rotation.y = root.rotation.y; body.scale.copy(root.scale);
    body.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(body); const bc = bb.getCenter(V());
    body.position.set(-bc.x, -bb.min.y, -bc.z);
    const H = 6.6, S = [carC.x, y0, carC.z];
    const pts = [V(S[0], S[1], S[2]), V(S[0], S[1], S[2] - 5), V(28.6, H * 0.7, -12), V(31, H, -22), V(24, H, -31), V(0, H, -32), V(-24, H, -31), V(-31, H, -22),
      V(-31.5, H, 0), V(-32.6, H, 24), V(-32.8, H, 52), V(-31, H, 76), V(-20, H, 84.5), V(0, H, 86), V(20, H, 84.5), V(31, H, 76), V(32.8, H, 52), V(32.6, H, 24), V(30, H * 0.8, 8), V(S[0], S[1], S[2] + 5), V(S[0], S[1], S[2])]; // the loop goes round Storybook Meadow too
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
    const LEN = curve.getLength();
    // the elevated beam + pylons (a landmark you can see from the park)
    const beamMat = new THREE.MeshStandardMaterial({ color: '#e9eef2', roughness: 0.5 });
    const beam = new THREE.Mesh(new THREE.TubeGeometry(curve, 220, 0.22, 6, false), beamMat); beam.position.y = -0.25; beam.castShadow = true; world.add(beam);
    const pylonGeo = new THREE.CylinderGeometry(0.22, 0.32, 1, 8); const pyl = [];
    for (let u = 0.06; u < 0.95; u += 0.028) { const p = curve.getPointAt(u); if (p.y < 3) continue; if (Math.abs(p.x) < 26.8 && p.z > -27.6 && p.z < 25.4) continue; if (Math.abs(p.x) < 30.4 && p.z > 24 && p.z < 80.4) continue; pyl.push(p); }
    const pylons = new THREE.InstancedMesh(pylonGeo, beamMat, pyl.length); const o3 = new THREE.Object3D();
    pyl.forEach((p, i) => { o3.position.set(p.x, (p.y - 0.25) / 2, p.z); o3.scale.set(1, p.y - 0.25, 1); o3.updateMatrix(); pylons.setMatrixAt(i, o3.matrix); }); pylons.castShadow = true; world.add(pylons);
    // tour captions follow whichever landmark the car is passing
    const TOUR = [[V(21, 0, -20), 'Below: Water Adventure Zone', 'Spot the Riverboat lake and the splash pad.'], [V(0, 0, -24), 'Below: Adventure Plaza', 'The Scenic Railroad runs along the promenade.'],
      [V(-21, 0, -14), 'Below: Fantasy Garden', 'The Duck Pond, the Photo Spot and the Splash Fountain.'], [V(2, 0, 15), 'Below: Celebration Plaza', 'The Show Stage and the finish arch.'],
      [V(-14, 0, 40), 'Below: Storybook Meadow', 'Gardens, paths and the Trexo booth.'], [V(0, 0, 70), 'Look: the Storybook Castle!', 'Its towers are the tallest in the park.'],
      [V(16, 0, 34), 'Below: the Ferris wheel', 'Round and round, up and over.'], [V(16, 0, 0), 'Below: Family Discovery Area', 'The Carousel and the snack stalls.']];
    list.monorail = {
      title: 'Monorail Adventure', action: 'Ride the monorail', station: ctx.stations.monorail, attr: 'monorail', hideKid: true,
      start(r) { r.u = 0; r.cap = -9; r.v = 0; pivot.visible = true; car.visible = false; SFX.chime(1); },
      update(r, dt) {
        const dur = LEN / 8.5; const target = r.u < 0.04 || r.u > 0.96 ? 3 : 8.5; r.v += (target - r.v) * Math.min(1, dt * 0.8);
        r.u = Math.min(1, r.u + r.v * dt / LEN);
        const p = curve.getPointAt(r.u), d = curve.getTangentAt(r.u);
        pivot.position.copy(p); pivot.lookAt(tmp.copy(p).add(d));
        let step = 0, bd = 1e9; TOUR.forEach((c, i) => { const d = Math.hypot(p.x - c[0].x, p.z - c[0].z); if (d < bd) { bd = d; step = i; } }); if (r.u < 0.03) step = -1; else if (r.u > 0.95) step = -2;
        if (step !== r.cap) { r.cap = step; if (step >= 0) ui.caption(TOUR[step][1], TOUR[step][2]); else if (step === -1) { ui.caption('Leaving the station', 'The monorail climbs above the hedge.'); SFX.whoosh(0.8); } else ui.caption('Arriving at the station', 'Thanks for riding!'); }
        r.th = (r.th || 0) - dt; if (r.th <= 0) { r.th = 0.7; SFX.hum(0.6); }
        // chase camera, nudged toward the park so you can see it
        const inward = tmp2.set(-p.x, 0, -p.z).normalize();
        camTo(V(p.x - d.x * 6.5 + inward.x * 2.5, p.y + 2.8, p.z - d.z * 6.5 + inward.z * 2.5), V(p.x + d.x * 5 + inward.x * 6, p.y - 1.5, p.z + d.z * 5 + inward.z * 6), dt, r.t0 < 0.1 ? 50 : 3);
        r.t0 = (r.t0 || 0) + dt;
        return r.u < 1;
      },
      stop() { pivot.visible = false; car.visible = true; }
    };
  }

  // ===================================================================================
  // SCENIC RAILROAD: a station, longer track, and a there-and-back journey
  // ===================================================================================
  if (parts.train) {
    const { main, train, wheels, stack, extra } = parts.train;
    // longer track: copies of a track section, squeezed to fit the ground between the duck pond and the lake
    const addTrack = (x, len) => { const k = extra.clone(true); k.position.set(x, 0, -24); k.scale.set(len / 12, 1, 1); world.add(k); };
    addTrack(-14.5, 5); addTrack(14, 4);
    const stopMat = new THREE.MeshStandardMaterial({ color: '#d62839' });
    for (const x of [-17.1, 16.1]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.6, 1.6), stopMat); s.position.set(x, 0.3, -24); s.castShadow = true; world.add(s); }
    for (let x = -17; x <= 16; x += 2) ctx.block(x, -24, 1.0);
    // station canopy on the promenade side of the fence
    const st = new THREE.Group(); st.position.set(0, 0, -22.5); world.add(st);
    const wood = new THREE.MeshStandardMaterial({ color: '#8a5a3c' }), roof = new THREE.MeshStandardMaterial({ color: '#d62839', roughness: 0.6 });
    for (const x of [-2.6, 2.6]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.2, 8), wood); p.position.set(x, 1.6, -0.1); p.castShadow = true; st.add(p); ctx.block(x, -22.6, 0.25); }
    const rf = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.18, 2.6), roof); rf.position.set(0, 3.25, -0.6); rf.rotation.x = -0.12; rf.castShadow = true; st.add(rf);
    const sign = ctx.signBoard('Trailblazer Station', 'Scenic Railroad', '#d62839'); sign.position.set(0, 3.75, 0.55); st.add(sign);
    train.updateMatrixWorld(true); const tb = new THREE.Box3().setFromObject(train); const half = (tb.max.x - tb.min.x) / 2, mid = (tb.max.x + tb.min.x) / 2; // world x
    const x0 = train.position.x; // train.position.x moves the train; its world centre is mid + (x - x0)
    const centreAt = ax => mid + ax - x0;
    const axFor = cx => cx - mid + x0;
    const STOP = axFor(0), EAST = axFor(15.8 - half), WEST = axFor(-16.8 + half);
    list.train = {
      title: 'Scenic Railroad', action: 'Board the train', station: ctx.stations.train, attr: 'train', hideKid: true,
      start(r) { r.leg = 0; r.v = 0; r.x = STOP; ctx.attrState('train').x = STOP; train.position.x = STOP; SFX.bell(1); SFX.whistle(0.9); ui.caption('All aboard the Scenic Railroad!', 'Next stop: the east end of the line.'); },
      update(r, dt) {
        const goal = r.leg === 0 ? EAST : r.leg === 1 ? WEST : STOP, dist = goal - r.x, dir = Math.sign(dist) || 1;
        const vmax = 4.2; r.v = Math.min(vmax, r.v + dt * 1.6, Math.sqrt(Math.abs(dist) * 2 * 1.6) + 0.05);
        if (r.wait > 0) { r.wait -= dt; r.v = 0; } else r.x += dir * Math.min(Math.abs(dist), r.v * dt);
        if (Math.abs(goal - r.x) < 0.02 && !(r.wait > 0)) { if (r.leg === 2) return false; r.leg++; r.wait = 1.5; r.v = 0; SFX.whistle(1);
          ui.caption(r.leg === 1 ? 'Heading west' : 'Back to the station', r.leg === 1 ? 'Past the station, all the way to the Duck Pond end.' : 'Toot toot! Nearly home.'); }
        train.position.x = r.x; ctx.attrState('train').x = r.x; wheels.forEach(w => w.rotation.z -= dir * r.v * dt * 2.4);
        r.tc = (r.tc || 0) - dt; if (r.v > 0.3 && r.tc <= 0) { r.tc = Math.max(0.12, 0.9 / (r.v + 0.5)); SFX.chug(0.9); if (stack) ctx.smoke(stack); }
        const cx = centreAt(r.x), look = r.leg === 1 ? -1 : r.leg === 2 ? (dist < 0 ? -1 : 1) : 1;
        camTo(V(cx - look * 5.5, 3.4, -20.6), V(cx + look * 6, 1.2, -24), dt, r.t0 < 0.1 ? 50 : 2.5); r.t0 = (r.t0 || 0) + dt;
        return true;
      },
      stop(r) { train.position.x = STOP; ctx.attrState('train').x = STOP; }
    };
  }

  // ===================================================================================
  // RIVERBOAT: a cruise around the lake island, with wake and paddle splashes
  // ===================================================================================
  if (parts.boat) {
    const { boat, wheel, lx, lz } = parts.boat;
    const isl = new THREE.Group(); isl.position.set(lx, 0, lz); world.add(isl);
    const sand = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 0.3, 20), new THREE.MeshStandardMaterial({ color: '#f1d9a6' })); sand.position.y = 0.1; isl.add(sand);
    const lh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.6, 12), new THREE.MeshStandardMaterial({ color: '#ffffff' })); lh.position.set(0.25, 1, 0); lh.castShadow = true; isl.add(lh);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.3, 12), new THREE.MeshStandardMaterial({ color: '#d62839' })); band.position.set(0.25, 1.2, 0); isl.add(band);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), new THREE.MeshStandardMaterial({ color: '#fff3b0', emissive: '#ffd166', emissiveIntensity: 1.2 })); lamp.position.set(0.25, 1.9, 0); isl.add(lamp);
    const tr = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 7), new THREE.MeshStandardMaterial({ color: '#2f9e44' })); tr.position.set(-0.35, 0.7, 0.2); isl.add(tr);
    // little dock at the north edge, where the queue is
    const dock = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 1.6), new THREE.MeshStandardMaterial({ color: '#a47148' })); dock.position.set(lx, 0.12, lz + 3.6); dock.receiveShadow = true; world.add(dock);
    list.boat = {
      title: 'Riverboat', action: 'Take a riverboat cruise', station: ctx.stations.boat, attr: 'boat', hideKid: true,
      start(r) { r.a = ctx.attrState('boat').ang || Math.PI / 2; r.a0 = r.a; r.v = 0; SFX.horn(1); ui.caption('Riverboat cruise', 'Round the lighthouse island and back to the dock.'); },
      update(r, dt) {
        const total = Math.PI * 2 * 1.25; const done = r.a - r.a0; r.v += ((done > total - 0.6 ? 0.18 : 0.42) - r.v) * Math.min(1, dt * 0.8);
        r.a += r.v * dt; ctx.attrState('boat').ang = r.a;
        const R = 2.2, x = lx + Math.cos(r.a) * R, z = lz + Math.sin(r.a) * R; boat.position.set(x, Math.sin(r.a * 6) * 0.03, z); boat.rotation.y = -r.a - Math.PI / 2; boat.rotation.z = Math.sin(r.a * 3) * 0.03;
        if (wheel) wheel.rotation.z -= dt * 6 * r.v / 0.42;
        const tx = -Math.sin(r.a), tz = Math.cos(r.a);
        if (Math.random() < dt * 18) env.particles.spawn(V(x - tx * 0.9 + (Math.random() - 0.5) * 0.4, 0.12, z - tz * 0.9 + (Math.random() - 0.5) * 0.4), V(-tx * 0.4 + (Math.random() - 0.5) * 0.5, 0.9 + Math.random() * 0.6, -tz * 0.4 + (Math.random() - 0.5) * 0.5), { life: 0.8, color: '#e8f8ff', size: 0.05 });
        r.ts = (r.ts || 0) - dt; if (r.ts <= 0) { r.ts = 0.4; SFX.splash(0.5); SFX.water(0.6); }
        r.th = (r.th || 8) - dt; if (r.th <= 0) { r.th = 9; SFX.horn(0.8); }
        camTo(V(x - tx * 3.6 + Math.cos(r.a) * 1.6, 1.9, z - tz * 3.6 + Math.sin(r.a) * 1.6), V(x + tx * 3, 0.4, z + tz * 3), dt, r.t0 < 0.1 ? 50 : 3); r.t0 = (r.t0 || 0) + dt;
        if (done > Math.PI && !r.half) { r.half = true; ui.caption('Wave to the lighthouse!', 'Nearly back at the dock.'); }
        return done < total;
      },
      stop() {}
    };
  }

  // ===================================================================================
  // DUCK POND: feeding mini-game. Tap or click the water to toss a crumb; feed the ducks 6 times.
  // ===================================================================================
  if (parts.ducks) {
    const { root, ducks, water } = parts.ducks;
    root.updateMatrixWorld(true);
    const wb = water ? new THREE.Box3().setFromObject(water) : new THREE.Box3(V(-25, 0, -26), V(-20, 0.2, -21));
    const pc = wb.getCenter(V()), pr = Math.min(wb.max.x - wb.min.x, wb.max.z - wb.min.z) / 2 - 0.35, wy = wb.max.y + 0.02;
    const crumbGeo = new THREE.DodecahedronGeometry(0.06, 0), crumbMat = new THREE.MeshStandardMaterial({ color: '#d9a35b', roughness: 1 });
    const crumbs = [];
    const plane = new THREE.Plane(V(0, 1, 0), -wy), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    function toss(target, r) {
      if (crumbs.filter(c => !c.eaten).length >= 4 || r.tossed >= 12) return;
      const m = new THREE.Mesh(crumbGeo, crumbMat); m.castShadow = true; world.add(m);
      const from = V(camera.position.x, camera.position.y - 0.8, camera.position.z).lerp(target, 0.15);
      crumbs.push({ m, from, to: target.clone(), t: 0, eaten: false }); r.tossed++; SFX.crumb(1); ui.caption('Duck Pond', `Crumbs fed: ${r.fed} of 6. Tap the water to toss a crumb.`);
    }
    list.ducks = {
      title: 'Duck Pond', action: 'Feed the ducks', station: ctx.stations.ducks, attr: 'ducks', hideKid: false, freeCursor: true,
      start(r) { r.fed = 0; r.tossed = 0; r.done = 0; ui.caption('Feed the ducks', 'Tap or click the water to toss a crumb (Space works too). Feed them 6 times!');
        ctx.setPlayer(-20.5, -19.7, Math.atan2(pc.x + 20.5, pc.z + 19.7)); ducks.forEach(d => { d.wx = d.g.position.x; d.wz = d.g.position.z; }); },
      pointer(r, x, y) { ndc.set(x * 2 - 1, -(y * 2 - 1)); ray.setFromCamera(ndc, camera); const hit = ray.ray.intersectPlane(plane, V()); if (!hit) return; const d = Math.hypot(hit.x - pc.x, hit.z - pc.z); if (d > pr) hit.set(pc.x + (hit.x - pc.x) / d * pr, wy, pc.z + (hit.z - pc.z) / d * pr); toss(hit, r); },
      key(r) { const a = Math.random() * Math.PI * 2, d = Math.random() * pr * 0.8; toss(V(pc.x + Math.cos(a) * d, wy, pc.z + Math.sin(a) * d), r); },
      update(r, dt) {
        camTo(V(pc.x + 3.4, 3.4, pc.z + 4.6), V(pc.x, 0, pc.z - 0.3), dt, r.t0 < 0.1 ? 50 : 3); r.t0 = (r.t0 || 0) + dt;
        for (const c of crumbs) { if (c.t < 1) { c.t = Math.min(1, c.t + dt * 2); const k = c.t; c.m.position.lerpVectors(c.from, c.to, k); c.m.position.y += Math.sin(k * Math.PI) * 1.2; if (c.t >= 1) { SFX.splash(0.35); env.spray(c.to.x, c.to.z, wy, 6); } } else c.m.position.y = wy + Math.sin(r.t0 * 3 + c.to.x) * 0.015; }
        for (const d of ducks) {
          const wp = V(d.g.position.x + root.position.x, 0, d.g.position.z + root.position.z);
          let best = null, bd = 1e9; for (const c of crumbs) if (!c.eaten && c.t >= 1) { const dd = wp.distanceTo(V(c.to.x, 0, c.to.z)); if (dd < bd) { bd = dd; best = c; } }
          let tx, tz; if (best) { tx = best.to.x; tz = best.to.z; } else { const a = (d.a0 || 0) + r.t0 * 0.4; tx = root.position.x + Math.cos(a) * d.r; tz = root.position.z + Math.sin(a) * d.r; }
          const dx = tx - wp.x, dz = tz - wp.z, dist = Math.hypot(dx, dz), sp = best ? 1.3 : 0.5;
          if (dist > 0.05) { const s = Math.min(dist, sp * dt); d.g.position.x += dx / dist * s; d.g.position.z += dz / dist * s; let want = Math.atan2(-dz, dx), dy = want - d.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); d.g.rotation.y += dy * Math.min(1, dt * 6); }
          d.g.position.y = d.home.y + Math.abs(Math.sin(r.t0 * 4 + d.r)) * 0.04;
          if (best && dist < 0.22) { best.eaten = true; world.remove(best.m); r.fed++; SFX.quack(1); env.spray(best.to.x, best.to.z, wy, 8); ui.caption('Yum!', `Crumbs fed: ${r.fed} of 6.`); if (r.fed >= 6 && !r.done) { r.done = 2.2; SFX.reward(1); ctx.celebrate('Happy ducks!'); } }
        }
        if (r.tossed >= 12 && !crumbs.some(c => !c.eaten) && r.fed < 6) { r.tossed = 6; ui.caption('More crumbs!', 'The bag has been topped up. Keep feeding!'); }
        if (r.done) { r.done -= dt; if (r.done <= 0) { r.success = true; return false; } }
        return true;
      },
      stop(r) { crumbs.forEach(c => world.remove(c.m)); crumbs.length = 0; },
      completeWhen: r => r.fed >= 6
    };
  }

  // ===================================================================================
  // PHOTO PLAZA: line up with the teddy bear, pick a pose, count down, snap.
  // ===================================================================================
  if (parts.photo) {
    const { head, ears, body } = parts.photo; const M = V(-22.5, 0, -16.5);
    list.photo = {
      title: 'Family Photo Plaza', action: 'Take a family photo', station: ctx.stations.photo, attr: 'photo', hideKid: false, photo: true,
      start(r) { r.count = -1; ctx.setPlayer(M.x + 0.15, M.z + 1.35, 0); ctx.arrangeFamily(M.x + 0.15, M.z + 1.35, 0); ctx.pose('cheer'); ui.photoBar(true); ui.caption('Photo Plaza', 'Pick a pose, then press Snap!'); },
      update(r, dt) {
        r.t0 = (r.t0 || 0) + dt; if (head) head.rotation.z = Math.sin(r.t0 * 3) * 0.15; ears.forEach((e, i) => e.rotation.z = Math.sin(r.t0 * 6 + i) * 0.2); if (body) body.position.y = Math.abs(Math.sin(r.t0 * 2)) * 0.03;
        camTo(V(M.x + 0.4, 1.6, M.z + 5.4), V(M.x + 0.1, 1.15, M.z + 0.9), dt, r.t0 < 0.1 ? 50 : 3);
        if (r.count >= 0) { const before = Math.ceil(r.count); r.count -= dt; const now = Math.ceil(r.count); if (now !== before && now > 0) { SFX.tick(1); ui.caption('Get ready…', String(now)); }
          if (r.count <= 0) { r.count = -1; SFX.shutter(1); ui.flash(); ctx.snap(); ui.caption('Lovely photo!', 'Change the pose and snap again, or press Done.'); } }
        return !r.quit;
      },
      snap(r) { if (r.count < 0) { r.count = 3; SFX.tick(1); ui.caption('Get ready…', '3'); } },
      stop() { ui.photoBar(false); ctx.pose(null); ctx.arrangeFamily(null); },
      completeWhen: r => r.snapped
    };
  }

  // ===================================================================================
  // NIGHT SHOW: lights, music, fireworks and a cheering crowd (unlocked by missions)
  // ===================================================================================
  if (parts.show) {
    const { sx, sz } = parts.show; const PAL = [['#ff5d8f', '#ffc93c'], ['#1fb6c9', '#ffffff'], ['#9b5de5', '#ff5d8f'], ['#2fbf71', '#ffc93c'], ['#ff924c', '#fff3b0']];
    const rockets = [];
    function launch(r, x, big) {
      const pal = PAL[Math.floor(Math.random() * PAL.length)];
      rockets.push({ p: V(x, 1, sz + 3.5 + Math.random() * 2), v: V((Math.random() - 0.5) * 1.2, 13 + Math.random() * 3, (Math.random() - 0.5) * 0.8), fuse: 0.8 + Math.random() * 0.3, pal, big });
      SFX.launch(0.6);
    }
    function boom(q) {
      const n = Math.round((q.big ? 140 : 90) * (ctx.reduced() ? 0.5 : 1));
      for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u), sp = (q.big ? 6.5 : 5) * (0.8 + Math.random() * 0.25);
        env.particles.spawn(q.p, V(Math.cos(a) * s * sp, u * sp, Math.sin(a) * s * sp), { life: 1.4 + Math.random() * 0.5, color: q.pal[i % 2], size: q.big ? 0.26 : 0.2, g: 2.2 }); }
      const dist = camera.position.distanceTo(q.p); setTimeout(() => { SFX.boom(Math.min(1, 14 / dist)); SFX.crackle(0.7); }, Math.min(600, dist * 1000 / 343));
      if (!ctx.reduced() && ctx.flashesOK()) ctx.skyFlash(q.pal[0]);
    }
    list.show = {
      title: 'Night Show', action: 'Start the Night Show', station: ctx.stations.show, attr: 'show', hideKid: false, locked: () => ctx.showLocked(),
      start(r) { r.t = 0; r.next = 2.5; r.prevTod = env.timeOfDay; env.setTimeOfDay('night'); ctx.forceAttr('show', true); ctx.music('celebrate');
        if (ctx.crowd) { ctx.crowd.attractionActive('show', true); ctx.crowd.cheerAt(V(sx, 0, sz), 40, 25); } ctx.familyCheer(25); SFX.fanfare(1); SFX.cheer(1); SFX.kidsCheer(1);
        r.fov = camera.fov; camera.fov = 68; camera.updateProjectionMatrix(); ctx.setPlayer(sx - 0.3, sz - 4.9, 0); ui.caption('The Night Show!', 'Lights, music and fireworks over Celebration Plaza.'); },
      update(r, dt) {
        r.t += dt; r.next -= dt; const finale = r.t > 17 && r.t < 21;
        if (r.next <= 0 && r.t < 21) { r.next = finale ? 0.25 : 0.9 + Math.random() * 0.8; launch(r, sx + (Math.random() - 0.5) * 12, finale && Math.random() < 0.5); if (finale && !r.fin) { r.fin = true; ui.caption('The grand finale!', ''); SFX.kidsCheer(1); } }
        for (let i = rockets.length - 1; i >= 0; i--) { const q = rockets[i]; q.fuse -= dt; q.v.y -= 6 * dt; q.p.addScaledVector(q.v, dt);
          if (Math.random() < 0.8) env.particles.spawn(q.p, V((Math.random() - 0.5) * 0.4, -1, (Math.random() - 0.5) * 0.4), { life: 0.5, color: '#ffe8a3', size: 0.1, g: 1 });
          if (q.fuse <= 0) { boom(q); rockets.splice(i, 1); } }
        r.tc = (r.tc || 0) - dt; if (r.tc <= 0) { r.tc = 0.05 + Math.random() * 0.08; SFX.clap(0.5); }
        r.tl = (r.tl || 3) - dt; if (r.tl <= 0) { r.tl = 3 + Math.random() * 3; Math.random() < 0.5 ? SFX.kidsCheer(0.8) : SFX.cheer(0.7); }
        const a = Math.sin(r.t * 0.15) * 0.18; camTo(V(sx + Math.sin(a) * 6.8, 1.8, sz - 6.8 * Math.cos(a)), V(sx, 4.6, sz + 3), dt, r.t0 < 0.1 ? 50 : 1.5); r.t0 = (r.t0 || 0) + dt;
        return r.t < 24.5 || rockets.length > 0;
      },
      stop(r) { camera.fov = r.fov || 55; camera.updateProjectionMatrix(); env.setTimeOfDay(r.prevTod || 'day'); ctx.forceAttr('show', false); ctx.music(null); if (ctx.crowd) ctx.crowd.attractionActive('show', false); rockets.length = 0; },
      completeWhen: r => r.t >= 24
    };
  }

  // ---------- running an experience ----------
  async function start(id) {
    const def = list[id]; if (!def || cur) return false;
    if (def.locked && def.locked()) return false;
    const r = { id, def, t0: 0 }; cur = r; ctx.onStart(def);
    await fade(() => { def.start(r); r.ready = true; if (def.hideKid) ctx.hidePlayer(true); ui.exitBtn(true, def); camera.position.copy(ctx.camStart()); });
    return true;
  }
  async function exit(early) {
    if (!cur || cur.exiting) return; const r = cur; r.exiting = true;
    const complete = !early || (r.def.completeWhen && r.def.completeWhen(r));
    await fade(() => { r.def.stop(r); ctx.hidePlayer(false); ui.exitBtn(false); ui.caption(null); const s = r.def.station; ctx.setPlayer(s.x, s.z, null); cur = null; ctx.onEnd(r.def, complete && !r.cancelled ? true : false, early); });
  }
  function update(dt) { if (!cur || cur.exiting || !cur.ready) return; const keep = cur.def.update(cur, dt); if (!keep) exit(false); }
  return {
    list, start, exit, update,
    get active() { return cur; },
    busy: id => !!cur && cur.def.attr === id,
    pointer: (x, y) => cur && cur.ready && !cur.exiting && cur.def.pointer && cur.def.pointer(cur, x, y),
    key: () => cur && cur.ready && !cur.exiting && (cur.def.key ? cur.def.key(cur) : cur.def.snap ? cur.def.snap(cur) : null),
    snap: () => cur && cur.def.snap && cur.def.snap(cur),
    markSnapped: () => { if (cur) cur.snapped = true; },
    nearest(p) { let best = null, bd = 2.8; for (const [id, d] of Object.entries(list)) { const s = d.station; const dd = Math.hypot(p.x - s.x, p.z - s.z); if (dd < (s.r || bd)) { bd = dd; best = id; } } return best; }
  };
}
