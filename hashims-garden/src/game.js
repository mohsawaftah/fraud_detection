
// ================= GAME STATE =================
const SAVE_KEY = 'hashims-garden-v1';
const BATCHES = [3, 3, 3, 3, 3, 4];
function defaultState() {
  return {
    v: 1, coins: 100, xp: 0, level: 1, seeds: {}, items: [], fert: 2, sprInv: 0, tools: { can: 0, basket: 0, shovel: 0 }, pets: [], exp: 0,
    daily: { last: '', streak: 0 }, missions: [], stats: { planted: 0, harvested: 0, sold: 0, earned: 0, watered: 0, mutations: 0, rainbow: 0, ferts: 0, types: {}, harvestType: {} },
    ach: {}, settings: { sfx: 0.8, music: 0.35, ambient: 0.6, quality: IS_TOUCH ? 'medium' : 'high' }, lang: 'ar', envT: 0.12, plots: [], spr: [], eggs: [], t: Date.now(),
  };
}
let state = defaultState();
function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY); if (!raw) return null;
    const s = JSON.parse(raw); const d = defaultState();
    for (const k in d) if (s[k] === undefined) s[k] = d[k];
    s.stats = Object.assign(d.stats, s.stats); s.settings = Object.assign(d.settings, s.settings); s.tools = Object.assign(d.tools, s.tools);
    return s;
  } catch (e) { return null; }
}
let saveTimer = null;
function saveNow() {
  try {
    state.envT = ENV.t; state.t = Date.now();
    state.plots = plots.map(p => ({ p: p.plant ? { t: p.plant.type, g: +p.plant.g.toFixed(4), f: p.plant.fruitsData } : null, w: +p.water.toFixed(1), f: +p.fert.toFixed(1) }));
    state.spr = sprinklers.map(s => [+s.x.toFixed(2), +s.z.toFixed(2)]);
    state.eggs = eggs.map(e => [+e.x.toFixed(2), +e.z.toFixed(2)]);
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (e) { }
}
function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 800); }
const unlockedCount = () => 6 + BATCHES.slice(0, state.exp).reduce((a, b) => a + b, 0);
const basketCap = () => UPGRADES.basket[state.tools.basket].cap;
const seedTotal = () => Object.values(state.seeds).reduce((a, b) => a + b, 0);

// ================= PLAYER =================
const player = { pos: V3(0, 0, 6.2), rot: Math.PI, model: null, rig: null, walkT: 0, speed: 5.4, route: [], pending: null, actK: null, actT: 0, held: null, heldKey: '', stuckT: 0, lastPos: V3(), moving: false };
const cam = { yaw: 0, pitch: 0.72, dist: 10.5, tgt: V3(), title: true, ta: 0 };
let sel = { kind: 'tool', id: 'basket' };
function createPlayer() {
  player.model = makeCharacter({ skin: 0xc68a5e, shirt: 0x43a047, pants: 0x1e5aa8, hair: 0x1b1209 });
  player.rig = player.model.userData.rig; scene.add(player.model);
  updateHeld();
}
function updateHeld() {
  const key = sel.kind === 'seed' ? 'pouch' : sel.id + (sel.id === 'can' ? state.tools.can : sel.id === 'shovel' ? state.tools.shovel : sel.id === 'basket' ? state.tools.basket : '');
  if (key === player.heldKey) return; player.heldKey = key;
  if (player.held) player.rig.hand.remove(player.held);
  const id = sel.kind === 'seed' ? 'pouch' : sel.id;
  const m = makeTool(id, sel.id === 'can' ? state.tools.can : sel.id === 'shovel' ? state.tools.shovel : sel.id === 'basket' ? state.tools.basket : 0);
  m.rotation.y = -Math.PI / 2;
  if (id === 'can') m.position.set(0, -0.26, 0.02); else if (id === 'shovel') { m.position.set(0, -0.45, 0.05); m.rotation.x = 0.2; } else if (id === 'basket') m.position.set(0, -0.2, 0); else m.position.set(0, -0.12, 0.04);
  m.traverse(o => o.raycast = () => { });
  player.held = m; player.rig.hand.add(m);
}
function playerAct(k) { player.actK = k; player.actT = 0.65; }
const inside = p => Math.abs(p.x) < FENCE && Math.abs(p.z) < FENCE;
function segX(ax, az, bx, bz, cx, cz, dx, dz) {
  const d = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx); if (Math.abs(d) < 1e-9) return false;
  const u = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / d, v = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / d;
  return u > -0.02 && u < 1.02 && v > -0.02 && v < 1.02;
}
function clearLine(a, b) {
  for (const s of colliders.segs) if (segX(a.x, a.z, b.x, b.z, s[0], s[1], s[2], s[3])) return false;
  for (const bx of colliders.boxes) { const e = 0.3; for (const [x1, z1, x2, z2] of [[bx.x1 - e, bx.z1 - e, bx.x2 + e, bx.z1 - e], [bx.x2 + e, bx.z1 - e, bx.x2 + e, bx.z2 + e], [bx.x2 + e, bx.z2 + e, bx.x1 - e, bx.z2 + e], [bx.x1 - e, bx.z2 + e, bx.x1 - e, bx.z1 - e]]) if (segX(a.x, a.z, b.x, b.z, x1, z1, x2, z2)) return false; }
  return true;
}
let NAV = null;
function navNodes() {
  if (NAV) return NAV; const o = FENCE + 1.3, i = FENCE - 1.1; NAV = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { NAV.push(V3(sx * o, 0, sz * o), V3(sx * i, 0, sz * i)); }
  for (const g of GATES) NAV.push(V3(g.x + g.nx * 1.4, 0, g.z + g.nz * 1.4), V3(g.x - g.nx * 1.4, 0, g.z - g.nz * 1.4));
  for (const b of colliders.boxes) { const e = 0.8; NAV.push(V3(b.x1 - e, 0, b.z1 - e), V3(b.x2 + e, 0, b.z1 - e), V3(b.x1 - e, 0, b.z2 + e), V3(b.x2 + e, 0, b.z2 + e)); }
  return NAV;
}
function planPath(from, to) {
  if (clearLine(from, to)) return [to];
  const N = [from, to, ...navNodes()], n = N.length, dist = new Array(n).fill(1e9), prev = new Array(n).fill(-1), done = new Array(n).fill(false);
  dist[0] = 0;
  for (let it = 0; it < n; it++) {
    let u = -1; for (let j = 0; j < n; j++) if (!done[j] && (u < 0 || dist[j] < dist[u])) u = j;
    if (u < 0 || dist[u] >= 1e9) break; done[u] = true; if (u === 1) break;
    for (let v = 0; v < n; v++) { if (done[v]) continue; const d = dist[u] + N[u].distanceTo(N[v]); if (d < dist[v] && clearLine(N[u], N[v])) { dist[v] = d; prev[v] = u; } }
  }
  if (prev[1] < 0) return [to];
  const path = []; for (let v = 1; v > 0; v = prev[v]) path.unshift(N[v].clone()); return path;
}
function goTo(target, range, fn) {
  const tgt = V3(target.x, 0, target.z);
  player.route = planPath(V3(player.pos.x, 0, player.pos.z), tgt);
  player.pending = { fn, range, target: tgt }; player.stuckT = 0;
  if (player.pos.distanceTo(tgt) <= range && player.route.length === 1) arrive();
}
function arrive() {
  const p = player.pending; player.route = []; player.pending = null;
  if (p) { player.rot = Math.atan2(p.target.x - player.pos.x, p.target.z - player.pos.z); if (p.fn) p.fn(); }
}
function resolveCollisions(p) {
  const R = 0.35;
  for (const [x1, z1, x2, z2] of colliders.segs) {
    const dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz; let tt = ((p.x - x1) * dx + (p.z - z1) * dz) / l2; tt = clamp(tt, 0, 1);
    const cx = x1 + dx * tt, cz = z1 + dz * tt, ex = p.x - cx, ez = p.z - cz, d = Math.hypot(ex, ez);
    if (d < R && d > 1e-5) { p.x = cx + ex / d * R; p.z = cz + ez / d * R; }
  }
  for (const b of colliders.boxes) {
    if (p.x > b.x1 - R && p.x < b.x2 + R && p.z > b.z1 - R && p.z < b.z2 + R) {
      const dl = p.x - (b.x1 - R), dr = (b.x2 + R) - p.x, dt_ = p.z - (b.z1 - R), db = (b.z2 + R) - p.z, m = Math.min(dl, dr, dt_, db);
      if (m === dl) p.x = b.x1 - R; else if (m === dr) p.x = b.x2 + R; else if (m === dt_) p.z = b.z1 - R; else p.z = b.z2 + R;
    }
  }
  for (const c of colliders.circles) { const ex = p.x - c.x, ez = p.z - c.z, d = Math.hypot(ex, ez); if (d < c.r + R && d > 1e-5) { p.x = c.x + ex / d * (c.r + R); p.z = c.z + ez / d * (c.r + R); } }
  p.x = clamp(p.x, -60, 60); p.z = clamp(p.z, -60, 60);
}
const keys = {};
const joy = { x: 0, y: 0, active: false };
function updatePlayer(dt) {
  let ix = 0, iy = 0;
  if (!panelOpen() && !cam.title) {
    if (keys.KeyW || keys.ArrowUp) iy += 1; if (keys.KeyS || keys.ArrowDown) iy -= 1; if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
    if (joy.active) { ix = joy.x; iy = joy.y; }
  }
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = -fz, rz = fx;
  let mx = fx * iy + rx * ix, mz = fz * iy + rz * ix;
  const manual = Math.hypot(mx, mz) > 0.1;
  if (manual) { player.route = []; player.pending = null; }
  let speedK = Math.min(1, Math.hypot(mx, mz));
  if (!manual && player.route.length) {
    const wp = player.route[0], dx = wp.x - player.pos.x, dz = wp.z - player.pos.z, d = Math.hypot(dx, dz);
    const last = player.route.length === 1, rng = last && player.pending ? player.pending.range : 0.35;
    if (d <= rng) { player.route.shift(); if (!player.route.length) arrive(); mx = mz = 0; }
    else { mx = dx / d; mz = dz / d; speedK = 1; }
    player.stuckT += dt;
    if (player.stuckT > 0.5) { if (player.pos.distanceTo(player.lastPos) < 0.05) { if (player.pending && player.pos.distanceTo(player.pending.target) < (player.pending.range + 1.6)) arrive(); else { player.route = []; player.pending = null; } } player.lastPos.copy(player.pos); player.stuckT = 0; }
  }
  const ml = Math.hypot(mx, mz);
  player.moving = ml > 0.05;
  if (player.moving) {
    mx /= ml; mz /= ml;
    player.pos.x += mx * player.speed * speedK * dt; player.pos.z += mz * player.speed * speedK * dt;
    resolveCollisions(player.pos);
    const target = Math.atan2(mx, mz); let da = target - player.rot; da = Math.atan2(Math.sin(da), Math.cos(da)); player.rot += da * Math.min(1, dt * 12);
    player.walkT += dt * 9 * speedK;
  } else player.walkT *= 0.85;
  player.pos.y = groundHeight(player.pos.x, player.pos.z);
  const m = player.model; m.position.copy(player.pos); m.rotation.y = player.rot;
  const r = player.rig, sw = Math.sin(player.walkT) * (player.moving ? 0.7 : 0);
  r.legL.rotation.x = sw; r.legR.rotation.x = -sw; r.armL.rotation.x = -sw * 0.8; r.armR.rotation.x = sw * 0.8;
  r.body.position.y = player.moving ? Math.abs(Math.cos(player.walkT)) * 0.06 : Math.sin(performance.now() / 600) * 0.01;
  r.armR.rotation.z = 0; if (player.held) player.held.rotation.z = 0;
  if (player.actT > 0) {
    player.actT -= dt; const p = 1 - player.actT / 0.65, s = Math.sin(p * Math.PI);
    if (player.actK === 'water') { r.armR.rotation.x = -1.1 * s; if (player.held) player.held.rotation.z = -0.9 * s; if (s > 0.5 && player.held) { const w = V3(); player.held.localToWorld(w.set(0.3, 0.25, 0)); const f = V3(Math.sin(player.rot), -0.6, Math.cos(player.rot)); FX.emit(w, 3, { dir: f, speed: 2.4, spread: 0.12, color: [0x6ec6ff, 0xa8dcff], size: 0.03, life: 0.6, grav: 9 }); } }
    else if (player.actK === 'plant') { r.body.position.y = -0.28 * s; r.armR.rotation.x = -0.9 * s; r.armL.rotation.x = -0.6 * s; r.legL.rotation.x = -0.6 * s; r.legR.rotation.x = -0.6 * s; }
    else if (player.actK === 'harvest') { r.armR.rotation.x = -2.2 * s; r.armL.rotation.x = -1.6 * s; }
    else if (player.actK === 'dig') { r.armR.rotation.x = -1.3 * s; r.armL.rotation.x = -1.3 * s; r.body.position.y = -0.15 * s; }
    else if (player.actK === 'cheer') { r.armR.rotation.x = -2.8 * s; r.armL.rotation.x = -2.8 * s; r.body.position.y = 0.3 * s; }
  }
}
function updateCamera(dt, time) {
  if (cam.title) {
    cam.ta += dt * 0.06;
    camera.position.set(Math.sin(cam.ta) * 22, 9 + Math.sin(cam.ta * 0.7) * 1.5, Math.cos(cam.ta) * 22);
    camera.lookAt(0, 1, 0); return;
  }
  if (keys.KeyQ) cam.yaw += dt * 1.8; if (keys.KeyR) cam.yaw -= dt * 1.8;
  cam.tgt.lerp(V3(player.pos.x, player.pos.y + 1.2, player.pos.z), Math.min(1, dt * 8));
  const cp = Math.cos(cam.pitch);
  const want = V3(cam.tgt.x + Math.sin(cam.yaw) * cp * cam.dist, cam.tgt.y + Math.sin(cam.pitch) * cam.dist, cam.tgt.z + Math.cos(cam.yaw) * cp * cam.dist);
  want.y = Math.max(want.y, groundHeight(want.x, want.z) + 0.6);
  camera.position.lerp(want, Math.min(1, dt * 10));
  camera.lookAt(cam.tgt);
}

// ================= PETS & EGGS =================
const petObjs = [], eggs = [];
function spawnPet(kind) {
  const m = makePet(kind); m.position.copy(player.pos).add(V3(rand(-1, 1), 0, rand(-1, 1))); scene.add(m);
  petObjs.push({ kind, m, pos: m.position, rot: 0, t: rand(0, 5), ab: kind === 'chicken' ? rand(30, 60) : rand(60, 100), wander: V3(), wt: 0 });
}
function spawnEgg(x, z) {
  const m = new THREE.Mesh(GC.egg || (GC.egg = new THREE.SphereGeometry(1, 12, 10)), PM(0xfff3dc, { roughness: 0.6 })); m.scale.set(0.08, 0.105, 0.08); m.position.set(x, 0.1, z); m.castShadow = true;
  const e = { m, x, z }; m.userData = { kind: 'egg', egg: e }; scene.add(m); pickables.push(m); eggs.push(e);
}
function collectEgg(e) {
  const i = eggs.indexOf(e); if (i < 0) return; eggs.splice(i, 1); scene.remove(e.m); pickables.splice(pickables.indexOf(e.m), 1);
  addCoins(20); gainXP(3); sfx('coin'); FX.emit(e.m.position, 14, { color: [0xffd54f, 0xffffff], size: 0.04, speed: 2.5 }); floatText(e.m.position.clone().add(V3(0, 0.4, 0)), '+20', '#ffd84a'); toast(t('egg'), 'gold'); saveSoon();
}
function updatePets(dt, time) {
  petObjs.forEach((p, i) => {
    p.t += dt;
    const ang = player.rot + Math.PI + (i - (petObjs.length - 1) / 2) * 0.7;
    const want = V3(player.pos.x + Math.sin(ang) * 1.7, 0, player.pos.z + Math.cos(ang) * 1.7);
    p.wt -= dt; if (p.wt <= 0) { p.wander.set(rand(-1.2, 1.2), 0, rand(-1.2, 1.2)); p.wt = rand(2, 5); }
    if (!player.moving) want.add(p.wander);
    const d = want.distanceTo(p.pos);
    if (d > 8) p.pos.copy(want);
    const moving = d > 0.35;
    if (moving) { const sp = d > 5 ? 7 : 3.6; const dir = want.clone().sub(p.pos).normalize(); p.pos.addScaledVector(dir, Math.min(d, sp * dt)); const ta = Math.atan2(dir.x, dir.z); let da = Math.atan2(Math.sin(ta - p.rot), Math.cos(ta - p.rot)); p.rot += da * Math.min(1, dt * 8); }
    resolveCollisions(p.pos); p.pos.y = groundHeight(p.pos.x, p.pos.z);
    p.m.rotation.y = p.rot;
    const body = p.m.userData.body, head = p.m.userData.head, tail = p.m.userData.tail;
    if (p.kind === 'rabbit') body.position.y = moving ? Math.abs(Math.sin(p.t * 9)) * 0.22 : 0;
    else if (p.kind === 'chicken') { body.position.y = moving ? Math.abs(Math.sin(p.t * 14)) * 0.05 : 0; head.rotation.x = moving ? 0 : Math.max(0, Math.sin(p.t * 3)) * 0.9; }
    else { body.position.y = moving ? Math.abs(Math.sin(p.t * 10)) * 0.04 : 0; if (tail) tail.rotation.z = Math.sin(p.t * (p.kind === 'dog' ? 14 : 3)) * 0.4; head.rotation.y = Math.sin(p.t * 0.7) * 0.4; }
    p.ab -= dt;
    if (p.ab <= 0) {
      if (p.kind === 'chicken') { p.ab = rand(55, 80); if (eggs.length < 4) { spawnEgg(p.pos.x + 0.2, p.pos.z + 0.2); sfx('cluck'); } }
      else if (p.kind === 'dog') { p.ab = rand(90, 130); const pool = PLANT_KEYS.filter(k => PLANTS[k].lvl <= state.level); const w = pool.map(k => 1 / Math.sqrt(PLANTS[k].cost)); let r = Math.random() * w.reduce((a, b) => a + b, 0), k = pool[0]; for (let j = 0; j < pool.length; j++) { r -= w[j]; if (r <= 0) { k = pool[j]; break; } } state.seeds[k] = (state.seeds[k] || 0) + 1; FX.emit(p.pos, 20, { color: [0x6b4a2e, 0x8a6a45], size: 0.05, speed: 2.5 }); sfx('bark'); toast(t('dogSeed', { t: pname(k) }), 'gold'); refreshHotbar(); saveSoon(); }
      else { p.ab = rand(40, 80); if (p.pos.distanceTo(player.pos) < 6) sfx(p.kind === 'cat' ? 'meow' : 'pop'); }
    }
  });
  for (const e of eggs.slice()) if (Math.hypot(e.x - player.pos.x, e.z - player.pos.z) < 0.9) collectEgg(e);
}

// ================= PLOT ACTIONS =================
let shovelPending = null;
function nearPlotTarget(plot) { return V3(plot.x, 0, plot.z); }
function plotAction(plot, idx) {
  if (!plot.unlocked) return;
  goTo(nearPlotTarget(plot), plot.plant && ['apple', 'mango', 'golden', 'grapes', 'corn', 'dragon'].includes(plot.plant.type) ? 1.9 : 1.6, () => usePlot(plot, idx));
}
function usePlot(plot, idx) {
  const pl = plot.plant;
  if (sel.kind === 'seed') {
    if (!pl) return plantSeed(plot, sel.id);
    if (pl.ripeIdx().length) return harvest(plot, idx);
    return showProgress(pl);
  }
  switch (sel.id) {
    case 'basket': if (pl && pl.ripeIdx().length) return harvest(plot, idx); if (!pl) { if (seedTotal()) { const k = PLANT_KEYS.find(k => state.seeds[k] > 0); selectSlot({ kind: 'seed', id: k }); return plantSeed(plot, k); } return toast(t('noSeeds'), 'warn'); } return showProgress(pl);
    case 'can': return waterPlot(plot);
    case 'fert': return fertPlot(plot);
    case 'shovel': return shovelPlot(plot);
    case 'sprinkler': return placeSprinklerAt(plot.x + (player.pos.x > plot.x ? 1.37 : -1.37), plot.z + (player.pos.z > plot.z ? 1.37 : -1.37));
  }
}
function showProgress(pl) { toast(t('growing', { t: pname(pl.type), s: t('st_' + stageOf(pl.g, pl.P)), p: Math.floor(pl.g * 100) })); }
function plantSeed(plot, k) {
  if (!state.seeds[k]) { toast(t('noSeeds'), 'warn'); return; }
  if (plot.plant) return;
  state.seeds[k]--; if (!state.seeds[k]) delete state.seeds[k];
  plot.plant = new Plant(plot, { t: k, g: 0 });
  playerAct('plant'); sfx('plant');
  FX.emit(V3(plot.x, SOIL_Y + 0.05, plot.z), 18, { color: [0x5a3a22, 0x7a5535, 0x4a2f1a], size: 0.045, speed: 1.8, jit: 0.3 });
  floatText(V3(plot.x, 1.2, plot.z), t('planted', { t: pname(k) }), '#d8ffb0');
  state.stats.planted++; state.stats.types[k] = 1; missionEvent('plant', 1, k); gainXP(1);
  if (!state.seeds[k]) { const nk = PLANT_KEYS.find(x => state.seeds[x] > 0); selectSlot(nk ? { kind: 'seed', id: nk } : { kind: 'tool', id: 'can' }); }
  refreshHotbar(); checkAch(); saveSoon();
}
function waterPlot(plot) {
  const lvl = state.tools.can, dur = [25, 40, 70][lvl];
  const targets = lvl >= 1 ? plots.filter(p => p.unlocked && Math.abs(p.r - plot.r) <= 1 && Math.abs(p.c - plot.c) <= 1) : [plot];
  targets.forEach(p => { p.water = Math.max(p.water, dur); FX.emit(V3(p.x, SOIL_Y + 0.6, p.z), 10, { color: [0x6ec6ff, 0xa8dcff], size: 0.035, speed: 1, life: 0.6, jit: 0.6 }); });
  playerAct('water'); sfx('water'); state.stats.watered++; missionEvent('water'); checkAch(); saveSoon();
  floatText(V3(plot.x, 1.3, plot.z), t('watered'), '#bfe6ff');
}
function fertPlot(plot) {
  if (state.fert <= 0) { toast(t('noFert'), 'warn'); sfx('error'); return; }
  if (!plot.plant) { toast(t('pickSeed')); return; }
  state.fert--; plot.fert = 60; playerAct('plant'); sfx('fert'); state.stats.ferts++; missionEvent('fert');
  FX.emit(V3(plot.x, SOIL_Y + 0.4, plot.z), 26, { color: [0xd4f7a0, 0xffffff, 0x9be15d], size: 0.035, speed: 1.6, grav: -1, life: 1.2, jit: 0.6 });
  floatText(V3(plot.x, 1.3, plot.z), t('fertilized'), '#d4f7a0'); refreshHotbar(); saveSoon();
}
function shovelPlot(plot) {
  if (!plot.plant) { toast(t('pickSeed')); return; }
  if (!shovelPending || shovelPending.plot !== plot || performance.now() - shovelPending.t > 3500) { shovelPending = { plot, t: performance.now() }; toast(t('shovelConfirm'), 'warn'); sfx('click'); return; }
  shovelPending = null;
  const type = plot.plant.type; plot.plant.dispose(); plot.plant = null;
  if (state.tools.shovel >= 1) { const r = Math.floor(PLANTS[type].cost / 2); if (r) { addCoins(r); floatText(V3(plot.x, 1, plot.z), '+' + r, '#ffd84a'); } }
  playerAct('dig'); sfx('dig'); FX.emit(V3(plot.x, SOIL_Y + 0.1, plot.z), 30, { color: [0x5a3a22, 0x7a5535, 0x3f8a2a], size: 0.06, speed: 3, jit: 0.4 });
  toast(t('removed')); saveSoon();
}
function placeSprinklerAt(x, z) {
  if (state.sprInv <= 0) { toast(t('noSprinkler'), 'warn'); sfx('error'); return; }
  if (sprinklers.length >= MAX_SPRINKLERS) { toast(t('sprinklerMax'), 'warn'); return; }
  if (Math.abs(x) > FENCE - 0.5 || Math.abs(z) > FENCE - 0.5) { toast(t('sprinklerInside'), 'warn'); return; }
  goTo(V3(x, 0, z), 1.2, () => {
    state.sprInv--; addSprinkler(x, z); playerAct('plant'); sfx('pop'); toast(t('sprinklerPlaced'), 'gold');
    FX.emit(V3(x, 0.5, z), 20, { color: [0x6ec6ff, 0xffffff], size: 0.04, speed: 2 });
    if (!state.sprInv) selectSlot({ kind: 'tool', id: 'can' }); refreshHotbar(); checkAch(); saveSoon();
  });
}
function harvest(plot, idx) {
  const pl = plot.plant; if (!pl) return;
  const ripe = pl.ripeIdx(); if (!ripe.length) { showProgress(pl); return; }
  const list = state.tools.basket >= 1 ? ripe : [ripe.includes(idx) ? idx : ripe[0]];
  let got = 0, rare = false;
  for (const i of list) {
    if (state.items.length >= basketCap()) { toast(t('basketFull'), 'warn'); sfx('error'); break; }
    const fd = pl.fruitsData[i], v = fruitValue(pl.type, fd);
    state.items.push({ t: pl.type, s: fd.s, m: fd.m || null, v });
    const F = pl.P.fruits[i], wp = V3(); F.o.getWorldPosition(wp);
    flyToPlayer(F.o, wp); fd.p = true; got++;
    FX.emit(wp, 10, { color: fd.m ? [0xfff59d, 0xffffff, 0xffd54f] : [0xffffff, 0xc5e1a5], size: 0.035, speed: 1.8 });
    floatText(wp.clone().add(V3(0, 0.3, 0)), '+1 ' + fname(pl.type), fd.m ? '#ffe066' : '#ffffff');
    state.stats.harvested++; state.stats.harvestType[pl.type] = (state.stats.harvestType[pl.type] || 0) + 1;
    missionEvent('harvest', 1, pl.type); missionEvent('any', 1);
    gainXP(Math.max(1, Math.ceil(v / 10)));
    if (fd.m) { rare = true; state.stats.mutations++; if (fd.m === 'rainbow') state.stats.rainbow++; missionEvent('mut'); }
    if (Math.random() < 0.02) seedDrop();
  }
  if (!got) return;
  playerAct('harvest'); sfx('harvest');
  if (rare) { setTimeout(() => sfx('rare'), 150); bigMsg(t('rareFruit'), ''); }
  if (pl.fruitsData.every(f => f.p)) { if (pl.def.regrow) pl.regrow(); else { pl.dispose(); plot.plant = null; } }
  refreshHUD(); checkAch(); saveSoon();
}
function seedDrop() {
  const pool = PLANT_KEYS.filter(k => ['rare', 'epic', 'legendary'].includes(PLANTS[k].rarity) && PLANTS[k].lvl <= state.level + 3);
  if (!pool.length) return; const k = pick(pool); state.seeds[k] = (state.seeds[k] || 0) + 1;
  setTimeout(() => { toast(t('seedDrop', { t: pname(k) }), 'gold'); sfx('rare'); }, 600); refreshHotbar();
}

// ================= ECONOMY =================
function addCoins(n) { state.coins += n; refreshHUD(); }
function spend(n) { if (state.coins < n) { toast(t('noMoney'), 'warn'); sfx('error'); return false; } state.coins -= n; refreshHUD(); sfx('coin'); return true; }
function gainXP(n) {
  state.xp += n; let up = false;
  while (state.xp >= xpNeed(state.level)) {
    state.xp -= xpNeed(state.level); state.level++; up = true;
    const L = state.level, newSeeds = PLANT_KEYS.filter(k => PLANTS[k].lvl === L);
    setTimeout(() => {
      sfx('levelup'); bigMsg(t('levelUp'), t('level') + ' ' + fmt(L)); playerAct('cheer');
      FX.emit(player.pos.clone().add(V3(0, 2, 0)), 70, { color: [0xff5d8f, 0xffd23f, 0x5ec8ff, 0x7ed957, 0xffffff], size: 0.06, speed: 4.5, life: 1.6, grav: 5 });
      newSeeds.forEach(k => { const rare = ['rare', 'epic', 'legendary', 'mythic'].includes(PLANTS[k].rarity); toast(t(rare ? 'rareUnlock' : 'unlockedSeed', { t: pname(k) }), 'gold'); if (rare) setTimeout(() => sfx('rare'), 900); });
      if (L === 5) setTimeout(() => bigMsg(t('pro'), ''), 2600);
    }, 300);
  }
  refreshHUD(); if (up) checkAch();
}
function sellItems(filter) {
  const keep = [], sold = []; state.items.forEach(it => (filter(it) ? sold : keep).push(it));
  if (!sold.length) return;
  const total = sold.reduce((a, b) => a + b.v, 0);
  state.items = keep; state.coins += total; state.stats.earned += total; state.stats.sold += sold.length;
  gainXP(Math.ceil(total / 5)); missionEvent('sell', total);
  sfx('coins'); coinBurst(); toast(t('sold', { n: fmt(total) }), 'gold');
  if (shops.market) FX.emit(shops.market.front.clone().add(V3(-1, 1.6, 0)), 30, { color: [0xffd54f, 0xffc107, 0xfff59d], size: 0.05, speed: 3 });
  if (sold.length >= 5 || total >= 300) bigMsg(t('goodJob'), '+' + fmt(total));
  refreshHUD(); checkAch(); saveSoon(); renderPanel();
}
function coinBurst() {
  const tgt = $('#coins').getBoundingClientRect();
  for (let i = 0; i < 10; i++) {
    const el = document.createElement('span'); el.className = 'coin'; el.style.cssText = `position:absolute;left:${innerWidth / 2 + rand(-60, 60)}px;top:${innerHeight / 2 + rand(-40, 40)}px;z-index:50;transition:transform .7s cubic-bezier(.5,-0.3,.7,1),opacity .7s;pointer-events:none`;
    $('#app').appendChild(el);
    const dx = tgt.left + 10 - parseFloat(el.style.left), dy = tgt.top + 6 - parseFloat(el.style.top);
    setTimeout(() => { el.style.transform = `translate(${dx}px,${dy}px) scale(.7)`; el.style.opacity = '0.3'; }, 20 + i * 45);
    setTimeout(() => el.remove(), 900 + i * 45);
  }
}
function buySeed(k, n) {
  const d = PLANTS[k]; if (state.level < d.lvl) { toast(t('needLevel', { n: d.lvl }), 'warn'); return; }
  if (!spend(d.cost * n)) return;
  state.seeds[k] = (state.seeds[k] || 0) + n; toast(t('bought', { t: pname(k) + ' ×' + n }));
  if (sel.kind !== 'seed' || !state.seeds[sel.id]) selectSlot({ kind: 'seed', id: k });
  refreshHotbar(); renderPanel(); saveSoon();
}
function buyUpgrade(id) {
  const lv = state.tools[id], next = UPGRADES[id][lv + 1]; if (!next) return;
  if (!spend(next.cost)) return; state.tools[id]++; sfx('rare'); toast(t('bought', { t: t('t_' + id) }), 'gold');
  player.heldKey = ''; updateHeld(); refreshHotbar(); refreshHUD(); renderPanel(); saveSoon();
}
function buyPet(k) {
  const d = PETS[k]; if (state.pets.includes(k)) return; if (state.level < d.lvl) { toast(t('needLevel', { n: d.lvl }), 'warn'); return; }
  if (!spend(d.cost)) return; state.pets.push(k); spawnPet(k); sfx('rare'); bigMsg(t('petBought', { t: LANG === 'ar' ? d.ar : d.en }), ''); renderPanel(); checkAch(); saveSoon();
}
function buyExpansion() {
  if (state.exp >= BATCHES.length) return; if (!spend(EXPANSION_PRICES[state.exp])) return;
  state.exp++; applyUnlocks(true); sfx('levelup'); bigMsg(t('expanded'), ''); renderPanel(); checkAch(); saveSoon();
}

// ================= EXPANSION =================
let saleSign = null, saleOutlines = [];
function applyUnlocks(anim) {
  const n = unlockedCount();
  plots.forEach((p, i) => {
    const u = i < n; if (u && !p.unlocked) { p.unlocked = true; p.group.visible = true; if (anim) { p.anim = 0; FX.emit(V3(p.x, 0.3, p.z), 24, { color: [0x8a6a45, 0x5a3a22, 0xc8a070], size: 0.06, speed: 2.5, jit: 0.8 }); } }
  });
  if (saleSign) { scene.remove(saleSign); pickables.splice(pickables.indexOf(saleSign), 1); saleSign = null; }
  saleOutlines.forEach(o => scene.remove(o)); saleOutlines = [];
  if (state.exp >= BATCHES.length) return;
  const batch = plots.slice(n, n + BATCHES[state.exp]);
  const om = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false });
  batch.forEach(p => { const o = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.62, 4, 1), om); o.rotation.x = -Math.PI / 2; o.rotation.z = Math.PI / 4; o.position.set(p.x, 0.04, p.z); scene.add(o); saleOutlines.push(o); });
  const cx = batch.reduce((a, p) => a + p.x, 0) / batch.length, cz = batch.reduce((a, p) => a + p.z, 0) / batch.length;
  const b = batch.reduce((best, p) => Math.hypot(p.x - cx, p.z - cz) < Math.hypot(best.x - cx, best.z - cz) ? p : best, batch[0]);
  const g = new THREE.Group(); g.position.set(b.x, 0, b.z);
  const wood = MAT.wood; box(0.12, 1.6, 0.12, wood, 0, 0.8, 0, g);
  const tex = textTex([LANG === 'ar' ? 'أرض للبيع' : 'For sale', '● ' + EXPANSION_PRICES[state.exp]], { w: 384, h: 256, bg: '#f7e2b5', fg: '#5e3a17', border: '#8b5a2b', sizes: [70, 76] });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.85, 0.06), [wood, wood, wood, wood, std(0xffffff, { map: tex }), std(0xffffff, { map: tex })]); sign.position.y = 1.55; g.add(sign);
  g.rotation.y = 0; shadowAll(g); g.traverse(m => { if (m.isMesh) m.userData = { kind: 'sign' }; });
  scene.add(g); pickables.push(g); saleSign = g;
}

// ================= MISSIONS & ACHIEVEMENTS =================
function newMission() {
  const L = state.level, unlocked = PLANT_KEYS.filter(k => PLANTS[k].lvl <= L);
  const kinds = ['plant', 'harvest', 'sell', 'water', 'any']; if (L >= 2) kinds.push('fert'); if (L >= 4) kinds.push('mut');
  const have = state.missions.map(m => m.k); let k = pick(kinds.filter(x => !have.includes(x))) || 'any';
  const m = { k, p: 0, done: false };
  if (k === 'plant') { m.n = randi(3, 5) + Math.floor(L / 2); m.r = 20 + L * 10; }
  if (k === 'harvest') { m.t = pick(unlocked.slice(-3)); m.n = randi(3, 6); m.r = Math.round(PLANTS[m.t].sell * 0.4 + 20); }
  if (k === 'sell') { m.n = Math.round((60 + L * L * 40) / 10) * 10; m.r = Math.round(m.n * 0.2 + 10); }
  if (k === 'water') { m.n = randi(5, 9); m.r = 25 + L * 8; }
  if (k === 'any') { m.n = randi(8, 14) + L * 2; m.r = 30 + L * 12; }
  if (k === 'fert') { m.n = randi(2, 3); m.r = 40 + L * 10; }
  if (k === 'mut') { m.n = 1; m.r = 150 + L * 30; }
  return m;
}
function ensureMissions() { while (state.missions.length < 3) state.missions.push(newMission()); }
function missionText(m) {
  if (m.k === 'harvest') return t('m_harvest', { n: m.n, t: pname(m.t) });
  return t('m_' + m.k, { n: fmt(m.n) });
}
function missionEvent(k, amt = 1, type) {
  let changed = false;
  state.missions.forEach((m, i) => {
    if (m.done || m.k !== k || (m.t && m.t !== type)) return;
    m.p = Math.min(m.n, m.p + amt); changed = true;
    if (m.p >= m.n) {
      m.done = true; state.coins += m.r; refreshHUD();
      setTimeout(() => { toast(t('missionDone', { n: m.r }), 'gold'); bigMsg(t('goodJob'), missionText(m)); sfx('coins'); gainXP(Math.ceil(m.r / 3)); }, 400);
      setTimeout(() => { const j = state.missions.indexOf(m); if (j >= 0) state.missions.splice(j, 1, newMission()); updateBadges(); renderPanel(); saveSoon(); }, 2500);
    }
  });
  if (changed) { updateBadges(); if (ui.panel && ui.panel.kind === 'missions') renderPanel(); }
}
const ACH = [
  { id: 'first_plant', ar: 'أول بذرة', en: 'First seed', dar: 'ازرع أول بذرة', den: 'Plant your first seed', test: s => s.stats.planted >= 1 },
  { id: 'first_harvest', ar: 'أول حصاد', en: 'First harvest', dar: 'اقطف أول ثمرة', den: 'Pick your first fruit', test: s => s.stats.harvested >= 1 },
  { id: 'h50', ar: 'جامع الثمار', en: 'Fruit collector', dar: 'احصد 50 ثمرة', den: 'Harvest 50 fruits', test: s => s.stats.harvested >= 50 },
  { id: 'h300', ar: 'سيد الحصاد', en: 'Harvest master', dar: 'احصد 300 ثمرة', den: 'Harvest 300 fruits', test: s => s.stats.harvested >= 300 },
  { id: 'c1k', ar: 'ألف عملة', en: 'A thousand coins', dar: 'اكسب 1000 عملة من البيع', den: 'Earn 1,000 coins by selling', test: s => s.stats.earned >= 1000 },
  { id: 'c10k', ar: 'تاجر ماهر', en: 'Master trader', dar: 'اكسب 10000 عملة من البيع', den: 'Earn 10,000 coins by selling', test: s => s.stats.earned >= 10000 },
  { id: 'mut', ar: 'اكتشاف نادر', en: 'Rare find', dar: 'احصل على ثمرة نادرة', den: 'Get a mutated fruit', test: s => s.stats.mutations >= 1 },
  { id: 'rainbow', ar: 'صائد قوس قزح', en: 'Rainbow hunter', dar: 'احصد ثمرة قوس قزح', den: 'Harvest a rainbow fruit', test: s => s.stats.rainbow >= 1 },
  { id: 'all', ar: 'مستكشف البذور', en: 'Seed explorer', dar: 'ازرع كل أنواع النباتات', den: 'Plant every kind of plant', test: s => PLANT_KEYS.every(k => s.stats.types[k]) },
  { id: 'golden', ar: 'الحصاد الذهبي', en: 'Golden harvest', dar: 'احصد تفاحة ذهبية', den: 'Harvest a golden apple', test: s => (s.stats.harvestType.golden || 0) >= 1 },
  { id: 'lvl5', ar: 'مزارع محترف', en: 'Pro farmer', dar: 'صل إلى المستوى 5', den: 'Reach level 5', test: s => s.level >= 5 },
  { id: 'lvl10', ar: 'أسطورة المزرعة', en: 'Farm legend', dar: 'صل إلى المستوى 10', den: 'Reach level 10', test: s => s.level >= 10 },
  { id: 'land', ar: 'مالك الأرض', en: 'Landowner', dar: 'افتح كل أحواض الحديقة', den: 'Unlock every garden bed', test: s => s.exp >= BATCHES.length },
  { id: 'pets', ar: 'صديق الحيوانات', en: 'Animal friend', dar: 'اقتنِ كل الحيوانات الأليفة', den: 'Own every pet', test: s => s.pets.length >= 4 },
  { id: 'spr', ar: 'سقاية ذكية', en: 'Smart watering', dar: 'ضع رشاشاً آلياً', den: 'Place a sprinkler', test: () => sprinklers.length >= 1 },
  { id: 'w100', ar: 'ساقي الحديقة', en: 'Garden waterer', dar: 'اسقِ النباتات 100 مرة', den: 'Water plants 100 times', test: s => s.stats.watered >= 100 },
];
function checkAch() {
  ACH.forEach(a => { if (!state.ach[a.id] && a.test(state)) { state.ach[a.id] = todayStr(); setTimeout(() => { toast(t('achUnlocked', { t: LANG === 'ar' ? a.ar : a.en }), 'gold'); sfx('rare'); }, 1200); } });
}
const DAILY = [{ c: 50 }, { c: 30, seeds: { carrot: 5 } }, { c: 100 }, { c: 50, fert: 3 }, { c: 150, seeds: { strawberry: 3 } }, { c: 200, spr: 1 }, { c: 300, seeds: { grapes: 1 } }];
function dailyAvailable() { return state.daily.last !== todayStr(); }
function claimDaily() {
  if (!dailyAvailable()) return;
  const y = new Date(); y.setDate(y.getDate() - 1);
  state.daily.streak = state.daily.last === todayStr(y) ? (state.daily.streak % 7) + 1 : 1; state.daily.last = todayStr();
  const r = DAILY[state.daily.streak - 1];
  state.coins += r.c; if (r.fert) state.fert += r.fert; if (r.spr) state.sprInv += r.spr; if (r.seeds) for (const k in r.seeds) state.seeds[k] = (state.seeds[k] || 0) + r.seeds[k];
  sfx('coins'); coinBurst(); bigMsg(t('dailyGot'), '+' + r.c); refreshHUD(); refreshHotbar(); updateBadges(); renderPanel(); saveSoon();
}
function dailyLabel(r) {
  const parts = [`${r.c}`]; if (r.seeds) for (const k in r.seeds) parts.push(`${r.seeds[k]} ${pname(k)}`); if (r.fert) parts.push(`${r.fert} ${t('t_fert')}`); if (r.spr) parts.push(t('t_sprinkler')); return parts.join(' + ');
}

// ================= PLANT UPDATE & LABELS =================
const WET = new THREE.Color(0x6f6058);
let msgCool = { grown: 0, ripe: 0 };
function updatePlants(dt, time) {
  const base = 1 + WEATHER.sunnyK * 0.25 + (state.pets.includes('rabbit') ? 0.15 : 0);
  const wBoost = [0.5, 0.65, 0.9][state.tools.can];
  msgCool.grown -= dt; msgCool.ripe -= dt;
  for (const plot of plots) {
    if (!plot.unlocked) continue;
    if (plot.anim !== undefined && plot.anim < 1) { plot.anim = Math.min(1, plot.anim + dt * 1.6); plot.group.scale.set(1, smooth(plot.anim), 1); plot.group.position.y = (1 - plot.anim) * -0.2; }
    if (WEATHER.rainK > 0.4) plot.water = Math.max(plot.water, 4);
    plot.water = Math.max(0, plot.water - dt); plot.fert = Math.max(0, plot.fert - dt);
    const wt = plot.water > 0 ? 1 : 0; plot.wet = lerp(plot.wet, wt, Math.min(1, dt * 2));
    plot.soilMat.color.copy(WHITE).lerp(WET, plot.wet);
    const pl = plot.plant; if (!pl) continue;
    if (pl.g < 1) {
      const mult = base + (plot.water > 0 ? wBoost : 0) + (plot.fert > 0 ? 1 : 0);
      pl.g = Math.min(1, pl.g + dt * mult / pl.def.time);
      if (plot.fert > 0 && Math.random() < dt * 3) FX.emit(V3(plot.x + rand(-0.8, 0.8), SOIL_Y + 0.1, plot.z + rand(-0.8, 0.8)), 1, { color: 0xb9f27a, size: 0.025, speed: 0.6, grav: -1.2, life: 1.2 });
    }
    const st = stageOf(pl.g, pl.P);
    if (st !== pl.stage) {
      pl.stage = st; const near = player.pos.distanceTo(V3(plot.x, 0, plot.z)) < 14;
      if (st === 'grown' && near && msgCool.grown <= 0) { toast(t('grown')); msgCool.grown = 10; }
      if (st === 'ripe') {
        pl.fruitsData.forEach(fd => { if (!fd.m && !fd.p) { if (WEATHER.rainbowK > 0.5 && Math.random() < 0.05) fd.m = 'rainbow'; else if (WEATHER.sunnyK > 0.5 && Math.random() < 0.04) fd.m = 'golden'; } });
        FX.emit(V3(plot.x, 1.2, plot.z), 16, { color: [0xfff59d, 0xffffff], size: 0.04, speed: 1.5, grav: 1 });
        if (near) { sfx('ripe'); if (msgCool.ripe <= 0) { bigMsg(t('harvestTime'), pname(pl.type)); msgCool.ripe = 12; } }
      }
    }
    pl.apply(time);
  }
}
const PH = { carrot: 0.7, tomato: 1.45, strawberry: 0.55, cucumber: 1.85, corn: 2.6, watermelon: 0.7, grapes: 2.2, apple: 2.8, mango: 2.9, dragon: 2.1, golden: 2.8 };
const labelEls = new Map(); let nameTag;
function updateLabels() {
  const vp = V3();
  for (const plot of plots) {
    let L = labelEls.get(plot);
    const pl = plot.plant;
    if (!pl) { if (L) L.el.hidden = true; continue; }
    if (!L) { const el = document.createElement('div'); el.className = 'plabel'; el.innerHTML = '<div class="ready"></div><div class="nm"></div><div class="bar"><i></i></div><div class="icons"><span class="ic-water"></span><span class="ic-fert"></span></div>'; $('#labels').appendChild(el); L = { el, rd: el.children[0], nm: el.children[1], bar: el.children[2], fill: el.children[2].firstChild, ic: el.children[3], w: el.children[3].children[0], f: el.children[3].children[1], key: '' }; labelEls.set(plot, L); }
    const h = PH[pl.type] * VIS[pl.type] * clamp(pl.g * 1.7, 0.25, 1) + SOIL_Y + 0.35;
    vp.set(plot.x, h, plot.z);
    const d = camera.position.distanceTo(vp); vp.project(camera);
    if (vp.z > 1 || d > 26 || Math.abs(vp.x) > 1.1 || Math.abs(vp.y) > 1.1 || cam.title) { L.el.hidden = true; continue; }
    L.el.hidden = false;
    const x = (vp.x * 0.5 + 0.5) * innerWidth, y = (-vp.y * 0.5 + 0.5) * innerHeight, sc = clamp(14 / d, 0.65, 1.15);
    L.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%) scale(${sc})`;
    const ripe = pl.ripeIdx().length;
    const key = ripe ? 'r' + ripe + LANG : 'g' + Math.floor(pl.g * 100) + (plot.water > 0 ? 'w' : '') + (plot.fert > 0 ? 'f' : '') + LANG;
    if (key !== L.key) {
      L.key = key;
      L.rd.hidden = !ripe; L.bar.hidden = !!ripe; L.nm.hidden = !!ripe; L.ic.hidden = !!ripe || (!(plot.water > 0) && !(plot.fert > 0));
      if (ripe) L.rd.textContent = t('ready') + ' ×' + ripe;
      else { L.nm.textContent = pname(pl.type) + ' ' + Math.floor(pl.g * 100) + '%'; L.fill.style.width = (pl.g * 100) + '%'; L.fill.className = plot.water > 0 || plot.fert > 0 ? 'boost' : ''; L.w.hidden = !(plot.water > 0); L.f.hidden = !(plot.fert > 0); }
    }
  }
  if (!nameTag) { nameTag = document.createElement('div'); nameTag.className = 'nametag'; $('#labels').appendChild(nameTag); }
  nameTag.textContent = LANG === 'ar' ? 'هاشم' : 'Hashim';
  vp.set(player.pos.x, player.pos.y + 2.45, player.pos.z); vp.project(camera);
  nameTag.hidden = cam.title || vp.z > 1;
  nameTag.style.transform = `translate(${(vp.x * 0.5 + 0.5) * innerWidth}px,${(-vp.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-100%)`;
}

// ================= GUIDE ARROW =================
let guide, guideT = 0, guideStep = null;
function buildGuide() {
  guide = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffa000, emissiveIntensity: 0.6, roughness: 0.4 });
  const c = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.55, 16), m); c.rotation.x = Math.PI; guide.add(c);
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.45, 12), m); s.position.y = 0.48; guide.add(s);
  guide.traverse(o => o.raycast = () => { }); guide.visible = false; scene.add(guide);
}
function computeGuide() {
  if (state.level >= 4 && state.stats.sold > 0) return null;
  const anyPlant = plots.some(p => p.plant), ripePlot = plots.find(p => p.plant && p.plant.ripeIdx().length);
  const empty = plots.find(p => p.unlocked && !p.plant);
  if (state.items.length >= basketCap()) return { k: 'tut5', pos: shops.market.front, h: 4 };
  if (!anyPlant && !seedTotal() && !state.items.length) return { k: 'tut1', pos: shops.seed.front, h: 4 };
  if (seedTotal() && !anyPlant && empty) return { k: 'tut2', pos: V3(empty.x, 0, empty.z), h: 1.6 };
  if (ripePlot) return { k: 'tut4', pos: V3(ripePlot.x, 0, ripePlot.z), h: PH[ripePlot.plant.type] * VIS[ripePlot.plant.type] + 0.8 };
  if (state.items.length >= 3) return { k: 'tut5', pos: shops.market.front, h: 4 };
  if (anyPlant && state.stats.watered < 2) { const p = plots.find(p => p.plant && p.water <= 0); if (p) return { k: 'tut3', pos: V3(p.x, 0, p.z), h: 1.6 }; }
  if (!anyPlant && !seedTotal() && state.items.length) return { k: 'tut5', pos: shops.market.front, h: 4 };
  return null;
}
function updateGuide(dt, time) {
  guideT -= dt; if (guideT <= 0) { guideT = 0.4; guideStep = cam.title ? null : computeGuide(); const h = $('#hint'); if (guideStep) { h.hidden = false; h.textContent = t(guideStep.k); } else h.hidden = true; }
  guide.visible = !!guideStep;
  if (guideStep) { guide.position.set(guideStep.pos.x, guideStep.h + Math.sin(time * 4) * 0.2 + 0.4, guideStep.pos.z); guide.rotation.y = time * 2; }
}

// ================= INPUT =================
const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();
function visibleChain(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }
function pickAt(cx, cy, list = pickables) {
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(list, true);
  for (const h of hits) { if (!visibleChain(h.object)) continue; if (h.object.userData && h.object.userData.kind) return h; }
  return null;
}
function handleTap(cx, cy) {
  if (cam.title || panelOpen()) return;
  const h = pickAt(cx, cy); if (!h) return;
  const ud = h.object.userData;
  if (ud.kind === 'shop') return goShop(ud.shop);
  if (ud.kind === 'sign') { sfx('click'); return openPanel('shop', 'land', true); }
  if (ud.kind === 'egg') return goTo(V3(ud.egg.x, 0, ud.egg.z), 0.6, () => collectEgg(ud.egg));
  if (ud.kind === 'fruit') {
    const pl = ud.plot.plant;
    if (sel.id !== 'shovel' && sel.id !== 'can' && sel.id !== 'fert' && pl && pl.g >= 1 && !pl.fruitsData[ud.idx].p) return goTo(nearPlotTarget(ud.plot), ['apple', 'mango', 'golden', 'grapes', 'corn', 'dragon'].includes(pl.type) ? 1.9 : 1.6, () => harvest(ud.plot, ud.idx));
    return plotAction(ud.plot, ud.idx);
  }
  if (ud.kind === 'plant' || ud.kind === 'plot') return plotAction(ud.plot);
  if (ud.kind === 'ground') {
    const p = h.point; FX.emit(V3(p.x, p.y + 0.05, p.z), 6, { color: 0xffffff, size: 0.03, speed: 1, life: 0.4 });
    if (sel.id === 'sprinkler' && sel.kind === 'tool') return placeSprinklerAt(p.x, p.z);
    return goTo(V3(p.x, 0, p.z), 0.3, null);
  }
}
function interact() {
  if (cam.title || panelOpen()) return;
  for (const id of ['seed', 'market']) if (player.pos.distanceTo(shops[id].front) < 3.2) return openPanel(id === 'seed' ? 'shop' : 'market');
  const egg = eggs.find(e => Math.hypot(e.x - player.pos.x, e.z - player.pos.z) < 1.6); if (egg) return collectEgg(egg);
  const fwd = V3(Math.sin(player.rot), 0, Math.cos(player.rot));
  let best = null, bs = 1e9;
  for (const p of plots) { if (!p.unlocked) continue; const d = V3(p.x - player.pos.x, 0, p.z - player.pos.z); const dist = d.length(); if (dist > 2.9) continue; const score = dist - d.normalize().dot(fwd) * 0.9; if (score < bs) { bs = score; best = p; } }
  if (best) { player.rot = Math.atan2(best.x - player.pos.x, best.z - player.pos.z); usePlot(best); }
  else if (sel.id === 'sprinkler' && sel.kind === 'tool') placeSprinklerAt(player.pos.x + fwd.x, player.pos.z + fwd.z);
}
function goShop(id) {
  const s = shops[id]; goTo(s.front, 0.8, () => { player.rot = Math.atan2(s.group.position.x - player.pos.x, s.group.position.z - player.pos.z); openPanel(id === 'seed' ? 'shop' : 'market'); });
}
let hoverT = 0, hoverXY = null;
function setupInput() {
  const cv = renderer.domElement, ptrs = new Map(); let pinch = null, pinched = false;
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => {
    Sound.init(); cv.focus({ preventScroll: true });
    try { cv.setPointerCapture(e.pointerId); } catch (_) { }
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, t: performance.now() });
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.dist }; pinched = true; }
  });
  cv.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId);
    if (!p) { hoverXY = [e.clientX, e.clientY]; return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 9) p.moved = true;
    if (ptrs.size >= 2 && pinch) { const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); cam.dist = clamp(pinch.z * pinch.d / Math.max(d, 1), 4, 24); }
    else if (p.moved && !cam.title) { cam.yaw -= dx * 0.0065; cam.pitch = clamp(cam.pitch + dy * 0.0045, 0.12, 1.35); }
  });
  const up = e => {
    const p = ptrs.get(e.pointerId); if (!p) return; ptrs.delete(e.pointerId);
    if (!p.moved && !pinched && performance.now() - p.t < 700) handleTap(e.clientX, e.clientY);
    if (ptrs.size < 2) pinch = null; if (ptrs.size === 0) pinched = false;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); pinch = null; if (!ptrs.size) pinched = false; });
  cv.addEventListener('wheel', e => { e.preventDefault(); cam.dist = clamp(cam.dist * (1 + Math.sign(e.deltaY) * 0.1), 4, 24); }, { passive: false });
  addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'INPUT') return;
    keys[e.code] = true;
    if (e.code === 'Escape') closePanel();
    if (panelOpen()) return;
    if (['Space', 'KeyE', 'Enter'].includes(e.code) && !cam.title) { e.preventDefault(); interact(); }
    if (/^Digit[1-9]$/.test(e.code)) { const i = +e.code.slice(5) - 1; const s = slotList()[i]; if (s) selectSlot(s); }
    if (e.code.startsWith('Arrow')) e.preventDefault();
  });
  addEventListener('keyup', e => { keys[e.code] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  // joystick
  const jz = $('#joy'), kn = $('#joyKnob'); let jid = null, jc = null;
  jz.addEventListener('pointerdown', e => { e.stopPropagation(); Sound.init(); jid = e.pointerId; try { jz.setPointerCapture(e.pointerId); } catch (_) { } const r = jz.getBoundingClientRect(); jc = [r.left + r.width / 2, r.top + r.height / 2]; joy.active = true; moveJ(e); });
  const moveJ = e => { if (e.pointerId !== jid) return; let dx = e.clientX - jc[0], dy = e.clientY - jc[1]; const R = 50, d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; } kn.style.transform = `translate(${dx}px,${dy}px)`; joy.x = dx / R; joy.y = -dy / R; };
  jz.addEventListener('pointermove', moveJ);
  const endJ = e => { if (e.pointerId !== jid) return; jid = null; joy.active = false; joy.x = joy.y = 0; kn.style.transform = ''; };
  jz.addEventListener('pointerup', endJ); jz.addEventListener('pointercancel', endJ);
  $('#actBtn').addEventListener('click', () => { Sound.init(); interact(); });
  $('#zin').addEventListener('click', () => cam.dist = clamp(cam.dist * 0.85, 4, 24));
  $('#zout').addEventListener('click', () => cam.dist = clamp(cam.dist * 1.18, 4, 24));
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
  addEventListener('pagehide', saveNow);
}
function updateHover(dt) {
  hoverT -= dt; const hl = MAT.hl;
  if (IS_TOUCH || cam.title || panelOpen() || !hoverXY) { hl.visible = false; return; }
  if (hoverT > 0) return; hoverT = 0.08;
  const h = pickAt(hoverXY[0], hoverXY[1]);
  const plot = h && h.object.userData.plot;
  renderer.domElement.style.cursor = h && h.object.userData.kind && h.object.userData.kind !== 'ground' ? 'pointer' : 'default';
  if (plot && plot.unlocked) { hl.visible = true; hl.position.set(plot.x, SOIL_Y + 0.08, plot.z); const ok = (sel.kind === 'seed' && !plot.plant) || (plot.plant && plot.plant.ripeIdx().length) || sel.id === 'can' || (sel.id === 'fert' && plot.plant) || (sel.id === 'shovel' && plot.plant); hl.material.color.setHex(ok ? 0x9cff6a : 0xffe14d); }
  else hl.visible = false;
}

// ================= THUMBNAILS =================
const THUMB = {};
function makeThumbs() {
  let r;
  try { r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (e) { return; }
  r.setSize(128, 128); r.setPixelRatio(1); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.setClearColor(0x000000, 0);
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x6a7a5a, 1.6)); const dl = new THREE.DirectionalLight(0xffffff, 2.4); dl.position.set(2, 3, 4); sc.add(dl);
  const cm = new THREE.PerspectiveCamera(30, 1, 0.01, 50);
  const shot = (obj, key, dir = V3(0.35, 0.45, 1), center, radius) => {
    sc.add(obj); obj.updateMatrixWorld(true);
    if (!center) { const b = new THREE.Box3().setFromObject(obj), s = new THREE.Sphere(); b.getBoundingSphere(s); center = s.center; radius = s.radius; }
    cm.position.copy(center).addScaledVector(dir.normalize(), radius / Math.sin(THREE.MathUtils.degToRad(15)) * 1.05); cm.lookAt(center);
    r.render(sc, cm); THUMB[key] = r.domElement.toDataURL(); sc.remove(obj);
  };
  PLANT_KEYS.forEach(k => {
    const P = BUILD[k](), F = P.fruits[0]; const o = F.o; o.parent.remove(o); o.position.set(0, 0, 0); o.rotation.set(0, 0.5, k === 'corn' ? 0.3 : 0); o.scale.copy(F.s);
    F.mat.color.copy(RIPE[k]); if (k === 'golden') { F.mat.metalness = 0.85; F.mat.roughness = 0.25; } if (F.mat2) F.mat2.color.setHex(0xffffff);
    o.traverse(m => m.visible = true);
    if (k === 'grapes') { const g = new THREE.Group(); g.add(o); shot(g, k, V3(0.3, 0.3, 1), V3(0, -0.2, 0), 0.2); }
    else { const g = new THREE.Group(); g.add(o); shot(g, k); }
  });
  [['can', 0], ['can', 1], ['can', 2], ['shovel', 0], ['shovel', 1], ['basket', 0], ['basket', 1], ['basket', 2], ['fert', 0], ['sprinkler', 0], ['pouch', 0]].forEach(([id, l]) => { const m = makeTool(id, l); if (id === 'shovel') m.rotation.z = -0.6; shot(m, id + l, V3(0.4, 0.35, 1)); });
  Object.keys(PETS).forEach(k => { const m = makePet(k); m.rotation.y = 0.6; shot(m, 'pet_' + k, V3(0.2, 0.25, 1)); });
  const land = new THREE.Group(); const soil = new THREE.Mesh(new THREE.BoxGeometry(1, 0.2, 1), std(0xffffff, { map: TEX.soil })); land.add(soil); const sp = makeTool('shovel', 0); sp.position.set(0.3, 0.1, 0); sp.rotation.z = -0.3; sp.scale.setScalar(0.8); land.add(sp); shot(land, 'land', V3(0.5, 0.7, 1));
  r.dispose(); try { r.forceContextLoss(); } catch (e) { }
}
const thumb = k => THUMB[k] || '';

// ================= UI =================
const ICON = {
  basket: '<svg viewBox="0 0 24 24"><path d="M4 10h16l-2 10H6z" fill="#c9893f" stroke="#6b4320" stroke-width="1.5" stroke-linejoin="round"/><path d="M7 10l3-6M17 10l-3-6" stroke="#6b4320" stroke-width="1.8" stroke-linecap="round"/><path d="M8 13v5M12 13v5M16 13v5" stroke="#8a5a2b" stroke-width="1.2"/></svg>',
  missions: '<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2" fill="#fff3c4" stroke="#8b5a2b" stroke-width="1.6"/><path d="M8 8h8M8 12h8M8 16h5" stroke="#3c9d3a" stroke-width="1.8" stroke-linecap="round"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2" fill="#fff" stroke="#5e3a17" stroke-width="1.6"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.2 5.2l2.1 2.1M16.7 16.7l2.1 2.1M5.2 18.8l2.1-2.1M16.7 7.3l2.1-2.1" stroke="#5e3a17" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="12" r="6.3" fill="none" stroke="#5e3a17" stroke-width="2"/></svg>',
  shop: '<svg viewBox="0 0 24 24"><path d="M3 9l2-5h14l2 5z" fill="#fff" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/><path d="M5 9v11h14V9" fill="none" stroke="#fff" stroke-width="2"/><path d="M12 20v-5c0-2 3-3 3-6-2 0-3 1-3 3 0-2-1-3-3-3 0 3 3 4 3 6" fill="#fff"/></svg>',
  market: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="7.5" fill="#ffd84a" stroke="#fff" stroke-width="2"/><path d="M12 9v8M9.5 11c0-1 1-1.6 2.5-1.6s2.5.6 2.5 1.5-1 1.3-2.5 1.6-2.5.7-2.5 1.6 1 1.5 2.5 1.5 2.5-.6 2.5-1.6" stroke="#8a5a00" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>',
  sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5" fill="#ffcb2e"/><g stroke="#ffb000" stroke-width="2" stroke-linecap="round"><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></g></svg>',
  hot: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6" fill="#ff9f1c"/><g stroke="#ff6b00" stroke-width="2.2" stroke-linecap="round"><path d="M12 1.5v3.5M12 19v3.5M1.5 12H5M19 12h3.5M4.6 4.6l2.4 2.4M17 17l2.4 2.4M4.6 19.4L7 17M17 7l2.4-2.4"/></g></svg>',
  rain: '<svg viewBox="0 0 24 24"><path d="M7 14a4 4 0 010-8 5 5 0 019.6 1.5A3.3 3.3 0 0117 14z" fill="#b0bec5"/><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3" stroke="#2f86de" stroke-width="2" stroke-linecap="round"/></svg>',
  storm: '<svg viewBox="0 0 24 24"><path d="M7 13a4 4 0 010-8 5 5 0 019.6 1.5A3.3 3.3 0 0117 13z" fill="#78909c"/><path d="M12 12l-3 5h3l-2 5 5-7h-3l2-3z" fill="#ffd600"/></svg>',
  rainbow: '<svg viewBox="0 0 24 24"><path d="M3 18a9 9 0 0118 0" fill="none" stroke="#ff3b30" stroke-width="2"/><path d="M5.5 18a6.5 6.5 0 0113 0" fill="none" stroke="#ffcc00" stroke-width="2"/><path d="M8 18a4 4 0 018 0" fill="none" stroke="#34aadc" stroke-width="2"/></svg>',
  moon: '<svg viewBox="0 0 24 24"><path d="M15 3a8.5 8.5 0 100 18 7 7 0 010-18z" fill="#fff3b0" stroke="#e0c060" stroke-width="1"/></svg>',
};
const ui = { panel: null };
const panelOpen = () => !!ui.panel;
function toast(text, cls = '') {
  const box_ = $('#toasts'); if (!box_) return;
  while (box_.children.length > 3) box_.firstChild.remove();
  const el = document.createElement('div'); el.className = 'toast ' + cls; el.textContent = text; box_.appendChild(el);
  setTimeout(() => el.classList.add('out'), 2600); setTimeout(() => el.remove(), 3000);
}
const bigQ = []; let bigBusy = false;
function bigMsg(text, sub) { bigQ.push([text, sub]); if (!bigBusy) nextBig(); }
function nextBig() {
  const m = bigQ.shift(); if (!m) { bigBusy = false; return; } bigBusy = true;
  const el = document.createElement('div'); el.className = 'big'; el.textContent = m[0]; if (m[1]) { const s = document.createElement('small'); s.textContent = m[1]; el.appendChild(s); }
  const host = $('#bigmsg'); host.innerHTML = ''; host.appendChild(el);
  setTimeout(() => el.classList.add('out'), 1800); setTimeout(() => { el.remove(); nextBig(); }, 2300);
}
function lvlName() { const n = STR[LANG].lvlNames; return n[Math.min(n.length - 1, Math.floor((state.level - 1) / 2))]; }
function updateEnvPill() {
  const el = $('#env'); if (!el) return;
  const day = ENV.dayK > 0.35; let ic, tx;
  if (WEATHER.cur === 'storm') { ic = ICON.storm; tx = t('w_storm'); }
  else if (WEATHER.cur === 'rain') { ic = ICON.rain; tx = t('w_rain'); }
  else if (WEATHER.rainbowT > 0) { ic = ICON.rainbow; tx = t('w_rainbow'); }
  else if (WEATHER.cur === 'sunny') { ic = ICON.hot; tx = t('w_sunny'); }
  else if (!day) { ic = ICON.moon; tx = t('night'); }
  else { ic = ICON.sun; tx = t('w_clear'); }
  const k = ic + tx; if (el.dataset.k === k) return; el.dataset.k = k;
  el.innerHTML = ic + '<span class="t">' + tx + '</span>';
}
function refreshHUD() {
  $('#coins').textContent = fmt(state.coins);
  $('#lvl').textContent = fmt(state.level);
  $('#lvlname').textContent = lvlName() + ' · ' + fmt(state.xp) + '/' + fmt(xpNeed(state.level));
  $('#xpfill').style.width = (state.xp / xpNeed(state.level) * 100) + '%';
  updateBadges();
}
function updateBadges() {
  const b1 = $('#btnBasket .badge'); if (b1) { b1.hidden = !state.items.length; b1.textContent = state.items.length; }
  const b2 = $('#btnMissions .badge'); if (b2) { const n = dailyAvailable() ? 1 : 0; b2.hidden = !n; b2.textContent = '!'; }
}
function slotList() {
  const s = [{ kind: 'tool', id: 'basket' }, { kind: 'tool', id: 'can' }, { kind: 'tool', id: 'shovel' }, { kind: 'tool', id: 'fert' }, { kind: 'tool', id: 'sprinkler' }];
  PLANT_KEYS.forEach(k => { if (state.seeds[k] > 0) s.push({ kind: 'seed', id: k }); });
  return s;
}
function selectSlot(s) { if (!s) return; sel = s; sfx('click'); updateHeld(); refreshHotbar(); }
function refreshHotbar() {
  const hb = $('#hotbar'); const list = slotList(); let html = '';
  if (sel.kind === 'seed' && !state.seeds[sel.id]) sel = { kind: 'tool', id: 'basket' };
  list.forEach((s, i) => {
    if (i === 5) html += '<div class="sep"></div>';
    const on = s.kind === sel.kind && s.id === sel.id;
    let img, cnt = '', title;
    if (s.kind === 'tool') {
      const lv = s.id === 'can' ? state.tools.can : s.id === 'shovel' ? state.tools.shovel : s.id === 'basket' ? state.tools.basket : 0;
      img = thumb(s.id + lv); title = t('t_' + s.id) + ' — ' + t('d_' + s.id);
      if (s.id === 'fert') cnt = state.fert; if (s.id === 'sprinkler') cnt = state.sprInv; if (s.id === 'basket') cnt = state.items.length + '/' + basketCap();
    } else { img = thumb(s.id); cnt = state.seeds[s.id]; title = pname(s.id); }
    html += `<button class="slot${on ? ' sel' : ''}" data-i="${i}" title="${title}" aria-label="${title}"><img src="${img}" alt="">${s.kind === 'seed' ? '<span class="seedtag"></span>' : ''}${cnt !== '' ? `<span class="cnt">${cnt}</span>` : ''}${!IS_TOUCH && i < 9 ? `<span class="key">${i + 1}</span>` : ''}</button>`;
  });
  hb.innerHTML = html;
  hb.querySelectorAll('.slot').forEach(b => b.onclick = () => { Sound.init(); selectSlot(list[+b.dataset.i]); });
  const ab = $('#actBtn'); if (ab) { const s = sel; ab.innerHTML = `<img src="${s.kind === 'seed' ? thumb(s.id) : thumb(s.id + (s.id === 'can' ? state.tools.can : s.id === 'shovel' ? state.tools.shovel : s.id === 'basket' ? state.tools.basket : 0))}" alt="">`; }
}
function staticTexts() {
  document.documentElement.lang = LANG; $('#app').dir = LANG === 'ar' ? 'rtl' : 'ltr';
  document.title = "Hashim's Garden – حديقة هاشم";
  $('#btnBasket').innerHTML = ICON.basket + '<span class="badge" hidden></span>'; $('#btnBasket').title = t('basket');
  $('#btnMissions').innerHTML = ICON.missions + '<span class="badge" hidden></span>'; $('#btnMissions').title = t('missions');
  $('#btnSettings').innerHTML = ICON.gear; $('#btnSettings').title = t('settings');
  $('#btnLang').textContent = LANG === 'ar' ? 'EN' : 'ع';
  $('#goShop').innerHTML = ICON.shop + '<span>' + t('shop') + '</span>'; $('#goMarket').innerHTML = ICON.market + '<span>' + t('market') + '</span>';
  $('#tTitle').innerHTML = t('title') + '<small>' + t('titleSub') + '</small>'; $('#tSub').textContent = t('sub'); $('#startBtn').textContent = t('start');
  $('#tAr').classList.toggle('on', LANG === 'ar'); $('#tEn').classList.toggle('on', LANG === 'en');
  $('#env').dataset.k = ''; updateEnvPill(); refreshHUD(); refreshHotbar(); labelEls.forEach(L => L.key = '');
}
function setLang(l) { LANG = l; state.lang = l; staticTexts(); renderPanel(); applyUnlocks(false); saveSoon(); }
function setupUI() {
  $('#btnBasket').onclick = () => { sfx('click'); openPanel('basket'); };
  $('#btnMissions').onclick = () => { sfx('click'); openPanel('missions', dailyAvailable() ? 'daily' : 'missions'); };
  $('#btnSettings').onclick = () => { sfx('click'); openPanel('settings'); };
  $('#btnLang').onclick = () => { sfx('click'); setLang(LANG === 'ar' ? 'en' : 'ar'); };
  $('#goShop').onclick = () => { Sound.init(); sfx('click'); goShop('seed'); };
  $('#goMarket').onclick = () => { Sound.init(); sfx('click'); goShop('market'); };
  $('#promptBtn').onclick = () => interact();
  $('#tAr').onclick = () => setLang('ar'); $('#tEn').onclick = () => setLang('en');
  $('#startBtn').onclick = startGame;
  $('#panel').addEventListener('click', onPanelClick);
  $('#panel').addEventListener('input', onPanelInput);
  if (IS_TOUCH) { $('#joy').hidden = false; $('#actBtn').hidden = false; $('#zoomBtns').hidden = false; }
  staticTexts();
}
function startGame() {
  Sound.init(); sfx('levelup');
  cam.title = false; $('#title').hidden = true; $('#hud').hidden = false;
  cam.yaw = 0; cam.tgt.copy(player.pos);
  if (dailyAvailable()) setTimeout(() => openPanel('missions', 'daily'), 900);
  else toast(t('goodJob'));
}
function openPanel(kind, tab, force) {
  if (kind === 'shop' && !force && !(player.pos.distanceTo(shops.seed.front) < 4.5)) { goShop('seed'); return; }
  if (kind === 'market' && !force && !(player.pos.distanceTo(shops.market.front) < 4.5)) { goShop('market'); return; }
  ui.panel = { kind, tab: tab || ({ shop: 'seeds', missions: 'missions' }[kind]) };
  player.route = []; player.pending = null;
  $('#panel').hidden = false; renderPanel(true);
}
function closePanel() { ui.panel = null; $('#panel').hidden = true; $('#panel').innerHTML = ''; }
function onPanelInput(e) {
  const k = e.target.dataset.vol; if (!k) return; const v = +e.target.value / 100; state.settings[k] = v; Sound.setVol(k, v); saveSoon();
}
function coinB(n, dis) { return `<span class="coin"></span>${fmt(n)}`; }
function onPanelClick(e) {
  if (e.target.id === 'panel') return closePanel();
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const a = b.dataset.act, v = b.dataset.v;
  sfx('click');
  if (a === 'close') closePanel();
  else if (a === 'tab') { ui.panel.tab = v; renderPanel(); }
  else if (a === 'buy') buySeed(v, +b.dataset.n);
  else if (a === 'up') buyUpgrade(v);
  else if (a === 'fert') { if (spend(FERT_COST * +b.dataset.n)) { state.fert += +b.dataset.n; refreshHotbar(); renderPanel(); saveSoon(); } }
  else if (a === 'spr') { if (spend(SPRINKLER_COST)) { state.sprInv++; selectSlot({ kind: 'tool', id: 'sprinkler' }); toast(t('bought', { t: t('sprinkler') })); renderPanel(); saveSoon(); } }
  else if (a === 'pet') buyPet(v);
  else if (a === 'land') buyExpansion();
  else if (a === 'sellg') { const [tp, m] = v.split('|'); sellItems(it => it.t === tp && (it.m || '') === m); }
  else if (a === 'sellall') sellItems(() => true);
  else if (a === 'daily') claimDaily();
  else if (a === 'lang') setLang(v);
  else if (a === 'q') { state.settings.quality = v; setQuality(v); renderPanel(); saveSoon(); }
  else if (a === 'reset') { ui.panel.confirm = true; renderPanel(); }
  else if (a === 'reset2') { try { localStorage.removeItem(SAVE_KEY); } catch (_) { } resetting = true; location.reload(); }
  else if (a === 'reset0') { ui.panel.confirm = false; renderPanel(); }
}
let resetting = false;
function groupItems() {
  const g = new Map(); state.items.forEach(it => { const k = it.t + '|' + (it.m || ''); const e = g.get(k) || { t: it.t, m: it.m || '', n: 0, v: 0, smax: 0 }; e.n++; e.v += it.v; e.smax = Math.max(e.smax, it.s); g.set(k, e); });
  return [...g.values()].sort((a, b) => b.v - a.v);
}
const sizeName = s => s < 0.95 ? t('size_s') : s < 1.12 ? t('size_m') : t('size_l');
function renderPanel(fresh) {
  if (!ui.panel) return; const P = ui.panel, el = $('#panel');
  const scroll = !fresh && el.querySelector('.pbody') ? el.querySelector('.pbody').scrollTop : 0;
  let head = '', tabs = '', body = '';
  const tabBtn = (id, label) => `<button class="tab${P.tab === id ? ' on' : ''}" data-act="tab" data-v="${id}">${label}</button>`;
  if (P.kind === 'shop') {
    head = `<header><img src="${thumb('pouch0')}" alt=""><div class="hx"><h2>${t('shop')}</h2><p>${t('shopGreet')}</p></div><button class="closeb" data-act="close" aria-label="close">×</button></header>`;
    tabs = `<div class="tabs">${tabBtn('seeds', t('seeds'))}${tabBtn('tools', t('tools'))}${tabBtn('pets', t('pets'))}${tabBtn('land', t('land'))}</div>`;
    if (P.tab === 'seeds') {
      body = '<div class="grid">' + PLANT_KEYS.map(k => {
        const d = PLANTS[k], locked = state.level < d.lvl, rr = RARITY[d.rarity][LANG === 'ar' ? 0 : 1];
        return `<div class="card${locked ? ' locked' : ''}"><span class="rar r-${d.rarity}">${rr}</span>${state.seeds[k] ? `<span class="own">${t('owned')} ${state.seeds[k]}</span>` : ''}<img class="thumb" src="${thumb(k)}" alt=""><h3>${pname(k)}</h3>
          <div class="row"><span>${t('grow')}</span><b>${fmt(d.time)} ${t('sec')}</b></div>
          <div class="row"><span>${t('sellv')}</span><b>${fmt(d.sell)} ${t('perHarvest')}</b></div>
          <div class="row"><span>${d.regrow ? t('regrows') : t('once')}</span></div>
          ${locked ? `<div class="lockmsg">${t('lvlReq', { n: d.lvl })}</div>` : `<div class="btns"><button class="btn" data-act="buy" data-v="${k}" data-n="1" ${state.coins < d.cost ? 'disabled' : ''}>${coinB(d.cost)}</button><button class="btn alt" data-act="buy" data-v="${k}" data-n="5" ${state.coins < d.cost * 5 ? 'disabled' : ''}>${t('buy5')}</button></div>`}</div>`;
      }).join('') + '</div>';
    } else if (P.tab === 'tools') {
      const up = (id, names) => { const lv = state.tools[id], nx = UPGRADES[id][lv + 1]; return `<div class="card"><span class="own">${t('level_s')} ${lv + 1}</span><img class="thumb" src="${thumb(id + Math.min(lv + (nx ? 1 : 0), UPGRADES[id].length - 1))}" alt=""><h3>${t('t_' + id)}</h3><div class="row"><span>${names[lv]}</span></div>${nx ? `<div class="row"><span>${t('upgrade')}:</span><b>${names[lv + 1]}</b></div><div class="btns"><button class="btn" data-act="up" data-v="${id}" ${state.coins < nx.cost ? 'disabled' : ''}>${coinB(nx.cost)}</button></div>` : `<div class="btns"><button class="btn gray" disabled>${t('maxed')}</button></div>`}</div>`; };
      body = '<div class="grid">' + up('can', STR[LANG].upCan) + up('basket', STR[LANG].upBasket) + up('shovel', STR[LANG].upShovel) +
        `<div class="card"><span class="own">${t('owned')} ${state.fert}</span><img class="thumb" src="${thumb('fert0')}" alt=""><h3>${t('fertBag')}</h3><div class="row"><span>${t('d_fert')}</span></div><div class="btns"><button class="btn" data-act="fert" data-n="1" ${state.coins < FERT_COST ? 'disabled' : ''}>${coinB(FERT_COST)}</button><button class="btn alt" data-act="fert" data-n="5" ${state.coins < FERT_COST * 5 ? 'disabled' : ''}>${t('buy5')}</button></div></div>` +
        `<div class="card"><span class="own">${t('owned')} ${state.sprInv}</span><img class="thumb" src="${thumb('sprinkler0')}" alt=""><h3>${t('sprinkler')}</h3><div class="row"><span>${t('d_sprinkler')}</span></div><div class="row"><span>${fmt(sprinklers.length)}/${MAX_SPRINKLERS}</span></div><div class="btns"><button class="btn" data-act="spr" ${state.coins < SPRINKLER_COST || sprinklers.length + state.sprInv >= MAX_SPRINKLERS ? 'disabled' : ''}>${coinB(SPRINKLER_COST)}</button></div></div>` + '</div>';
    } else if (P.tab === 'pets') {
      body = '<div class="grid">' + Object.keys(PETS).map(k => { const d = PETS[k], own = state.pets.includes(k), locked = state.level < d.lvl; return `<div class="card${locked ? ' locked' : ''}">${own ? `<span class="own">${t('owned')}</span>` : ''}<img class="thumb" src="${thumb('pet_' + k)}" alt=""><h3>${LANG === 'ar' ? d.ar : d.en}</h3><div class="row"><span>${LANG === 'ar' ? d.dar : d.den}</span></div>${locked ? `<div class="lockmsg">${t('lvlReq', { n: d.lvl })}</div>` : own ? '' : `<div class="btns"><button class="btn" data-act="pet" data-v="${k}" ${state.coins < d.cost ? 'disabled' : ''}>${coinB(d.cost)}</button></div>`}</div>`; }).join('') + '</div>';
    } else {
      const n = unlockedCount();
      body = `<div class="cap">${t('plots')}: ${fmt(n)}/25<div class="xpbar"><i style="width:${n / 25 * 100}%"></i></div></div>` + (state.exp >= BATCHES.length ? `<div class="empty">${t('landFull')}</div>` :
        `<div class="grid"><div class="card"><img class="thumb" src="${thumb('land')}" alt=""><h3>${t('nextLand')}</h3><div class="row"><span>${t('landDesc', { n: BATCHES[state.exp] })}</span></div><div class="btns"><button class="btn" data-act="land" ${state.coins < EXPANSION_PRICES[state.exp] ? 'disabled' : ''}>${coinB(EXPANSION_PRICES[state.exp])}</button></div></div></div>`);
    }
  } else if (P.kind === 'market' || P.kind === 'basket') {
    const mk = P.kind === 'market';
    head = `<header class="orange"><img src="${thumb('basket' + state.tools.basket)}" alt=""><div class="hx"><h2>${mk ? t('market') : t('basket')}</h2><p>${mk ? t('marketGreet') : t('capacity') + ': ' + state.items.length + '/' + basketCap()}</p></div><button class="closeb" data-act="close" aria-label="close">×</button></header>`;
    const groups = groupItems(), total = state.items.reduce((a, b) => a + b.v, 0);
    body = `<div class="cap">${t('capacity')}: ${state.items.length}/${basketCap()}<div class="xpbar"><i style="width:${Math.min(100, state.items.length / basketCap() * 100)}%"></i></div></div>`;
    if (!groups.length) body += `<div class="empty">${t('emptyBasket')}</div>`;
    else {
      if (mk) body += `<div class="sumbar"><span>${t('total')}: <span class="coin" style="width:22px;height:22px;vertical-align:middle"></span> ${fmt(total)}</span><button class="btn alt" data-act="sellall">${t('sellAll')}</button></div>`;
      body += '<div class="list">' + groups.map(g => `<div class="item"><img src="${thumb(g.t)}" alt=""><div class="info"><b>${fname(g.t)} ×${g.n}</b>${g.m ? `<span class="chip m-${g.m}">${mname(g.m)}</span>` : ''}<div>${t('total')}: ${fmt(g.v)} · ${sizeName(g.smax)}</div></div>${mk ? `<button class="btn" data-act="sellg" data-v="${g.t}|${g.m}">${t('sell')} ${coinB(g.v)}</button>` : ''}</div>`).join('') + '</div>';
    }
    if (!mk) {
      const sk = PLANT_KEYS.filter(k => state.seeds[k]);
      body += `<h3 style="margin:16px 0 8px">${t('yourSeeds')}</h3>` + (sk.length ? '<div class="list">' + sk.map(k => `<div class="item"><img src="${thumb(k)}" alt=""><div class="info"><b>${pname(k)} ×${state.seeds[k]}</b></div></div>`).join('') + '</div>' : `<div class="empty">${t('noSeeds')}</div>`);
    }
  } else if (P.kind === 'missions') {
    head = `<header class="purple"><img src="${thumb('basket2')}" alt=""><div class="hx"><h2>${t('missions')}</h2><p>${lvlName()}</p></div><button class="closeb" data-act="close" aria-label="close">×</button></header>`;
    tabs = `<div class="tabs">${tabBtn('missions', t('missionsT'))}${tabBtn('ach', t('achievementsT'))}${tabBtn('daily', t('dailyT'))}</div>`;
    if (P.tab === 'missions') body = '<div class="list">' + state.missions.map(m => `<div class="mission${m.done ? ' done' : ''}">${m.t ? `<img src="${thumb(m.t)}" alt="" style="width:44px;height:44px">` : ''}<div class="info"><b>${missionText(m)}</b><div class="pbar"><i style="width:${m.p / m.n * 100}%"></i></div><small>${fmt(Math.floor(m.p))}/${fmt(m.n)}</small></div><span class="btn gray" style="flex:none">${t('reward')} ${coinB(m.r)}</span></div>`).join('') + '</div>';
    else if (P.tab === 'ach') body = '<div class="list">' + ACH.map(a => `<div class="ach${state.ach[a.id] ? '' : ' off'}"><div class="medal"></div><div class="info"><b>${LANG === 'ar' ? a.ar : a.en}</b><div>${LANG === 'ar' ? a.dar : a.den}</div></div></div>`).join('') + '</div>';
    else {
      const avail = dailyAvailable(); const y = new Date(); y.setDate(y.getDate() - 1);
      const nextDay = avail ? (state.daily.last === todayStr(y) ? (state.daily.streak % 7) + 1 : 1) : state.daily.streak;
      body = `<div class="days">${DAILY.map((r, i) => `<div class="day${i + 1 < nextDay || (!avail && i + 1 === nextDay) ? ' got' : ''}${avail && i + 1 === nextDay ? ' today' : ''}"><b>${t('day', { n: i + 1 })}</b>${dailyLabel(r)}</div>`).join('')}</div>` +
        `<div style="text-align:center">${avail ? `<button class="btn alt" style="font-size:22px;padding:10px 40px;flex:none" data-act="daily">${t('claim')}</button>` : `<div class="empty">${t('comeBack')}</div>`}</div>`;
    }
  } else if (P.kind === 'settings') {
    head = `<header class="blue"><img src="${thumb('can0')}" alt=""><div class="hx"><h2>${t('settings')}</h2></div><button class="closeb" data-act="close" aria-label="close">×</button></header>`;
    const vol = (k) => `<div class="setrow"><label for="vol-${k}">${t(k)}</label><input type="range" id="vol-${k}" min="0" max="100" value="${Math.round(state.settings[k] * 100)}" data-vol="${k}"></div>`;
    const seg = (act, opts, cur) => `<div class="seg">${opts.map(([v, l]) => `<button class="${cur === v ? 'on' : ''}" data-act="${act}" data-v="${v}">${l}</button>`).join('')}</div>`;
    body = `<div class="setrow"><span>${t('lang')}</span>${seg('lang', [['ar', 'العربية'], ['en', 'English']], LANG)}</div>` + vol('sfx') + vol('music') + vol('ambient') +
      `<div class="setrow"><span>${t('quality')}</span>${seg('q', [['low', t('q_low')], ['medium', t('q_med')], ['high', t('q_high')]], state.settings.quality)}</div>` +
      `<div class="setrow" style="display:block"><b>${t('controls')}</b><div class="help">${t('help')}</div></div>` +
      `<div class="setrow">${P.confirm ? `<span>${t('resetSure')}</span><div class="seg"><button class="btn red" data-act="reset2">${t('yes')}</button><button class="btn gray" data-act="reset0">${t('no')}</button></div>` : `<span></span><button class="btn red" style="flex:none" data-act="reset">${t('reset')}</button>`}</div>`;
  }
  el.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${head}${tabs}<div class="pbody">${body}</div></div>`;
  const pb = el.querySelector('.pbody'); if (pb && scroll) pb.scrollTop = scroll;
}
function updatePrompt() {
  const pr = $('#prompt'); if (cam.title || panelOpen()) { pr.hidden = true; return; }
  let k = null; if (player.pos.distanceTo(shops.seed.front) < 3.2) k = 'openShop'; else if (player.pos.distanceTo(shops.market.front) < 3.2) k = 'openMarket';
  pr.hidden = !k; if (k) { const txt = t(k) + (IS_TOUCH ? '' : '  [E]'); if (pr.dataset.k !== txt) { pr.dataset.k = txt; $('#promptBtn').textContent = txt; } }
}

// ================= APPLY STATE =================
function applyState(fresh) {
  ENV.t = state.envT || 0.12;
  applyUnlocks(false);
  const elapsed = clamp((Date.now() - (state.t || Date.now())) / 1000, 0, 3600);
  (state.plots || []).forEach((d, i) => {
    const p = plots[i]; if (!p || !d) return;
    p.water = Math.max(0, (d.w || 0) - elapsed); p.fert = Math.max(0, (d.f || 0) - elapsed);
    if (d.p && PLANTS[d.p.t] && p.unlocked) { p.plant = new Plant(p, { t: d.p.t, g: Math.min(1, d.p.g + elapsed / PLANTS[d.p.t].time), f: d.p.f }); p.plant.stage = stageOf(p.plant.g, p.plant.P); }
  });
  (state.spr || []).forEach(([x, z]) => addSprinkler(x, z, false));
  (state.eggs || []).forEach(([x, z]) => spawnEgg(x, z));
  state.pets.forEach(k => spawnPet(k));
  ensureMissions();
  Sound.setVol('sfx', state.settings.sfx); Sound.setVol('music', state.settings.music); Sound.setVol('ambient', state.settings.ambient);
}

// ================= LOOP =================
const clock = new THREE.Clock(); let gtime = 0, saveClock = 0, envPillT = 0;
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05); gtime += dt;
  updatePlayer(dt);
  updatePlants(dt, gtime);
  updateEnv(dt, gtime);
  updatePets(dt, gtime);
  updateCritters(dt, gtime);
  updateSprinklers(dt);
  FX.update(dt); updateFlyers(dt);
  updateCamera(dt, gtime);
  skyMesh.position.copy(camera.position);
  updateFloaters(dt); updateLabels(); updateGuide(dt, gtime); updateHover(dt); updatePrompt();
  for (const id in shops) { const n = shops[id].npc; if (n) { n.userData.rig.body.position.y = Math.sin(gtime * 2 + id.length) * 0.02; n.userData.rig.head.rotation.y = Math.sin(gtime * 0.6 + id.length) * 0.4; n.userData.rig.armR.rotation.x = Math.sin(gtime * 1.3) * 0.15; } }
  envPillT -= dt; if (envPillT <= 0) { envPillT = 1; updateEnvPill(); }
  saveClock += dt; if (saveClock > 5 && !cam.title && !resetting) { saveClock = 0; saveNow(); }
  renderer.render(scene, camera);
}

async function main() {
  try { await Promise.race([document.fonts.load('800 40px "Baloo Bhaijaan 2"'), new Promise(r => setTimeout(r, 1500))]); } catch (e) { }
  const loaded = loadState(); if (loaded) state = loaded;
  LANG = state.lang || 'ar';
  $('#loading').textContent = t('loading');
  initRenderer($('#c'), state.settings.quality);
  buildTextures(); buildLights(); buildSky(); buildGround(); buildGrass(); buildDecor(); buildFence(); buildPlots(); buildShops(); buildRain(); buildCritters(); FX.init(); buildGuide();
  makeThumbs();
  createPlayer();
  applyState();
  setWeather('clear', true); WEATHER.timer = 45;
  setupInput(); setupUI();
  $('#loading').hidden = true; $('#title').hidden = false;
  window.__hg = { applyUnlocks, buyExpansion, buyPet, buyUpgrade, placeSprinklerAt, sprinklers, eggs, petObjs, spawnEgg, saveNow, ACH, info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries, tex: renderer.info.memory.textures }), project: (x, y, z) => { const v = V3(x, y, z).project(camera); return [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight]; }, get state() { return state; }, plots, shops, player, cam, startGame, interact, usePlot, selectSlot, openPanel, closePanel, setWeather, WEATHER, ENV, handleTap, gainXP, plantSeed, harvest, sellItems };
  loop();
}
main().catch(e => { console.error(e); const l = $('#loading'); if (l) { l.hidden = false; l.innerHTML = '<div class="err">' + (e && e.message || e) + '</div>'; } });
