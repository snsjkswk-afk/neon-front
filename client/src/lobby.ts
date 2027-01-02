import * as T from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { device, pilot } from "./models";

// Camera coordinates refer to the actual playable districts.
export const arenas = [
  { id: "日落", name: "日落港湾", view: [-9, 4.2, 1, 1.77, .085] },
  { id: "天际都市", name: "天际都市", view: [-24, 2.1, 0, 1.72, .04] },
  { id: "极地基地", name: "极地研究基地", view: [-10, 2.4, 2, 1.15, .04] },
  { id: "深夜", name: "霓虹港湾 · 深夜", view: [-17, 2.6, 1, 1.96, .08] },
];

export function lobby(renderer: T.WebGLRenderer, world: T.Scene, camera: T.PerspectiveCamera, stage) {
  const portrait = new T.PerspectiveCamera(30, 1, .04, 10);
  const studio = new T.Scene();
  function light(x: number, y: number, z: number, color: number, intensity: number) {
    const lamp = new T.DirectionalLight(color, intensity);
    lamp.position.set(x, y, z);
    studio.add(lamp);
    return lamp;
  }
  light(-3, 4, 2, 0xc2eaff, 2.3);
  light(-2, 1, -3, 0x3acfff, 5);
  const rim = light(4, 1, -2, 0xff9b50, 5.2);
  studio.add(new T.HemisphereLight(0xb7ccee, 0x525589, 1.15));
  const pilots = new Map<number, ReturnType<typeof pilot>>();
  const devices = new Map<number, T.Group>();
  const plate = new T.WebGLRenderTarget(1, 1);
  const uniforms = { image: { value: plate.texture }, radius: { value: new T.Vector2() } };
  const backdrop = new FullScreenQuad(new T.ShaderMaterial({
    uniforms, depthWrite: false, depthTest: false,
    vertexShader: `varying vec2 uv0;
      void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `uniform sampler2D image;
      uniform vec2 radius;
      varying vec2 uv0;
      void main(){
        vec3 c=texture2D(image,uv0).rgb*4.;
        for(int i=0;i<12;i++) {
          float a=float(i)*2.4;
          vec2 offset=vec2(cos(a),sin(a))*radius*sqrt(float(i)+1.);
          c+=texture2D(image,uv0+offset).rgb;
        }
        gl_FragColor=vec4(c/16.,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  let last = -Infinity, active = -1;
  const size = new T.Vector2();
  renderer.domElement.addEventListener("webglcontextrestored", () => { active = -1; });
  return (t, opts, mouse, ready: boolean) => {
    const arena = arenas[opts.arena] ?? arenas[0];
    const index = ready || arena !== arenas[0] ? arenas.indexOf(arena) : -1;
    renderer.getDrawingBufferSize(size);
    const aspect = Math.max(.1, size.x / Math.max(1, size.y));
    const mobile = aspect < .89;
    const width = Math.max(1, Math.min(1280, size.x, Math.round(900 * aspect)));
    const height = Math.max(1, Math.round(width / aspect));
    // Keep the expensive district pass independent from character animation.
    if (active !== index || plate.width !== width || plate.height !== height ||
        t < last || t - last >= 1 / (opts.quality ? 15 : 8)) {
      last = t;
      active = index;
      plate.setSize(width, height);
      const [x, y, z, yaw, pitch] = arena.view;
      camera.position.set(x, y, z);
      camera.fov = 62;
      camera.rotation.set(pitch, -yaw + Math.sin(t * .18) * .024, -.032, "YXZ");
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      const shadows = renderer.shadowMap.enabled;
      renderer.shadowMap.enabled = false;
      try {
        stage.update(camera, t, index < 0, arena.id === "深夜", null, "TDM", arena.id, 1);
        renderer.setRenderTarget(plate);
        renderer.render(world, camera);
      } finally {
        renderer.setRenderTarget(null);
        renderer.shadowMap.enabled = shadows;
      }
    }
    uniforms.radius.value.set(.0014 / aspect, .0014);
    backdrop.render(renderer);
    if (!pilots.has(opts.skin)) {
      const h = pilot(0, opts.skin, true);
      studio.add(h.rig);
      pilots.set(opts.skin, h);
    }
    for (const [skin, h] of pilots) h.rig.visible = skin === opts.skin;
    const { rig, body, head, mount } = pilots.get(opts.skin)!;
    if (!devices.has(opts.kit)) devices.set(opts.kit, device(opts.kit, "preview"));
    const gun = devices.get(opts.kit)!;
    if (gun.parent !== mount) {
      mount.clear();
      mount.add(gun);
    }
    rim.color.setHex([0xff9149, 0xff277f, 0x66faff, 0x3378ff][opts.arena] ?? 0xff9149);
    const whole = opts.liveScene;
    const h = (whole ? 2.48 : 1.43) * Math.max(1, (mobile ? 1.1 : 1.32) / aspect);
    portrait.position.set(0, whole ? .94 : 1.37, h / (2 * Math.tan(Math.PI / 12)));
    portrait.setViewOffset(aspect, 1, -(mobile ? .04 : .185) * aspect,
      mobile ? .16 : -.022, aspect, 1);
    rig.rotation.y = 2.48 + mouse.x * (whole ? 1.8 : .19) + Math.sin(t * .47) * .038;
    body.position.y = .006 * Math.sin(t * 2);
    head.rotation.y = -.11 + Math.sin(t * .76) * .077 + mouse.x * .15;
    head.rotation.x = -.05 + mouse.y * .13;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(studio, portrait);
    renderer.autoClear = true;
  };
}
