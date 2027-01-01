import * as T from "three";
import { bake, box, forged, group } from "./modelParts.ts";

const rubber = 0x080f1b, suit = 0x162437, joint = 0x314157, alloy = 0x71889e;
const pearl = 0xe4f4fa, gold = 0xf69b35;
const side = [-1, 1] as const;
const pi = Math.PI;

// Each section is convex and clockwise seen from +Z. The front faces -Z,
// like the weapon. A narrow bevel catches light even at an oblique angle.
const shapes = {
  panel: [[-.5,.31],[-.33,.5],[.33,.5],[.5,.31],[.5,-.31],[.33,-.5],[-.33,-.5],[-.5,-.31]],
  shield: [[-.5,.26],[-.31,.5],[.31,.5],[.5,.26],[.35,-.34],[0,-.5],[-.35,-.34]],
  shin: [[-.5,.4],[0,.5],[.5,.4],[.31,-.4],[0,-.5],[-.31,-.4]],
  blade: [[-.5,.28],[.29,.5],[.5,.23],[.36,-.28],[-.29,-.5],[-.5,-.24]],
  wedge: [[-.5,.18],[.23,.5],[.5,.31],[.41,-.32],[-.28,-.5],[-.5,-.14]],
  fin: [[-.5,-.5],[.15,.5],[.5,.5],[.36,-.5]],
  disc: Array.from({ length: 10 }, (_, i) => [.5 * Math.sin(i * pi / 5), .5 * Math.cos(i * pi / 5)]),
};
type Shape = keyof typeof shapes;
const forms = new Map<string, T.BufferGeometry>();
function profile(kind: Shape, mirror: boolean, bevel: boolean) {
  const key = kind + (mirror ? "-" : "+") + (bevel ? "bevel" : "flat");
  const saved = forms.get(key);
  if (saved) return saved;
  const outline = shapes[kind];
  const vertices: number[] = [], indices: number[] = [];
  const n = outline.length;
  const rings = bevel ? [[.92, .5], [1, -.24], [.83, -.5]] : [[1, .5], [.9, -.5]];
  const front = (rings.length - 1) * n;
  for (const [scale, z] of rings) {
    for (let i = 0; i < n; i++) {
      const [x, y] = outline[mirror ? n - 1 - i : i];
      vertices.push((mirror ? -x : x) * scale, y * scale, z);
    }
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    for (let base = 0; base < front; base += n) {
      const a = base + i, b = base + j;
      indices.push(a, b, a + n, b, b + n, a + n);
    }
  }
  for (let i = 1; i < n - 1; i++) {
    indices.push(0, i + 1, i, front, front + i, front + i + 1);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  forms.set(key, geo);
  return geo;
}

export function plates(parent: T.Object3D, hero: boolean) {
  return (kind: Shape, color: number, x: number, y: number, z: number,
    w: number, h: number, d: number, mirror = false) => {
    const part = box(parent, color, x, y, z, w, h, d);
    part.geometry = profile(kind, mirror, hero || (w > .23 && h > .17));
    return part;
  };
}

export function palette(team: number, skin: number, hero: boolean) {
  const heavy = skin === 1, scout = skin === 2;
  const shell = (hero ? [0xe2edf1, 0xcd4027, 0x455780]
    : team ? [0xfe5834, 0xe1351f, 0xc82b3a] : [0xc1e5f2, 0x258bd2, 0x365994])[skin];
  const accent = hero ? [0x138dba, 0xff7724, 0x7167ce][skin]
    : team ? 0xff4523 : 0x129de2;
  const light = hero ? [0x34ecff, 0xffac3b, 0x87baff][skin]
    : team ? 0xff4425 : 0x26deff;
  return { shell, accent, light, heavy, scout, hero };
}
type Palette = ReturnType<typeof palette>;

function helmet(head: T.Group, colors: Palette) {
  const { shell, accent, light, heavy, scout, hero } = colors;
  const trim = plates(head, hero);
  forged("helmet", head, shell, 0, .046, .006, .434, .397, .439);
  forged("guard", head, suit, 0, -.059, -.043, .394, .283, .405);
  trim("shield", rubber, 0, -.088, -.196, .29, .23, .141);
  trim("shin", joint, 0, -.123, -.248, .15, .163, .071);
  trim("shield", rubber, 0, -.126, -.286, .095, .102, .017);
  for (let j = 0; j < 3; j++)
    box(head, alloy, 0, -.153 + j * .026, -.298, .052 + j * .011, .007, .007);

  // Two swept visor panes, with a dark gasket, coloured optics and a thin
  // specular edge. Keep the light strips seated on the angled glass.
  for (const s of side) {
    const slope = scout ? .26 : heavy ? .045 : .15;
    const angle = -s * .26;
    const lens = (color: number, y: number, z: number, w: number,
      h: number, d: number, glow = false) => {
      const m = box(head, color, s * .098, y, z, w, h, d, glow);
      m.rotation.set(0, angle, s * slope, "YXZ");
      return m;
    };
    trim("panel", rubber, s * .098, .011, -.204, .237, .16, .116)
      .rotation.set(0, angle, s * slope, "YXZ");
    lens(heavy ? 0x371f23 : 0x0b2840, .012, -.264, .195, .085, .012);
    lens(light, .015, -.273, .19, scout ? .021 : .033, .008, true);
    lens(pearl, .022, -.279, .137, .008, .005, true);
    if (heavy || hero) lens(light, -.016, -.273, heavy ? .137 : .079, .005, .006, true);
    trim("wedge", shell, s * .101, .109, -.177, .217, heavy ? .115 : .09, .196, s < 0)
      .rotation.set(0, -s * .19, s * .05, "YXZ");
    trim("blade", shell, s * .137, -.111, -.183, .103, .17, .148, s < 0)
      .rotation.set(.05, -s * .38, -s * .35);
    box(head, joint, s * .133, -.112, -.263, .026, .067, .012)
      .rotation.z = -s * .4;
    trim("panel", suit, s * .213, .006, .008, .183, .236, .072).rotation.y = -s * pi / 2;
    trim("disc", accent, s * .252, .012, .004, .144, .144, .034).rotation.y = -s * pi / 2;
    trim("disc", rubber, s * .271, .012, .004, .103, .103, .022).rotation.y = -s * pi / 2;
    box(head, light, s * .285, .015, .004, .009, .019, .07, true);
    if (scout) {
      trim("fin", shell, s * .222, .188, .085, .092, .324, .105, s < 0)
        .rotation.x = .34;
      box(head, light, s * .244, .254, .051, .019, .108, .012, true).rotation.x = .34;
    } else if (heavy) {
      trim("panel", joint, s * .161, .114, .017, .084, .196, .24).rotation.z = s * .24;
      box(head, accent, s * .179, .17, -.109, .044, .024, .023);
    } else if (s === 1) {
      trim("panel", joint, .21, .124, .091, .061, .135, .08);
      box(head, rubber, .23, .242, .098, .022, .245, .027).rotation.z = -.15;
      box(head, light, .247, .349, .098, .023, .019, .028, true);
    }
    if (hero) {
      for (let j = 0; j < 3; j++)
        box(head, rubber, s * .158, -.075 - .024 * j, -.242, .045, .009, .024)
          .rotation.y = -s * .42;
      box(head, alloy, s * .284, .013, .006, .012, .072, .015);
    }
  }
  // Centreline armour follows the crown down to the bridge of the visor.
  trim("panel", heavy ? joint : accent, 0, .213, -.008, heavy ? .143 : .067, .075, .277)
    .rotation.x = -.08;
  trim("shin", heavy ? joint : accent, 0, .17, -.186, heavy ? .132 : .062, .146, .041)
    .rotation.x = .83;
  trim("shield", joint, 0, .114, -.241, .089, .087, .058);
  box(head, light, 0, .121, -.273, .038, .013, .008, true);
  trim("panel", joint, 0, .005, .208, .269, .113, .035).rotation.y = pi;
  box(head, light, 0, .014, .229, .153, .019, .009, true);
}

function cuirass(body: T.Group, colors: Palette) {
  const { shell, accent, light, heavy, scout, hero } = colors;
  const plate = plates(body, hero);
  forged("guard", body, suit, 0, 1.15, 0, .546, .652, .337);
  forged("rail", body, rubber, 0, 1.443, 0, .269, .233, .246);
  plate("shield", joint, 0, 1.291, -.126, .554, .385, .187);
  plate("shield", rubber, 0, 1.399, -.157, .36, .157, .117);
  plate("shield", joint, 0, 1.422, -.17, .266, .083, .108);
  box(body, alloy, 0, 1.433, -.229, .12, .012, .009);
  for (let i = 0; i < 3; i++) {
    const y = .974 + .079 * i;
    plate("shield", i === 2 ? joint : suit, 0, y, -.153, .329 + i * .033, .13, .102);
    box(body, alloy, 0, y - .028, -.206, .116, .009, .009);
  }
  plate("panel", rubber, 0, .883, .001, .528, .157, .389);
  plate("panel", alloy, 0, .887, -.193, .155, .103, .051);
  plate("panel", suit, 0, .887, -.217, .114, .073, .021);
  box(body, accent, 0, .887, -.231, .073, .023, .01);
  // Rear power pack keeps a readable team signature from behind.
  plate("shield", rubber, 0, 1.223, .196, .446, .498, .174).rotation.y = pi;
  plate("panel", joint, 0, 1.253, .276, .326, .369, .074).rotation.y = pi;
  plate("shin", suit, 0, 1.272, .314, .245, .295, .036).rotation.y = pi;
  for (let j = 0; j < 3; j++)
    box(body, light, 0, 1.232 + j * .046, .337, .13 + .015 * j, .021, .012, true);
  for (const s of side) {
    plate("blade", shell, s * .151, 1.313, -.177, .281, .237, .154, s < 0)
      .rotation.set(-.08, -s * .18, s * .156);
    box(body, rubber, s * .154, 1.271, -.257, .157, .041, .024)
      .rotation.set(0, -s * .18, s * .325, "YXZ");
    box(body, light, s * .154, 1.272, -.271, .121, .017, .009, true)
      .rotation.set(0, -s * .18, s * .325, "YXZ");
    plate("panel", joint, s * .25, 1.389, -.013, .124, .127, .322)
      .rotation.z = -s * .32;
    // Interlocking pauldron cap, enamel band and slotted outer yoke.
    plate("panel", suit, s * .373, 1.327, -.002, .287, .285, .368)
      .rotation.z = -s * .29;
    plate(heavy ? "panel" : "blade", shell, s * .387, heavy ? 1.398 : 1.38, 0,
      heavy ? .319 : scout ? .246 : .284, heavy ? .261 : .211, .412, s > 0)
      .rotation.z = -s * .23;
    const pad = plate("panel", accent, s * (heavy ? .535 : .517), 1.354, 0,
      .312, .185, .071);
    pad.rotation.set(0, -s * pi / 2, -s * .36, "ZYX");
    for (let j = 0; j < (scout ? 3 : heavy ? 2 : 1); j++) {
      const stripe = box(body, hero ? pearl : light, 0, 0, 0, .029, .108, .009, !hero);
      stripe.position.set((j - (scout ? 1 : heavy ? .5 : 0)) * .057, 0, -.037)
        .applyQuaternion(pad.quaternion).add(pad.position);
      stripe.quaternion.copy(pad.quaternion);
      stripe.rotateZ(s * .37);
    }
    box(body, light, s * .395, 1.361, -.211, .139, .032, .012, true)
      .rotation.z = -s * .36;
    for (let j = 0; j < (scout ? 3 : heavy ? 2 : 1); j++)
      box(body, heavy ? suit : scout ? pearl : joint, s * (.413 + j * .031), 1.423 - j * .011, -.204,
        .018, .054, .019).rotation.z = -s * .37;
    box(body, light, s * .39, 1.352, .21, .124, .028, .012, true)
      .rotation.z = -s * .32;
    plate("shin", shell, s * .179, 1.294, .25, .129, .34, .128)
      .rotation.y = pi;
    box(body, accent, s * .178, 1.291, .316, .055, .138, .018);
    box(body, light, s * .178, 1.32, .328, .026, .12, .009, true);
    plate("panel", joint, s * .232, .92, -.051, .131, .187, .306);
    plate("panel", rubber, s * .185, .919, -.191, .112, .151, .084);
    box(body, alloy, s * .185, .939, -.237, .077, .022, .009);
    if (hero) {
      for (const j of [-1, 1]) {
        plate("disc", alloy, s * (.392 + .053 * j), 1.324 - j * .017, -.19, .022, .022, .02);
        box(body, suit, s * .189, 1.401 + j * .014, -.252, .061, .008, .017)
          .rotation.z = s * .33;
      }
      plate("panel", heavy ? gold : alloy, s * .289, .926, -.04, .118, .068, .023)
        .rotation.y = -s * pi / 2;
    }
  }
  plate("shield", rubber, 0, 1.296, -.23, .142, .164, .099);
  plate("shield", accent, 0, 1.302, -.276, .099, .103, .029);
  box(body, light, 0, 1.302, -.295, .043, .043, .013, true).rotation.z = pi / 4;
}

const up = new T.Vector3(0, 1, 0);
function arm(body: T.Group, s: number, colors: Palette) {
  const { shell, accent, light, hero } = colors;
  const plate = plates(body, hero);
  const elbow = new T.Vector3(s * .373, 1.042, -.075);
  // The lobby rifle rests across the chest. In combat the support hand
  // reaches down the fore-end while the trigger hand stays near the grip.
  const trigger = s > 0;
  const palm = hero
    ? new T.Vector3(trigger ? .242 : -.153, trigger ? 1.016 : .944, trigger ? -.489 : -.441)
    : new T.Vector3(trigger ? .142 : .103, trigger ? 1.037 : 1.087, trigger ? -.378 : -.668);
  plate("panel", suit, s * .353, 1.193, -.019, .186, .385, .194).rotation.x = .31;
  plate("disc", joint, elbow.x, elbow.y, elbow.z, .19, .191, .196)
    .rotation.y = -s * pi / 2;
  plate("disc", rubber, elbow.x + s * .098, elbow.y, elbow.z, .114, .114, .024)
    .rotation.y = -s * pi / 2;
  const length = elbow.distanceTo(palm);
  const tilt = new T.Quaternion().setFromUnitVectors(up, palm.clone().sub(elbow).normalize());
  const v = new T.Vector3();
  for (const [at, span, width, color] of [
    [.47, .93, .143, rubber], [.426, .54, .179, shell],
    [.685, .096, .172, accent], [.79, .105, .155, joint],
  ]) {
    v.lerpVectors(elbow, palm, at);
    plate("panel", color, v.x, v.y, v.z, width, length * span, width)
      .quaternion.copy(tilt);
  }
  v.lerpVectors(elbow, palm, .735);
  box(body, light, v.x, v.y, v.z, .151, .012, .151, true).quaternion.copy(tilt);
  const { x, y, z } = palm;
  plate("panel", rubber, x, y, z, .14, .151, .156);
  plate("panel", joint, x + s * .033, y, z - .051, .111, .107, .07);
  for (let i = 0; i < 4; i++) {
    const k = (i - 1.5) * .031;
    const fx = x + (trigger ? -.014 - .23 * k : k);
    const fy = y + (trigger ? k : .024 + .24 * k);
    const fz = z - (hero && !trigger ? .139 - .17 * k : .087);
    const finger = box(body, i === 3 ? joint : suit, fx, fy, fz,
      trigger ? .103 : .027, trigger ? .026 : .099, .046);
    finger.rotation.z = hero ? .24 : 0;
    if (hero) {
      box(body, alloy, fx, fy, fz - .025, trigger ? .05 : .021,
        trigger ? .018 : .036, .009).rotation.z = .24;
      if (!trigger)
        box(body, rubber, fx, fy - .036, fz + .047, .026, .043, .075);
    }
  }
  plate("panel", suit, x - s * .059, y + .043, z, .07, .061, .115).rotation.z = s * .55;
}

function greaves(leg: T.Bone, knee: T.Bone, s: number, colors: Palette) {
  const { accent, light, shell, hero, heavy } = colors;
  const thigh = plates(leg, hero), shin = plates(knee, hero);
  thigh("panel", suit, 0, -.194, 0, .201, .424, .201);
  thigh("shin", shell, 0, -.171, -.046, .226, .281, .168);
  thigh("panel", joint, s * .092, -.175, -.011, .156, .235, .057).rotation.y = -s * pi / 2;
  box(leg, accent, s * .082, -.161, -.119, .034, .149, .018)
    .rotation.z = -s * .14;
  box(leg, rubber, 0, -.267, .001, .215, .046, .234);
  box(leg, alloy, s * .052, -.267, -.118, .055, .03, .018);
  box(leg, joint, 0, -.178, .098, .148, .128, .036);
  shin("disc", rubber, 0, -.001, -.003, .183, .178, .207).rotation.y = -s * pi / 2;
  shin("disc", alloy, s * .104, -.001, -.003, .089, .089, .022).rotation.y = -s * pi / 2;
  shin("shield", joint, 0, -.001, -.098, .214, .181, .131);
  shin("shield", heavy ? shell : accent, 0, -.001, -.158, .162, .135, .042);
  box(knee, rubber, 0, -.014, -.182, .082, .015, .008);
  shin("panel", suit, 0, -.204, 0, .174, .273, .179);
  shin("shin", shell, 0, -.183, -.069, .191, .231, .126);
  shin("shin", joint, 0, -.185, -.131, .085, .157, .022);
  box(knee, light, 0, -.139, -.144, .061, .014, .009, true);
  box(knee, accent, 0, -.175, .091, .132, .054, .013);
  forged("boot", knee, rubber, 0, -.362, -.046, .213, .154, .334);
  forged("boot", knee, joint, 0, -.34, -.068, .197, .099, .302);
  shin("panel", alloy, 0, -.365, -.192, .18, .062, .076);
  box(knee, rubber, 0, -.408, -.045, .206, .042, .308);
  if (hero) {
    for (let i = 0; i < 3; i++) {
      box(knee, rubber, 0, -.293 - i * .009, -.087 - .031 * i, .129, .017, .017);
      box(knee, joint, 0, -.41, .058 - i * .095, .214, .023, .038);
      box(leg, joint, -s * .015, -.182 - i * .019, -.133, .072, .007, .011)
        .rotation.z = -s * .18;
    }
  }
}

// Render clones the hierarchy for each player. Preserve the animated head,
// two knee pivots and the last child of the torso as the weapon socket.
export function pilot(team: number, skin = 0, hero = false) {
  const colors = palette(team, skin, hero);
  const rig = new T.Group(), body = group(rig), head = group(body, 0, 1.625, 0);
  helmet(head, colors);
  cuirass(body, colors);
  const legs: T.Bone[] = [];
  for (const s of side) {
    arm(body, s, colors);
    const leg = new T.Bone(), knee = new T.Bone();
    leg.position.set(s * .143, .87, s * .046);
    leg.rotation.y = -s * .115;
    leg.rotation.z = s * .066;
    rig.add(leg);
    knee.position.y = -.42;
    leg.add(knee);
    legs.push(leg);
    greaves(leg, knee, s, colors);
    bake(knee);
    bake(leg);
  }
  head.scale.set(.8, .875, .84);
  body.scale.x = .853;
  bake(head);
  bake(body);
  const mount = group(body, .14, 1.17, -.52);
  if (hero) {
    mount.rotation.order = "YXZ";
    mount.rotation.set(-.24, 1.74, 0);
    mount.position.set(.042, 1.143, -.473);
    mount.scale.setScalar(1.18);
    head.rotation.y = .23;
  }
  const shield = new T.Mesh(
    new T.IcosahedronGeometry(1.1, 1),
    new T.MeshBasicMaterial({
      color: colors.light, transparent: true, opacity: .135, wireframe: true,
    }),
  );
  shield.position.y = 1;
  shield.visible = false;
  rig.add(shield);
  return { rig, body, head, legs, mount, shield };
}

// Keep the same shoulder width, eye line and boot height at the LOD change.
// Both teams keep two draws and the same unobstructed, depth-tested optics.
export function distant(team: number) {
  const g = new T.Group(), plate = plates(g, false);
  const shell = team ? 0xd73a26 : 0x438cbe;
  const light = team ? 0xff4425 : 0x26deff;
  box(g, suit, 0, 1.13, 0, .437, .631, .327);
  forged("helmet", g, shell, 0, 1.633, 0, .361, .377, .378);
  box(g, rubber, 0, 1.63, -.169, .332, .124, .105);
  box(g, light, 0, 1.64, -.226, .302, .035, .018, true);
  plate("shield", shell, 0, 1.28, -.094, .489, .343, .25);
  box(g, joint, 0, 1.248, .193, .334, .399, .186);
  box(g, light, 0, 1.25, .29, .176, .085, .016, true);
  box(g, rubber, 0, .886, 0, .454, .115, .365);
  box(g, alloy, 0, .89, -.185, .121, .084, .021);
  for (const s of side) {
    plate("panel", shell, s * .32, 1.36, 0, .239, .222, .335).rotation.z = -s * .25;
    box(g, light, s * .359, 1.369, 0, .185, .053, .344, true);
    box(g, suit, s * .308, 1.142, -.063, .152, .327, .2).rotation.x = .31;
    box(g, shell, s * .211, 1.067, -.243, .135, .143, .411).rotation.y = s * .63;
    box(g, rubber, s * .097, 1.084, -.416, .154, .145, .136);
    box(g, suit, s * .158, .455, 0, .181, .856, .199).rotation.z = s * .06;
    box(g, shell, s * .151, .673, -.046, .195, .212, .177);
    box(g, joint, s * .164, .444, -.083, .19, .131, .159);
    box(g, shell, s * .17, .264, -.06, .153, .185, .142);
    box(g, rubber, s * .18, .073, -.045, .204, .129, .31);
  }
  return bake(g);
}
