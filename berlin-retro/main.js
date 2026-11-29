// RELAY WARD · BERLIN OST — a working Spree-side freight harbour, 1989, retrofitted with new optics.
import * as THREE from 'three';
import { at, nearest, ROUTE_LENGTH } from './scripts/berlin-route.mjs';

/* ─────────────────────────── renderer / scene ─────────────────────────── */
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.38;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0d1017');
scene.fog = new THREE.Fog('#0d1017', 30, 175);

const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 220);
camera.position.set(0, 3.4, 12);

/* ─────────────────────────── lights ─────────────────────────── */
scene.add(new THREE.HemisphereLight('#24304a', '#0a0c10', 1.75));
const moon = new THREE.DirectionalLight('#8fa8c8', 1.05);
moon.position.set(-26, 42, 8); moon.castShadow = true;
moon.shadow.mapSize.set(1024, 1024);
moon.shadow.camera.left = -34; moon.shadow.camera.right = 34; moon.shadow.camera.top = 30; moon.shadow.camera.bottom = -70; moon.shadow.camera.far = 120; moon.shadow.bias = -0.0004;
scene.add(moon);
const fill = new THREE.DirectionalLight('#3a4664', 0.6); fill.position.set(20, 18, -30); scene.add(fill);
const rim = new THREE.DirectionalLight('#6a7694', 0.75); rim.position.set(4, 26, 38); scene.add(rim);

// sodium lamps: real point lights where fixtures are + fake reflection streaks on the wet asphalt
const streakTex = (() => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255,170,70,0)'); grad.addColorStop(0.42, 'rgba(255,170,70,.55)'); grad.addColorStop(1, 'rgba(255,150,60,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c); return t;
})();
function addLamp(x, z) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 4.6, 6), new THREE.MeshStandardMaterial({ color: '#424755', roughness: 0.6, metalness: 0.7 }));
  pole.position.set(x, 2.3, z); pole.castShadow = true; scene.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.08), pole.material);
  arm.position.set(x - Math.sign(x) * 0.55, 4.55, z); scene.add(arm);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.2), new THREE.MeshStandardMaterial({ color: '#2a241c', emissive: '#ffb45a', emissiveIntensity: 2.6 }));
  head.position.set(x - Math.sign(x) * 1.05, 4.45, z); scene.add(head);
  const pt = new THREE.PointLight('#ff9a3c', 62, 21, 2.0); pt.position.set(x - Math.sign(x) * 1.05, 4.3, z); scene.add(pt);
  // reflection streak on the wet crown
  const streak = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 7.5), new THREE.MeshBasicMaterial({ map: streakTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 }));
  streak.rotation.x = -Math.PI / 2; streak.position.set(x - Math.sign(x) * 1.05, 0.02, z + 1.2); scene.add(streak);
}
const lampStations = [[0.092, -6.4], [0.27, 6.4], [0.45, -6.4], [0.58, 6.4], [0.71, -6.4], [0.80, 6.4], [0.86, -6.4], [0.93, 6.4]];
for (const [u, lat] of lampStations) { const p = at(u, lat); addLamp(p.x, p.z); }

/* ─────────────────────────── textures from canvases ─────────────────────────── */
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function textTex(text, { w = 512, h = 128, fg = '#ffd9a0', bg = '#1a1510', font = 'bold 84px "Avenir Next Condensed", Arial', glow = 18, border = null } = {}) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (border) { g.strokeStyle = border; g.lineWidth = Math.max(6, h * 0.07); g.strokeRect(8, 8, w - 16, h - 16); }
    g.shadowColor = fg; g.shadowBlur = glow; g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2);
  });
}
const facadeTex = (lit = 0.24, seed = 7) => canvasTex(256, 256, (g) => {
  g.fillStyle = '#4a5268'; g.fillRect(0, 0, 256, 256);
  let rnd = seed; const R = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const litNow = R() < lit;
    g.fillStyle = litNow ? '#ffb45a' : '#1e2126';
    g.fillRect(10 + x * 30, 14 + y * 28, 20, 14);
    if (litNow) { g.fillStyle = 'rgba(255,180,90,.28)'; g.fillRect(8 + x * 30, 12 + y * 28, 24, 18); }
  }
  g.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 40; i++) g.fillRect(R() * 256, R() * 256, 30 * R() + 6, 3);
});
const brickTex = canvasTex(256, 256, (g) => {
  g.fillStyle = '#553c30'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 12; x++) {
    g.fillStyle = (x + y) % 2 ? '#6b4d3d' : '#59443a';
    g.fillRect(x * 22 - (y % 2 ? 11 : 0), y * 16, 20, 14);
  }
  // arched window band
  for (let x = 0; x < 4; x++) {
    g.fillStyle = '#0c0a08'; g.beginPath(); g.arc(36 + x * 62, 150, 17, Math.PI, 0); g.fill(); g.fillRect(19 + x * 62, 150, 34, 46);
    g.fillStyle = '#ffb45a'; g.globalAlpha = 0.55; g.fillRect(23 + x * 62, 156, 26, 30); g.globalAlpha = 1;
  }
});
const containerTex = (c) => canvasTex(128, 128, (g) => {
  g.fillStyle = c; g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(0,0,0,.28)'; for (let x = 0; x < 128; x += 12) g.fillRect(x, 0, 4, 128);
  g.fillStyle = 'rgba(255,255,255,.06)'; for (let x = 6; x < 128; x += 12) g.fillRect(x, 0, 2, 128);
  g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 96, 128, 32);
});
const asphaltTex = canvasTex(256, 256, (g) => {
  g.fillStyle = '#565764'; g.fillRect(0, 0, 256, 256);
  let rnd = 13; const R = () => (rnd = (rnd * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${78 + R() * 60},${78 + R() * 60},${92 + R() * 60},${0.5 + R() * 0.5})`; g.fillRect(R() * 256, R() * 256, 1 + R() * 2.4, 1 + R() * 2.4); }
  g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 2;
  // wheel tracks: polished bands left by tyres on the crown
  g.globalAlpha = 0.5; g.fillStyle = '#33343c';
  [-0.88, 0.88].forEach((off) => { const px = Math.round((0.5 + off / 13.5) * 256); g.fillRect(px - 4, 0, 8, 256); });
  g.globalAlpha = 0.35; g.fillStyle = '#2a2b33';
  [-1.76, 1.76].forEach((off) => { const px = Math.round((0.5 + off / 13.5) * 256); g.fillRect(px - 2, 0, 4, 256); });
  // drain channels running to the gutters
  g.globalAlpha = 1; g.fillStyle = '#1f2028'; g.fillRect(4, 0, 7, 256); g.fillRect(245, 0, 7, 256);
});


// Broad reflection source: a painted night sky (amber horizon → cold zenith) through PMREM.
const skyEnvTex = canvasTex(64, 32, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 32);
  gr.addColorStop(0.0, '#232d44'); gr.addColorStop(0.40, '#241d18'); gr.addColorStop(0.50, '#3f2f1d'); gr.addColorStop(0.62, '#151310'); gr.addColorStop(1.0, '#04060a');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 32);
});
skyEnvTex.mapping = THREE.EquirectangularReflectionMapping;
skyEnvTex.colorSpace = THREE.SRGBColorSpace;
{
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(skyEnvTex).texture;
  pmrem.dispose();
}
/* ─────────────────────────── the ground: wet crowned road + gutters + curbs ─────────────────────────── */
const roadGeo = new THREE.PlaneGeometry(13.5, 150, 12, 60);
{
  const pos = roadGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i); pos.setZ(i, Math.cos((x / 6.75) * Math.PI * 0.5) * 0.16);  // crown: centre 16 cm proud
  }
  roadGeo.computeVertexNormals();
}
const road = new THREE.Mesh(roadGeo, new THREE.MeshStandardMaterial({ map: asphaltTex, color: '#c9c9c9', roughness: 0.26, metalness: 0.75, envMapIntensity: 0.6 }));
road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, -40); road.receiveShadow = true; scene.add(road);
const hafenTex = textTex('HAFEN', { w: 512, h: 160, fg: 'rgba(240,225,180,.6)', bg: 'rgba(0,0,0,0)', font: 'bold 120px "Avenir Next Condensed", Arial', glow: 0 });
const hafenPaint = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 2.4), new THREE.MeshStandardMaterial({ map: hafenTex, transparent: true, roughness: 0.5, metalness: 0.4, polygonOffset: true, polygonOffsetFactor: -1, opacity: 0.85 }));
hafenPaint.rotation.x = -Math.PI / 2; hafenPaint.rotation.z = Math.PI / 2; hafenPaint.position.set(0, 0.115, -26); scene.add(hafenPaint);
// lane paint: worn centre dashes
const dashTex = canvasTex(32, 128, (g) => { g.clearRect(0, 0, 32, 128); g.fillStyle = 'rgba(240,225,180,.85)'; g.fillRect(10, 8, 12, 52); });
for (const z of [16, 4, -8, -20, -32, -44, -56, -68, -80]) {
  const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 4.4), new THREE.MeshStandardMaterial({ map: dashTex, transparent: true, roughness: 0.5, metalness: 0.4, polygonOffset: true, polygonOffsetFactor: -1 }));
  dash.rotation.x = -Math.PI / 2; dash.position.set(0, 0.115, z); scene.add(dash);
}
// gutters: dark channels at both edges; curbs: raised light-edged strips
for (const side of [-1, 1]) {
  const gutter = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 150), new THREE.MeshStandardMaterial({ color: '#262730', roughness: 0.18, metalness: 0.7, envMapIntensity: 0.9 }));
  gutter.rotation.x = -Math.PI / 2; gutter.position.set(side * 7.35, 0.012, -40); scene.add(gutter);
  const curb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 150), new THREE.MeshStandardMaterial({ color: '#565862', roughness: 0.55, metalness: 0.15 }));
  curb.position.set(side * 8.15, 0.12, -40); curb.receiveShadow = true; scene.add(curb);
  const curbTop = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 150), new THREE.MeshStandardMaterial({ color: '#6a6d78', roughness: 0.4 }));
  curbTop.rotation.x = -Math.PI / 2; curbTop.position.set(side * 8.15, 0.245, -40); scene.add(curbTop);
}
// sidewalks beyond curbs
for (const side of [-1, 1]) {
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(6, 150), new THREE.MeshStandardMaterial({ color: '#3a3b46', roughness: 0.42, metalness: 0.3 }));
  walk.rotation.x = -Math.PI / 2; walk.position.set(side * 11.2, 0.005, -40); walk.receiveShadow = true; scene.add(walk);
}
// base world plane (under everything)
const base = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: '#2c2d36', roughness: 0.6 }));
base.rotation.x = -Math.PI / 2; base.position.y = -0.02; scene.add(base);

/* ─────────────────────────── the Spree + the axis landmark ─────────────────────────── */
const spree = new THREE.Mesh(new THREE.PlaneGeometry(300, 26), new THREE.MeshStandardMaterial({ color: '#090c12', roughness: 0.06, metalness: 0.9 }));
const moonStreakTex = canvasTex(64, 256, (g) => { const grad = g.createLinearGradient(0, 0, 0, 256); grad.addColorStop(0, 'rgba(160,185,225,0)'); grad.addColorStop(0.45, 'rgba(160,185,225,.5)'); grad.addColorStop(1, 'rgba(160,185,225,0)'); g.fillStyle = grad; g.fillRect(0, 0, 64, 256); });
const moonStreak = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 24), new THREE.MeshBasicMaterial({ map: moonStreakTex, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
moonStreak.rotation.x = -Math.PI / 2; moonStreak.position.set(-16, 0.02, -104); scene.add(moonStreak);
spree.rotation.x = -Math.PI / 2; spree.position.set(0, 0.01, -108); scene.add(spree);
const spreeStreak = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 22), new THREE.MeshBasicMaterial({ map: streakTex, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
spreeStreak.rotation.x = -Math.PI / 2; spreeStreak.position.set(0.4, 0.02, -103); scene.add(spreeStreak);
// Fernsehturm silhouette on the axis
const towerMat = new THREE.MeshStandardMaterial({ color: '#3d445c', roughness: 0.55, metalness: 0.4, emissive: '#232c44', emissiveIntensity: 0.55, fog: false });
const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.15, 26, 8), towerMat);
shaft.position.set(0, 13, -128); scene.add(shaft);
const ball = new THREE.Mesh(new THREE.SphereGeometry(2.05, 12, 10), new THREE.MeshStandardMaterial({ color: '#4a5578', roughness: 0.4, metalness: 0.6, emissive: '#37436b', emissiveIntensity: 0.7 }));
ball.position.set(0, 27.2, -128); scene.add(ball);
const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.28, 9, 6), towerMat);
spire.position.set(0, 33.4, -128); scene.add(spire);
const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), new THREE.MeshStandardMaterial({ color: '#200a08', emissive: '#ff2a1a', emissiveIntensity: 3, fog: false }));
beacon.position.set(0, 38, -128); scene.add(beacon);

// city glow on the horizon, far behind the spree
const glowTex = canvasTex(256, 128, (g) => { const gr = g.createRadialGradient(128, 110, 4, 128, 110, 120); gr.addColorStop(0, 'rgba(255,180,90,.85)'); gr.addColorStop(0.5, 'rgba(255,150,70,.28)'); gr.addColorStop(1, 'rgba(255,150,70,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 128); });
const horizon = new THREE.Mesh(new THREE.PlaneGeometry(150, 30), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.95, fog: false }));
horizon.position.set(0, 7.5, -148); scene.add(horizon);

/* ─────────────────────────── buildings ─────────────────────────── */
const buildings = [];  // AABBs for collision: {minX,maxX,minZ,maxZ}
function solid(x, z, w, d, h, mat, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, h / 2, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; scene.add(m);
  if (Math.abs(ry) < 0.01) buildings.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  return m;
}
const slabMat = new THREE.MeshStandardMaterial({ map: facadeTex(0.32, 11), color: '#d5dbe8', roughness: 0.7, metalness: 0.15 });
const hallMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.8, metalness: 0.1 });
const darkMat = new THREE.MeshStandardMaterial({ color: '#3c414e', roughness: 0.72, metalness: 0.22 });
// West: Plattenbau slab tower
solid(-17.5, -18, 13, 11, 25, slabMat);
solid(-16, 6, 9, 8, 12, darkMat);
// East: brick factory hall with arched bays
solid(16.5, -8, 11, 13, 8.5, hallMat);
solid(17, 9, 8, 9, 6.5, new THREE.MeshStandardMaterial({ map: facadeTex(0.1, 23), color: '#7a6a58', roughness: 0.8 }));
// East far: second slab, wedge
solid(19, -34, 10, 12, 17, slabMat);
// West far: low depot
solid(-15, -40, 12, 9, 5.5, darkMat);

// OSTGUT HAFEN gate (the start arch)
const gateMat = new THREE.MeshStandardMaterial({ color: '#465062', roughness: 0.5, metalness: 0.55 });
solid(-7.6, 10, 1.6, 1.6, 6.4, gateMat); solid(7.6, 10, 1.6, 1.6, 6.4, gateMat);
const beamTex = textTex('OSTGUT HAFEN', { w: 1024, h: 96, fg: '#ffb45a', bg: '#161310', font: 'bold 64px "Avenir Next Condensed", Arial', glow: 22 });
const beam = new THREE.Mesh(new THREE.BoxGeometry(16.8, 1.5, 1.2), new THREE.MeshStandardMaterial({ map: beamTex, emissive: '#ffb45a', emissiveIntensity: 0.9, emissiveMap: beamTex, roughness: 0.6 }));
beam.position.set(0, 6.6, 10); scene.add(beam);
const cctv = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#1a1e26', roughness: 0.3, metalness: 0.7 }));
cctv.position.set(-6.2, 7.5, 9.4); scene.add(cctv);
const cctvEye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshStandardMaterial({ color: '#300a08', emissive: '#ff2a1a', emissiveIntensity: 2.4 }));
cctvEye.position.set(-6.2, 7.38, 9.28); scene.add(cctvEye);
buildings.push({ minX: -8.4, maxX: -6.8, minZ: 9.2, maxZ: 10.8 }, { minX: 6.8, maxX: 8.4, minZ: 9.2, maxZ: 10.8 });

// IMBISS kiosk, west side
const kiosk = new THREE.Group();
const kioskBody = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.5, 2.6), new THREE.MeshStandardMaterial({ color: '#424856', roughness: 0.6 }));
kioskBody.position.y = 1.25; kioskBody.castShadow = true; kiosk.add(kioskBody);
const imbissTex = textTex('IMBISS', { w: 512, h: 128, fg: '#ffb45a', bg: '#241505', font: 'bold 96px "Avenir Next Condensed", Arial', glow: 26, border: '#ffb45a' });
const imbiss = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 0.95), new THREE.MeshStandardMaterial({ map: imbissTex, emissive: '#ffb45a', emissiveIntensity: 1.6, emissiveMap: imbissTex }));
imbiss.position.set(0, 2.35, 1.32); kiosk.add(imbiss);
const menuTex = textTex('WURST · POMMES · KOLA', { w: 512, h: 64, fg: '#ffe6c0', bg: '#120e0a', font: '32px Arial', glow: 4 });
const menu = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.42), new THREE.MeshStandardMaterial({ map: menuTex, emissive: '#ffe6c0', emissiveIntensity: 0.7, emissiveMap: menuTex }));
menu.position.set(0, 1.35, 1.32); kiosk.add(menu);
// interior: warm pane + two silhouette heads behind the counter
const pane = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.0), new THREE.MeshStandardMaterial({ color: '#3a2a12', emissive: '#ffcf8a', emissiveIntensity: 1.35 }));
pane.position.set(0, 1.62, 1.28); kiosk.add(pane);
for (const hx of [-0.55, 0.62]) {
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshStandardMaterial({ color: '#14100c', roughness: 0.9 }));
  head.position.set(hx, 1.32, 1.24); kiosk.add(head);
  const shoulders = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.08), head.material);
  shoulders.position.set(hx, 1.13, 1.24); kiosk.add(shoulders);
}
kiosk.position.set(-10.3, 0, -12); kiosk.rotation.y = 0.16; scene.add(kiosk);
// one figure waiting at the counter, lit by the sign
const figureMat = new THREE.MeshStandardMaterial({ color: '#181a20', roughness: 0.75 });
const figBody = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.24, 1.15, 8), figureMat); figBody.position.set(-8.6, 0.58, -11.15); figBody.castShadow = true; scene.add(figBody);
const figHead = new THREE.Mesh(new THREE.SphereGeometry(0.135, 8, 6), figureMat); figHead.position.set(-8.6, 1.32, -11.15); scene.add(figHead);
const figHalo = new THREE.PointLight('#ffb45a', 6, 3.5, 2); figHalo.position.set(-8.9, 2.3, -11.3); scene.add(figHalo);
buildings.push({ minX: -12.1, maxX: -8.5, minZ: -13.5, maxZ: -10.6 });

// RELAIS neon on the factory hall, teal
const relaisTex = textTex('RELAIS', { w: 512, h: 160, fg: '#49e6c8', bg: '#06231d', font: 'bold 108px "Avenir Next Condensed", Arial', glow: 34, border: '#49e6c8' });
const relais = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.45), new THREE.MeshStandardMaterial({ map: relaisTex, emissive: '#49e6c8', emissiveIntensity: 2.1, emissiveMap: relaisTex }));
relais.position.set(11.4, 5.4, -2.6); relais.rotation.y = -Math.PI / 2 - 0.06; scene.add(relais);
const relaisLight = new THREE.PointLight('#2ee6bb', 26, 12, 2); relaisLight.position.set(10.6, 5.4, -2.6); scene.add(relaisLight);
const relaisStreakTex = canvasTex(64, 256, (g) => { const grad = g.createLinearGradient(0, 0, 0, 256); grad.addColorStop(0, 'rgba(73,230,200,0)'); grad.addColorStop(0.4, 'rgba(73,230,200,.5)'); grad.addColorStop(1, 'rgba(73,230,200,0)'); g.fillStyle = grad; g.fillRect(0, 0, 64, 256); });
const relaisStreak = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 9), new THREE.MeshBasicMaterial({ map: relaisStreakTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
relaisStreak.rotation.x = -Math.PI / 2; relaisStreak.position.set(5.6, 0.025, -0.5); scene.add(relaisStreak);

// harbour crane, far east
const craneMat = new THREE.MeshStandardMaterial({ color: '#38404f', roughness: 0.6, metalness: 0.65 });
const craneMast = new THREE.Mesh(new THREE.BoxGeometry(1.6, 14, 1.6), craneMat); craneMast.position.set(15, 7, -46); craneMast.castShadow = true; scene.add(craneMast);
const craneJib = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.75, 0.75), craneMat); craneJib.position.set(11.6, 13.6, -46); craneJib.castShadow = true; scene.add(craneJib);
const craneBack = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.5, 1.5), craneMat); craneBack.position.set(19.4, 13.3, -46); scene.add(craneBack);
const hook = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.6, 0.35), craneMat); hook.position.set(8.4, 11.6, -46); scene.add(hook);
const workLamp = new THREE.PointLight('#bfe0ff', 22, 17, 2); workLamp.position.set(12, 12.6, -46); scene.add(workLamp);
buildings.push({ minX: 14.1, maxX: 15.9, minZ: -46.9, maxZ: -45.1 });

// containers stacked at the berth
const contCols = ['#7d4534', '#57694a', '#35496e', '#6e562a'];
[[11.8, -58, 0], [14.6, -59.5, 1], [12.8, -63, 2], [-12.5, -52, 3]].forEach(([x, z, vi], i) => {
  const c = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.6, 2.4), new THREE.MeshStandardMaterial({ map: containerTex(contCols[vi]), roughness: 0.62, metalness: 0.3 }));
  c.position.set(x, 1.3 + (i % 2) * 2.6, z); c.rotation.y = (i % 2 ? -0.06 : 0.08); c.castShadow = true; c.receiveShadow = true; scene.add(c);
  buildings.push({ minX: x - 2.8, maxX: x + 2.8, minZ: z - 1.3, maxZ: z + 1.3 });
});
// pallets + barrels scatter
const barrelMat = new THREE.MeshStandardMaterial({ color: '#4d566b', roughness: 0.45, metalness: 0.6 });
[[-8.9, -22, 0], [8.8, -33, 0.7], [-9.2, -47, 0.3]].forEach(([x, z, r]) => {
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.35, 10), barrelMat); b.position.set(x, 0.68, z); b.rotation.y = r; b.castShadow = true; scene.add(b);
});
const palletMat = new THREE.MeshStandardMaterial({ color: '#4c3a29', roughness: 0.8 });
[[-9, -30], [9.1, -24], [8.7, -54]].forEach(([x, z]) => {
  const p = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 1.3), palletMat); p.position.set(x, 0.08, z); scene.add(p);
});
// Berth 06 marker: two dock bollards + a small lit sign at the far end
const berthTex = textTex('BERTH 06', { w: 512, h: 128, fg: '#ffd9a0', bg: '#100d08', font: 'bold 84px "Avenir Next Condensed", Arial', glow: 20, border: '#ffd9a0' });
const berthSign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshStandardMaterial({ map: berthTex, emissive: '#ffd9a0', emissiveIntensity: 1.7, emissiveMap: berthTex }));
berthSign.position.set(-9.5, 2.6, -84); berthSign.rotation.y = 0.35; scene.add(berthSign);
for (const bx of [-2.5, 2.5]) {
  const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 1.1, 8), darkMat); bol.position.set(bx, 0.55, -88); scene.add(bol);
}
const berthLight = new THREE.PointLight('#ffd9a0', 16, 12, 2); berthLight.position.set(-9.5, 2.4, -84); scene.add(berthLight);


const smokeC = document.createElement('canvas'); smokeC.width = smokeC.height = 64; const sg = smokeC.getContext('2d');
const sgr = sg.createRadialGradient(32, 32, 2, 32, 32, 30); sgr.addColorStop(0, 'rgba(120,124,134,.55)'); sgr.addColorStop(1, 'rgba(120,124,134,0)');
sg.fillStyle = sgr; sg.fillRect(0, 0, 64, 64);
const smokeTex = new THREE.CanvasTexture(smokeC);
const smokeSprites = [];
for (let i = 0; i < 7; i++) {
  const m = new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0.5 });
  const sp = new THREE.Sprite(m); sp.position.set(13.5, 9.5 + Math.random() * 3, -10); sp.scale.setScalar(1.5 + Math.random()); scene.add(sp);
  smokeSprites.push({ sp, seed: Math.random() * 100, speed: 0.42 + Math.random() * 0.3 });
}

// far axis: warehouse flanks closing the vista + the Spree's far bank
const farMat = new THREE.MeshStandardMaterial({ color: '#1e222c', roughness: 0.8, metalness: 0.15, fog: false });
solid(-13.5, -74, 9, 7, 6.5, farMat); solid(13.5, -76, 10, 8, 5.2, farMat); solid(-9, -92, 8, 6, 8.5, farMat); solid(11, -94, 12, 7, 7.2, farMat);
// container rows flanking the berth approach
for (const [cx, cz, vi] of [[-9.4, -66, 0], [-9.4, -73, 2], [9.4, -68, 1], [9.6, -75.5, 3], [-9.2, -81, 1]]) {
  const c = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.5, 2.35), new THREE.MeshStandardMaterial({ map: containerTex(contCols[vi]), roughness: 0.62, metalness: 0.3 }));
  c.position.set(cx, 1.25, cz); c.rotation.y = cx < 0 ? 0.07 : -0.05; c.castShadow = true; c.receiveShadow = true; scene.add(c);
  buildings.push({ minX: cx - 2.7, maxX: cx + 2.7, minZ: cz - 1.25, maxZ: cz + 1.25 });
}
// second crane silhouette, far west behind the warehouses
const crane2Mast = new THREE.Mesh(new THREE.BoxGeometry(1.3, 11, 1.3), craneMat); crane2Mast.position.set(-18, 5.5, -70); scene.add(crane2Mast);
const crane2Jib = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.6, 0.6), craneMat); crane2Jib.position.set(-15.2, 10.8, -70); scene.add(crane2Jib);
// Spree far bank: a low industrial silhouette strip + one navigation light
const farbank = new THREE.Mesh(new THREE.BoxGeometry(120, 3.2, 6), farMat); farbank.position.set(0, 1.6, -121); scene.add(farbank);
const flankMat = new THREE.MeshStandardMaterial({ color: '#161a23', roughness: 0.85, metalness: 0.1, fog: false });
for (const [fx, fz, fw, fh, fd] of [[-30, -58, 18, 7, 10], [31, -64, 16, 9, 12], [-33, -80, 14, 10, 9], [28, -88, 20, 6, 11], [-26, -40, 12, 5, 8], [27, -46, 13, 6.5, 9]]) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, fd), flankMat);
  m.position.set(fx, fh / 2, fz); scene.add(m);
}
const navLight = new THREE.PointLight('#49e6c8', 10, 14, 2); navLight.position.set(28, 3.4, -119); scene.add(navLight);

/* ─────────────────────────── the car: 1989 harbour sedan, amber LED roof bar ─────────────────────────── */
const car = new THREE.Group();
const bodyMat = new THREE.MeshStandardMaterial({ color: '#525f75', roughness: 0.28, metalness: 0.6, envMapIntensity: 0.7 });
const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.62, 4.35), bodyMat); body.position.y = 0.62; body.castShadow = true; car.add(body);
const nose = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.4, 0.7), bodyMat); nose.position.set(0, 0.5, -2.35); car.add(nose);
const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.18, 0.6), bodyMat); trunk.position.set(0, 0.99, 1.95); trunk.castShadow = true; car.add(trunk);
for (const sx of [-1, 1]) {
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 3.2), new THREE.MeshStandardMaterial({ color: '#151a22', roughness: 0.55, metalness: 0.4 }));
  skirt.position.set(sx * 0.92, 0.31, 0); car.add(skirt);
  const marker = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.3), new THREE.MeshStandardMaterial({ color: '#2a1a08', emissive: '#ffb45a', emissiveIntensity: 1.5 }));
  marker.position.set(sx * 0.97, 0.66, 1.15); car.add(marker);
}
const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.09, 0.08), new THREE.MeshStandardMaterial({ color: '#6a7280', roughness: 0.25, metalness: 0.85 }));
bumper.position.set(0, 0.33, 2.2); car.add(bumper);
const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.52, 2.15), new THREE.MeshStandardMaterial({ color: '#333d54', roughness: 0.15, metalness: 0.75, envMapIntensity: 0.9 })); cabin.position.set(0, 1.12, 0.32); cabin.castShadow = true; car.add(cabin);
const roofBar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.34), new THREE.MeshStandardMaterial({ color: '#241a08', emissive: '#ffb45a', emissiveIntensity: 2.4 })); roofBar.position.set(0, 1.415, 0.28); car.add(roofBar);
const tail = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.06), new THREE.MeshStandardMaterial({ color: '#300a08', emissive: '#ff2a1a', emissiveIntensity: 2.2 })); tail.position.set(0, 0.72, 2.19); car.add(tail);
const headMat = new THREE.MeshStandardMaterial({ color: '#e8e4d0', emissive: '#fff6d8', emissiveIntensity: 3.2 });
for (const hx of [-0.62, 0.62]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.06), headMat); h.position.set(hx, 0.66, -2.71); car.add(h); }
const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 12);
const wheelMat = new THREE.MeshStandardMaterial({ color: '#08090b', roughness: 0.6 });
for (const [wx, wz] of [[-0.88, -1.42], [0.88, -1.42], [-0.88, 1.42], [0.88, 1.42]]) {
  const w = new THREE.Mesh(wheelGeo, wheelMat); w.rotation.z = Math.PI / 2; w.position.set(wx, 0.36, wz); car.add(w);
}
const beamL = new THREE.SpotLight('#ffeec2', 34, 26, 0.52, 0.5, 1.5); beamL.position.set(-0.6, 0.9, -2.4); beamL.target.position.set(-1.1, 0, -13); car.add(beamL); car.add(beamL.target);
const beamR = new THREE.SpotLight('#ffeec2', 34, 26, 0.52, 0.5, 1.5); beamR.position.set(0.6, 0.9, -2.4); beamR.target.position.set(1.1, 0, -13); car.add(beamR); car.add(beamR.target);
// fake AO blob under the car
const blobTex = canvasTex(128, 64, (g) => { const gr = g.createRadialGradient(64, 32, 2, 64, 32, 62); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 64); });
const blob = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.2), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
blob.rotation.x = -Math.PI / 2; blob.position.y = 0.005; car.add(blob);
car.position.set(0, 0, 6); scene.add(car);

/* ─────────────────────────── rain ─────────────────────────── */
const RAIN_N = 700;
const rainGeo = new THREE.BufferGeometry();
const rainPos = new Float32Array(RAIN_N * 6);
for (let i = 0; i < RAIN_N; i++) {
  const x = (Math.random() - 0.5) * 60, y = Math.random() * 24 + 2, z = (Math.random() - 0.5) * 80;
  rainPos.set([x, y, z, x + 0.25, y - 1.35, z], i * 6);
}
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: '#8fa4bd', transparent: true, opacity: 0.34 }));
scene.add(rain);

/* ─────────────────────────── input ─────────────────────────── */
const keys = {};
addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'KeyC') camMode = 1 - camMode; if (e.code === 'KeyM') toggleAudio(); });
addEventListener('keyup', e => { keys[e.code] = false; });
let camMode = 0;

/* ─────────────────────────── game state / waypoints ─────────────────────────── */
const BERTH = { x: 0, z: -88 };
const waypoints = [
  { x: 0, z: 10, r: 6, hit: false, msg: 'OSTGUT HAFEN. Boxed pair in your trunk, 04. Berth 06, due Ballast Current out. Mind the rain — the crown bleeds to the gutters.', tag: 'SOUTH LOCK / DISPATCH' },
  { x: 0, z: -12, r: 6, hit: false, msg: 'IMBIẞ corner acknowledges. Do not stop — the night shift is watching the meter run.', tag: 'SOUTH LOCK / DISPATCH' },
  { x: 10, z: -46, r: 7, hit: false, msg: 'Crane two on shift, lights low. Do not idle under the hook. Roll through, keep it smooth.', tag: 'SOUTH LOCK / DISPATCH' },
  { x: 0, z: -84, r: 7.5, hit: false, msg: 'Berth 06. Box confirmed. Delivery logged 22:58. Good run, 04. Ballast Current out.', tag: 'BERTH 06 / DISPATCH' },
];
let dispatchIdx = 0, delivered = false;
const dispatchText = document.getElementById('dispatch-text');
const dispatchTag = document.querySelector('.freq');
function say(msg, tag) {
  dispatchText.textContent = msg; if (tag) dispatchTag.textContent = tag;
  blip();
  const d = new Date(); document.getElementById('dispatch-time').textContent = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
function blip() {
  if (!audio.ctx) return;
  const t = audio.ctx.currentTime;
  [0, 0.09].forEach((dt, i) => {
    const o = audio.ctx.createOscillator(), g = audio.ctx.createGain();
    o.type = 'square'; o.frequency.value = i ? 1320 : 1760;
    g.gain.setValueAtTime(0.0001, t + dt); g.gain.exponentialRampToValueAtTime(0.05, t + dt + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.07);
    o.connect(g).connect(audio.master); o.start(t + dt); o.stop(t + dt + 0.09);
  });
}

/* ─────────────────────────── audio (all synth, no files) ─────────────────────────── */
const audio = { ctx: null, master: null, engine: null, engineGain: null, engineFilter: null, noise: null, noiseGain: null, rainGain: null, padGain: null, muted: false };
function initAudio() {
  if (audio.ctx) return;
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  audio.ctx = ctx;
  const master = ctx.createGain(); master.gain.value = 0.85; master.connect(ctx.destination); audio.master = master;
  // engine: two detuned saws -> lowpass; gain follows throttle
  const eg = ctx.createGain(); eg.gain.value = 0.0;
  const ef = ctx.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 320; ef.Q.value = 6;
  const o1 = ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 62;
  const o2 = ctx.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = 63.6;
  o1.connect(ef); o2.connect(ef); ef.connect(eg); eg.connect(master);
  o1.start(); o2.start();
  // grit: noise through bandpass, scales with speed
  const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource(); noise.buffer = nb; noise.loop = true;
  const nFilter = ctx.createBiquadFilter(); nFilter.type = 'bandpass'; nFilter.frequency.value = 900; nFilter.Q.value = 0.7;
  const nGain = ctx.createGain(); nGain.gain.value = 0.0;
  noise.connect(nFilter); nFilter.connect(nGain); nGain.connect(master); noise.start();
  // rain: filtered noise, steady
  const rain = ctx.createBufferSource(); rain.buffer = nb; rain.loop = true; rain.playbackRate.value = 0.7;
  const rFilter = ctx.createBiquadFilter(); rFilter.type = 'lowpass'; rFilter.frequency.value = 1500;
  const rGain = ctx.createGain(); rGain.gain.value = 0.075;
  rain.connect(rFilter); rFilter.connect(rGain); rGain.connect(master); rain.start();
  // pad: A2 E3 A3 detuned tri, very quiet — Ballast Current under everything
  const pGain = ctx.createGain(); pGain.gain.value = 0.028;
  [[110, 'triangle'], [164.8, 'sine'], [220, 'triangle']].forEach(([f, t]) => {
    const o = ctx.createOscillator(); o.type = t; o.frequency.value = f;
    const g = ctx.createGain(); g.gain.value = 0.33;
    o.connect(g); g.connect(pGain); o.start();
  });
  const pFilter = ctx.createBiquadFilter(); pFilter.type = 'lowpass'; pFilter.frequency.value = 700;
  pGain.connect(pFilter); pFilter.connect(master);
  audio.engine = { o1, o2, ef }; audio.engineGain = eg; audio.noiseGain = nGain; audio.padGain = pGain; audio.rainGain = rGain;
}
function toggleAudio() {
  audio.muted = !audio.muted;
  if (audio.master) audio.master.gain.value = audio.muted ? 0 : 0.85;
  document.getElementById('btn-audio').textContent = audio.muted ? 'Audio off' : 'Audio on';
}

/* ─────────────────────────── physics ─────────────────────────── */
const state = { x: 0, z: 6, heading: 0, speed: 0, nitro: 1 };         // heading 0 faces -z (into the map)
function stepCar(dt) {
  const throttle = (keys.KeyW || keys.ArrowUp) ? 1 : 0;
  const brake = (keys.KeyS || keys.ArrowDown) ? 1 : 0;
  const steer = ((keys.KeyA || keys.ArrowLeft) ? 1 : 0) - ((keys.KeyD || keys.ArrowRight) ? 1 : 0);
  const boost = keys.ShiftLeft && state.nitro > 0.02 && throttle ? 1 : 0;
  const maxSpeed = boost ? 30 : 17;
  if (throttle) state.speed += (7.2 + boost * 6.5) * dt;
  else if (brake) state.speed -= 9.5 * dt;
  state.speed -= state.speed * 0.22 * dt;                       // drag
  state.speed = Math.max(-6, Math.min(maxSpeed, state.speed));
  if (boost) state.nitro = Math.max(0, state.nitro - 0.24 * dt); else state.nitro = Math.min(1, state.nitro + 0.09 * dt);
  const steerAuthority = 1.9 * Math.min(1, Math.abs(state.speed) / 8) * Math.sign(state.speed || 1);
  state.heading += steer * steerAuthority * dt * (state.speed >= 0 ? 1 : -1);
  state.x += Math.sin(state.heading) * -state.speed * dt;
  state.z += Math.cos(state.heading) * -state.speed * dt;
  // building collisions: circle vs AABB, push out + kill some speed
  for (const b of buildings) {
    const cx = Math.max(b.minX, Math.min(state.x, b.maxX));
    const cz = Math.max(b.minZ, Math.min(state.z, b.maxZ));
    const dx = state.x - cx, dz = state.z - cz, d2 = dx * dx + dz * dz, r = 1.35;
    if (d2 < r * r) {
      const d = Math.sqrt(d2) || 0.001, push = (r - d) / d;
      state.x += dx * push; state.z += dz * push; state.speed *= 0.45;
    }
  }
  state.x = Math.max(-30, Math.min(30, state.x));
  state.z = Math.max(-100, Math.min(18, state.z));
  car.position.set(state.x, 0, state.z);
  car.rotation.y = state.heading;   // nose (-z local) leads
}

/* ─────────────────────────── camera (chase + hood) ─────────────────────────── */
const camPos = new THREE.Vector3(0, 3.4, 12);
const camLook = new THREE.Vector3();
function stepCamera(dt) {
  const back = camMode === 0 ? 8.2 : 0.4, up = camMode === 0 ? 3.6 : 1.72;
  const bx = state.x - Math.sin(state.heading) * -back, bz = state.z - Math.cos(state.heading) * -back;
  camPos.x += (bx - camPos.x) * Math.min(1, dt * 4.2);
  camPos.y += (up - camPos.y) * Math.min(1, dt * 4.2);
  camPos.z += (bz - camPos.z) * Math.min(1, dt * 4.2);
  camera.position.copy(camPos);
  camLook.set(state.x - Math.sin(state.heading) * -2.4, 1.05, state.z - Math.cos(state.heading) * -2.4);
  camera.lookAt(camLook);
}

/* ─────────────────────────── HUD: speedo, minimap, nitro, objective ─────────────────────────── */
const speedo = document.getElementById('speedo'), sctx = speedo.getContext('2d');
const minimap = document.getElementById('minimap'), mctx = minimap.getContext('2d');
const gearEl = document.getElementById('gear');
const nitroFill = document.getElementById('nitro-fill');
const objDist = document.getElementById('obj-dist');
function drawSpeedo(kmh) {
  const W = 190, C = W / 2;
  sctx.clearRect(0, 0, W, W);
  sctx.strokeStyle = 'rgba(255,179,71,.18)'; sctx.lineWidth = 14;
  sctx.beginPath(); sctx.arc(C, C + 6, 74, Math.PI * 0.78, Math.PI * 2.22); sctx.stroke();
  sctx.strokeStyle = '#ffb45a'; sctx.lineWidth = 3;
  for (let v = 0; v <= 140; v += 20) {
    const a = Math.PI * 0.78 + (v / 140) * Math.PI * 1.44;
    const r0 = 62, r1 = v % 40 === 0 ? 74 : 69;
    sctx.beginPath(); sctx.moveTo(C + Math.cos(a) * r0, C + 6 + Math.sin(a) * r0); sctx.lineTo(C + Math.cos(a) * r1, C + 6 + Math.sin(a) * r1); sctx.stroke();
  }
  sctx.fillStyle = '#c9b892'; sctx.font = '10px Arial'; sctx.textAlign = 'center';
  for (let v = 0; v <= 140; v += 40) {
    const a = Math.PI * 0.78 + (v / 140) * Math.PI * 1.44;
    sctx.fillText(String(v), C + Math.cos(a) * 47, C + 9 + Math.sin(a) * 47);
  }
  const a = Math.PI * 0.78 + (Math.min(kmh, 140) / 140) * Math.PI * 1.44;
  sctx.strokeStyle = '#ffd9a0'; sctx.lineWidth = 4; sctx.shadowColor = '#ffb45a'; sctx.shadowBlur = 10;
  sctx.beginPath(); sctx.moveTo(C, C + 6); sctx.lineTo(C + Math.cos(a) * 60, C + 6 + Math.sin(a) * 60); sctx.stroke();
  sctx.shadowBlur = 0;
  sctx.fillStyle = '#ffd9a0'; sctx.beginPath(); sctx.arc(C, C + 6, 6, 0, 7); sctx.fill();
  sctx.fillStyle = '#8a7a5a'; sctx.font = '9px Arial'; sctx.fillText('KM/H', C, C + 28);
}
function drawMinimap() {
  const W = 180; mctx.clearRect(0, 0, W, W);
  mctx.fillStyle = 'rgba(16,18,22,.9)'; mctx.fillRect(0, 0, W, W);
  const mx = (x) => W / 2 + x * 1.55, mz = (z) => 26 + (10 - z) * 1.28;
  mctx.strokeStyle = 'rgba(255,179,71,.22)'; mctx.lineWidth = 9; mctx.lineCap = 'round';
  mctx.beginPath(); mctx.moveTo(mx(0), mz(14)); mctx.lineTo(mx(0), mz(-98)); mctx.stroke();
  mctx.strokeStyle = 'rgba(73,230,200,.3)'; mctx.lineWidth = 4;
  mctx.beginPath(); mctx.moveTo(0, mz(-108)); mctx.lineTo(W, mz(-108)); mctx.stroke();
  // berth marker
  mctx.fillStyle = '#ffb45a'; mctx.beginPath(); mctx.arc(mx(0), mz(-88), 4.5, 0, 7); mctx.fill();
  mctx.fillStyle = '#ffe6c0'; mctx.font = '9px Arial'; mctx.textAlign = 'center'; mctx.fillText('06', mx(0), mz(-88) - 8);
  // car dot
  const px = mx(state.x), pz = mz(state.z);
  mctx.fillStyle = '#ffd9a0'; mctx.shadowColor = '#ffb45a'; mctx.shadowBlur = 8;
  mctx.beginPath(); mctx.arc(px, pz, 4, 0, 7); mctx.fill(); mctx.shadowBlur = 0;
  mctx.strokeStyle = 'rgba(255,232,192,.35)'; mctx.lineWidth = 1; mctx.beginPath(); mctx.arc(px, pz, 8 + Math.sin(performance.now() * 0.005) * 2, 0, 7); mctx.stroke();
  mctx.fillStyle = '#8a7a5a'; mctx.font = '8px Arial'; mctx.textAlign = 'left'; mctx.fillText('N ↑', 8, 14);
}
function gearFor(kmh) {
  if (kmh < 1) return 'N';
  if (kmh < 30) return '1'; if (kmh < 60) return '2'; if (kmh < 95) return '3'; return '4';
}

/* ─────────────────────────── waypoints + delivery ─────────────────────────── */
const toast = document.getElementById('toast');
function checkWaypoints() {
  for (const wp of waypoints) {
    if (wp.hit) continue;
    const dx = state.x - wp.x, dz = state.z - wp.z;
    if (dx * dx + dz * dz < wp.r * wp.r) {
      wp.hit = true;
      say(wp.msg, wp.tag);
      if (wp === waypoints[waypoints.length - 1] && !delivered) {
        delivered = true;
        toast.textContent = 'DELIVERED · BERTH 06';
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3200);
        document.getElementById('objective').innerHTML = 'DELIVERED<span id="obj-dist" style="color:var(--ok)">LOGGED</span>';
      }
    }
  }
}

/* ─────────────────────────── start veil / loop ─────────────────────────── */
const REF = new URLSearchParams(location.search).has('ref');
if (REF) {
  document.getElementById('start-veil').style.display = 'none';
  Object.assign(state, { x: -1.15, z: -7.5, heading: 0.02, speed: 0, nitro: 0.6 });
  car.position.set(state.x, 0, state.z);
  car.rotation.y = state.heading;
  camPos.set(2.6, 2.5, 0.6);
  document.getElementById('dispatch-text').textContent = 'Fixed reference — station 0.18, cam 3, watch 06, sim 22:58.';
  document.querySelector('.freq').textContent = 'RELAY WARD / FIXED VIEW';
}

document.getElementById('btn-start').addEventListener('click', () => {
  initAudio();
  const veil = document.getElementById('start-veil');
  veil.style.opacity = '0';
  setTimeout(() => { veil.style.display = 'none'; }, 650);
  say('Ostgut Hafen gate acknowledges. Boxed pair in your trunk, 04 — Berth 06. Two cranes, one night shift. Roll.', 'SOUTH LOCK / DISPATCH');
});
document.getElementById('btn-audio').addEventListener('click', toggleAudio);
document.getElementById('btn-menu').addEventListener('click', () => { location.reload(); });

let last = performance.now();
renderer.setAnimationLoop(() => {
  const now = performance.now();
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!REF) { stepCar(dt); }
  stepCamera(dt);
  // smoke drifts up from the stack
  if (!REF) for (const sm of smokeSprites) {
    sm.sp.position.y += sm.speed * dt;
    sm.sp.position.x += Math.sin(now * 0.0007 + sm.seed) * dt * 0.35;
    sm.sp.material.opacity = Math.max(0, 0.5 - (sm.sp.position.y - 9.5) * 0.055);
    sm.sp.scale.setScalar(sm.sp.scale.x + dt * 0.55);
    if (sm.sp.position.y > 18 || sm.sp.material.opacity <= 0.02) { sm.sp.position.set(13.5, 9.2, -10); sm.sp.scale.setScalar(1.4 + Math.random()); sm.sp.material.opacity = 0.5; }
  }
  // rain falls
  if (REF) { /* frozen for the reference capture */ } else {
  const pos = rainGeo.attributes.position.array;
  for (let i = 0; i < pos.length; i += 6) {
    pos[i + 1] -= 14.5 * dt; pos[i + 4] -= 14.5 * dt;
    if (pos[i + 1] < 0) { const ny = 22 + Math.random() * 4; pos[i + 1] = ny; pos[i + 4] = ny - 1.35; }
  }
  rainGeo.attributes.position.needsUpdate = true;
  }
  rain.position.set(camera.position.x, 0, camera.position.z);
  // beacon blink
  beacon.material.emissiveIntensity = 2.4 + Math.sin(now * 0.0052) * 2.1;
  // waypoints + HUD
  if (!REF) checkWaypoints();
  const kmh = Math.abs(state.speed) * 3.6;
  drawSpeedo(kmh); drawMinimap();
  gearEl.textContent = gearFor(kmh);
  nitroFill.style.width = `${state.nitro * 100}%`;
  const dx = BERTH.x - state.x, dz = BERTH.z - state.z;
  if (!delivered) objDist.textContent = `${Math.max(0, Math.round(Math.hypot(dx, dz)))} m`;
  // engine audio follows speed
  if (audio.ctx && !REF) {
    const rpm = 62 + Math.abs(state.speed) * 6.2 + ((keys.KeyW || keys.ArrowUp) ? 8 : 0);
    audio.engine.o1.frequency.setTargetAtTime(rpm, audio.ctx.currentTime, 0.09);
    audio.engine.o2.frequency.setTargetAtTime(rpm * 1.026, audio.ctx.currentTime, 0.09);
    audio.engine.ef.frequency.setTargetAtTime(240 + Math.abs(state.speed) * 34, audio.ctx.currentTime, 0.12);
    audio.engineGain.gain.setTargetAtTime((keys.KeyW || keys.ArrowUp) ? 0.055 + Math.abs(state.speed) * 0.0022 : 0.018, audio.ctx.currentTime, 0.15);
    audio.noiseGain.gain.setTargetAtTime(Math.min(0.05, Math.abs(state.speed) * 0.0016), audio.ctx.currentTime, 0.2);
  }
  renderer.render(scene, camera);
});
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
