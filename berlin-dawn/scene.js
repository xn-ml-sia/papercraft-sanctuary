// papercraft / scenes / berlin-dawn / scene.js
// A 20-SECOND VERTICAL REEL OF A PAPER BERLIN CITY WAKING UP AT DAWN.
//
// PAPER SPEC
//   BRIEF      paper Berlin at dawn, the city waking. 9:16 Reel, 1080x1920, 20 s, 30 fps. Must: pre-dawn, then first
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
//   FORMAT     1080x1920, 20 s, 30 fps; safe box x 120-888, y 288-1248 (Meta all-platforms margins); tower in it.
//   GROUND     printed page: dusty washes; the Spree as a torn teal band; Karl-Liebknecht-Str as a pale ribbon from
//              the bottom edge to the tower (the leading line); Alexanderplatz as a torn pale plaza; cobble drifts.
//   LAYOUT     leading line: the street (bottom centre -> tower). Landmarks: Fernsehturm (far top centre), Berliner
//              Dom (right mid), Brandenburg Gate (far left, flat layers), Marienkirche (centre mid). Groups: two
//              Plattenbauten flanking the street, cranes by the plaza, trees along the street, a bakery (smoke) low
//              right. Clearings: the plaza, the river verge bottom left.
//   MOTION     one committed move: a slow dolly-in and rise (20 s, eased). World rises once on cue at 0.3 s. Smoke
//              and birds are the world's own life. Lamps and windows cool as dawn comes.
//   LIFE       two kinds: birds (one crossing ~5-6 s), chimney smoke (bakery). No insects, no leaves.
//   TYPES      crosses (tower shaft, church tower, trees, cranes), box folds (Dom body, Plattenbauten, bakery),
//              layered flats (Brandenburg Gate), extruded disk stacks (tower sphere, Dom dome), plain cards
//              (lamps, bench, foreground framing cards).
//   SOUND      none (visual deliverable).
//   BANNED     sky/horizon/table/book edge anywhere; gloss; stamped repeats; saturated green; postcard colours;
//              grey shadows; a halo round any card.
//   QA         capture overview + time=2,8,14,19 at reel size: tower inside the safe box, no sky, lamps clearly on in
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
    post: { exposure: 0.95, tint: [0.96, 0.97, 1.06], saturation: 0.9, haze: '#4a4468', hazeStart: 16, hazeEnd: 78, hazeAmount: 0.35, vignette: 0.22, vignetteColor: '#0a081c', shadowTint: '#121a3c', shadowLift: 0.04 } },
  dawn: { key: '#ffc38a', ki: 2.8, dir: [-0.78, 0.34, 0.5], fill: '#cbb2bd', fi: 0.9, sky: '#ffe0c0', skyG: '#6f5c58', si: 0.42, leak: '#8f5a40', wrap: 0.3, glow: 0.32, lamp: 0.0,
    post: { exposure: 0.9, tint: [1.03, 1.0, 0.97], saturation: 1.0, haze: '#e6cbb2', hazeStart: 24, hazeEnd: 90, hazeAmount: 0.16, vignette: 0.15, vignetteColor: '#181010', shadowTint: '#3a2c48' } },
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
  // reflection streaks: the far bank's lit windows smeared down the water
  for (const [rz, rx, len] of [[-20, 19.5, 2.2], [-15, 14.5, 1.7], [-24, 25.5, 2.6], [-10, 12.2, 1.4]]) {
    for (let i = 0; i < 5; i++) { const xx = rx + (P2.rng(601 + i * 7 + Math.round(rz * 10))() - 0.5) * 1.6; g.strokeStyle = P2.rgba('#ffd9a0', 0.34); g.lineWidth = 0.075 * ppu; g.beginPath(); g.moveTo(X(xx), Z(rz - len)); g.lineTo(X(xx), Z(rz)); g.stroke(); }
  }
  // the leading line: the street from the bottom edge to the tower
  ribbon(streetX, 1.9, P2.rgba(C.streetEdge, 0.55), H.bounds.z0, H.bounds.z1, 0.35);
  ribbon(streetX, 1.35, C.street, H.bounds.z0, H.bounds.z1, 0.3);
  // Alexanderplatz: torn pale plaza patch in front of the tower
  const plaza = Array.from({ length: 48 }, (_, i) => { const a = i / 48 * Math.PI * 2, w = 1 + 0.09 * Math.sin(a * 3 + 0.7) + 0.06 * Math.sin(a * 7); return [TOWER[0] + Math.cos(a) * 8.4 * w, TOWER[1] + 3.2 + Math.sin(a) * 5.2 * w]; });
  torn(plaza, C.plaza);
  line(STREET, 0.09, P2.rgba(C.ink, 0.5)); // tram rails
  // Rathausstrasse spur: a second ribbon branching left toward Rotes Rathaus
  line([[-2.5, -6], [-5.5, -10], [-8.5, -14.5], [-11.5, -19.5], [-12.5, -23.5]], 0.72, P2.rgba(C.streetEdge, 0.5));
  line([[-2.5, -6], [-5.5, -10], [-8.5, -14.5], [-11.5, -19.5], [-12.5, -23.5]], 0.48, C.street);
  // zebra crossings on the plaza approaches
  for (const zc of [[-2.2, -8.5], [1.2, -13.5]]) { for (let i = 0; i < 7; i++) { g.fillStyle = P2.rgba('#efe6d2', 0.68); g.fillRect(X(zc[0] + i * 0.55 - 1.65), Z(zc[1]), 0.34 * ppu, 0.13 * ppu); }
    g.fillStyle = P2.rgba('#efe6d2', 0.4); g.fillRect(X(zc[0] - 2.1), Z(zc[1] + 0.42), 4.2 * ppu, 0.09 * ppu); }
  // Alexanderplatz: two concentric arc dashes round the tower base (compass-rose print)
  for (const [r0, dash] of [[2.6, 0.5], [4.2, 0.34]]) {
    const a0 = -0.5, a1 = Math.PI * 1.15;
    for (let a = a0; a < a1; a += dash * 2) {
      const x0 = TOWER[0] + Math.cos(a) * r0 * 1.35, z0 = TOWER[1] + 2.8 + Math.sin(a) * r0 * 0.72, x1 = TOWER[0] + Math.cos(a + dash) * r0 * 1.35, z1 = TOWER[1] + 2.8 + Math.sin(a + dash) * r0 * 0.72;
      g.strokeStyle = P2.rgba(C.ink, 0.42); g.lineWidth = 0.1 * ppu;
      g.beginPath(); g.moveTo(X(x0), Z(z0)); g.lineTo(X(x1), Z(z1)); g.stroke();
    }
  }
  // dashed centreline along the street
  for (let z = 30; z > -20; z -= 2.2) {
    const x0 = streetX(z), x1 = streetX(z - 1.05);
    g.strokeStyle = P2.rgba('#efe6d2', 0.5); g.lineWidth = 0.09 * ppu;
    g.beginPath(); g.moveTo(X(x0), Z(z)); g.lineTo(X(x1), Z(z - 1.05)); g.stroke();
  }
  drifts((px, py) => { g.fillStyle = P2.rgba(C.ink, 0.3); g.beginPath(); g.arc(px, py, 0.05 * ppu, 0, 7); g.fill(); }, { n: 420, inside: 0.4 }); // cobbles in drifts
  // plaza paver arcs: granite ring sheets round the tower base, very faint
  for (let rr = 3.2; rr <= 9.4; rr += 1.3) {
    g.strokeStyle = P2.rgba(C.ink, 0.09); g.lineWidth = 0.14 * ppu;
    g.beginPath(); g.ellipse(X(TOWER[0]), Z(TOWER[1] + 2.8), rr * 1.32 * ppu, rr * 0.68 * ppu, 0, Math.PI * 0.12, Math.PI * 0.88); g.stroke();
  }
  // manhole rings where the service crews rise
  for (const [mx, mz] of [[1.6, 4.2], [-0.4, -6.3]]) {
    g.strokeStyle = P2.rgba(C.ink, 0.55); g.lineWidth = 0.07 * ppu;
    g.beginPath(); g.arc(X(mx), Z(mz), 0.3 * ppu, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(X(mx) - 0.3 * ppu, Z(mz)); g.lineTo(X(mx) + 0.3 * ppu, Z(mz)); g.moveTo(X(mx), Z(mz) - 0.3 * ppu); g.lineTo(X(mx), Z(mz) + 0.3 * ppu); g.stroke();
  }
  // drain grates hugging the street edges
  for (const dz of [5.5, -10.5]) {
    const gx = streetX(dz);
    for (const side of [-1, 1]) {
      g.fillStyle = P2.rgba(C.ink, 0.6); g.fillRect(X(gx + side * 1.52) - 0.42 * ppu, Z(dz) - 0.09 * ppu, 0.84 * ppu, 0.18 * ppu);
      g.fillStyle = P2.rgba('#efe6d2', 0.22); for (let k = 0; k < 4; k++) g.fillRect(X(gx + side * 1.52) - 0.34 * ppu + k * 0.2 * ppu, Z(dz) - 0.06 * ppu, 0.07 * ppu, 0.12 * ppu);
    }
  }
  // crackle network: three long jagged faults across the street granite
  for (const [cx, cz, len, seed] of [[-0.2, 8.5, 6.5, 91], [1.2, -3.5, 5.2, 93], [-1.8, -14.5, 4.2, 95]]) {
    const rr = P2.rng(seed); let px = X(cx), py = Z(cz); g.strokeStyle = P2.rgba(C.ink, 0.4); g.lineWidth = 0.06 * ppu; g.beginPath(); g.moveTo(px, py);
    for (let k = 0; k < 9; k++) { px += (rr() - 0.5) * 1.7 * ppu; py += (0.35 + rr() * 0.5) * ppu * 0.55; g.lineTo(px, py); }
    g.stroke();
  }
  // paper scraps + the occasional fallen poster
  for (let k = 0; k < 7; k++) {
    const rr = P2.rng(400 + k * 3), sx = streetX(8 - k * 5.4) + (rr() - 0.5) * 6.2, sz = 8 - k * 5.4 + (rr() - 0.5) * 3;
    const w = (0.16 + rr() * 0.22) * ppu, h = w * (0.6 + rr() * 0.5), rot = rr() * 1.2 - 0.6;
    g.save(); g.translate(X(sx), Z(sz)); g.rotate(rot); g.fillStyle = P2.rgba('#efe6d2', 0.5); g.fillRect(-w / 2, -h / 2, w, h); g.restore();
  }
  // twin tram rails: two parallel curves hugging the street's left edge
  line(STREET.map(([x, z]) => [x - 0.35, z]), 0.055, P2.rgba(C.ink, 0.6));
  line(STREET.map(([x, z]) => [x + 0.35, z]), 0.055, P2.rgba(C.ink, 0.6));
  // worn patches: darker sweeps where boots and tyres polish the granite
  for (const [wx, wz, wr] of [[0.5, 3, 2.6], [-1.5, -6, 3.4], [3, 10, 2.1]]) { const grd = g.createRadialGradient(X(wx), Z(wz), 2, X(wx), Z(wz), wr * ppu); grd.addColorStop(0, P2.rgba(C.ink, 0.17)); grd.addColorStop(1, P2.rgba(C.ink, 0)); g.fillStyle = grd; g.fillRect(X(wx - wr), Z(wz) - wr * ppu, wr * 2 * ppu, wr * 2.2 * ppu); }
}, { ppu: 46, seed: 31 });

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
// lower shaft: octagonal tube, concrete plate print (horizontal plate seams + vertical ribs + lit service panes)
const oct = (r, rot = 0) => Array.from({ length: 8 }, (_, i) => { const a = rot + i / 8 * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; });
const shaftWallPaint = (P) => {
  const { g, box, U } = P, r = P2.rng(913);
  const grad = g.createLinearGradient(box.x0, 0, box.x1, 0);
  grad.addColorStop(0, '#b7b0a4'); grad.addColorStop(0.4, '#f0ebe0'); grad.addColorStop(0.6, '#e2ddd0'); grad.addColorStop(1, '#b7b0a4');
  g.fillStyle = grad; g.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h + 2);
  P.layer((gg) => {
    gg.fillStyle = P2.rgba(C.ink, 0.13);                       // horizontal plate seams, every ~0.55
    for (let y = box.y0 + U * 0.35; y < box.y1 - U * 0.2; y += U * 0.72) gg.fillRect(box.x0 - 1, y, box.w + 2, U * 0.08);
    gg.fillStyle = P2.rgba(C.ink, 0.12);                       // vertical panel ribs
    for (let x = box.x0 + box.w * 0.17; x < box.x1; x += box.w * 0.33) gg.fillRect(x, box.y0 - 1, U * 0.08, box.h + 2);
  }, '#ded9cc', { lip: 0.3, depth: 0.3 });
  const lit = [];
  P.draw((gg) => {                                            // sparse service panes, a few lit
    gg.fillStyle = '#33291f';
    const rows = Math.floor(box.h / (U * 1.4));
    for (let j = 1; j <= rows; j++) {
      gg.fillRect(box.x0 + box.w * 0.5 - U * 0.08, box.y0 + j * U * 1.4, U * 0.16, U * 0.2);
      if (r() < 0.07) lit.push([box.x0 + box.w * 0.5 - U * 0.08, box.y0 + j * U * 1.4, U * 0.16, U * 0.2]);
    }
  });
  P.layer((gg) => { gg.fillStyle = '#ffd08a'; for (const [x, y, w, h] of lit) gg.fillRect(x, y, w, h); }, '#ffd08a', { lip: 0.6, depth: 0.5, shadow: 0 });
  P.glow((gg) => { gg.fillStyle = '#000'; gg.fillRect(box.x0 - 2, box.y0 - 2, box.w + 4, box.h + 4); gg.fillStyle = '#fff'; for (const [x, y, w, h] of lit) gg.fillRect(x, y, w, h); });
  inner(P, C.tower, 0.16);
};
const shaftRoofPaint = (P) => { P.gradient('#4a463e', '#2e2b25', 0.5); P.marks('hatch', { color: '#17150f', alpha: 0.6, size: 0.35, angle: 0.785 }); };
const lowerShaft = prismFold(oct(1.15, 0), { h: 9.0, roof: 'flat', paper: H.paper, seed: 71, paints: { wall: shaftWallPaint, roof: shaftRoofPaint }, print: { pxPerUnit: 96 } });
const upperShaft = prismFold(oct(0.72, 0.3927), { h: 4.6, roof: 'flat', paper: H.paper, seed: 78, paints: { wall: shaftWallPaint, roof: shaftRoofPaint }, print: { pxPerUnit: 96 } });
upperShaft.position.set(0, 9.4, 0);
const diskPts = Array.from({ length: 26 }, (_, i) => { const a = i / 26 * Math.PI * 2; return [Math.cos(a), Math.sin(a)]; });
// collar between shaft and sphere: three dark plates
const collar = extrudedLayerStack(diskPts, { layers: [
  { depth: 0.16, color: '#6e6a60', z: 0 }, { depth: 0.2, color: '#45423a', z: 0.16 }, { depth: 0.16, color: '#6e6a60', z: 0.36 },
], bevel: 0.015, seed: 73 });
collar.scale.set(1.18, 1.18, 0.75);
collar.position.set(0, 8.5, 0);
// the sphere: laminated card plates; two thin dark strata; a warm restaurant equator; a bright crown plate
const sphereLayers = (() => { const spec = [
  [0.12, '#8d887c'], [0.13, '#cfc9bb'], [0.15, '#e8e3d5'], [0.05, '#6e6a60'], [0.14, '#ded9cc'], [0.17, '#efead9'], [0.05, '#6e6a60'],
  [0.15, '#f2edde'], [0.21, '#ffd9a0'], [0.15, '#f2edde'], [0.05, '#6e6a60'], [0.16, '#ded9cc'], [0.15, '#e8e3d5'], [0.05, '#6e6a60'], [0.13, '#cfc9bb'], [0.12, '#8d887c'],
]; let z = 0; for (const L of spec) { L.push(z); z += L[0]; } return spec.map(([depth, color, z]) => ({ depth, color, z })); })();
const sphere = extrudedLayerStack(diskPts, { layers: sphereLayers, bevel: 0.02, seed: 6 });
sphere.scale.set(2.15, 2.15, 1.25);
sphere.position.set(0, 13.0, 0);
// antenna: thin four-sided tube, dark metal, with a small red beacon plate at the tip (rare emissive, pre-dawn only)
const antenna = prismFold([[-0.17, -0.17], [0.17, -0.17], [0.17, 0.17], [-0.17, 0.17]], { h: 4.8, roof: 'flat', paper: H.paper, seed: 88,
  paints: { wall: (P) => { const { g, box, U } = P; P.gradient('#3a3730', '#24211c', 0.35);
    for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#a33a2e' : '#e8e2d0'; g.fillRect(box.x0 - 1, box.y0 + box.h * (0.08 + i * 0.2), box.w + 2, box.h * 0.1); } }, roof: shaftRoofPaint } });
antenna.position.set(0, 15.2, 0);
const globeFace = makeCard(Array.from({ length: 40 }, (_, i) => { const a = i / 40 * Math.PI * 2; return [Math.cos(a) * 2.06, Math.sin(a) * 2.06]; }), {
  paint: (P) => {
    const { g, box, U } = P, cx = box.x0 + box.w / 2, cy = box.y0 + box.h / 2, R = box.w / 2;
    const grad = g.createRadialGradient(cx, cy, R * 0.1, cx, cy, R);
    grad.addColorStop(0, '#f2edde'); grad.addColorStop(0.75, '#ded9cc'); grad.addColorStop(1, '#a89f92');
    g.fillStyle = grad; g.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h + 2);
    P.draw((gg) => {
      gg.strokeStyle = P2.rgba(C.ink, 0.32); gg.lineWidth = U * 0.05;
      for (const rr of [0.38, 0.66, 0.9]) { gg.beginPath(); gg.arc(cx, cy, R * rr, 0, 7); gg.stroke(); }
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + 0.16; gg.beginPath(); gg.moveTo(cx + Math.cos(a) * R * 0.34, cy + Math.sin(a) * R * 0.34); gg.lineTo(cx + Math.cos(a) * R * 0.97, cy + Math.sin(a) * R * 0.97); gg.stroke(); }
      gg.fillStyle = P2.rgba(C.ink, 0.5);                       // four antenna ports, north hemisphere
      for (const [px, py] of [[-0.3, -0.55], [0.34, -0.5], [0.06, -0.74], [-0.62, -0.28]]) { gg.beginPath(); gg.arc(cx + px * R, cy + py * R, U * 0.09, 0, 7); gg.fill(); }
      // the restaurant equator: a warm band with mullions across the midline
      gg.fillStyle = '#3a2c1c'; gg.fillRect(cx - R, cy - U * 0.21, R * 2, U * 0.42);
      gg.fillStyle = '#ffd08a'; for (let m = -9; m <= 9; m++) gg.fillRect(cx + m * R * 0.105 - U * 0.055, cy - U * 0.15, U * 0.11, U * 0.3);
    });
    P.glow((gg) => { gg.fillStyle = '#000'; gg.fillRect(box.x0 - 2, box.y0 - 2, box.w + 4, box.h + 4); gg.fillStyle = '#fff';
      for (let m = -9; m <= 9; m++) gg.fillRect(box.x0 + box.w / 2 + m * box.w * 0.105 * 0.5 * 2 / 2 * 0.525 - U * 0.055, cy - U * 0.15, U * 0.11, U * 0.3); });
    inner(P, '#ded9cc', 0.22);
  },
  seed: 95, folds: [], paper: H.paper });
globeFace.position.set(0, 13.0, 2.55);
H.glowing(globeFace);
const towerNode = new H.THREE.Group();          // all one cast piece: it rises hinged at Alexanderplatz
towerNode.add(lowerShaft, collar, upperShaft, sphere, antenna, globeFace);
const beacon = makeCard([[-0.34, 0], [0.34, 0], [0, 0.62]], { paint: (P) => { P.gradient('#d94a3a', '#7a2015', 0.3);
  P.glow((gg) => { gg.fillStyle = '#000'; gg.fillRect(P.box.x0 - 2, P.box.y0 - 2, P.box.w + 4, P.box.h + 4); gg.fillStyle = '#fff'; gg.beginPath(); gg.arc(P.box.x0 + P.box.w / 2, P.box.y0 + P.box.h * 0.55, P.box.w * 0.33, 0, 7); gg.fill(); }); }, seed: 91, folds: [], paper: H.paper });
beacon.position.set(0, 19.8, 0);
towerNode.add(beacon);
H.glowing(beacon);
H.popup(null, null, { node: towerNode, height: 20.4, x: TOWER[0], z: TOWER[1], yaw: 0.5 });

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
dome.scale.set(2.6, 2.6, 0.78);
dome.position.set(0, 4.6, 0);
domHandle.group.add(dome);
// a printed face card in front of the lamination: radial ribs, ring, dark oculus (as the tower globe)
const domeFacePts = Array.from({ length: 26 }, (_, i) => { const a = i / 26 * Math.PI * 2; return [Math.cos(a) * 2.34, Math.sin(a) * 2.34]; });
const domeFace = makeCard(domeFacePts, { paint: (P) => { P.gradient('#87b498', '#3e5c4e', 0.35);
  P.draw((gg) => { const { box } = P; const cx = box.x0 + box.w / 2, cy = box.y0 + box.h / 2, R = box.w / 2;
    gg.strokeStyle = 'rgba(24,32,28,.7)'; gg.lineWidth = box.w * 0.016;
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; gg.beginPath(); gg.moveTo(cx, cy); gg.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); gg.stroke(); }
    gg.lineWidth = box.w * 0.02; gg.beginPath(); gg.arc(cx, cy, R * 0.58, 0, 7); gg.stroke();
    gg.fillStyle = '#1e2822'; gg.beginPath(); gg.arc(cx, cy, R * 0.16, 0, 7); gg.fill();
    gg.strokeStyle = 'rgba(240,230,210,.34)'; gg.lineWidth = box.w * 0.028; gg.beginPath(); gg.arc(cx, cy, R * 0.93, 0, 7); gg.stroke();
  }); }, seed: 23, folds: [], paper: H.paper });
domeFace.position.set(0, 4.6, 1.82);
domHandle.group.add(domeFace);

// ---- 3. the far skyline: stepped tenement silhouettes, low and muted, closing the top of the frame -----------------
const skylinePaint = (P, base) => { P.gradient(base, P2.shade(base, -0.3), 0.35); P.felt(0.12); };
const skyline = [
  { pts: [[-4, 0], [4, 0], [4, 2.6], [2.2, 2.6], [2.2, 3.6], [-1.2, 3.6], [-1.2, 2.6], [-4, 2.6]], x: -16, z: -32, c: '#8f8378', yaw: 0.35 },
  { pts: [[-3.4, 0], [3.4, 0], [3.4, 1.9], [1.1, 1.9], [1.1, 2.9], [-2.6, 2.9], [-2.6, 1.9], [-3.4, 1.9]], x: -8.5, z: -34, c: '#857a70', yaw: 0.15 },
  { pts: [[-4.6, 0], [4.6, 0], [4.6, 3.2], [2.8, 3.2], [2.8, 4.3], [0.4, 4.3], [0.4, 3.2], [-2.2, 3.2], [-2.2, 2.1], [-4.6, 2.1]], x: 7.5, z: -33, c: '#8f8378', yaw: -0.2 },
  { pts: [[-3, 0], [3, 0], [3, 2.2], [0.8, 2.2], [0.8, 3.1], [-3, 3.1]], x: 17, z: -31, c: '#7d7167', yaw: -0.4 },
  { pts: [[-5.5, 0], [5.5, 0], [5.5, 3.4], [0, 5.6], [-5.5, 3.4]], x: -26, z: -40, c: '#6f665d', yaw: 0.5 },
  { pts: [[-4.2, 0], [4.2, 0], [4.2, 2.4], [1.8, 3.6], [-4.2, 2.4]], x: -13, z: -42, c: '#675e56', yaw: 0.25 },
  { pts: [[-4.8, 0], [4.8, 0], [4.8, 2.8], [3, 2.8], [3, 3.9], [-1.5, 3.9], [-1.5, 2.8], [-4.8, 2.8]], x: 1, z: -44, c: '#6f665d', yaw: -0.1 },
  { pts: [[-5, 0], [5, 0], [5, 3.1], [0, 4.6], [-5, 3.1]], x: 15, z: -42, c: '#675e56', yaw: -0.3 },
  { pts: [[-3.8, 0], [3.8, 0], [3.8, 2.1], [0.6, 3.2], [-3.8, 2.1]], x: 27, z: -40, c: '#6f665d', yaw: -0.45 },
];

// ---- 4. Marienkirche: brick cross + spire, centre mid ----------------------------------------------------------------
const churchPaint = (P) => {
  const { g, box, U } = P;
  P.gradient(C.brick, C.brickDark, 0.45);
  P.marks('brick', { color: '#331d12', alpha: 0.6, size: 0.05 });
  const arch = (gg, cx, base, w, h) => { gg.beginPath(); gg.moveTo(cx - w / 2, base); gg.lineTo(cx - w / 2, base - h + w / 2); gg.arc(cx, base - h + w / 2, w / 2, Math.PI, 0); gg.lineTo(cx + w / 2, base); gg.closePath(); };
  P.layer((gg) => { gg.fillStyle = '#2e1c12'; arch(gg, box.x0 + box.w / 2, box.y0 + box.h * 0.78, U * 0.62, U * 1.05); gg.fill(); }, '#2e1c12', { lip: 0.35, depth: 0.35 });
  P.draw((gg) => { gg.fillStyle = '#ffcf82'; arch(gg, box.x0 + box.w / 2, box.y0 + box.h * 0.78, U * 0.3, U * 0.66); gg.fill(); });
  P.glow((gg) => { gg.fillStyle = '#000'; gg.fillRect(box.x0 - 2, box.y0 - 2, box.w + 4, box.h + 4); gg.fillStyle = '#c8c8c8'; arch(gg, box.x0 + box.w / 2, box.y0 + box.h * 0.78, U * 0.27, U * 0.6); gg.fill(); });
  inner(P, C.brick, 0.25);
};
const churchHandle = H.popup([[-1.75, 0], [1.75, 0], [1.75, 6.3], [0, 7.4], [-1.75, 6.3]], churchPaint, { x: CHURCH[0], z: CHURCH[1], cross: true, yaw: 0.15 });
const churchSpire = makeCard([[-1.05, 0], [1.05, 0], [0, 3.0]], { paint: (P) => { P.gradient('#57504a', '#38332e', 0.4); }, seed: 42, folds: [], paper: H.paper });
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

// ---- 9. the Stadtbahn viaduct: an arch row crossing the Spree, and the S3 into Alexanderplatz --------------------
// deck + piers rise with the page; the train itself obeys its own schedule and is hidden until the world stands.
const VIADUCT_Y = 2.3, TRAIN_Y = 3.0;   // deck top 2.8; train floor 3.0
const pierPaint = (P) => { P.gradient('#d8d0bc', '#a89f92', 0.4); P.felt(0.1); };
for (const px of [26, 19, 12, 5, -2]) {
  const arch = makeCard([[-1.5, 0], [1.5, 0], [1.5, VIADUCT_Y + 0.5], [0.75, VIADUCT_Y + 0.5], [0.75, VIADUCT_Y - 1.1], [-0.75, VIADUCT_Y - 1.1], [-0.75, VIADUCT_Y + 0.5], [-1.5, VIADUCT_Y + 0.5]], { paint: pierPaint, seed: 201 + px, folds: [], paper: H.paper, res: 0.6 });
  arch.position.set(px, 0, -17);
  H.popup(null, null, { node: arch, height: VIADUCT_Y + 0.5, x: px, z: -17 });
}
const deckNode = boxFold({ w: 64, wallH: 0.55, roofH: 0.12, seed: 209, paper: H.paper, paints: {
  front: (P) => { P.gradient('#d8d0bc', '#a89f92', 0.4); P.marks('hatch', { color: '#241f19', alpha: 0.22, size: 0.3, angle: 0 }); },
  gable: (P) => { P.gradient('#b8b0a2', '#7d7568', 0.4); }, roof: (P) => { P.gradient('#c4bcae', '#8f887c', 0.4); },
} });
deckNode.position.set(0, VIADUCT_Y, 0);          // local y: it rides the hinge up with the page
H.popup(null, null, { node: deckNode, height: VIADUCT_Y + 0.55, x: 6, z: -17 });
// the S3: cream car, red front mask, yellow band, lit windows, destination blind reads Alexanderplatz
const carPaint = (isFront) => (P) => {
  const { g, box, U } = P, r = P2.rng(isFront ? 301 : 302);
  P.gradient('#e8e2d0', '#c9c2b0', 0.4);
  P.layer((gg) => {
    gg.fillStyle = C.towerBand; gg.fillRect(box.x0 - 1, box.y1 - U * 0.34, box.w + 2, U * 0.16);   // yellow skirt
    gg.fillStyle = '#2b2224'; gg.fillRect(box.x0 - 1, box.y1 - U * 0.1, box.w + 2, U * 0.1);        // bogie shadow line
    gg.fillStyle = '#241f1a'; gg.fillRect(box.x0 - 1, box.y0 + U * 0.02, box.w + 2, U * 0.07);      // roofline trim
    const cols = 6;
    for (let i = 0; i < cols; i++) { const x = box.x0 + box.w * (0.06 + i * 0.155); gg.beginPath(); gg.arc(x, box.y0 + box.h * 0.3, U * 0.17, Math.PI, 0); gg.fill(); gg.fillRect(x - U * 0.17, box.y0 + box.h * 0.3, U * 0.34, U * 0.24); }
  }, '#e8e2d0', { lip: 0.3, depth: 0.3 });
  const lit = [];
  P.draw((gg) => { const cols = 6; for (let i = 0; i < cols; i++) { if (r() < 0.5) { const x = box.x0 + box.w * (0.06 + i * 0.155); lit.push([x - U * 0.135, box.y0 + box.h * 0.28, U * 0.27, U * 0.33]); } } gg.fillStyle = '#ffd08a'; for (const [lx, ly, lw, lh] of lit) gg.fillRect(lx, ly, lw, lh); });
  P.glow((gg) => { gg.fillStyle = '#000'; gg.fillRect(box.x0 - 2, box.y0 - 2, box.w + 4, box.h + 4); gg.fillStyle = '#fff';
    for (const [lx, ly, lw, lh] of lit) gg.fillRect(lx, ly, lw, lh); });
  inner(P, '#c9c2b0', 0.2);
};
const car = (seed, isFront) => boxFold({ w: 4.6, wallH: 1.45, roofH: 0.02, seed, paper: H.paper, paints: {
  front: carPaint(isFront), gable: (P) => { const { g, box, U } = P; P.gradient('#e8e2d0', '#c9c2b0', 0.4);
    g.fillStyle = '#a33024'; g.fillRect(box.x0 - 1, box.y0 + box.h * 0.52, box.w + 2, box.h * 0.38);   // red mask
    g.fillStyle = '#ffd9a0'; g.beginPath(); g.arc(box.x0 + box.w * 0.28, box.y0 + box.h * 0.73, U * 0.1, 0, 7); g.fill(); g.beginPath(); g.arc(box.x0 + box.w * 0.72, box.y0 + box.h * 0.73, U * 0.1, 0, 7); g.fill();   // headlight pair
    g.fillStyle = '#1a1512'; const bandY = box.y0 + box.h * 0.575, bandH = box.h * 0.115; g.fillRect(box.x0 + box.w * 0.07, bandY, box.w * 0.86, bandH);
    g.fillStyle = '#ffd9a0'; g.font = `700 ${Math.floor(bandH * 0.8)}px 'Arial',sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ALEXANDERPLATZ', box.x0 + box.w / 2, bandY + bandH * 0.55);
    P.glow((gg) => { gg.fillStyle = '#000'; gg.fillRect(box.x0 - 2, box.y0 - 2, box.w + 4, box.h + 4); gg.fillStyle = '#fff';
      gg.beginPath(); gg.arc(box.x0 + box.w * 0.28, box.y0 + box.h * 0.73, U * 0.1, 0, 7); gg.fill(); gg.beginPath(); gg.arc(box.x0 + box.w * 0.72, box.y0 + box.h * 0.73, U * 0.1, 0, 7); gg.fill();
      gg.fillRect(box.x0 + box.w * 0.07, box.y0 + box.h * 0.575, box.w * 0.86, box.h * 0.115); }); },
  roof: (P) => { P.gradient('#57534a', '#3a3730', 0.5); },
} });
const train = new H.THREE.Group();
const carA = car(303, true); carA.position.x = 0;
const carB = car(304, false); carB.position.x = 4.95;
const bellows = makeCard([[-0.19, 0], [0.19, 0], [0.19, 1.35], [-0.19, 1.35]], { paint: (P) => { P.gradient('#1f1c18', '#12100d', 0.3); P.marks('hatch', { color: '#000000', alpha: 0.6, size: 0.35, angle: 0 }); }, seed: 305, folds: [], paper: H.paper });
bellows.position.set(2.35, 0, 0);
train.add(carA, carB, bellows);
train.position.set(30, TRAIN_Y, -17);
train.userData.x0 = 30; train.userData.xStop = 5.2;   // enters from frame-right, halts before the tower
H.scene.add(train);   // rises with the world is impossible mid-route: hidden until it stands
H.glowing(carA); H.glowing(carB);
const train2 = train.clone(true);                // the return service, same two-car set
train2.scale.setScalar(0.94);
train2.visible = false;
train2.position.set(train.userData.xStop, TRAIN_Y, -17);
H.scene.add(train2);

// ---- 10. the BVG tram M4 on Karl-Liebknecht-Str: enters bottom frame, decelerates into the plaza stop --------------
const tramPaint = (P) => { P.gradient('#f2c230', '#d8a01e', 0.4);
  P.layer((gg) => { gg.fillStyle = '#1f1c18'; const bandY = P.box.y0 + P.box.h * 0.18, bandH = P.box.h * 0.34; gg.fillRect(P.box.x0 - 1, bandY, P.box.w + 2, bandH); gg.fillRect(P.box.x0 - 1, P.box.y1 - P.box.h * 0.09, P.box.w + 2, P.box.h * 0.09); }, '#1f1c18', { lip: 0.3, depth: 0.3 });
  const lit = [];
  P.draw((gg) => { const cols = 4; for (let i = 0; i < cols; i++) { const x = P.box.x0 + P.box.w * (0.08 + i * 0.24); if (P2.rng(401 + i)() < 0.55) lit.push([x, P.box.y0 + P.box.h * 0.19, P.box.w * 0.16, P.box.h * 0.22]); } gg.fillStyle = '#ffd08a'; for (const [x, y, w, h] of lit) gg.fillRect(x, y, w, h); });
  P.draw((gg) => { gg.fillStyle = '#efe6d2'; for (const dx of [0.06, 0.34, 0.62, 0.9]) gg.fillRect(P.box.x0 + P.box.w * dx, P.box.y0 + P.box.h * 0.18, P.box.w * 0.018, P.box.h * 0.34); });   // door seams
  P.glow((gg) => { gg.fillStyle = '#000'; gg.fillRect(P.box.x0 - 2, P.box.y0 - 2, P.box.w + 4, P.box.h + 4); gg.fillStyle = '#fff'; for (const [x, y, w, h] of lit) gg.fillRect(x, y, w, h); });
  inner(P, '#d8a01e', 0.18); };
const tram = boxFold({ w: 3.6, wallH: 1.32, roofH: 0.02, seed: 401, paper: H.paper, paints: {
  front: tramPaint, gable: (P) => { P.gradient('#f2c230', '#d8a01e', 0.4); const bandY = P.box.y0 + P.box.h * 0.12, bandH = P.box.h * 0.3; P.draw((gg) => { gg.fillStyle = '#1f1c18'; gg.fillRect(P.box.x0 - 1, bandY, P.box.w + 2, bandH); gg.fillStyle = '#ffd9a0'; gg.beginPath(); gg.arc(P.box.x0 + P.box.w * 0.3, P.box.y0 + P.box.h * 0.66, P.box.w * 0.09, 0, 7); gg.fill(); gg.beginPath(); gg.arc(P.box.x0 + P.box.w * 0.7, P.box.y0 + P.box.h * 0.66, P.box.w * 0.09, 0, 7); gg.fill();
    gg.fillStyle = '#ffd9a0'; gg.font = `700 ${Math.floor(P.box.h * 0.13)}px 'Arial Black',sans-serif`; gg.textAlign = 'center'; gg.fillText('M4', P.box.x0 + P.box.w / 2, bandY + bandH * 0.52); });
    P.glow((gg) => { gg.fillStyle = '#000'; gg.fillRect(P.box.x0 - 2, P.box.y0 - 2, P.box.w + 4, P.box.h + 4); gg.fillStyle = '#fff'; gg.beginPath(); gg.arc(P.box.x0 + P.box.w * 0.3, P.box.y0 + P.box.h * 0.66, P.box.w * 0.09, 0, 7); gg.fill(); gg.beginPath(); gg.arc(P.box.x0 + P.box.w * 0.7, P.box.y0 + P.box.h * 0.66, P.box.w * 0.09, 0, 7); gg.fill(); gg.fillRect(P.box.x0 - 1, bandY, P.box.w + 2, bandH); }); },
  roof: (P) => { P.gradient('#e8e2d0', '#c9c2b0', 0.4); },
} });
tram.rotation.y = Math.PI;                 // front faces -z: direction of travel
H.scene.add(tram);
H.glowing(tram);

// ---- 11. the Weltzeituhr: short concrete pillar + tick ring drum + small disk crown -----------------------------------
const uhrPillar = boxFold({ w: 0.72, wallH: 1.5, roofH: 0.08, seed: 411, paper: H.paper, paints: {
  front: (P) => { P.gradient('#a89f92', '#7d766c', 0.4); }, gable: (P) => { P.gradient('#8f887c', '#5d564c', 0.4); }, roof: (P) => { P.gradient('#6e6a60', '#453f36', 0.4); },
} });
uhrPillar.position.set(0, 0, 0);
const uhrDrum = prismFold(oct(0.62, 0), { h: 0.95, roof: 'flat', paper: H.paper, seed: 412, paints: {
  wall: (P) => { const { g, box, U } = P; P.gradient('#ded9cc', '#a89f92', 0.35);
    P.draw((gg) => { gg.fillStyle = '#2b2224'; for (let i = 0; i <= 6; i++) gg.fillRect(box.x0 + box.w * i / 6 - U * 0.04, box.y0 + box.h * 0.28, U * 0.08, box.h * 0.44); gg.fillStyle = '#ffd9a0'; for (let i = 0; i <= 6; i += 2) gg.fillRect(box.x0 + box.w * i / 6 - U * 0.055, box.y0 + box.h * 0.3, U * 0.11, U * 0.13); gg.fillStyle = '#efe6d2'; gg.fillRect(box.x0 - 1, box.y0 + box.h * 0.13, box.w + 2, box.h * 0.1); gg.fillRect(box.x0 - 1, box.y0 + box.h * 0.76, box.w + 2, box.h * 0.1); });
    P.glow((gg) => { gg.fillStyle = '#000'; gg.fillRect(box.x0 - 2, box.y0 - 2, box.w + 4, box.h + 4); gg.fillStyle = '#fff'; for (let i = 0; i <= 6; i += 2) gg.fillRect(box.x0 + box.w * i / 6 - U * 0.055, box.y0 + box.h * 0.3, U * 0.11, U * 0.13); }); },
  roof: (P) => { P.gradient('#4a463e', '#2e2b25', 0.4); } } });
uhrDrum.position.set(0, 1.5, 0);
H.glowing(uhrDrum);
const uhrCrown = extrudedLayerStack(diskPts, { layers: [ { depth: 0.09, color: '#ded9cc', z: 0 }, { depth: 0.16, color: '#a89f92', z: 0.09 }, { depth: 0.09, color: '#ded9cc', z: 0.25 } ], bevel: 0.01, seed: 413 });
uhrCrown.scale.set(0.5, 0.5, 0.8);
uhrCrown.position.set(0, 2.45, 0);
const weltzeitNode = new H.THREE.Group();
weltzeitNode.add(uhrPillar, uhrDrum, uhrCrown);
H.popup(null, null, { node: weltzeitNode, height: 2.6, x: 8.3, z: -12.8, yaw: 0.3 });

// ---- 12. the Neptunbrunnen: two stepped bowls + column + a small trident card -----------------------------------------
const bowlLayers = (r, zs) => { let z = 0; return zs.map(([depth, color]) => { const L = { depth, color, z }; z += depth; return L; }); };
const bowlLow = extrudedLayerStack(diskPts, { layers: bowlLayers(1.25, [[0.1, '#8f887c'], [0.12, '#cfc9bb'], [0.1, '#8f887c'], [0.12, '#ded9cc']]), bevel: 0.012, seed: 421 });
bowlLow.scale.set(1.25, 1.25, 0.7); bowlLow.position.set(0, 0.35, 0);
const bowlUp = extrudedLayerStack(diskPts, { layers: bowlLayers(0.8, [[0.09, '#8f887c'], [0.11, '#cfc9bb'], [0.09, '#8f887c'], [0.11, '#ded9cc']]), bevel: 0.012, seed: 422 });
bowlUp.scale.set(0.8, 0.8, 0.7); bowlUp.position.set(0, 1.0, 0);
const neptuneCol = prismFold(oct(0.2, 0), { h: 1.5, roof: 'flat', paper: H.paper, seed: 423, paints: { wall: (P) => { P.gradient('#cfc9bb', '#8f887c', 0.4); }, roof: (P) => { P.gradient('#4a463e', '#2e2b25', 0.4); } } });
neptuneCol.position.set(0, 1.35, 0);
const trident = makeCard([[-0.16, 0], [0.16, 0], [0.16, 1.05], [0.05, 1.05], [0.05, 0.62], [0.16, 0.62], [0.16, 0.42], [0.05, 0.42], [0.05, 0.12], [-0.05, 0.12], [-0.05, 0.42], [-0.16, 0.42], [-0.16, 0.62], [-0.05, 0.62], [-0.05, 1.05], [-0.16, 1.05]], { paint: (P) => { P.gradient('#6e6a60', '#453f36', 0.4); }, seed: 424, folds: [], paper: H.paper });
trident.position.set(0, 2.85, 0);
const brunnenNode = new H.THREE.Group();
brunnenNode.add(bowlLow, bowlUp, neptuneCol, trident);
H.popup(null, null, { node: brunnenNode, height: 3.9, x: -4.4, z: -13.2, yaw: 0.2 });

// ---- 13. Rotes Rathaus: red-brick box + arched windows + frieze + lit clock tower --------------------------------------
const rathausPaint = (P) => {
  const { g, box, U } = P, r = P2.rng(431);
  P.gradient('#8a4636', '#5f2e22', 0.45);
  P.marks('brick', { color: '#331d12', alpha: 0.55, size: 0.055 });
  P.layer((gg) => { gg.fillStyle = '#f2e8d0'; gg.fillRect(box.x0 - 1, box.y0 + box.h * 0.085, box.w + 2, box.h * 0.075); }, '#8a4636', { lip: 0.6, depth: 0.5 });   // frieze band
  P.layer((gg) => { gg.fillStyle = '#331d12'; const cols = 5; for (let i = 0; i < cols; i++) { const x = box.x0 + box.w * (0.08 + i * 0.21); gg.beginPath(); gg.arc(x, box.y1 - U * 0.35, U * 0.17, Math.PI, 0); gg.fill(); } }, '#8a4636', { lip: 0.3, depth: 0.3 });   // arched windows, ground floor
  const lit = [];
  P.draw((gg) => { const cols = 5; for (let i = 0; i < cols; i++) { const x = box.x0 + box.w * (0.08 + i * 0.21); if (r() < 0.4) lit.push([x - U * 0.13, box.y1 - U * 0.52, U * 0.26, U * 0.34]); gg.fillStyle = '#ffd08a'; for (const [lx, ly, lw, lh] of lit) gg.fillRect(lx, ly, lw, lh); } });
  P.glow((gg) => { gg.fillStyle = '#000'; gg.fillRect(box.x0 - 2, box.y0 - 2, box.w + 4, box.h + 4); gg.fillStyle = '#fff'; for (const [lx, ly, lw, lh] of lit) gg.fillRect(lx, ly, lw, lh); });
  inner(P, '#8a4636', 0.22); };
const rathausNode = boxFold({ w: 5.6, wallH: 3.1, roofH: 0.14, seed: 431, paper: H.paper, paints: {
  front: rathausPaint, gable: (P) => { P.gradient('#6e3628', '#47231a', 0.45); }, roof: (P) => { P.gradient('#33302a', '#221f1a', 0.5); },
} });
const rathausTower = boxFold({ w: 1.5, wallH: 4.6, roofH: 0.5, seed: 432, paper: H.paper, paints: {
  front: (P) => { const { g, box, U } = P; P.gradient('#8a4636', '#5f2e22', 0.45); P.marks('brick', { color: '#331d12', alpha: 0.5, size: 0.06 });
    g.fillStyle = '#f2e8d0'; g.beginPath(); g.arc(box.x0 + box.w / 2, box.y0 + box.h * 0.26, U * 0.3, 0, 7); g.fill();
    g.fillStyle = '#2b2224'; g.beginPath(); g.arc(box.x0 + box.w / 2, box.y0 + box.h * 0.26, U * 0.24, 0, 7); g.fill();
    g.strokeStyle = '#ffd9a0'; g.lineWidth = U * 0.045; g.beginPath(); g.moveTo(box.x0 + box.w / 2, box.y0 + box.h * 0.26); g.lineTo(box.x0 + box.w / 2, box.y0 + box.h * 0.17); g.moveTo(box.x0 + box.w / 2, box.y0 + box.h * 0.26); g.lineTo(box.x0 + box.w / 2 + U * 0.16, box.y0 + box.h * 0.32); g.stroke(); },
  gable: (P) => { P.gradient('#6e3628', '#47231a', 0.45); }, roof: (P) => { P.gradient('#33302a', '#221f1a', 0.5); },
} });
rathausTower.position.set(1.35, 3.0, 0.4);
const rathausG = new H.THREE.Group();
rathausG.add(rathausNode, rathausTower);
H.popup(null, null, { node: rathausG, height: 7.6, x: -13.5, z: -25, yaw: 0.42 });
const rathausClock = rathausTower.children[0];   // tower's front wall carries the clock; glow its face via lamp trick
H.lamp(-13.5 + 1.35 * Math.cos(0.42), 6.2, -25 + 1.35 * Math.sin(0.42), 1.1, 5);

// ---- 14. Galeria/Kaufhof department store: white slab + a warm lit sign band ------------------------------------------
const kaufhof = boxFold({ w: 11, wallH: 2.9, roofH: 0.1, seed: 441, paper: H.paper, paints: {
  front: (P) => { const { g, box, U } = P; P.gradient('#d8d0bc', '#b3ab9c', 0.4);
    P.layer((gg) => { gg.fillStyle = '#2b2224'; const rows = 3, cols = 11; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) gg.fillRect(box.x0 + box.w * (0.04 + i * 0.088), box.y0 + box.h * (0.14 + j * 0.33), box.w * 0.055, box.h * 0.2); }, '#e8e2d0', { lip: 0.2, depth: 0.2 });
    P.draw((gg) => { gg.fillStyle = '#5a1410'; const signY = box.y0 + box.h * 0.06, signH = box.h * 0.16; gg.fillRect(box.x0 - 1, signY, box.w + 2, signH);
      gg.fillStyle = '#ffd9a0'; gg.font = `700 ${Math.floor(signH * 0.8)}px 'Arial Black',sans-serif`; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText('GALERIA', box.x0 + box.w / 2, signY + signH * 0.55); });
    P.glow((gg) => { gg.fillStyle = '#000'; gg.fillRect(box.x0 - 2, box.y0 - 2, box.w + 4, box.h + 4); gg.fillStyle = '#fff'; gg.fillRect(box.x0 - 1, box.y0 + box.h * 0.06, box.w + 2, box.h * 0.16); }); },
  gable: (P) => { P.gradient('#cfc9bb', '#a89f92', 0.4); }, roof: (P) => { P.gradient('#33302a', '#221f1a', 0.5); },
} });
H.popup(null, null, { node: kaufhof, height: 3.0, x: 19.5, z: -6.5, yaw: -0.42 });
const kaufhofNode = H.popup; H.glowing(kaufhof);

// ---- 15. station signs: U-Bahn (blue square, white U) near the plaza; S-Bahn (green circle, white S) by the viaduct ---
const signPaint = (kind) => (P) => { const { g, box, U } = P;
  g.fillStyle = kind === 'U' ? '#1d4f9c' : '#1e7a46'; g.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h + 2);
  g.fillStyle = '#f2ede2'; g.font = `700 ${Math.floor(box.h * 0.72)}px 'Arial Black',sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(kind, box.x0 + box.w / 2, box.y0 + box.h * 0.54);
  P.glow((gg) => { gg.fillStyle = '#000'; gg.fillRect(box.x0 - 2, box.y0 - 2, box.w + 4, box.h + 4); gg.fillStyle = '#fff'; gg.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h + 2); }); };
for (const [sx, sz, kind] of [[3.4, -11.5, 'U'], [10.5, -14.8, 'S']]) {
  const pole = H.popup([[-0.09, 0], [0.09, 0], [0.09, 1.9], [-0.09, 1.9]], (P) => { P.gradient('#4a463e', '#2e2b25', 0.4); }, { x: sx, z: sz, yaw: 0.2, res: 0.6 });
  const cube = makeCard([[-0.42, 0], [0.42, 0], [0.42, 0.84], [-0.42, 0.84]], { paint: signPaint(kind), seed: kind === 'U' ? 451 : 452, folds: [], paper: H.paper });
  cube.position.set(0, 1.88, 0);
  pole.group.add(cube);
  H.glowing(cube);
}

// ---- 16. U-Bahn entrance pavilion (plaza east): glassy box, dark arch mouth, lit U cube on the roof --------------
const uPavilion = boxFold({ w: 2.3, wallH: 1.35, roofH: 0.14, seed: 461, paper: H.paper, paints: {
  front: (P) => { const { g, box, U } = P; P.gradient('#6e6a60', '#453f36', 0.35);
    P.draw((gg) => { gg.fillStyle = '#120e0c'; gg.beginPath(); gg.moveTo(box.x0 + box.w * 0.24, box.y1); gg.lineTo(box.x0 + box.w * 0.24, box.y0 + box.h * 0.42); gg.arc(box.x0 + box.w / 2, box.y0 + box.h * 0.42, box.w * 0.26, Math.PI, 0); gg.lineTo(box.x0 + box.w * 0.76, box.y1); gg.closePath(); gg.fill();
      gg.strokeStyle = P2.rgba('#ffd9a0', 0.75); gg.lineWidth = U * 0.05; for (let i = 1; i < 5; i++) { gg.beginPath(); gg.moveTo(box.x0 + box.w * (0.24 + i * 0.104), box.y0 + box.h * 0.42); gg.lineTo(box.x0 + box.w * (0.24 + i * 0.104), box.y1); gg.stroke(); } });
    P.glow((gg) => { gg.fillStyle = '#000'; gg.fillRect(box.x0 - 2, box.y0 - 2, box.w + 4, box.h + 4); gg.fillStyle = '#fff'; gg.fillRect(box.x0 + box.w * 0.24, box.y0 + box.h * 0.42, box.w * 0.52, box.h * 0.58); }); },
  gable: (P) => { P.gradient('#57534a', '#38352e', 0.4); }, roof: (P) => { P.gradient('#33302a', '#221f1a', 0.5); },
} });
const uPavilionG = new H.THREE.Group();
uPavilionG.add(uPavilion);
const uCube = makeCard([[-0.34, 0], [0.34, 0], [0.34, 0.68], [-0.34, 0.68]], { paint: signPaint('U'), seed: 462, folds: [], paper: H.paper });
uCube.position.set(0, 1.34, 0);
uPavilionG.add(uCube);
H.popup(null, null, { node: uPavilionG, height: 2.1, x: 5.6, z: -19.5, yaw: 0.42 });
H.glowing(uCube);

// ---- 17. Alexanderhaus: the long early-modernist wedge east of the plaza, vertical slot windows -----------------------
const alexanderhaus = boxFold({ w: 8.5, wallH: 2.7, roofH: 0.1, seed: 471, paper: H.paper, paints: {
  front: (P) => { const { g, box, U } = P; P.gradient('#cfc9bb', '#a89f92', 0.4);
    P.layer((gg) => { gg.fillStyle = '#241f1a'; for (let i = 0; i < 12; i++) { const x = box.x0 + box.w * (0.045 + i * 0.082); gg.fillRect(x, box.y0 + box.h * 0.14, box.w * 0.026, box.h * 0.68); } }, '#cfc9bb', { lip: 0.25, depth: 0.25 });
    P.draw((gg) => { const dx = box.x0 + box.w * 0.5;
      gg.fillStyle = '#1a1712'; gg.beginPath(); gg.arc(dx, box.y0 + box.h * 0.86, box.w * 0.055, Math.PI, 0); gg.fill(); gg.fillRect(dx - box.w * 0.055, box.y0 + box.h * 0.86, box.w * 0.11, box.h * 0.14);
      gg.fillStyle = '#8a7a4a'; gg.fillRect(dx - box.w * 0.055, box.y0 + box.h * 0.985, box.w * 0.11, box.h * 0.018);   // brass kick plate
      const pr = P2.rng(477); for (let k = 0; k < 3; k++) { const px = box.x0 + box.w * (0.12 + pr() * 0.7), py = box.y0 + box.h * (0.3 + pr() * 0.35), pw = box.w * 0.06, ph = pw * (1.2 + pr() * 0.7); gg.fillStyle = ['#a33024', '#2e4a6e', '#c8b878'][Math.floor(pr() * 3)]; gg.fillRect(px, py, pw, ph); gg.fillStyle = 'rgba(240,230,210,.75)'; gg.fillRect(px + pw * 0.12, py + ph * 0.16, pw * 0.76, ph * 0.3); }   // torn posters
      gg.fillStyle = 'rgba(232,226,208,.6)'; gg.font = `600 ${Math.floor(box.h * 0.055)}px 'Arial',sans-serif`; gg.textAlign = 'center'; gg.fillText('ALEXANDERHAUS', dx, box.y0 + box.h * 0.115);
    });
    P.glow((gg) => { gg.fillStyle = '#000'; gg.fillRect(box.x0 - 2, box.y0 - 2, box.w + 4, box.h + 4); gg.fillStyle = '#fff'; for (let i = 0; i < 12; i += 3) gg.fillRect(box.x0 + box.w * (0.045 + i * 0.082), box.y0 + box.h * 0.14, box.w * 0.026, box.h * 0.68); }); },
  gable: (P) => { P.gradient('#a89f92', '#7d766c', 0.4); }, roof: (P) => { P.gradient('#33302a', '#221f1a', 0.5); },
} });
H.popup(null, null, { node: alexanderhaus, height: 2.7, x: 15.2, z: -12.5, yaw: -0.35 });

// ---- 18. two more Plattenbauten NE of the frame edge (the city rolls on) ------------------------------------------------
for (const [pos, w, h, seed, yaw] of [[[24, -4.5], 12, 5.0, 53, -0.5], [[28.5, -10], 10, 4.2, 54, -0.75]]) {
  const slab = H.popup(null, null, { node: boxFold({ w, wallH: h, roofH: 0.16, seed, paper: H.paper, paints: {
    front: (P) => slabPaint(P, seed), gable: (P) => { P.gradient(C.creamDark, '#79766c', 0.5); }, roof: (P) => { P.gradient('#453e34', '#2c2721', 0.5); },
  } }), height: h, x: pos[0], z: pos[1], yaw });
  H.glowing(slab.group);
}

// ---- 19. the souvenir kiosk at the tower base: red/white striped awning, tiny print ------------------------------------
const kiosk = boxFold({ w: 1.7, wallH: 1.35, roofH: 0.3, seed: 481, paper: H.paper, paints: {
  front: (P) => { const { g, box, U } = P, r = P2.rng(483); P.gradient('#efe6d2', '#c9c2b0', 0.4);
    P.draw((gg) => { gg.fillStyle = '#a33024'; const aw = box.h * 0.22; for (let i = 0; i <= 8; i += 2) gg.fillRect(box.x0 - 1 + (box.w * i) / 8, box.y0 - 1, box.w / 8, aw); });   // striped awning
    P.draw((gg) => { gg.fillStyle = '#f2c230'; for (let i = 0; i < 7; i += 2) gg.fillRect(box.x0 + box.w * i / 6.4, box.y0 + box.h * 0.3, box.w / 9, box.h * 0.07); gg.fillStyle = '#241f1a'; for (let i = 0; i < 3; i++) gg.fillRect(box.x0 + box.w * (0.12 + i * 0.3), box.y0 + box.h * 0.52, box.w * 0.16, box.h * 0.42); gg.fillStyle = '#ffd9a0'; for (let i = 0; i < 2; i++) gg.fillRect(box.x0 + box.w * (0.16 + i * 0.3), box.y0 + box.h * 0.6, box.w * 0.08, box.h * 0.16); });
    P.glow((gg) => { gg.fillStyle = '#000'; gg.fillRect(box.x0 - 2, box.y0 - 2, box.w + 4, box.h + 4); gg.fillStyle = '#fff'; for (let i = 0; i < 2; i++) gg.fillRect(box.x0 + box.w * (0.16 + i * 0.3), box.y0 + box.h * 0.6, box.w * 0.08, box.h * 0.16); }); },
  gable: (P) => { P.gradient('#c9c2b0', '#a89f92', 0.4); }, roof: (P) => { P.gradient('#a33024', '#6e2015', 0.4); },
} });
H.popup(null, null, { node: kiosk, height: 1.65, x: 3.6, z: -20.5, yaw: 0.55 });

// ---- 19a. the Litfaßsäule: Berlin's advertising column, ringed with poster bands ------------------------------------
const litfass = prismFold(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return [Math.cos(a) * 0.34, Math.sin(a) * 0.34]; }), { h: 2.1, roof: 'flat', paper: H.paper, seed: 485, paints: {
  wall: (P) => { const { g, box, U } = P; P.gradient('#3a342c', '#241f1a', 0.3);
    P.draw((gg) => { const pr = P2.rng(487); const bands = 4; const bh = box.h / (bands + 0.6);
      for (let b = 0; b < bands; b++) { const y0 = box.y0 + bh * (0.5 + b);
        for (let i = 0; i < 3; i++) { const pw = box.w / 3.15, ph = bh * 0.78, px = box.x0 + i * pw;
          gg.fillStyle = ['#a33024', '#2e4a6e', '#c8b878', '#4a6e4e'][Math.floor(pr() * 4)]; gg.fillRect(px + 2, y0, pw - 4, ph);
          gg.fillStyle = 'rgba(240,230,210,.8)'; gg.fillRect(px + pw * 0.18, y0 + ph * 0.14, pw * 0.64, ph * 0.26); }
        gg.fillStyle = 'rgba(0,0,0,.4)'; gg.fillRect(box.x0 - 1, y0 - 1.5, box.w + 2, 1.5); }
      gg.fillStyle = '#c8b878'; gg.fillRect(box.x0 - 1, box.y0 + box.h * 0.06, box.w + 2, box.h * 0.05); }); },
  roof: (P) => { P.gradient('#556052', '#2e332b', 0.4); } } });
const litCap = extrudedLayerStack(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return [Math.cos(a) * 0.4, Math.sin(a) * 0.4]; }), { layers: [{ depth: 0.16, color: '#4a5446', z: 0 }, { depth: 0.12, color: '#6a7562', z: 0.16 }, { depth: 0.1, color: '#39412f', z: 0.28 }], bevel: 0.008, seed: 486 });
const litfassG = new H.THREE.Group();
litCap.position.y = 2.1; litfassG.add(litfass, litCap);
H.popup(null, null, { node: litfassG, height: 2.3, x: -4.7, z: -1.2, yaw: 0.4 });

// ---- 19c. a bicycle leaning at the viaduct pier -------------------------------------------------------------------------
const bike = makeCard([[-0.42, 0], [0.42, 0], [0.42, 0.62], [-0.42, 0.62]], { paint: (P) => {
  P.draw((gg) => { gg.strokeStyle = '#1c1a16'; gg.lineWidth = P.U * 0.05;
    gg.beginPath(); gg.arc(P.box.x0 + P.box.w * 0.22, P.box.y0 + P.box.h * 0.78, P.box.w * 0.155, 0, 7); gg.stroke();
    gg.beginPath(); gg.arc(P.box.x0 + P.box.w * 0.78, P.box.y0 + P.box.h * 0.78, P.box.w * 0.155, 0, 7); gg.stroke();
    gg.beginPath(); gg.moveTo(P.box.x0 + P.box.w * 0.22, P.box.y0 + P.box.h * 0.78); gg.lineTo(P.box.x0 + P.box.w * 0.45, P.box.y0 + P.box.h * 0.32); gg.lineTo(P.box.x0 + P.box.w * 0.62, P.box.y0 + P.box.h * 0.78); gg.lineTo(P.box.x0 + P.box.w * 0.35, P.box.y0 + P.box.h * 0.78); gg.closePath(); gg.stroke();
    gg.beginPath(); gg.moveTo(P.box.x0 + P.box.w * 0.62, P.box.y0 + P.box.h * 0.78); gg.lineTo(P.box.x0 + P.box.w * 0.78, P.box.y0 + P.box.h * 0.78); gg.moveTo(P.box.x0 + P.box.w * 0.45, P.box.y0 + P.box.h * 0.32); gg.lineTo(P.box.x0 + P.box.w * 0.38, P.box.y0 + P.box.h * 0.22); gg.stroke(); }); }, seed: 497, folds: [], paper: H.paper });
H.popup(null, null, { node: bike, height: 0.62, x: 4.6, z: -13.6, yaw: 0.5 });

// ---- 19d. string lights across the street at the halt — warm beads on a catenary ----------------------------------------
const stringTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 80; const gg = c.getContext('2d');
  gg.clearRect(0, 0, 512, 80);
  gg.strokeStyle = '#241f1a'; gg.lineWidth = 2.2;
  gg.beginPath(); gg.moveTo(6, 8); gg.quadraticCurveTo(256, 74, 506, 8); gg.stroke();
  for (let i = 0; i <= 10; i++) { const t = i / 10, x = 6 + t * 500, y = 8 + (1 - Math.pow(2 * t - 1, 2)) * 52; const r = 3 + Math.sin(i * 2.7) * 0.7;
    const grd = gg.createRadialGradient(x, y, 0.4, x, y, 7.6); grd.addColorStop(0, 'rgba(255,214,138,1)'); grd.addColorStop(0.45, 'rgba(255,190,105,.8)'); grd.addColorStop(1, 'rgba(255,190,105,0)');
    gg.fillStyle = grd; gg.beginPath(); gg.arc(x, y, 7.6, 0, 7); gg.fill(); }
  const t = new H.THREE.CanvasTexture(c); return t; })();
for (const [x, z, yaw, len] of [[-4.0, 2.2, 0.14, 8.4], [4.3, 3.4, -0.1, 7.2]]) {
  const sp = new H.THREE.Mesh(new H.THREE.PlaneGeometry(len, 1.15), new H.THREE.MeshBasicMaterial({ map: stringTex, transparent: true, depthWrite: false, side: H.THREE.DoubleSide }));
  sp.position.set(x, 2.62, z); sp.rotation.y = yaw; H.scene.add(sp);
}

// ---- 19e. one more far-silhouette row beyond the Spree: church spire + chimney stack -----------------------------------
for (const [fx, fz, fw, fh, fd, seed] of [[-16, -52, 5.5, 7.5, 4, 601], [12, -54, 3.5, 9, 3, 602], [-4, -53, 8, 5.2, 4, 603], [22, -52, 4, 6, 3.4, 604]]) {
  const m = new H.THREE.Mesh(new H.THREE.BoxGeometry(fw, fh, fd), new H.THREE.MeshStandardMaterial({ color: '#4a4038', roughness: 0.95, metalness: 0.02 }));
  m.position.set(fx, fh / 2, fz); H.scene.add(m);
}

// ---- 20. Museumsinsel silhouettes on the far bank: Bode (dome), Pergamon (stepped arch), Nationalgalerie (fronton) ------
const museumPaint = (P, base) => { const { g, box, U } = P; P.gradient(base, P2.shade(base, -0.35), 0.4);
  P.marks('brick', { color: '#241812', alpha: 0.3, size: 0.06 });
  P.draw((gg) => { const cols = 6; gg.fillStyle = '#ffd9a0'; for (let i = 0; i < cols; i++) { if (P2.rng(501 + i)() < 0.35) gg.fillRect(box.x0 + box.w * (0.07 + i * 0.165), box.y1 - box.h * 0.3, U * 0.12, U * 0.2); } });
  P.glow((gg) => { gg.fillStyle = '#000'; gg.fillRect(box.x0 - 2, box.y0 - 2, box.w + 4, box.h + 4); gg.fillStyle = '#fff'; const cols = 6; for (let i = 0; i < cols; i++) { if (P2.rng(501 + i)() < 0.35) gg.fillRect(box.x0 + box.w * (0.07 + i * 0.165), box.y1 - box.h * 0.3, U * 0.12, U * 0.2); } }); };
const bode = boxFold({ w: 4.6, wallH: 2.5, roofH: 0.1, seed: 501, paper: H.paper, paints: { front: (P) => museumPaint(P, '#a08668'), gable: (P) => { P.gradient('#5f4636', '#3a2a20', 0.4); }, roof: (P) => { P.gradient('#33302a', '#221f1a', 0.5); } } });
const bodeDome = extrudedLayerStack(diskPts, { layers: [ { depth: 0.14, color: '#6e5a4a', z: 0 }, { depth: 0.2, color: '#8a6a52', z: 0.14 }, { depth: 0.14, color: '#6e5a4a', z: 0.34 } ], bevel: 0.012, seed: 502 });
bodeDome.scale.set(1.35, 1.35, 0.7); bodeDome.position.set(0, 2.5, 0);
const bodeG = new H.THREE.Group(); bodeG.add(bode, bodeDome);
H.popup(null, null, { node: bodeG, height: 2.6, x: 16, z: -20.5, yaw: -0.35 });
const pergamon = boxFold({ w: 5.4, wallH: 2.8, roofH: 0.08, seed: 503, paper: H.paper, paints: { front: (P) => museumPaint(P, '#927a62'), gable: (P) => { P.gradient('#54463a', '#332922', 0.4); }, roof: (P) => { P.gradient('#33302a', '#221f1a', 0.5); } } });
H.popup(null, null, { node: pergamon, height: 2.5, x: 22.5, z: -23, yaw: -0.5 });
const national = boxFold({ w: 3.8, wallH: 2.2, roofH: 0.55, seed: 504, paper: H.paper, paints: { front: (P) => museumPaint(P, '#867262'), gable: (P) => { P.gradient('#4a3e33', '#2e261f', 0.4); }, roof: (P) => { P.gradient('#33302a', '#221f1a', 0.5); } } });
H.popup(null, null, { node: national, height: 2.8, x: 18.5, z: -28, yaw: -0.42 });

// ---- 21. catenary poles marching down the viaduct -----------------------------------------------------------------------
const catPaint = (P) => { P.gradient('#57534a', '#38352e', 0.35); };
for (const px of [22, 15.5, 9, 2.5, -4]) {
  const pole = makeCard([[-0.07, 0], [0.07, 0], [0.07, 1.0], [-0.07, 1.0]], { paint: catPaint, seed: 515 + px, folds: [], paper: H.paper });
  pole.position.set(0, VIADUCT_Y + 0.55, 0);
  H.popup(null, null, { node: pole, height: VIADUCT_Y + 1.6, x: px, z: -17, res: 0.5 });
}

// ---- 22. the tour barge on the Spree: glides far-to-near during the film ------------------------------------------------
const barge = boxFold({ w: 3.1, wallH: 0.42, roofH: 0.02, seed: 511, paper: H.paper, paints: {
  front: (P) => { P.gradient('#3a332c', '#241f1a', 0.4); P.draw((gg) => { gg.fillStyle = '#241f1a'; gg.beginPath(); gg.moveTo(P.box.x0 - 1, P.box.y0 + P.box.h * 0.3); gg.lineTo(P.box.x0 - 1, P.box.y1); gg.lineTo(P.box.x1 + 1, P.box.y1); gg.lineTo(P.box.x1 + 1, P.box.y0 + P.box.h * 0.3); gg.closePath(); gg.fill(); gg.fillStyle = '#ffd9a0'; gg.fillRect(P.box.x0 + P.box.w * 0.18, P.box.y0 + P.box.h * 0.52, P.box.w * 0.08, P.box.h * 0.26); gg.fillRect(P.box.x0 + P.box.w * 0.72, P.box.y0 + P.box.h * 0.52, P.box.w * 0.08, P.box.h * 0.26); });
    P.glow((gg) => { gg.fillStyle = '#000'; gg.fillRect(P.box.x0 - 2, P.box.y0 - 2, P.box.w + 4, P.box.h + 4); gg.fillStyle = '#fff'; gg.fillRect(P.box.x0 + P.box.w * 0.18, P.box.y0 + P.box.h * 0.52, P.box.w * 0.08, P.box.h * 0.26); gg.fillRect(P.box.x0 + P.box.w * 0.72, P.box.y0 + P.box.h * 0.52, P.box.w * 0.08, P.box.h * 0.26); }); },
  gable: (P) => { P.gradient('#2e2822', '#1d1915', 0.4); }, roof: (P) => { P.gradient('#1f1c18', '#12100d', 0.4); },
} });
const bargeG = new H.THREE.Group(); bargeG.add(barge);
H.scene.add(bargeG);
H.glowing(barge);

// ---- 23. tram-stop H pole at the plaza stop ------------------------------------------------------------------------------
const hPole = H.popup([[-0.07, 0], [0.07, 0], [0.07, 1.7], [-0.07, 1.7]], (P) => { P.gradient('#4a463e', '#2e2b25', 0.4); }, { x: 4.2, z: -6.8, yaw: 0.3, res: 0.5 });
const hSign = makeCard([[-0.26, 0], [0.26, 0], [0.26, 0.52], [-0.26, 0.52]], { paint: (P) => { const { g, box, U } = P; g.fillStyle = '#1e7a46'; g.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h + 2); g.fillStyle = '#f2ede2'; g.font = `700 ${Math.floor(box.h * 0.7)}px 'Arial Black',sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', box.x0 + box.w / 2, box.y0 + box.h * 0.55);
  P.glow((gg) => { gg.fillStyle = '#000'; gg.fillRect(box.x0 - 2, box.y0 - 2, box.w + 4, box.h + 4); gg.fillStyle = '#fff'; gg.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h + 2); }); }, seed: 513, folds: [], paper: H.paper });
hSign.position.set(0, 1.68, 0);
hPole.group.add(hSign);
H.glowing(hSign);

// ---- 24. pedestrians: small torn-silhouette cards, going about the morning baker's shift -----------------------------
const personPts = [[-0.16, 0], [0.16, 0], [0.2, 0.52], [0.12, 0.74], [0.05, 0.88], [-0.05, 0.88], [-0.12, 0.74], [-0.2, 0.52]];
const personPaint = (shade) => (P) => { P.gradient(shade, P2.shade(shade, -0.4), 0.35); P.felt(0.08); };
for (const [px, pz, yaw, shade] of [[0.4, -1.2, 0.5, '#2e2a26'], [-1.6, -10.5, -0.4, '#3a332c'], [8.6, -13.2, 0.9, '#241f1a'], [11.5, -10.6, 2.6, '#33291f'], [-2.8, 4.5, 0.2, '#2e2822']]) {
  H.popup(personPts, personPaint(shade), { x: px, z: pz, yaw, res: 0.5 });
}

// ---- 25. a bench on the plaza (seat slab + two legs + back slab), by the fountain -------------------------------------
const benchSlab = H.popup([[-0.85, 0], [0.85, 0], [0.85, 0.1], [-0.85, 0.1]], (P) => { P.gradient('#41302a', '#241a14', 0.4); }, { x: -3.4, z: -15.2, yaw: 0.35, res: 0.6 });
benchSlab.group.children[0].position.y = 0.42;    // seat hovers on its legs
for (const dx of [-0.7, 0.7]) {
  const leg = makeCard([[-0.07, 0], [0.07, 0], [0.07, 0.44], [-0.07, 0.44]], { paint: (P) => { P.gradient('#2e2822', '#1d1915', 0.4); }, seed: 615 + dx, folds: [], paper: H.paper });
  leg.position.set(dx, 0, 0);
  benchSlab.group.add(leg);
}

// ---- 26. bollards guarding the plaza edge along the street ---------------------------------------------------------------
const bollardPaint = (P) => { P.gradient('#2e2822', '#171310', 0.4); };
for (const [bx, bz] of [[3.1, 6.5], [4.05, 2.5], [2.5, -1.8], [1.7, -5.6]]) {
  H.popup([[-0.09, 0], [0.09, 0], [0.09, 0.5], [-0.09, 0.5]], bollardPaint, { x: bx, z: bz, yaw: 0.4, res: 0.5 });
}

// ---- 27. three more trees: the plaza's west row and the street corner -----------------------------------------------------
for (const [tx, tz, s2] of [[-6.8, -11.5, 0.9], [-9.5, -17.5, 1.15], [7.6, 8.2, 0.85]]) {
  H.popup(treePts(s2), treePaint, { x: tx, z: tz, cross: true, yaw: (tx * 7.3) % 3.1, scale: s2 });
}

// ---- 30. the proscenium: three torn dark cards at the extreme bottom edge, soft in the tilt-shift blur -------------
const proscPaintA = (P) => { const { g, box, U } = P, r = P2.rng(601); P.gradient('#241f1a', '#12100d', 0.4); P.felt(0.09); };
H.popup([[-2.6, 0], [2.6, 0], [2.2, 3.1], [1.4, 2.6], [0.3, 3.6], [-0.8, 2.4], [-1.9, 3.3], [-2.4, 2.2]], proscPaintA, { x: -14.2, z: 32.6, yaw: 0.75, res: 0.5, scale: 0.75 });                                   // near-left tree
H.popup([[-1.7, 0], [1.7, 0], [1.3, 2.2], [0.5, 1.6], [-0.7, 2.4], [-1.3, 1.4]], proscPaintA, { x: 11.5, z: 33.2, yaw: -0.65, res: 0.5 });                                          // near-right foliage
H.popup([[-3.4, 0], [3.4, 0], [2.6, 0.9], [0.8, 0.5], [-1.2, 1.05], [-2.8, 0.6]], (P) => { P.gradient('#2e2822', '#171310', 0.35); }, { x: -0.5, z: 33.5, yaw: 0.1, res: 0.5 });   // near ledge

// ---- 31. the sun breaks: a wide warm glow rising behind the eastern roofs, t ~ 3.5-6 ------------------------------------
const sunCanvas = document.createElement('canvas'); sunCanvas.width = 256; sunCanvas.height = 128;
const sg2 = sunCanvas.getContext('2d');
const sgrad2 = sg2.createRadialGradient(128, 108, 4, 128, 108, 122);
sgrad2.addColorStop(0, 'rgba(255,226,168,1)'); sgrad2.addColorStop(0.4, 'rgba(255,190,120,0.5)'); sgrad2.addColorStop(1, 'rgba(255,180,110,0)');
sg2.fillStyle = sgrad2; sg2.fillRect(0, 0, 256, 128);
const sunTex = new H.THREE.CanvasTexture(sunCanvas);
const sunMat = new H.THREE.MeshBasicMaterial({ map: sunTex, transparent: true, depthWrite: false, blending: H.THREE.AdditiveBlending, opacity: 0 });
const sunBreak = new H.THREE.Mesh(new H.THREE.PlaneGeometry(46, 16), sunMat);
sunBreak.position.set(46, 6.2, -44);
sunBreak.rotation.y = Math.PI * 0.78;
H.scene.add(sunBreak);

// ---- 32. water glints: six sparks crawling down the Spree with the rising light ------------------------------------------
const glintCanvas = document.createElement('canvas'); glintCanvas.width = 64; glintCanvas.height = 16;
const gg2 = glintCanvas.getContext('2d');
const gl = gg2.createLinearGradient(0, 0, 64, 0);
gl.addColorStop(0, 'rgba(255,225,170,0)'); gl.addColorStop(0.5, 'rgba(255,232,180,1)'); gl.addColorStop(1, 'rgba(255,225,170,0)');
gg2.fillStyle = gl; gg2.fillRect(0, 0, 64, 16);
const glintTex = new H.THREE.CanvasTexture(glintCanvas);
const glints = [];
for (let i = 0; i < 6; i++) {
  const m = new H.THREE.MeshBasicMaterial({ map: glintTex, transparent: true, depthWrite: false, blending: H.THREE.AdditiveBlending, opacity: 0 });
  const p = new H.THREE.Mesh(new H.THREE.PlaneGeometry(0.9, 0.16), m);
  p.rotation.x = -Math.PI / 2;
  H.scene.add(p);
  glints.push({ mesh: p, seed: P2.rng(641 + i * 13), uz: 4 + (i * 5.2) % 22, speed: 0.09 + 0.05 * P2.rng(651 + i * 5)(), phase: P2.rng(661 + i * 7)() * 6.28 });
}

// ---- 33. Altbau facades on the west bank: three stepped pitched-roof blocks with lit windows -----------------------
const altbauPaint = (seed, base) => (P) => { const { g, box, U } = P, r = P2.rng(seed); P.gradient(base, P2.shade(base, -0.35), 0.4);
  P.marks('brick', { color: '#241812', alpha: 0.4, size: 0.05 });
  const lit = [];
  P.draw((gg) => { const cols = 4, rows = 3; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const x = box.x0 + box.w * (0.09 + i * 0.24), y = box.y0 + box.h * (0.16 + j * 0.3); gg.fillStyle = '#241f1a'; gg.beginPath(); gg.arc(x, y + U * 0.14, U * 0.15, Math.PI, 0); gg.fill(); gg.fillRect(x - U * 0.15, y + U * 0.14, U * 0.3, U * 0.24); if (r() < 0.34) lit.push([x - U * 0.11, y + U * 0.14, U * 0.22, U * 0.24]); } });
  P.draw((gg) => { gg.fillStyle = '#ffd08a'; for (const [x, y, w, h] of lit) gg.fillRect(x, y, w, h); });
  P.glow((gg) => { gg.fillStyle = '#000'; gg.fillRect(box.x0 - 2, box.y0 - 2, box.w + 4, box.h + 4); gg.fillStyle = '#fff'; for (const [x, y, w, h] of lit) gg.fillRect(x, y, w, h); }); };
for (const [bx2, bz2, w2, h2, seed2] of [[-13, -3.5, 4.6, 2.6, 611], [-17.5, -9, 3.8, 3.3, 612], [-12.5, -14.5, 4.2, 2.9, 613]]) {
  const alt = boxFold({ w: w2, wallH: h2, roofH: 0.75, seed: seed2, paper: H.paper, paints: {
    front: (P) => altbauPaint(seed2, '#6e4a3a'), gable: (P) => { const { g, box, U } = P, r = P2.rng(617); P.gradient('#4a3026', '#2e1f18', 0.4); P.draw((gg) => { gg.fillStyle = '#ffd9a0'; for (let i = 0; i < 3; i++) { if (r() < 0.8) gg.fillRect(box.x0 + box.w * (0.18 + i * 0.3), box.y0 + box.h * (0.22 + r() * 0.5), U * 0.09, U * 0.09); } }); }, roof: (P) => { P.gradient('#33302a', '#221f1a', 0.5); },
  } });
  const altG = new H.THREE.Group(); altG.add(alt);
  H.popup(null, null, { node: altG, height: h2 + 0.75, x: bx2, z: bz2, yaw: 0.3 });
  H.glowing(altG);
}
// distant windows on the skyline silhouettes: a cold sprinkle of far-city lights
const skylineGlow = (P) => { const { g, box, U } = P, r = P2.rng(631); P.draw((gg) => { gg.fillStyle = '#ffd9a0'; for (let i = 0; i < 6; i++) { if (r() < 0.75) gg.fillRect(box.x0 + r() * box.w, box.y0 + r() * box.h * 0.8, U * 0.06, U * 0.06); } }); };
for (const s3 of skyline) { const card = H.popup(s3.pts, (P) => { skylinePaint(P, s3.c); skylineGlow(P); }, { x: s3.x, z: s3.z, yaw: s3.yaw, res: 0.5 }); H.glowing(card.group); }

// ---- the world's own life: one bird flock, bakery smoke ----------------------------------------------------------------
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: 3.6, seed: 77, wind: [0.94, 0.34], box: { w: 70, d: 70, h: 14 } });
life.flock({ size: 6, every: 16, cross: 9, height: 5.4, span: 95, wing: 0.38, colors: ['#efe6d6', '#d8cbb8'] });
life.flock({ size: 9, every: 26, cross: 7.5, height: 8.2, span: 110, wing: 0.3, colors: ['#e6e0d0', '#c9c2b0', '#a89f92'] });
life.flock({ size: 12, every: 34, cross: 5.6, height: 11.5, span: 140, wing: 0.24, colors: ['#f2ede2', '#d8d2c4'] });
life.puffs({ at: [[BAKERY[0] + 1.0, 4.6, BAKERY[1]]], perEmitter: 3, life: 5, rise: 0.5, size: [0.24, 0.52], colors: ['#e8ddcc', '#d9cdbd'] });
life.mist({ count: 6, size: [9, 13], y: 0.55, alpha: 0.14, drift: 0.32, color: '#e9edf0', night: 1.1 });   // dawn mist off the Spree
life.setNight(0.55);
life.reset(H.target);
// ---- 28. the S3's headlight sweep: a warm sheet of light slides across the plaza as it brakes into Alexanderplatz ---
const sweepCanvas = document.createElement('canvas'); sweepCanvas.width = sweepCanvas.height = 128;
const sg = sweepCanvas.getContext('2d');
const sgrad = sg.createRadialGradient(64, 64, 2, 64, 64, 62);
sgrad.addColorStop(0, 'rgba(255,214,150,1)'); sgrad.addColorStop(0.45, 'rgba(255,196,120,0.34)'); sgrad.addColorStop(1, 'rgba(255,196,120,0)');
sg.fillStyle = sgrad; sg.fillRect(0, 0, 128, 128);
const sweepTex = new H.THREE.CanvasTexture(sweepCanvas);
const sweepMat = new H.THREE.MeshBasicMaterial({ map: sweepTex, transparent: true, depthWrite: false, blending: H.THREE.AdditiveBlending, opacity: 0 });
const sweep = new H.THREE.Mesh(new H.THREE.PlaneGeometry(11, 5.2), sweepMat);
sweep.rotation.x = -Math.PI / 2;
sweep.rotation.z = Math.atan2(-24 - -17, 0 - train.userData.x0) + 0;   // aligned from the train toward the tower base
sweep.position.set(0, 0.03, -19.5);
H.scene.add(sweep);

H.onStep((t, dt) => {
  const tramT = Math.min(1, Math.max(0, (t - 2.6) / 8.6));
  const tramE = 1 - Math.pow(1 - tramT, 3.1);           // ease-out travel: enters fast, brakes into the stop
  const tz = 17.5 + (-6.5 - 17.5) * tramE;
  const tx = streetX(tz);
  const tz2 = tz - 0.8, tx2 = streetX(tz2);
  tram.position.set(tx, 0.05, tz);
  tram.rotation.y = Math.atan2(tx - tx2, tz - tz2);
  tram.visible = t >= 2.6;
  const sweepE = Math.min(1, Math.max(0, (t - 7.6) / 2.6));
  sweepMat.opacity = 0.6 * sweepE * sweepE;                            // warm sheet slides over the plaza as the S3 brakes
  sweep.position.x = train.position.x * 0.42;
  sweep.position.z = -19.5 + sweepE * 1.1;
  const sunE = Math.min(1, Math.max(0, (t - 9.4) / 4.2));             // the sun breaks behind the eastern roofs
  sunMat.opacity = 0.72 * Math.pow(sunE, 1.7);
  for (const g2 of glints) { const gz = -4 - (g2.uz + t * g2.speed * 14) % 26; g2.mesh.position.set(spreeX(gz) + Math.sin(gz * 0.9 + g2.phase) * 0.5, 0.035, gz); g2.mesh.material.opacity = t > 2.6 ? Math.max(0, Math.sin(t * 1.1 + g2.phase)) * 0.85 * sunE : 0; }
  const bargeT = Math.min(1, Math.max(0, (t - 2.2) / 9.0));            // barge enters up-river and glides down
  const bz = -27 + (-4.5 - -27) * bargeT, bx = spreeX(bz);
  const dxF = spreeX(bz + 0.6) - bx;
  bargeG.position.set(bx, 0.06, bz);
  bargeG.rotation.y = Math.atan2(dxF, 0.6) - Math.PI / 2;
  bargeG.visible = t >= 2.2;
  const e = (() => { const tt = smooth(1.6, 9.0, t); return tt * tt * (3 - 2 * tt); })();
  train.position.x = train.userData.x0 + (train.userData.xStop - train.userData.x0) * e;
  train.visible = t >= 1.6;                      // it enters frame-right only once the world stands
  // the return service: another pair of lights exits to the right as the dawn comes up
  if (train2) {
    const depT = Math.min(1, Math.max(0, (t - 13.4) / 3.6));
    const de = 1 - Math.pow(1 - depT, 2.1);
    train2.position.set(train.userData.xStop + de * 30, TRAIN_Y, -17);
    train2.visible = t >= 13.4 && depT < 1;
  }
  life.update(dt, H.target);
});
H.onRestart(() => life.reset(H.target));

// ---- the film: one committed dolly-in and rise, pre-dawn into first light ----------------------------------------------
const glide = glideSchedule({ duration: 20, fps: 60, holdStart: 0.6, easeIn: 2.6, easeOut: 4.3, holdEnd: 2.9 });
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const cam = (t) => {
  const u = glide(t);
  const tt = smooth(1.6, 9.0, t);                 // the S-Bahn's own progress into Alexanderplatz (0 until it enters)
  const e = tt * tt * (3 - 2 * tt);               // ease-in-out travel
  const azim = -0.02 - 0.27 * e + 0.015 * u, dist = 97 - 17 * e, pitch = 32 - 6.5 * e;
  const tgt = [9.0 - 10.0 * e, 3.8 + 2.7 * e, -6.5 - 8.5 * e];
  return { tgt, yaw: azim, dist, pitchDeg: pitch, pos: polarCameraPos({ target: tgt, azim, pitchDeg: pitch, dist, time: t }) };
};
const check = checkContinuity(cam, { duration: 20, fps: 60 });
if (!check.ok) console.warn('camera path jumps', check.issues);
H.setCameraController((t, dt, ctx) => {
  const c = cam(t);
  ctx.target.set(...c.tgt); ctx.camera.position.set(...c.pos); ctx.camera.lookAt(ctx.target);
  ctx.fitShadow(ctx.lights, ctx.target);
  ctx.setFocus(TOWER[0], 16.5, TOWER[1]);
  H.mixMood('predawn', 'dawn', smooth(0.25, 0.94, glide(t)));
});
H.cue(0.3, () => H.setOpen(true));

// the score: two bars of felt piano over the dawn (Fmaj7 -> Am, a slow rise, C major world, 66 bpm)
const SCORE = {
  bpm: 60, seed: 1872, gain: 0.55, wet: 0.36, reverbDuration: 2.6, startOffset: 0.1, fadeIn: 1.0, fadeOut: 2.6,
  bells: [{ t: 14.6, midi: 55, vel: 0.62, pan: -0.25, dur: 4.2 }, { t: 16.2, midi: 62, vel: 0.45, pan: 0.22, dur: 3.6 }],
  flourishes: [{ t: 7.6, notes: [84, 91], step: 0.32, vel: 0.5, pan: 0.6 },   // the M4's ding-ding at the corner
               { t: 13.1, notes: [88, 92], step: 0.16, vel: 0.3, pan: 0.3 }],
  bars: [
    { beats: 4, chord: [29, 45, 48, 52],   // F A C F (bass first, broken upward)
      bass: [[0, 29, 0.34], [1, 33, 0.2], [1.5, 36, 0.2], [2, 40, 0.2], [2.5, 45, 0.16], [3.5, 33, 0.16]],
      melody: [[0, 67, 0.3], [1.5, 69, 0.27], [3, 72, 0.24]] },
    { beats: 4, chord: [28, 45, 48, 55],   // E leading into Am (the breath before arrival)
      bass: [[0, 28, 0.32], [1, 31, 0.2], [1.5, 36, 0.2], [2, 40, 0.2], [2.5, 45, 0.16], [3.5, 31, 0.16]],
      melody: [[0, 69, 0.26], [2, 72, 0.23], [3, 76, 0.18]] },
    { beats: 4, chord: [26, 41, 45, 50],   // D minor — the held breath before the sun
      bass: [[0, 26, 0.3], [1.5, 29, 0.18], [2, 33, 0.2], [2.5, 38, 0.16], [3.5, 29, 0.16]],
      melody: [[0, 65, 0.24], [2, 69, 0.22], [3, 72, 0.16]] },
    { beats: 4, chord: [29, 45, 48, 52],   // Fmaj7 returns — dawn lands on the tower
      bass: [[0, 29, 0.34], [1, 33, 0.2], [1.5, 36, 0.2], [2, 40, 0.2], [2.5, 45, 0.16], [3.5, 33, 0.16]],
      melody: [[0, 67, 0.28], [1.5, 72, 0.24], [3, 76, 0.18]] },
  ],
};
H.setMusicRenderer((sec, sr, from) => renderScoreOffline(SCORE, sec, { sampleRate: sr, from }));
H.start();
