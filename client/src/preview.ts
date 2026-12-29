import * as T from "three";
import { device } from "./models";
import { gear } from "../../shared/world.ts";
const cached = new Map(),
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(30, 940 / 310, 0.02, 10);
camera.position.z = 1.2;
const sun = new T.DirectionalLight(0xd0faff, 3.8);
sun.position.set(2, 5, 2);
scene.add(sun, new T.HemisphereLight(0xeeeeff, 0x8890b0, 2.1));
let renderer,
  raf = 0;
export function preview(id) {
  const slot = document.getElementById("turntable") as HTMLCanvasElement;
  renderer ??= new T.WebGLRenderer({ canvas: slot, alpha: true, antialias: true });
  // Reopening the hangar rebuilds its markup. Reattach the existing WebGL
  // surface so the cached models and context survive without a frame copy.
  const canvas: HTMLCanvasElement = renderer.domElement;
  if (slot !== canvas) {
    if (canvas.width !== slot.width || canvas.height !== slot.height)
      renderer.setSize(slot.width, slot.height, false);
    slot.replaceWith(canvas);
  }
  canvas.dataset.id = id;
  if (!cached.has(id)) {
    const g = device(id, "preview");
    cached.set(id, g);
    scene.add(g);
  }
  for (const [k, m] of cached) m.visible = k === id;
  const model = cached.get(id);
  const button = document.querySelector(
    '[data-act="equip"]',
  ) as HTMLButtonElement;
  button.disabled = id > 3;
  button.textContent = id > 3 ? "固定随身装备" : "装备 " + gear[id][0];
  document
    .querySelectorAll("[data-act^='preview:']")
    .forEach((el: any) =>
      el.classList.toggle("active", el.dataset.act === "preview:" + id),
    );
  const initialYaw = 1.22, initialPitch = 0.18;
  let angle = initialYaw, tilt = initialPitch;
  let drag: { id: number; x: number; y: number } | null = null;
  canvas.title = "拖动旋转 · 双击复位";
  canvas.style.cursor = "grab";
  canvas.onpointerdown = (e) => {
    if (drag || !e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.style.cursor = "grabbing";
  };
  canvas.onpointermove = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    angle += (e.clientX - drag.x) * 0.013;
    tilt = T.MathUtils.clamp(tilt + (e.clientY - drag.y) * 0.012, -1.5, 1.5);
    drag.x = e.clientX;
    drag.y = e.clientY;
  };
  const release = (e: PointerEvent) => {
    if (drag?.id !== e.pointerId) return;
    drag = null;
    canvas.style.cursor = "grab";
  };
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = release;
  canvas.ondblclick = () => {
    angle = initialYaw;
    tilt = initialPitch;
  };
  cancelAnimationFrame(raf);
  let prev = -Infinity;
  function draw(ms) {
    if (!canvas.isConnected || !canvas.offsetWidth) return;
    raf = requestAnimationFrame(draw);
    if (ms - prev < 32) return;
    prev = ms;
    model.rotation.set(tilt, angle, 0.04);
    model.userData.update(ms / 1000, gear[id][3], 1, 0);
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(draw);
}
