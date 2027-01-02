import * as T from "three";
import { bake, box, group } from "./modelParts.ts";
import { palette, plates } from "./pilot.ts";

const rubber = 0x080f1b, fabric = 0x162437, joint = 0x314157, alloy = 0x71889e;
const up = new T.Vector3(0, 1, 0);
const sleeves = new Map<number, T.Group>();
const hands = new Map<string, T.Group>();

// The wrist is the origin, +Y runs to the elbow and -Z is the back of the cuff.
function sleeve(skin: number, support: boolean) {
  const key = skin * 2 + Number(support);
  const saved = sleeves.get(key);
  if (saved) return saved;
  const { shell, accent, light, heavy, scout } = palette(0, skin, true);
  const arm = new T.Group(), plate = plates(arm, true);
  function band(color: number, at: number, span: number, r1: number, r2: number, glow = false) {
    const part = box(arm, color, 0, at, 0, 1, 1, .9, glow);
    part.geometry = new T.CylinderGeometry(r2, r1, span, 12);
  }
  band(fabric, .55, 1.14, .053, .135);
  band(rubber, .033, .072, .066, .076);
  band(joint, .049, .032, .074, .08);
  band(light, .069, .009, .079, .081, true);
  band(accent, .087, .027, .081, .087);
  band(rubber, .196, .196, .084, .101);
  band(joint, .302, .061, .102, .104);
  band(rubber, .405, .154, .097, .107);
  for (let i = 0; i < 3; i++) band(joint, .344 + i * .032, .012, .104 + i * .003, .105 + i * .003);

  // A separate wrap on either side keeps the sloping facets thick at the edges.
  for (const s of [-1, 1]) {
    plate(scout ? "blade" : "panel", shell, s * .066, .193, -.024,
      heavy ? .102 : .081, .199, .094, s < 0).rotation.y = -s * 1.14;
    plate("panel", joint, s * .081, .199, -.047, .03, .131, .022)
      .rotation.y = -s * 1.14;
    plate("panel", heavy ? accent : shell, s * .055, .32, -.069, .081, .068, .048)
      .rotation.y = -s * .57;
  }
  plate(heavy ? "panel" : "shield", shell, 0, .191, -.076,
    heavy ? .183 : .158, .213, .055);
  plate("panel", rubber, 0, .19, -.103, .091, .161, .014);
  plate("panel", joint, 0, .19, -.11, .082, .151, .012);
  plate("panel", rubber, 0, .19, -.117, .064, .126, .005);
  for (const s of [-1, 1]) {
    plate("disc", alloy, s * .056, .23, -.104, .014, .014, .006);
    plate("disc", rubber, s * .056, .23, -.108, .008, .008, .003);
    if (scout) {
      plate("fin", accent, s * .058, .185, -.106, .024, .136, .022, s < 0);
      box(arm, light, s * .058, .193, -.118, .004, .078, .003, true);
    } else if (heavy) {
      for (let i = 0; i < 3; i++)
        plate("panel", joint, s * .062, .143 + .023 * i, -.104, .029, .013, .014);
    } else {
      box(arm, accent, s * .056, .167, -.104, .009, .069, .004);
    }
    if (support)
      box(arm, light, s * .012, .153, -.121, .028, .009, .004, true).rotation.z = s * .53;
  }
  if (support) {
    for (let i = 0; i < 3; i++)
      box(arm, i <= skin ? light : joint, 0, .192 + .018 * i, -.121, .039, .009, .004, i <= skin)
        .rotation.z = .17;
  } else {
    plate("blade", accent, 0, .19, -.121, .041, .11, .012);
    box(arm, light, 0, .19, -.128, .01, .071, .004, true);
  }
  sleeves.set(key, bake(arm));
  return arm;
}

type Point = [number, number, number];
// Thumb targets in receiver space. The rifle follows its charging shoe;
// the other grips brace the shroud, scope, drum, trigger guard or emitter.
const checks = [
  [-.232, .062, -.116, -1.1],
  [-.19, -.008, -.216, -.57],
  [-.159, .13, -.153, -1.34],
  [-.212, -.069, -.25, -.74],
  [-.151, -.103, -.038, -.62],
  [-.166, -.112, .016, -.34],
];
function glove(support: boolean, compact: boolean) {
  const key = support ? compact ? "brace" : "support" : "trigger";
  const saved = hands.get(key);
  if (saved) return saved;
  const hand = new T.Group(), plate = plates(hand, true);
  const s = support ? -1 : 1;
  function digit(color: number, a: Point, b: Point, r: number) {
    const start = new T.Vector3(...a), end = new T.Vector3(...b);
    const axis = end.clone().sub(start);
    const part = box(hand, color, 0, 0, 0, 1, 1, 1);
    part.geometry = new T.CapsuleGeometry(r, axis.length(), 2, 7);
    part.position.lerpVectors(start, end, .5);
    part.quaternion.setFromUnitVectors(up, axis.normalize());
  }
  // Layer the palm, dorsal shield and separate knuckle caps over the finger joints.
  plate("panel", fabric, 0, -.033, .012, .142, .137, .096)
    .rotation.set(-.28, -s * Math.PI / 2, 0);
  function pad(color: number, x: number, y: number, z: number, width: number, height: number, d: number) {
    const m = plate("panel", color, s * x, y, z, width, height, d);
    m.rotation.set(-.28, -s * Math.PI / 2, 0);
  }
  pad(rubber, .045, -.026, .01, .126, .094, .03);
  pad(joint, .059, -.018, .01, .103, .069, .019);
  pad(fabric, .068, -.018, .01, .084, .048, .008);
  for (let i = -1; i < 2; i++) pad(alloy, .073, -.014 + i * .006, .01 + i * .019, .009, .024, .004);
  if (support) {
    digit(fabric, [-.01, -.028, .051], [-.004, .044, .038], .031);
    digit(rubber, [-.004, .044, .038], [.014, .067, -.035], .024);
    pad(joint, .022, .057, .009, .057, .026, .013);
  } else {
    digit(fabric, [0, -.024, .051], [-.071, .006, .078], .028);
    digit(rubber, [-.071, .006, .078], [-.118, -.002, .032], .023);
    pad(joint, -.119, .001, .043, .037, .024, .015);
  }
  for (let i = 0; i < 4; i++) {
    const z = .053 - .035 * i, y = .008 - .033 * i;
    const root: Point = support ? [.024, -.056, z] : [.006, y, -.045];
    const bend: Point = support ? [compact ? .086 : .126, -.061, z] : [-.107, y, i ? -.083 + i * .009 : -.112];
    const tip: Point = support ? [bend[0] + .036, -.02, z] : [-.122, y, i ? -.032 + i * .009 : -.078];
    digit(fabric, root, bend, .018);
    digit(rubber, bend, tip, .016);
    if (support) pad(joint, .043, -.061 - .21 * z, z, .027, .04, .031);
    else plate("panel", joint, .013, y, -.054, .043, .025, .029);
  }
  hands.set(key, bake(hand));
  return hand;
}

// Share the immutable geometry across the six guns. Each held model keeps
// its own joints and can be switched to a new operator without rebuilding it.
export function fitArms(parent: T.Group, id: number, w: number, len: number, grip: number) {
  const compact = id >= 4, drum = id === 3;
  const inverse = new T.Matrix4(), basis = new T.Matrix4();
  const along = new T.Vector3(), across = new T.Vector3(), normal = new T.Vector3();
  const arms = [-1, 1].map((s) => {
    const support = s < 0;
    const hand = glove(support, compact).clone();
    if (!support) hand.position.set(.065, -.151, grip);
    else if (compact) hand.position.set(-.098, -.161, grip - .071);
    else hand.position.set(-w - .079, drum ? -.125 : -.091, -len * .32);
    parent.add(hand);
    const wrist = group(parent);
    const offset = new T.Vector3(s * .022, -.062, .049);
    wrist.position.copy(offset).add(hand.position);
    return { wrist, hand, offset, home: hand.position.clone(), support,
      elbow: new T.Vector3(s * .46, -.68, -.24) };
  });
  let lastSkin = -1;
  const [x, y, z, angle] = checks[id];
  const target = new T.Vector3(x, y, z);
  parent.userData.poseArms = (requested: number, reach = 0, travel = 0) => {
    const skin = requested === 1 || requested === 2 ? requested : 0;
    inverse.copy(parent.matrix).invert();
    for (const { wrist, hand, home, offset, support, elbow } of arms) {
      if (skin !== lastSkin) wrist.clear().add(sleeve(skin, support).clone());
      if (support) {
        // Swing clear of the handguard before rotating the palm upright.
        hand.position.lerpVectors(home, target, reach);
        hand.position.x -= .32 * reach * (1 - reach);
        hand.rotation.z = angle * reach;
        if (id === 0) hand.position.z += .106 * travel;
        if (id === 1) hand.position.z -= .048 * travel;
        if (id === 2) {
          hand.position.y += .044 * travel;
          hand.rotation.z += .45 * travel;
        }
        if (drum) hand.position.z -= .034 * travel;
        wrist.position.copy(offset).applyQuaternion(hand.quaternion).add(hand.position);
      }
      along.copy(elbow).applyMatrix4(inverse).sub(wrist.position).normalize();
      normal.setFromMatrixPosition(inverse).sub(wrist.position);
      across.crossVectors(normal, along);
      if (across.lengthSq() < 1e-8) across.set(1, 0, 0).transformDirection(inverse).cross(along);
      across.normalize();
      normal.crossVectors(across, along);
      wrist.quaternion.setFromRotationMatrix(basis.makeBasis(across, along, normal));
    }
    lastSkin = skin;
  };
  parent.userData.poseArms(0);
}
