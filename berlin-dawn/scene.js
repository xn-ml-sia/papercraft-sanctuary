// papercraft / scenes / berlin-dawn / scene.js
// AN 8-SECOND VERTICAL REEL OF A PAPER BERLIN CITY WAKING UP AT DAWN.
//
// PAPER SPEC
//   BRIEF      paper Berlin at dawn, the city waking. 9:16 Reel, 1080x1920, 8 s, 30 fps. Must: pre-dawn, then first
//              light; street lamps and lit windows cooling off as the sun comes up; the Spree; the Fernsehturm;
//              the Berliner Dom; Brandenburg Gate far away; two Plattenbauten; a bakery chimney smoking; birds crossing.
//              No hero (a film). Must not: a sky or horizon anywhere, photoreal glass, a postcard palette.
//   SUBJECT    the Fernsehturm above Alexanderplatz; first light breaks behind it as the frame holds.
//   STOCK      matte card; warm kraft backs; corrugated-look crane masts (printed).
//   PALETTE    derived from the brief (dawn over Berlin): ground #a1938a (dusty rose-grey), groundDark #7e736d;
//              lead: concrete #d8d2c4 (tower), brick #8a4636 (Marienkirche, bakery), patina #6f9a86 (Dom dome),
//              cream #ddd5c2 (Plattenbauten), rust #9a5a3a; accents: dawn gold #f2b25c (sun/lit panes), lamp amber
//              #ffb96a; ink #2b2224; shadow tint #151a38 (pre-dawn navy); haze #352f52 pre-dawn -> #e6cbb2 dawn.
//   LIGHT      predawn: cool mauve key, lamps + windows carry the warmth (mood predawn). dawn: warm gold key low in
//              the east (mood dawn). The film blends between them as the camera pushes in.
//   LENS       fov 28, pitch ~46 deg down; one sharp band along the street axis/tower; blur top and bottom; bottom
//              edge: a bench and a tall lamp card, both soft.
//   FORMAT     1080x1920, 8 s, 30 fps; safe box x 120-888, y 288-1248 (Meta all-platforms margins); tower in it.
//   GROUND     printed page: dusty washes; the Spree as a torn teal band; Karl-Liebknecht-Str as a pale ribbon from
//              the bottom edge to the tower (the leading line); Alexanderplatz as a torn pale plaza; cobble drifts.
//   LAYOUT     leading line: the street (bottom centre -> tower). Landmarks: Fernsehturm (far top centre), Berliner
//              Dom (right mid), Brandenburg Gate (far left, flat layers), Marienkirche (centre mid). Groups: two
//              Plattenbauten flanking the street, cranes by the plaza, trees along the street, a bakery (smoke) low
//              right. Clearings: the plaza, the river verge bottom left.
//   MOTION     one committed move: a slow dolly-in and rise (8 s, eased). World rises once on cue at 0.3 s. Smoke
//              and birds are the world's own life. Lamps and windows cool as dawn comes.
//   LIFE       two kinds: birds (one crossing ~5-6 s), chimney smoke (bakery). No insects, no leaves.
//   TYPES      crosses (tower shaft, church tower, trees, cranes), box folds (Dom body, Plattenbauten, bakery),
//              layered flats (Brandenburg Gate), extruded disk stacks (tower sphere, Dom dome), plain cards
//              (lamps, bench, foreground framing cards).
//   SOUND      none (visual deliverable).
//   BANNED     sky/horizon/table/book edge anywhere; gloss; stamped repeats; saturated green; postcard colours;
//              grey shadows; a halo round any card.
//   QA         capture overview + time=2,5,8 at reel size: tower inside the safe box, no sky, lamps clearly on in
//              time=2 and off in time=8, shadows navy, one soft sharp band, no card cuts another.
// ------------------------------------------------------------------------------------------------------------------

import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, crossCard, boxFold, prismFold, extrudedLayerStack } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness } from './harness.js';
import { renderScoreOffline } from 'papercraft/lib/paper-music.js';
import { glideSchedule, polarCameraPos, checkContinuity } from 'papercraft/lib/paper-motion.js';

const C = {
  ground: '#a1938a', groundDark: '#7e736d', washA: '#b3a094', washB: '#8f857c', washC: '#b9a79a',
  spree: '#3f8d8c', spreeDeep: '#2c6064', foam: '#efe6d2',
  street: '#cdbfa6', streetEdge: '#8f8272', plaza: '#b7ab98',
  tower: '#d8d2c4', towerDark: '#b5afa2', towerBand: '#8a4030',
  brick: '#8a4636', brickDark: '#6e3628', patina: '#6f9a86', patinaDark: '#4e7060',
  cream: '#ddd5c2', creamDark: '#b8b09e', ink: '#2b2224', gold: '#f2b25c', lamp: '#ffb96a',
  tree: '#49544a', treeDark: '#333d33', trunk: '#4a342a', crane: '#d89a44', craneDark: '#9a6a2c',
};

const spreeX = (z) => 6 - z * 0.72 + Math.sin(z * 0.16) * 2.2 + Math.sin(z * 0.31 + 1.4) * 1.4;
const STREET = [[11.5, 34], [9.4, 26], [6.9, 17], [3.5, 8], [0.6, -2], [-0.8, -12], [-0.9, -22]];
const streetX = (z) => {
  for (let i = 0; i < STREET.length - 1; i++) {
    const [x0, z0] = STREET[i], [x1, z1] = STREET[i + 1];
    if (z <= z0 && z >= z1) return x0 + (x1 - x0) * (z0 - z) / (z0 - z1);
  }
  return STREET[STREET.length - 1][0];
};
const TOWER = [0, -24], DOME = [-6.5, -14], GATE = [-26, -33], CHURCH = [3, -14];
const SLAB_A = [-17, -4], SLAB_B = [19, 0], BAKERY = [12, 6];

const MOODS = {
  predawn: { key: '#9aa0c8', ki: 2.35, dir: [-0.55, 0.42, 0.55], fill: '#7c759f', fi: 1.6, sky: '#565e8c', skyG: '#262443', si: 1.1, leak: '#2e2a4e', wrap: 0.5, glow: 1.3, lamp: 5.6,
    post: { exposure: 0.95, tint: [0.96, 0.97, 1.06], saturation: 0.9, haze: '#2e2c50', hazeStart: 12, hazeEnd: 70, hazeAmount: 0.6, vignette: 0.22, vignetteColor: '#0a081c', shadowTint: '#121a3c', shadowLift: 0.04 } },
  dawn: { key: '#ffc38a', ki: 2.8, dir: [-0.78, 0.34, 0.5], fill: '#cbb2bd', fi: 0.9, sky: '#ffe0c0', skyG: '#6f5c58', si: 0.42, leak: '#8f5a40', wrap: 0.3, glow: 0.32, lamp: 0.0,
    post: { exposure: 0.9, tint: [1.03, 1.0, 0.97], saturation: 1.0, haze: '#e6cbb2', hazeStart: 24, hazeEnd: 90, hazeAmount: 0.2, vignette: 0.15, vignetteColor: '#181010', shadowTint: '#3a2c48' } },
};

const H = createHarness({
  bounds: { x0: -56, x1: 56, z0: -58, z1: 34 },
  ground: C.ground,
  stock: '#ece6da',
  moods: MOODS,
  autoOpen: false,       // a film: the rise is on cue
  view: { pitch: 47, dist: 68, target: [0, 5, -8], fov: 28 },
  subject: TOWER,        // a tall frame swings to the landmark and lifts it clear of the captions
  lights: { key: '#ffc38a', keyIntensity: 2.8, keyDir: [-0.78, 0.34, 0.5], fill: '#cbb2bd', fillIntensity: 0.9,
    sky: '#ffe0c0', skyG: '#6f5c58', skyIntensity: 0.42, distance: 80, shadowExtent: 46, mapSize: 2048 },
});

// ---- the printed ground (this world's floor) ---------------------------------------------------------------------
H.printGround(({ g, ppu, X, Z, rnd, washes, torn, band, ribbon, line, drifts }) => {
  washes([C.washA, C.washA, C.washB, C.washC, C.groundDark]);
  // the Spree (this world's only water): torn teal band, pale fibrous rim
  torn(band(spreeX, (z) => 2.6 + Math.sin(z * 0.3) * 0.3), C.foam);
  torn(band(spreeX, (z) => 2.0 + Math.sin(z * 0.4 + 1) * 0.25), C.spree);
  torn(band(spreeX, () => 1.1), C.spreeDeep);
  for (let k = 0, n = Math.round(2.2 * (H.bounds.z1 - H.bounds.z0)); k < n; k++) {
    const z = H.bounds.z0 + rnd() * (H.bounds.z1 - H.bounds.z0), x = spreeX(z) + (rnd() - 0.5) * 2.6, l = (0.5 + rnd() * 1.0) * ppu;
    g.strokeStyle = k % 3 ? P2.rgba(C.foam, 0.8) : P2.rgba(C.spreeDeep, 0.6); g.lineWidth = 0.1 * ppu;
    g.beginPath(); g.moveTo(X(x) - l / 2, Z(z)); g.quadraticCurveTo(X(x), Z(z) - 0.1 * ppu, X(x) + l / 2, Z(z)); g.stroke();
  }
  // the leading line: the street from the bottom edge to the tower
  ribbon(streetX, 1.9, P2.rgba(C.streetEdge, 0.55), H.bounds.z0, H.bounds.z1, 0.35);
  ribbon(streetX, 1.35, C.street, H.bounds.z0, H.bounds.z1, 0.3);
  // Alexanderplatz: torn pale plaza patch in front of the tower
  const plaza = Array.from({ length: 48 }, (_, i) => { const a = i / 48 * Math.PI * 2, w = 1 + 0.09 * Math.sin(a * 3 + 0.7) + 0.06 * Math.sin(a * 7); return [TOWER[0] + Math.cos(a) * 8.4 * w, TOWER[1] + 3.2 + Math.sin(a) * 5.2 * w]; });
  torn(plaza, C.plaza);
  line(STREET, 0.09, P2.rgba(C.ink, 0.5)); // tram rails
  drifts((px, py) => { g.fillStyle = P2.rgba(C.ink, 0.3); g.beginPath(); g.arc(px, py, 0.05 * ppu, 0, 7); g.fill(); }, { n: 420, inside: 0.4 }); // cobbles in drifts
}, { ppu: 22, seed: 31 });

// ---- shared print helpers (this world's inks) --------------------------------------------------------------------
const inner = (P, col, a = 0.3) => P.innerShade(P2.shade(col, -0.5), { alpha: a, blurPx: 12 });
// a Plattenbau facade: concrete panel seams, a window grid, some warm-lit panes (the lit ones go into the glow canvas too)
const slabPaint = (P, seed) => {
  const { g, box, U } = P, r = P2.rng(seed);
  const grad = g.createLinearGradient(0, box.y0, 0, box.y1);
  grad.addColorStop(0, '#e2dacd'); grad.addColorStop(1, '#ddd5c2');
  g.fillStyle = grad; g.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h + 2);
  P.layer((gg) => {
    gg.fillStyle = P2.rgba(C.ink, 0.32);
    const cols = 9, rows = 4;
    for (let i = 0; i <= cols; i++) gg.fillRect(box.x0 + (box.w * i) / cols - 0.035, box.y0 - 1, 0.07, box.h + 2);
    for (let j = 0; j <= rows; j++) gg.fillRect(box.x0 - 1, box.y0 + (box.h * j) / rows - 0.03, box.w + 2, 0.06);
  }, C.cream, { lip: 0.35, depth: 0.35 });
  const lit = [];
  P.draw((gg) => {
    gg.fillStyle = '#33291f';
    const cols = 9, rows = 4, gx = box.w / cols, gy = box.h / rows;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      gg.fillRect(box.x0 + i * gx + gx * 0.22, box.y0 + j * gy + gy * 0.24, gx * 0.56, gy * 0.5);
      if (r() < 0.2) lit.push([box.x0 + i * gx + gx * 0.22, box.y0 + j * gy + gy * 0.24, gx * 0.56, gy * 0.5]);
    }
  });
  P.layer((gg) => { gg.fillStyle = '#ffd08a'; for (const [x, y, w, h] of lit) gg.fillRect(x, y, w, h); }, '#ffd08a', { lip: 0.6, depth: 0.5, shadow: 0 });
  P.glow((gg) => { gg.fillStyle = '#000'; gg.fillRect(box.x0 - 2, box.y0 - 2, box.w + 4, box.h + 4); gg.fillStyle = '#fff'; for (const [x, y, w, h] of lit) gg.fillRect(x, y, w, h); });
  inner(P, C.cream, 0.2);
};

// ---- 1. the Fernsehturm: cross shaft, disk-stack sphere, spire, all riding one hinge ------------------------------
const towerPaint = (P) => {
  const { g, box, U } = P;
  const grad = g.createLinearGradient(box.x0, 0, box.x1, 0);
  grad.addColorStop(0, C.towerDark); grad.addColorStop(0.5, '#e3ddd0'); grad.addColorStop(1, C.towerDark);
  g.fillStyle = grad; g.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h + 2);
  P.layer((gg) => {
    gg.fillStyle = P2.rgba(C.ink, 0.3);
    for (let y = box.y0 + box.h * 0.14; y < box.y1; y += box.h * 0.072) gg.fillRect(box.x0 - 1, y, box.w + 2, U * 0.075);
  }, C.tower, { lip: 0.25, depth: 0.25 });
  P.layer((gg) => {
    gg.fillStyle = C.towerBand;
    gg.fillRect(box.x0 - 1, box.y0 + box.h * 0.34, box.w + 2, box.h * 0.052);
    gg.fillRect(box.x0 - 1, box.y0 + box.h * 0.47, box.w + 2, box.h * 0.052);
  }, C.towerBand, { lip: 0.5, depth: 0.6 });
  inner(P, C.tower, 0.18);
};
const towerHandle = H.popup([[-1.4, 0], [1.4, 0], [0.62, 17], [-0.62, 17]], towerPaint, { x: TOWER[0], z: TOWER[1], cross: true, yaw: 0.4 });
const diskPts = Array.from({ length: 26 }, (_, i) => { const a = i / 26 * Math.PI * 2; return [Math.cos(a), Math.sin(a)]; });
const sphere = extrudedLayerStack(diskPts, { layers: [
  { depth: 0.13, color: C.towerDark, z: 0 }, { depth: 0.13, color: C.tower, z: 0.13 }, { depth: 0.13, color: C.towerDark, z: 0.26 },
  { depth: 0.15, color: C.tower, z: 0.39 }, { depth: 0.17, color: '#ece6d6', z: 0.54 }, { depth: 0.19, color: C.tower, z: 0.71 },
  { depth: 0.17, color: '#cfc9bb', z: 0.9 }, { depth: 0.15, color: C.tower, z: 1.07 }, { depth: 0.13, color: C.towerDark, z: 1.22 }, { depth: 0.13, color: '#ddd7ca', z: 1.35 },
], bevel: 0.02, seed: 6 });
sphere.scale.set(2.45, 2.45, 1.15);
sphere.position.set(0, 12.6, 0);
towerHandle.group.add(sphere);
const spire = makeCard([[-0.26, 0], [0.26, 0], [0, 3.6]], { paint: (P) => { P.gradient('#b5afa2', '#79746a', 0.4); }, seed: 7, folds: [], paper: H.paper });
spire.position.set(0, 16.6, 0);
towerHandle.group.add(spire);

// ---- 2. the Berliner Dom: cream box + patina disk-stack dome -------------------------------------------------------
const domPaint = (P) => {
  const { g, box, U } = P;
  P.gradient('#e2d5b4', '#c0b495', 0.5);
  P.layer((gg) => {
    gg.fillStyle = P2.rgba(C.ink, 0.38);
    for (let i = 0; i < 5; i++) { const x = box.x0 + box.w * (0.12 + i * 0.19); gg.beginPath(); gg.arc(x, box.y0 + box.h * 0.92, U * 0.55, Math.PI, 0); gg.fill(); }
  }, '#e2d5b4', { lip: 0.45, depth: 0.45 });
  P.glow((gg) => { gg.fillStyle = '#000'; gg.fillRect(box.x0 - 2, box.y0 - 2, box.w + 4, box.h + 4); gg.fillStyle = '#fff';
    for (let i = 0; i < 5; i++) { const x = box.x0 + box.w * (0.12 + i * 0.19); gg.beginPath(); gg.arc(x, box.y0 + box.h * 0.92, U * 0.55, Math.PI, 0); gg.fill(); } });
  inner(P, '#e2d5b4', 0.22);
};
const domHandle = H.popup(null, null, { node: boxFold({ w: 8.2, wallH: 4.6, roofH: 0.22, seed: 21, paper: H.paper, paints: {
  front: domPaint, gable: (P) => { P.gradient('#d0c5a4', '#a89c80', 0.5); }, roof: (P) => { P.gradient('#45453c', '#2e2e28', 0.5); },
} }), height: 4.8, x: DOME[0], z: DOME[1], yaw: 0.3 });
const dome = extrudedLayerStack(diskPts, { layers: [
  { depth: 0.2, color: C.patinaDark, z: 0 }, { depth: 0.3, color: C.patina, z: 0.2 }, { depth: 0.34, color: C.patinaDark, z: 0.5 },
  { depth: 0.38, color: C.patina, z: 0.84 }, { depth: 0.34, color: '#7fae94', z: 1.22 }, { depth: 0.3, color: C.patina, z: 1.56 },
  { depth: 0.2, color: C.patinaDark, z: 1.86 }, { depth: 0.15, color: '#87b498', z: 2.06 },
], bevel: 0.025, seed: 22 });
dome.scale.set(3.15, 3.15, 0.78);
dome.position.set(0, 4.6, 0);
domHandle.group.add(dome);

// ---- 3. the far skyline: stepped tenement silhouettes, low and muted, closing the top of the frame -----------------
const skylinePaint = (P, base) => { P.gradient(base, P2.shade(base, -0.3), 0.35); P.felt(0.12); };
const skyline = [
  { pts: [[-4, 0], [4, 0], [4, 2.6], [2.2, 2.6], [2.2, 3.6], [-1.2, 3.6], [-1.2, 2.6], [-4, 2.6]], x: -16, z: -32, c: '#7a6d64', yaw: 0.35 },
  { pts: [[-3.4, 0], [3.4, 0], [3.4, 1.9], [1.1, 1.9], [1.1, 2.9], [-2.6, 2.9], [-2.6, 1.9], [-3.4, 1.9]], x: -8.5, z: -34, c: '#70635b', yaw: 0.15 },
  { pts: [[-4.6, 0], [4.6, 0], [4.6, 3.2], [2.8, 3.2], [2.8, 4.3], [0.4, 4.3], [0.4, 3.2], [-2.2, 3.2], [-2.2, 2.1], [-4.6, 2.1]], x: 7.5, z: -33, c: '#7a6d64', yaw: -0.2 },
  { pts: [[-3, 0], [3, 0], [3, 2.2], [0.8, 2.2], [0.8, 3.1], [-3, 3.1]], x: 17, z: -31, c: '#6a5e56', yaw: -0.4 },
];
for (const s2 of skyline) H.popup(s2.pts, (P) => skylinePaint(P, s2.c), { x: s2.x, z: s2.z, yaw: s2.yaw, res: 0.5 });

// ---- 4. Marienkirche: brick cross + spire, centre mid ----------------------------------------------------------------
const churchPaint = (P) => {
  const { g, box, U } = P;
  P.gradient(C.brick, C.brickDark, 0.45);
  P.marks('brick', { color: '#331d12', alpha: 0.6, size: 0.05 });
  const arch = (gg, cx, base, w, h) => { gg.beginPath(); gg.moveTo(cx - w / 2, base); gg.lineTo(cx - w / 2, base - h + w / 2); gg.arc(cx, base - h + w / 2, w / 2, Math.PI, 0); gg.lineTo(cx + w / 2, base); gg.closePath(); };
  P.layer((gg) => { gg.fillStyle = '#2e1c12'; arch(gg, box.x0 + box.w / 2, box.y0 + box.h * 0.78, U * 0.62, U * 1.05); gg.fill(); }, '#2e1c12', { lip: 0.35, depth: 0.35 });
  P.draw((gg) => { gg.fillStyle = '#ffcf82'; arch(gg, box.x0 + box.w / 2, box.y0 + box.h * 0.78, U * 0.4, U * 0.82); gg.fill(); });
  P.glow((gg) => { gg.fillStyle = '#000'; gg.fillRect(box.x0 - 2, box.y0 - 2, box.w + 4, box.h + 4); gg.fillStyle = '#fff'; arch(gg, box.x0 + box.w / 2, box.y0 + box.h * 0.78, U * 0.4, U * 0.82); gg.fill(); });
  inner(P, C.brick, 0.25);
};
const churchHandle = H.popup([[-1.75, 0], [1.75, 0], [1.75, 6.3], [0, 7.4], [-1.75, 6.3]], churchPaint, { x: CHURCH[0], z: CHURCH[1], cross: true, yaw: 0.15 });
const churchSpire = makeCard([[-1.05, 0], [1.05, 0], [0, 3.0]], { paint: (P) => { P.gradient('#3a3430', '#221d1a', 0.4); }, seed: 42, folds: [], paper: H.paper });
churchSpire.position.set(0, 7.3, 0);
churchHandle.group.add(churchSpire);

// ---- 5. two Plattenbauten flanking the street --------------------------------------------------------------------------
for (const [pos, w, h, seed, yaw] of [[SLAB_B, 11, 4.6, 52, -0.28]]) {
  const slab = H.popup(null, null, { node: boxFold({ w, wallH: h, roofH: 0.16, seed, paper: H.paper, paints: {
    front: (P) => slabPaint(P, seed), gable: (P) => { P.gradient(C.creamDark, '#79766c', 0.5); }, roof: (P) => { P.gradient('#453e34', '#2c2721', 0.5); },
  } }), height: h, x: pos[0], z: pos[1], yaw });
  H.glowing(slab.group);
}

// ---- 7. trees along the street (slotted crosses, muted dawn foliage) ----------------------------------------------------
const treePts = (s) => {
  const R = [];
  for (let i = 0; i <= 18; i++) { const a = (i / 18 - 0.5) * Math.PI; const rad = 1.2 * s * (0.8 + 0.3 * Math.sin(a * 5 + 0.6)); R.push([Math.sin(a * 1.8) * rad, 3.6 * s * 0.55 + Math.cos(a) * rad]); }
  R.push([0.3 * s, 0], [-0.3 * s, 0]);
  return R;
};
const treePaint = (P) => {
  const { g, box, U } = P, r = P2.rng(17);
  P.gradient(C.treeDark, '#20281f', 0.4);
  P.layer((gg) => { gg.fillStyle = P2.shade(C.tree, 0.08); for (let i = 0; i < 22; i++) { const x = box.x0 + r() * box.w, y = box.y0 + box.h * 0.3 + r() * box.h * 0.68, rr = (0.14 + r() * 0.24) * U; gg.beginPath(); gg.arc(x, y, rr, 0, 7); gg.fill(); } }, C.tree, { lip: 0.3, depth: 0.3 });
  inner(P, C.tree, 0.28);
};
for (const [tx, tz, s] of [[8.6, 29, 0.9], [6.2, 22.5, 1.1], [11.9, 24.5, 0.8], [4.4, 13.5, 1.0], [9.5, 11.5, 0.85], [1.7, 5, 0.95], [6.2, 4.2, 0.75], [-1.2, -5, 1.0], [4.3, -3.6, 0.8]]) {
  H.popup(treePts(s), treePaint, { x: tx, z: tz, cross: true, yaw: (tx * 13.7) % 3.1, scale: s });
}

// ---- 8. street lamps: pole cards with a lit pane; practical warm pools until dawn --------------------------------------
const lampPaint = (P) => {
  P.gradient('#332e29', '#201c18', 0.4);
  P.layer((gg) => { gg.fillStyle = '#ffd9a0'; gg.fillRect(P.box.x0 - 1, P.box.y1 - P.box.h * 0.15, P.box.w + 2, P.box.h * 0.13); }, '#201c18', { lip: 0.5, depth: 0.5 });
  P.glow((gg) => { gg.fillStyle = '#000'; gg.fillRect(P.box.x0 - 2, P.box.y0 - 2, P.box.w + 4, P.box.h + 4); gg.fillStyle = '#fff'; gg.fillRect(P.box.x0 - 1, P.box.y1 - P.box.h * 0.15, P.box.w + 2, P.box.h * 0.13); });
};
for (const [lx, lz] of [[11.2, 30], [8.1, 20], [5.1, 11], [2.4, 3], [-0.9, -6]]) {
  const lamp = H.popup([[-0.13, 0], [0.13, 0], [0.13, 2.6], [-0.13, 2.6]], lampPaint, { x: lx, z: lz, yaw: 0.3, solid: 0.25 });
  H.lamp(lx, 2.5, lz, 1.5, 9);
  H.glowing(lamp.group);
}

// ---- 9. the bakery + chimney (the smoke source), low right --------------------------------------------------------------
const bakery = H.popup(null, null, { node: boxFold({ w: 4.6, wallH: 2.5, roofH: 0.5, seed: 101, paper: H.paper, paints: {
  front: (P) => { P.gradient('#d8c7a6', '#ab9a7c', 0.45); P.marks('brick', { color: '#3a2a1a', alpha: 0.35, size: 0.09 });
    P.draw((gg) => { gg.fillStyle = '#241a12'; for (let i = 0; i < 3; i++) gg.fillRect(P.box.x0 + P.box.w * (0.14 + i * 0.36), P.box.y0 + P.box.h * 0.55, P.box.w * 0.14, P.box.h * 0.45); }); },
  roof: (P) => { P.gradient('#54402f', '#352822', 0.5); },
} }), height: 3, x: BAKERY[0], z: BAKERY[1], yaw: -0.5 });
const chimney = makeCard([[-0.28, 0], [0.28, 0], [0, 1.6]], { paint: (P) => { P.gradient('#8a4636', '#572c22', 0.4); P.marks('brick', { color: '#2a1410', alpha: 0.5, size: 0.14 }); }, seed: 102, folds: [], paper: H.paper });
chimney.position.set(1.1, 2.95, 0);
bakery.group.add(chimney);

// ---- 10. foreground framing cards at the bottom edge (they sell the miniature scale) -----------------------------------
const fgLamp = H.popup([[-0.24, 0], [0.24, 0], [0.24, 3.8], [-0.24, 3.8]], lampPaint, { x: 16.5, z: 31, yaw: -0.4, res: 0.6 });
H.glowing(fgLamp.group);

// ---- the world's own life: one bird flock, bakery smoke ----------------------------------------------------------------
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: 3.6, seed: 77, wind: [0.94, 0.34], box: { w: 70, d: 70, h: 14 } });
life.flock({ size: 6, every: 16, cross: 9, height: 5.4, span: 95, wing: 0.38, colors: ['#efe6d6', '#d8cbb8'] });
life.puffs({ at: [[BAKERY[0] + 1.0, 4.6, BAKERY[1]]], perEmitter: 3, life: 5, rise: 0.5, size: [0.24, 0.52], colors: ['#e8ddcc', '#d9cdbd'] });
life.setNight(0.55);
life.reset(H.target);
H.onStep((t, dt) => life.update(dt, H.target));
H.onRestart(() => life.reset(H.target));

// ---- the film: one committed dolly-in and rise, pre-dawn into first light ----------------------------------------------
const glide = glideSchedule({ duration: 8, fps: 60, holdStart: 0.5, easeIn: 1.1, easeOut: 1.7, holdEnd: 1.1 });
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const cam = (t) => {
  const u = glide(t);
  const azim = -0.3 + 0.24 * u, dist = 73 - 9 * u, pitch = 47 - 3.5 * u;
  const tgt = [2 - 4.2 * u, 4.2 + 3.2 * u, -2 - 13 * u];
  return { tgt, yaw: azim, dist, pitchDeg: pitch, pos: polarCameraPos({ target: tgt, azim, pitchDeg: pitch, dist, time: t }) };
};
const check = checkContinuity(cam, { duration: 8, fps: 60 });
if (!check.ok) console.warn('camera path jumps', check.issues);
H.setCameraController((t, dt, ctx) => {
  const c = cam(t);
  ctx.target.set(...c.tgt); ctx.camera.position.set(...c.pos); ctx.camera.lookAt(ctx.target);
  ctx.fitShadow(ctx.lights, ctx.target);
  ctx.setFocus(TOWER[0], 12.6, TOWER[1]);
  H.mixMood('predawn', 'dawn', smooth(0.2, 0.88, glide(t)));
});
H.cue(0.3, () => H.setOpen(true));

// the score: two bars of felt piano over the dawn (Fmaj7 -> Am, a slow rise, C major world, 66 bpm)
const SCORE = {
  bpm: 66, seed: 1872, gain: 0.55, wet: 0.36, reverbDuration: 2.4, startOffset: 0.1, fadeIn: 0.8, fadeOut: 1.4,
  bars: [
    { beats: 4, chord: [29, 45, 48, 52],   // F A C F (bass first, broken upward)
      bass: [[0, 29, 0.34], [1, 33, 0.2], [1.5, 36, 0.2], [2, 40, 0.2], [2.5, 45, 0.16], [3.5, 33, 0.16]],
      melody: [[0, 67, 0.3], [1.5, 69, 0.27], [3, 72, 0.24]] },
    { beats: 4, chord: [28, 45, 48, 55],   // E leading into Am (the breath before arrival)
      bass: [[0, 28, 0.32], [1, 31, 0.2], [1.5, 36, 0.2], [2, 40, 0.2], [2.5, 45, 0.16], [3.5, 31, 0.16]],
      melody: [[0, 69, 0.26], [2, 72, 0.23], [3, 76, 0.18]] },
  ],
};
H.setMusicRenderer((sec, sr, from) => renderScoreOffline(SCORE, sec, { sampleRate: sr, from }));
H.start();
