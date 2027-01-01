import * as T from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

// Reuse the scene depth, including moving players, instead of drawing the
// district and every rig a second time with an override normal material.
export function sceneEffects(
  renderer: T.WebGLRenderer,
  camera: T.PerspectiveCamera,
) {
  const frame = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthTexture: new T.DepthTexture(1, 1),
  });
  const light = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthBuffer: false,
  });
  const glow = light.clone();
  const pixel = new T.Vector2();
  const sun = new T.Vector3();
  const uniforms = {
    image: { value: frame.texture },
    depth: { value: frame.depthTexture },
    light: { value: light.texture },
    glow: { value: glow.texture },
    pixel: { value: pixel },
    sun: { value: sun },
    lens: { value: new T.Vector3() },
  };
  function pass(fragment: string) {
    return new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 st;
        void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:
        `
        varying vec2 st;
        uniform sampler2D image, depth, light, glow;
        uniform vec2 pixel;
        uniform vec3 sun, lens;
        ` + fragment,
    });
  }
  // Soft threshold in linear space. The fourth channel stores only sunlit
  // sky, so a wall, player or roof in front of the sun cuts off the rays.
  const threshold = pass(`
    vec3 bright(vec2 uv) {
      vec3 c=texture2D(image,uv).rgb;
      float peak=max(c.r,max(c.g,c.b));
      return min(c,vec3(2.5))*smoothstep(.78,1.24,peak);
    }
    void main(){
      vec2 p=pixel, q=vec2(p.x,-p.y);
      vec3 c=bright(st+p)+bright(st-p)+bright(st+q)+bright(st-q);
      vec2 delta=(st-sun.xy)*vec2(pixel.y/pixel.x,1.);
      float sky=step(.999999,texture2D(depth,st).r);
      gl_FragColor=vec4(c*.25,sky*sun.z*exp(-dot(delta,delta)*98.));
    }`);
  // A wide tent at 1/8 resolution, with radial integration only near the sun.
  const diffuse = pass(`
    void main(){
      vec2 p=pixel*6.;
      vec3 sum=texture2D(light,st).rgb*4.;
      sum+=2.*(texture2D(light,st+p.xy*vec2(1.,0.)).rgb+
               texture2D(light,st-p.xy*vec2(1.,0.)).rgb+
               texture2D(light,st+vec2(0.,p.y)).rgb+
               texture2D(light,st-vec2(0.,p.y)).rgb);
      sum+=texture2D(light,st+p).rgb+texture2D(light,st-p).rgb+
           texture2D(light,st+vec2(p.x,-p.y)).rgb+texture2D(light,st-vec2(p.x,-p.y)).rgb;
      float shafts=0.;
      if(sun.z>0.){
        vec2 delta=(sun.xy-st);
        float fade=1.-smoothstep(.08,.64,length(delta*vec2(pixel.y/pixel.x,1.)));
        if(fade>0.){
          for(int i=0;i<16;i++){
            float f=(float(i)+.5)/16.;
            shafts+=texture2D(light,st+delta*f).a*(1.-f);
          }
          shafts*=fade*.125;
        }
      }
      gl_FragColor=vec4(sum*.0625,shafts);
    }`);
  // Opposing depth samples cancel a planar slope. Reject large discontinuities
  // so a distant wall behind a moving silhouette doesn't acquire a dark halo.
  const contact = `
    float distanceAt(vec2 uv) {
      return lens.x/(1.-texture2D(depth,uv).r*lens.y);
    }
    float pairShade(vec2 uv,vec2 offset,float z,float footprint){
      vec2 h=z-vec2(distanceAt(uv+offset),distanceAt(uv-offset));
      vec2 slope=h*inversesqrt(h*h+footprint*footprint);
      slope*=1.-smoothstep(vec2(.15),vec2(.55),abs(h));
      return max(0.,slope.x+slope.y-.10);
    }
    float occlusion(vec2 uv){
      float z=distanceAt(uv);
      if(z>38.)return 1.;
      float radius=clamp(.185*lens.z/z,2.,15.);
      vec2 o=pixel*radius;
      float w=radius*z/lens.z;
      float a=pairShade(uv,o*vec2(.48,0.),z,w*.48)+
              pairShade(uv,o*vec2(0.,.48),z,w*.48)+
              pairShade(uv,o*vec2(.71,.71),z,w)+
              pairShade(uv,o*vec2(.71,-.71),z,w);
      return 1.-min(.38,a*.102)*(1.-smoothstep(18.,38.,z));
    }`;
  const output = `
    // Resolve diagonal stair steps along the edge, not across the silhouette.
    // The view weapon, crosshair and interface are composited afterwards.
    float luma(vec3 c) {return dot(c,vec3(.26,.61,.13));}
    vec3 resolve(vec2 uv){
      vec3 base=texture2D(image,uv).rgb;
      vec2 p=pixel*.5, q=vec2(p.x,-p.y);
      float a=luma(texture2D(image,uv-p).rgb);
      float b=luma(texture2D(image,uv+q).rgb);
      float c=luma(texture2D(image,uv-q).rgb);
      float d=luma(texture2D(image,uv+p).rgb);
      float hi=max(max(a,b),max(c,d)), lo=min(min(a,b),min(c,d));
      if(hi-lo<max(.035,hi*.16))return base;
      vec2 dir=vec2(a+b-c-d,b+d-a-c);
      float span=max(abs(dir.x),abs(dir.y));
      vec2 stepUV=dir*pixel*(.83/max(span,.001));
      vec3 along=(texture2D(image,uv+stepUV).rgb+texture2D(image,uv-stepUV).rgb)*.5;
      float blend=smoothstep(.09,.39,(hi-lo)/max(.15,hi));
      return mix(base,along,.46*blend);
    }
    void main(){
      vec3 c=resolve(st);
      #ifdef CONTACT
        c*=occlusion(st);
      #endif
      vec4 bloom=texture2D(glow,st);
      c+=.135*bloom.rgb+.045*texture2D(light,st).rgb;
      c+=vec3(.29,.13,.035)*bloom.a;
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  const high = pass(output);
  const ultra = pass("#define CONTACT\n" + contact + output);
  const quad = new FullScreenQuad(threshold);
  function resize(active = true) {
    // Switching back to direct rendering releases the full-size HDR targets.
    if (active) renderer.getDrawingBufferSize(pixel);
    else pixel.set(1, 1);
    pixel.max(new T.Vector2(1, 1));
    const { x, y } = pixel;
    frame.setSize(x, y);
    light.setSize(Math.ceil(x / 4), Math.ceil(y / 4));
    glow.setSize(Math.ceil(x / 8), Math.ceil(y / 8));
    pixel.set(1 / x, 1 / y);
  }
  function draw(scene: T.Scene, detailed: boolean, sunset: boolean) {
    renderer.setRenderTarget(frame);
    renderer.render(scene, camera);
    const { near, far, projectionMatrix } = camera;
    uniforms.lens.value.set(
      near,
      1 - near / far,
      projectionMatrix.elements[5] * frame.height * 0.5,
    );
    sun.set(0.34, 0.16, 1).transformDirection(camera.matrixWorldInverse);
    if (sunset && sun.z < -0.1) {
      sun.applyMatrix4(projectionMatrix);
      sun.set(sun.x * 0.5 + 0.5, sun.y * 0.5 + 0.5, 1);
      if (sun.x < -0.08 || sun.x > 1.08 || sun.y < -0.08 || sun.y > 1.08)
        sun.z = 0;
    } else sun.set(0, 0, 0);
    renderer.setRenderTarget(light);
    quad.material = threshold;
    quad.render(renderer);
    renderer.setRenderTarget(glow);
    quad.material = diffuse;
    quad.render(renderer);
    renderer.setRenderTarget(null);
    quad.material = detailed ? ultra : high;
    quad.render(renderer);
  }
  // Match the linear HDR target used by draw() when compiling scene materials.
  // Never leave an offscreen framebuffer bound across an idle callback.
  function prepare(compile: () => void) {
    const prior = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(frame);
      compile();
    } finally {
      renderer.setRenderTarget(prior);
    }
  }
  function preparePasses(detailed: boolean) {
    // Each pass uses the same position/UV layout as FullScreenQuad.
    const mesh = new T.Mesh(new T.PlaneGeometry(), threshold);
    prepare(() => {
      renderer.compile(mesh, camera);
      mesh.material = diffuse;
      renderer.compile(mesh, camera);
    });
    mesh.material = detailed ? ultra : high;
    renderer.compile(mesh, camera);
  }
  return { resize, draw, prepare, preparePasses };
}
