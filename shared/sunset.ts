import type { Block } from "./world.ts";

// Port Solé. North is the chapel (-Z); south is the quay (+Z).
export const sunset: Block[] = [];
export const portSize = { x: 42, z: 32 };
export const portPads = [
  [0, -12.5],
  [-12, 10],
  [12, 10],
];
export const portZones = [
  [0, -20],
  [0, 0],
  [0, 21],
];
export const portSpawn = 38.2;
export const portTargets = [
  [-19, -3.9],
  [-17, 2.4],
  [-14, -0.5],
  [-8, 3.0],
  [0, 2],
];
// Eastbound payload goes south of the west kiosk, north of the east one.
export function escortZ(x: number) {
  return (
    -Math.sign(x) *
    3.25 *
    Math.max(0, Math.min(1, (8 - Math.abs(Math.abs(x) - 11)) / 5))
  );
}
export const lookout = [
  [-14, 3.6, -7],
  [14, 3.6, -7],
  [0, 3.6, 8],
  [0, -3.2, 15],
];
export function districtName(x: number, y: number, z: number) {
  if (y < -0.45) return "地下酒窖";
  if (Math.abs(x) > 32 && Math.abs(z) < 10)
    return x < 0 ? "西门庭院" : "东门庭院";
  if (z < -19 && Math.abs(x) > 25 && Math.abs(x) < 35)
    return x < 0 ? "市政厅" : y > 2.6 ? "旅馆露台" : "海滨旅馆";
  if (z > 23 && Math.abs(x) > 31.8) return x < 0 ? "海港仓库" : "海鲜市场";
  if (z > 27 && x < -6 && x > -16) return "渡船甲板";
  if (y > 2.6 && z > 5 && z < 14 && x > 2.6)
    return x < 11 ? "钟楼连桥" : "餐厅露台";
  if (z < -13)
    return Math.abs(x) < 8 ? "圣光教堂" : z < -23 ? "橄榄后巷" : "拱门街";
  if (z < -4 && Math.abs(x) > 11 && Math.abs(x) < 26)
    return y > 2.6
      ? x < 0
        ? "西街露台"
        : "东街露台"
      : x < 0
        ? "西街面包房"
        : "东街花店";
  if (z > 18 && z < 23 && Math.abs(Math.abs(x) - 26) < 4)
    return x < 0 ? "西码头门" : "东码头门";
  if (z > 18) return x > 8 ? "灯塔栈桥" : x < -8 ? "渔船码头" : "海岸长廊";
  if (x > 13 && x < 20 && z > 7.8 && z <= (x > 16 ? 12 : 14)) return "滨海餐厅";
  if (z > 11) return Math.abs(x) > 16 ? "酒窖入口" : "酒窖石桥";
  if (z > 4)
    return Math.abs(x) < 5 ? (y > 2.6 ? "钟楼瞭望台" : "钟楼拱廊") : "咖啡街";
  return Math.abs(x) < 8 ? "喷泉广场" : "中央集市";
}
function put(
  k: string,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  base = 0,
) {
  sunset.push({ k, x, z, w, d, h, y: base + h / 2 });
}
// Uphill is the sign along the short axis of each 0.5 m tread.
function tread(x: number, z: number, w: number, d: number, h: number, uphill: number, base = 0) {
  sunset.push({ k: "step", x, z, w, d, h, y: base + h / 2, uphill });
}
// Below-grade wine vault with two lateral ramps and a third stair from the market.
put("slab", 0, -14, 84, 36, 1, -1);
put("slab", -19, 8, 46, 8, 1, -1);
put("slab", 25, 8, 34, 8, 1, -1);
put("slab", 0, 25, 84, 14, 1, -1);
put("slab", 0, 11, 84, 14, 1, -4.2);
put("cellar", 0, 15, 32, 6, 0.38, -0.38);
for (const s of [-1, 1]) {
  put("slab", 33 * s, 15, 18, 6, 1, -1);
  put("stone", 24.3 * s, 15, 0.6, 6, 2.2, -3.2);
  put("stone", s < 0 ? -10 : 16, 12, s < 0 ? 28 : 16, 0.1, 2.3, -3.2);
  put("stepWall", s < 0 ? 3.9 : 8.1, 8, 0.2, 8, 2.3, -3.2);
  if (s > 0) put("barrel", 3.4, 13, 1.4, 1.2, 1.48, -3.2);
  put("barrel", s * 10, 17.1, 1.6, 1.6, 1.38, -3.2);
}
put("stone", 0, 18, 48, 0.1, 2.3, -3.2);
for (let i = 0; i < 16; i++) {
  for (const s of [-1, 1])
    tread(s * (23.75 - 0.5 * i), 15, 0.5, 6, (16 - i) * 0.2, s, -3.2);
  tread(6, 4.25 + i * 0.5, 4, 0.5, (16 - i) * 0.2, -1, -3.2);
}
for (const s of [-1, 1]) {
  put("rim", s * 42, 0, 0.45, 64, 3.5, -0.25);
  put("rim", 0, s * 32, 84, 0.45, s === 1 ? 0.82 : 3.4);
  // The main exit is open at street level. The two market kiosks
  // break the sightline between spawns further down the street.
  put("gate", s * 26.5, -0.65, 4, 15.3, 1.1, 4.2);
  put("planter", s * 39.6, s * 9.8, 3, 1.65, 1.12);
  put("villa", s * 38, -18, 8, 13, 8.4);
  // A continuous cross street in front of the two harbour loading bays.
  put(s < 0 ? "honey" : "rose", s * 37, 15.6, 10, 9.2, 6.8);
  put("villa", s * 26.5, -10, 4, 3.4, 6.8);
  put("villa", s * 26.5, 9, 4, 4, 6.8);
  put("kiosk", s * 11, s * 1.25, 3.7, 3.9, 2.65);
  put("crate", s * 17, s * 2, 3, 2, 1.3);
  put("stall", s * 20, 4.45, 4.4, 1.55, 1.08);
  put("planter", s * 22, -19.5, 3.7, 1.9, 1.04);
  put(s < 0 ? "honey" : "rose", s * 17, -28.2, 9, 7.6, s < 0 ? 6.8 : 8);
  put("villa", s * 10, -29, 5, 6, 5);
  put("loggia", s * 15.7, -21, 1.15, 1.15, 4.3);
  put("loggia", s * 15.7, -15.8, 1.15, 1.15, 4.3);
  put("lintel", s * 15.7, -18.4, 1.15, 4.1, 1.25, 3.05);
  put("wall", s * 15.7, -23, 1.15, 3, 3.5);
  put("wall", s * 15.7, -14.45, 1.15, 2, 3.5);
  // Apartments: open ground floor passages, interior stairs, a real window and balcony.
  put("plaster", s * 17, -13.3, 13, 0.45, 6.95);
  put("plaster", s * 17, -5, 13, 0.45, 0.96, 3.6);
  put("plaster", s * 17, -5, 13, 0.45, 1.15, 5.8);
  for (const dx of [-5, 1.1, 5.65]) {
    const w = dx === -5 ? 3 : dx === 1.1 ? 3.8 : 1.7;
    put("plaster", s * (17 + dx), -5, w, 0.45, 3.6);
  }
  for (const dx of [-5.6, 0, 5.6])
    put("plaster", s * (17 + dx), -5, 1.8, 0.45, 1.24, 4.56);
  for (const dx of [-6.3, 6.3]) {
    put("plaster", s * (17 + dx), -11.25, 0.42, 4.1, dx === 6.3 ? 3.6 : 6.95);
    put("plaster", s * (17 + dx), -5.9, 0.42, 1.8, 6.95);
    put("plaster", s * (17 + dx), -8.1, 0.42, 2.8, 1.05, 2.55);
    put("rail", s * (17 + dx), -8.1, 0.42, 2.8, 0.94, 3.6);
  }
  put("roof", s * 17, -9.15, 13.45, 8.9, 0.32, 6.95);
  put("deck", s * 17, -7.25, 13, 4.5, 0.32, 3.28);
  put("deck", s * 11.65, -11.4, 2.3, 3.8, 0.32, 3.28);
  put("deck", s * 22.8, -11.4, 1.4, 3.8, 0.32, 3.28);
  put("rail", s * 17.6, -9.57, 7.85, 0.16, 0.88, 3.6);
  put("bench", s * 12, -12.2, 1.9, 1, 1);
  for (let i = 0; i < 18; i++)
    tread(s * (21.55 - 0.5 * i), -11.4, 0.5, 3.2, (i + 1) * 0.2, -s);
  // Low archways between both lateral entrances and the nave.
  put("chapel", s * 7, -23.95, 0.68, 7.1, 8);
  put("chapel", s * 7, -15.95, 0.68, 4.1, 8);
  put("chapel", s * 7, -19.2, 0.68, 2.4, 4.9, 3.1);
  put("chapel", s * 4.5, -14, 5, 0.68, 8);
  put("chapel", s * 4.5, -27.5, 5, 0.68, 8);
  for (const z of [-16, -23.2, -25.35]) {
    put("pew", s * 3.65, z, 3.7, 0.78, 1.1);
    put("column", s * 5.85, z, 0.7, 0.7, 6.8);
  }
  put("stone", s * 5, -9.5, 2, 4.5, 2.45);
  // Open arcade beneath the clock chamber.
  put("tower", 0, s < 0 ? 4.9 : 10.3, 5.2, 1.45, 3.6);
  put("tower", s * 2.25, 6.2, 0.7, 1.4, 3.6);
  // Sea road.
  // Walk straight through the signed marina gate. The crates beyond it
  // keep the opening from becoming a long sightline into the spawn lane.
  for (const jamb of [-1, 1])
    put("cafe", s * 26 + jamb * 2.8, 21, 2.4, 1, 3);
  put("cafe", s * 26, 21, 8, 1, 1.6, 3);
  put("parasol", s * 19, 22.5, 2, 2, 1);
  put("boatbox", s * 26, 27, 4, 3, 2.2);
  put("crate", s * 5, 19, 2.1, 2.1, 1.28);
  put("planter", s * 5, 25, 4, 1.45, 1);
  put("bollard", s < 0 ? -17.35 : 15, 30, 1.6, 1.6, 1.55);
}
put("chapel", 0, -14, 4, 0.68, 4.65, 3.35);
put("chapel", 0, -27.5, 4, 0.68, 4.9, 3.1);
put("roof", 0, -20.75, 14.9, 14.3, 0.4, 8);
put("fountain", -4.8, 4.85, 3.7, 3.7, 1.19);
put("column", -4.8, 4.85, 0.67, 0.67, 2.8);
put("deck", 0, 7.6, 5.2, 3.95, 0.35, 3.25);
put("tower", 0, 5.55, 5.2, 2.75, 9.4, 3.6);
put("rail", 0, 10.84, 5.2, 0.32, 1, 3.6);
for (let i = 0; i < 18; i++)
  tread(-11.35 + i * 0.5, 8.4, 0.5, 2.45, (i + 1) * 0.2, 1);
// A: the council hall and the inn share an arcade, not a solid footprint.
for (const side of [-1, 1]) {
  const x = 30 * side,
    kind = side < 0 ? "civic" : "inn";
  put(kind, x, -31.65, 9, 0.5, 7);
  put(kind, x + 4.25 * side, -27, 0.5, 9.2, 7);
  // Side passage opening onto the chapel alley.
  put(kind, x - 4.25 * side, -29.6, 0.5, 4.4, 7);
  put(kind, x - 4.25 * side, -23.45, 0.5, 2.9, 7);
  put(kind, x - 4.25 * side, -26.15, 0.5, 2.5, 4, 3);
  for (const j of [-1, 1]) {
    put(kind, x + j * 3.1, -22.25, 2.8, 0.5, 3.6);
    put("column", x + j * 3.85, -20, 0.49, 0.49, 3.6);
  }
  put(kind, x, -22.25, 3.4, 0.5, 0.6, 3);
  put("roof", x, -26.9, 9.4, 10.4, 0.28, 7);
}
put("civic", -30, -22.25, 9, 0.5, 3.4, 3.6);
put("roof", -30, -20.9, 9.2, 2.6, 0.28, 3.55);
put("desk", -30, -28.25, 4.5, 1.35, 1.18);
put("cabinet", -33.45, -27, 1, 4, 2.65);
put("cabinet", -29, -30.95, 4, 0.8, 2.65);
put("desk", 32.9, -23.55, 2, 1, 1.15);
// Hotel beds behind the corridor, open sea-facing loggia and tiled terrace.
put("deck", 28.75, -23.95, 6.5, 9.1, 0.32, 3.28);
put("deck", 33.25, -22.2, 2.5, 5.6, 0.32, 3.28);
put("deck", 33, -30.25, 2, 2.5, 2);
put("rail", 31.93, -26.85, 0.14, 3.4, 0.88, 3.6);
put("rail", 30, -19.5, 9, 0.22, 1, 3.6);
// Stop flush with the side rail at x=32, clear of the upper flight.
put("rail", 29.475, -28.44, 5.05, 0.15, 0.88, 3.6);
for (const dx of [-3.05, 0, 3.05])
  put("inn", 30 + dx, -22.25, 0.6, 0.55, 3.4, 3.6);
put("inn", 30, -22.25, 9, 0.5, 0.68, 6.32);
put("inn", 30, -26.25, 0.3, 3.2, 3.4, 3.6);
put("bench", 28.45, -27.35, 1.45, 1.8, 0.62, 3.6);
put("inn", 30, -28.4, 9, 6.8, 2.9, 7.28);
for (let i = 0; i < 10; i++)
  tread(27.25 + 0.5 * i, -30.25, 0.5, 2.5, (i + 1) * 0.2, 1);
for (let i = 0; i < 8; i++)
  tread(33, -28.75 + 0.5 * i, 2, 0.5, 2 + (i + 1) * 0.2, 1);

// C: through-doors under the warehouse rafters and an open fish auction.
for (const s of [-1, 1]) {
  const kind = s < 0 ? "warehouse" : "fishery";
  const height = s < 0 ? 5.6 : 3.8;
  const x = 37 * s;
  for (const dx of [-3.45, 3.45]) put(kind, x + dx, 23.75, 3.1, 0.5, height);
  put(kind, x, 23.75, 3.8, 0.5, height - 3, 3);
  put(kind, x, 30.3, 10, 0.4, height);
  put(kind, s * 41.65, 27, 0.5, 6.6, height);
  for (const z of [24.55, 29.35]) put(kind, s * 32.2, z, 0.4, 2, height);
  put(kind, s * 32.2, 27, 0.4, 2.95, height - 3, 3);
  put("roof", x, 27, 10.2, 7.4, 0.25, height);
  if (s < 0) {
    put("cargo", -39.9, 27.7, 2.7, 3.5, 2.25);
    put("cargo", -34.8, 28.9, 2.9, 1.9, 1.25);
    put("cargo", -34.1, 24.8, 1.8, 1.3, 1.62);
  } else {
    put("icebox", 39.7, 27.55, 1.6, 4, 1.05);
    put("icebox", 35, 29.15, 4, 1.6, 1.05);
  }
}
// A moored working boat sits flush with a timber jetty. Only offshore
// boats bob: do not animate a deck out from under the players.
put("deck", -11, 29.55, 10, 4.5, 0.23, -0.05);
put("wheelhouse", -11, 30, 3.4, 2.3, 2.38, 0.18);
put("rail", -11, 31.66, 10, 0.22, 0.75, 0.18);
put("cargo", -14.9, 30.45, 1.55, 1.4, 1.13, 0.18);
put("barrel", -7, 30.45, 1.52, 1.4, 1.25, 0.18);
// The dogleg between the racks breaks the long basement sightline.
put("vintner", -4.65, 13.95, 1.65, 3.8, 2.58, -3.2);
put("vintner", 2.35, 16.25, 1.65, 3.45, 2.58, -3.2);
put("vintner", -11.5, 17.35, 2.2, 1.2, 2.58, -3.2);
// East access to the belfry. Bridge clears the cellar stair below.
put("deck", 7.9, 8.32, 10.6, 2.64, 0.32, 3.28);
put("rail", 6.62, 7.07, 8, 0.14, 0.86, 3.6);
put("rail", 7.9, 9.57, 10.6, 0.14, 0.86, 3.6);
put("deck", 11.86, 6.195, 2.68, 1.67, 0.32, 3.28);
// Return the parapet around the exposed landing, preserving the left turn.
put("rail", 10.59, 6.215, 0.14, 1.71, 0.86, 3.6);
put("rail", 11.93, 5.43, 2.54, 0.14, 0.86, 3.6);
for (let i = 0; i < 18; i++)
  tread(21.95 - i * 0.5, 6.45, 0.5, 1.9, (i + 1) * 0.2, -1);
put("deck", 16.6, 11, 7, 6.32, 0.32, 3.28);
put("rail", 16.6, 14, 6.85, 0.22, 0.94, 3.6);
put("rail", 19.95, 11, 0.2, 6, 0.94, 3.6);
put("rail", 16.6, 7.93, 6.7, 0.18, 0.94, 3.6);
put("rail", 13.25, 12, 0.2, 4, 0.94, 3.6);
put("parasol", 17.4, 11.55, 2, 2, 1, 3.6);
// The terrace can overhang the cellar, but its ground-floor walls and
// counter must stay on the street slab (z <= 12), clear of the east stairs.
put("bar", 18.95, 9.875, 1.1, 3.25, 1.26);
put("cafe", 17.5, 8, 4.5, 0.5, 3.28);
put("cafe", 19.7, 10, 0.5, 4, 3.28);
put("cafe", 14, 13.7, 1.4, 0.5, 3.28);
put("cafe", 18.5, 11.75, 2.4, 0.5, 3.28);
put("pulpit", 4.65, -20.94, 1.4, 0.9, 1.24);
put("scooter", -23.9, 7.78, 0.78, 1.46, 1.08);
put("scooter", 23.92, -11, 0.76, 1.66, 1.08);
put("scooter", -8.6, -25.31, 1.63, 0.76, 1.08);
put("cart", -14.5, 20.3, 3, 1.6, 1.45);
put("cart", 8.3, 16.5, 3.1, 1.6, 1.45);
put("stall", -15, 9.8, 3, 1.4, 1.1);
// Stepped footprint matches the octagonal lighthouse at eye level.
put("lighthouse", 11, 26, 5.3, 5.3, 9);
put("lighthouse", 11, 26, 3.3, 6.3, 7);
put("lighthouse", 11, 26, 6.3, 3.3, 7);
put("boatbox", -12, 24, 4, 2.6, 2.3);
put("truck", 22, 25, 2.25, 4.6, 2.48);
put("truck", -31, -17, 2.25, 4.6, 2.48);
put("planter", -10, -21, 1.45, 3.5, 1.1);
put("planter", 10, -17.5, 1.45, 3.5, 1.1);
