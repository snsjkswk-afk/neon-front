import * as T from "three";
import { box } from "./modelParts.ts";
import { plates } from "./pilot.ts";

const black = 0x060f1b, graphite = 0x19293e, steel = 0x475d73, silver = 0xa7bece;

export function tube(o: T.Group, color: number, z: number, r: number,
  length: number, y = 0, segments = 16, glow = false) {
  const m = box(o, color, 0, y, z, 1, 1, 1, glow);
  m.geometry = new T.CylinderGeometry(r, r, length, segments);
  m.rotation.x = Math.PI / 2;
  return m;
}

// All fittings here are baked into the two existing solid / luminous batches.
export function hardware(o: T.Group, id: number, w: number, len: number,
  end: number, shell: number, light: number) {
  const panel = plates(o, true);
  const grip = end * .58;
  const sides = [-1, 1];
  for (const s of sides) {
    // Grip rubber follows the same rake as the handle.
    panel("blade", graphite, s * .046, -.211, grip + .01, .083, .14, .014, s < 0)
      .rotation.set(-.28, -s * Math.PI / 2, 0);
    for (let i = 0; i < 5; i++)
      box(o, black, s * .055, -.17 - i * .02, grip - .004 + i * .006, .004, .009, .059)
        .rotation.x = -.48;
    box(o, shell, s * .055, -.273, grip + .03, .007, .012, .061).rotation.x = -.28;
    // Bezel and contact pads around the side power cell.
    const z = len * .29, r = id >= 4 ? .037 : .045;
    panel("disc", graphite, s * (w + .037), .011, z, r * 2.37, r * 2.37, .036)
      .rotation.y = -s * Math.PI / 2;
    panel("disc", steel, s * (w + .054), .011, z, r * 2.15, r * 2.15, .01)
      .rotation.y = -s * Math.PI / 2;
    panel("disc", black, s * (w + .059), .011, z, r * 1.93, r * 1.93, .009)
      .rotation.y = -s * Math.PI / 2;
    for (let j = 0; j < 6; j++) {
      const a = Math.PI * j / 3;
      box(o, j % 2 ? silver : light, s * (w + .064), .011 + .5 * r * Math.cos(a),
        z + .5 * r * Math.sin(a), .004, .009, .004, j % 2 === 0).rotation.x = a;
    }
    if (s > 0)
      panel("disc", light, w + .065, .011, z, .024, .024, .005).rotation.y = -Math.PI / 2;
    // Recess the dorsal runners beside the segmented centre rail.
    const x = s * w * .89;
    box(o, graphite, x, .099, 0, .031, .018, len * .53);
    box(o, light, x, .109, 0, .008, .004, len * .47, true);
    for (const j of [-1, 1])
      box(o, shell, x, .108, j * len * .214, .034, .015, len * .092)
        .rotation.z = -.27 * s;
  }

  if (id === 0) {
    tube(o, graphite, -.357, .076, .131);
    for (const s of sides) {
      panel("panel", graphite, s * .052, .139, .042, .082, .063, .019)
        .rotation.set(0, -s * Math.PI / 2, s * .22, "ZXY");
      panel("disc", steel, s * .063, .136, .04, .037, .037, .012)
        .rotation.y = -s * Math.PI / 2;
      box(o, light, s * .07, .136, .04, .004, .006, .022, true);
      box(o, silver, s * .042, .17, .08, .024, .009, .012).rotation.z = s * .23;
      box(o, shell, s * .053, .075, -.298, .036, .024, .169).rotation.z = -.55 * s;
    }
    box(o, black, 0, .186, .041, .056, .008, .049);
    for (let j = 0; j < 3; j++)
      box(o, steel, 0, .19, .025 + j * .014, .044, .004, .006);
  } else if (id === 1) {
    // Paired arc coils with a split rear sight.
    for (const s of sides) {
      panel("blade", graphite, s * .124, .02, -.259, .175, .089, .024, s < 0)
        .rotation.y = -s * Math.PI / 2;
      box(o, light, s * .137, .022, -.259, .004, .014, .139, true);
      for (let j = 0; j < 4; j++)
        box(o, steel, s * .14, .022, -.295 + j * .023, .007, .055, .011)
          .rotation.x = -.41;
      panel("fin", shell, s * .084, .131, .038, .033, .063, .158, s > 0)
        .rotation.z = -s * .35;
      box(o, light, s * .094, .138, .119, .008, .032, .005, true).rotation.z = -s * .35;
      box(o, light, s * .099, .079, -.244, .008, .006, .185, true);
    }
  } else if (id === 2) {
    // Continuous optic with sunshade, turrets and knurled ocular collar.
    tube(o, graphite, -.427, .065, .193);
    tube(o, steel, -.16, .066, .063, .15);
    tube(o, black, -.211, .078, .039, .15, 24);
    tube(o, graphite, .124, .068, .074, .15, 24);
    for (const z of [-.097, .05]) {
      panel("panel", steel, 0, .12, z, .101, .083, .036);
      tube(o, graphite, z, .059, .029, .15);
      tube(o, silver, z + .014, .058, .005, .15);
    }
    for (let j = 0; j < 16; j++) {
      const a = Math.PI * j / 8;
      box(o, steel, .069 * Math.cos(a), .15 + .069 * Math.sin(a), .126, .01, .013, .032)
        .rotation.z = a;
    }
    for (const a of [0, Math.PI / 2]) {
      const x = -.062 * Math.sin(a), y = .15 + .062 * Math.cos(a);
      const knob = box(o, graphite, x, y, -.023, 1, 1, 1);
      knob.geometry = new T.CylinderGeometry(.026, .028, .038, 12);
      knob.rotation.z = a;
      box(o, light, x * 1.32, .15 + (y - .15) * 1.32, -.023, .008, .003, .033, true)
        .rotation.z = a;
    }
  } else if (id === 3 || id === 5) {
    // Six heat sinks on the scatter gun, six radial nodes on the shield.
    const shield = id === 5;
    const z = shield ? -.13 : -.191, r = shield ? .206 : .146;
    for (let j = 0; j < 6; j++) {
      const a = j * Math.PI / 3;
      const radial = (color: number, at: number, dz: number, h: number, d: number, glow = false) => {
        const m = box(o, color, at * Math.cos(a), at * Math.sin(a), z + dz,
          .007, h, d, glow);
        m.rotation.z = a;
      };
      radial(graphite, r, 0, .067, shield ? .075 : .171);
      radial(light, r + .005, 0, .015, shield ? .056 : .151, true);
      if (shield) {
        panel("panel", graphite, .177 * Math.cos(a), .177 * Math.sin(a), -.081, .048, .074, .016)
          .rotation.z = a;
        box(o, light, .177 * Math.cos(a), .177 * Math.sin(a), -.072, .014, .046, .004, true)
          .rotation.z = a;
      } else {
        for (let k = -1; k <= 1; k++) radial(steel, r + .009, k * .032, .059, .014);
      }
    }
    if (shield) {
      tube(o, graphite, -.143, .143, .046, 0, 12);
      tube(o, light, -.167, .11, .008, 0, 6, true);
      tube(o, black, -.172, .099, .008, 0, 6);
      tube(o, light, -.178, .042, .008, 0, 6, true);
    }
  } else {
    for (const s of sides) {
      panel("blade", graphite, s * .064, .091, -.099, .124, .049, .023, s < 0)
        .rotation.y = -s * Math.PI / 2;
      for (let i = 0; i < 4; i++)
        box(o, i === 0 ? light : steel, s * .077, .091, -.131 + .019 * i,
          .006, .033, .009, i === 0).rotation.x = -.36;
    }
    box(o, graphite, 0, .124, -.133, .024, .035, .022);
    box(o, light, 0, .13, -.121, .008, .014, .003, true);
  }
}
