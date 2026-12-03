// Trexo Trailblazers: minimap (corner) and full park map with tags.
// North (+z, toward Storybook Meadow) is up and -x is right, so the map matches the view you start the park with.
const X0 = -34, X1 = 34, Z0 = -33, Z1 = 82;
export function createMinimap({ env, extraPaths = [], water = [], tags, stars, player, family }) {
  const PPM = 4; // pixels per metre in the cached background
  const bg = document.createElement('canvas'); bg.width = (X1 - X0) * PPM; bg.height = (Z1 - Z0) * PPM;
  const c = bg.getContext('2d');
  const bx = x => (X1 - x) * PPM, bz = z => (Z1 - z) * PPM;
  c.fillStyle = '#4f9a4f'; c.fillRect(0, 0, bg.width, bg.height);
  for (let z = Z0; z < Z1; z += 0.5) for (let x = X0; x < X1; x += 0.5) { c.fillStyle = env.blocked(x + 0.25, z + 0.25) ? '#3b7f43' : '#8fd17f'; c.fillRect(bx(x + 0.5), bz(z + 0.5), 0.5 * PPM + 0.6, 0.5 * PPM + 0.6); }
  c.strokeStyle = '#f1dfb4'; c.lineCap = 'round'; c.fillStyle = '#f1dfb4';
  for (const [x, z, r] of env.paved || []) { c.beginPath(); c.arc(bx(x), bz(z), r * PPM * 0.75, 0, Math.PI * 2); c.fill(); }
  c.fillRect(bx(2.4), bz(15), 4.8 * PPM, 33 * PPM); // the park model's central corridor
  for (const [w, list] of [[2.2, env.paths || []], [2.4, extraPaths]]) { c.lineWidth = w * PPM; for (const [a, b] of list) { c.beginPath(); c.moveTo(bx(a[0]), bz(a[1])); c.lineTo(bx(b[0]), bz(b[1])); c.stroke(); } }
  c.fillStyle = '#3fa7d6'; c.strokeStyle = '#133047'; c.lineWidth = 2;
  for (const [x, z, r] of water) { c.beginPath(); c.arc(bx(x), bz(z), r * PPM, 0, Math.PI * 2); c.fill(); c.stroke(); }

  // wide containers turn the map a quarter turn (north to the right) so the park fills the space; labels stay upright
  function draw(cv, { labels = false, pad = 0 } = {}) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, rot = W > H * 1.1;
    const mw = rot ? Z1 - Z0 : X1 - X0, mh = rot ? X1 - X0 : Z1 - Z0;
    const k = Math.min((W - pad * 2) / mw, (H - pad * 2) / mh), ox = (W - mw * k) / 2, oy = (H - mh * k) / 2;
    const P = (x, z) => rot ? [ox + (z - Z0) * k, oy + (X1 - x) * k] : [ox + (X1 - x) * k, oy + (Z1 - z) * k];
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#4f9a4f'; g.fillRect(0, 0, W, H); g.imageSmoothingEnabled = true;
    if (rot) { const q = k / PPM; g.setTransform(0, q, -q, 0, ox + mw * k, oy); g.drawImage(bg, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); } // bg pixel (u, v) -> screen (ox + mw*k - v*q, oy + u*q)
    else g.drawImage(bg, ox, oy, mw * k, mh * k);
    const s = Math.max(1, k / 3);
    for (const st of stars()) { const [sx, sy] = P(st.x, st.z); g.fillStyle = '#ffd60a'; g.strokeStyle = '#133047'; g.lineWidth = 1; g.beginPath(); const r = 2.2 * s; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; g.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); } g.closePath(); g.fill(); g.stroke(); }
    const T = tags();
    for (const t of T) { if (t.zone) continue; const [sx, sy] = P(t.x, t.z); g.fillStyle = t.color || '#ffffff'; g.strokeStyle = '#133047'; g.lineWidth = Math.max(1.5, s * 0.8); g.beginPath(); g.arc(sx, sy, 3 * s, 0, Math.PI * 2); g.fill(); g.stroke(); }
    if (labels) {
      const fs = Math.round(Math.max(11, Math.min(16, k * 1.7))); g.font = `800 ${fs}px "Baloo 2", system-ui, sans-serif`; g.textBaseline = 'middle';
      const boxes = []; const hit = (x, y, w, h) => boxes.some(b => x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + h > b[1]);
      // attractions first, zone names only where they fit
      for (const t of [...T.filter(t => !t.zone), ...T.filter(t => t.zone)]) {
        const [sx, sy] = P(t.x, t.z); const tw = g.measureText(t.label).width + 12, th = fs + 6;
        const tries = t.zone ? [[-tw / 2, -th / 2]] : [[6 * s, -th / 2], [-6 * s - tw, -th / 2], [-tw / 2, -th - 4 * s], [-tw / 2, 4 * s], [6 * s, -th * 1.3], [6 * s, th * 0.3], [-6 * s - tw, -th * 1.3], [-6 * s - tw, th * 0.3]];
        let spot = null; for (const [dx, dy] of tries) { const x = Math.min(W - tw - 2, Math.max(2, sx + dx)), y = Math.min(H - th - 2, Math.max(2, sy + dy)); if (!hit(x, y, tw, th)) { spot = [x, y]; break; } }
        if (!spot) continue; const [x, y] = spot; boxes.push([x, y, tw, th]);
        g.fillStyle = t.zone ? 'rgba(19,48,71,.72)' : 'rgba(255,253,246,.96)'; g.strokeStyle = '#133047'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x, y, tw, th, 6); g.fill(); if (!t.zone) g.stroke();
        g.fillStyle = t.zone ? '#ffffff' : '#133047'; g.fillText(t.label, x + 6, y + th / 2 + 1);
      }
      g.font = `800 ${fs}px "Baloo 2", system-ui, sans-serif`; g.fillStyle = '#133047'; const [nx, ny] = rot ? [W - pad - 30, H / 2] : [W / 2, pad + 12];
      g.fillStyle = 'rgba(255,253,246,.9)'; g.beginPath(); g.arc(nx, ny, 13, 0, Math.PI * 2); g.fill(); g.fillStyle = '#133047'; g.textAlign = 'center'; g.fillText('N', nx, ny + 1); g.textAlign = 'left';
    }
    for (const f of family()) { const [fx, fy] = P(f.x, f.z); g.fillStyle = '#ffc93c'; g.strokeStyle = '#133047'; g.lineWidth = 1.5; g.beginPath(); g.arc(fx, fy, 2.6 * s, 0, Math.PI * 2); g.fill(); g.stroke(); }
    const p = player(), [px, py] = P(p.x, p.z), [qx, qy] = P(p.x + Math.sin(p.ry), p.z + Math.cos(p.ry)), ang = Math.atan2(qy - py, qx - px), R = Math.max(6, 4.5 * s);
    g.save(); g.translate(px, py); g.rotate(ang); g.fillStyle = '#ff5d8f'; g.strokeStyle = '#ffffff'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(R * 1.3, 0); g.lineTo(-R * 0.8, R * 0.85); g.lineTo(-R * 0.35, 0); g.lineTo(-R * 0.8, -R * 0.85); g.closePath(); g.stroke(); g.fill(); g.restore();
    if (labels) { g.font = '800 15px "Baloo 2", system-ui, sans-serif'; g.fillStyle = '#133047'; g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.strokeText('You', px - 13, py - R * 1.9); g.fillText('You', px - 13, py - R * 1.9); }
  }
  return { draw };
}
