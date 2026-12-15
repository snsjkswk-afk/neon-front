import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { pads, layout, zones, hotspot } from "../../shared/world.ts";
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
  let reflection;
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
  const districts = new Map();
  function build(name) {
    const map = group(scene),
      city = name === "天际都市",
      ice = name === "极地基地";
    const vehicle = group(map);
    if (city) {
      for (let s of [-1, 1])
        for (let i = -3; i <= 3; i++) {
          const x = i * 13,
            z = s * (35 + Math.abs(i % 2) * 7),
            h = 22 + rand() * 48;
          box(map, 0x242046, x, h / 2 - 8, z, 10, h, 10);
          for (let y = 0; y < h - 8; y += 1.5)
            box(
              map,
              y % 3 ? 0x5c86bf : 0x4f407c,
              x,
              y,
              z,
              10.1,
              0.53,
              10.1,
              true,
            );
          box(map, 0xff46ce, x + 4, 8, z, 1, 32, 10.3, true);
          sign(
            map,
            i % 2 ? "LUNA  /  09" : "SKYLINE",
            x,
            8,
            z - s * 5.25,
            9,
            3,
            s > 0 ? Math.PI : 0,
            "#ff7ffb",
            "#211536",
          );
        }
      for (let s of [-1, 1]) {
        box(map, 0x282444, s * 12, 12, 0, 3, 0.55, 75);
        box(map, 0x7865ff, s * 12, 12, 0, 3.15, 0.12, 76, true);
        for (let i = -1; i <= 1; i++)
          sign(
            map,
            "NIGHT    MARKET",
            s * 35,
            6,
            i * 13,
            11,
            3,
            (-s * Math.PI) / 2,
            "#6fffff",
            "#321957",
          );
      }
      box(vehicle, 0x43365c, 0, 0, 0, 6, 0.94, 2);
      box(vehicle, mint, 0, 0.42, 0, 5, 0.36, 2.14, true);
      box(vehicle, 0xff4f8b, -4, 0, 0, 3, 0.12, 1, true);
    } else if (ice) {
      const glacier = new T.MeshStandardMaterial({
        color: 0xbadffa,
        flatShading: true,
      });
      for (let i = 0; i < 58; i++) {
        const a = i * 2.4,
          m = new T.Mesh(new T.IcosahedronGeometry(1, 0), glacier);
        m.position.set(
          Math.cos(a) * (48 + rand() * 22),
          -4,
          Math.sin(a) * (36 + rand() * 20),
        );
        m.scale.set(8, 9 + rand() * 36, 9);
        m.rotation.z = rand() * 0.48;
        map.add(m);
      }
      for (let s of [-1, 1]) {
        box(map, 0xd2eeff, s * 39, 3, 0, 8, 10, 29);
        for (let i = 0; i < 4; i++)
          box(map, 0x263955, s * 39, i * 1.8, 0, 8.2, 0.82, 28);
        sign(
          map,
          "POLAR   //   LAB 07",
          s * 34.8,
          6,
          0,
          15,
          3,
          (-s * Math.PI) / 2,
          "#ffc053",
        );
        for (let i = 0; i < 4; i++)
          box(map, 0xff9739, s * 34.8, 4, i * 6 - 9, 0.3, 0.25, 4, true);
      }
    } else {
      for (let s of [-1, 1]) {
        box(map, 0xf88731, s * 39, 8, -14, 1.5, 24, 1.5);
        box(map, 0xe67325, s * 31, 19, -14, 30, 1, 1);
        box(map, 0xffb737, s * 35, 17, -14, 10, 0.56, 0.65).rotation.z =
          s * 0.47;
        for (let j of [-1, 1])
          box(map, navy, s * 20 + j, 14, -14, 0.07, 10, 0.07);
        box(map, mid, s * 20, 9, -14, 5, 2, 2);
      }
      for (let i = 0; i < 6; i++) {
        box(vehicle, i % 2 ? 0xf16539 : 0x184970, i * 8, 0, 0, 7.8, 2.6, 3);
        box(vehicle, mint, i * 8, 0.4, 0, 7.84, 0.2, 3.1, true);
      }
    }
    bake(vehicle);
    for (let { x, y, z, w, h, d, k } of layout(name)) {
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
      if (ice)
        c = k === "slab" ? 0xd3e7ef : k === "cargo" ? 0x71a4ba : 0x819db6;
      if (city)
        c = k === "slab" ? 0x343157 : k === "cargo" ? 0x633f97 : 0x34395b;
      box(map, c, x, y, z, w, h, d);
      if (k === "cargo" && (city || ice)) {
        box(
          map,
          city ? 0x191733 : 0x224966,
          x,
          1.59,
          z,
          w + 0.03,
          0.88,
          d + 0.03,
        );
        box(
          map,
          city ? 0xff65d7 : 0xffaa43,
          x,
          1.1,
          z,
          w + 0.06,
          0.09,
          d + 0.06,
          true,
        );
        sign(
          map,
          city ? "NOVA / STORE" : "LAB 07",
          x,
          1.55,
          z + d / 2 + 0.04,
          Math.min(3, w),
          0.7,
        );
        continue;
      }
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
          box(
            map,
            navy,
            x,
            y + s * (h / 2 - 0.09),
            z,
            w + 0.09,
            0.18,
            d + 0.09,
          );
          for (let j of [-1, 1])
            box(map, mid, x + (s * w) / 2, y, z + (j * d) / 2, 0.16, h, 0.16);
        }
        for (let i = 0.25; i < w; i += 0.42)
          box(map, c, x - w / 2 + i, y, z, 0.095, h - 0.35, d + 0.09);
        for (let i = 0.25; i < d; i += 0.42)
          box(map, c, x, y, z - d / 2 + i, w + 0.09, h - 0.35, 0.095);
        box(
          map,
          light,
          x,
          y + h / 2 - 0.26,
          z,
          w + 0.12,
          0.065,
          d + 0.12,
          true,
        );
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
        ice ? "ARCTIC  //  07" : city ? "SKYLINE" : "NEON  //  HARBOR",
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
    return { map, vehicle };
  }
  for (const [x, z] of pads) {
    const pad = group(map, x, 0.036, z);
    for (const r of [1.1, 1.35]) {
      const rim = new T.Mesh(
        new T.RingGeometry(r - 0.072, r, 32),
        new T.MeshBasicMaterial({ color: 0x56ffe0 }),
      );
      rim.rotation.x = -Math.PI / 2;
      pad.add(rim);
    }
    for (let i = 0; i < 2; i++)
      for (let s of [-1, 1])
        box(
          pad,
          0x79ffdf,
          s * 0.28,
          0,
          0.41 * i - 0.19,
          0.69,
          0.022,
          0.105,
          true,
        ).rotation.y = -s * 0.52;
    bake(pad);
  }
  const relic = new T.Mesh(
    new T.OctahedronGeometry(0.54),
    new T.MeshStandardMaterial({
      color: 0xffb628,
      emissive: 0xba4d00,
      metalness: 0.4,
    }),
  );
  const orbit = new T.Mesh(
    new T.TorusGeometry(0.78, 0.034, 8, 32),
    new T.MeshBasicMaterial({ color: 0xffdc6b }),
  );
  relic.add(orbit);
  scene.add(relic);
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
  return (cam, t, home, night, state, zone, name, quality) => {
    if (quality === 3 && !reflection) {
      reflection = new Reflector(new T.PlaneGeometry(250, 250), {
        textureWidth: 512,
        textureHeight: 512,
        color: 0x446a89,
        clipBias: 0.005,
      });
      reflection.rotation.x = -Math.PI / 2;
      reflection.position.y = -4.23;
      scene.add(reflection);
    }
    if (reflection)
      reflection.visible = quality === 3 && !home && name !== "天际都市";

    const ice = name === "极地基地",
      city = name === "天际都市";
    const id = ice || city ? name : "港湾";
    if (!districts.has(id)) districts.set(id, build(name));
    for (const [k, d] of districts) d.map.visible = k === id && !home;
    const v = districts.get(id).vehicle;
    v.position.set(
      city ? ((t * 9) % 112) - 56 : ((t * 6) % 164) - 104,
      city ? 8 + Math.sin(t) : 1.25,
      city ? -19 : 28,
    );
    sea.visible = !city;
    town.visible = !ice;
    sun.color.set(ice ? 0xc5ecff : city ? 0xfbb2ef : 0xffd4a3);
    rotors.forEach((o) => (o.visible = !ice && !city));
    bits.material.size = ice ? 0.125 : 0.048;
    bits.material.color.set(ice ? 0xffffff : 0xffc875);
    if (ice) {
      const pos = dust.attributes.position;
      for (let i = 0; i < pos.count; i++)
        pos.setY(i, ((((i * 13.751 - t * 2.5) % 34) + 34) % 34) - 3);
      pos.needsUpdate = true;
    }
    relic.visible = !home && !!state?.object;
    if (relic.visible) {
      relic.position.set(
        state.object.x,
        2.15 + Math.sin(t * 3) * 0.13,
        state.object.z,
      );
      relic.rotation.set(0.4, t * 1.8, 0.4);
      orbit.rotation.x = t;
    }
    night = night || city;
    map.visible = !home;
    lobby.visible = home;
    sky.position.copy(cam.position);
    sky.material.uniforms.time.value = t;
    sky.material.uniforms.night.value = +night;
    sun.intensity = night ? 0.58 : 2.25 + 0.15 * Math.sin(t * 0.4);
    hemi.intensity = night ? 0.89 : 1.68;
    scene.fog ??= new T.FogExp2();
    scene.fog.color.set(ice ? 0xd5f0ff : night ? 0x253258 : 0x997f98);
    scene.fog.density = ice ? 0.021 : 0.009;
    bits.position.y = Math.sin(t * 0.33) * 2;
    bits.rotation.y = t * 0.016;
    rotors.forEach((o) => (o.rotation.z = t * 0.36));
    points.forEach(({ g, ring }, i) => {
      g.visible =
        zone === "ZONE" ||
        (zone === "HOT" && hotspot(state?.t ?? 0).index === i);
      ring.material.color.set(
        [mint, amber][state?.z[i]] || (zone === "HOT" ? 0xffce56 : 0xffffff),
      );
      g.rotation.y = cam.rotation.y;
    });
  };
}
