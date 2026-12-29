import { sunset, portSize } from "../../shared/sunset.ts";

// Only players and objectives change per frame. Cache three transparent floor
// plans in map coordinates, using the same footprints as movement and bullets.
const floors = new Map<number, HTMLCanvasElement>();
function plan(slice: number) {
  const c = document.createElement("canvas");
  const { x, z } = portSize;
  c.width = x * 12;
  c.height = z * 12;
  const ctx = c.getContext("2d")!;
  ctx.scale(6, 6);
  ctx.translate(x, z);
  const cellar = slice < 0,
    upper = slice > 2;
  ctx.fillStyle = "#31526a";
  if (cellar) {
    ctx.fillRect(-24, 12, 48, 6);
    ctx.fillRect(4, 4, 4, 8);
  } else if (upper) {
    for (const b of sunset)
      if (b.k === "deck" && b.y > 1)
        ctx.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d);
  } else {
    ctx.fillRect(-x, -z, 2 * x, 2 * z);
    ctx.fillStyle = "#327389";
    ctx.fillRect(-x, 30.6, x * 2, 1.4);
    ctx.fillStyle = "#b18f5e";
    ctx.fillRect(-16, 27.3, 10, 4.6);
  }
  for (const b of sunset) {
    if (
      b.k === "step" ||
      b.k === "slab" ||
      b.k === "deck" ||
      b.y - b.h / 2 > slice ||
      b.y + b.h / 2 < slice
    )
      continue;
    ctx.fillStyle = b.h < 1.6 ? "#839db1" : upper ? "#7992a4" : "#aac1cc";
    const w = Math.max(0.45, b.w),
      d = Math.max(0.45, b.d);
    ctx.fillRect(b.x - w / 2, b.z - d / 2, w, d);
  }
  for (const b of sunset)
    if (b.k === "step") {
      const down = b.y < 0;
      if ((upper && down) || (cellar && !down)) continue;
      ctx.fillStyle = down ? "#f1b973" : "#65ecd5";
      ctx.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d);
      ctx.fillStyle = "#2037459c";
      ctx.fillRect(
        b.x - b.w / 2,
        b.z - b.d / 2,
        b.w < b.d ? 0.13 : b.w,
        b.d < b.w ? 0.13 : b.d,
      );
    }
  floors.set(slice, c);
  return c;
}
export function drawPortRadar(ctx: CanvasRenderingContext2D, slice: number) {
  const { x, z } = portSize;
  ctx.drawImage(floors.get(slice) ?? plan(slice), -x, -z, 2 * x, 2 * z);
}
