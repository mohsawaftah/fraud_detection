
// ================= WORLD =================
const QUALITY = {
  low: { shadows: false, shadowSize: 1024, grass: 0, pr: 1, lights: false, aa: false },
  medium: { shadows: true, shadowSize: 1024, grass: 3500, pr: 1.5, lights: true, aa: true },
  high: { shadows: true, shadowSize: 2048, grass: 9000, pr: 2, lights: true, aa: true },
};
let Q = QUALITY.high;
let renderer, scene, camera, sun, hemi, ambient, skyMesh, skyMat, stars, moon, rainbowArc, groundMesh, grassMesh, grassMat;
const clouds = [], lamps = [], pickables = [], plots = [];
const colliders = { segs: [], boxes: [], circles: [] };
const shops = {};
const FENCE = 9.8, GATE = 1.4, PITCH = 2.75, PLOT = 2.3, SOIL_Y = 0.24;
const GATES = [{ x: 0, z: FENCE, nx: 0, nz: 1 }, { x: -FENCE, z: 0, nx: -1, nz: 0 }, { x: FENCE, z: 0, nx: 1, nz: 0 }];
const MAT = {};

function std(color, o = {}) { return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.8, metalness: 0 }, o)); }
function shadowAll(o, cast = true, recv = true) { o.traverse(m => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = recv; } }); return o; }
function box(w, h, d, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); if (parent) parent.add(m); return m; }
function cyl(rt, rb, h, mat, seg = 10, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); if (parent) parent.add(m); return m; }
function sph(r, mat, x = 0, y = 0, z = 0, parent, ws = 16, hs = 12) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), mat); m.position.set(x, y, z); if (parent) parent.add(m); return m; }

function initRenderer(canvas, qname) {
  Q = QUALITY[qname] || QUALITY.high;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: Q.aa, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, Q.pr));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.shadowMap.enabled = Q.shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xbfe3ff, 50, 170);
  camera = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.1, 600);
  camera.position.set(0, 9, 22);
}
function setQuality(qname) {
  Q = QUALITY[qname] || QUALITY.high;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, Q.pr));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.shadowMap.enabled = Q.shadows; sun.castShadow = Q.shadows;
  if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  sun.shadow.mapSize.set(Q.shadowSize, Q.shadowSize);
  scene.traverse(o => { if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); } });
  if (grassMesh) grassMesh.count = Math.min(Q.grass, grassMesh.userData.max);
  lamps.forEach(l => { if (l.light) l.light.visible = Q.lights; });
}

function buildLights() {
  hemi = new THREE.HemisphereLight(0xcfe8ff, 0x5d7a3a, 0.9); scene.add(hemi);
  ambient = new THREE.AmbientLight(0xffffff, 0.12); scene.add(ambient);
  sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
  sun.castShadow = Q.shadows; sun.shadow.mapSize.set(Q.shadowSize, Q.shadowSize);
  const sc = sun.shadow.camera; sc.left = -26; sc.right = 26; sc.top = 26; sc.bottom = -26; sc.near = 1; sc.far = 140;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun); scene.add(sun.target);
}

function buildSky() {
  skyMat = new THREE.ShaderMaterial({
    uniforms: { top: { value: new THREE.Color(0x3f8fe0) }, horizon: { value: new THREE.Color(0xbfe3ff) }, bottom: { value: new THREE.Color(0x9cc78a) }, sunDir: { value: V3(0, 1, 0) }, sunCol: { value: new THREE.Color(0xfff0c0) }, sunVis: { value: 1 }, flash: { value: 0 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position = p.xyww; }`,
    fragmentShader: `uniform vec3 top,horizon,bottom,sunDir,sunCol; uniform float sunVis,flash; varying vec3 vDir;
      void main(){ vec3 d = normalize(vDir); float h = d.y;
        vec3 col = h > 0. ? mix(horizon, top, pow(clamp(h,0.,1.), 0.55)) : mix(horizon, bottom, clamp(-h*4.,0.,1.));
        float s = max(dot(d, normalize(sunDir)), 0.);
        col += sunCol * sunVis * (pow(s, 900.)*6. + pow(s, 14.)*0.35 + pow(s,3.)*0.08);
        col += vec3(0.75,0.8,1.) * flash;
        gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  skyMesh = new THREE.Mesh(new THREE.SphereGeometry(450, 32, 16), skyMat); skyMesh.renderOrder = -10; skyMesh.frustumCulled = false; scene.add(skyMesh);
  // stars
  const sg = new THREE.BufferGeometry(), sp = [];
  const R = mulberry32(99);
  for (let i = 0; i < 900; i++) { const u = R() * 2 - 1, a = R() * Math.PI * 2, y = Math.abs(u) * 0.95 + 0.05, r = Math.sqrt(1 - y * y); sp.push(Math.cos(a) * r * 400, y * 400, Math.sin(a) * r * 400); }
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  stars.frustumCulled = false; scene.add(stars);
  moon = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), new THREE.MeshBasicMaterial({ color: 0xf4f1de, fog: false, transparent: true })); scene.add(moon);
  // clouds
  const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.95, fog: false });
  MAT.cloud = cm;
  for (let i = 0; i < 16; i++) {
    const c = new THREE.Group(); const n = randi(5, 9);
    for (let k = 0; k < n; k++) { const s = sph(rand(4, 8), cm, rand(-10, 10), rand(-1, 2), rand(-4, 4), c, 12, 8); s.scale.y = 0.6; }
    const a = rand(0, Math.PI * 2), r = rand(60, 170);
    c.position.set(Math.cos(a) * r, rand(55, 80), Math.sin(a) * r); c.userData.speed = rand(0.6, 1.4);
    scene.add(c); clouds.push(c);
  }
  // rainbow
  rainbowArc = new THREE.Group();
  const cols = [0xff3b30, 0xff9500, 0xffcc00, 0x4cd964, 0x34aadc, 0x5856d6, 0xaf52de];
  cols.forEach((c, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(90 - i * 2.2, 1.1, 6, 80, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, fog: false, depthWrite: false })); rainbowArc.add(m); });
  rainbowArc.position.set(10, -8, -170); scene.add(rainbowArc);
}

function groundHeight(x, z) {
  const r = Math.hypot(x, z); if (r < 42) return 0;
  const k = smooth(ramp(r, 42, 95));
  return k * (4 + Math.sin(x * 0.045) * 4 + Math.cos(z * 0.05 + 1) * 4 + Math.sin((x + z) * 0.11) * 1.5) + k * k * 6;
}

function buildGround() {
  const geo = new THREE.PlaneGeometry(320, 320, 120, 120); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, groundHeight(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();
  MAT.ground = new THREE.MeshStandardMaterial({ map: TEX.grass, roughness: 1, color: 0xffffff });
  groundMesh = new THREE.Mesh(geo, MAT.ground); groundMesh.receiveShadow = true; groundMesh.userData.kind = 'ground';
  scene.add(groundMesh); pickables.push(groundMesh);
  // paths
  MAT.path = new THREE.MeshStandardMaterial({ map: TEX.path, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const path = (x1, z1, x2, z2, w) => {
    const len = Math.hypot(x2 - x1, z2 - z1), tex = TEX.path.clone(); tex.needsUpdate = true; tex.repeat.set(1, len / 3);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), MAT.path.clone()); m.material.map = tex;
    m.rotation.x = -Math.PI / 2; m.rotation.z = Math.atan2(x2 - x1, z2 - z1) + Math.PI; m.position.set((x1 + x2) / 2, 0.015, (z1 + z2) / 2); m.receiveShadow = true; scene.add(m);
  };
  path(0, FENCE - 0.3, 0, 22, 2.6); path(-FENCE + 0.3, 0, -14.5, 0, 2.6); path(FENCE - 0.3, 0, 14.5, 0, 2.6);
  path(0, -FENCE, 0, -16, 2.2);
  path(-8.3, -8.3, 8.3, -8.3, 1.4); path(-8.3, 8.3, 8.3, 8.3, 1.4); path(-8.3, -8.3, -8.3, 8.3, 1.4); path(8.3, -8.3, 8.3, 8.3, 1.4);
}

function buildGrass() {
  const max = QUALITY.high.grass;
  const geo = new THREE.PlaneGeometry(0.09, 0.42, 1, 3); geo.translate(0, 0.21, 0);
  const pos = geo.attributes.position, cols = [];
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 0.42; pos.setX(i, pos.getX(i) * (1 - y * 0.85)); const c = lerp(0.6, 1.25, y); cols.push(c * 0.6, c * 0.92, c * 0.33); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  grassMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  grassMat.userData.u = { uTime: { value: 0 }, uWind: { value: 1 } };
  grassMat.onBeforeCompile = sh => {
    sh.uniforms.uTime = grassMat.userData.u.uTime; sh.uniforms.uWind = grassMat.userData.u.uWind;
    sh.vertexShader = 'uniform float uTime; uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec2 ip = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
      #else
        vec2 ip = vec2(0.);
      #endif
      float hh = max(position.y, 0.0);
      transformed.x += sin(uTime*1.9 + ip.x*0.35 + ip.y*0.22) * 0.18 * hh * uWind;
      transformed.z += cos(uTime*1.4 + ip.x*0.21) * 0.09 * hh * uWind;`);
  };
  grassMesh = new THREE.InstancedMesh(geo, grassMat, max); grassMesh.receiveShadow = true; grassMesh.userData.max = max;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V3(), p = V3(), e = new THREE.Euler();
  const R = mulberry32(3); let n = 0, tries = 0;
  while (n < max && tries < max * 6) {
    tries++;
    const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 40, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(x) < 8.2 && Math.abs(z) < 8.2) continue; // plot area
    if (Math.abs(x) < 1.6 && z > 8 && z < 22) continue;
    if (Math.abs(z) < 1.6 && Math.abs(x) > 8 && Math.abs(x) < 15) continue;
    if (Math.abs(x) > 13.5 && Math.abs(x) < 21.5 && Math.abs(z) < 4.2) continue; // shops
    if (Math.abs(x) < 6 && z < -14 && z > -26) continue; // barn
    if (Math.hypot(x - 15, z - 15) < 3.8) continue; // pond
    const near = ramp(r, 8, 30);
    if (R() < near * 0.55) continue;
    e.set(0, R() * Math.PI, (R() - 0.5) * 0.3); q.setFromEuler(e); const sc = 0.45 + R() * 0.45; s.set(sc, sc * (0.7 + R() * 0.7), sc);
    p.set(x, 0, z); m.compose(p, q, s); grassMesh.setMatrixAt(n++, m);
  }
  grassMesh.userData.max = n; grassMesh.count = Math.min(Q.grass, n);
  scene.add(grassMesh);
}

// ---------- foliage cluster (leaf cards with spherical normals) ----------
function foliageGeo(radius, count, seed = 1, flatten = 1) {
  const R = mulberry32(seed), P = [], N = [], U = [], I = [];
  const right = V3(), up = V3(), c = V3(), nrm = V3(), tmp = V3();
  for (let i = 0; i < count; i++) {
    let dx, dy, dz; do { dx = R() * 2 - 1; dy = R() * 2 - 1; dz = R() * 2 - 1; } while (dx * dx + dy * dy + dz * dz > 1);
    c.set(dx, dy * flatten, dz).normalize().multiplyScalar(radius * (0.45 + 0.55 * Math.sqrt(R())));
    const sz = radius * (0.55 + R() * 0.45);
    tmp.set(R() - 0.5, R() - 0.5, R() - 0.5).normalize();
    right.crossVectors(tmp, V3(0, 1, 0)).normalize(); if (right.lengthSq() < 0.01) right.set(1, 0, 0);
    up.crossVectors(right, tmp).normalize();
    nrm.copy(c).normalize();
    const b = P.length / 3;
    for (const [sx, sy, u, v] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) {
      P.push(c.x + (right.x * sx + up.x * sy) * sz / 2, c.y + (right.y * sx + up.y * sy) * sz / 2, c.z + (right.z * sx + up.z * sy) * sz / 2);
      N.push(nrm.x, nrm.y + 0.25, nrm.z); U.push(u, v);
    }
    I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  g.computeBoundingSphere(); return g;
}
const foliageMats = {};
function foliageMat(tex, tint = 0xffffff, emissive = 0x000000) {
  const k = tex.uuid + tint + '_' + emissive; if (foliageMats[k]) return foliageMats[k];
  return foliageMats[k] = new THREE.MeshStandardMaterial({ map: tex, color: tint, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85, emissive, emissiveIntensity: emissive ? 0.25 : 0 });
}
function makeFoliage(radius, count, tex, tint, seed, coreColor = 0x2b5e22, flatten = 0.85) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(radius * 0.62, 1), std(coreColor, { roughness: 1 })); core.scale.y = flatten; g.add(core);
  const f = new THREE.Mesh(foliageGeo(radius, count, seed, flatten), foliageMat(tex, tint)); g.add(f);
  return g;
}

// ---------- decor ----------
function makeTree(kind, seed) {
  const g = new THREE.Group(), R = mulberry32(seed);
  const bark = MAT.bark || (MAT.bark = std(0x6b4a2f, { roughness: 1 }));
  if (kind === 'pine') {
    cyl(0.18, 0.28, 2, bark, 7, 0, 1, 0, g);
    for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(2.2 - i * 0.45, 2.2, 9), std(i % 2 ? 0x3d8a45 : 0x45964c, { roughness: 1, flatShading: true })); c.position.y = 2 + i * 1.1; g.add(c); }
  } else {
    const h = 2.4 + R() * 1.4;
    const tr = cyl(0.2, 0.34, h, bark, 8, 0, h / 2, 0, g);
    for (let i = 0; i < 3; i++) { const b = cyl(0.07, 0.12, 1.4, bark, 6, 0, 0, 0, g); const a = i * 2.1 + R(); b.position.set(Math.cos(a) * 0.35, h * 0.85, Math.sin(a) * 0.35); b.rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8); }
    const tint = kind === 'birch' ? 0xd8f0a0 : 0xffffff;
    for (let i = 0; i < 5; i++) {
      const r = 1.1 + R() * 0.7; const f = makeFoliage(r, 46, TEX.leafRound, tint, seed * 10 + i);
      const a = R() * Math.PI * 2, d = i === 0 ? 0 : 0.9 + R() * 0.5; f.position.set(Math.cos(a) * d, h + 0.6 + R() * 1.1 + (i === 0 ? 0.6 : 0), Math.sin(a) * d); g.add(f);
    }
  }
  return shadowAll(g, true, true);
}
function makeBush(seed, tint = 0xffffff) {
  const g = new THREE.Group(), R = mulberry32(seed);
  for (let i = 0; i < 3; i++) { const f = makeFoliage(0.55 + R() * 0.3, 26, TEX.leafRound, tint, seed * 7 + i, 0x2b5e22, 0.75); f.position.set((R() - 0.5) * 0.9, 0.45, (R() - 0.5) * 0.9); g.add(f); }
  return shadowAll(g, true, true);
}
function makeRock(seed, s = 1) {
  const geo = new THREE.DodecahedronGeometry(0.5 * s, 1), p = geo.attributes.position, R = mulberry32(seed);
  for (let i = 0; i < p.count; i++) { const k = 0.8 + R() * 0.35; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.7, p.getZ(i) * k); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, MAT.rock || (MAT.rock = std(0x9a958c, { roughness: 0.95, flatShading: true }))); m.castShadow = m.receiveShadow = true; return m;
}
function flowerHeadGeo() {
  if (MAT._fhg) return MAT._fhg;
  const s = new THREE.Shape(); const n = 5;
  for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 2, r = 0.5 + 0.5 * Math.abs(Math.cos(n * a / 2)); const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i === 0) s.moveTo(x, y); else s.lineTo(x, y); }
  const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); return MAT._fhg = g;
}
function buildDecor() {
  // forest ring (instanced pines + round trees)
  const pineGeo = new THREE.ConeGeometry(2.6, 6, 8); pineGeo.translate(0, 4.5, 0);
  const trunkGeo = new THREE.CylinderGeometry(0.25, 0.35, 2, 6); trunkGeo.translate(0, 1, 0);
  const NP = 170, pines = new THREE.InstancedMesh(pineGeo, std(0xffffff, { roughness: 1, flatShading: true }), NP), trunks = new THREE.InstancedMesh(trunkGeo, std(0x5a3d26, { roughness: 1 }), NP);
  const m = new THREE.Matrix4(), R = mulberry32(11), col = new THREE.Color();
  for (let i = 0; i < NP; i++) {
    const a = R() * Math.PI * 2, r = 48 + R() * 55, x = Math.cos(a) * r, z = Math.sin(a) * r, s = 0.8 + R() * 1.1;
    m.compose(V3(x, groundHeight(x, z) - 0.2, z), new THREE.Quaternion(), V3(s, s * (0.9 + R() * 0.5), s));
    pines.setMatrixAt(i, m); trunks.setMatrixAt(i, m); col.setHSL(0.28 + R() * 0.07, 0.35 + R() * 0.15, 0.42 + R() * 0.14); pines.setColorAt(i, col);
  }
  pines.castShadow = true; scene.add(pines, trunks);
  const treeSpots = [[-24, -12, 'oak'], [-28, 8, 'oak'], [24, -12, 'oak'], [28, 10, 'birch'], [-14, -24, 'pine'], [14, -25, 'pine'], [-22, 22, 'oak'], [22, 24, 'birch'], [-34, -4, 'pine'], [34, -2, 'pine'], [-10, 28, 'oak'], [8, 31, 'oak'], [-30, -26, 'oak'], [30, -28, 'oak'], [0, -34, 'birch'], [-20, -34, 'pine']];
  treeSpots.forEach(([x, z, k], i) => { const tr = makeTree(k, 100 + i); tr.position.set(x, 0, z); tr.rotation.y = i; tr.scale.setScalar(1 + (i % 3) * 0.12); scene.add(tr); colliders.circles.push({ x, z, r: 0.6 }); });
  // bushes & rocks
  [[-11, 11], [11, 11], [-11.5, -11], [11.5, -11], [-21, 5], [21, -5], [-6, -15], [6, -15], [-3, 14], [4, 15.5], [19, 19], [-17, 17]].forEach(([x, z], i) => { const b = makeBush(200 + i, i % 3 ? 0xffffff : 0xdff5b0); b.position.set(x, 0, z); scene.add(b); });
  [[12, 12.2, 1.2], [17.8, 13.5, 0.8], [16.8, 17.5, 1], [13, 17.8, 0.7], [-25, 2, 1.6], [26, 4, 1.4], [-6, 22, 1], [7, -30, 2]].forEach(([x, z, s], i) => { const r = makeRock(300 + i, s); r.position.set(x, 0.1 * s, z); r.rotation.y = i; scene.add(r); });
  // wild flowers (instanced)
  const fg = flowerHeadGeo(), NF = 420;
  const fm = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 }), NF);
  const cm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 6, 4), std(0xffd23f), NF);
  const stemG = new THREE.CylinderGeometry(0.012, 0.015, 1, 4); stemG.translate(0, 0.5, 0);
  const sm = new THREE.InstancedMesh(stemG, std(0x3d7a2a), NF);
  const pal = [0xff5d8f, 0xffffff, 0xffd23f, 0xa66cff, 0xff8a3d, 0x5ec8ff, 0xff4d4d];
  let k = 0; const R2 = mulberry32(21);
  const clump = (cx, cz, n, rad) => { for (let i = 0; i < n && k < NF; i++) { const a = R2() * 6.28, r = Math.sqrt(R2()) * rad, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, h = 0.25 + R2() * 0.3, s = 0.07 + R2() * 0.05; m.compose(V3(x, h, z), new THREE.Quaternion().setFromEuler(new THREE.Euler((R2() - 0.5) * 0.4, R2() * 6, (R2() - 0.5) * 0.4)), V3(s, s, s)); fm.setMatrixAt(k, m); cm.setMatrixAt(k, m); fm.setColorAt(k, col.setHex(pick(pal))); m.compose(V3(x, 0, z), new THREE.Quaternion(), V3(1, h, 1)); sm.setMatrixAt(k, m); k++; } };
  for (let i = -8; i <= 8; i += 2.2) { clump(i, FENCE + 1, 8, 0.8); clump(i, -FENCE - 1, 8, 0.8); if (Math.abs(i) > 2) { clump(FENCE + 1, i, 7, 0.7); clump(-FENCE - 1, i, 7, 0.7); } }
  for (let i = 0; i < 18; i++) { const a = R2() * 6.28, r = 14 + R2() * 20; clump(Math.cos(a) * r, Math.sin(a) * r, 10, 1.4); }
  fm.count = cm.count = sm.count = k; scene.add(fm, cm, sm);
  // pond
  const pond = new THREE.Mesh(new THREE.CircleGeometry(3.3, 40), new THREE.MeshStandardMaterial({ color: 0x3d8fc4, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.88 }));
  pond.rotation.x = -Math.PI / 2; pond.position.set(15, 0.03, 15); pond.receiveShadow = true; scene.add(pond); MAT.pond = pond.material;
  for (let i = 0; i < 22; i++) { const a = i / 22 * 6.28; const r = makeRock(400 + i, 0.55 + Math.random() * 0.25); r.position.set(15 + Math.cos(a) * 3.4, 0.05, 15 + Math.sin(a) * 3.4); scene.add(r); }
  const padM = std(0x4c9a3a, { side: THREE.DoubleSide, roughness: 0.6 });
  for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.CircleGeometry(0.35, 16, 0.3, 5.9), padM); p.rotation.x = -Math.PI / 2; p.position.set(15 + rand(-2, 2), 0.05, 15 + rand(-2, 2)); scene.add(p); if (i % 2 === 0) { const fl = new THREE.Mesh(fg, std(0xffc0d8, { side: THREE.DoubleSide })); fl.scale.setScalar(0.18); fl.position.copy(p.position).add(V3(0.05, 0.06, 0)); scene.add(fl); } }
  colliders.circles.push({ x: 15, z: 15, r: 3.6 });
  // barn
  const barn = new THREE.Group(); barn.position.set(0, 0, -21);
  const redWood = TEX.wood.clone(); redWood.needsUpdate = true; redWood.repeat.set(3, 2);
  const barnMat = std(0xc0392b, { map: redWood, roughness: 0.9 });
  box(9, 5, 6.5, barnMat, 0, 2.5, 0, barn);
  const roofM = std(0x4a3a35, { roughness: 0.8 });
  const r1 = box(5.4, 0.25, 7.2, roofM, -2.25, 6.1, 0, barn); r1.rotation.z = 0.62; const r2 = box(5.4, 0.25, 7.2, roofM, 2.25, 6.1, 0, barn); r2.rotation.z = -0.62;
  const gable = new THREE.Shape(); gable.moveTo(-4.5, 0); gable.lineTo(4.5, 0); gable.lineTo(0, 2.9); gable.lineTo(-4.5, 0);
  const gm = new THREE.Mesh(new THREE.ShapeGeometry(gable), barnMat); gm.position.set(0, 5, 3.26); barn.add(gm); const gm2 = gm.clone(); gm2.position.z = -3.26; gm2.rotation.y = Math.PI; barn.add(gm2);
  const white = std(0xf5f0e6);
  box(3.2, 3.6, 0.12, std(0x8e2a20, { map: redWood }), 0, 1.8, 3.3, barn);
  const t1 = box(4.4, 0.18, 0.08, white, 0, 1.8, 3.38, barn); t1.rotation.z = 0.84; const t2 = box(4.4, 0.18, 0.08, white, 0, 1.8, 3.38, barn); t2.rotation.z = -0.84;
  box(3.4, 0.2, 0.1, white, 0, 3.65, 3.38, barn); box(0.2, 3.7, 0.1, white, -1.65, 1.8, 3.38, barn); box(0.2, 3.7, 0.1, white, 1.65, 1.8, 3.38, barn);
  box(1.2, 1, 0.1, white, 0, 5.6, 3.38, barn);
  shadowAll(barn); scene.add(barn); colliders.boxes.push({ x1: -4.8, x2: 4.8, z1: -24.5, z2: -17.6 });
  const hayM = std(0xffffff, { map: TEX.hay, roughness: 1 });
  [[-5.5, -17.5], [-6.3, -19.2], [5.8, -18]].forEach(([x, z], i) => { const h = cyl(0.7, 0.7, 1.1, hayM, 16, x, 0.7, z, scene); h.rotation.z = Math.PI / 2; h.rotation.y = i; h.castShadow = true; colliders.circles.push({ x, z, r: 0.8 }); });
  // well-like water trough & lamp posts
  [[-FENCE - 0.6, FENCE + 0.6], [FENCE + 0.6, FENCE + 0.6], [-FENCE - 0.6, -FENCE - 0.6], [FENCE + 0.6, -FENCE - 0.6], [-2.2, FENCE + 1.2], [2.2, FENCE + 1.2]].forEach(([x, z]) => {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const pm = MAT.lampPost || (MAT.lampPost = std(0x2e2a26, { metalness: 0.5, roughness: 0.5 }));
    cyl(0.06, 0.09, 2.6, pm, 8, 0, 1.3, 0, g); box(0.34, 0.06, 0.34, pm, 0, 2.62, 0, g);
    const bulbM = new THREE.MeshStandardMaterial({ color: 0xfff1c0, emissive: 0xffc860, emissiveIntensity: 0, roughness: 0.3 });
    const bulb = box(0.24, 0.32, 0.24, bulbM, 0, 2.82, 0, g); const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.2, 4), pm); cap.position.y = 3.08; cap.rotation.y = Math.PI / 4; g.add(cap);
    let light = null; if (lamps.length < 4) { light = new THREE.PointLight(0xffc070, 0, 11, 1.6); light.position.y = 2.8; g.add(light); light.visible = Q.lights; }
    shadowAll(g, true, false); bulb.castShadow = false; scene.add(g); lamps.push({ mat: bulbM, light });
    colliders.circles.push({ x, z, r: 0.2 });
  });
}

// ---------- fence ----------
function buildFence() {
  const wood = MAT.wood || (MAT.wood = std(0xffffff, { map: TEX.wood, roughness: 0.9 }));
  const post = new THREE.BoxGeometry(0.16, 1.15, 0.16); post.translate(0, 0.575, 0);
  const pts = [];
  const seg = (x1, z1, x2, z2) => {
    const len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(len / 1.6));
    for (let i = 0; i <= n; i++) pts.push([lerp(x1, x2, i / n), lerp(z1, z2, i / n)]);
    for (const y of [0.45, 0.88]) { const r = box(len, 0.1, 0.05, wood, (x1 + x2) / 2, y, (z1 + z2) / 2, scene); r.rotation.y = -Math.atan2(z2 - z1, x2 - x1); r.castShadow = r.receiveShadow = true; }
    colliders.segs.push([x1, z1, x2, z2]);
  };
  const F = FENCE, G = GATE;
  seg(-F, -F, F, -F); seg(-F, F, -G, F); seg(G, F, F, F); seg(-F, -F, -F, -G); seg(-F, G, -F, F); seg(F, -F, F, -G); seg(F, G, F, F);
  const im = new THREE.InstancedMesh(post, wood, pts.length), m = new THREE.Matrix4();
  pts.forEach(([x, z], i) => { m.makeTranslation(x, 0, z); im.setMatrixAt(i, m); });
  im.castShadow = im.receiveShadow = true; scene.add(im);
  // entrance arch with sign
  const arch = new THREE.Group(); arch.position.set(0, 0, F);
  box(0.24, 3.2, 0.24, wood, -G, 1.6, 0, arch); box(0.24, 3.2, 0.24, wood, G, 1.6, 0, arch);
  box(G * 2 + 0.8, 0.18, 0.3, wood, 0, 3.2, 0, arch);
  const signTex = textTex(['حديقة هاشم', "Hashim's Garden"], { w: 512, h: 200, bg: '#3c9d3a', border: '#8b5a2b', sizes: [84, 44] });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 0.08), [wood, wood, wood, wood, new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.8 }), wood]);
  sign.position.set(0, 2.75, 0.05); arch.add(sign);
  // vines on arch
  for (let i = 0; i < 14; i++) { const f = new THREE.Mesh(flowerHeadGeo(), std(pick([0xff6fa8, 0xffffff, 0xffd23f]), { side: THREE.DoubleSide })); f.scale.setScalar(0.09); f.rotation.x = Math.PI / 2; f.position.set(rand(-1.6, 1.6), rand(3.1, 3.35), 0.17); arch.add(f); }
  shadowAll(arch); scene.add(arch);
  [[-1, 0], [1, 0]].forEach(([s]) => { [[-F, 0], [F, 0]].forEach(([x]) => { box(0.24, 1.5, 0.24, wood, x, 0.75, s * G, scene).castShadow = true; }); });
}

// ---------- plots ----------
function plotOrder() {
  const all = []; for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) all.push({ r, c, x: (c - 2) * PITCH, z: (r - 2) * PITCH });
  const start = all.filter(p => (p.r === 2 || p.r === 3) && p.c >= 1 && p.c <= 3);
  const rest = all.filter(p => !start.includes(p)).sort((a, b) => Math.hypot(a.x, a.z - 1.4) - Math.hypot(b.x, b.z - 1.4) || a.x - b.x);
  return start.concat(rest);
}
function buildPlots() {
  const wood = MAT.wood;
  const frameM = MAT.frame || (MAT.frame = std(0xc89a66, { map: TEX.wood, roughness: 0.9 }));
  const soilGeo = new THREE.BoxGeometry(PLOT, 0.2, PLOT); soilGeo.translate(0, 0.11, 0);
  plotOrder().forEach((o, i) => {
    const g = new THREE.Group(); g.position.set(o.x, 0, o.z);
    const soilMat = std(0xffffff, { map: TEX.soil, roughness: 1 });
    const soil = new THREE.Mesh(soilGeo, soilMat); soil.receiveShadow = true; g.add(soil);
    const fr = []; const L = PLOT + 0.2, th = 0.12, h = 0.28;
    fr.push(box(L, h, th, frameM, 0, h / 2, PLOT / 2 + th / 2, g), box(L, h, th, frameM, 0, h / 2, -PLOT / 2 - th / 2, g), box(th, h, PLOT, frameM, PLOT / 2 + th / 2, h / 2, 0, g), box(th, h, PLOT, frameM, -PLOT / 2 - th / 2, h / 2, 0, g));
    fr.forEach(f => { f.castShadow = true; f.receiveShadow = true; });
    const plot = { i, r: o.r, c: o.c, x: o.x, z: o.z, unlocked: false, group: g, soil, soilMat, frames: fr, plant: null, water: 0, fert: 0, wet: 0, sprinkled: 0 };
    soil.userData = { kind: 'plot', plot }; fr.forEach(f => f.userData = { kind: 'plot', plot });
    g.visible = false; scene.add(g); plots.push(plot); pickables.push(g);
  });
  // highlight ring
  const hl = new THREE.Mesh(new THREE.RingGeometry(1.45, 1.62, 4, 1), new THREE.MeshBasicMaterial({ color: 0xffe14d, transparent: true, opacity: 0.85, depthWrite: false }));
  hl.rotation.x = -Math.PI / 2; hl.rotation.z = Math.PI / 4; hl.visible = false; scene.add(hl); MAT.hl = hl;
}

// ---------- shops ----------
function stripeTex(c1, c2) { return canvasTex(256, 64, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? c2 : c1; g.fillRect(i * w / 8, 0, w / 8, h); } }); }
function makeStall(o) {
  const g = new THREE.Group(); g.position.set(o.x, 0, o.z); g.rotation.y = o.rot;
  const wood = MAT.wood, dark = std(0x7a4f2a, { map: TEX.wood, roughness: 0.9 });
  box(6.4, 0.25, 4.4, dark, 0, 0.125, 0, g);
  [[-3, -2], [3, -2], [-3, 1.9], [3, 1.9]].forEach(([x, z]) => box(0.22, 3.1, 0.22, wood, x, 1.6, z, g));
  const backTex = TEX.wood.clone(); backTex.needsUpdate = true; backTex.repeat.set(3, 1);
  box(6.2, 2.9, 0.15, std(0xd9b080, { map: backTex }), 0, 1.6, -2, g);
  box(5.6, 1.05, 0.7, dark, 0, 0.75, 1.55, g);
  box(5.9, 0.08, 0.9, std(0xe8c79a, { map: TEX.wood }), 0, 1.3, 1.55, g);
  // shelves
  for (let i = 0; i < 2; i++) box(5.4, 0.07, 0.45, wood, 0, 1.25 + i * 0.7, -1.7, g);
  // awning
  const st = stripeTex(o.c1, o.c2); st.repeat.set(2, 1);
  const awM = new THREE.MeshStandardMaterial({ map: st, roughness: 0.9, side: THREE.DoubleSide });
  const aw = box(6.8, 0.08, 4.8, awM, 0, 3.35, 0, g); aw.rotation.x = 0.16;
  const scM1 = std(new THREE.Color(o.c1), { side: THREE.DoubleSide }), scM2 = std(new THREE.Color(o.c2), { side: THREE.DoubleSide });
  for (let i = 0; i < 12; i++) { const s = new THREE.Mesh(new THREE.CircleGeometry(0.29, 12, Math.PI, Math.PI), i % 2 ? scM2 : scM1); s.position.set(-3.1 + i * 0.565, 2.98, 2.42); s.rotation.x = 0.16; g.add(s); }
  // sign
  const tex = textTex(o.title, { w: 512, h: 220, bg: o.signBg, border: '#5e3a17', sizes: [86, 46] });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.4, 0.12), [wood, wood, wood, wood, std(0xffffff, { map: tex }), wood]);
  sign.position.set(0, 4.35, 1.2); g.add(sign); box(0.1, 1, 0.1, wood, -1.2, 3.7, 1.2, g); box(0.1, 1, 0.1, wood, 1.2, 3.7, 1.2, g);
  o.goods(g);
  const npc = makeCharacter(o.npc); npc.position.set(0, 0.25, -0.4); g.add(npc); g.userData.npc = npc;
  shadowAll(g);
  g.traverse(m => { if (m.isMesh) m.userData = { kind: 'shop', shop: o.id }; });
  scene.add(g); pickables.push(g);
  const c = Math.cos(o.rot), s = Math.sin(o.rot);
  const hw = Math.abs(3.3 * c) + Math.abs(2.3 * s), hd = Math.abs(3.3 * s) + Math.abs(2.3 * c);
  colliders.boxes.push({ x1: o.x - hw, x2: o.x + hw, z1: o.z - hd, z2: o.z + hd });
  const front = V3(o.x + s * 3.6, 0, o.z + c * 3.6);
  shops[o.id] = { group: g, front, npc };
  return g;
}
function seedPacketTex(k) {
  const d = PLANTS[k];
  return canvasTex(64, 96, (g, w, h) => {
    g.fillStyle = '#f7ecd0'; g.fillRect(0, 0, w, h); g.fillStyle = '#' + new THREE.Color(d.ripe).getHexString(); g.beginPath(); g.arc(w / 2, h * 0.42, 20, 0, 7); g.fill();
    g.fillStyle = '#4caf50'; g.beginPath(); g.ellipse(w / 2 + 8, h * 0.2, 9, 4, -0.5, 0, 7); g.fill();
    g.fillStyle = '#3a2814'; g.fillRect(0, h - 22, w, 22); g.fillStyle = '#fff'; g.font = '800 13px Tahoma'; g.textAlign = 'center'; g.fillText(d.en.split(' ')[0], w / 2, h - 7);
  });
}
function buildShops() {
  makeStall({
    id: 'seed', x: -18, z: 0, rot: Math.PI / 2, c1: '#2f9e44', c2: '#ffffff', signBg: '#2f8a3a', title: ['متجر البذور', 'Seed Shop'],
    npc: { skin: 0xb27a52, shirt: 0x2e7d32, pants: 0x5d4037, hat: 'cap', capColor: 0x1b5e20, hair: 0x9e9e9e, apron: 0x66bb6a, beard: true },
    goods: g => {
      PLANT_KEYS.forEach((k, i) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.06), [MAT.wood, MAT.wood, MAT.wood, MAT.wood, std(0xffffff, { map: seedPacketTex(k) }), MAT.wood]); p.position.set(-2.5 + i * 0.5, 1.58, 1.5); p.rotation.x = -0.35; g.add(p); });
      const pot = std(0xb8643a); const soil = std(0x4a3020);
      for (let i = 0; i < 8; i++) { const x = -2.4 + i * 0.68; cyl(0.17, 0.12, 0.3, pot, 10, x, 1.45, -1.7, g); cyl(0.15, 0.15, 0.02, soil, 10, x, 1.6, -1.7, g); const b = makeFoliage(0.2, 10, TEX.leafRound, 0xffffff, 500 + i, 0x2b5e22, 0.9); b.position.set(x, 1.78, -1.7); g.add(b); }
      for (let i = 0; i < 6; i++) { const x = -2.2 + i * 0.85; const bag = cyl(0.2, 0.25, 0.5, std(0xc9a46a, { map: TEX.straw }), 10, x, 2.2, -1.7, g); }
      const bar = cyl(0.45, 0.4, 0.9, std(0x8a5a30, { map: TEX.wood }), 14, 3.6, 0.45, 1.2, g); const seedsTop = cyl(0.42, 0.42, 0.05, std(0xe0c070), 14, 3.6, 0.88, 1.2, g);
      const bar2 = cyl(0.45, 0.4, 0.9, std(0x8a5a30, { map: TEX.wood }), 14, -3.6, 0.45, 1.4, g); cyl(0.42, 0.42, 0.05, std(0x5a3a22), 14, -3.6, 0.88, 1.4, g);
      // tools leaning
      const sh = makeTool('shovel', 0); sh.position.set(3.5, 0.6, -0.3); sh.rotation.z = 0.3; sh.scale.setScalar(1.3); g.add(sh);
      const can = makeTool('can', 0); can.position.set(3.4, 0.25, 0.4); can.scale.setScalar(1.4); g.add(can);
    }
  });
  makeStall({
    id: 'market', x: 18, z: 0, rot: -Math.PI / 2, c1: '#e8590c', c2: '#fff4e0', signBg: '#d9480f', title: ['السوق', 'Market'],
    npc: { skin: 0xd8a07a, shirt: 0xc2185b, pants: 0x37474f, hat: 'scarf', capColor: 0xf06292, hair: 0x3e2723, apron: 0xfff3e0 },
    goods: g => {
      const crateM = std(0xd2a46a, { map: TEX.wood });
      const fill = [['apple', 0xd42a2a, 0.11], ['tomato', 0xe0301e, 0.1], ['carrot', 0xf2771a, 0.07], ['mango', 0xffa726, 0.11], ['grapes', 0x5b1f6e, 0.06]];
      fill.forEach(([k, c, r], i) => {
        const x = -2.3 + i * 1.15; box(1, 0.28, 0.6, crateM, x, 1.48, 1.5, g);
        const fm = std(c, { roughness: 0.45 });
        for (let j = 0; j < 12; j++) sph(r, fm, x + rand(-0.38, 0.38), 1.66 + rand(0, 0.06), 1.5 + rand(-0.2, 0.2), g, 10, 8);
      });
      for (let i = 0; i < 3; i++) { const x = -2.5 + i * 2.5; box(1.1, 0.5, 0.7, crateM, x, 0.5, 2.6, g); const wm = std(0xffffff, { map: TEX.melon, color: 0x3a8a33 }); const w = sph(0.28, wm, x, 0.95, 2.6, g); w.scale.set(1.25, 0.9, 1); }
      // scale
      const met = std(0xb0b6bb, { metalness: 0.8, roughness: 0.3 });
      cyl(0.04, 0.04, 0.8, met, 6, 2.4, 1.7, 1.5, g); cyl(0.3, 0.25, 0.05, met, 16, 2.4, 2.1, 1.5, g);
      const coinM = std(0xffc928, { metalness: 0.9, roughness: 0.3 });
      for (let i = 0; i < 10; i++) cyl(0.07, 0.07, 0.025, coinM, 12, 1.6 + rand(-0.1, 0.1), 1.36 + i * 0.026, 1.6, g);
      for (let i = 0; i < 5; i++) { const b = sph(0.22, std(pick([0xd42a2a, 0xffa726, 0x7cb342])), -2.2 + i * 1.1, 2.15, -1.7, g, 10, 8); }
    }
  });
}

// ---------- characters ----------
function makeCharacter(o = {}) {
  const skin = std(o.skin ?? 0xc98d63, { roughness: 0.7 }), shirt = std(o.shirt ?? 0x43a047), pants = std(o.pants ?? 0x1e5aa8), boot = std(0x5d3a1a), hairM = std(o.hair ?? 0x1b1209, { roughness: 0.9 });
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.32, 6, 12), shirt); torso.position.y = 1.18; torso.scale.z = 0.78; body.add(torso);
  if (o.apron) { const ap = box(0.4, 0.5, 0.05, std(o.apron), 0, 1.08, 0.2, body); }
  if (o.overalls !== false && !o.apron) { const ov = new THREE.Mesh(new THREE.CapsuleGeometry(0.255, 0.12, 6, 12), pants); ov.position.y = 0.98; ov.scale.z = 0.8; body.add(ov); box(0.06, 0.4, 0.04, pants, -0.12, 1.25, 0.19, body); box(0.06, 0.4, 0.04, pants, 0.12, 1.25, 0.19, body); }
  const head = new THREE.Group(); head.position.y = 1.72; body.add(head);
  sph(0.27, skin, 0, 0, 0, head, 20, 16);
  const hair = sph(0.285, hairM, 0, 0.05, -0.03, head, 20, 12); hair.scale.set(1, 0.85, 1);
  const eyeM = std(0x1a1a1a, { roughness: 0.3 }), white = std(0xffffff, { roughness: 0.3 });
  [-0.09, 0.09].forEach(x => { sph(0.045, white, x, 0.02, 0.235, head, 10, 8); sph(0.028, eyeM, x, 0.02, 0.268, head, 8, 6); sph(0.034, std(0xff8a8a, { roughness: 0.9, transparent: true, opacity: 0.5 }), x * 1.8, -0.07, 0.2, head, 8, 6); });
  sph(0.04, skin, 0, -0.03, 0.27, head, 8, 6);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12, Math.PI), std(0x7a2e1e)); smile.position.set(0, -0.1, 0.245); smile.rotation.z = Math.PI; head.add(smile);
  [-0.27, 0.27].forEach(x => sph(0.06, skin, x, 0, 0, head, 8, 6));
  if (o.beard) { const b = sph(0.2, hairM, 0, -0.14, 0.12, head, 12, 8); b.scale.set(1.1, 0.7, 0.6); }
  if (o.hat === 'cap') { const c = sph(0.29, std(o.capColor), 0, 0.08, 0, head, 16, 8); c.scale.y = 0.7; const v = cyl(0.22, 0.22, 0.03, std(o.capColor), 16, 0, 0.1, 0.22, head); v.scale.z = 0.6; }
  else if (o.hat === 'scarf') { const c = sph(0.3, std(o.capColor), 0, 0.06, -0.02, head, 16, 10); c.scale.set(1, 0.95, 1.02); hair.visible = false; }
  else { const strawM = std(0xffffff, { map: TEX.straw, roughness: 0.95 }); cyl(0.52, 0.5, 0.035, strawM, 24, 0, 0.17, 0, head); cyl(0.25, 0.29, 0.22, strawM, 20, 0, 0.29, 0, head); cyl(0.292, 0.292, 0.06, std(0xd32f2f), 20, 0, 0.21, 0, head); }
  const mkArm = (side) => { const a = new THREE.Group(); a.position.set(side * 0.31, 1.42, 0); body.add(a); const u = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.36, 4, 8), shirt); u.position.y = -0.22; a.add(u); sph(0.08, skin, 0, -0.47, 0, a, 10, 8); return a; };
  const armL = mkArm(-1), armR = mkArm(1);
  const hand = new THREE.Group(); hand.position.set(0, -0.48, 0.02); armR.add(hand);
  const mkLeg = (side) => { const l = new THREE.Group(); l.position.set(side * 0.12, 0.86, 0); body.add(l); const u = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.48, 4, 8), pants); u.position.y = -0.36; l.add(u); const b = box(0.17, 0.14, 0.27, boot, 0, -0.78, 0.04, l); return l; };
  const legL = mkLeg(-1), legR = mkLeg(1);
  root.userData.rig = { body, head, armL, armR, legL, legR, hand };
  return shadowAll(root, true, false);
}
