import * as T from "three";
import { blocks, zones } from "../../shared/world.ts";
import { box, group, bake } from "./models";
export function sign(
  parent,
  text,
  x,
  y,
  z,
  w,
  h,
  angle = 0,
  ink = "#8effff",
  bg = "#10263c",
) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = ink;
  ctx.font = "italic 900 88px Arial";
  ctx.textAlign = "center";
  ctx.fillText(text, 256, 95, 480);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, side: T.DoubleSide }),
  );
  parent.add(m);
  m.position.set(x, y, z);
  m.rotation.y = angle;
}
export function harbor(scene) {
  let seed = 68;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sky = new T.Mesh(
    new T.SphereGeometry(220, 40, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { time: { value: 0 }, night: { value: 0 } },
      vertexShader:
        "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 v;uniform float time,night;
 void main(){
 vec3 d=normalize(v);
 float y=d.y;
 float s=distance(normalize(vec3(.46,.145,-1.)),d);
 vec3 col=mix(vec3(1.,.48,.29),vec3(.32,.35,.58),smoothstep(-.1,.26,y));
 col=mix(col,vec3(.025,.12,.27),smoothstep(.14,.55,y));
 col+=vec3(.78,.35,.04)*exp(-s*5.);
 float line=sin(y*250.+sin(d.x*12.+time*.04)*2.+d.x*20.);
 col+=smoothstep(.73,1.,line)*.11*smoothstep(.1,.5,y)*sin(d.x*8.+time*.06);
 col=mix(col,col*vec3(.085,.18,.37),night);
 if(s<.105&&(y>.137||fract(y*91.)>.25))col=mix(vec3(1.,.94,.68),vec3(.48,.9,1.),night);
 gl_FragColor=vec4(col,1.);
 }`,
    }),
  );
  scene.add(sky);
  const hemi = new T.HemisphereLight(0xcceaff, 0xc89ab2, 1.62),
    sun = new T.DirectionalLight(0xffd4a3, 2.25);
  sun.position.set(24, 40, -30);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -42,
    right: 42,
    top: 42,
    bottom: -42,
    far: 126,
  });
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.normalBias = 0.035;
  scene.add(hemi, sun);
  const sea = group(scene),
    town = group(scene),
    map = group(scene),
    lobby = group(scene);
  const navy = 0x15253d,
    mid = 0x32435e,
    mint = 0x4cfbff,
    amber = 0xff7538;
  box(sea, 0x295279, 0, -4.4, 0, 300, 0.2, 300);
  for (let i = 0; i < 600; i++)
    box(
      sea,
      rand() < 0.66 ? 0x68899f : 0xfca08a,
      rand() * 200 - 100,
      -4.28,
      rand() * 200 - 100,
      1 + rand() * 6,
      0.01,
      0.08,
      true,
    );
  bake(sea);
  const rotors = [];
  for (let i = 0; i < 110; i++) {
    let a = i * 2.4,
      r = 64 + rand() * 60,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r,
      h = 6 + rand() ** 2 * 37,
      w = 3 + rand() * 7;
    box(town, rand() < 0.6 ? navy : mid, x, h / 2 - 5, z, w, h, w);
    box(town, mid, x, h - 4.8, z, w * 0.65, 1, w * 0.65);
    box(town, navy, x, h - 3, z, 0.2, 4, 0.2);
    box(town, amber, x, h - 1, z, 0.27, 0.3, 0.27, true);
    const light = rand() < 0.56 ? mint : amber;
    for (let j = 0; j < h - 2; j += 1.6)
      if (rand() > 0.32) {
        box(town, light, x, j - 3, z, w + 0.08, 0.13, w + 0.08, true);
      }
    box(
      town,
      light,
      x + w * 0.45,
      h * 0.63 - 5,
      z,
      0.19,
      h * 0.69,
      w + 0.18,
      true,
    );
  }
  for (let x of [-48, -23, 6, 43]) {
    let z = -42;
    box(town, 0xbac9d7, x, 6, z, 0.44, 26, 0.44);
    const rotor = group(scene, x, 19, z + 0.3);
    for (let i = 0; i < 3; i++) {
      let a = (i * Math.PI * 2) / 3;
      box(
        rotor,
        0xe7e6ed,
        -4 * Math.sin(a),
        4 * Math.cos(a),
        0,
        0.48,
        8,
        0.2,
      ).rotation.z = a;
    }
    rotors.push(bake(rotor));
  }
  bake(town);
  for (let { x, y, z, w, h, d, k } of blocks) {
    if (k === "glass") {
      const pane = new T.Mesh(
        new T.BoxGeometry(w, h, d),
        new T.MeshPhysicalMaterial({
          color: 0x33daff,
          transparent: true,
          opacity: 0.22,
          roughness: 0.14,
        }),
      );
      map.add(pane);
      pane.position.set(x, y, z);
      box(map, mint, x, y + h / 2, z, w, 0.058, 0.14, true);
      for (let j = -6; j <= 6; j += 2) box(map, navy, j, y, z, 0.08, h, 0.18);
      continue;
    }
    let c = {
      slab: 0x59657a,
      ramp: mid,
      tunnel: mid,
      step: 0x8292a4,
      bridge: navy,
      support: mid,
      car: 0xcaceda,
      wall: mid,
      roof: navy,
      rim: navy,
      crate: 0xb57843,
      cargo: x > 0 ? 0xc1472b : 0x157e99,
    }[k];
    box(map, c, x, y, z, w, h, d);
    const light = x > 0 ? amber : mint;
    if (["rim", "wall", "bridge", "step", "roof", "tunnel"].includes(k))
      box(
        map,
        k === "step" ? 0xffcb79 : light,
        x,
        y + h / 2 - 0.07,
        z,
        w + 0.025,
        0.048,
        d + 0.025,
        true,
      );
    if (k === "car") {
      box(map, navy, x, y + 0.43, z, 2.94, 0.42, 2.06);
      box(map, light, x, y + 0.18, z, 3.05, 0.07, 2.08, true);
      for (let s of [-1, 1])
        for (let j of [-1, 1])
          box(map, navy, x + s, y - 0.34, z + j, 0.6, 0.68, 0.22);
    }
    if (k === "cargo" || k === "crate") {
      for (let s of [-1, 1]) {
        box(map, navy, x, y + s * (h / 2 - 0.09), z, w + 0.09, 0.18, d + 0.09);
        for (let j of [-1, 1])
          box(map, mid, x + (s * w) / 2, y, z + (j * d) / 2, 0.16, h, 0.16);
      }
      for (let i = 0.25; i < w; i += 0.42)
        box(map, c, x - w / 2 + i, y, z, 0.095, h - 0.35, d + 0.09);
      for (let i = 0.25; i < d; i += 0.42)
        box(map, c, x, y, z - d / 2 + i, w + 0.09, h - 0.35, 0.095);
      box(map, light, x, y + h / 2 - 0.26, z, w + 0.12, 0.065, d + 0.12, true);
      if (k === "cargo")
        sign(
          map,
          x > 0 ? "NF / 02" : "NF / 01",
          x,
          y,
          z + d / 2 + 0.06,
          2,
          0.64,
          0,
          "#f8fbff",
        );
    }
    if (k === "wall")
      for (let i = -3; i <= 3; i++)
        box(map, navy, x + i, y, z, 0.1, h, d + 0.12);
  }
  for (let x = -32; x <= 32; x += 2)
    for (let z = -22; z <= 22; z += 2) {
      if (z >= 12 && z <= 18) continue;
      box(map, mid, x, 0.005, z, 0.025, 0.01, 2);
      box(map, mid, x, 0.005, z, 2, 0.01, 0.025);
    }
  for (let s of [-1, 1]) {
    for (let i = -31; i < 32; i += 2)
      box(map, 0xffc66b, i, 0.022, s * 5.6, 1.32, 0.01, 0.09);
    sign(
      map,
      s < 0 ? "01  //  AZURE" : "02  //  EMBER",
      s * 31.73,
      1.83,
      0,
      4,
      1,
      (-s * Math.PI) / 2,
      s < 0 ? "#51ffff" : "#ff7340",
    );
    sign(
      map,
      "NEON  //  HARBOR",
      s * 13,
      1,
      s * 23.74,
      9,
      1.6,
      s < 0 ? 0 : Math.PI,
    );
    for (let j = 0; j < 2; j++) {
      box(map, navy, s * 33.6, 4, j ? 20 : -20, 0.35, 9, 0.35);
      box(map, 0xffe6ba, s * 33.6, 8, j ? 20 : -20, 1, 0.4, 2, true);
    }
  }
  bake(map);
  const points = zones.map(([x, z], i) => {
    const g = group(map, x, 0.05, z);
    const ring = new T.Mesh(
      new T.RingGeometry(3.36, 3.5, 64),
      new T.MeshBasicMaterial({ side: T.DoubleSide }),
    );
    g.add(ring);
    ring.rotation.x = -Math.PI / 2;
    sign(g, "ABC"[i], 0, 2.9, 0, 1, 1);
    return { g, ring };
  });
  box(lobby, navy, 0, 8.88, 1, 12, 0.22, 8);
  for (let i = -8; i <= 8; i++) box(lobby, mid, i * 0.68, 9, 1, 0.026, 0.02, 8);
  for (let s of [-1, 1])
    box(lobby, mint, 0, 9.01, s * 2.7, 12, 0.02, 0.048, true);
  bake(lobby);
  const dust = new T.BufferGeometry();
  dust.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      Array.from({ length: 1800 }, () => rand() * 75 - 37.5),
      3,
    ),
  );
  const bits = new T.Points(
    dust,
    new T.PointsMaterial({ color: 0xffc875, size: 0.06 }),
  );
  scene.add(bits);
  return (cam, t, home, night, state, zone) => {
    map.visible = !home;
    lobby.visible = home;
    sky.position.copy(cam.position);
    sky.material.uniforms.time.value = t;
    sky.material.uniforms.night.value = +night;
    sun.intensity = night ? 0.58 : 2.25 + 0.15 * Math.sin(t * 0.4);
    hemi.intensity = night ? 0.89 : 1.68;
    scene.fog = new T.FogExp2(night ? 0x253258 : 0x997f98, home ? 0.01 : 0.009);
    bits.position.y = Math.sin(t * 0.33) * 2;
    bits.rotation.y = t * 0.016;
    rotors.forEach((o) => (o.rotation.z = t * 0.36));
    points.forEach(({ g, ring }, i) => {
      g.visible = zone;
      ring.material.color.set([mint, amber][state?.z[i]] || 0xffffff);
      g.rotation.y = cam.rotation.y;
    });
  };
}
