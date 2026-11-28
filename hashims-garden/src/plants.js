
// ================= PLANTS =================
const GC = {};
const PROF = {
  oval: t => Math.pow(Math.sin(Math.PI * t), 0.8),
  lance: t => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.7) * (1 - 0.45 * t),
  heart: t => t < 0.3 ? Math.pow(Math.sin(t / 0.3 * Math.PI / 2), 0.55) : Math.pow(Math.cos((t - 0.3) / 0.7 * Math.PI / 2), 0.85),
  round: t => Math.pow(Math.sin(Math.PI * t), 0.55),
  blade: t => Math.pow(1 - t, 0.5) * Math.min(1, t * 8),
};
function leafGeo(len, wid, o = {}) {
  const { curl = 0.3, fold = 0.25, prof = 'oval', rows = 8, serr = 0 } = o;
  const key = ['leaf', len, wid, curl, fold, prof, rows, serr].join('|'); if (GC[key]) return GC[key];
  const P = [], C = [], U = [], I = [];
  for (let r = 0; r <= rows; r++) {
    const tt = r / rows; let w = PROF[prof](tt) * wid; if (serr && r > 0 && r < rows && r % 2 === 0) w *= 1 - serr;
    const y = tt * len, zc = curl * len * tt * tt, sh = 0.6 + 0.4 * tt, mid = Math.min(1.2, sh * 1.28);
    P.push(-w, y, zc - fold * w, 0, y, zc, w, y, zc - fold * w);
    C.push(sh * 0.92, sh * 0.95, sh * 0.9, mid, mid, mid * 0.92, sh, sh, sh * 0.95);
    U.push(0, tt, 0.5, tt, 1, tt);
  }
  for (let r = 0; r < rows; r++) { const a = r * 3, b = a + 3; I.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  g.computeVertexNormals(); return GC[key] = g;
}
const LM = {};
function leafMat(c, o = {}) { const k = c + JSON.stringify(o); return LM[k] || (LM[k] = new THREE.MeshStandardMaterial(Object.assign({ color: c, vertexColors: true, side: THREE.DoubleSide, roughness: 0.62 }, o))); }
function stemGeo(rt, rb, seg = 6) { const k = 'stem' + rt + rb + seg; if (GC[k]) return GC[k]; const g = new THREE.CylinderGeometry(rt, rb, 1, seg); g.translate(0, 0.5, 0); return GC[k] = g; }
function tube(pts, r, mat, tub = 14, rad = 6) { const c = new THREE.CatmullRomCurve3(pts.map(p => V3(...p))); return new THREE.Mesh(new THREE.TubeGeometry(c, tub, r, rad, false), mat); }
function leafAt(parent, geo, mat, x, y, z, yaw, pitch, roll = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(pitch, yaw, roll, 'YXZ'); parent.add(m); return m; }
function latheGeo(key, pts, seg = 22) { if (GC[key]) return GC[key]; const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg); g.computeVertexNormals(); return GC[key] = g; }
function starGeo(n = 5, r1 = 1, r2 = 0.35) { const k = 'star' + n + r1 + r2; if (GC[k]) return GC[k]; const s = new THREE.Shape(); for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, r = i % 2 ? r2 : r1; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); } const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); return GC[k] = g; }

// fruit geometries (origin = attachment point)
function geoTomato() { if (GC.tom) return GC.tom; const g = new THREE.SphereGeometry(1, 22, 16), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, x), k = 1 + 0.05 * Math.cos(a * 5) * (1 - Math.abs(y)); x *= k; z *= k; y *= 0.8; if (y > 0.62) y -= (y - 0.62) * 0.6; p.setXYZ(i, x, y - 0.78, z); } g.computeVertexNormals(); return GC.tom = g; }
function geoApple() { return latheGeo('apple', [[0, -1.72], [0.3, -1.8], [0.62, -1.68], [0.88, -1.35], [1, -0.9], [0.96, -0.45], [0.78, -0.12], [0.45, -0.02], [0.15, -0.12], [0.001, -0.18]]); }
function geoCarrot() { return latheGeo('carrot', [[0.001, -0.36], [0.012, -0.33], [0.03, -0.24], [0.048, -0.12], [0.062, -0.02], [0.064, 0.02], [0.05, 0.04], [0.001, 0.045]], 16); }
function geoBerry() { return latheGeo('berry', [[0.001, -1.05], [0.14, -0.97], [0.36, -0.75], [0.52, -0.45], [0.57, -0.2], [0.5, -0.05], [0.28, 0], [0.001, 0]], 18); }
function geoCob() { return latheGeo('cob', [[0.001, 0], [0.035, 0.01], [0.046, 0.06], [0.047, 0.17], [0.038, 0.25], [0.015, 0.29], [0.001, 0.3]], 14); }
function geoMango() { if (GC.mango) return GC.mango; const g = new THREE.SphereGeometry(1, 20, 16), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i) * 0.82, y = p.getY(i) * 1.25, z = p.getZ(i) * 0.78; x += 0.18 * (y * y) / 1.5 - 0.1; p.setXYZ(i, x, y - 1.2, z); } g.computeVertexNormals(); return GC.mango = g; }
function geoMelon() { if (GC.melon) return GC.melon; const g = new THREE.SphereGeometry(1, 30, 20); g.rotateZ(Math.PI / 2); g.scale(1.28, 0.9, 1); g.translate(0, 0.86, 0); return GC.melon = g; }
function geoDragon() { if (GC.dragon) return GC.dragon; const g = new THREE.SphereGeometry(1, 18, 14); g.scale(0.92, 1.2, 0.92); g.translate(0, -1.15, 0); return GC.dragon = g; }
function geoCuc() { if (GC.cuc) return GC.cuc; const g = new THREE.CapsuleGeometry(0.045, 0.24, 6, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + 0.012 * y * y * 30 * 0.3); p.setY(i, y - 0.17); } g.computeVertexNormals(); return GC.cuc = g; }
const grapeGeo = () => GC.grape || (GC.grape = new THREE.SphereGeometry(1, 10, 8));

function newP() { return { root: new THREE.Group(), parts: [], flowers: [], fruits: [], fruit0: 0.6, flower: [0.46, 0.64], keepFlowers: false, spots: [[0, 0]], extra: [] }; }
function part(P, o, a, b, parent, opt = {}) { (parent || P.root).add(o); P.parts.push(Object.assign({ o, a, b, s: o.scale.clone() }, opt)); return o; }
function addFlower(P, o, parent) { (parent || P.root).add(o); P.flowers.push({ o, s: o.scale.clone() }); return o; }
function addFruit(P, o, mat, parent, extra = {}) { (parent || P.root).add(o); P.fruits.push(Object.assign({ o, mat, s: o.scale.clone() }, extra)); return o; }
function fruitMat(type) {
  const d = PLANTS[type], o = { color: d.unripe, roughness: 0.4 };
  if (type === 'strawberry') o.map = TEX.berrySeeds;
  if (type === 'watermelon') { o.map = TEX.melon; o.roughness = 0.5; }
  if (type === 'cucumber') { o.map = TEX.cucumber; o.roughness = 0.55; }
  if (type === 'corn') { o.map = TEX.kernels; o.roughness = 0.5; }
  if (type === 'grapes') { o.roughness = 0.22; }
  if (type === 'tomato' || type === 'apple') o.roughness = 0.3;
  return new THREE.MeshStandardMaterial(o);
}
function smallFlower(color, s = 0.05, center = 0xffd23f) {
  const g = new THREE.Group();
  const f = new THREE.Mesh(flowerHeadGeo(), PM(color, { side: THREE.DoubleSide, roughness: 0.6 })); g.add(f);
  const c = new THREE.Mesh(GC.fc || (GC.fc = new THREE.SphereGeometry(0.22, 8, 6)), PM(center)); c.position.y = 0.05; g.add(c);
  g.scale.setScalar(s); return g;
}
const PMC = {};
function PM(c, o = {}) { const k = c + JSON.stringify(o); return PMC[k] || (PMC[k] = std(c, o)); }
const GREEN = 0x4f8f2c, STEM = 0x4c7d2a;

const BUILD = {
  carrot() {
    const P = newP(); P.fruit0 = 0.3; P.flower = null; P.spots = [[-0.6, 0.18], [0, -0.22], [0.6, 0.18]];
    const lg = leafGeo(0.46, 0.05, { curl: 0.45, fold: 0.1, prof: 'lance', rows: 12, serr: 0.55 }), lm = leafMat(0x4f9a2c);
    P.spots.forEach(([x, z], si) => {
      const b = part(P, new THREE.Group(), 0.06, 0.5, null, { min: 0.2 }); b.position.set(x, 0, z);
      for (let i = 0; i < 8; i++) part(P, leafAt(new THREE.Group(), lg, lm, 0, 0.02, 0, i * 0.785 + si, 0.3 + (i % 3) * 0.18), 0.08 + i * 0.03, 0.4 + i * 0.03, b);
      const mat = fruitMat('carrot'); const c = new THREE.Mesh(geoCarrot(), mat); c.position.y = 0.035; c.scale.setScalar(1.25);
      addFruit(P, c, mat, b, { hideOnPick: b });
    });
    return P;
  },
  tomato() {
    const P = newP(); P.fruit0 = 0.6;
    const b = part(P, new THREE.Group(), 0.06, 0.5, null, { min: 0.15 });
    part(P, new THREE.Mesh(stemGeo(0.018, 0.022), PM(0xc8a06a)), 0.1, 0.25).scale.set(1, 1.3, 1); P.parts[P.parts.length - 1].o.position.set(0.16, 0, -0.08); P.parts[P.parts.length - 1].s.set(1, 1.3, 1);
    const sm = PM(STEM, { roughness: 0.8 });
    b.add(tube([[0, 0, 0], [0.03, 0.3, 0.02], [-0.02, 0.62, 0], [0.03, 0.95, -0.02], [0, 1.15, 0]], 0.022, sm));
    const ends = [];
    [[0.36, 0], [0.62, 2.2], [0.86, 4.3]].forEach(([y, a]) => { const e = [Math.cos(a) * 0.34, y + 0.12, Math.sin(a) * 0.34]; b.add(tube([[0, y, 0], [Math.cos(a) * 0.18, y + 0.12, Math.sin(a) * 0.18], e], 0.013, sm, 8, 5)); ends.push(e); });
    const lg = leafGeo(0.24, 0.08, { curl: 0.5, prof: 'oval', serr: 0.25, rows: 10 }), lg2 = leafGeo(0.15, 0.055, { curl: 0.4, serr: 0.25, rows: 8 }), lm = leafMat(0x3f8a2a);
    for (let i = 0; i < 14; i++) {
      const y = 0.12 + i * 0.075, a = i * 2.4; const n = new THREE.Group(); n.position.set(0, y, 0); n.rotation.y = a;
      leafAt(n, lg, lm, 0, 0, 0, 0, 1.0 + (i % 3) * 0.15); leafAt(n, lg2, lm, 0, 0.04, 0, 0.7, 1.2); leafAt(n, lg2, lm, 0, 0.04, 0, -0.7, 1.2);
      part(P, n, 0.08 + i * 0.025, 0.3 + i * 0.025, b);
    }
    ends.forEach(e => { const f = smallFlower(0xffdd33, 0.045, 0xffaa00); f.position.set(e[0], e[1] + 0.02, e[2]); f.rotation.x = 0.4; addFlower(P, f, b); });
    const cg = starGeo(5, 1, 0.3), cm = PM(0x3d7a24, { side: THREE.DoubleSide });
    ends.forEach(e => { const mat = fruitMat('tomato'); const m = new THREE.Mesh(geoTomato(), mat); m.position.set(e[0], e[1] - 0.02, e[2]); m.scale.setScalar(0.085); const c = new THREE.Mesh(cg, cm); c.position.y = 0.02; c.scale.setScalar(0.55); m.add(c); addFruit(P, m, mat, b); });
    return P;
  },
  strawberry() {
    const P = newP(); P.fruit0 = 0.62; P.spots = [[-0.45, 0], [0.45, 0]];
    const lg = leafGeo(0.13, 0.085, { curl: 0.15, fold: 0.15, prof: 'round', rows: 12, serr: 0.18 }), lm = leafMat(0x3c8a2e), pm = PM(0x4f8a2c);
    const cg = starGeo(6, 1, 0.35), cm = PM(0x3d7a24, { side: THREE.DoubleSide });
    P.spots.forEach(([x, z], si) => {
      const b = part(P, new THREE.Group(), 0.06, 0.45, null, { min: 0.2 }); b.position.set(x, 0, z);
      for (let i = 0; i < 7; i++) {
        const n = new THREE.Group(); n.rotation.set(0.55 + (i % 2) * 0.2, i * 0.9 + si, 0, 'YXZ');
        const pet = new THREE.Mesh(stemGeo(0.006, 0.008, 5), pm); pet.scale.y = 0.2; n.add(pet);
        const top = new THREE.Group(); top.position.y = 0.2; n.add(top);
        [-0.75, 0, 0.75].forEach(a => leafAt(top, lg, lm, 0, 0, 0, 0, 0.9, a));
        part(P, n, 0.08 + i * 0.03, 0.32 + i * 0.03, b);
      }
      for (let i = 0; i < 2; i++) { const a = si * 2 + i * 3.1; const f = smallFlower(0xffffff, 0.055, 0xffd23f); f.position.set(Math.cos(a) * 0.17, 0.16, Math.sin(a) * 0.17); f.rotation.x = 0.3; addFlower(P, f, b); }
      for (let i = 0; i < 2; i++) {
        const a = si * 2 + i * 3.1 + 0.6, mat = fruitMat('strawberry'); const m = new THREE.Mesh(geoBerry(), mat); m.position.set(Math.cos(a) * 0.24, 0.13, Math.sin(a) * 0.24); m.rotation.z = Math.cos(a) * 0.4; m.rotation.x = -Math.sin(a) * 0.4; m.scale.setScalar(0.1);
        const c = new THREE.Mesh(cg, cm); c.position.y = 0.01; c.scale.setScalar(0.5); m.add(c); addFruit(P, m, mat, b);
      }
    });
    return P;
  },
  cucumber() {
    const P = newP(); P.fruit0 = 0.6;
    const wood = MAT.frame; const tr = new THREE.Group();
    [-0.75, 0.75].forEach(x => { const p = new THREE.Mesh(stemGeo(0.03, 0.035, 6), wood); p.position.set(x, 0, -0.3); p.scale.y = 1.55; tr.add(p); });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.6, 6), wood); bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.5, -0.3); tr.add(bar);
    const sm = PM(0xd9cfb8); for (let i = -3; i <= 3; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1.5, 3), sm); s.position.set(i * 0.21, 0.75, -0.3); tr.add(s); }
    for (let j = 1; j < 4; j++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1.5, 3), sm); s.rotation.z = Math.PI / 2; s.position.set(0, j * 0.37, -0.3); tr.add(s); }
    part(P, tr, 0.08, 0.2);
    const b = part(P, new THREE.Group(), 0.06, 0.5, null, { min: 0.15 });
    const vm = PM(0x5a8f2e, { roughness: 0.8 });
    const v1 = [[0, 0, 0], [-0.3, 0.3, -0.26], [0.2, 0.6, -0.26], [-0.4, 0.95, -0.26], [0.1, 1.3, -0.26], [0.6, 1.45, -0.26]];
    const v2 = [[0, 0, 0], [0.35, 0.25, -0.26], [-0.1, 0.55, -0.26], [0.5, 0.85, -0.26], [-0.2, 1.2, -0.26], [-0.65, 1.42, -0.26]];
    b.add(tube(v1, 0.014, vm, 30, 5), tube(v2, 0.014, vm, 30, 5));
    const lg = leafGeo(0.24, 0.2, { curl: 0.35, fold: 0.15, prof: 'heart', rows: 9, serr: 0.08 }), lm = leafMat(0x3f8a2a);
    const pts = [...v1.slice(1), ...v2.slice(1)];
    pts.forEach(([x, y, z], i) => { const n = new THREE.Group(); n.position.set(x, y, z); [0.4, -0.5].forEach((a, k) => leafAt(n, lg, lm, 0, 0, 0, a + i, 1.25 + k * 0.2)); part(P, n, 0.1 + i * 0.03, 0.35 + i * 0.03, b); });
    [v1[2], v2[3], v1[4], v2[2]].forEach(([x, y, z]) => { const f = smallFlower(0xffd600, 0.06, 0xffa000); f.position.set(x, y + 0.04, z + 0.1); f.rotation.x = 1.2; addFlower(P, f, b); });
    [v1[3], v2[2], v1[2]].forEach(([x, y, z], i) => { const mat = fruitMat('cucumber'); const m = new THREE.Mesh(geoCuc(), mat); m.position.set(x + 0.05, y - 0.02, z + 0.1); m.rotation.z = 0.15 * (i - 1); m.scale.setScalar(1.2); addFruit(P, m, mat, b); });
    return P;
  },
  corn() {
    const P = newP(); P.fruit0 = 0.62; P.flower = [0.5, 9]; P.keepFlowers = true; P.spots = [[-0.6, 0], [0, 0.1], [0.6, 0]];
    const sm = PM(0x86a83c, { roughness: 0.8 }), lg = leafGeo(0.8, 0.06, { curl: 0.55, fold: 0.18, prof: 'blade', rows: 10 }), lm = leafMat(0x5f9a2e);
    const hg = leafGeo(0.3, 0.06, { curl: -0.15, fold: 0.3, prof: 'lance', rows: 6 }), hm = leafMat(0x9cbf5a);
    const tm = PM(0xcfa85a);
    P.spots.forEach(([x, z], si) => {
      const b = part(P, new THREE.Group(), 0.06, 0.6, null, { min: 0.12 }); b.position.set(x, 0, z); b.rotation.y = si * 1.3;
      const st = new THREE.Mesh(stemGeo(0.022, 0.034, 7), sm); st.scale.y = 1.95; b.add(st);
      for (let i = 0; i < 9; i++) part(P, leafAt(new THREE.Group(), lg, lm, 0, 0.15 + i * 0.17, 0, i * Math.PI + (i % 3) * 0.3, 0.45 + (i % 2) * 0.15), 0.08 + i * 0.03, 0.35 + i * 0.03, b);
      const tas = new THREE.Group(); tas.position.y = 1.93;
      for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(stemGeo(0.004, 0.008, 4), tm); s.scale.y = 0.32; s.rotation.set(0.4 + (i % 2) * 0.3, i * 0.8, 0, 'YXZ'); tas.add(s); }
      const s0 = new THREE.Mesh(stemGeo(0.005, 0.01, 4), tm); s0.scale.y = 0.4; tas.add(s0);
      addFlower(P, tas, b);
      const ear = new THREE.Group(); ear.position.set(0.04, 0.95, 0); ear.rotation.z = -0.4;
      const mat = fruitMat('corn'); const cob = new THREE.Mesh(geoCob(), mat); ear.add(cob);
      for (let k = 0; k < 3; k++) leafAt(ear, hg, hm, 0, 0, 0, k * 2.1, 0.08, 0);
      const silk = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.09, 6), PM(0xb5793a)); silk.position.y = 0.33; ear.add(silk);
      ear.scale.setScalar(1.2);
      addFruit(P, ear, mat, b);
    });
    return P;
  },
  watermelon() {
    const P = newP(); P.fruit0 = 0.6;
    const b = part(P, new THREE.Group(), 0.06, 0.5, null, { min: 0.2 });
    const vm = PM(0x5a8f2e, { roughness: 0.8 });
    const vines = [[[0, 0.03, 0], [0.4, 0.03, 0.3], [0.8, 0.03, 0.1], [0.95, 0.03, -0.4]], [[0, 0.03, 0], [-0.5, 0.03, -0.2], [-0.85, 0.03, 0.2], [-0.7, 0.03, 0.75]], [[0, 0.03, 0], [0.1, 0.03, -0.5], [-0.3, 0.03, -0.85], [-0.9, 0.03, -0.75]]];
    vines.forEach(v => b.add(tube(v, 0.015, vm, 16, 5)));
    const lg = leafGeo(0.28, 0.24, { curl: 0.15, fold: 0.1, prof: 'heart', rows: 10, serr: 0.3 }), lm = leafMat(0x3a7f2a);
    let i = 0; vines.forEach(v => v.slice(1).forEach(([x, y, z]) => { for (let k = 0; k < 2; k++) { const n = new THREE.Group(); n.position.set(x + rand(-0.15, 0.15), 0.03, z + rand(-0.15, 0.15)); leafAt(n, lg, lm, 0, 0, 0, i * 1.9, 1.05 + k * 0.2); part(P, n, 0.08 + i * 0.025, 0.35 + i * 0.025, b); i++; } }));
    [vines[0][1], vines[1][2], vines[2][1]].forEach(([x, , z]) => { const f = smallFlower(0xffd600, 0.06, 0xffa000); f.position.set(x, 0.12, z); addFlower(P, f, b); });
    [[-0.45, 0.25, 0.3], [0.45, -0.3, -0.5]].forEach(([x, z, r]) => { const mat = fruitMat('watermelon'); const m = new THREE.Mesh(geoMelon(), mat); m.position.set(x, 0, z); m.rotation.y = r; m.scale.setScalar(0.24); addFruit(P, m, mat, b); });
    return P;
  },
  grapes() {
    const P = newP(); P.fruit0 = 0.55; P.flower = null;
    const wood = MAT.frame, tr = new THREE.Group();
    const post = new THREE.Mesh(stemGeo(0.045, 0.055, 7), wood); post.position.set(0, 0, -0.22); post.scale.y = 1.85; tr.add(post);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.1, 6), wood); bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.78, -0.22); tr.add(bar);
    part(P, tr, 0.08, 0.2);
    const b = part(P, new THREE.Group(), 0.06, 0.5, null, { min: 0.15 });
    const bm = PM(0x6b4a2f, { roughness: 1 });
    b.add(tube([[0, 0, 0], [0.06, 0.5, -0.1], [-0.05, 1.0, -0.14], [0.04, 1.5, -0.16], [0, 1.72, -0.18]], 0.035, bm, 16, 6));
    const arms = [[[0, 1.72, -0.18], [-0.5, 1.82, -0.15], [-1.0, 1.76, -0.14]], [[0, 1.72, -0.18], [0.5, 1.82, -0.15], [1.0, 1.76, -0.14]]];
    arms.forEach(a => b.add(tube(a, 0.022, bm, 12, 5)));
    const lg = leafGeo(0.24, 0.24, { curl: 0.2, fold: 0.12, prof: 'heart', rows: 10, serr: 0.32 }), lm = leafMat(0x4a8f30);
    for (let i = 0; i < 22; i++) { const x = -0.95 + i * 0.09, n = new THREE.Group(); n.position.set(x, 1.8 + Math.sin(i) * 0.04, -0.15 + (i % 2 ? 0.05 : -0.05)); leafAt(n, lg, lm, 0, 0, 0, (i % 2 ? 0.3 : Math.PI - 0.3) + rand(-0.3, 0.3), 0.6 + (i % 3) * 0.35); part(P, n, 0.12 + (Math.abs(x) * 0.15), 0.4 + Math.abs(x) * 0.15, b); }
    const gg = grapeGeo(), stm = PM(0x6b5a2f);
    [-0.62, 0.05, 0.68].forEach((x, bi) => {
      const mat = fruitMat('grapes'); const grp = new THREE.Group(); grp.position.set(x, 1.72, -0.05);
      const placements = []; for (let L = 0; L < 7; L++) { const n = Math.max(1, Math.round(7 * (1 - L / 7))), rr = 0.065 * (1 - L / 8) + 0.012; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + L * 0.7; placements.push([Math.cos(a) * rr, -0.06 - L * 0.045, Math.sin(a) * rr]); } }
      const im = new THREE.InstancedMesh(gg, mat, placements.length), mm = new THREE.Matrix4();
      placements.forEach((p, i) => { mm.compose(V3(...p), new THREE.Quaternion(), V3(0.034, 0.038, 0.034)); im.setMatrixAt(i, mm); });
      grp.add(im); const s = new THREE.Mesh(stemGeo(0.006, 0.006, 4), stm); s.rotation.x = Math.PI; s.scale.y = 0.08; grp.add(s);
      grp.scale.setScalar(1.25);
      addFruit(P, grp, mat, b);
    });
    return P;
  },
  apple() { return treeBuilder('apple'); },
  mango() { return treeBuilder('mango'); },
  golden() { return treeBuilder('golden'); },
  dragon() {
    const P = newP(); P.fruit0 = 0.6;
    const tr = new THREE.Group(); const cm = PM(0x9e9a92, { roughness: 1 });
    const post = new THREE.Mesh(stemGeo(0.05, 0.06, 8), cm); post.scale.y = 1.5; tr.add(post);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 6, 20), PM(0x3a3a3a)); ring.rotation.x = Math.PI / 2; ring.position.y = 1.5; tr.add(ring);
    part(P, tr, 0.08, 0.2);
    const b = part(P, new THREE.Group(), 0.06, 0.5, null, { min: 0.15 });
    const sm = PM(0x5f9e52, { roughness: 0.7, flatShading: true });
    b.add(tube([[0.07, 0, 0.05], [0.08, 0.5, 0.06], [-0.06, 1.0, 0.07], [0.05, 1.45, 0.02], [0, 1.58, 0]], 0.05, sm, 20, 3));
    const tips = [];
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + 0.3, c = Math.cos(a), s = Math.sin(a);
      const pts = [[0, 1.56, 0], [c * 0.32, 1.7, s * 0.32], [c * 0.62, 1.45, s * 0.62], [c * 0.72, 1.08, s * 0.72]];
      const t = tube(pts, 0.04, sm, 16, 3); part(P, t, 0.15 + i * 0.04, 0.45 + i * 0.03, b); tips.push(pts[3]);
    }
    const pg = leafGeo(0.16, 0.045, { curl: -0.3, fold: 0.1, prof: 'oval', rows: 6 }), pmw = leafMat(0xfffbef), pmy = leafMat(0xe8f0a0);
    tips.slice(0, 3).forEach(([x, y, z]) => { const f = new THREE.Group(); f.position.set(x, y, z); for (let k = 0; k < 12; k++) leafAt(f, pg, k % 2 ? pmw : pmy, 0, 0, 0, k * 0.52, 0.5 + (k % 2) * 0.3); const c = new THREE.Mesh(GC.fc || (GC.fc = new THREE.SphereGeometry(0.22, 8, 6)), PM(0xfff176)); c.scale.setScalar(0.12); f.add(c); f.rotation.x = Math.PI; addFlower(P, f, b); });
    const bg = bractGeo();
    tips.slice(0, 3).forEach(([x, y, z]) => {
      const mat = fruitMat('dragon'), mat2 = new THREE.MeshStandardMaterial({ color: 0x7cb342, vertexColors: true, side: THREE.DoubleSide, roughness: 0.5 });
      const m = new THREE.Mesh(geoDragon(), mat); m.position.set(x, y, z);
      for (let k = 0; k < 10; k++) { const yy = -0.4 - (k % 3) * 0.55; leafAt(m, bg, mat2, Math.cos(k * 1.3) * 0.85, yy, Math.sin(k * 1.3) * 0.85, k * 1.3 + Math.PI / 2, -0.9 - (k % 3) * 0.2); }
      m.scale.setScalar(0.1); addFruit(P, m, mat, b, { mat2 });
    });
    return P;
  },
};
function bractGeo() {
  if (GC.bract) return GC.bract; const g = leafGeo(0.7, 0.28, { curl: 0.3, fold: 0.2, prof: 'oval', rows: 6 }).clone();
  const c = g.attributes.color, p = g.attributes.position;
  for (let i = 0; i < c.count; i++) { const tt = p.getY(i) / 0.7; const col = new THREE.Color(0xe9216b).lerp(new THREE.Color(0x9ccc65), smooth(ramp(tt, 0.4, 1))); c.setXYZ(i, col.r, col.g, col.b); }
  return GC.bract = g;
}
function treeBuilder(kind) {
  const P = newP(); P.fruit0 = 0.6; P.flower = [0.47, 0.64];
  const b = part(P, new THREE.Group(), 0.07, 0.56, null, { min: 0.1 });
  const barkC = kind === 'golden' ? 0xe6dcc6 : kind === 'mango' ? 0x5b4030 : 0x6e4b30;
  const bm = PM(barkC, { roughness: 1 });
  const h = kind === 'mango' ? 1.2 : 1.25;
  const tr = new THREE.Mesh(stemGeo(kind === 'mango' ? 0.08 : 0.07, kind === 'mango' ? 0.13 : 0.11, 8), bm); tr.scale.y = h; b.add(tr);
  if (kind === 'golden') for (let i = 0; i < 6; i++) { const mk = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.02), PM(0x5a4a3a)); mk.position.set(0, 0.2 + i * 0.17, 0.085); mk.rotation.y = i; b.add(mk); }
  for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.4, br = new THREE.Mesh(stemGeo(0.03, 0.05, 6), bm); br.position.set(0, 0.85 + i * 0.1, 0); br.rotation.set(0.75, a, 0, 'YXZ'); br.scale.y = 0.7; b.add(br); }
  const tex = kind === 'mango' ? TEX.leafLong : kind === 'golden' ? TEX.leafGold : TEX.leafRound;
  const tint = kind === 'mango' ? 0xdfeacc : 0xffffff, core = kind === 'golden' ? 0x8c9a2a : kind === 'mango' ? 0x1f4a1a : 0x2b5e22;
  const clusters = kind === 'mango'
    ? [[0, 1.95, 0, 0.62], [0.55, 1.65, 0.2, 0.55], [-0.5, 1.7, 0.25, 0.55], [0.15, 1.65, -0.55, 0.55], [-0.3, 1.6, -0.4, 0.5], [0.3, 2.25, 0.05, 0.45]]
    : [[0, 1.95, 0, 0.6], [0.5, 1.7, 0.25, 0.5], [-0.5, 1.72, 0.2, 0.52], [0.1, 1.68, -0.5, 0.5], [-0.15, 2.3, -0.1, 0.42]];
  clusters.forEach(([x, y, z, r], i) => {
    const f = makeFoliage(r, kind === 'mango' ? 52 : 44, tex, tint, kind.length * 100 + i, core, 0.82); f.position.set(x, y, z);
    if (kind === 'golden') f.children[1].material = foliageMat(tex, 0xffffff, 0x6a5a00);
    part(P, f, 0.22 + i * 0.04, 0.5 + i * 0.03, b);
  });
  const R = mulberry32(kind.length * 7);
  const surf = (yMin, yMax) => { const c = clusters[Math.floor(R() * clusters.length)]; let d; do { d = V3(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1); } while (d.length() > 1 || d.length() < 0.2 || d.y < yMin || d.y > yMax); d.normalize(); return V3(c[0], c[1], c[2]).addScaledVector(d, c[3] * 0.92); };
  const blossomC = kind === 'mango' ? 0xf0e0a0 : kind === 'golden' ? 0xfffbe6 : 0xffe1ec;
  for (let i = 0; i < 18; i++) {
    const p = surf(-0.2, 1);
    if (kind === 'mango') { const pan = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 6), PM(0xe8d27a, { roughness: 0.9 })); pan.position.copy(p); pan.position.y += 0.08; addFlower(P, pan, b); }
    else { const f = smallFlower(blossomC, 0.05, kind === 'golden' ? 0xffd54f : 0xffeb3b); f.position.copy(p); f.lookAt(p.clone().multiplyScalar(2)); f.rotateX(Math.PI / 2); addFlower(P, f, b); }
  }
  const n = PLANTS[kind].n;
  for (let i = 0; i < n; i++) {
    const p = surf(-0.85, 0.05), mat = fruitMat(kind);
    if (kind === 'golden') { mat.metalness = 0.2; mat.roughness = 0.3; }
    if (kind === 'mango') { const st = new THREE.Mesh(stemGeo(0.006, 0.006, 4), PM(0x5b4a2a)); st.position.copy(p); st.rotation.x = Math.PI; st.scale.y = 0.14; b.add(st); p.y -= 0.14; }
    const m = new THREE.Mesh(kind === 'mango' ? geoMango() : geoApple(), mat); m.position.copy(p); m.rotation.y = R() * 6;
    if (kind !== 'mango') { const st = new THREE.Mesh(stemGeo(0.08, 0.08, 4), PM(0x4a3520)); st.scale.y = 0.35; st.position.y = -0.25; m.add(st); const lf = new THREE.Mesh(leafGeo(0.9, 0.35, { curl: 0.3 }), leafMat(0x4f9a2c)); lf.position.y = -0.05; lf.rotation.set(1.1, 0.5, 0); m.add(lf); }
    m.scale.setScalar(kind === 'mango' ? 0.1 : 0.09);
    addFruit(P, m, mat, b);
  }
  if (kind === 'golden') {
    const sg = new THREE.BufferGeometry(), pts = []; for (let i = 0; i < 40; i++) { const p = surf(-1, 1); pts.push(p.x * 1.2, p.y + rand(-0.2, 0.4), p.z * 1.2); }
    sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const sp = new THREE.Points(sg, new THREE.PointsMaterial({ map: TEX.sparkle, color: 0xfff3a0, size: 0.18, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    part(P, sp, 0.4, 0.6, b); P.extra.push(sp);
  }
  return P;
}

const UNRIPE = {}, RIPE = {};
PLANT_KEYS.forEach(k => { UNRIPE[k] = new THREE.Color(PLANTS[k].unripe); RIPE[k] = new THREE.Color(PLANTS[k].ripe); });
const GOLD = new THREE.Color(0xffc21a), CYAN = new THREE.Color(0x40e0ff), WHITE = new THREE.Color(0xffffff), MANGO_GREEN = new THREE.Color(0x7cb342);
const _c = new THREE.Color();
let sproutGeo = null;
const VIS = { carrot: 1.6, tomato: 1.3, strawberry: 1.8, cucumber: 1.2, corn: 1.15, watermelon: 1.3, grapes: 1.15, apple: 1.5, mango: 1.45, dragon: 1.3, golden: 1.5 };

class Plant {
  constructor(plot, d) {
    this.plot = plot; this.type = d.t; this.def = PLANTS[d.t]; this.g = d.g || 0;
    this.fruitsData = d.f || rollFruits(d.t);
    this.P = BUILD[d.t]();
    if (this.P.fruits.length !== this.def.n) console.warn('fruit count mismatch', d.t, this.P.fruits.length);
    this.group = new THREE.Group(); this.group.position.y = SOIL_Y; this.group.rotation.y = [0, Math.PI / 2, Math.PI, -Math.PI / 2][plot.i % 4] * (this.type === 'cucumber' || this.type === 'grapes' ? 0 : 1);
    this.group.add(this.P.root);
    this.addSeedling();
    this.P.root.scale.setScalar(VIS[this.type] || 1);
    plot.group.add(this.group);
    shadowAll(this.P.root, true, true);
    this.group.traverse(m => { if (m.isMesh || m.isInstancedMesh) m.userData = { kind: 'plant', plot }; });
    this.P.fruits.forEach((F, i) => F.o.traverse(m => { if (m.isMesh || m.isInstancedMesh) m.userData = { kind: 'fruit', plot, idx: i }; }));
    this.phase = Math.random() * 6; this.stage = stageOf(this.g, this.P); this.wasRipe = this.g >= 1; this.born = 0;
    this.apply(0);
  }
  addSeedling() {
    const P = this.P;
    if (!sproutGeo) sproutGeo = leafGeo(0.07, 0.035, { curl: 0.1, fold: 0.2 });
    const moundM = PM(0x4b301b, { roughness: 1 }), seedM = PM(this.def.seed, { roughness: 0.5 }), cm = leafMat(0x7cc24a), sm = PM(0x8bc34a);
    P.spots.forEach(([x, z]) => {
      const mound = new THREE.Mesh(GC.mound || (GC.mound = new THREE.SphereGeometry(0.16, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2)), moundM); mound.scale.y = 0.35; mound.position.set(x, 0, z);
      part(P, mound, -1, -0.5, null, { fade: [0.25, 0.4] });
      const seed = new THREE.Mesh(GC.seed || (GC.seed = new THREE.SphereGeometry(0.025, 8, 6)), seedM); seed.scale.set(1, 0.6, 1.4); seed.position.set(x, 0.045, z);
      part(P, seed, -1, -0.5, null, { fade: [0.05, 0.1] });
      const sp = new THREE.Group(); sp.position.set(x, 0.03, z);
      const st = new THREE.Mesh(stemGeo(0.005, 0.007, 4), sm); st.scale.y = 0.07; sp.add(st);
      leafAt(sp, sproutGeo, cm, 0, 0.065, 0, 0, 1.0); leafAt(sp, sproutGeo, cm, 0, 0.065, 0, Math.PI, 1.0);
      part(P, sp, 0.04, 0.14, null, { fade: [0.3, 0.42] });
    });
  }
  ripeIdx() { if (this.g < 1) return []; const r = []; this.fruitsData.forEach((f, i) => { if (!f.p) r.push(i); }); return r; }
  apply(time) {
    const g = this.g, P = this.P;
    for (const p of P.parts) {
      let s = ramp(g, p.a, p.b), k = smooth(s);
      if (p.min != null) k = g >= p.a ? p.min + (1 - p.min) * k : 0;
      if (p.fade) k *= 1 - smooth(ramp(g, p.fade[0], p.fade[1]));
      if (p.a < 0) k = p.fade ? 1 - smooth(ramp(g, p.fade[0], p.fade[1])) : 1;
      p.o.visible = k > 0.003; if (p.o.visible) p.o.scale.copy(p.s).multiplyScalar(Math.max(k, 0.0001));
    }
    if (P.flower) {
      const k = smooth(ramp(g, P.flower[0], P.flower[0] + 0.07)) * (P.keepFlowers ? 1 : 1 - smooth(ramp(g, P.flower[1] - 0.03, P.flower[1] + 0.05)));
      for (const f of P.flowers) { f.o.visible = k > 0.01; f.o.scale.copy(f.s).multiplyScalar(Math.max(k, 0.0001)); }
    }
    const ripeK = ramp(g, P.fruit0 + (1 - P.fruit0) * 0.4, 1);
    const pulse = g >= 1 ? 1 + 0.045 * Math.sin(time * 4 + this.phase) : 1;
    P.fruits.forEach((F, i) => {
      const fd = this.fruitsData[i];
      if (fd.p || g < P.fruit0) { F.o.visible = false; if (F.hideOnPick && fd.p) F.hideOnPick.visible = false; return; }
      F.o.visible = true;
      const k = lerp(0.12, 1, smooth(ramp(g, P.fruit0, 0.97))) * fd.s * (fd.m === 'giant' ? 1.6 : 1) * pulse;
      F.o.scale.copy(F.s).multiplyScalar(k);
      const mat = F.mat;
      mat.color.lerpColors(UNRIPE[this.type], RIPE[this.type], ripeK);
      if (this.type === 'golden') { mat.metalness = 0.2 + 0.65 * ripeK; mat.roughness = 0.45 - 0.2 * ripeK; mat.emissive.setHex(0x3a2800); mat.emissiveIntensity = ripeK; }
      if (F.mat2) F.mat2.color.lerpColors(MANGO_GREEN, WHITE, ripeK);
      const mk = smooth(ramp(ripeK, 0.55, 1));
      if (fd.m && mk > 0) {
        if (fd.m === 'golden') { mat.color.lerp(GOLD, mk); mat.metalness = 0.85 * mk; mat.roughness = 0.4 - 0.18 * mk; mat.emissive.copy(GOLD); mat.emissiveIntensity = 0.12 * mk; }
        else if (fd.m === 'rainbow') { _c.setHSL((time * 0.25 + i * 0.17) % 1, 0.9, 0.55); mat.color.lerp(_c, mk); mat.emissive.copy(_c); mat.emissiveIntensity = 0.35 * mk; }
        else if (fd.m === 'glowing') { mat.emissive.copy(this.type === 'golden' ? GOLD : CYAN); mat.emissiveIntensity = (0.55 + 0.35 * Math.sin(time * 5 + i)) * mk; }
        if (!F.spark && mk > 0.6 && fd.m !== 'giant') { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.sparkle, color: fd.m === 'glowing' ? 0x80f0ff : 0xfff2a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.raycast = () => { }; sp.scale.setScalar(0.45 / F.s.x); F.o.add(sp); F.spark = sp; }
        if (F.spark) { F.spark.material.rotation = time * 1.5; F.spark.material.opacity = 0.5 + 0.5 * Math.sin(time * 6 + i); }
      } else if (fd.m === undefined || !fd.m) { if (this.type !== 'golden') { mat.emissiveIntensity = 0; mat.metalness = 0; } if (F.spark) { F.o.remove(F.spark); F.spark = null; } }
    });
    for (const e of P.extra) e.rotation.y = time * 0.3;
    const w = WEATHER.wind || 1;
    P.root.rotation.z = Math.sin(time * 1.3 + this.phase) * 0.02 * w; P.root.rotation.x = Math.cos(time * 1.1 + this.phase) * 0.015 * w;
    if (this.born < 1) { this.born = Math.min(1, this.born + 0.05); }
  }
  regrow() { this.g = this.def.regG; this.fruitsData = rollFruits(this.type); this.wasRipe = false; this.P.fruits.forEach(F => { if (F.spark) { F.o.remove(F.spark); F.spark = null; } if (F.hideOnPick) F.hideOnPick.visible = true; }); }
  dispose() { this.plot.group.remove(this.group); this.group.traverse(m => { if (m.geometry && m.geometry.type === 'TubeGeometry') m.geometry.dispose(); }); }
}
function stageOf(g, P) {
  if (g < 0.06) return 'seed'; if (g < 0.2) return 'sprout'; if (g < 0.4) return 'young';
  if (g < P.fruit0) return P.flower && g >= P.flower[0] ? 'flower' : 'grown';
  if (g < 1) return 'fruit'; return 'ripe';
}
function rollFruits(type) {
  const n = PLANTS[type].n, out = [];
  const catK = state && state.pets && state.pets.includes('cat') ? 1.5 : 1;
  for (let i = 0; i < n; i++) {
    let m = null; const r = Math.random();
    let acc = 0; for (const k of ['rainbow', 'golden', 'glowing', 'giant']) { acc += MUTS[k].chance * catK * (k === 'glowing' && WEATHER.cur === 'storm' ? 3 : 1); if (r < acc) { m = k; break; } }
    out.push({ s: +(0.85 + Math.pow(Math.random(), 2) * 0.5).toFixed(2), m, p: false });
  }
  return out;
}
const fruitValue = (type, fd) => Math.max(1, Math.round(PLANTS[type].sell / PLANTS[type].n * fd.s * (fd.m ? MUTS[fd.m].mult : 1)));
