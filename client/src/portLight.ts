import * as T from "three";

// A depth atlas shared by all the streets. Only permanent geometry goes
// into it. Actors still use the live shadow pass on high / ultra.
export function portLight(renderer: T.WebGLRenderer) {
  const sun = new T.OrthographicCamera(-54, 54, 43, -43, 1, 164);
  sun.position.set(24, 31, 30).multiplyScalar(1.7);
  sun.lookAt(0, 0, 0);
  sun.updateMatrixWorld();
  const matrix = new T.Matrix4().multiplyMatrices(
    sun.projectionMatrix,
    sun.matrixWorldInverse,
  );
  const scene = new T.Scene();
  const depth = new T.MeshDepthMaterial({
    side: T.BackSide,
    colorWrite: false,
  });
  const atlas = new T.DepthTexture(2048, 1536);
  atlas.compareFunction = T.LessEqualCompare;
  atlas.minFilter = atlas.magFilter = T.LinearFilter;
  const target = new T.WebGLRenderTarget(2048, 1536, {
    depthTexture: atlas,
    format: T.RedFormat,
  });
  let dirty = true;
  renderer.domElement.addEventListener("webglcontextrestored", () => {
    dirty = true;
  });
  function add(geometry: T.BufferGeometry, transform?: T.Matrix4) {
    const caster = new T.Mesh(geometry, depth);
    caster.matrixAutoUpdate = false;
    if (transform) caster.matrix.copy(transform);
    scene.add(caster);
    dirty = true;
  }
  function update() {
    if (!dirty) return;
    const prior = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(target);
      renderer.render(scene, sun);
      dirty = false;
    } finally {
      renderer.setRenderTarget(prior);
    }
  }
  function shade<M extends T.Material>(material: M): M {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.portAtlas = { value: atlas };
      shader.uniforms.portSun = { value: matrix };
      shader.vertexShader =
        `uniform mat4 portSun;
         varying vec3 shadowUV;
         varying float sunFacing;
        ` +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `#include <project_vertex>
          vec4 point = vec4(transformed, 1.);
          vec3 faceDir = normal;
          #ifdef USE_INSTANCING
            point = instanceMatrix * point;
            faceDir = mat3(instanceMatrix) * faceDir;
          #endif
          shadowUV = (portSun * modelMatrix * point).xyz * .5 + .5;
          sunFacing = smoothstep(.02,.54,dot(normalize(mat3(modelMatrix)*faceDir),
                                             normalize(vec3(24.,31.,30.))));`,
        );
      shader.fragmentShader =
        `uniform highp sampler2DShadow portAtlas;
         varying vec3 shadowUV;
         varying float sunFacing;
        ` +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `vec3 uvz = shadowUV;
          uvz.z -= .0008;
          // WebGL2's linear depth comparison already filters four neighbours.
          float lit = texture(portAtlas,uvz);
          float edge = max(abs(uvz.x-.5),abs(uvz.y-.5));
          float shade = (1.-lit) * sunFacing * (1.-smoothstep(.48,.5,edge));
          outgoingLight *= mix(vec3(1.),vec3(.34,.47,.71),shade);
          #include <opaque_fragment>`,
        );
    };
    return material;
  }
  // Compile for the atlas itself. The default framebuffer uses a different
  // colour space and tone-mapping variant, even for a depth-only pass.
  function prepare() {
    const prior = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(target);
      renderer.compile(scene, sun);
    } finally {
      renderer.setRenderTarget(prior);
    }
  }
  return { add, shade, update, prepare };
}
