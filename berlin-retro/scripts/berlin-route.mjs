// RELAY WARD · BERLIN OST — station system for the harbour spine, in metres.
// One datum for road surface, colliders, curbs, buildings and landmarks.
// Station u runs 0 (OSTGUT HAFEN gate) → 1 (Spree quay / Berth 06 approach).
export const ROUTE = { a: { x: 0, z: 14 }, b: { x: 0, z: -96 } };
export const ROAD_WIDTH = 13.5;      // crowned asphalt, x −6.75 … +6.75
export const GUTTER_X = 7.35;        // dark channels, both edges
export const CURB_X = 8.15;          // raised strips
export const CROWN = 0.16;           // centre is 16 cm proud of the gutters

export function crownHeight(lateral) {
  return Math.cos((Math.max(-GUTTER_X, Math.min(GUTTER_X, lateral)) / GUTTER_X) * Math.PI * 0.5) * CROWN;
}

export const ROUTE_LENGTH = Math.abs(ROUTE.a.z - ROUTE.b.z);

// at(u, lateral): fixture position from survey station + scaled lateral offset (metres).
export function at(u, lateral = 0) {
  const t = Math.min(1, Math.max(0, u));
  return { x: lateral, y: crownHeight(lateral), z: ROUTE.a.z + (ROUTE.b.z - ROUTE.a.z) * t };
}

// carriageway(u): centre contact — used for wheels, camera path and painted furniture.
export function carriageway(u) { return at(u, 0); }

// nearest(x, z): project a world point onto the centreline.
export function nearest(x, z) {
  const total = ROUTE.a.z - ROUTE.b.z;
  const t = Math.min(1, Math.max(0, (ROUTE.a.z - z) / total));
  return { u: t, lateral: x, dist: Math.abs(x) };
}
