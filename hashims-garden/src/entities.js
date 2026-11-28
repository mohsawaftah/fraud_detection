
// ================= TOOLS, PETS, FX, WEATHER =================
function makeTool(id, lvl = 0) {
  const g = new THREE.Group();
  if (id === 'can') {
    const col = [0x43a047, 0xb87333, 0xffc21a][lvl], m = std(col, { metalness: lvl ? 0.8 : 0.1, roughness: lvl ? 0.3 : 0.5 });
    const body = cyl(0.11, 0.13, 0.22, m, 18, 0, 0.11, 0, g);
    const sp = cyl(0.015, 0.025, 0.32, m, 8, 0, 0, 0, g); sp.position.set(0.17, 0.16, 0); sp.rotation.z = -1.0;
    const rose = cyl(0.04, 0.02, 0.04, m, 10, 0, 0, 0, g); rose.position.set(0.3, 0.25, 0); rose.rotation.z = -1.0;
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.015, 6, 14, Math.PI), m); h.position.set(-0.02, 0.22, 0); g.add(h);
    cyl(0.112, 0.112, 0.01, std(0xffffff, { metalness: 0.2 }), 18, 0, 0.225, 0, g);
  } else if (id === 'shovel') {
    const wood = std(0xa0703c, { map: TEX.wood }), met = std(lvl ? 0xffc21a : 0xa8aeb3, { metalness: 0.85, roughness: 0.3 });
    cyl(0.018, 0.018, 0.75, wood, 6, 0, 0.5, 0, g);
    const hd = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 12), wood); hd.position.y = 0.92; g.add(hd);
    const bl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), met); bl.scale.set(0.9, 1.5, 0.35); bl.rotation.x = Math.PI; bl.position.y = 0.13; g.add(bl);
  } else if (id === 'basket') {
    const wm = std(lvl === 2 ? 0x9a6a3a : 0xc99a5c, { map: TEX.straw, roughness: 0.95 });
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.17, 16, 1, true), std(0xc99a5c, { map: TEX.straw, side: THREE.DoubleSide })); b.position.y = 0.085; g.add(b);
    cyl(0.12, 0.12, 0.01, wm, 16, 0, 0.005, 0, g);
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.012, 6, 16, Math.PI), wm); h.position.y = 0.17; g.add(h);
    const fr = [0xd42a2a, 0xf2771a, 0x7cb342, 0xffa726]; fr.forEach((c, i) => sph(0.05, std(c, { roughness: 0.4 }), Math.cos(i * 1.6) * 0.07, 0.16, Math.sin(i * 1.6) * 0.07, g, 10, 8));
  } else if (id === 'fert') {
    const bag = box(0.2, 0.26, 0.09, std(0x2e7d32), 0, 0.13, 0, g);
    box(0.16, 0.1, 0.092, std(0xfff8e1), 0, 0.14, 0.001, g);
    const lf = new THREE.Mesh(leafGeo(0.07, 0.03, { curl: 0 }), leafMat(0x66bb6a)); lf.position.set(0, 0.11, 0.05); g.add(lf);
    box(0.2, 0.03, 0.06, std(0x1b5e20), 0, 0.27, 0, g);
  } else if (id === 'sprinkler') {
    const met = std(0x9aa4ab, { metalness: 0.8, roughness: 0.35 }), blue = std(0x1e88e5, { roughness: 0.4 });
    cyl(0.12, 0.15, 0.05, std(0x546e7a), 16, 0, 0.025, 0, g);
    cyl(0.025, 0.025, 0.35, met, 8, 0, 0.2, 0, g);
    const head = new THREE.Group(); head.position.y = 0.38; g.add(head); g.userData.head = head;
    cyl(0.05, 0.05, 0.06, blue, 12, 0, 0, 0, head);
    const a = box(0.3, 0.025, 0.025, met, 0, 0.02, 0, head); cyl(0.02, 0.012, 0.05, blue, 8, 0.15, 0.04, 0, head); cyl(0.02, 0.012, 0.05, blue, 8, -0.15, 0.04, 0, head);
  } else if (id === 'pouch') {
    const m = std(0xc9a46a, { map: TEX.straw, roughness: 1 });
    const s = sph(0.12, m, 0, 0.11, 0, g, 14, 10); s.scale.y = 1.05;
    cyl(0.06, 0.08, 0.06, m, 12, 0, 0.23, 0, g); cyl(0.065, 0.065, 0.02, std(0xc62828), 12, 0, 0.21, 0, g);
  }
  return shadowAll(g, true, false);
}

function makePet(kind) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const eye = std(0x111111, { roughness: 0.2 });
  if (kind === 'chicken') {
    const w = std(0xfafafa, { roughness: 0.9 });
    const b = sph(0.2, w, 0, 0.28, 0, body, 16, 12); b.scale.set(0.9, 0.85, 1.15);
    const tail = sph(0.1, w, 0, 0.38, -0.2, body, 10, 8); tail.scale.set(0.6, 1.3, 0.7);
    const head = new THREE.Group(); head.position.set(0, 0.47, 0.15); body.add(head);
    sph(0.1, w, 0, 0, 0, head, 12, 10);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.07, 6), std(0xffa000)); beak.rotation.x = Math.PI / 2; beak.position.set(0, -0.01, 0.11); head.add(beak);
    const comb = sph(0.04, std(0xe53935), 0, 0.1, 0.01, head, 8, 6); comb.scale.set(0.5, 1, 1.4);
    sph(0.025, std(0xe53935), 0, -0.07, 0.08, head, 6, 4);
    [-0.05, 0.05].forEach(x => sph(0.016, eye, x, 0.02, 0.085, head, 6, 4));
    const legM = std(0xffa000); [-0.07, 0.07].forEach(x => cyl(0.012, 0.012, 0.14, legM, 5, x, 0.07, 0, body));
    g.userData.head = head;
  } else if (kind === 'rabbit') {
    const f = std(0xd7ccc8, { roughness: 1 }), wh = std(0xffffff, { roughness: 1 });
    const b = sph(0.2, f, 0, 0.2, 0, body, 16, 12); b.scale.set(0.9, 0.85, 1.2);
    const head = new THREE.Group(); head.position.set(0, 0.36, 0.2); body.add(head);
    sph(0.12, f, 0, 0, 0, head, 14, 10); sph(0.05, wh, 0, -0.04, 0.09, head, 8, 6);
    [-0.05, 0.05].forEach(x => { const e = sph(0.04, f, x, 0.17, -0.02, head, 8, 6); e.scale.set(0.6, 2.6, 0.4); const in_ = sph(0.03, std(0xf8bbd0), x, 0.17, 0.0, head, 8, 6); in_.scale.set(0.5, 2.2, 0.3); sph(0.018, eye, x * 1.3, 0.03, 0.1, head, 6, 4); });
    sph(0.018, std(0xf48fb1), 0, -0.01, 0.12, head, 6, 4);
    sph(0.06, wh, 0, 0.24, -0.24, body, 8, 6);
    g.userData.head = head;
  } else if (kind === 'cat') {
    const f = std(0xf09a3e, { roughness: 1 }), wh = std(0xfff3e0, { roughness: 1 });
    const b = sph(0.18, f, 0, 0.25, 0, body, 16, 12); b.scale.set(0.8, 0.8, 1.5);
    const head = new THREE.Group(); head.position.set(0, 0.42, 0.25); body.add(head);
    sph(0.13, f, 0, 0, 0, head, 14, 10); const m = sph(0.06, wh, 0, -0.04, 0.09, head, 8, 6); m.scale.set(1.3, 0.8, 0.8);
    [-0.07, 0.07].forEach(x => { const e = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.09, 4), f); e.position.set(x, 0.12, 0); head.add(e); const ey = sph(0.022, std(0x7cb342, { roughness: 0.2 }), x * 0.8, 0.02, 0.11, head, 8, 6); sph(0.012, eye, x * 0.8, 0.02, 0.128, head, 6, 4); });
    sph(0.015, std(0xf48fb1), 0, -0.02, 0.135, head, 6, 4);
    const tail = tube([[0, 0.28, -0.25], [0, 0.35, -0.4], [0.05, 0.55, -0.45], [0.1, 0.62, -0.38]], 0.025, f, 10, 6); body.add(tail);
    [[-0.08, 0.15], [0.08, 0.15], [-0.08, -0.15], [0.08, -0.15]].forEach(([x, z]) => cyl(0.035, 0.03, 0.18, f, 6, x, 0.09, z, body));
    g.userData.head = head; g.userData.tail = tail;
  } else {
    const f = std(0x8d5a32, { roughness: 1 }), d = std(0x5d3a1a, { roughness: 1 }), wh = std(0xf5e6d0, { roughness: 1 });
    const b = sph(0.2, f, 0, 0.32, 0, body, 16, 12); b.scale.set(0.85, 0.85, 1.6);
    const head = new THREE.Group(); head.position.set(0, 0.52, 0.32); body.add(head);
    sph(0.15, f, 0, 0, 0, head, 14, 10); const sn = sph(0.08, wh, 0, -0.04, 0.12, head, 10, 8); sn.scale.z = 1.3; sph(0.03, eye, 0, -0.01, 0.22, head, 6, 4);
    [-0.12, 0.12].forEach(x => { const e = sph(0.06, d, x, 0.02, -0.02, head, 8, 6); e.scale.set(0.5, 1.6, 0.9); e.position.y = -0.04; sph(0.022, eye, x * 0.45, 0.05, 0.13, head, 6, 4); });
    const tail = cyl(0.025, 0.02, 0.22, f, 6, 0, 0.45, -0.32, body); tail.rotation.x = -0.7;
    [[-0.09, 0.2], [0.09, 0.2], [-0.09, -0.2], [0.09, -0.2]].forEach(([x, z]) => cyl(0.04, 0.035, 0.24, f, 6, x, 0.12, z, body));
    const col = cyl(0.11, 0.11, 0.03, std(0xd32f2f), 12, 0, 0.42, 0.26, body); col.rotation.x = 0.9;
    g.userData.head = head; g.userData.tail = tail;
  }
  g.userData.body = body;
  return shadowAll(g, true, false);
}

// ---------- particles ----------
const FX = (() => {
  const MAX = 700; let mesh; const ps = []; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V3(), col = new THREE.Color();
  function init() {
    mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ toneMapped: false }), MAX);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.count = 0; mesh.frustumCulled = false; mesh.raycast = () => { };
    mesh.setColorAt(0, col.set(0xffffff)); scene.add(mesh);
  }
  function emit(pos, n, o = {}) {
    for (let i = 0; i < n && ps.length < MAX; i++) {
      const sp = o.speed ?? 2, dir = o.dir;
      const v = dir ? V3(dir.x + rand(-1, 1) * (o.spread ?? 0.3), dir.y + rand(-1, 1) * (o.spread ?? 0.3), dir.z + rand(-1, 1) * (o.spread ?? 0.3)).multiplyScalar(sp) : V3(rand(-1, 1), rand(0.3, 1.4), rand(-1, 1)).multiplyScalar(sp);
      ps.push({ p: V3(pos.x + rand(-1, 1) * (o.jit ?? 0.1), pos.y + rand(-1, 1) * (o.jit ?? 0.1) * 0.5, pos.z + rand(-1, 1) * (o.jit ?? 0.1)), v, life: 0, max: (o.life ?? 0.8) * rand(0.7, 1.3), size: (o.size ?? 0.05) * rand(0.6, 1.3), color: Array.isArray(o.color) ? pick(o.color) : (o.color ?? 0xffffff), grav: o.grav ?? 9, drag: o.drag ?? 0.5, floor: o.floor ?? 0.02 });
    }
  }
  function update(dt) {
    let n = 0;
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i]; p.life += dt; if (p.life > p.max) { ps.splice(i, 1); continue; }
      p.v.y -= p.grav * dt; p.v.multiplyScalar(1 - p.drag * dt); p.p.addScaledVector(p.v, dt);
      if (p.p.y < p.floor) { p.p.y = p.floor; p.v.set(p.v.x * 0.3, 0, p.v.z * 0.3); }
    }
    for (const p of ps) { const k = 1 - Math.pow(p.life / p.max, 3); s.setScalar(p.size * k); m4.compose(p.p, q, s); mesh.setMatrixAt(n, m4); mesh.setColorAt(n, col.setHex(p.color)); n++; }
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  return { init, emit, update };
})();

// floating DOM text
const floaters = [];
function floatText(pos, text, color = '#fff') {
  const el = document.createElement('div'); el.className = 'floater'; el.textContent = text; el.style.color = color;
  $('#labels').appendChild(el); floaters.push({ el, p: pos.clone(), t: 0 });
}
const _pv = V3();
function updateFloaters(dt) {
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i]; f.t += dt; f.p.y += dt * 0.9;
    if (f.t > 1.3) { f.el.remove(); floaters.splice(i, 1); continue; }
    _pv.copy(f.p).project(camera);
    const x = (_pv.x * 0.5 + 0.5) * innerWidth, y = (-_pv.y * 0.5 + 0.5) * innerHeight;
    f.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scale(${1 + Math.min(f.t * 4, 0.2)})`; f.el.style.opacity = String(1 - ramp(f.t, 0.8, 1.3));
  }
}

// flying fruit to player
const flyers = [];
function flyToPlayer(obj, from) {
  const saved = []; obj.traverse(m => { saved.push([m, m.userData]); m.userData = {}; });
  const c = obj.clone(true); saved.forEach(([m, u]) => m.userData = u);
  c.traverse(m => { if (m.isSprite) m.visible = false; m.raycast = () => { }; });
  const ws = V3(); obj.getWorldScale(ws); c.scale.copy(ws); c.position.copy(from); scene.add(c);
  flyers.push({ o: c, a: from.clone(), t: 0, s0: ws.clone() });
}
function updateFlyers(dt) {
  for (let i = flyers.length - 1; i >= 0; i--) {
    const f = flyers[i]; f.t += dt * 2.2; const t = Math.min(f.t, 1);
    const b = player.pos.clone().add(V3(0, 1.1, 0));
    f.o.position.lerpVectors(f.a, b, t); f.o.position.y += Math.sin(t * Math.PI) * 1.2;
    f.o.scale.copy(f.s0).multiplyScalar(1 - t * 0.7); f.o.rotation.y += dt * 8;
    if (f.t >= 1) { scene.remove(f.o); flyers.splice(i, 1); }
  }
}

// ---------- butterflies, birds, fireflies ----------
const butterflies = [], birds = [];
let fireflies;
function wingTex(c1, c2) {
  return canvasTex(128, 128, (g) => {
    g.translate(64, 64);
    const draw = (sx) => { g.save(); g.scale(sx, 1); g.fillStyle = c1; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(30, -60, 64, -50, 58, -10); g.bezierCurveTo(56, 5, 30, 8, 0, 4); g.fill(); g.beginPath(); g.moveTo(0, 4); g.bezierCurveTo(30, 10, 46, 30, 30, 50); g.bezierCurveTo(16, 60, 4, 30, 0, 8); g.fill();
      g.fillStyle = c2; g.beginPath(); g.arc(36, -22, 9, 0, 7); g.fill(); g.beginPath(); g.arc(22, 30, 6, 0, 7); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(30, -60, 64, -50, 58, -10); g.stroke(); g.restore(); };
    draw(1);
  }, {});
}
function buildCritters() {
  const pal = [['#ff9800', '#212121'], ['#29b6f6', '#ffffff'], ['#ffeb3b', '#4e342e'], ['#ec407a', '#fff59d'], ['#ab47bc', '#ffffff'], ['#ffffff', '#ffb300']];
  const wg = new THREE.PlaneGeometry(0.22, 0.22); wg.translate(0.11, 0, 0);
  for (let i = 0; i < 9; i++) {
    const [c1, c2] = pal[i % pal.length], tex = wingTex(c1, c2);
    const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.7 });
    const b = new THREE.Group();
    const body = cyl(0.008, 0.012, 0.12, std(0x222222), 5, 0, 0, 0, b); body.rotation.x = Math.PI / 2;
    const wl = new THREE.Mesh(wg, mat), wr = new THREE.Mesh(wg, mat); wr.scale.x = -1; wl.rotation.x = wr.rotation.x = -Math.PI / 2; b.add(wl, wr);
    b.position.set(rand(-8, 8), rand(0.8, 2), rand(-8, 8)); scene.add(b);
    butterflies.push({ g: b, wl, wr, t: rand(0, 10), target: V3(rand(-9, 9), rand(0.6, 2.2), rand(-9, 9)), v: V3(), speed: rand(1.2, 2) });
  }
  const bm = std(0x333333);
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group(); const body = sph(0.15, bm, 0, 0, 0, g, 8, 6); body.scale.z = 2;
    const w1 = box(0.7, 0.02, 0.22, bm, 0.35, 0, 0, null), w2 = box(0.7, 0.02, 0.22, bm, -0.35, 0, 0, null);
    const p1 = new THREE.Group(), p2 = new THREE.Group(); p1.add(w1); p2.add(w2); g.add(p1, p2);
    scene.add(g); birds.push({ g, p1, p2, a: rand(0, 6), r: rand(25, 45), h: rand(22, 34), sp: rand(0.08, 0.14) * (i % 2 ? 1 : -1) });
  }
  const fg = new THREE.BufferGeometry(), fp = []; for (let i = 0; i < 70; i++) fp.push(rand(-14, 14), rand(0.4, 2.5), rand(-14, 14));
  fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
  fireflies = new THREE.Points(fg, new THREE.PointsMaterial({ map: TEX.glow, color: 0xd8ff6a, size: 0.35, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  fireflies.userData.base = fp.slice(); scene.add(fireflies);
}
function updateCritters(dt, time) {
  const day = ENV.dayK, show = day > 0.3 && WEATHER.rainK < 0.4;
  for (const b of butterflies) {
    b.g.visible = show; if (!show) continue;
    b.t += dt;
    if (b.g.position.distanceTo(b.target) < 0.5 || Math.random() < 0.003) { const pl = plots.filter(p => p.plant && p.plant.stage !== 'seed'); if (pl.length && Math.random() < 0.6) { const p = pick(pl); b.target.set(p.x + rand(-0.6, 0.6), rand(0.8, 1.8), p.z + rand(-0.6, 0.6)); } else b.target.set(rand(-14, 14), rand(0.6, 2.4), rand(-14, 14)); }
    const d = b.target.clone().sub(b.g.position).normalize().multiplyScalar(b.speed);
    b.v.lerp(d, dt * 1.5); b.g.position.addScaledVector(b.v, dt); b.g.position.y += Math.sin(b.t * 7) * dt * 0.4;
    b.g.rotation.y = Math.atan2(b.v.x, b.v.z);
    const f = Math.sin(b.t * 22) * 1.1; b.wl.rotation.z = f; b.wr.rotation.z = -f;
  }
  for (const b of birds) {
    b.g.visible = day > 0.3; b.a += b.sp * dt; b.g.position.set(Math.cos(b.a) * b.r, b.h + Math.sin(b.a * 3) * 1.5, Math.sin(b.a) * b.r);
    b.g.rotation.y = -b.a + (b.sp > 0 ? 0 : Math.PI); const f = Math.sin(time * 9 + b.r) * 0.6; b.p1.rotation.z = f; b.p2.rotation.z = -f;
  }
  const night = 1 - day; fireflies.material.opacity = night * 0.9 * (1 - WEATHER.rainK);
  if (fireflies.material.opacity > 0.01) { const p = fireflies.geometry.attributes.position, base = fireflies.userData.base; for (let i = 0; i < p.count; i++) { p.setXYZ(i, base[i * 3] + Math.sin(time * 0.5 + i) * 0.8, base[i * 3 + 1] + Math.sin(time * 0.9 + i * 2) * 0.3, base[i * 3 + 2] + Math.cos(time * 0.4 + i) * 0.8); } p.needsUpdate = true; fireflies.material.size = 0.3 + Math.sin(time * 3) * 0.08; }
}

// ---------- weather & day cycle ----------
const WEATHER = { cur: 'clear', timer: 60, rainK: 0, stormK: 0, sunnyK: 0, rainbowT: 0, rainbowK: 0, flash: 0, nextBolt: 3, wind: 1 };
const ENV = { t: 0.12, dayLen: 300, dayK: 1 };
let rainMesh;
function buildRain() {
  const N = 1800, g = new THREE.BufferGeometry(), p = new Float32Array(N * 6);
  for (let i = 0; i < N; i++) { const x = rand(-25, 25), y = rand(0, 25), z = rand(-25, 25); p.set([x, y, z, x + 0.06, y + 0.55, z], i * 6); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  rainMesh = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xaecbe8, transparent: true, opacity: 0 })); rainMesh.frustumCulled = false; rainMesh.visible = false; scene.add(rainMesh);
}
function setWeather(w, silent) {
  WEATHER.cur = w; WEATHER.timer = w === 'clear' ? rand(60, 110) : rand(35, 55);
  if (!silent) { if (w === 'sunny') toast(t('weatherSunny'), 'gold'); if (w === 'rain') toast(t('weatherRain')); if (w === 'storm') toast(t('weatherStorm'), 'warn'); }
  updateEnvPill();
}
const SKY = {
  night: { top: new THREE.Color(0x081226), hor: new THREE.Color(0x1b2a4a), bot: new THREE.Color(0x0c1424), fog: new THREE.Color(0x15203a) },
  dawn: { top: new THREE.Color(0x3d6ab8), hor: new THREE.Color(0xffa36b), bot: new THREE.Color(0x6a7a5a), fog: new THREE.Color(0xe0a080) },
  day: { top: new THREE.Color(0x2f86de), hor: new THREE.Color(0xbfe4ff), bot: new THREE.Color(0x9cc78a), fog: new THREE.Color(0xc4e4fa) },
  rain: { top: new THREE.Color(0x56606e), hor: new THREE.Color(0x9aa6b2), bot: new THREE.Color(0x6a7468), fog: new THREE.Color(0x8e9aa6) },
};
const _ct = new THREE.Color(), _ch = new THREE.Color(), _cb = new THREE.Color(), _cf = new THREE.Color();
const sunDir = V3();
function updateEnv(dt, time) {
  ENV.t = (ENV.t + dt / ENV.dayLen) % 1;
  const t_ = ENV.t; let elev;
  if (t_ < 0.72) elev = Math.sin(t_ / 0.72 * Math.PI); else elev = -Math.sin((t_ - 0.72) / 0.28 * Math.PI) * 0.6;
  const az = t_ < 0.72 ? lerp(-1.2, 1.2, t_ / 0.72) : lerp(1.2, -1.2, (t_ - 0.72) / 0.28);
  sunDir.set(Math.sin(az) * Math.cos(Math.asin(clamp(elev, -1, 1))), elev, -Math.cos(az) * 0.6 - 0.25).normalize();
  const dayK = smooth(ramp(elev, -0.08, 0.22)); ENV.dayK = dayK;
  const dawnK = (1 - smooth(ramp(Math.abs(elev), 0.05, 0.35))) * (elev > -0.15 ? 1 : 0);
  // weather timers
  WEATHER.timer -= dt;
  if (WEATHER.timer <= 0) {
    if (WEATHER.cur === 'clear') { const r = Math.random(); setWeather(r < 0.33 ? 'sunny' : r < 0.78 ? 'rain' : 'storm'); }
    else { const wasRain = WEATHER.cur === 'rain' || WEATHER.cur === 'storm'; setWeather('clear'); if (wasRain && dayK > 0.5) { WEATHER.rainbowT = 40; toast(t('weatherRainbow'), 'gold'); sfx('rare'); updateEnvPill(); } }
  }
  const wantRain = WEATHER.cur === 'rain' ? 0.75 : WEATHER.cur === 'storm' ? 1 : 0;
  WEATHER.rainK = lerp(WEATHER.rainK, wantRain, dt * 0.5); WEATHER.stormK = lerp(WEATHER.stormK, WEATHER.cur === 'storm' ? 1 : 0, dt * 0.5);
  WEATHER.sunnyK = lerp(WEATHER.sunnyK, WEATHER.cur === 'sunny' ? 1 : 0, dt * 0.5);
  WEATHER.rainbowT = Math.max(0, WEATHER.rainbowT - dt); WEATHER.rainbowK = lerp(WEATHER.rainbowK, WEATHER.rainbowT > 0 ? 1 : 0, dt * 0.6);
  WEATHER.wind = 1 + WEATHER.rainK * 1.2 + WEATHER.stormK * 1.5;
  const rk = WEATHER.rainK;
  // sky colours
  _ct.copy(SKY.night.top).lerp(SKY.day.top, dayK); _ch.copy(SKY.night.hor).lerp(SKY.day.hor, dayK); _cb.copy(SKY.night.bot).lerp(SKY.day.bot, dayK); _cf.copy(SKY.night.fog).lerp(SKY.day.fog, dayK);
  _ch.lerp(SKY.dawn.hor, dawnK * 0.8); _ct.lerp(SKY.dawn.top, dawnK * 0.4); _cf.lerp(SKY.dawn.fog, dawnK * 0.5);
  const rainCol = SKY.rain; const rd = rk * (0.4 + 0.6 * dayK);
  _ct.lerp(_c.copy(rainCol.top).multiplyScalar(0.3 + 0.7 * dayK), rd); _ch.lerp(_c.copy(rainCol.hor).multiplyScalar(0.3 + 0.7 * dayK), rd); _cf.lerp(_c.copy(rainCol.fog).multiplyScalar(0.3 + 0.7 * dayK), rd);
  if (WEATHER.sunnyK > 0.01) { _ch.lerp(_c.setHex(0xfff0c8), WEATHER.sunnyK * 0.3); }
  skyMat.uniforms.top.value.copy(_ct); skyMat.uniforms.horizon.value.copy(_ch); skyMat.uniforms.bottom.value.copy(_cb);
  skyMat.uniforms.sunDir.value.copy(sunDir); skyMat.uniforms.sunVis.value = smooth(ramp(elev, -0.1, 0.05)) * (1 - rk * 0.9);
  scene.fog.color.copy(_cf); scene.fog.near = lerp(50, 22, rk); scene.fog.far = lerp(170, 85, rk);
  // lights
  const lightDir = elev > -0.02 ? sunDir : V3(-sunDir.x, -sunDir.y, -sunDir.z);
  const tgt = player ? player.pos : V3();
  sun.target.position.set(Math.round(tgt.x / 4) * 4, 0, Math.round(tgt.z / 4) * 4);
  sun.position.copy(sun.target.position).addScaledVector(lightDir, 70);
  if (elev > -0.02) { sun.color.setHex(0xfff1d6).lerp(_c.setHex(0xffa060), dawnK * 0.7); sun.intensity = (0.3 + 2.6 * dayK) * (1 - rk * 0.65) * (1 + WEATHER.sunnyK * 0.25); }
  else { sun.color.setHex(0x9fb6ff); sun.intensity = 0.45 * (1 - rk * 0.6); }
  hemi.intensity = (0.25 + 0.75 * dayK) * (1 - rk * 0.25) + WEATHER.flash * 2.5; hemi.color.copy(_ch).lerp(_c.setHex(0xffffff), 0.4);
  ambient.intensity = 0.1 + (1 - dayK) * 0.12;
  renderer.toneMappingExposure = 0.85 + dayK * 0.2 + WEATHER.sunnyK * 0.12;
  stars.material.opacity = (1 - dayK) * (1 - rk);
  moon.position.copy(sunDir).multiplyScalar(-380).add(camera.position); moon.visible = dayK < 0.6; moon.material.opacity = (1 - dayK) * (1 - rk * 0.8);
  skyMat.uniforms.flash.value = WEATHER.flash;
  // clouds
  for (const c of clouds) { c.position.x += c.userData.speed * dt * (1 + rk * 2); if (c.position.x > 190) c.position.x = -190; }
  MAT.cloud.color.setRGB(1, 1, 1).lerp(_c.setHex(0x6a7280), rk * 0.8).multiplyScalar(0.35 + 0.65 * dayK);
  // rainbow
  rainbowArc.children.forEach(m => m.material.opacity = WEATHER.rainbowK * 0.42 * dayK);
  // rain
  rainMesh.visible = rk > 0.03; rainMesh.material.opacity = rk * 0.55;
  if (rainMesh.visible) {
    rainMesh.position.set(camera.position.x, 0, camera.position.z);
    const p = rainMesh.geometry.attributes.position.array, sp = 22 * dt;
    for (let i = 0; i < p.length; i += 6) { p[i + 1] -= sp; p[i + 4] -= sp; p[i] += sp * 0.08; p[i + 3] += sp * 0.08; if (p[i + 1] < 0) { const x = rand(-25, 25), y = 25 + rand(0, 3), z = rand(-25, 25); p[i] = x; p[i + 1] = y; p[i + 2] = z; p[i + 3] = x + 0.06; p[i + 4] = y + 0.55; p[i + 5] = z; } }
    rainMesh.geometry.attributes.position.needsUpdate = true;
    if (Math.random() < rk * dt * 20) FX.emit(V3(player.pos.x + rand(-8, 8), 0.05, player.pos.z + rand(-8, 8)), 2, { color: 0xcfe6ff, size: 0.025, life: 0.25, speed: 1, grav: 6 });
  }
  // storm lightning
  WEATHER.flash = Math.max(0, WEATHER.flash - dt * 4);
  if (WEATHER.cur === 'storm' && WEATHER.stormK > 0.5) {
    WEATHER.nextBolt -= dt;
    if (WEATHER.nextBolt <= 0) { WEATHER.nextBolt = rand(4, 9); WEATHER.flash = 1; lightning(); setTimeout(() => sfx('thunder'), rand(200, 900)); }
  }
  // lamps
  const lampK = 1 - smooth(ramp(dayK, 0.2, 0.6));
  lamps.forEach(l => { l.mat.emissiveIntensity = lampK * 2.2; if (l.light) l.light.intensity = lampK * 9; });
  if (grassMat) { grassMat.userData.u.uTime.value = time; grassMat.userData.u.uWind.value = WEATHER.wind; }
  if (MAT.pond) MAT.pond.color.setHSL(0.56, 0.5, 0.3 + 0.12 * dayK);
  Sound.setEnv(dayK > 0.35, rk);
}
let bolt = null;
function lightning() {
  if (bolt) { scene.remove(bolt); bolt = null; }
  const strikeGarden = Math.random() < 0.5;
  let target; let zapped = null;
  if (strikeGarden) {
    const cands = plots.filter(p => p.plant && p.plant.g >= p.plant.P.fruit0 && p.plant.fruitsData.some(f => !f.p && !f.m));
    if (cands.length) { zapped = pick(cands); target = V3(zapped.x, 0.3, zapped.z); }
  }
  if (!target) { const a = rand(0, 6.28), r = rand(40, 80); target = V3(Math.cos(a) * r, groundHeight(Math.cos(a) * r, Math.sin(a) * r), Math.sin(a) * r); }
  const pts = []; let x = target.x + rand(-6, 6), z = target.z + rand(-6, 6);
  for (let y = 60; y > target.y; y -= rand(3, 6)) { pts.push(V3(x, y, z)); x = lerp(x, target.x, 0.25) + rand(-1.5, 1.5); z = lerp(z, target.z, 0.25) + rand(-1.5, 1.5); }
  pts.push(target.clone());
  bolt = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xe8f4ff, fog: false, toneMapped: false }));
  scene.add(bolt); setTimeout(() => { if (bolt) { scene.remove(bolt); bolt = null; } }, 180);
  if (zapped) {
    const fd = zapped.plant.fruitsData.find(f => !f.p && !f.m); if (fd && Math.random() < 0.45) { fd.m = 'glowing'; FX.emit(target, 30, { color: [0x80f0ff, 0xffffff], size: 0.06, speed: 4, life: 0.9 }); }
  }
}

// ---------- sprinklers ----------
const sprinklers = [];
function addSprinkler(x, z, save = true) {
  const m = makeTool('sprinkler', 0); m.scale.setScalar(1.5); m.position.set(x, 0, z); scene.add(m);
  m.traverse(o => { if (o.isMesh) o.userData = { kind: 'ground' }; });
  sprinklers.push({ m, x, z, t: rand(0, 6) });
  if (save) saveSoon();
}
function updateSprinklers(dt) {
  for (const s of sprinklers) {
    s.t += dt; const on = (s.t % 10) < 6.5;
    if (on) {
      s.m.userData.head.rotation.y += dt * 3;
      if (Math.random() < 0.6) { const a = s.m.userData.head.rotation.y + (Math.random() < 0.5 ? 0 : Math.PI); FX.emit(V3(s.x, 0.6, s.z), 2, { dir: V3(Math.cos(a), 0.8, -Math.sin(a)), speed: 3.5, spread: 0.15, color: [0x7fc8ff, 0xb3e0ff], size: 0.03, life: 0.9, grav: 7, drag: 0.2 }); }
      for (const p of plots) if (p.unlocked && Math.hypot(p.x - s.x, p.z - s.z) < 3.4) { p.water = Math.max(p.water, 3); p.sprinkled = 1; }
    }
  }
}
