import * as T from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { SSAOPass } from "three/addons/postprocessing/SSAOPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { pilot, device, distant } from "./models";
import { harbor } from "./harbor";
import {
  trace,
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
let resolution = 1,
  slow = 0,
  fast = 0;
export function adapt(fps) {
  if (document.hidden || fps < 1) return;
  slow = fps < 46 ? slow + 1 : 0;
  fast = fps > 57 ? fast + 1 : 0;
  const next =
    slow >= 3
      ? Math.max(0.72, resolution - 0.1)
      : fast >= 6
        ? Math.min(1, resolution + 0.05)
        : resolution;
  if (next !== resolution) {
    resolution = next;
    slow = fast = 0;
    resize();
  }
}
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.17;
renderer.shadowMap.type = T.PCFShadowMap;
const projected = new T.Vector3(),
  zero = new T.Matrix4().makeScale(0, 0, 0);
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(70, 1, 0.045, 300);
cam.rotation.order = "YXZ";
const stage = harbor(scene);
const key = new T.DirectionalLight(0xcceaff, 1.45);
key.position.set(-3, 12, 6);
scene.add(key);
let composer,
  quality = 1;
export function resize(q = quality) {
  quality = q;
  renderer.setPixelRatio(
    Math.min(devicePixelRatio, [0.7, 1, 1.15, 1.55][q]) * resolution,
  );
  renderer.setSize(innerWidth, innerHeight, false);
  cam.aspect = innerWidth / innerHeight;
  lens.aspect = cam.aspect;
  lens.updateProjectionMatrix();
  cam.updateProjectionMatrix();
  renderer.shadowMap.enabled = q >= 2;
  if (q >= 2 && !composer) {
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
    composer.passes[1].enabled = q === 3;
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
const hand = gear.map((_, i) => {
  const g = device(i, true);
  viewModel.add(g);
  g.scale.setScalar(0.82);
  return g;
});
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
contact.frustumCulled = false;
scene.add(contact);
const shadowMatrix = new T.Matrix4();
const silhouettes = [distant(0), distant(1)],
  actors = new Map(),
  cache = new Map(),
  devices = gear.map((_, i) => device(i));
function actor(p, team) {
  const key = team * 3 + p.skin;
  if (!cache.has(key)) cache.set(key, pilot(team, p.skin));
  const base = cache.get(key);
  const label = document.createElement("div");
  label.className = team ? "hostile" : "ally";
  label.hidden = true;
  if (!team) label.append(document.createTextNode(p.name), document.createElement("i"));
  document.getElementById("hud").append(label);
  const rig = base.rig.clone(),
    [body, ...other] = rig.children;
  scene.add(rig);
  const low = silhouettes[team].clone();
  rig.add(low);
  return {
    rig,
    label,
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
  shard: false,
}));
const sparkColor = new T.Color();
const axis = new T.Vector3(0, 0, 1);
const heading = new T.Vector3();
const shock = Array.from({ length: 10 }, () => {
  const m = new T.Mesh(
    new T.RingGeometry(0.94, 1, 32),
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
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
    const j = part++ % 300,
      { o, v } = particles[j];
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
    sparks.setColorAt(
      j,
      sparkColor.set(shard ? (i % 4 ? accent : 0xffffff) : c),
    );
  }
  sparks.instanceColor.needsUpdate = true;
}
export function flash(p, id, rays, self) {
  p.flash = [0.09, 0.058, 0.15, 0.14, 0.08, 0.045][id];
  for (let [x, y, z] of rays) {
    let m = beamPool[ptr++ % beamPool.length],
      a = self
        ? hand[id].visible
          ? cam.localToWorld(hand[id].localToWorld(new T.Vector3(0, 0, hand[id].userData.muzzleZ)))
          : cam.localToWorld(new T.Vector3(0, -0.06, -0.7))
        : new T.Vector3(p.x, eye(p) - 0.3, p.z),
      b = new T.Vector3(x, y, z);
    m.visible = true;
    m.position.lerpVectors(a, b, 0.5);
    m.lookAt(b);
    m.scale.z = a.distanceTo(b);
    m.material.color.set(gear[id][2]);
    m.material.opacity = 1;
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
  aim = 0,
  swap = 0,
  last = -1;
export function render(t, dt, opts, r, fr, ps, me, u, zoom) {
  renderer.info.reset();
  const home = !me || r?.phase === "lobby";
  for (let [id, a] of actors)
    if (
      home ||
      !ps.has(id) ||
      a.key !== Number(r.mode === "FFA" || ps.get(id).team !== me.team) * 3 + ps.get(id).skin
    ) {
      a.label.remove();
      scene.remove(a.rig);
      actors.delete(id);
    }
  for (let [i, h] of heroes.entries()) h.rig.visible = home && i === opts.skin;
  for (let m of hand) m.visible = false;
  contact.count = 0;
  if (home) {
    const h = heroes[opts.skin];
    if (h.selected !== opts.kit) {
      h.mount.clear();
      h.mount.add(devices[opts.kit].clone());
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
      const far = target.distanceTo(cam.position) > [10, 18, 32, 45][quality];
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
        a.mount.add(devices[id].clone());
        a.id = id;
      }
      a.mount.rotation.x = p.b + (p.flash || 0) + (p.reload ? 0.65 : 0);
      p.flash = Math.max(0, (p.flash || 0) - dt);
    }
    const id = [me.kit, 4, 5][me.slot],
      m = hand[id];
    if (
      last !== id ||
      zoom ||
      me.reload ||
      u.fire ||
      me.dead ||
      me.flash ||
      u.run
    )
      me.inspect = 0;
    const phase = me.inspect
      ? Math.min(1, (t - me.inspect) / [2.1, 1.85, 2.5, 2.25, 1.6, 2.4][id])
      : 0;
    const inspect = Math.sin(phase * Math.PI) ** 2;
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
    );
    const rhythm = [1, 1.28, 0.78, 0.93, 1.45, 0.65][id];
    const breath = opts.bob ? 0.004 * Math.sin(t * 2.9 * rhythm) : 0;
    const sprint = u.run && moving && !zoom && !u.fire ? 0.095 * rhythm : 0;
    m.position.set(
      (0.243 + sway) * (1 - aim) - inspect * 0.21,
      -0.186 +
        breath -
        sprint +
        inspect * 0.106 +
        aim * (id === 0 ? 0.065 : 0.033) -
        drop * 0.095 -
        swap +
        sway * (1 - aim) -
        (rushing ? 0.05 : 0),
      -0.757 - inspect * 0.062 - aim * 0.015 + (me.flash || 0) * 0.42,
    );
    m.scale.setScalar(0.82 + 0.003 * (me.charge || 0));
    m.rotation.set(
      (me.flash || 0) - drop * 0.44 + 0.038 * (1 - aim),
      0.275 * (1 - aim) +
        drop * [0.41, -0.23, 0.27, 0.62, 0.32, -0.51][id] +
        inspect * [1.04, 1.18, 0.94, 1.24, 1.14, 0.73][id],
      sprint * 3 +
        drop * (0.52 + id * 0.105) -
        sway * 1.4 +
        inspect * (phase - 0.5) * [1.9, -2.3, 1.4, 2.2, -1.9, 3.8][id],
    );
    m.updateMatrix();
    for (const pose of m.userData.arms) pose();
    me.flash = Math.max(0, (me.flash || 0) - dt);
  }
  for (const m of shock)
    if (m.visible) {
      m.scale.addScalar(dt * m.userData.speed);
      m.material.opacity -= dt * 2.8;
      if (m.material.opacity <= 0) m.visible = false;
    }
  for (let m of beamPool)
    if (m.visible && (m.material.opacity -= dt * 6) < 0) m.visible = false;
  let n = 0;
  for (let [i, { o, v, ttl }] of particles.entries()) {
    if (ttl <= 0) continue;
    v.y -= dt * 7;
    o.position.addScaledVector(v, dt);
    if (particles[i].shard) {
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
    sparks.setMatrixAt(i, o.matrix);
    particles[i].ttl -= dt;
    if (particles[i].ttl <= 0) sparks.setMatrixAt(i, zero);
    n++;
  }
  sparks.visible = !!n;
  sparks.instanceMatrix.needsUpdate = !!n;
  cam.updateProjectionMatrix();
  stage(cam, t, home, !home && r?.map === "深夜", fr, r?.mode, r?.map, quality, me?.team);
  if (!home) {
    cam.updateMatrixWorld();
    const viewer = { x: cam.position.x, y: cam.position.y - 1.55, z: cam.position.z, map: r.map };
    for (const [id, a] of actors) {
      const p = ps.get(id),
        label = a.label;
      label.hidden = true;
      if (!p || p.dead || me.dead || !a.rig.visible) continue;
      const hostile = a.key >= 3;
      projected.copy(a.rig.position);
      // Test the rendered body, never the empty space above a wall.
      projected.y += 1.46 * a.rig.scale.y;
      const d = projected.distanceTo(cam.position);
      if (d < 1.4 || d > (hostile ? 28 : 40)) continue;
      const dir = projected.clone().sub(cam.position).normalize().toArray();
      projected.y += 0.46 * a.rig.scale.y;
      projected.project(cam);
      if (
        projected.z < 0 ||
        projected.z > 1 ||
        Math.abs(projected.x) > 0.97 ||
        Math.abs(projected.y) > 0.91 ||
        trace(viewer, dir, []).dist < d
      )
        continue;
      label.hidden = false;
      label.classList.toggle("compact", d > 14);
      label.style.transform = `translate(${((projected.x + 1) * innerWidth) / 2}px,${((1 - projected.y) * innerHeight) / 2}px) translate(-50%,-100%)`;
      if (!hostile) label.lastChild.style.width = p.hp + "%";
    }
  }
  contact.visible = contact.count > 0;
  contact.instanceMatrix.needsUpdate = contact.visible;
  if (quality >= 2) composer.render();
  else renderer.render(scene, cam);
  if (!home && !me.dead) {
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(overlay, lens);
    renderer.autoClear = true;
  }
}
