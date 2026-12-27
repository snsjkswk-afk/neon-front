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
  if (z < -13)
    return Math.abs(x) < 8 ? "圣光教堂" : z < -23 ? "橄榄后巷" : "拱门街";
  if (z < -4 && Math.abs(x) > 11 && Math.abs(x) < 26)
    return (x < 0 ? "西街" : "东街") + (y > 2.6 ? "露台" : "民居");
  if (z > 18) return x > 8 ? "灯塔栈桥" : x < -8 ? "渔船码头" : "海岸长廊";
  if (z > 11)
    return x >= 13 && x < 20 && z < 14
      ? "滨海餐厅"
      : Math.abs(x) > 16
        ? "酒窖入口"
        : "酒窖石桥";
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
  put("barrel", s * 4, 13, 1.7, 1.5, 1.48, -3.2);
  put("barrel", s * 10, 17.1, 1.6, 1.6, 1.38, -3.2);
}
put("stone", 0, 18, 48, 0.1, 2.3, -3.2);
for (let i = 0; i < 16; i++) {
  for (const s of [-1, 1])
    put("step", s * (23.75 - 0.5 * i), 15, 0.5, 6, (16 - i) * 0.2, -3.2);
  put("step", 6, 4.25 + i * 0.5, 4, 0.5, (16 - i) * 0.2, -3.2);
}
for (const s of [-1, 1]) {
  put("rim", s * 42, 0, 0.45, 64, 3.5, -0.25);
  put("rim", 0, s * 32, 84, 0.45, s === 1 ? 0.82 : 3.4);
  // The main exit is open at street level. The two market kiosks
  // break the sightline between spawns further down the street.
  put("gate", s * 26.5, -0.65, 4, 15.3, 1.1, 4.2);
  put("planter", s * 39.6, s * 9.8, 3, 1.65, 1.12);
  put("villa", s * 38, -18, 8, 13, 8.4);
  put(s < 0 ? "honey" : "rose", s * 37, 17, 10, 12, 6.8);
  put("villa", s * 26.5, -10, 4, 3.4, 6.8);
  put("villa", s * 26.5, 9, 4, 4, 6.8);
  put("kiosk", s * 11, s * 1.25, 3.7, 3.9, 2.65);
  put("crate", s * 17, s * 2, 3, 2, 1.3);
  put("stall", s * 20, 4.45, 4.4, 1.55, 1.08);
  put("planter", s * 22, -19.5, 3.7, 1.9, 1.04);
  put("villa", s * 30, -27, 9, 10, 7.4);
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
    put("step", s * (21.55 - 0.5 * i), -11.4, 0.5, 3.2, (i + 1) * 0.2);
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
  if (s > 0) put("rail", s * 2.45, 7.6, 0.3, 4, 0.9, 3.6);
  // Sea road.
  put("cafe", s * 26, 21, 8, 1, 4.6);
  put("parasol", s * 19, 22.5, 2, 2, 1);
  put("villa", s * 37, 27, 10, 7, 5.2);
  put("boatbox", s * 26, 27, 4, 3, 2.2);
  put("crate", s * 5, 19, 2.1, 2.1, 1.28);
  put("planter", s * 5, 25, 4, 1.45, 1);
  put("bollard", s * 15, 30, 1.6, 1.6, 1.55);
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
  put("step", -11.35 + i * 0.5, 8.4, 0.5, 2.45, (i + 1) * 0.2);
put("cafe", 16.6, 8, 6.7, 0.5, 4.2);
put("cafe", 19.7, 11, 0.5, 6, 4.2);
put("cafe", 14, 13.7, 1.4, 0.5, 4.2);
put("cafe", 18.5, 13.7, 2.4, 0.5, 4.2);
put("roof", 16.6, 11, 7, 6.2, 0.33, 4.2);
put("bench", 17.9, 10, 2, 1.2, 1.25);
put("stall", -15, 9.8, 3, 1.4, 1.1);
// Stepped footprint matches the octagonal lighthouse at eye level.
put("lighthouse", 11, 26, 5.3, 5.3, 9);
put("lighthouse", 11, 26, 3.3, 6.3, 7);
put("lighthouse", 11, 26, 6.3, 3.3, 7);
put("boatbox", -12, 24, 4, 2.6, 2.3);
put("barrel", -7, 29, 2, 1.5, 1.45);
put("truck", 22, 25, 2.25, 4.6, 2.48);
put("truck", -31, -17, 2.25, 4.6, 2.48);
put("planter", -10, -21, 1.45, 3.5, 1.1);
put("planter", 10, -17.5, 1.45, 3.5, 1.1);
