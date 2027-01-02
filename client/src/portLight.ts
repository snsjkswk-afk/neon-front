import * as T from "three";

// A depth atlas shared by all the streets. Only permanent geometry goes
// into it. Actors still use the live shadow pass on high / ultra.
export function portLight(renderer: T.WebGLRenderer, spill?: T.Texture, wet = false) {
  const port = !spill;
  const direction = port ? new T.Vector3(24, 31, 30) : new T.Vector3(24, 40, -30);
  const quality = { value: 1 };
  const sun = new T.OrthographicCamera(-54, 54, 43, -43, 1, 164);
  sun.position.copy(direction).multiplyScalar(1.7);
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
  const width = port ? 2048 : 1280, height = port ? 1536 : 1024;
  const atlas = new T.DepthTexture(width, height);
  atlas.compareFunction = T.LessEqualCompare;
  atlas.minFilter = atlas.magFilter = T.LinearFilter;
  const target = new T.WebGLRenderTarget(width, height, {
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
  function update(level?: number) {
    if (level !== undefined) quality.value = level;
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
    material.customProgramCacheKey = () => port ? "sunset-v2" : wet ? "wet-v2" : "snow-v2";
    material.onBeforeCompile = (shader) => {
      shader.uniforms.districtQuality = quality;
      shader.uniforms.districtDirection = { value: direction };
      shader.uniforms.shadowStep = { value: new T.Vector2(0.7 / width, 0.7 / height) };
      if (spill) shader.uniforms.streetLight = { value: spill };
      shader.uniforms.portAtlas = { value: atlas };
      shader.uniforms.portSun = { value: matrix };
      shader.vertexShader =
        `uniform mat4 portSun;
         uniform vec3 districtDirection;
         varying vec3 districtPos;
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
          districtPos = (modelMatrix * point).xyz;
          shadowUV = (portSun * vec4(districtPos, 1.)).xyz * .5 + .5;
          sunFacing = smoothstep(.02,.54,dot(normalize(mat3(modelMatrix)*faceDir),
                                             normalize(districtDirection)));`,
        );
      shader.fragmentShader =
        `uniform highp sampler2DShadow portAtlas;
         uniform vec2 shadowStep;
         uniform float districtQuality;
         varying vec3 districtPos;
         ${port ? "#define SUNSET_STREET" : "uniform sampler2D streetLight;"}
         ${wet ? "#define WET_STREET" : ""}
         varying vec3 shadowUV;
         varying float sunFacing;
        ` +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `vec3 uvz = shadowUV;
          uvz.z -= .0008;
          // WebGL2's linear depth comparison already filters four neighbours.
          float lit;
          #ifndef SUNSET_STREET
          if(districtQuality > 1.5) lit = 1.;
          else
          #endif
          if(districtQuality < .5) lit = texture(portAtlas,uvz);
          else {
            vec2 d = shadowStep;
            vec2 e = vec2(d.x,-d.y);
            lit = .25*(texture(portAtlas,uvz+vec3(d,0.))+texture(portAtlas,uvz-vec3(d,0.))
                      +texture(portAtlas,uvz+vec3(e,0.))+texture(portAtlas,uvz-vec3(e,0.)));
          }
          float edge = max(abs(uvz.x-.5),abs(uvz.y-.5));
          float shade = (1.-lit) * sunFacing * (1.-smoothstep(.48,.5,edge));
          #ifdef SUNSET_STREET
            // Cool skylight in shade, warm reflected sun on the exposed stone.
            vec3 sunTint = mix(vec3(.84,.88,1.03),vec3(1.14,.97,.79),sunFacing);
            outgoingLight *= mix(sunTint,vec3(.225,.338,.585),shade);
            float glow = max(0.,1.-abs(districtPos.y-2.37)*.42);
            vec2 lamp = abs(vec2(abs(districtPos.x)-17.,districtPos.z+4.5));
            lamp.x -= 4.45;
            outgoingLight += vec3(.52,.204,.032)*glow*glow*max(0.,1.-dot(lamp,lamp)*.35);
          #else
            // High quality already receives real-time sun shadows.
            if(districtQuality < 1.5)
              outgoingLight *= mix(vec3(1.),vec3(.34,.47,.68),shade);
            vec2 coord = vec2(1./68.,-1./48.);
            vec2 uvLight = districtPos.xz * coord + .5;
            vec3 spill = texture2D(streetLight,uvLight).rgb;
            float floorBounce = 1.-smoothstep(.15,4.4,abs(districtPos.y));
            float trim = max(0.,1.-abs(districtPos.y-.72)*2.6);
            outgoingLight += spill * floorBounce * (.047 + .12*trim + min(diffuseColor.rgb,vec3(.56)));
            #ifdef WET_STREET
              // Mirror the lamp plane on the wet deck. Distort the reflection
              // in world space to avoid swimming when the player turns.
              if(districtPos.y < .02 && districtPos.y > .001 && districtQuality > .5){
                vec3 v = districtPos - cameraPosition;
                vec2 ripple = sin(districtPos.zx*37.+sin(districtPos.xz*19.));
                vec2 reflected = uvLight + coord*(v.xz*2.4/max(.35,-v.y) + ripple*.17);
                float border = max(abs(reflected.x-.5),abs(reflected.y-.5));
                vec3 neon = texture2D(streetLight,reflected).rgb;
                float fresnel = 1.-abs(normalize(v).y);
                outgoingLight += neon * (.15+.06*ripple.y) * fresnel * (1.-smoothstep(.44,.5,border));
              }
            #endif
          #endif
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
