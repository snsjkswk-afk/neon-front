import * as T from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { SSAOPass } from "three/addons/postprocessing/SSAOPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { pilot, device, distant } from "./models";
import { harbor } from "./harbor";
import { gear, eye, dashCooldown, dashTicks } from "../../shared/world.ts";
export const renderer = new T.WebGLRenderer({
  canvas: document.querySelector("#world")!,
  antialias: true,
  powerPreference: "high-performance",
});
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.17;
renderer.shadowMap.type = T.PCFShadowMap;
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(70, 1, 0.045, 300);
cam.rotation.order = "YXZ";
const stage = harbor(scene);
const key = new T.DirectionalLight(0xbdefff, 2.1);
key.position.set(-3, 12, 6);
scene.add(key);
let composer,
  quality = 1;
export function resize(q = quality) {
  quality = q;
  renderer.setPixelRatio(Math.min(devicePixelRatio, [0.7, 1, 1.45][q]));
  renderer.setSize(innerWidth, innerHeight, false);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  renderer.shadowMap.enabled = q > 0;
  if (q === 2 && !composer) {
    composer = new EffectComposer(renderer);
    const ao = new SSAOPass(scene, cam, innerWidth, innerHeight, 12);
    ao.kernelRadius = 0.45;
    ao.minDistance = 0.002;
    ao.maxDistance = 0.2;
    composer.addPass(new RenderPass(scene, cam));
    composer.addPass(ao);
    composer.addPass(
      new UnrealBloomPass(
        new T.Vector2(innerWidth, innerHeight),
        0.42,
        0.36,
        0.84,
      ),
    );
    composer.addPass(new OutputPass());
  }
  if (composer) {
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(innerWidth, innerHeight);
  }
}
window.addEventListener("resize", () => resize());
const heroes = [0, 1, 2].map((i) => {
  const h = pilot(0, i, true);
  scene.add(h.rig);
  return h;
});
// Keep the same projected size inside the player's collision radius.
const viewModel = new T.Group();
viewModel.scale.setScalar(0.24);
cam.add(viewModel);
const hand = gear.map((_, i) => {
  const g = device(i, true);
  viewModel.add(g);
  g.scale.setScalar(0.82);
  return g;
});
scene.add(cam);
const silhouettes = [distant(0), distant(1)],
  actors = new Map(),
  cache = new Map(),
  devices = gear.map((_, i) => device(i));
function actor(p, team) {
  const key = team * 3 + p.skin;
  if (!cache.has(key)) cache.set(key, pilot(team, p.skin));
  const base = cache.get(key);
  const rig = base.rig.clone(),
    [body, ...other] = rig.children;
  scene.add(rig);
  const low = silhouettes[team].clone();
  rig.add(low);
  return {
    rig,
    low,
    body,
    legs: other.slice(0, 2),
    shield: other[2],
    head: body.children[0],
    mount: body.children.at(-1),
    prev: 0,
    key,
  };
}
const beamPool = Array.from({ length: 50 }, () => {
  const beam = new T.Mesh(
    new T.BoxGeometry(0.022, 0.022, 1),
    new T.MeshBasicMaterial({ transparent: true }),
  );
  scene.add(beam);
  beam.visible = false;
  return beam;
});
let ptr = 0,
  part = 0;
const sparks = new T.InstancedMesh(
  new T.BoxGeometry(0.065, 0.065, 0.065),
  new T.MeshBasicMaterial(),
  300,
);
sparks.frustumCulled = false;
scene.add(sparks);
const particles = Array.from({ length: 300 }, () => ({
  o: new T.Object3D(),
  v: new T.Vector3(),
  ttl: 0,
}));
export function burst(x, y, z, c, count = 10) {
  for (let i = 0; i < count; i++) {
    const j = part++ % 300,
      { o, v } = particles[j];
    o.position.set(x, y, z);
    v.set(
      Math.random() - 0.5,
      Math.random() - 0.22,
      Math.random() - 0.5,
    ).multiplyScalar(7);
    particles[j].ttl = count > 15 ? 0.65 : 0.22;
    sparks.setColorAt(j, new T.Color(c));
  }
  sparks.instanceColor.needsUpdate = true;
}
export function flash(p, id, rays, self) {
  p.flash = [0.09, 0.058, 0.15, 0.14, 0.08, 0.045][id];
  for (let [x, y, z] of rays) {
    let m = beamPool[ptr++ % beamPool.length],
      a = self
        ? hand[id].visible
          ? hand[id].localToWorld(new T.Vector3(0, 0, -0.36))
          : cam.localToWorld(new T.Vector3(0, -0.06, -0.7))
        : new T.Vector3(p.x, eye(p) - 0.3, p.z),
      b = new T.Vector3(x, y, z);
    m.visible = true;
    m.position.lerpVectors(a, b, 0.5);
    m.lookAt(b);
    m.scale.z = a.distanceTo(b);
    m.material.color.set(gear[id][2]);
    m.material.opacity = 1;
    burst(x, y, z, gear[id][2], 5);
  }
}
export const mouse = { x: 0, y: 0 };
let bob = 0,
  aim = 0,
  swap = 0,
  last = -1;
export function render(t, dt, opts, r, fr, ps, me, u, zoom) {
  const home = !me || r?.phase === "lobby";
  for (let [id, a] of actors)
    if (
      home ||
      !ps.has(id) ||
      a.key !== (r.mode === "FFA" ? 1 : ps.get(id).team) * 3 + ps.get(id).skin
    ) {
      scene.remove(a.rig);
      actors.delete(id);
    }
  for (let [i, h] of heroes.entries()) h.rig.visible = home && i === opts.skin;
  for (let m of hand) m.visible = false;
  if (home) {
    const h = heroes[opts.skin];
    h.rig.position.set(cam.aspect * 0.36, 9, 0);
    h.rig.scale.setScalar(0.89);
    h.rig.rotation.y = 2.58 + mouse.x * 0.09;
    h.body.position.y = 0.009 * Math.sin(t * 2);
    h.head.rotation.y = 0.21 + Math.sin(t * 0.6) * 0.06;
    cam.position.set(
      0.05 * Math.sin(t * 0.3) + mouse.x * 0.055,
      10.09 + mouse.y * 0.045,
      2.96,
    );
    cam.rotation.set(-0.014, 0, 0, "YXZ");
    cam.fov = 35;
  } else {
    for (let p of ps.values()) {
      if (p === me || p.hp == null) continue;
      if (!actors.has(p.id))
        actors.set(p.id, actor(p, r.mode === "FFA" ? 1 : p.team));
      const a = actors.get(p.id),
        g = a.rig;
      g.visible = !p.dead && !p.off;
      if (!g.visible) {
        a.prev = 0;
        continue;
      }
      const target = new T.Vector3(p.x, p.y, p.z),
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
      g.rotation.y = -p.a;
      g.scale.y = p.low ? 0.69 : 1;
      const far = target.distanceTo(cam.position) > [20, 32, 50][quality];
      a.low.visible = far;
      a.body.visible = !far;
      for (let leg of a.legs) leg.visible = !far;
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
      const id = [p.kit, 4, 5][p.slot];
      if (a.id !== id) {
        a.mount.clear();
        a.mount.add(devices[id].clone());
        a.id = id;
      }
      a.mount.rotation.x = p.b + (p.flash || 0) + (p.reload ? 0.65 : 0);
      p.flash = Math.max(0, (p.flash || 0) - dt);
    }
    const id = [me.kit, 4, 5][me.slot],
      m = hand[id];
    if (last !== id) {
      last = id;
      swap = 0.28;
    }
    swap = Math.max(0, swap - dt);
    const moving = me.ground && (u.f || u.r);
    const rushing = me.dashWait > dashCooldown - dashTicks;
    aim = T.MathUtils.damp(aim, zoom ? 1 : 0, 19, dt);
    bob += dt * (u.run ? 15 : 10);
    let sway = moving && opts.bob ? Math.sin(bob) * 0.024 : 0;
    cam.position.set(me.x, eye(me) + sway, me.z);
    cam.rotation.set(u.b, -u.a, 0, "YXZ");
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
    m.userData.meter.children.forEach(
      (part, i) => (part.visible = i < Math.ceil(level * 6)),
    );
    m.position.set(
      (0.278 + sway) * (1 - aim),
      -0.204 +
        aim * 0.04 -
        drop * 0.095 -
        swap +
        sway * (1 - aim) -
        (rushing ? 0.05 : 0),
      -0.635 - aim * 0.08 + (me.flash || 0) * 0.42,
    );
    m.scale.setScalar(0.82 + 0.003 * (me.charge || 0));
    m.rotation.set(
      (me.flash || 0) - drop * 0.44 + 0.067 * (1 - aim),
      0.175 * (1 - aim) + drop * 0.41,
      drop * 0.86 - sway * 1.4,
    );
    me.flash = Math.max(0, (me.flash || 0) - dt);
  }
  for (let m of beamPool)
    if (m.visible && (m.material.opacity -= dt * 6) < 0) m.visible = false;
  let n = 0;
  for (let [i, { o, v, ttl }] of particles.entries()) {
    if (ttl <= 0) continue;
    v.y -= dt * 7;
    o.position.addScaledVector(v, dt);
    o.rotation.x += dt * 6;
    o.scale.setScalar(Math.min(1, ttl * 5));
    o.updateMatrix();
    sparks.setMatrixAt(i, o.matrix);
    particles[i].ttl -= dt;
    if (particles[i].ttl <= 0)
      sparks.setMatrixAt(i, new T.Matrix4().makeScale(0, 0, 0));
    n++;
  }
  sparks.visible = !!n;
  sparks.instanceMatrix.needsUpdate = !!n;
  cam.updateProjectionMatrix();
  stage(cam, t, home, !home && r?.map === "深夜", fr, r?.mode === "ZONE");
  if (quality === 2) composer.render();
  else renderer.render(scene, cam);
}

