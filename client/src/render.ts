import * as T from "three";
import { sceneEffects } from "./sceneEffects";
import { staged, uploadsReady } from "./preparation";
import { pilot, device, distant } from "./models";
import { harbor } from "./harbor";
import { beaconDisplay } from "./beacons";
import { batchPlayers, tracers } from "./combatDraw";
import { WeaponMotion } from "./gunfeel";
import { Inspection } from "./inspection";
import { handling } from "./audio";
import { FrameBudget } from "./frameBudget";
import { lobby } from "./lobby";
import {
  layout,
  gear,
  eye,
  dashCooldown,
  dashTicks,
} from "../../shared/world.ts";
export const renderer = new T.WebGLRenderer({
  canvas: document.querySelector("#world")!,
  antialias: true,
  powerPreference: "high-performance",
});
renderer.info.autoReset = false;
export const budget = new FrameBudget();
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.17;
renderer.shadowMap.type = T.PCFShadowMap;
const projected = new T.Vector3();
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(70, 1, 0.045, 300);
cam.rotation.order = "YXZ";
const stage = harbor(scene, renderer, compileWorld, () => quality);
const drawLobby = lobby(renderer, scene, cam, stage);
let portReady = !window.requestIdleCallback;
const displayBeacons = beaconDisplay(scene);
const key = new T.DirectionalLight(0xcceaff, 1.45);
key.position.set(-3, 12, 6);
scene.add(key);
let effects: ReturnType<typeof sceneEffects> | undefined,
  quality = 1;
export function resize(q = quality, target?: number) {
  if (target !== undefined) budget.configure(target);
  quality = q;
  // One buffer resize instead of reallocating it twice at every scale step.
  renderer.setDrawingBufferSize(innerWidth, innerHeight,
    Math.min(devicePixelRatio, [0.7, 1, 1.15, 1.55][q]) * budget.scale);
  cam.aspect = innerWidth / innerHeight;
  lens.aspect = cam.aspect;
  lens.updateProjectionMatrix();
  cam.updateProjectionMatrix();
  renderer.shadowMap.enabled = q >= 2;
  if (q >= 2) effects ??= sceneEffects(renderer, cam);
  effects?.resize(q >= 2);
}
window.addEventListener("resize", () => resize());
const heroes: (ReturnType<typeof pilot> & { selected?: number })[] = [];
let lobbyRig: T.Object3D | undefined;
// Keep the same projected size inside the player's collision radius.
const viewModel = new T.Group();
const overlay = new T.Scene(),
  lens = new T.PerspectiveCamera(71, 1, 0.015, 5);
const rim = new T.DirectionalLight(0xcceaff, 2.8);
rim.position.set(-3, 5, 2);
const fillLight = new T.DirectionalLight(0xffaa66, 2.35);
fillLight.position.set(2, 1, -3);
overlay.add(
  viewModel,
  rim,
  fillLight,
  new T.HemisphereLight(0xf2faff, 0x96a0c4, 1.66),
);
const hand: T.Group[] = [];
function weapon(i: number) {
  if (hand[i]) return hand[i];
  const g = device(i, true);
  g.visible = false;
  g.scale.setScalar(0.82);
  return (hand[i] = g);
}
const recoil = new WeaponMotion();
export const inspection = new Inspection();
export function kick(id: number) {
  inspection.reset();
  recoil.fire(id);
}

// One additive sprite shared by all first-person weapons. The centre stays
// compact so a close target is still readable during sustained fire.
function muzzleSprite() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.translate(64, 64);
  const bloom = ctx.createRadialGradient(0, 0, 1, 0, 0, 64);
  bloom.addColorStop(0, "#fff");
  bloom.addColorStop(0.17, "#ffffffcb");
  bloom.addColorStop(0.48, "#ffffff35");
  bloom.addColorStop(1, "#ffffff00");
  ctx.fillStyle = bloom;
  ctx.fillRect(-64, -64, 128, 128);
  for (let j = 0; j < 8; j++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(0, j % 2 ? 40 : 63);
    ctx.lineTo(7, 0);
    ctx.fill();
  }
  const sprite = new T.Sprite(new T.SpriteMaterial({
    map: new T.CanvasTexture(canvas), blending: T.AdditiveBlending,
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
  }));
  sprite.visible = false;
  sprite.renderOrder = 5;
  overlay.add(sprite);
  return sprite;
}
const muzzle = muzzleSprite();
const whiteHot = new T.Color(0xffffff);
const cross = document.getElementById("cross");
let lastGap = -1;
scene.add(cam);
// Soft contact under all feet in a single transparent draw, without shadow maps.
const contact = new T.InstancedMesh(
  new T.PlaneGeometry(1.23, 0.83).rotateX(-Math.PI / 2),
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader:
      "varying vec2 v;void main(){v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}",
    fragmentShader:
      "varying vec2 v;void main(){gl_FragColor=vec4(.018,.031,.07,.62*pow(max(0.,1.-dot(v,v)),2.));}",
  }),
  16,
);
contact.instanceMatrix.setUsage(T.DynamicDrawUsage);
contact.frustumCulled = false;
scene.add(contact);
const shadowMatrix = new T.Matrix4();
const silhouettes = [distant(0), distant(1)],
  actors = new Map(),
  cache = new Map(),
  devices: T.Group[] = [];
function equipment(id: number) {
  return (devices[id] ??= device(id));
}
function playerModel(team: number, skin: number) {
  const key = team * 3 + skin;
  if (!cache.has(key)) cache.set(key, pilot(team, skin));
  return cache.get(key);
}
function compileWorld(root: T.Object3D) {
  const submit = () => renderer.compile(root, cam, scene);
  if (quality >= 2) effects!.prepare(submit);
  else submit();
}
// Queue the shader links before building thousands of street props. On a
// cold join the driver can now link in parallel with the CPU work, instead
// of waiting for each new material the first time it is drawn.
const battlePrograms = staged(function* () {
  scene.fog ??= new T.FogExp2();
  compileWorld(sparks);
  compileWorld(contact);
  compileWorld(shock[0]);
  compileWorld(silhouettes[0]);
  yield;
  compileWorld(beams.mesh);
  renderer.compile(muzzle, lens, overlay);
  renderer.initTexture(muzzle.material.map!);
  yield;
  const pilot = playerModel(0, 0).rig;
  compileWorld(pilot);
  prepareBatch?.(pilot, compileWorld);
  yield;
  if (quality >= 2) effects!.preparePasses(quality === 3);
  renderer.getContext().flush();
});
export function* prepareGame(kit: number) {
  // Upload the loadout textures once. Other primary weapons remain lazy.
  const textures = new Set<T.Texture>();
  for (const id of [kit, 4, 5]) {
    const model = weapon(id);
    yield;
    renderer.compile(model, lens, overlay);
    if (id === kit) while (!battlePrograms.advance()) yield;
    model.traverse((part) => {
      const map = (part as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>).material?.map;
      if (map) textures.add(map);
    });
    yield;
  }
  const shadow = yield* stage.preparePort(cam, quality);
  portReady = true;
  for (const map of textures) {
    renderer.initTexture(map);
    yield;
  }
  for (const team of [0, 1]) {
    for (let skin = 0; skin < 3; skin++) {
      const model = playerModel(team, skin);
      prepareBatch?.(model.rig, compileWorld);
      yield;
    }
  }
  for (let i = 0; i < gear.length; i++) {
    const model = equipment(i);
    prepareBatch?.(model, compileWorld);
    yield;
  }
  yield uploadsReady(renderer.getContext() as WebGL2RenderingContext);
  shadow();
}
function actor(p, team) {
  const key = team * 3 + p.skin;
  const base = playerModel(team, p.skin);
  const rig = base.rig.clone(),
    [body, ...other] = rig.children;
  scene.add(rig);
  const low = silhouettes[team].clone();
  return {
    rig,
    low,
    far: false,
    body,
    legs: other.slice(0, 2),
    shield: other[2],
    head: body.children[0],
    mount: body.children.at(-1),
    prev: 0,
    key,
  };
}
// Submit a full firefight in two material batches, including on low.
// Drivers without multi-draw still render each mesh normally.
const prepareBatch = renderer.extensions.has("WEBGL_multi_draw")
  ? batchPlayers(scene, cam, actors, () => true)
  : undefined;
const beams = tracers(scene);
const endpoint = new T.Vector3();
const origin = new T.Vector3();
let part = 0;
const sparks = new T.InstancedMesh(
  new T.BoxGeometry(0.065, 0.065, 0.065),
  new T.MeshBasicMaterial(),
  300,
);
sparks.frustumCulled = false;
sparks.setColorAt(0, whiteHot);
scene.add(sparks);
const particles = Array.from({ length: 300 }, () => ({
  o: new T.Object3D(),
  v: new T.Vector3(),
  ttl: 0,
  shard: false,
  color: new T.Color(),
}));
// A packed list avoids scanning all 300 slots every idle frame. Overwriting
// a live spark reuses its entry instead of submitting it twice.
const live = new Uint16Array(particles.length);
let alive = 0;
sparks.instanceMatrix.setUsage(T.DynamicDrawUsage);
sparks.instanceColor!.setUsage(T.DynamicDrawUsage);
const axis = new T.Vector3(0, 0, 1);
const heading = new T.Vector3();
const shock = Array.from({ length: 10 }, () => {
  const m = new T.Mesh(
    new T.RingGeometry(0.94, 1, 32),
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
    }),
  );
  scene.add(m);
  m.visible = false;
  return m;
});
let wave = 0;
export function burst(x, y, z, c, count = 10, streak = 0) {
  const tier = Math.min(5, streak);
  const accent = [c, 0x51fbff, 0x8bffdb, 0xe6aeff, 0xff9870, 0xffe772][tier];
  if (tier) count += (quality ? 30 : 10) + tier * 4;
  if (count >= 10) {
    const ring = shock[wave++ % shock.length];
    ring.position.set(x, y, z);
    ring.scale.setScalar(0.12);
    ring.quaternion.copy(cam.quaternion);
    ring.material.color.set(accent);
    ring.userData.speed = tier ? 6 + tier * 0.7 : 2.7;
    ring.material.opacity = 0.92;
    ring.visible = true;
    if (tier) {
      const floor = shock[wave++ % shock.length];
      floor.position.set(x, y - 0.92, z);
      floor.rotation.set(-Math.PI / 2, 0, 0);
      floor.scale.setScalar(0.3);
      floor.userData.speed = 4 + tier * 0.5;
      floor.material.color.set(accent);
      floor.material.opacity = 0.85;
      floor.visible = true;
    }
  }
  for (let i = 0; i < count; i++) {
    const j = part++ % particles.length,
      { o, v } = particles[j];
    if (particles[j].ttl <= 0) live[alive++] = j;
    o.position.set(x, y, z);
    v.set(
      Math.random() - 0.5,
      Math.random() - 0.22,
      Math.random() - 0.5,
    ).multiplyScalar(7);
    const shard = tier > 0 && i % 3 !== 0;
    particles[j].shard = shard;
    if (shard) {
      v.setLength(4 + Math.random() * 5 + tier * 0.45);
      particles[j].ttl = 0.32 + Math.random() * 0.27;
    } else particles[j].ttl = count > 15 ? 0.65 : 0.22;
    particles[j].color.set(shard ? (i % 4 ? accent : 0xffffff) : c);
  }
}
export function flash(p, id, rays, self) {
  if (!self) p.flash = [0.09, 0.058, 0.15, 0.14, 0.08, 0.045][id];
  const start = origin.set(p.x, eye(p) - 0.3, p.z);
  if (self && rays.length) {
    if (hand[id]?.visible && viewModel.children[0] === hand[id]) {
      hand[id].localToWorld(start.set(0, 0, hand[id].userData.muzzleZ));
      // Match the weapon overlay to the world camera, including zoom.
      const ratio = lens.projectionMatrix.elements[5] / cam.projectionMatrix.elements[5];
      start.x *= ratio;
      start.y *= ratio;
    } else start.set(0, -0.06, -0.7);
    cam.localToWorld(start);
  }
  for (let [x, y, z] of rays) {
    // A fixed world-space width would cover the target at 28° scoped FOV.
    const width = self ? (id === 3 ? 0.46 : 0.72) * (1 - 0.68 * aim) : 1;
    beams.launch(start, endpoint.set(x, y, z), width, gear[id][2],
      self ? (id === 3 ? 0.54 : 0.82) : 0.9);
    const material = layout(p.map).find(
      (b) =>
        Math.abs(x - b.x) <= b.w / 2 + 0.01 &&
        Math.abs(y - b.y) <= b.h / 2 + 0.01 &&
        Math.abs(z - b.z) <= b.d / 2 + 0.01,
    )?.k;
    burst(
      x,
      y,
      z,
      material === "glass"
        ? 0x9effff
        : material === "cargo"
          ? 0xffb042
          : material === "slab"
            ? 0xbcc5db
            : gear[id][2],
      material === "glass" ? 11 : 5,
    );
  }
}
export const mouse = { x: 0, y: 0 };
let bob = 0,
  sprint = 0,
  aim = 0,
  swap = 0,
  last = -1;
export function render(t, dt, opts, r, fr, ps, me, u, zoom) {
  renderer.info.reset();
  const home = !me || r?.phase === "lobby";
  muzzle.visible = false;
  if (home || me.dead) recoil.id = -1;
  if (home) inspection.reset();
  for (let [id, a] of actors)
    if (
      home ||
      !ps.has(id) ||
      a.key !== Number(r.mode === "FFA" || ps.get(id).team !== me.team) * 3 + ps.get(id).skin
    ) {
      scene.remove(a.rig);
      actors.delete(id);
    }
  // Three still updates world matrices of hidden children. Keep unused
  // models cached off-scene, attaching them only on selection changes.
  const selectedRig = home && r
    ? (heroes[opts.skin] ??= pilot(0, opts.skin, true)).rig
    : undefined;
  if (selectedRig !== lobbyRig) {
    lobbyRig?.removeFromParent();
    if (selectedRig) scene.add(selectedRig);
    lobbyRig = selectedRig;
  }
  const held = viewModel.children[0];
  if (held) held.visible = false;
  contact.count = 0;
  if (home && !r) {
    contact.visible = sparks.visible = false;
    for (const pulse of shock) pulse.visible = false;
    beams.update(1);
    displayBeacons(null, 0, 0, t);
    drawLobby(t, opts, mouse, portReady);
    return;
  }
  if (home) {
    const h = heroes[opts.skin];
    if (h.selected !== opts.kit) {
      h.mount.clear();
      h.mount.add(equipment(opts.kit).clone());
      h.selected = opts.kit;
    }
    h.rig.position.set(cam.aspect * 0.36, 9.025, 0);
    h.rig.scale.setScalar(0.83);
    h.rig.rotation.y = 2.83 + mouse.x * 0.09;
    h.body.position.y = 0.009 * Math.sin(t * 2);
    h.head.rotation.y = 0.21 + Math.sin(t * 0.6) * 0.06;
    cam.position.set(
      0.05 * Math.sin(t * 0.3) + mouse.x * 0.055,
      9.93 + mouse.y * 0.045,
      2.96,
    );
    cam.rotation.set(-0.014, 0, 0, "YXZ");
    cam.fov = 35;
  } else {
    if (!held) {
      renderer.compile(weapon([me.kit, 4, 5][me.slot]), lens, overlay);
      battlePrograms.get();
    }
    for (let p of ps.values()) {
      if (p === me || p.hp == null) continue;
      if (!actors.has(p.id))
        actors.set(p.id, actor(p, Number(r.mode === "FFA" || p.team !== me.team)));
      const a = actors.get(p.id),
        g = a.rig;
      g.visible = (!p.dead || p.dead > 79) && !p.off;
      if (!g.visible) {
        a.prev = 0;
        continue;
      }
      const target = projected.set(p.x, p.y, p.z),
        speed = target.distanceTo(g.position);
      if (!a.prev) {
        g.position.copy(target);
        a.prev = 1;
        burst(p.x, p.y + 1, p.z, 0x7effff);
      }
      g.position.lerp(target, 1 - Math.exp(-16 * dt));
      if (
        r.mode !== "FFA" &&
        p.team === me.team &&
        Math.abs(g.position.y - me.y) < 1.8 &&
        Math.hypot(g.position.x - me.x, g.position.z - me.z) < 1.35
      ) {
        g.visible = false;
        continue;
      }
      if (p.ground && !p.dead)
        contact.setMatrixAt(
          contact.count++,
          shadowMatrix.makeTranslation(
            g.position.x,
            g.position.y + 0.017,
            g.position.z,
          ),
        );
      g.rotation.y = -p.a;
      g.scale.y = T.MathUtils.damp(
        g.scale.y,
        p.dead ? 0.06 : p.slide ? 0.51 : p.low ? 0.72 : 1,
        19,
        dt,
      );
      a.body.rotation.x = T.MathUtils.damp(
        a.body.rotation.x,
        p.slide
          ? 0.53
          : p.dashWait > 113
            ? -0.31
            : p.recovery > 114
              ? 0.15
              : -0.04,
        15,
        dt,
      );
      // Hysteresis avoids swapping meshes every frame near the LOD boundary.
      const threshold = [10, 18, 32, 45][quality] + (a.far ? -1 : 1);
      const far = target.distanceToSquared(cam.position) > threshold * threshold;
      if (far !== a.far) {
        if (far) {
          g.remove(a.body, ...a.legs);
          g.add(a.low);
        } else {
          g.remove(a.low);
          g.add(a.body, ...a.legs);
        }
        a.far = far;
      }
      if (far) {
        a.shield.visible = false;
        continue;
      }
      a.head.rotation.x = p.b * 0.75;
      a.shield.visible = !!(p.shield || p.safe);
      a.shield.rotation.y = t * 1.6;
      a.body.position.y = Math.sin(t * 5) * 0.012;
      a.legs.forEach(
        (l, i) =>
          (l.rotation.x =
            (i ? 1 : -1) *
            (p.ground ? Math.sin(t * 14) * Math.min(speed, 0.6) : 0.53)),
      );
      for (const leg of a.legs) {
        if (p.slide) leg.rotation.x = 1.27;
        leg.children[0].rotation.x = p.slide
          ? -0.18
          : !p.ground
            ? -0.74
            : Math.min(0, leg.rotation.x) * 1.2;
      }
      const id = [p.kit, 4, 5][p.slot];
      if (a.id !== id) {
        a.mount.clear();
        a.mount.add(equipment(id).clone());
        a.id = id;
      }
      a.mount.rotation.x = p.b + (p.flash || 0) + (p.reload ? 0.65 : 0);
      p.flash = Math.max(0, (p.flash || 0) - dt);
    }
    const id = [me.kit, 4, 5][me.slot],
      m = weapon(id);
    if (held !== m) {
      viewModel.clear();
      viewModel.add(m);
    }
    if (last !== id) {
      last = id;
      swap = 0.28;
    }
    swap = u.fire || zoom || recoil.id === id ? 0 : Math.max(0, swap - dt);
    const moving = me.ground && (u.f || u.r);
    const rushing = me.dashWait > dashCooldown - dashTicks;
    inspection.update(t, id, !!(zoom || me.dead || me.reload || me.slide ||
      u.reload || u.fire || u.run || rushing ||
      (u.slot != null && me.slot !== u.slot)), opts.bob);
    if (inspection.cue) handling(id, inspection.cue);
    aim = T.MathUtils.damp(aim, zoom ? 1 : 0, 23, dt);
    recoil.update(id, dt, aim, opts.bob);
    const gap = Math.round((id === 3 ? 10 : 6) + recoil.gap +
      (moving && u.run ? 2 : 0) - aim * (id === 3 ? 4 : 2));
    if (cross && gap !== lastGap) {
      cross.style.setProperty("--gap", gap + "px");
      lastGap = gap;
    }
    bob += dt * (u.run ? 15 : 10);
    let sway = moving && opts.bob ? Math.sin(bob) * 0.024 * (1 - 0.8 * aim) : 0;
    me.landed = Math.max(0, (me.landed || 0) - dt * 0.36);
    cam.position.set(me.x, eye(me) + sway - (opts.bob ? me.landed : 0), me.z);
    cam.rotation.set(
      u.b,
      -u.a,
      me.slide && opts.bob ? -0.07 * Math.sin(me.slide * 5.45) : 0,
      "YXZ",
    );
    cam.fov = T.MathUtils.lerp(
      cam.fov,
      zoom
        ? id === 2
          ? 28
          : 49
        : opts.fov + (rushing ? 13 : moving && u.run ? 8 : 0),
      Math.min(1, dt * 13),
    );
    m.visible = !me.dead && !(zoom && id === 2);
    const drop = me.reload ? Math.sin((me.reload / 42) * Math.PI) : 0;
    const level = me.reload
      ? 1 - me.reload / 42
      : me.charge
        ? me.charge / 10
        : id === 5 && me.shieldWait
          ? 1 - me.shieldWait / 210
          : me.energy / gear[id][3];
    m.userData.update(
      t,
      me.reload || me.charge || id === 5
        ? Math.round(level * 100) + "%"
        : me.energy,
      level,
      drop,
      id === 5 && !!me.shield,
      inspection,
      me.kills ?? 0,
    );
    m.userData.mechanism(inspection, recoil.back);
    const rhythm = [1, 1.28, 0.78, 0.93, 1.45, 0.65][id];
    const breath = opts.bob ? 0.004 * Math.sin(t * 2.9 * rhythm) : 0;
    const lowered = u.run && moving && !zoom && !u.fire && recoil.id < 0;
    sprint = T.MathUtils.damp(sprint, lowered ? 0.095 * rhythm : 0, lowered ? 16 : 36, dt);
    // The holster is on the right hip. The compact sidearm turns inward
    // while the larger weapons rock outward and settle against the shoulder.
    const draw = opts.bob && !u.fire && recoil.id < 0 && !zoom ? swap / .28 : 0;
    const cant = draw * (id === 4 ? -.47 : id === 5 ? .49 : .25);
    m.position.set(
      (0.243 + sway) * (1 - aim) + inspection.x + draw * .056,
      -0.186 +
        breath + recoil.pitch * 0.095 -
        sprint +
        inspection.y +
        aim * (id === 0 ? 0.065 : id === 5 ? 0 : 0.033) -
        drop * 0.095 -
        swap +
        sway * (1 - aim) -
        (rushing ? 0.05 : 0),
      -0.757 + inspection.z - aim * 0.015 + recoil.back
        - inspection.lift * Math.max(0, .99 / lens.aspect - .92) * .48,
    );
    m.scale.setScalar(0.82 + 0.003 * (me.charge || 0));
    m.rotation.set(
      recoil.pitch - drop * 0.44 + 0.038 * (1 - aim),
      0.275 * (1 - aim) +
        drop * [0.41, -0.23, 0.27, 0.62, 0.32, -0.51][id] +
        inspection.yaw,
      sprint * 3 + recoil.roll +
        drop * (0.52 + id * 0.105) -
        sway * 1.4 +
        inspection.roll + cant,
    );
    if (inspection.tilt) m.rotateOnWorldAxis(axis, inspection.tilt);
    m.updateMatrix();
    m.userData.poseArms(me.skin ?? opts.skin, inspection.reach, inspection.travel);
    if (m.visible && recoil.glow > 0) {
      m.localToWorld(muzzle.position.set(0, 0, m.userData.muzzleZ - 0.025));
      muzzle.scale.setScalar(recoil.glow * 2);
      muzzle.material.color.set(gear[id][2]).lerp(whiteHot, 0.33);
      muzzle.material.rotation = t * 13;
      muzzle.material.opacity = (opts.bob ? 0.91 : 0.52) * (1 - aim * 0.5);
      muzzle.visible = true;
    }
  }
  for (const m of shock)
    if (m.visible) {
      m.scale.addScalar(dt * m.userData.speed);
      m.material.opacity -= dt * 2.8;
      if (m.material.opacity <= 0) m.visible = false;
    }
  beams.update(dt);
  let n = 0;
  for (let i = 0; i < alive; i++) {
    const j = live[i], particle = particles[j];
    const { o, v, ttl } = particle;
    if ((particle.ttl -= dt) <= 0) continue;
    live[n] = j;
    v.y -= dt * 7;
    o.position.addScaledVector(v, dt);
    if (particle.shard) {
      o.quaternion.setFromUnitVectors(axis, heading.copy(v).normalize());
      o.scale
        .set(0.62, 0.62, 3 + ttl * 12)
        .multiplyScalar(Math.min(1, ttl * 6));
      v.multiplyScalar(Math.exp(-dt * 3));
    } else {
      o.rotation.x += dt * 6;
      o.scale.setScalar(Math.min(1, ttl * 5));
    }
    o.updateMatrix();
    sparks.setMatrixAt(n, o.matrix);
    sparks.setColorAt(n++, particle.color);
  }
  sparks.count = alive = n;
  sparks.visible = n > 0;
  if (n) {
    sparks.instanceMatrix.clearUpdateRanges();
    sparks.instanceMatrix.addUpdateRange(0, n * 16);
    sparks.instanceColor!.clearUpdateRanges();
    sparks.instanceColor!.addUpdateRange(0, n * 3);
    sparks.instanceMatrix.needsUpdate = true;
    sparks.instanceColor!.needsUpdate = true;
  }
  cam.updateProjectionMatrix();
  stage.update(cam, t, home, !home && r?.map === "深夜", fr, r?.mode, r?.map, quality, me?.team);
  displayBeacons(home ? null : fr?.beacons, me?.team, fr?.t, t);
  contact.visible = contact.count > 0;
  contact.instanceMatrix.needsUpdate = contact.visible;
  if (quality >= 2) effects!.draw(scene, quality === 3, !home && r?.map === "日落");
  else renderer.render(scene, cam);
  if (!home && !me.dead) {
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(overlay, lens);
    renderer.autoClear = true;
  }
}
