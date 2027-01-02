import { freight, skyline } from "./facades";
import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { pads, padsFor, layout, zones, zonesFor, hotspot } from "../../shared/world.ts";
import { buildPort } from "./port";
import { staged } from "./preparation";
import { box, group, bake } from "./models";
import { landmark, dockLights } from "./landmarks";
import { structure, scenery, deck } from "./structures";
import { districtLight, shopWindows } from "./districtGlow";
import { districtSigns } from "./sceneBatch";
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
// Seamless value noise with mipmaps keeps distant banks stable as the view turns.
function cloudField() {
  let seed = 9871;
  const field = new Float32Array(256 * 256);
  for (let size = 8, weight = 0.49; size <= 128; size *= 2, weight *= 0.55) {
    const grid = Float32Array.from({length: size * size},
      () => (seed = seed * 16807 % 2147483647) / 2147483647);
    const at = (x, y) => grid[(y % size) * size + x % size];
    const ease = (x) => x * x * (3 - 2 * x);
    for (let y = 0; y < 256; y++) {
      const v = y * size / 256, j = Math.floor(v), b = ease(v - j);
      for (let x = 0; x < 256; x++) {
        const u = x * size / 256, i = Math.floor(u), a = ease(u - i);
        const top = at(i,j)*(1-a) + at(i+1,j)*a;
        const bottom = at(i,j+1)*(1-a) + at(i+1,j+1)*a;
        field[y*256+x] += (top + (bottom-top)*b) * weight;
      }
    }
  }
  const tex = new T.DataTexture(Uint8Array.from(field, x => Math.min(255,x*240)),256,256,T.RedFormat);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
export function harbor(scene, renderer, compile, qualityLevel) {
  let seed = 68;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sky = new T.Mesh(
    new T.SphereGeometry(220, 40, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        field: { value: cloudField() },
        time: { value: 0 },
        climate: { value: 0 },
        port: { value: 0 },
        linearOutput: { value: false },
      },
      vertexShader:
        "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 v;uniform float time,port,climate;
 uniform bool linearOutput;
 uniform sampler2D field;
 vec3 sunset(vec3 d,float s){
   float h=max(0.,d.y);
   vec3 sky=mix(vec3(1.,.68,.41),vec3(.96,.47,.5),smoothstep(.02,.25,h));
   sky=mix(sky,vec3(.225,.31,.61),smoothstep(.12,.60,h));
   sky=mix(sky,vec3(.055,.18,.39),smoothstep(.46,.97,h));
   float glow=exp(-s*3.);
   sky+=vec3(.51,.41,.13)*glow;
   // Two wind layers projected onto the sky dome, continuous at every heading.
   vec2 uv=d.xz*.12/(h+.17)+vec2(time*.0013,.113);
   float bank=texture2D(field,uv).r;
   float curl=texture2D(field,uv*2.43+.17+time*.00045).r;
   float wisp=texture2D(field,uv*5.8+curl*.045).r;
   float density=bank*.66+curl*.23+wisp*.11;
   float cover=smoothstep(.48,.54,density)*smoothstep(.035,.135,h);
   vec3 shade=mix(vec3(.86,.37,.45),vec3(.33,.29,.53),smoothstep(.07,.5,h));
   vec3 rim=mix(vec3(1.,.57,.39),vec3(1.,.89,.53),glow);
   vec3 cloud=mix(rim,shade,smoothstep(.50,.625,density));
   sky=mix(sky,cloud+glow*vec3(.29,.14,.04),cover*.91);
   sky+=vec3(.42,.19,.045)*exp(-abs(s-.08)*13.);
   // Keep the disc brighter than its halo after filmic tone mapping.
   vec3 disc=linearOutput?vec3(2.1,1.83,1.24):vec3(1.,.98,.81);
   if(linearOutput)sky=min(sky,vec3(1.36,1.05,.9));
   sky=mix(sky,disc,1.-smoothstep(.081,.085,s));
   // Distant islands stay fixed as the wind moves the cloud layers.
   vec2 coast=d.xz*vec2(.58,.37);
   float gap=1.-smoothstep(.05,.31,abs(d.x-.32));
   float farPeak=texture2D(field,coast).r*.18-.025-.067*gap;
   float nearPeak=texture2D(field,coast*1.7+.42).r*.175-.052-.08*gap;
   vec3 haze=vec3(.78,.48,.47)+glow*vec3(.34,.21,.06);
   sky=mix(sky,haze,.66*(1.-smoothstep(farPeak,farPeak+.003,d.y)));
   return mix(sky,haze*vec3(.69,.75,.9),.8*(1.-smoothstep(nearPeak,nearPeak+.002,d.y)));
 }
 vec3 twilight(vec3 d){
   float h=max(0.,d.y);
   vec2 uv=d.xz*.16/(h+.25)+vec2(.001*time,.0);
   float cloud=texture2D(field,uv).r*.78+texture2D(field,uv*3.4).r*.22;
   if(climate==1.){
     vec3 col=mix(vec3(.8,.81,.96),vec3(.06,.14,.32),smoothstep(.01,.58,h));
     float ridge=.43+.09*sin(d.z*6.+time*.06)+.14*(cloud-.45);
     float veil=exp(-abs(h-ridge)*9.)*smoothstep(.16,.45,h);
     col+=vec3(.08,.57,.42)*veil*(.45+cloud);
     return col+vec3(.24,.15,.33)*exp(-abs(h-ridge-.15)*12.);
   }
   bool neon=climate==2.;
   vec3 horizon=neon?vec3(.51,.17,.49):vec3(.21,.35,.55);
   vec3 zenith=neon?vec3(.06,.03,.18):vec3(.014,.036,.12);
   vec3 col=mix(horizon,zenith,smoothstep(-.13,.53,h));
   col+=smoothstep(.47,.72,cloud)*(neon?vec3(.22,.065,.26):vec3(.07,.12,.18));
   float moon=distance(d,normalize(vec3(1.,.55,-.47)));
   col+=vec3(.15,.34,.49)*exp(-moon*6.);
   return mix(col,vec3(.75,.96,1.),1.-smoothstep(.044,.047,moon));
 }
 void main(){
 vec3 d=normalize(v);
 float y=d.y;
 float s=distance(normalize(mix(vec3(.46,.145,-1.),vec3(.34,.16,1.),port)),d);
 vec3 col;
 if(port>.5){
   col=sunset(d,s);
 }else if(climate>0.){
   col=twilight(d);
 }else{
   col=mix(vec3(1.,.57,.32),vec3(.315,.40,.66),smoothstep(-.1,.26,y));
   col=mix(col,vec3(.035,.14,.31),smoothstep(.14,.55,y));
   col+=vec3(.78,.35,.04)*exp(-s*5.);
   float band = y + .017*sin(8.*d.x+time*.02)+.008*sin(19.*d.z);
   float clouds = smoothstep(.35,.94,sin(53.*band+1.4*sin(5.*d.x))* .54+.46);
   col+=vec3(.19,.105,.082)*clouds*smoothstep(.03,.17,y)*(1.-smoothstep(.22,.49,y));
   col+=vec3(.18,.08,.025)*exp(-abs(y-.035)*14.);
   if(s<.105&&(y>.137||fract(y*91.)>.25))col=vec3(1.,.94,.68);
 }
 if(linearOutput)col=pow(max(vec3(0.),col),vec3(2.2));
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
  for (let i = 0; i < 180; i++)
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
  const towers: T.BoxGeometry[] = [];
  for (let i = 0; i < 110; i++) {
    let a = i * 2.4,
      r = 64 + rand() * 60,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r,
      h = 6 + rand() ** 2 * 37,
      w = 3 + rand() * 7;
    const tower = new T.BoxGeometry(w, h, w);
    tower.translate(x, h / 2 - 5, z);
    towers.push(tower);
    const top = h - 5;
    box(town, navy, x, top - 0.1, z, w + 0.08, 0.31, w + 0.08);
    if (i % 3 !== 1) box(town, mid, x, top + 0.48, z, w * 0.69, 1.1, w * 0.72);
    if (i % 3 === 0) {
      box(town, navy, x, top + 2.2, z, 0.16, 3, 0.16);
      box(town, amber, x, top + 3.78, z, 0.26, 0.26, 0.26, true);
    }
    if (i % 4 === 0)
      box(town, amber, x, top - 1.6, z, w + 0.1, 0.12, w + 0.1, true);
  }
  skyline(town, towers);
  for (let x of [-48, -23, -4, 43]) {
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
  const portBuild = staged(function* () {
    // Keep the partial map outside the scene, even during a live lobby preview.
    const map = new T.Group();
    const vehicle = group(map);
    compile(sky);
    const detail = yield* buildPort(map, sign, renderer, compile, qualityLevel());
    return { map, vehicle, detail };
  });
  function* preparePort(camera, quality) {
    while (!portBuild.advance()) yield;
    const { map, detail } = portBuild.get();
    detail.update(camera, quality, 0, true);
    yield;
    compile(map);
    yield;
    const textures = new Set<T.Texture>();
    map.traverse((m) => {
      const texture = (m as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>).material?.map;
      if (texture) textures.add(texture);
    });
    for (const texture of textures) {
      yield;
      renderer.initTexture(texture);
    }
    return detail.shadow;
  }
  function build(name) {
    if (name === "日落") {
      const district = portBuild.get();
      return district;
    }
    const signs = districtSigns(), sign = signs.add;
    const map = new T.Group(),
      city = name === "天际都市",
      ice = name === "极地基地";
    const dock = name === "深夜";
    const vehicle = group(map);
    if (city) {
      const skylineBlocks: T.BoxGeometry[] = [];
      for (let s of [-1, 1])
        for (let i = -3; i <= 3; i++) {
          const x = i * 13,
            z = s * (35 + Math.abs(i % 2) * 7),
            h = 22 + rand() * 48;
          const tower = new T.BoxGeometry(10, h, 10);
          tower.translate(x, h / 2 - 8, z);
          skylineBlocks.push(tower);
          for (let y = 2; y < h - 8; y += 7.5) {
            box(map, navy, x, y, z, 10.25, 0.65, 10.25);
            box(
              map,
              i % 2 ? mint : 0xf975de,
              x,
              y + 0.3,
              z,
              10.28,
              0.053,
              10.28,
              true,
            );
          }
          box(map, 0xff46ce, x + 4, 8, z, 0.23, 32, 10.3, true);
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
      skyline(map, skylineBlocks);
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
      for (const car of [-1,0,1]) {
        const x = car*6.4;
        box(vehicle,0x41456d,x,0,0,6.2,1.76,2.25,false,.22);
        box(vehicle,mint,x,-.48,0,6.22,.08,2.3,true);
        for(let i=-2;i<=2;i++)
          box(vehicle,i===0?0xff8f60:0x92ecff,x+i*1.12,.18,0,.88,.64,2.28,true);
      }
      box(map,navy,0,6.93,-26,110,.34,2.6);
      box(map,mint,0,6.93,-26,110,.074,2.65,true);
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
    } else if (dock) {
      dockLights(map);
      box(vehicle,navy,0,0,0,12,2,3);
      box(vehicle,mint,0,.52,0,12,.11,3.05,true);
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
    if (!dock) scenery(map, city, ice);
    for (const b of layout(name)) {
      if (landmark(map, b, sign)) continue;
      if (structure(map, b, city, ice, sign)) continue;
      const { x, y, z, w, h, d, k } = b;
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
      if (k === "bridge" || k === "roof") {
        const n = Math.ceil(w / 2);
        for (let i = 0; i < n; i++) {
          const midX = x + w * ((i + 0.5) / n - 0.5);
          box(map, 0x647792, midX, y, z, w / n - 0.09, h * 0.59, d + 0.038);
          box(map, navy, midX, y, z, w / n - 0.23, h * 0.36, d + 0.049);
          if (i % 3 === 0)
            box(map, 0xffb654, midX, y, z, 0.59, h * 0.17, d + 0.057, true);
        }
      }
      if (k === "step")
        box(map, 0x22344b, x, y + h / 2 - 0.12, z, w + 0.028, 0.061, d + 0.03);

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
      }
      if (k === "wall" || k === "rim") {
        const long = w > d,
          span = Math.max(w, d),
          segments = Math.ceil(span / 3.2);
        for (let i = 0; i < segments; i++) {
          const offset = span * ((i + 0.5) / segments - 0.5);
          const cx = x + (long ? offset : 0),
            cz = z + (long ? 0 : offset);
          box(
            map,
            navy,
            cx,
            y,
            cz,
            long ? 0.15 : w + 0.08,
            h,
            long ? d + 0.08 : 0.15,
          );
          box(
            map,
            light,
            cx,
            y + 0.21 * h,
            cz,
            long ? 0.17 : w + 0.09,
            0.38,
            long ? d + 0.09 : 0.17,
            true,
          );
        }
        box(map, navy, x, 0.18, z, w + 0.09, 0.36, d + 0.09);
        box(map, 0x657d97, x, h - 0.23, z, w + 0.08, 0.18, d + 0.08);
      }
    }
    freight(map, layout(name), city, ice);
    deck(map, layout(name), city, ice,dock);
    for (let s of [-1, 1]) {
      for (let i = -31; i < 32; i += 2)
        box(
          map,
          ice ? 0x527287 : city ? 0x78b7e1 : 0xffc66b,
          i,
          0.022,
          s * (ice ? 1.9 : 5.6),
          ice ? 0.67 : 1.32,
          0.01,
          0.09,
        );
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
        ice ? "ARCTIC  //  07" : city ? "SKYLINE" : dock ? "DRY DOCK  //  04" : "NEON  //  HARBOR",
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
    signs.build(map);
    if (city) shopWindows(map, layout(name));
    const illuminate = districtLight(renderer, map, layout(name), city || dock);
    return { map, vehicle, illuminate };
  }
  const pad = new T.Group();
  {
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
  const launchers = new T.InstancedMesh(
    (pad.children[0] as T.Mesh).geometry,
    (pad.children[0] as T.Mesh).material,
    pads.length,
  );
  map.add(launchers);
  const padMatrix = new T.Matrix4();
  let currentPads: ReturnType<typeof padsFor> | undefined;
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
  let mounted: T.Group | undefined;
  let shadowAt = -Infinity, reflectedAt = -Infinity, tNow = 0;
  const reflectedPosition = new T.Vector3(), reflectedRotation = new T.Quaternion();
  sun.shadow.autoUpdate = false;
  renderer.domElement.addEventListener("webglcontextrestored", () => {
    shadowAt = reflectedAt = -Infinity;
  });
  const update = (cam, t, home, night, state, zone, name, quality, myTeam = 0) => {
    const water = quality === 3 && !home && name !== "天际都市" && name !== "日落";
    if (water && !reflection) {
      reflection = new Reflector(new T.PlaneGeometry(250, 250), {
        textureWidth: 512,
        textureHeight: 512,
        color: 0x446a89,
        clipBias: 0.005,
      });
      reflection.rotation.x = -Math.PI / 2;
      reflection.position.y = -4.23;
      // Reuse the texture with its original projection matrix between updates.
      // Force a fresh view on sharp turns, teleports or a map change.
      const capture = reflection.onBeforeRender.bind(reflection);
      reflection.onBeforeRender = (gpu, world, camera, ...args) => {
        if (tNow >= reflectedAt && tNow - reflectedAt < 1 / 45 &&
            camera.position.distanceToSquared(reflectedPosition) < .09 &&
            Math.abs(camera.quaternion.dot(reflectedRotation)) > .9992) return;
        reflectedAt = tNow;
        reflectedPosition.copy(camera.position);
        reflectedRotation.copy(camera.quaternion);
        capture(gpu, world, camera, ...args);
      };
      scene.add(reflection);
    }
    tNow = t;
    if (reflection) reflection.visible = water;
    if (!water) reflectedAt = -Infinity;

    const ice = name === "极地基地",
      city = name === "天际都市";
    const id = name ?? "日落";
    const nextPads = padsFor(name);
    if (nextPads !== currentPads) {
      currentPads = nextPads;
      nextPads.forEach(([x, z], i) =>
        launchers.setMatrixAt(i, padMatrix.makeTranslation(x, .036, z)));
      launchers.instanceMatrix.needsUpdate = true;
      launchers.computeBoundingSphere();
    }
    const port = !home && id === "日落";
    if (!home && !districts.has(id)) districts.set(id, build(id));
    const active = home ? undefined : districts.get(id);
    // Three traverses invisible descendants for world matrices. Keep the
    // cached maps, but attach only the current one to the scene graph.
    if (mounted !== active?.map) {
      mounted?.removeFromParent();
      mounted = active?.map;
      if (mounted) scene.add(mounted);
      shadowAt = reflectedAt = -Infinity;
    }
    // Only the sun's depth pass is rate-limited. Player poses, contact
    // shadows and the camera still follow every animation frame.
    if (quality < 2) shadowAt = -Infinity;
    else if (t < shadowAt || t - shadowAt >= 1 / 60 - .0001) {
      sun.shadow.needsUpdate = true;
      shadowAt = t;
    }
    if (port) active.detail.update(cam, quality, t);
    else if (!home) active.illuminate(quality, t);
    active?.vehicle.position.set(
      city ? ((t * 9) % 112) - 56 : ((t * 6) % 164) - 104,
      city ? 8.04 : 1.25,
      city ? -26 : 28,
    );
    // The port renders its own water. Shade ocean and sky after opaque streets.
    sea.visible = !city && !port;
    sky.renderOrder = 2;
    town.visible = !ice && !port;
    sun.color.set(port ? 0xffca8a : ice ? 0xc5ecff : city ? 0xfbb2ef : 0xffd4a3);
    rotors.forEach((o) => (o.visible = !port && !ice && !city && !night));
    bits.visible = !port;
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
        (state.object.y ?? 0) + 2.15 + Math.sin(t * 3) * 0.13,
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
    sky.material.uniforms.port.value = +port;
    sky.material.uniforms.climate.value = home ? 0 : ice ? 1 : city ? 2 : night ? 3 : 0;
    sky.material.uniforms.linearOutput.value = !home && quality >= 2;
    sun.position.set(24, port ? 31 : 40, port ? 30 : -30);
    sun.intensity = port ? 2.05 : night ? 0.74 : 2.65 + 0.15 * Math.sin(t * 0.4);
    hemi.intensity = port ? 1.08 : night ? 1.06 : 1.45;
    scene.fog ??= new T.FogExp2();
    scene.fog.color.set(port ? 0xf3ba98 : ice ? 0xd5f0ff : night ? 0x253258 : 0xa190ab);
    scene.fog.density = ice ? 0.019 : night ? 0.011 : 0.012;
    bits.position.y = Math.sin(t * 0.33) * 2;
    bits.rotation.y = t * 0.016;
    rotors.forEach((o) => (o.rotation.z = t * 0.36));
    points.forEach(({ g, ring }, i) => {
      const [x,z] = zonesFor(name)[i];
      g.position.set(x,.05,z);
      g.visible =
        zone === "ZONE" ||
        (zone === "HOT" && hotspot(state?.t ?? 0).index === i);
      ring.material.color.set(
        state?.z[i] >= 0 ? (state.z[i] === myTeam ? mint : amber)
          : (zone === "HOT" ? 0xffce56 : 0xffffff),
      );
      g.rotation.y = cam.rotation.y;
    });
  };
  return { update, preparePort };
}
