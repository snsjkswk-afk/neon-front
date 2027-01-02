import * as T from "three";
import { box, group, bake } from "./models";
import { tube, teal, ink } from "./portCraft";
import { obscured, staticObscured } from "./portSight";
import kitURL from "./port-kit.glb?url";
import { sunset } from "../../shared/sunset.ts";

type Placement = [number, number, number, number?, number?];
const pi = Math.PI;

function sea(root) {
  // A single opaque water surface. The old harbour's planar mirror stays off.
  const time = { value: 0 };
  const material = new T.ShaderMaterial({
    uniforms: { time },
    vertexShader: `
      varying vec3 p;
      void main(){
        vec4 pos=modelMatrix*vec4(position,1.);
        p=pos.xyz;
        gl_Position=projectionMatrix*viewMatrix*pos;
      }`,
    fragmentShader: `
      uniform float time;
      varying vec3 p;
      void main(){
        vec2 d=p.xz;
        vec3 v=normalize(p-cameraPosition);
        float t=time*.85;
        float a=sin(d.y*3.+.84*sin(d.x*1.4+t)+t);
        float b=sin(d.y*7.-t*1.5+sin(d.x*.9+t*1.3)+.41*sin(d.x*2.));
        float c=sin(d.y*12.+d.x*.48+t*1.35);
        float chop=a*.46+b*.36+c*.18;
        float sun=max(0.,dot(normalize(v.xz),normalize(vec2(.34,1.))));
        float path=pow(sun,48.);
        float distanceToEye=length(p-cameraPosition);
        float horizon=smoothstep(16.,102.,distanceToEye);
        float fresnel=pow(clamp(1.+v.y-.13*chop,0.,1.),4.);
        vec3 deep=mix(vec3(.008,.102,.17),vec3(.037,.45,.43),.5+.49*chop);
        vec3 reflection=mix(vec3(.48,.34,.47),vec3(1.,.41,.16),pow(sun,6.));
        vec3 col=mix(deep,reflection,fresnel*.61);
        float aa=clamp(fwidth(chop)*.26,.035,.34);
        float glint=smoothstep(.68-aa,.70+aa,chop+path*.5);
        col+=glint*mix(vec3(.18,.30,.31),vec3(1.52,.92,.34),path)*(1.-horizon);
        float foam=1.-smoothstep(0.,1.25,d.y-31.8+.23*a);
        col=mix(col,vec3(.72,.87,.8),foam*smoothstep(-.36,.57,chop));
        gl_FragColor=vec4(mix(col,vec3(.89,.49,.33)+path*vec3(.3,.29,.12),horizon),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const water = new T.Mesh(new T.PlaneGeometry(286, 246), material);
  water.position.set(0, -1.04, 154.8);
  water.rotation.x = -pi / 2;
  water.renderOrder = 1;
  root.add(water);
  return time;
}

export function waterfrontLife(root, lighting, compile) {
  const time = sea(root);
  const placements: Record<string, Placement[]> = {
    Lamp: [
      [-7.3, 0, -12.2],
      [7.3, 0, -12.2],
      [-7.8, 0, 31.3],
      [7.8, 0, 31.3],
      [-19, 0, 31.35],
      [19, 0, 31.35],
      [-23, 0, -20.2],
      [23, 0, -20.2],
      [-32.4, 0, -21.85],
      [32.4, 0, -21.85],
    ],
    Palm: [
      [-18, 0, 32.45, 2, 1.45],
      [18, 0, 32.45, 0.5, 1.65],
      [-30, 0, 32.6, 0, 1.95],
      [29, 0, 32.6, 3.5, 1.7],
      [-43, 0, 9, 0, 2.4],
      [43, 0, 9, 0.8, 2.3],
      [-43, 0, -8, 2, 1.9],
      [43, 0, -8, 1.2, 2.3],
    ],
    Trawler: [
      [-34, -1.05, 38, 0, 1.34],
      [-25, -1.05, 44, 0.3, 0.85],
      [-11, -1.05, 39.4, 0.1, 1.12],
      [1, -1.05, 38, -0.24, 1.4],
      [23, -1.05, 43, 2.87, 1.04],
      [37, -1.05, 39, 3, 1.62],
      [-37, -1.05, 67, 2, 0.75],
      [15, -1.05, 68, 1.6, 1.5],
    ],
    Scooter: [],
    Vine: [],
    Chair: [],
    Bread: [
      [-12, 0.99, -12],
      [-12, 1, -12.4, 0, 0.8],
      [-19, 1.1, 4.46],
      [-21, 1.1, 4.46],
    ],
    Catch: [
      [39.7, 1.05, 26.5, pi / 2],
      [39.7, 1.05, 28.3, pi / 2],
      [34.2, 1.05, 29.1],
      [35.8, 1.05, 29.1],
      [-14.4, 1.45, 20.28],
      [-14.86, 1.31, 30.45, 0, 0.85],
    ],
    Float: [
      [-11, 1.46, 28.78, pi],
      [-13.86, 1.15, 31.54, pi],
      [11, 1.93, 22.82, pi],
      [-35.92, 1.94, 29.71, pi],
      [28.57, 1.74, 20.41, pi, 0.8],
    ],
    Rack: [
      [-5.51, -3.2, 13.92, -pi / 2],
      [-3.8, -3.2, 13.92, pi / 2],
      [1.51, -3.2, 16.45, -pi / 2],
      [3.19, -3.2, 16.45, pi / 2],
      [-11.5, -3.2, 16.75, pi],
      [-8, -3.2, 12.3],
      [8, -3.2, 17.65, pi],
      [1, -3.2, 12.3],
    ],
  };
  for (const b of sunset) {
    const { x, y, z, k, h, d, w } = b;
    if (k === "scooter")
      placements.Scooter.push([x, 0, z, w > d ? pi : pi / 2]);
    if (k === "parasol")
      for (const s of [-1, 1])
        placements.Chair.push([
          x + s * 0.96,
          y - h / 2,
          z,
          (-s * pi) / 2,
          0.92,
        ]);
    if (["villa", "honey", "rose"].includes(k)) {
      const s = -Math.sign(x);
      placements.Vine.push([
        x + s * (w / 2 + 0.04),
        h - 2.98,
        z - d / 2 + d / (2 * Math.floor(d / 3)),
        (s * pi) / 2,
      ]);
    }
  }
  for (const s of [-1, 1]) {
    placements.Vine.push(
      [s * 17, 4.77, -4.49, 0, 0.91],
      [s * 22.58, 4.4, -4.53, 0, 1.08],
      [s * 11.38, 4.34, -4.49, 0, 0.92],
      [30 + s * 2.7, 4.52, -19.34],
      [s * 30, 3.38, -22.01],
    );
  }
  // Keep the scooter hitboxes visible even while loading or on a failed fetch.
  const proxies = group(root);
  for (const [x, , z, a] of placements.Scooter) {
    const p = group(proxies, x, 0, z);
    p.rotation.y = a;
    box(p, teal, 0, 0.5, 0, 1.41, 0.36, 0.5);
    box(p, ink, -0.33, 0.8, 0, 0.82, 0.26, 0.57);
    box(p, teal, 0.47, 0.84, 0, 0.2, 0.46, 0.65);
    for (const j of [-1, 1])
      tube(p, ink, j * 0.55, 0.25, 0, 0.5, 0.2, 0.5).rotation.x = pi / 2;
    bake(p);
  }
  // One draw per prop type. Only the anchored decorative vessels move.
  const batches = new Map<
    string,
    {
      mesh: T.InstancedMesh;
      matrices: T.Matrix4[];
      slots: Int32Array;
      fixed: { sphere: T.Sphere; box: T.Box3 }[];
    }
  >();
  // Retain the hull, wheelhouse, mast and flag at distance. Small fittings
  // share the same vertex data and are skipped through a shorter index list.
  let trawler: T.BufferGeometry, silhouette: T.BufferGeometry;
  function distantBoat(geo: T.BufferGeometry) {
    const indices: number[] = [],
      index = geo.index!,
      p = geo.attributes.position;
    const a = new T.Vector3(),
      b = new T.Vector3(),
      c = new T.Vector3();
    for (let i = 0; i < index.count; i += 3) {
      const u = index.getX(i),
        v = index.getX(i + 1),
        w = index.getX(i + 2);
      a.fromBufferAttribute(p, u);
      b.fromBufferAttribute(p, v);
      c.fromBufferAttribute(p, w);
      if (
        Math.max(
          a.distanceToSquared(b),
          a.distanceToSquared(c),
          b.distanceToSquared(c),
        ) > 0.32
      )
        indices.push(u, v, w);
    }
    const far = new T.BufferGeometry();
    far.setAttribute("position", p);
    far.setAttribute("color", geo.attributes.color);
    far.setIndex(indices);
    far.boundingSphere = geo.boundingSphere;
    far.boundingBox = geo.boundingBox;
    return far;
  }
  const dummy = new T.Object3D(),
    bounds = new T.Sphere();
  const extent = new T.Box3();
  const clip = new T.Matrix4(),
    view = new T.Frustum();
  function pose([x, y, z, a = 0, s = 1]: Placement, i: number, t?: number) {
    dummy.position.set(
      x,
      t === undefined ? y : y + 0.118 * Math.sin(t * 0.76 + i * 2),
      z,
    );
    dummy.rotation.set(
      t === undefined ? 0 : 0.036 * Math.sin(t * 0.95 + i),
      a,
      t === undefined ? 0 : 0.021 * Math.cos(t * 0.9 + i),
    );
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    return dummy.matrix;
  }
  let lastQuality = -1;
  const previous = new T.Matrix4();
  function cull(cam: T.Camera, quality: number, t: number) {
    cam.updateMatrixWorld();
    view.setFromProjectionMatrix(
      clip.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    );
    const changed = lastQuality !== quality || !previous.equals(clip);
    if (changed) {
      previous.copy(clip);
      lastQuality = quality;
    }
    for (const [name, { mesh, matrices, slots, fixed }] of batches) {
      const boats = name === "Trawler";
      if (!boats && !changed) continue;
      if (boats)
        mesh.geometry =
          quality < 2 && cam.position.z < 7 ? silhouette : trawler;
      const range =
        boats || name === "Palm" || name === "Scooter"
          ? 125
          : name === "Lamp"
            ? 48
            : quality === 0
              ? 12
              : quality === 1
                ? 24
                : 36;
      let count = 0, dirty = false;
      if (
        name !== "Rack" ||
        cam.position.y < 0.1 ||
        (cam.position.y < 2.5 && cam.position.z > 1 && cam.position.z < 21)
      ) {
        for (let i = 0; i < matrices.length; i++) {
          const m = boats ? pose(placements[name][i], i, t) : matrices[i];
          const sphere = boats
            ? bounds.copy(mesh.geometry.boundingSphere!).applyMatrix4(m)
            : fixed[i].sphere;
          if (
            sphere.center.distanceToSquared(cam.position) > range * range ||
            !view.intersectsSphere(sphere)
          )
            continue;
          if (boats) {
            extent.copy(mesh.geometry.boundingBox!).applyMatrix4(m);
            if (obscured(cam.position, extent)) continue;
          } else if (staticObscured(cam.position, fixed[i].box)) continue;
          if (boats || slots[count] !== i) {
            slots[count] = i;
            mesh.setMatrixAt(count, m);
            dirty = true;
          }
          count++;
        }
      }
      mesh.visible = count > 0;
      mesh.count = count;
      if (dirty) mesh.instanceMatrix.needsUpdate = true;
    }
    return changed ? view : null;
  }
  // Link the three prop variants while the kit is in flight. Using the
  // same material objects also avoids one material per prop category.
  const hull = new T.MeshStandardMaterial({
    flatShading: true,
    vertexColors: true,
    roughness: 0.89,
  });
  const solid = lighting.shade(hull.clone());
  const leaves = lighting.shade(hull.clone());
  leaves.side = T.DoubleSide;
  compile(new T.InstancedMesh(new T.BufferGeometry(), [hull, solid, leaves], 0));
  import("three/addons/loaders/GLTFLoader.js")
    .then(({ GLTFLoader }) => new GLTFLoader().loadAsync(kitURL))
    .then(({ scene }) => {
      for (const [name, list] of Object.entries(placements)) {
        const source = scene.getObjectByName(name) as T.Mesh;
        const mat = name === "Trawler" ? hull : name === "Palm" ? leaves : solid;
        if (name !== "Trawler") {
          // The kit only stores position and colour. Shadow facing needs normals.
          if (!source.geometry.attributes.normal) source.geometry.computeVertexNormals();
          for (const point of list) lighting.add(source.geometry, pose(point, 0));
        }
        const mesh = new T.InstancedMesh(source.geometry, mat, list.length);
        mesh.name = name;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        mesh.visible = false;
        mesh.geometry.computeBoundingBox();
        mesh.geometry.computeBoundingSphere();
        if (name === "Trawler") {
          trawler = mesh.geometry;
          silhouette = distantBoat(trawler);
        }
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        root.add(mesh);
        const matrices = list.map((point, i) => pose(point, i).clone());
        batches.set(name, {
          mesh,
          slots: new Int32Array(list.length).fill(-1),
          matrices,
          fixed: name === "Trawler" ? [] : matrices.map((m) => ({
            sphere: mesh.geometry.boundingSphere!.clone().applyMatrix4(m),
            box: mesh.geometry.boundingBox!.clone().applyMatrix4(m),
          })),
        });
      }
      lastQuality = -1;
      proxies.visible = false;
    })
    .catch((e) => console.warn("Port props failed to load", e));
  const wings = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(6 * 6 * 3), 3);
  wings.setAttribute("position", positions);
  const flock = new T.Mesh(
    wings,
    new T.MeshBasicMaterial({ color: 0xffecc6, side: T.DoubleSide }),
  );
  flock.frustumCulled = false;
  root.add(flock);
  return (t: number, quality: number, cam: T.Camera) => {
    time.value = t;
    const current = cull(cam, quality, t);
    flock.visible = quality > 0;
    if (!flock.visible) return current;
    for (let i = 0; i < 6; i++) {
      const a = 0.09 * t + i * 0.21,
        x = 23 * Math.cos(a) + i * 2 - 6,
        y = 8 + 1.1 * i + Math.sin(2 * a),
        z = 42 + 6 * Math.sin(a);
      for (const j of [0, 1]) {
        const k = i * 6 + 3 * j;
        positions.setXYZ(k, x, y, z);
        positions.setXYZ(
          k + 1,
          x + (j ? 1 : -1) * 0.82,
          y + 0.24 + 0.32 * Math.sin(4 * t + i),
          z + 0.26,
        );
        positions.setXYZ(k + 2, x, y + 0.04, z + 0.29);
      }
    }
    positions.needsUpdate = true;
    return current;
  };
}
