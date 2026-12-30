import { box, group } from "./models";
import {
  chalk,
  stone,
  sand,
  rose,
  clay,
  tile,
  ocean,
  teal,
  ink,
  glass,
  wood,
  oak,
  green,
  brass,
  wine,
  pi,
  canvas,
  face,
  tube,
  rock,
  awning,
  windowBay,
  roof,
} from "./portCraft";

// Two painted back walls use a few planes instead of modelling every tile,
// window pane and letter. They sit inside solid walls, away from both exits.
function waterfrontInteriors(o, detail) {
  const tiles = canvas(768, 384, (c) => {
    c.fillStyle = "#416774";
    c.fillRect(0, 0, 768, 384);
    for (let j = 0; j < 12; j++) {
      for (let i = 0; i < 24; i++) {
        const colors = j === 1 || j === 8 ? ["#17737d", "#206571"] :
          j < 8 ? ["#bbd5cf", "#accdc9", "#c2d9d0"] : ["#25576b", "#296775"];
        c.fillStyle = colors[(i * 13 + j * 37 + i * j) % colors.length];
        c.fillRect(i * 32, j * 32, 30, 30);
        c.fillStyle = "#ffffff44";
        c.fillRect(i * 32, j * 32, 30, 2);
      }
    }
    const shade = c.createLinearGradient(0, 0, 0, 384);
    shade.addColorStop(0, "#12354195");
    shade.addColorStop(0.48, "#10243311");
    shade.addColorStop(1, "#04193288");
    c.fillStyle = shade;
    c.fillRect(0, 0, 768, 384);
  });
  face(o, tiles, 41.38, 1.68, 27, 6.12, 3.36, -pi / 2);
  face(o, tiles, 36.87, 1.68, 30.08, 9.04, 3.36, pi);
  const catchSign = canvas(768, 208, (c) => {
    c.fillStyle = "#103f53";
    c.fillRect(0, 0, 768, 208);
    c.strokeStyle = "#edc274";
    c.lineWidth = 5;
    c.strokeRect(9, 9, 750, 190);
    c.fillStyle = "#f8e3b9";
    c.beginPath();
    c.moveTo(44, 59);
    c.lineTo(44, 150);
    c.quadraticCurveTo(157, 33, 236, 104);
    c.quadraticCurveTo(157, 174, 44, 59);
    c.fill();
    c.fillStyle = "#105061";
    c.beginPath(); c.arc(193, 99, 8, 0, 2 * pi); c.fill();
    c.fillStyle = "#fff2ce";
    c.font = "bold 60px Georgia";
    c.fillText("PESCHERIA", 268, 106, 443);
    c.font = "bold 25px Arial";
    c.fillStyle = "#ffbb72";
    c.fillText("PORTO  SOLE     /     DAL  1962", 273, 153);
  });
  face(o, catchSign, 41.32, 2.31, 27.36, 3.62, 0.98, -pi / 2);
  for (const x of [34.5, 37.6, 39.9]) {
    tube(o, ink, x, 2.96, 27, 0.04, 0.8);
    tube(o, ocean, x, 2.58, 27, 0.64, 0.29, 0.64, 0.19);
    tube(o, 0xffe6af, x, 2.425, 27, 0.5, 0.045, 0.5, 1, 8, true);
  }
  const price = canvas(512, 224, (c) => {
    c.fillStyle = "#805039";
    c.fillRect(0, 0, 512, 224);
    c.fillStyle = "#153f40";
    c.fillRect(9, 9, 494, 206);
    c.font = "italic bold 36px Georgia";
    c.fillStyle = "#f5dea4";
    c.fillText("Mercato del giorno", 42, 60);
    c.font = "26px monospace";
    c.fillStyle = "#ccf4e3";
    ["Sardine ........  5.50", "Orata ..........  9.80", "Gamberi ........ 12.00"].forEach((v, i) =>
      c.fillText(v, 43, 105 + i * 40));
  });
  face(o, price, 35, 2.14, 30.02, 2.92, 1.28, pi);
  for (const [x,z,a] of [[35,28.33,pi],[38.88,27.55,-pi/2]]) {
    const f = group(o, x, 0, z);
    f.rotation.y = a;
    box(f, chalk, 0, 0.99, 0, 4.05, 0.1, 0.08);
    box(f, ocean, 0, 0.17, 0, 4, 0.28, 0.06);
    for (const j of [-1,0,1]) box(f, sand, j * 1.32, 0.76, 0, 0.65, 0.16, 0.06);
  }
  // Sunset through frosted panes over the closed loading doors.
  const glassWall = canvas(768, 256, (c) => {
    const sun = c.createLinearGradient(0, 0, 0, 256);
    sun.addColorStop(0, "#769aac"); sun.addColorStop(0.62, "#e5ad78");
    sun.addColorStop(1, "#ffdd91");
    c.fillStyle = sun; c.fillRect(0,0,768,256);
    c.fillStyle = "#493832";
    for (let x = 0; x <= 768; x += 96) c.fillRect(x - 4,0,8,256);
    for (const y of [0,128,252]) c.fillRect(0,y,768,7);
    c.fillStyle = "#fff8df30";
    for (const x of [89,455]) {
      c.beginPath(); c.moveTo(x,0); c.lineTo(x+102,0);
      c.lineTo(x+32,256); c.lineTo(x-70,256); c.fill();
    }
  });
  face(o, glassWall, -41.37, 3.86, 27, 5.56, 1.78, pi/2);
  for (const y of [2.91,4.81]) box(o, oak, -41.35,y,27,0.2,0.14,6.1);
  for (const z of [24.19,27,29.81]) box(o,wood,-41.31,3.86,z,0.17,1.92,0.14);
  for (const x of [-39.35,-37.15,-34.95]) {
    box(o, wood,x,3.93,30.02,0.17,2.96,0.14);
    box(o, oak,x-0.95,3.93,30.01,0.14,3.18,0.12).rotation.z = 0.62;
  }
  for(const x of [-38.25,-35.5]){
    tube(o, ink, x,4.52,27,0.045,1.03);
    tube(o, ink, x,3.96,27,0.9,0.37,0.9,0.32);
    tube(o, 0xffdc91, x,3.75,27,0.7,0.08,0.7,1,8,true);
  }
  const stamp=canvas(512,192,(c)=>{
    c.fillStyle="#66362a"; c.fillRect(0,0,512,192);
    c.fillStyle="#ffdd9e"; c.font="900 106px Arial";
    c.fillText("C–07",43,119);
    c.font="bold 26px Arial"; c.fillText("PORTO  SOLE    /    CARGO",44,160);
    for(let i=0;i<3;i++) c.fillRect(359+i*33,44,19,73);
  });
  // Mount the stencil and bands on the exposed side of the tall cargo case.
  face(o, stamp, -38.525, 1.25, 27.7, 1.92, 0.72, pi / 2);
  for (const z of [26.18, 29.22]) {
    box(detail, brass, -38.54, 1.125, z, 0.06, 2.25, 0.078);
    box(detail, brass, -39.9, 2.26, z, 2.7, 0.04, 0.078);
  }
}

// Architecture is layered on top of the solid walls defined in shared/sunset.
export function neighbourhood(o, detail, sign) {
  // Municipal loggia. The columns sit on the existing collision footprints.
  for (const x of [-33.85, -26.15]) {
    for (const y of [0.18, 3.34]) box(o, sand, x, y, -20, 0.82, 0.32, 0.78);
    tube(o, chalk, x, 1.78, -20, 0.62, 2.98, 0.62, 0.82, 10);
    for (let i = 0; i < 4; i++) tube(o, stone, x, 3.08 + i * 0.092, -20, 0.56 + i * 0.086, 0.082);
  }
  roof(o, -30, 7.31, -26.9, 10.84, 9.59, 0.43, true);
  roof(o, -30, 3.91, -20.9, 9.58, 3.03, 0.29);
  for (const y of [4.02, 6.76, 7.12]) box(o, stone, -30, y, -22, 9.34, 0.19, 0.32);
  // Leave the front doorway clear even at ground level.
  for (const s of [-1, 1]) {
    box(o, stone, -30 + s * 3.01, 0.37, -21.96, 2.6, 0.74, 0.18);
    windowBay(o, detail, -30 + s * 2.94, 5.48, -21.97, 0, ocean);
    for (let i = 0; i < 9; i++)
      box(detail, sand, -30 + s * 4.22, 0.34 + i * 0.74, -21.95, i % 2 ? 0.51 : 0.72, 0.68, 0.22);
    box(o, wood, -30 + s * 1.95, 1.57, -21.94, 0.28, 3.15, 0.2);
    box(o, wood, -30 + s * 2.6, 1.57, -21.85, 1.25, 3.1, 0.12);
    for (let j = 0; j < 3; j++) box(o, oak, -30 + s * 2.6, 0.59 + j, -21.77, 1.07, 0.82, 0.09);
    for (const x of [-30, 30]) {
      box(o, stone, x + s * 3.83, 3.42, -20, 0.74, 0.33, 0.75);
      box(o, stone, x + s * 3.83, 0.16, -20, 0.79, 0.32, 0.74);
    }
  }
  sign(o, "MUNICIPIO", -30, 5.47, -21.83, 3.5, 0.87, 0, "#ffdfa1", "#344758");
  tube(o, brass, -30, 8, -21.54, 1.24, 0.21, 1.24, 1, 12).rotation.x = pi / 2;
  rock(o, teal, -30, 8, -21.36, 0.76, 0.84, 0.31);
  box(o, oak, -30, 1.18, -28.25, 4.7, 0.16, 1.5);
  for (let i = 0; i < 6; i++)
    box(detail, cedarTone(i), -31.8 + i * 0.71, 0.58, -27.53, 0.62, 0.89, 0.084);
  for (const [x, z, w, a] of [
    [-29, -30.51, 3.86, 0],
    [-32.91, -27, 3.8, pi / 2],
  ]) {
    const shelves = group(o, x, 0, z);
    shelves.rotation.y = a;
    for (let j = 0; j < 3; j++) {
      box(shelves, oak, 0, 0.61 + j * 0.72, 0, w, 0.071, 0.17);
      for (let i = 0; i < 11; i++)
        box(
          shelves,
          [teal, wine, stone][(i + j) % 3],
          (i - 5) * 0.32,
          0.94 + j * 0.72,
          0,
          0.26,
          0.59,
          0.13,
        );
    }
  }
  // Ribbed council ceiling, town crest and a writing lamp over the archives.
  for (let i = 0; i < 5; i++) box(o, oak, -30, 6.78, -23.13 - i * 1.89, 8.2, 0.37, 0.23);
  for (let i = 0; i < 3; i++)
    box(o, [oak, brass, wood][i], -30, 3.37 + i * 0.13, -31.32, 8, 0.12, 0.21);
  for (const s of [-1, 1]) {
    box(o, wood, -30 + s * 2.79, 4.98, -31.27, 0.16, 2.97, 0.24);
    box(o, wine, -30 + s * 2.79, 4.93, -31.16, 1.25, 2.65, 0.08);
    box(o, brass, -30 + s * 2.79, 3.79, -31.1, 1.26, 0.083, 0.05);
  }
  for (const [color, size, z] of [
    [brass, 2.44, -31.32],
    [teal, 2.26, -31.21],
    [brass, 0.74, -31.1],
  ])
    tube(o, color, -30, 4.97, z, size, 0.16, size, 1, 24).rotation.x = pi / 2;
  for (let i = 0; i < 12; i++) {
    const a = (i * pi) / 6;
    box(
      o,
      brass,
      -30 + 0.71 * Math.sin(a),
      4.97 + 0.71 * Math.cos(a),
      -31.08,
      0.097,
      0.49,
      0.08,
    ).rotation.z = -a;
  }
  tube(o, brass, -31.55, 1.31, -28.16, 0.45, 0.086);
  tube(o, brass, -31.55, 1.55, -28.16, 0.055, 0.5);
  tube(o, green, -31.55, 1.81, -28.16, 0.63, 0.22, 0.4, 0.52);
  box(o, ivoryTone, -29.83, 1.288, -28.09, 0.64, 0.056, 0.71).rotation.y = 0.18;
  for (const x of [-30, 30]) {
    const cloth = x < 0 ? wine : teal;
    box(o, cloth, x, 0.018, -24.56, 2.84, 0.019, 4.05);
    for (const j of [-1, 1]) {
      box(o, sand, x + j * 1.27, 0.033, -24.56, 0.066, 0.018, 3.94);
      box(o, sand, x, 0.033, -24.56 + j * 1.87, 2.67, 0.018, 0.079);
    }
    box(o, brass, x, 0.034, -24.56, 0.93, 0.021, 0.93).rotation.y = pi / 4;
    box(o, cloth, x, 0.049, -24.56, 0.69, 0.021, 0.69).rotation.y = pi / 4;
    const ceiling = x < 0 ? 7 : 3.28;
    tube(o, ink, x, (ceiling + 2.99) / 2, -24.51, 0.045, ceiling - 2.99);
    tube(o, brass, x, 2.98, -24.51, 0.74, 0.21, 0.74, 0.39);
    tube(o, 0xffe5ac, x, 2.81, -24.51, 0.52, 0.17, 0.52, 0.97, 8, true);
  }
  // Hotel with a stepped roof silhouette, third-storey dormers and an open gallery.
  roof(o, 30, 10.22, -28.4, 9.6, 7.3, 0.31);
  box(o, chalk, 30, 7.27, -24.94, 9.3, 0.24, 0.4);
  for (let i = -1; i <= 1; i++) windowBay(o, detail, 30 + i * 2.85, 8.66, -24.96, 0, teal, i !== 0);
  awning(o, 30, 6.66, -21.37, 9.25, teal);
  sign(o, "HOTEL    •    RIVA", 30, 3.45, -19.27, 5.4, 0.69, 0, "#ffe9ab", "#1d555a");
  for (const x of [26.19, 33.81]) {
    box(o, stone, x, 1.75, -20, 0.64, 3.5, 0.58);
    tube(o, brass, x, 5.36, -19.71, 0.072, 3.64);
  }
  for (const i of [-1, 1]) {
    box(o, teal, 30 + i * 2.99, 1.38, -21.91, 1.46, 2.34, 0.12);
    box(o, 0xffd882, 30 + i * 2.99, 1.65, -21.83, 1.06, 1.26, 0.05, true);
    box(o, wood, 30 + i * 2.99, 1.65, -21.77, 0.08, 1.32, 0.1);
  }
  // Brass key pigeonholes and a bell along the reception wall.
  box(o, teal, 32.93, 1.9, -22.55, 1.95, 1.34, 0.11);
  for (let i = 0; i < 3; i++) {
    box(o, oak, 32.93, 1.44 + 0.37 * i, -22.65, 1.98, 0.058, 0.15);
    for (let j = 0; j < 5; j++) {
      const x = 32.19 + j * 0.37;
      box(detail, wood, x, 1.61 + 0.37 * i, -22.67, 0.046, 0.32, 0.13);
      if ((i + j) % 3 !== 0) box(o, brass, x + 0.14, 1.63 + 0.37 * i, -22.76, 0.078, 0.165, 0.08);
    }
  }
  box(o, oak, 32.9, 1.17, -23.55, 2.22, 0.14, 1.23);
  tube(o, ink, 32.45, 1.28, -23.59, 0.35, 0.08);
  tube(o, brass, 32.45, 1.36, -23.59, 0.31, 0.14, 0.31, 0.47);
  sign(o, "RIVA   /   01", 32.91, 0.76, -24.108, 1.63, 0.39, pi, "#fbeec7", "#225758");
  // Blue glazed tile inset in the outside stair stringer.
  for (let i = 0; i < 7; i++) {
    box(o, ocean, 31.993, 1.2, -28.72 + i * 0.51, 0.031, 0.38, 0.38).rotation.x = pi / 4;
    box(o, sand, 31.968, 1.2, -28.72 + i * 0.51, 0.033, 0.2, 0.2).rotation.x = pi / 4;
  }
  box(o, ivoryTone, 28.45, 4.24, -27.35, 1.39, 0.12, 1.74);
  box(o, teal, 28.45, 4.32, -26.89, 1.39, 0.06, 0.76);
  box(o, chalk, 28.45, 4.38, -27.91, 1.08, 0.18, 0.46);
  for (let i = 0; i < 15; i++) box(detail, ink, 26 + i * 0.57, 4.11, -19.32, 0.046, 0.65, 0.048);
  box(o, brass, 30, 4.47, -19.32, 8.39, 0.056, 0.075);
  waterfrontInteriors(o, detail);
  // Maritime warehouses: hoist and a shallow fish-market canopy.
  for (const s of [-1, 1]) {
    const x = s * 37,
      h = s < 0 ? 5.6 : 3.8;
    roof(o, x, h + 0.26, 27, 8.14, 10.77, s < 0 ? 0.41 : 0.28, true);
    box(o, sand, x, h - 0.12, 23.37, 10.43, 0.24, 0.27);
    sign(
      o,
      s < 0 ? "C   /   MAGAZZINO" : "PESCHERIA",
      x,
      s < 0 ? 4.36 : 3.44,
      23.39,
      5.29,
      s < 0 ? 0.94 : 0.63,
      pi,
      "#fff0c6",
      s < 0 ? "#82422c" : "#245865",
    );
    for (const j of [-1, 1]) {
      const xx = x + j * 3.36;
      if (s < 0) {
        for (let i = 0; i < 10; i++)
          box(o, cedarTone(i), xx - 1.32 + i * 0.295, 1.54, 23.46, 0.284, 3.08, 0.16);
        box(o, wood, xx, 1.5, 23.33, 3.83, 0.2, 0.15).rotation.z = j * 0.76;
        box(o, ink, xx, 3.09, 23.36, 3.1, 0.13, 0.17);
      } else {
        box(o, teal, xx, 1.62, 23.44, 2.34, 1.86, 0.08);
        for (let i = -2; i <= 2; i++)
          box(o, ivoryTone, xx + i * 0.43, 1.56, 23.37, 0.043, 1.78, 0.065);
      }
      box(o, wood, x, h - 0.34, 27 + j * 1.9, 9.5, 0.26, 0.28);
    }
    for (let i = 0; i < 3; i++)
      box(o, s < 0 ? wood : teal, x, h - 0.74, 25 + i * 2, 9.7, 0.11, 0.15);
  }
  awning(o, 37, 3.04, 22.67, 10, teal, -1);
  box(o, ironTone, -37, 5.27, 23, 0.21, 0.28, 3);
  tube(o, ironTone, -37, 4.47, 21.62, 0.034, 1.55);
  tube(o, brass, -37, 3.61, 21.62, 0.29, 0.31);
  for (let i = 0; i < 6; i++) box(o, oak, -37 + i * 0.54, 1.48, 29.99, 0.45, 2.93, 0.38);
  // Working deck, pilot windows, rail and fenders.
  for (let i = 0; i < 25; i++)
    box(o, cedarTone(i), -15.8 + 0.4 * i, 0.177, 29.55, 0.38, 0.025, 4.47);
  for (const s of [-1, 1]) {
    box(o, ocean, -11, 0.65, 30 + s * 1.16, 3.47, 0.45, 0.075);
    box(o, glass, -11, 1.95, 30 + s * 1.17, 3.38, 0.84, 0.082);
    for (let i = -2; i <= 2; i++)
      box(o, ivoryTone, -11 + i * 0.8, 1.95, 30 + s * 1.22, 0.081, 0.91, 0.071);
    box(o, teal, -11 + s * 1.72, 1.34, 30, 0.085, 2.28, 1.19);
  }
  box(o, clay, -11, 2.61, 30, 3.91, 0.22, 2.81);
  box(o, ink, -11, 3.1, 30, 0.66, 0.84, 0.65);
  box(o, ivoryTone, -11, 3.34, 30, 0.72, 0.16, 0.68);
  tube(o, wood, -12.48, 3.73, 30, 0.098, 2.1);
  box(o, wine, -12.03, 4.44, 30, 0.88, 0.55, 0.045);
  for (let i = 0; i < 15; i++) box(o, oak, -11, 0.021, 25.77 + i * 0.1, 10, 0.022, 0.088);
  // Narrow caulking and a brass edge distinguish the step onto the ferry.
  for (const z of [27.41, 31.43]) {
    box(o, wood, -11, 0.197, z, 10, 0.032, 0.19);
    box(o, brass, -11, 0.218, z, 9.85, 0.015, 0.035);
  }
  // Turn marker faces players coming up the eastern steps.
  box(o, teal, 10.677, 4.03, 6.3, 0.045, 0.61, 1.32);
  for (const z of [6.03, 6.49])
    for (const s of [-1, 1])
      box(o, chalk, 10.71, 4.03 + s * 0.107, z, 0.028, 0.095, 0.37).rotation.x = s * 0.73;
  box(o, ink, 10.59, 4.54, 6.215, 0.18, 0.07, 1.73);
  box(o, ink, 11.93, 4.54, 5.43, 2.54, 0.07, 0.18);
  // Restaurant, rooftop pergola and a wrought-iron parapet on the crossing.
  awning(o, 16.6, 2.87, 14.46, 7, wine);
  sign(o, "CAFFÈ   MARE", 16.6, 3.32, 14.12, 5.86, 0.51, 0, "#ffedce", "#883025");
  for (const x of [13.44, 19.84])
    for (const z of [8.24, 13.92]) box(o, wood, x, 5.19, z, 0.132, 3.24, 0.132);
  for (const x of [13.44, 19.84]) box(o, wood, x, 6.81, 11.06, 0.24, 0.23, 6.2);
  for (let i = 0; i < 11; i++)
    box(o, i % 2 ? oak : wood, 16.64, 6.94, 8.1 + i * 0.58, 6.87, 0.18, 0.17);
  for (const z of [9.66, 6.98]) {
    const extent = z > 9 ? 10.58 : 7.94;
    box(o, ink, 2.6 + extent / 2, 4.49, z, extent, 0.068, 0.12);
    for (let i = 0; i < extent * 2; i++)
      box(detail, ink, 2.7 + i * 0.5, 4.11, z, 0.053, 0.73, 0.054);
  }
  box(o, oak, 18.96, 1.27, 9.875, 1.32, 0.134, 3.35);
  for (let i = 0; i < 4; i++) {
    box(o, wood, 19.36, 1.83 + i * 0.38, 9.875, 0.49, 0.08, 3.1);
    for (let j = 0; j < 10; j++)
      tube(detail, [green, wine, teal][j % 3], 19.32, 2 + i * 0.38, 8.525 + j * 0.3, 0.126, 0.254);
  }
  sign(o, "ESPRESSO    /    2.50", 17.49, 2.22, 8.29, 2.97, 0.62, 0, "#eff4da", "#243b39");
}
const ivoryTone = 0xffeed3,
  ironTone = 0x354456;
const cedarTone = (i: number) => [0xbd8258, 0xa96542, 0x9c5d3b, 0xb36e4e][i % 4];

// Street-facing businesses are recessed into the two playable apartment blocks.
export function stores(o, detail, sign) {
  for (const s of [-1, 1]) {
    const west = s < 0,
      x = 17 * s,
      paint = west ? wine : teal;
    const facade = west ? 0xe6a074 : 0xe8c474;
    box(o, facade, x, 3.57, -4.71, 13.19, 0.48, 0.26);
    awning(o, x, 3.21, -3.97, 12.52, paint);
    sign(
      o,
      west ? "FORNO    •    PANETTERIA" : "FIORI    DI    SOLE",
      x,
      3.91,
      -4.44,
      6.36,
      0.66,
      0,
      "#ffedc0",
      west ? "#743a30" : "#20545b",
    );
    // Open doors flank a display bay rather than dark opaque walls.
    box(o, wood, s * 18.1, 1.54, -4.72, 3.48, 2.53, 0.2);
    box(o, west ? 0xf6a95e : 0x4b8782, s * 18.1, 1.53, -4.59, 3.12, 2.13, 0.1, true);
    for (const j of [-1, 0, 1]) {
      const u = s * (18.1 + j * 0.96);
      box(o, wood, u, 0.91, -4.46, 0.95, 0.12, 0.42);
      box(o, wood, u, 1.63, -4.46, 0.95, 0.12, 0.42);
      for (let k = 0; k < 2; k++) {
        const y = 1.07 + k * 0.72;
        if (west) {
          for (let n = 0; n < 3; n++)
            rock(detail, n === 0 ? oak : brass, u - 0.26 + n * 0.26, y, -4.38, 0.36, 0.32, 0.31);
        } else {
          tube(o, clay, u, y, -4.39, 0.29, 0.29, 0.28, 1.28);
          for (let n = 0; n < 4; n++)
            rock(
              detail,
              [green, rose, 0xe34464, 0xf9bf36][n],
              u + Math.sin(n * 2) * 0.16,
              y + 0.23 + 0.06 * n,
              -4.38,
              0.28,
              0.27,
              0.32,
            );
        }
      }
    }
    for (let i = -1; i <= 1; i++)
      box(o, chalk, s * 18.1 + i * 1.52, 1.54, -4.37, 0.085, 2.23, 0.085);
    for (let i = 0; i < 3; i++) {
      box(o, wood, x, 2.66, -6.32 - i * 1.21, 12.4, 0.18, 0.18);
      tube(o, ink, x, 2.47, -6.32 - i * 1.21, 0.04, 0.4);
      tube(o, 0xffdb84, x, 2.26, -6.32 - i * 1.21, 0.45, 0.23, 0.45, 0.28, 8, true);
    }
    for (let j = 0; j < 12; j++)
      box(detail, cedarTone(j), x, 3.604, -9.29 + j * 0.347, 12.48, 0.022, 0.33);
    for (let j = -2; j <= 2; j++) {
      box(o, wood, x + j * 2.4, 6.81, -9.12, 0.17, 0.23, 7.68);
    }
    // Drapes and mosaic skirtings stop at the actual window edges.
    for (const dx of [-5.54, 0, 5.54]) {
      for (const j of [-1, 1])
        box(o, paint, s * (17 + dx) + j * 0.56, 5.24, -5.31, 0.25, 2.85, 0.22);
      box(o, wood, s * (17 + dx), 3.81, -5.31, 1.8, 0.38, 0.15);
    }
    for (const j of [-1, 1]) {
      const u = s * (17 + j * 3.3);
      box(o, ink, u, 5.17, -13.015, 2.25, 1.57, 0.135);
      box(o, j < 0 ? teal : clay, u, 5.17, -12.936, 2.04, 1.36, 0.052);
      tube(o, lemonTone, u + 0.42, 5.35, -12.88, 0.57, 0.06).rotation.x = pi / 2;
      box(o, ocean, u, 4.81, -12.86, 2.05, 0.48, 0.12);
    }
    // Washing, small balconies and roof-level water pipes identify each lane.
    const line = group(detail, x, 7.84, -5.37);
    for (let i = 0; i < 9; i++) {
      const y = 0.026 * (i - 4) ** 2;
      box(line, ink, (i - 4) * 1.32, y, 0, 1.38, 0.038, 0.045).rotation.z = 0.039 * (i - 4);
      if (i % 3 !== 2)
        box(
          line,
          [chalk, teal, wine, brass][(i + 1) % 4],
          (i - 4) * 1.32,
          y - 0.39,
          0,
          0.78,
          0.78,
          0.048,
        ).rotation.z = 0.039 * (i - 4);
    }
    for (const dx of [-5.9, 5.9]) tube(o, wood, x + dx, 7.33, -5.37, 0.081, 2.1);
    for (let i = 0; i < 6; i++) {
      box(o, wood, s * 12, 1.22, -12.65 + i * 0.156, 1.78, 0.082, 0.073);
      if (!west)
        rock(
          detail,
          [green, 0xf098aa, 0xeec244][i % 3],
          s * 12 + Math.sin(i) * 0.54,
          1.41,
          -12.65 + i * 0.156,
          0.52,
          0.58,
          0.49,
        );
    }
    // Gilded ends, a lectern and candle holders in the chapel.
    for (const z of [-16, -23.2, -25.35]) {
      for (const dx of [-1.78, 1.78]) {
        box(o, oak, s * 3.65 + dx, 0.59, z, 0.13, 1.13, 0.82);
        tube(o, brass, s * 3.65 + dx, 1.18, z + 0.28, 0.099, 0.16);
      }
      box(o, brass, s * 3.65, 1.11, z + 0.32, 3.66, 0.062, 0.16);
    }
    for (let j = 0; j < 5; j++) {
      const x = s * (2.5 + j * 0.47);
      tube(o, brass, x, 0.32, -26.94, 0.14, 0.64);
      tube(o, ivoryTone, x, 0.81, -26.94, 0.098, 0.38);
      rock(o, 0xffbd54, x, 1.07, -26.94, 0.099, 0.21, 0.096);
    }
    box(o, wood, 2.29 * s, 1.61, -13.51, 0.48, 3.13, 0.17);
    for (let i = 0; i < 3; i++) box(o, brass, 2.29 * s, 0.41 + 1.09 * i, -13.39, 0.5, 0.084, 0.11);
  }
  box(o, brass, 4.65, 1.25, -20.94, 1.59, 0.12, 1.07);
  box(o, wine, 4.65, 0.69, -20.456, 0.64, 0.93, 0.076);
  // Vault ribs between the recessed cellar lights.
  for (let i = 0; i < 21; i++) {
    box(o, i % 2 ? 0xa67655 : 0xb98662, -15.23 + i * 1.52, -3.2, 15, 1.48, 0.038, 5.99);
  }
  for (const x of [-14, -9, -2, 6, 12, 15]) {
    for (let i = 0; i < 16; i++) {
      const t = ((i + 0.5) * pi) / 16;
      const length = (Math.hypot(2.92 * Math.sin(t), 0.74 * Math.cos(t)) * pi) / 16;
      const angle = Math.atan2(-2.92 * Math.sin(t), 0.74 * Math.cos(t));
      box(
        o,
        i % 2 ? 0x96624c : 0xcf9775,
        x,
        -1.18 + 0.74 * Math.sin(t),
        15 + 2.92 * Math.cos(t),
        0.32,
        length + 0.018,
        0.18,
      ).rotation.x = angle;
    }
  }
  for (const x of [-13, -8, -3, 2, 10, 14]) {
    for (const z of [12.34, 17.66]) {
      box(o, brass, x, -1.29, z, 0.31, 0.085, 0.46);
      box(o, ironTone, x, -1.77, z, 0.31, 0.085, 0.46);
    }
  }
}
const lemonTone = 0xffda85;
