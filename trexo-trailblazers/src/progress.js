// Trexo Trailblazers: saved progress, missions, achievements and rewards.
// Everything here is game data only. Steps and distance are SIMULATED in-game numbers, never real device, medical or walking data.
export const SAVE_KEY = 'trexoTrailblazers';
export const SAVE_VERSION = 2;

// ---------- saving: versioned, migrated, safe when storage is missing or broken ----------
export function storageAvailable() {
  try { const k = '__trexo_test__'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return true; } catch (e) { return false; }
}
export function freshProgress() {
  return { stars: [], visited: [], rides: [], met: [], zones: [], missions: {}, achievements: {}, unlocks: {}, photos: 0, totalDistance: 0, totalSteps: 0, celebrations: 0, seenRewards: [] };
}
// v1 saves were a flat object with no version and no progress (fuel, look, family, settings only)
export function migrate(raw, DEF) {
  let s = raw && typeof raw === 'object' ? raw : {};
  const from = s.v || 1;
  if (from < 2) {
    const p = freshProgress();
    if (s.trailUnlocked) p.unlocks.trail = true;
    s = { ...s, v: 2, progress: p };
    delete s.trailUnlocked;
  }
  const out = { ...DEF, ...s, v: SAVE_VERSION };
  out.progress = { ...freshProgress(), ...(s.progress || {}) };
  for (const k of ['stars', 'visited', 'rides', 'met', 'zones', 'seenRewards']) if (!Array.isArray(out.progress[k])) out.progress[k] = [];
  for (const k of ['missions', 'achievements', 'unlocks']) if (!out.progress[k] || typeof out.progress[k] !== 'object') out.progress[k] = {};
  for (const k of ['totalDistance', 'totalSteps', 'photos', 'celebrations']) if (!Number.isFinite(out.progress[k])) out.progress[k] = 0;
  if (!out.family || typeof out.family !== 'object') out.family = {};
  return { save: out, migratedFrom: from < SAVE_VERSION ? from : null };
}
export function loadSave(DEF) {
  const ok = storageAvailable();
  if (!ok) return { save: migrate({}, DEF).save, storage: false, notice: 'Progress can’t be saved on this device or browser. You can still play.' };
  let txt = null; try { txt = localStorage.getItem(SAVE_KEY); } catch (e) {}
  if (!txt) return { save: migrate({}, DEF).save, storage: true };
  try {
    const parsed = JSON.parse(txt);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object');
    const r = migrate(parsed, DEF);
    return { save: r.save, storage: true, notice: r.migratedFrom ? null : null };
  } catch (e) {
    try { localStorage.setItem(SAVE_KEY + '_broken', txt.slice(0, 200000)); } catch (e2) {}
    return { save: migrate({}, DEF).save, storage: true, notice: 'Your saved progress couldn’t be read, so a fresh park was started. (A copy was kept.)' };
  }
}
export function writeSave(S, storageOK) {
  if (!storageOK) return false;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); return true; } catch (e) { return false; }
}
export function resetSave() { try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVE_KEY + '_album'); } catch (e) {} }

// ---------- placed star collectibles (x, z) on walkable ground around every zone ----------
export const STAR_SPOTS = [
  ['s_gate', 0, -8.2], ['s_adv1', -6, -20.4], ['s_adv2', 9, -20.4], ['s_fan1', -14.6, -4.2], ['s_fan2', -22.3, -9.6], ['s_fan3', -18.2, -21.2],
  ['s_fam1', 17.6, -4.6], ['s_fam2', 11.5, -0.5], ['s_wat1', 21.6, -13.4], ['s_wat2', 14.6, -19.4], ['s_cel1', -4.2, 6.5], ['s_cel2', 4.2, 9.5],
  ['s_cel3', 0.3, 14.6], ['s_mid1', -3.5, -3], ['s_mid2', 3.5, -3], ['s_pop', -6.2, 3.6],
  ['s_sb1', 3, 31.5], ['s_sb2', -20, 58], ['s_sb3', 20, 60], ['s_sb4', 0, 76], ['s_sb5', -13, 31], ['s_sb6', 0, 51.5]
];

// ---------- missions ----------
// check(P, ctx) returns [have, need]; ctx gives live numbers the game knows (zones entered, characters met, etc.)
export const MISSIONS = [
  { id: 'm_adventure', title: 'Explore Adventure Plaza', hint: 'Walk to the Scenic Railroad promenade.', reward: { badge: 'Trail Starter', unlock: 'cap' }, check: P => [P.zones.includes('adventure') ? 1 : 0, 1] },
  { id: 'm_monorail', title: 'Visit the Monorail station', hint: 'The station is in the Family Discovery Area, on the east side.', reward: { badge: 'Monorail Spotter', unlock: 'glasses' }, check: P => [P.visited.includes('monorail') ? 1 : 0, 1] },
  { id: 'm_ducks', title: 'Discover the Duck Pond', hint: 'Look in the south-west corner of the Fantasy Garden.', reward: { badge: 'Duck Friend', unlock: 'fx_bubbles' }, check: P => [P.visited.includes('ducks') ? 1 : 0, 1] },
  { id: 'm_meet', title: 'Meet three park characters', hint: 'Walk up to visitors. They wave hello!', reward: { badge: 'Friendly Face', unlock: 'balloon' }, check: P => [Math.min(P.met.length, 3), 3] },
  { id: 'm_stars', title: 'Collect five stars', hint: 'Gold stars are hidden along the paths.', reward: { badge: 'Star Spotter', unlock: 'fx_stars' }, check: P => [Math.min(P.stars.length, 5), 5] },
  { id: 'm_photo', title: 'Visit the Family Photo Plaza', hint: 'Find the teddy bear in the Fantasy Garden.', reward: { badge: 'Say Cheese', unlock: 'crown' }, check: P => [P.visited.includes('photo') ? 1 : 0, 1] },
  { id: 'm_celebrate', title: 'Complete the celebration event', hint: 'Finish three missions, then go to the Show Stage in Celebration Plaza.', reward: { badge: 'Park Celebrity', unlock: 'cape' }, check: P => [P.celebrations > 0 ? 1 : 0, 1] }
];
export const CELEBRATION_NEEDS = 3; // missions done before the night show can start

// ---------- achievements ----------
export const ACHIEVEMENTS = [
  { id: 'a_first', title: 'First Explorer', text: 'Complete your first mission.', check: P => doneCount(P) >= 1 },
  { id: 'a_stars', title: 'Star Collector', text: 'Collect 10 stars.', check: P => P.stars.length >= 10 },
  { id: 'a_rides', title: 'Attraction Adventurer', text: 'Finish 3 different attraction experiences.', check: P => P.rides.length >= 3 },
  { id: 'a_family', title: 'Family Explorer', text: 'Take a photo at the Photo Plaza with family along.', check: P => !!P.familyPhoto },
  { id: 'a_champ', title: 'Park Champion', text: 'Complete every mission.', check: P => doneCount(P) >= MISSIONS.length }
];
export const doneCount = P => MISSIONS.filter(m => P.missions[m.id]).length;

// ---------- cosmetic rewards ----------
// star thresholds give unlocks too, so there is always a "next reward" to work toward
export const UNLOCKS = {
  cap: { name: 'Trailblazer cap', kind: 'accessory' },
  glasses: { name: 'Sunglasses', kind: 'accessory' },
  balloon: { name: 'Star balloon', kind: 'accessory' },
  crown: { name: 'Park crown', kind: 'accessory' },
  cape: { name: 'Hero cape', kind: 'accessory' },
  fx_bubbles: { name: 'Bubble celebration', kind: 'effect' },
  fx_stars: { name: 'Star-burst celebration', kind: 'effect' },
  fx_fireworks: { name: 'Mini fireworks celebration', kind: 'effect' },
  shirt_gold: { name: 'Gold shirt', kind: 'shirt' },
  trexo_rainbow: { name: 'Sunset Trexo colour', kind: 'trexo' },
  trail: { name: 'Rainbow trail', kind: 'trail' }
};
export const STAR_REWARDS = [[3, 'shirt_gold'], [8, 'fx_fireworks'], [12, 'trexo_rainbow'], [0, 'trail']]; // 0 = every star

// Evaluate everything and return what's newly earned (the game shows it with a small, queued notice)
export function evaluate(P, totalStars) {
  const news = [];
  for (const m of MISSIONS) {
    if (P.missions[m.id]) continue;
    const [have, need] = m.check(P);
    if (have >= need) { P.missions[m.id] = Date.now(); news.push({ type: 'mission', m }); if (m.reward.unlock && !P.unlocks[m.reward.unlock]) { P.unlocks[m.reward.unlock] = true; news.push({ type: 'unlock', id: m.reward.unlock }); } }
  }
  for (const [n, id] of STAR_REWARDS) {
    const need = n || totalStars;
    if (!P.unlocks[id] && P.stars.length >= need) { P.unlocks[id] = true; news.push({ type: 'unlock', id }); }
  }
  for (const a of ACHIEVEMENTS) if (!P.achievements[a.id] && a.check(P)) { P.achievements[a.id] = Date.now(); news.push({ type: 'achievement', a }); }
  return news;
}
export function nextReward(P, totalStars) {
  for (const [n, id] of [...STAR_REWARDS].sort((a, b) => (a[0] || totalStars) - (b[0] || totalStars))) {
    const need = n || totalStars; if (!P.unlocks[id]) return { id, name: UNLOCKS[id].name, have: Math.min(P.stars.length, need), need };
  }
  return null;
}
export function missionProgress(P) { return MISSIONS.map(m => { const [have, need] = m.check(P); return { m, have: Math.min(have, need), need, done: !!P.missions[m.id] }; }); }
