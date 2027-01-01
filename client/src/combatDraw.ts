import * as T from "three";

// Keep animation on the original rigs. Group their baked opaque parts by
// material only after Three has updated all joint matrices for this frame.
function batch(scene: T.Scene, part: T.Mesh) {
  const ids = new Map<T.BufferGeometry, number>();
  // Six pilot variants, distant silhouettes and the complete weapon set use
  // 78,264 opaque and 10,368 emissive vertices. Avoid a first-fight resize
  // and copying both buffers. Keep growth for future models.
  let capacity = part.castShadow ? 81920 : 12288;
  let slots = 256,
    allocated = 0,
    used = 0;
  const mesh = new T.BatchedMesh(slots, capacity, 0, part.material);
  mesh.castShadow = part.castShadow;
  mesh.receiveShadow = part.receiveShadow;
  mesh.sortObjects = false;
  // Let BatchedMesh cull each part separately for the eye and the shadow pass.
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  function register(g: T.BufferGeometry) {
    let id = ids.get(g);
    if (id === undefined) {
      const n = g.attributes.position.count;
      if (mesh.unusedVertexCount < n) {
        capacity = Math.max(capacity * 2, capacity + n);
        mesh.setGeometrySize(capacity, 0);
      }
      id = mesh.addGeometry(g);
      ids.set(g, id);
    }
    return id;
  }
  function add(part: T.Mesh) {
    const id = register(part.geometry);
    if (used === allocated) {
      if (used === slots) mesh.setInstanceCount((slots *= 2));
      mesh.addInstance(id);
      allocated++;
    } else {
      mesh.setGeometryIdAt(used, id);
      mesh.setVisibleAt(used, true);
    }
    mesh.setMatrixAt(used++, part.matrixWorld);
    part.visible = false;
  }
  function finish() {
    for (let i = used; i < allocated; i++) mesh.setVisibleAt(i, false);
    mesh.visible = used > 0;
    used = 0;
  }
  return { add, finish, register, mesh };
}

export function batchPlayers(
  scene: T.Scene,
  camera: T.Camera,
  actors: Map<string, { rig: T.Group }>,
  enabled: () => boolean,
) {
  const hidden: T.Mesh[] = [];
  const batches = new Map<T.Material, ReturnType<typeof batch>>();
  function groupFor(node: T.Object3D) {
    const part = node as T.Mesh;
    if (
      !part.isMesh ||
      Array.isArray(part.material) ||
      part.material.transparent ||
      !part.material.vertexColors ||
      part.geometry.index
    )
      return;
    const material = part.material;
    let group = batches.get(material);
    if (!group) batches.set(material, (group = batch(scene, part)));
    return group;
  }
  function collect(node: T.Object3D) {
    const group = groupFor(node);
    if (!group) return;
    group.add(node as T.Mesh);
    hidden.push(node as T.Mesh);
  }
  scene.onBeforeRender = (_renderer, _scene, view) => {
    // Reflections reuse the same poses. A rig only contains its active LOD.
    if (view !== camera) return;
    if (enabled()) {
      for (const { rig } of actors.values()) rig.traverseVisible(collect);
    }
    for (const group of batches.values()) group.finish();
  };
  // Restore the rig even if the next frame changes quality, weapon or LOD.
  scene.onAfterRender = (_renderer, _scene, view) => {
    if (view !== camera) return;
    for (const part of hidden) part.visible = true;
    hidden.length = 0;
  };
  // Register shared geometry but never submit a live instance from the menu.
  return (model: T.Object3D, compile: (mesh: T.Mesh) => void) => {
    if (!enabled()) return;
    const oldSize = batches.size;
    model.traverse((node) => {
      groupFor(node)?.register((node as T.Mesh).geometry);
    });
    if (batches.size !== oldSize)
      for (const group of batches.values()) compile(group.mesh);
  };
}

// One transparent draw for all shots. Each instance has its own fade and
// colour; the thin hot core tapers into a softer tail along the shot.
export function tracers(scene: T.Scene) {
  const limit = 50;
  const geometry = new T.BoxGeometry(0.022, 0.022, 1);
  const opacity = new T.InstancedBufferAttribute(new Float32Array(limit), 1);
  geometry.setAttribute("fade", opacity);
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      attribute float fade;
      varying vec4 ray;
      void main() {
        float head = position.z + .5;
        ray = vec4(instanceColor, fade * (.45 + .55 * head));
        vec3 p = vec3(position.xy * (.58 + .56 * head), position.z);
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `
      varying vec4 ray;
      void main() {
        gl_FragColor = ray;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new T.InstancedMesh(geometry, material, limit);
  mesh.setColorAt(0, new T.Color());
  mesh.frustumCulled = mesh.visible = false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(mesh);
  const pool = Array.from({ length: limit }, () => ({
    pose: new T.Object3D(),
    color: new T.Color(),
    alpha: 0,
  }));
  let cursor = 0;
  function launch(
    from: T.Vector3,
    to: T.Vector3,
    width: number,
    color: number,
    alpha: number,
  ) {
    const beam = pool[cursor++ % limit];
    beam.pose.position.lerpVectors(from, to, 0.5);
    beam.pose.lookAt(to);
    beam.pose.scale.set(width, width, from.distanceTo(to));
    beam.pose.updateMatrix();
    beam.color.set(color);
    beam.alpha = alpha;
  }
  function update(dt: number) {
    let n = 0;
    for (const beam of pool) {
      if (beam.alpha <= 0 || (beam.alpha -= dt * 6) <= 0) continue;
      mesh.setMatrixAt(n, beam.pose.matrix);
      mesh.setColorAt(n, beam.color);
      opacity.setX(n++, beam.alpha);
    }
    mesh.count = n;
    mesh.visible = n > 0;
    if (n) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
      opacity.needsUpdate = true;
    }
  }
  return { launch, update, mesh };
}
