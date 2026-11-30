/**
 * 3D CONSTRUCTION SITE (metres). Everything is a pure function of the state S from computeState(p).
 * Building = foundation + ONE storey (first-floor slab on columns/beams, brick walls). Nothing above 3.7 m.
 */
import { T, N_COL, N_BEAM } from './construction.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p, a, b) => clamp((p - a) / (b - a));
const inr = (p, [a, b]) => p > a && p < b;

// plan / levels
const GX = [-7.5, -2.5, 2.5, 7.5], GZ = [-5, 0, 5];
const COL = 0.45, RAFT_W = 17, RAFT_D = 12, RAFT_TOP = -0.3, RAFT_T = 0.6, PIT_W = 20, PIT_D = 15, PIT_DEPTH = 1.0;
const SLAB_UNDER = 3.5, SLAB_T = 0.2, BEAM_W = 0.35, BEAM_H = 0.55, COL_H = SLAB_UNDER - RAFT_TOP;
const WIN = { y0: 0.9, y1: 2.4, w: 2.6 };

function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export async function createScene(host, lay) {
  const THREE = await import('three');
  const { mergeGeometries } = await import('three/addons/utils/BufferGeometryUtils.js');
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
  const R = rng(11);

  const coarse = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.localClippingEnabled = true;
  host.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', '3D model: a building being constructed from foundation to first floor');

  const scene = new THREE.Scene();
  const FOG = 0xe6e2d9;
  scene.fog = new THREE.Fog(FOG, 50, 130);

  /* ---------- sky gradient dome ---------- */
  const skyGeo = new THREE.SphereGeometry(260, 32, 16);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      topColor: { value: new THREE.Color(0xa5c4dd) },      // Soft daylight sky blue
      horizonColor: { value: new THREE.Color(0xe6e2d9) },  // Matches FOG and horizon
      offset: { value: 12 },
      exponent: { value: 0.6 }
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform float offset;
      uniform float exponent;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition + offset).y;
        gl_FragColor = vec4(mix(horizonColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyMesh);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.4;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 400);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfc6b4, 0.7));
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.6);
  sun.position.set(-20, 30, 22);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 5, far: 90 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
  scene.add(sun);

  /* ---------- procedural textures ---------- */
  const mk = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  const speckle = (g, w, h, n, cols, rmax) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[(R() * cols.length) | 0]; g.globalAlpha = 0.06 + R() * 0.25; g.beginPath(); g.arc(R() * w, R() * h, 0.5 + R() * rmax, 0, 6.283); g.fill(); } g.globalAlpha = 1; };
  const blotch = (g, w, h, n, rmin, rmax, dark, light) => { for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, r = rmin + R() * (rmax - rmin), c = R() < 0.5 ? light : dark, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${c},0.12)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } };
  const TX = {
    concrete: mk(512, 512, (g, w, h) => { g.fillStyle = '#d8d4cc'; g.fillRect(0, 0, w, h); blotch(g, w, h, 46, 30, 110, '90,86,80', '255,255,255'); speckle(g, w, h, 5200, ['#8d887f', '#f3f0ea', '#6f6a62'], 1.7); }),
    soil: mk(512, 512, (g, w, h) => { g.fillStyle = '#a58b66'; g.fillRect(0, 0, w, h); blotch(g, w, h, 60, 20, 90, '70,50,30', '220,190,140'); speckle(g, w, h, 7000, ['#6e5538', '#c8a97a', '#8a6d4b'], 2); }),
    ground: mk(512, 512, (g, w, h) => { g.fillStyle = '#c9bea6'; g.fillRect(0, 0, w, h); blotch(g, w, h, 60, 25, 100, '120,105,80', '240,232,214'); speckle(g, w, h, 6000, ['#9a8d72', '#e6dcc4', '#b2a387'], 1.6); }),
    ply: mk(512, 512, (g, w, h) => { g.fillStyle = '#c9a56e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 110; i++) { g.strokeStyle = `rgba(110,72,28,${0.08 + R() * 0.2})`; g.lineWidth = 0.6 + R() * 1.4; const y = R() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + R() * 6 - 3, w * 0.6, y + R() * 6 - 3, w, y); g.stroke(); } g.strokeStyle = 'rgba(70,45,15,.55)'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2); })
  };
  TX.ground.repeat.set(1 / 7, 1 / 7);
  const soilSide = TX.soil.clone(); soilSide.needsUpdate = true; soilSide.repeat.set(1 / 5, 1 / 5); TX.soilSide = soilSide;

  /* ---------- materials ---------- */
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const M = {
    concrete: std({ map: TX.concrete, color: 0xbab5ab, roughness: 0.94 }),
    soil: std({ map: TX.soil, roughness: 1 }), soilSide: std({ map: TX.soilSide, roughness: 1 }), ground: std({ map: TX.ground, roughness: 1 }),
    ply: std({ map: TX.ply, roughness: 0.8 }),
    rebar: std({ color: 0x57493f, roughness: 0.5, metalness: 0.65 }),
    steel: std({ color: 0x7a8893, roughness: 0.45, metalness: 0.7 }),
    brick: std({ color: 0xffffff, roughness: 0.92 }),
    frame: std({ color: 0x3a342c, roughness: 0.35, metalness: 0.7 }),
    glass: std({ color: 0x9fbccb, roughness: 0.05, metalness: 0.15, transparent: true, opacity: 0.38, depthWrite: false }),
    yellow: std({ color: 0xdfa42a, roughness: 0.6, metalness: 0.2 }), dark: std({ color: 0x2c2e31, roughness: 0.8 }),
    crane: std({ color: 0xd2b273, roughness: 0.55, metalness: 0.35 }), white: std({ color: 0xe9e6df, roughness: 0.7 }),
    fence: std({ color: 0xaab4bb, roughness: 0.6, metalness: 0.4 }), sand: std({ color: 0xd3bd8d, roughness: 1 }),
    agg: std({ color: 0x8e8b85, roughness: 1 }), cone: std({ color: 0xe0642a, roughness: 0.7 }),
    container: std({ color: 0x5f7a8a, roughness: 0.6, metalness: 0.2 }), orange: std({ color: 0xd9862b, roughness: 0.6 }),
    string: new THREE.LineBasicMaterial({ color: 0xffffff })
  };
  const WET = new THREE.Color(0x6e6b67), DRY = new THREE.Color(0xbab5ab);
  const concMat = () => M.concrete.clone();
  const cure = (m, t) => { m.color.lerpColors(WET, DRY, t); m.roughness = 0.78 + 0.16 * t; };
  const clipMat = (base, planes) => { const m = base.clone(); m.clippingPlanes = planes; m.clipShadows = true; return m; };

  /* ---------- geometry helpers ---------- */
  const plain = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const box = (w, h, d, x = 0, y = 0, z = 0, tile = 2) => { // world-scaled UVs so textures keep their real size
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
    const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, (uv.getX(i) * dims[f][0]) / tile, (uv.getY(i) * dims[f][1]) / tile); }
    return g.translate(x, y, z);
  };
  const merge = (a) => mergeGeometries(a);
  const mesh = (g, m, shadow = true, receive = true) => { const o = new THREE.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = receive; return o; };
  const grp = (...c) => { const g = new THREE.Group(); c.forEach((x) => g.add(x)); return g; };

  const building = new THREE.Group(); scene.add(building);
  const site = new THREE.Group(); scene.add(site);

  /* ---------- ground with excavation pit ---------- */
  {
    const shape = new THREE.Shape(); shape.absarc(0, 0, 130, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.moveTo(-PIT_W / 2, -PIT_D / 2); hole.lineTo(-PIT_W / 2, PIT_D / 2); hole.lineTo(PIT_W / 2, PIT_D / 2); hole.lineTo(PIT_W / 2, -PIT_D / 2); hole.closePath();
    shape.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(shape, { depth: 3, bevelEnabled: false, curveSegments: 48 });
    const ground = mesh(g, M.ground, false, true);
    // walls of the pit use the soil colour: split by material groups (caps = group 0, sides = group 1)
    ground.material = [M.ground, M.soilSide];
    ground.rotation.x = -Math.PI / 2; ground.position.y = -3;
    site.add(ground);
  }
  const fill = mesh(box(PIT_W - 0.04, 3, PIT_D - 0.04, 0, 0, 0, 5), M.soil, false, true);
  site.add(fill);

  /* ---------- foundation ---------- */
  const pccMat = concMat();
  const pcc = mesh(box(RAFT_W + 1, 0.1, RAFT_D + 1, (RAFT_W + 1) / 2, 0, 0), pccMat);
  pcc.position.set(-(RAFT_W + 1) / 2, -PIT_DEPTH + 0.05, 0);
  building.add(pcc);

  const matPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), -9);
  const bars = [];
  for (const y of [-0.82, -0.4]) {
    for (let z = -5.7; z <= 5.71; z += 0.45) bars.push(plain(RAFT_W - 0.4, 0.05, 0.05, 0, y, z));
    for (let x = -8.1; x <= 8.11; x += 0.45) bars.push(plain(0.05, 0.05, RAFT_D - 0.4, x, y + 0.05, 0));
  }
  const raftBars = mesh(merge(bars), clipMat(M.rebar, [matPlane]));
  building.add(raftBars);

  const raftMat = concMat();
  const raft = mesh(box(RAFT_W, RAFT_T, RAFT_D, RAFT_W / 2, 0, 0), raftMat);
  raft.position.set(-RAFT_W / 2, RAFT_TOP - RAFT_T / 2, 0);
  building.add(raft);

  /* ---------- columns ---------- */
  const cageGeo = (() => {
    const p = [], o = 0.16, y0 = -0.85, y1 = 3.62, hh = y1 - y0;
    for (const [x, z] of [[-o, -o], [o, -o], [-o, o], [o, o], [0, -o], [0, o], [-o, 0], [o, 0]]) p.push(plain(0.04, hh, 0.04, x, y0 + hh / 2, z));
    const s = o * 2 + 0.04;
    for (let y = -0.7; y < 3.6; y += 0.2) p.push(plain(s, 0.03, 0.03, 0, y, -o), plain(s, 0.03, 0.03, 0, y, o), plain(0.03, 0.03, s, -o, y, 0), plain(0.03, 0.03, s, o, y, 0));
    return merge(p);
  })();
  const colGeo = box(COL, COL_H, COL, 0, COL_H / 2, 0);
  const cols = [];
  for (let xi = 0; xi < 4; xi++) for (let zi = 0; zi < 3; zi++) {
    const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), -1);
    const cage = mesh(cageGeo, clipMat(M.rebar, [plane])); cage.position.set(GX[xi], 0, GZ[zi]);
    const m = concMat(), conc = mesh(colGeo, m); conc.position.set(GX[xi], RAFT_TOP, GZ[zi]);
    building.add(cage, conc); cols.push({ plane, cage, conc, m });
  }

  /* ---------- beams ---------- */
  const BY = SLAB_UNDER - BEAM_H / 2;
  const beamCage = (L) => {
    const p = [];
    for (const [yy, zz] of [[-0.2, -0.11], [-0.2, 0.11], [0.2, -0.11], [0.2, 0.11]]) p.push(plain(L, 0.04, 0.04, 0, yy, zz));
    for (let x = -L / 2 + 0.2; x < L / 2; x += 0.25) p.push(plain(0.03, 0.46, 0.03, x, 0, -0.14), plain(0.03, 0.46, 0.03, x, 0, 0.14), plain(0.03, 0.03, 0.3, x, 0.23, 0), plain(0.03, 0.03, 0.3, x, -0.23, 0));
    return merge(p);
  };
  const beams = [];
  const LX = GX[3] - GX[0] + COL, LZ = GZ[2] - GZ[0] + COL;
  GZ.forEach((z) => { // along x
    const plane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
    const cage = mesh(beamCage(LX), clipMat(M.rebar, [plane])); cage.position.set(0, BY, z);
    const m = concMat(), conc = mesh(box(LX, BEAM_H, BEAM_W, LX / 2, 0, 0), m); conc.position.set(-LX / 2, BY, z);
    building.add(cage, conc); beams.push({ plane, cage, conc, m, axis: 'x', L: LX, o: -LX / 2 });
  });
  GX.forEach((x) => { // along z
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
    const g = beamCage(LZ).rotateY(Math.PI / 2);
    const cage = mesh(g, clipMat(M.rebar, [plane])); cage.position.set(x, BY, 0);
    const m = concMat(), conc = mesh(box(BEAM_W, BEAM_H, LZ, 0, 0, LZ / 2), m); conc.position.set(x, BY, -LZ / 2);
    building.add(cage, conc); beams.push({ plane, cage, conc, m, axis: 'z', L: LZ, o: -LZ / 2 });
  });

  /* ---------- first-floor formwork, props, slab ---------- */
  const SLW = GX[3] - GX[0] + 0.8, SLD = GZ[2] - GZ[0] + 0.8;
  const deck = mesh(box(SLW, 0.05, SLD, SLW / 2, 0, 0, 2.44), M.ply);
  deck.position.set(-SLW / 2, SLAB_UNDER - 0.03, 0); building.add(deck);
  const propLo = new THREE.Plane(new THREE.Vector3(0, 1, 0), 2), propHi = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const propsMat = clipMat(M.steel, [propLo, propHi]);
  {
    const p = [], H = SLAB_UNDER - 0.05 - RAFT_TOP;
    for (let x = -7.5; x <= 7.51; x += 1.25) for (let z = -5; z <= 5.01; z += 1.25) {
      if (GX.some((c) => Math.abs(c - x) < 0.6) && GZ.some((c) => Math.abs(c - z) < 0.6)) continue;
      p.push(new THREE.CylinderGeometry(0.035, 0.035, H, 6).translate(x, RAFT_TOP + H / 2, z));
    }
    for (let z = -5; z <= 5.01; z += 1.25) p.push(plain(15, 0.04, 0.04, 0, 1.3, z));
    for (let x = -7.5; x <= 7.51; x += 1.25) p.push(plain(0.04, 0.04, 10, x, 1.3, 0));
    building.add(mesh(merge(p), propsMat));
  }
  const sPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), -9);
  let slabBarsMesh;
  {
    const p = [];
    for (let z = -5.2; z <= 5.21; z += 0.4) p.push(plain(15.4, 0.04, 0.04, 0, 3.63, z));
    for (let x = -7.6; x <= 7.61; x += 0.4) p.push(plain(0.04, 0.04, 10.4, x, 3.67, 0));
    slabBarsMesh = mesh(merge(p), clipMat(M.rebar, [sPlane])); building.add(slabBarsMesh);
  }
  const slabMat = concMat();
  const slab = mesh(box(SLW, SLAB_T, SLD, SLW / 2, 0, 0), slabMat);
  slab.position.set(-SLW / 2, SLAB_UNDER + SLAB_T / 2, 0); building.add(slab);

  /* ---------- brick walls, built course by course ---------- */
  const BH = 0.085, BT = 0.23, BL = 0.24, WB = RAFT_TOP, WT = SLAB_UNDER - BEAM_H;
  const wallLines = [
    { ax: 'x', c: GZ[2] + COL / 2 - BT / 2, spans: GX.slice(0, 3).map((x, i) => [x + COL / 2, GX[i + 1] - COL / 2]) },
    { ax: 'x', c: GZ[0] - COL / 2 + BT / 2, spans: GX.slice(0, 3).map((x, i) => [x + COL / 2, GX[i + 1] - COL / 2]) },
    { ax: 'z', c: GX[3] + COL / 2 - BT / 2, spans: GZ.slice(0, 2).map((z, i) => [z + COL / 2, GZ[i + 1] - COL / 2]) },
    { ax: 'z', c: GX[0] - COL / 2 + BT / 2, spans: GZ.slice(0, 2).map((z, i) => [z + COL / 2, GZ[i + 1] - COL / 2]) }
  ];
  const nCourses = Math.floor((WT - WB) / BH);
  const bricks = [];
  for (let c = 0; c < nCourses; c++) {
    const y = WB + BH * (c + 0.5), inWin = y > WIN.y0 - 0.02 && y < WIN.y1 + 0.02;
    for (const w of wallLines) for (const [a, b] of w.spans) {
      const mid = (a + b) / 2;
      const runs = inWin ? [[a, mid - WIN.w / 2], [mid + WIN.w / 2, b]] : [[a, b]];
      for (const [s0, s1] of runs) {
        const L = s1 - s0, n = Math.max(2, Math.round(L / BL)), bl = L / n;
        const lens = c % 2 === 0 ? Array(n).fill(bl) : [bl / 2, ...Array(n - 1).fill(bl), bl / 2];
        let pos = s0;
        for (const len of lens) { bricks.push({ ax: w.ax, c: w.c, p: pos + len / 2, len, y }); pos += len; }
      }
    }
  }
  const brickMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M.brick, bricks.length);
  {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
    bricks.forEach((b, i) => {
      if (b.ax === 'x') { pos.set(b.p, b.y, b.c); sc.set(b.len - 0.012, BH - 0.012, BT); } else { pos.set(b.c, b.y, b.p); sc.set(BT, BH - 0.012, b.len - 0.012); }
      m4.compose(pos, q, sc); brickMesh.setMatrixAt(i, m4);
      const v = 0.82 + R() * 0.3; col.setRGB(0.62 * v, 0.29 * v, 0.2 * v, THREE.SRGBColorSpace); brickMesh.setColorAt(i, col);
    });
    brickMesh.instanceMatrix.needsUpdate = true; brickMesh.instanceColor.needsUpdate = true;
    brickMesh.castShadow = brickMesh.receiveShadow = true; brickMesh.count = 0; brickMesh.frustumCulled = false;
    building.add(brickMesh);
  }
  const winPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), -1);
  {
    const f = [], g = [], t = 0.07;
    for (const w of wallLines) for (const [a, b] of w.spans) {
      const c = (a + b) / 2, h = WIN.y1 - WIN.y0, yc = (WIN.y0 + WIN.y1) / 2;
      const B = (ww, hh, dd, u, y) => (w.ax === 'x' ? plain(ww, hh, dd, c + u, y, w.c) : plain(dd, hh, ww, w.c, y, c + u));
      f.push(B(WIN.w, t, 0.12, 0, WIN.y0 + t / 2), B(WIN.w, t, 0.12, 0, WIN.y1 - t / 2), B(t, h, 0.12, -WIN.w / 2 + t / 2, yc), B(t, h, 0.12, WIN.w / 2 - t / 2, yc), B(t * 0.7, h, 0.1, 0, yc));
      g.push(B(WIN.w - 2 * t, h - 2 * t, 0.025, 0, yc));
    }
    building.add(mesh(merge(f), clipMat(M.frame, [winPlane])), mesh(merge(g), clipMat(M.glass, [winPlane]), false, false));
  }

  /* ---------- site dressing ---------- */
  const stakes = [], pts = [];
  for (const [x, z] of [[-PIT_W / 2 - 1, -PIT_D / 2 - 1], [PIT_W / 2 + 1, -PIT_D / 2 - 1], [PIT_W / 2 + 1, PIT_D / 2 + 1], [-PIT_W / 2 - 1, PIT_D / 2 + 1]]) {
    stakes.push(plain(0.08, 0.7, 0.08, x, 0.35, z)); pts.push(new THREE.Vector3(x, 0.55, z));
  }
  const stringLine = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), M.string);
  const stakeMesh = mesh(merge(stakes), M.ply);
  const setOut = grp(stringLine, stakeMesh); site.add(setOut);

  { // perimeter hoarding with a front gate
    const p = [], posts = [], X = 24, Z = 17;
    const run = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 3), ux = (x1 - x0) / L, uz = (z1 - z0) / L;
      for (let i = 0; i < n; i++) { const l = Math.min(3, L - i * 3), cx = x0 + ux * (i * 3 + l / 2), cz = z0 + uz * (i * 3 + l / 2);
        const horiz = Math.abs(ux) > 0.5; p.push(horiz ? plain(l - 0.05, 1.8, 0.06, cx, 0.9, cz) : plain(0.06, 1.8, l - 0.05, cx, 0.9, cz)); posts.push(plain(0.12, 2.0, 0.12, x0 + ux * i * 3, 1.0, z0 + uz * i * 3)); } };
    run(-X, -Z, X, -Z); run(X, -Z, X, Z); run(-X, Z, -X, -Z); run(-X, Z, -3.5, Z); run(3.5, Z, X, Z);
    site.add(mesh(merge(p), M.fence), mesh(merge(posts), M.dark));
  }
  { // material stacks, office, bundles
    const o = new THREE.Group();
    const sand = mesh(new THREE.ConeGeometry(2.4, 1.7, 14), M.sand); sand.position.set(15, 0.85, 10.5);
    const agg = mesh(new THREE.ConeGeometry(2.1, 1.5, 14), M.agg); agg.position.set(18.6, 0.75, 7.5);
    const brickStack = mesh(new THREE.BoxGeometry(2.4, 1.2, 1.2), std({ color: 0xa8553a, roughness: 0.95 })); brickStack.position.set(-16, 0.6, 9.5);
    const brickStack2 = brickStack.clone(); brickStack2.position.set(-13.4, 0.6, 9.7);
    const office = mesh(new THREE.BoxGeometry(6, 2.6, 2.5), M.container); office.position.set(-19, 1.3, -11.5);
    const officeDoor = mesh(new THREE.BoxGeometry(0.9, 2, 0.1), M.white); officeDoor.position.set(-17.5, 1.1, -10.22);
    const rb = []; for (let i = 0; i < 12; i++) rb.push(new THREE.CylinderGeometry(0.05, 0.05, 6, 6).rotateZ(Math.PI / 2).translate(0, 0.1 + (i % 4) * 0.12, (Math.floor(i / 4) - 1) * 0.14));
    const bundle = mesh(merge(rb), M.rebar); bundle.position.set(-16, 0, 13.4);
    const plyStack = mesh(new THREE.BoxGeometry(2.44, 0.5, 1.22), M.ply); plyStack.position.set(15.5, 0.25, -3.4);
    const cones = []; for (const [x, z] of [[-3.5, 14.5], [3.5, 14.5], [0, 17.8]]) { const c = mesh(new THREE.ConeGeometry(0.22, 0.6, 8), M.cone); c.position.set(x, 0.3, z); cones.push(c); }
    o.add(sand, agg, brickStack, brickStack2, office, officeDoor, bundle, plyStack, ...cones); site.add(o);
  }
  const soilMound = mesh(new THREE.ConeGeometry(3.4, 2.2, 16), M.soil); soilMound.position.set(-14.5, 0, 1.5); site.add(soilMound);
  const soilMound2 = mesh(new THREE.ConeGeometry(2.4, 1.6, 16), M.soil); soilMound2.position.set(-14.8, 0, -3.2); site.add(soilMound2);

  // excavator
  const exc = new THREE.Group(), turret = new THREE.Group(), boom = new THREE.Group(), stick = new THREE.Group();
  {
    exc.add(mesh(new THREE.BoxGeometry(4.2, 0.7, 1), M.dark).translateZ(1.2).translateY(0.35), mesh(new THREE.BoxGeometry(4.2, 0.7, 1), M.dark).translateZ(-1.2).translateY(0.35));
    turret.position.y = 0.9;
    turret.add(mesh(new THREE.BoxGeometry(3, 0.9, 2.6), M.yellow).translateY(0.2), mesh(new THREE.BoxGeometry(1.3, 1.3, 1.6), M.yellow).translateX(-0.5).translateY(1.1).translateZ(0.4), mesh(new THREE.BoxGeometry(1.1, 0.9, 1.4), M.glass).translateX(-0.5).translateY(1.2).translateZ(0.45), mesh(new THREE.BoxGeometry(1, 0.8, 2.4), M.dark).translateX(-1.6).translateY(0.3));
    boom.position.set(0.9, 0.5, -0.6); boom.add(mesh(new THREE.BoxGeometry(4.2, 0.4, 0.4), M.yellow).translateX(2.1));
    stick.position.set(4.2, 0, 0); stick.add(mesh(new THREE.BoxGeometry(3.2, 0.32, 0.32), M.yellow).translateX(1.6), mesh(new THREE.BoxGeometry(0.9, 0.7, 1.1), M.dark).translateX(3.3).translateY(-0.3));
    boom.add(stick); turret.add(boom); exc.add(turret);
    exc.position.set(-13, 0, -7.2); exc.rotation.y = 0.5; site.add(exc);
  }
  // tower crane
  const crane = new THREE.Group(), jib = new THREE.Group(), trolley = new THREE.Group();
  {
    const p = [], MH = 11;
    for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) p.push(plain(0.1, MH, 0.1, x, MH / 2, z));
    for (let y = 0.6; y < MH; y += 1.2) p.push(plain(1.1, 0.07, 0.07, 0, y, -0.5), plain(1.1, 0.07, 0.07, 0, y, 0.5), plain(0.07, 0.07, 1.1, -0.5, y, 0), plain(0.07, 0.07, 1.1, 0.5, y, 0));
    crane.add(mesh(merge(p), M.crane), mesh(new THREE.BoxGeometry(2.6, 0.5, 2.6), M.concrete).translateY(0.25));
    const j = []; const JL = 17;
    j.push(plain(JL + 5, 0.1, 0.1, (JL - 5) / 2 + 0.0, 0.4, 0), plain(JL + 5, 0.1, 0.1, (JL - 5) / 2, 0, -0.35), plain(JL + 5, 0.1, 0.1, (JL - 5) / 2, 0, 0.35));
    for (let x = -4; x < JL; x += 1.3) j.push(plain(0.06, 0.55, 0.06, x, 0.2, -0.17), plain(0.06, 0.55, 0.06, x, 0.2, 0.17));
    jib.add(mesh(merge(j), M.crane), mesh(new THREE.BoxGeometry(1.4, 0.9, 1.2), M.concrete).translateX(-4.2).translateY(-0.5), mesh(new THREE.BoxGeometry(0.9, 1.1, 0.9), M.white).translateY(0.7).translateX(0.4));

    /* --- Crane tension cables (pendants & hoist wire ropes) --- */
    const cable = (x0, y0, z0, x1, y1, z1, r = 0.012) => {
      const v0 = new THREE.Vector3(x0, y0, z0), v1 = new THREE.Vector3(x1, y1, z1);
      const len = v0.distanceTo(v1);
      const cg = new THREE.CylinderGeometry(r, r, len, 5);
      cg.translate(0, len / 2, 0).rotateX(Math.PI / 2);
      const m = mesh(cg, M.steel, false, false);
      m.position.copy(v0);
      m.lookAt(v1);
      return m;
    };

    // Tower apex A-frame struts
    jib.add(
      cable(0.3, 0.7, -0.3, 0.4, 2.6, 0, 0.028),
      cable(0.3, 0.7, 0.3, 0.4, 2.6, 0, 0.028),
      cable(-0.2, 0.7, 0, 0.4, 2.6, 0, 0.028)
    );
    // Stay cables from apex to jib and counter-jib
    jib.add(
      cable(0.4, 2.6, 0, -4.2, 0.45, 0, 0.02),   // counter-jib stay
      cable(0.4, 2.6, 0, 7.8, 0.45, 0, 0.016),   // front stay 1 (mid)
      cable(0.4, 2.6, 0, 15.0, 0.45, 0, 0.016),  // front stay 2 (outer)
      cable(-3.8, 0.03, 0, 16.5, 0.03, 0, 0.01)   // horizontal trolley guide cable
    );

    // Realistic Hook Block with sheaves and curved lifting hook
    const hookBlock = grp(
      mesh(new THREE.BoxGeometry(0.36, 0.44, 0.28), M.yellow),
      mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.32, 12).rotateX(Math.PI / 2), M.dark),
      mesh(new THREE.TorusGeometry(0.11, 0.028, 8, 16, Math.PI * 1.35).rotateZ(-Math.PI * 0.72).translate(0, -0.32, 0), M.steel)
    );
    hookBlock.position.y = -5.0;

    // Trolley with dual hoist wire ropes
    trolley.add(
      mesh(new THREE.BoxGeometry(0.55, 0.18, 0.7), M.dark),
      cable(-0.06, 0, -0.08, -0.06, -5.0, -0.08, 0.006),
      cable(0.06, 0, -0.08, 0.06, -5.0, -0.08, 0.006),
      cable(-0.06, 0, 0.08, -0.06, -5.0, 0.08, 0.006),
      cable(0.06, 0, 0.08, 0.06, -5.0, 0.08, 0.006),
      hookBlock
    );
    jib.add(trolley); jib.position.y = MH + 0.4; crane.add(jib);
    crane.position.set(13.5, 0, -12.5); site.add(crane);
  }
  // transit mixer (visible while concrete is being placed)
  const mixer = new THREE.Group(), drum = new THREE.Group();
  {
    mixer.add(mesh(new THREE.BoxGeometry(7.6, 0.5, 2.4), M.dark).translateY(0.85), mesh(new THREE.BoxGeometry(2, 1.9, 2.3), M.white).translateX(3).translateY(1.9));
    const d = mesh(new THREE.CylinderGeometry(1.15, 1.15, 4.4, 20).rotateZ(Math.PI / 2), M.orange); d.rotation.z = 0.12; // tilted drum body
    drum.add(d, mesh(new THREE.CylinderGeometry(0.3, 1.15, 1.1, 20).rotateZ(-Math.PI / 2), M.orange).translateX(-2.75));
    drum.position.set(-1, 2.2, 0); mixer.add(drum); mixer.position.set(-6.5, 0, 12.6); mixer.rotation.y = Math.PI; mixer.add(...[[-2.7, -1.2], [-2.7, 1.2], [1, -1.2], [1, 1.2], [3, -1.2], [3, 1.2]].map(([x, z]) => { const w = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.4, 14).rotateX(Math.PI / 2), M.dark); w.position.set(x, 0.5, z); return w; }));
    site.add(mixer);
  }

  /* ---------- final prep ---------- */
  const setMat = (m, a) => (m.visible = a);
  const buildingBox = new THREE.Box3();
  const tmp = new THREE.Vector3();
  let needsRender = true;

  const FOV_D = 32, FOV_M = 42;
  let L = lay;
  function resize(l) {
    L = l;
    renderer.setSize(l.w, l.h);
    camera.aspect = l.w / l.h; camera.fov = l.mobile ? FOV_M : FOV_D;
    const tanH = Math.tan((camera.fov * Math.PI) / 360);
    L.d0 = Math.max((26.5 / l.occ) / (2 * tanH * camera.aspect), 24 / (2 * tanH));
    if (l.mobile && Math.abs(l.shift) > 1) camera.setViewOffset(l.w, l.h, 0, -l.shift, l.w, l.h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate = true; needsRender = true;
    if (lastS) apply(lastS);
  }

  const lastBrick = { v: -1 };
  let lastS = null;
  function applyState(S) {
    lastS = S; const p = S.p;
    // excavation
    fill.position.y = -PIT_DEPTH * S.dig - 1.502;
    soilMound.scale.setScalar(Math.max(0.001, S.dig)); soilMound2.scale.setScalar(Math.max(0.001, S.dig));
    setOut.visible = S.dig < 0.12;
    // foundation
    pcc.scale.x = Math.max(S.pcc, 1e-4); pcc.visible = S.pcc > 0.001; cure(pccMat, seg(p, T.pcc[1], T.pcc[1] + 0.05));
    matPlane.constant = -9 + 18 * S.mat; raftBars.visible = S.mat > 0.001;
    raft.scale.x = Math.max(S.raft, 1e-4); raft.visible = S.raft > 0.001; cure(raftMat, seg(p, T.raft[1], T.raft[1] + 0.07));
    // columns
    cols.forEach((c, i) => {
      const rise = S.cage[i] > 0 ? -0.3 + S.cage[i] * (COL_H + 0.1) : -9;
      const hi = Math.max(-0.9 + S.starter * 1.6, rise);
      c.plane.constant = hi; c.cage.visible = hi > -0.84;
      c.conc.scale.y = Math.max(S.conc[i], 1e-4); c.conc.visible = S.conc[i] > 0.001;
      cure(c.m, seg(p, 0.47 + i * 0.0082, 0.54 + i * 0.0082));
    });
    // beams
    beams.forEach((b, i) => {
      b.plane.constant = b.o + S.bcage[i] * b.L; b.cage.visible = S.bcage[i] > 0.001;
      if (b.axis === 'x') b.conc.scale.set(Math.max(S.bconc[i], 1e-4), 1, 1); else b.conc.scale.set(1, 1, Math.max(S.bconc[i], 1e-4));
      b.conc.visible = S.bconc[i] > 0.001; cure(b.m, seg(p, T.bconc[1], T.bconc[1] + 0.06));
    });
    // formwork, props, slab
    const propHiY = -0.4 + 3.9 * S.props, propLoY = -0.4 + 4.3 * S.strip;
    propHi.constant = propHiY; propLo.constant = -propLoY; propsMat.visible = true;
    deck.scale.x = Math.max(S.deck, 1e-4); deck.visible = S.deck > 0.001 && S.strip < 0.999;
    deck.position.y = SLAB_UNDER - 0.03 - 0.5 * seg(S.strip, 0.4, 1);
    sPlane.constant = -9 + 18 * S.sbars; slabBarsMesh.visible = S.sbars > 0.001;
    slab.scale.x = Math.max(S.slab, 1e-4); slab.visible = S.slab > 0.001; cure(slabMat, seg(p, T.slab[1], T.slab[1] + 0.06));
    // walls + windows
    const n = Math.floor(S.brick * bricks.length); if (n !== lastBrick.v) { lastBrick.v = n; brickMesh.count = n; }
    winPlane.constant = WB + S.brick * (WT - WB) - 0.25;
    // site machinery (deterministic from p)
    const act = Math.sin(Math.PI * S.dig), ph = S.dig * 30;
    turret.rotation.y = 0.15 + act * Math.sin(ph) * 0.95; boom.rotation.z = -0.55 + act * 0.35 * Math.sin(ph * 2); stick.rotation.z = 0.9 - act * 0.5 * Math.sin(ph * 2 + 1);
    jib.rotation.y = 2.35 + 0.9 * Math.sin(p * 12); trolley.position.x = 9 + 4.5 * Math.sin(p * 9 + 1);
    const pour = inr(p, T.raft) || inr(p, T.col) || inr(p, T.bconc) || inr(p, T.slab) || inr(p, T.pcc);
    mixer.visible = pour; drum.rotation.x = p * 420;
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  }

  function updateCamera(p) {
    const e = (t) => t * t * (3 - 2 * t), k = e(p);
    const az = ((L.mobile ? 38 : 34) + 22 * k) * (Math.PI / 180), el = ((L.mobile ? 50 : 37) - (L.mobile ? 16 : 12) * k) * (Math.PI / 180);
    const d = L.d0 * (1 - 0.1 * k);
    const ty = -0.3 + 1.9 * k;
    camera.position.set(d * Math.sin(az) * Math.cos(el), ty + d * Math.sin(el), d * Math.cos(az) * Math.cos(el));
    camera.lookAt(0, ty, 0);
  }
  const apply = (S) => { updateCamera(S.p); applyState(S); };

  /* warm up: build every shader before the first scroll frame */
  try {
    const hidden = []; scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
    brickMesh.count = 1; resize(lay); await renderer.compileAsync(scene, camera);
    hidden.forEach((o) => { o.visible = false; });
  } catch (e) { /* compiled lazily on first frame instead */ }
  resize(lay);

  renderer.domElement.addEventListener('webglcontextlost', (e) => e.preventDefault());
  renderer.domElement.addEventListener('webglcontextrestored', () => { renderer.shadowMap.needsUpdate = true; if (lastS) apply(lastS); });
  function dispose() {
    scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    skyMat.dispose();
    Object.values(M).forEach((m) => m.dispose()); Object.values(TX).forEach((t) => t.dispose());
    renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
  }
  addEventListener('pagehide', dispose, { once: true });

  /* debug helpers (used by tests, only reachable with ?cpdebug) */
  function screenBox() {
    buildingBox.setFromObject(building); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const x of [buildingBox.min.x, buildingBox.max.x]) for (const y of [buildingBox.min.y, buildingBox.max.y]) for (const z of [buildingBox.min.z, buildingBox.max.z]) {
      tmp.set(x, y, z).project(camera); const sx = (tmp.x * 0.5 + 0.5) * L.w, sy = (-tmp.y * 0.5 + 0.5) * L.h; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    }
    return { x0, x1, y0, y1, maxY: buildingBox.max.y };
  }
  const info = () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, bricks: bricks.length, shown: brickMesh.count, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures });
  const signature = () => ({ pitFill: +fill.position.y.toFixed(3), pcc: +pcc.scale.x.toFixed(3), raft: +raft.scale.x.toFixed(3), cols: +cols.reduce((a, c) => a + c.conc.scale.y, 0).toFixed(3), beams: +beams.reduce((a, b) => a + b.conc.scale.x * b.conc.scale.z, 0).toFixed(3), slab: +slab.scale.x.toFixed(3), bricks: brickMesh.count, props: +propHi.constant.toFixed(3) });

  return { apply: (S) => apply(S), resize, dispose, screenBox, info, signature };
}
