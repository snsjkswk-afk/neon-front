import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// District signs are static. Store one tile per *design*, including its
// colours, and draw every placement with a single texture/material.
export function districtSigns() {
  const designs = new Map<string, number>();
  const tiles: { text: string; ink: string; bg: string }[] = [];
  const placements: { tile: number; plane: T.PlaneGeometry }[] = [];
  function add(_parent: T.Group, text: string, x: number, y: number, z: number,
    w: number, h: number, angle = 0, ink = "#8effff", bg = "#10263c") {
    const key = JSON.stringify([text, ink, bg]);
    let tile = designs.get(key);
    if (tile === undefined) {
      tile = tiles.length;
      designs.set(key, tile);
      tiles.push({ text, ink, bg });
    }
    const plane = new T.PlaneGeometry(w, h);
    plane.rotateY(angle).translate(x, y, z);
    placements.push({ tile, plane });
  }
  function build(map: T.Group) {
    if (!tiles.length) return;
    // 16 px of matching border on every edge prevents distant lettering
    // from sampling its neighbour in the mip chain.
    const columns = Math.ceil(Math.sqrt(tiles.length * 160 / 544));
    const canvas = document.createElement("canvas");
    canvas.width = columns * 544;
    canvas.height = Math.ceil(tiles.length / columns) * 160;
    const c = canvas.getContext("2d")!;
    c.font = "italic 900 88px Arial";
    c.textAlign = "center";
    tiles.forEach(({ text, ink, bg }, i) => {
      const x = (i % columns) * 544, y = Math.floor(i / columns) * 160;
      c.fillStyle = bg;
      c.fillRect(x, y, 544, 160);
      c.fillStyle = ink;
      c.fillText(text, x + 272, y + 111, 480);
    });
    const geo = mergeGeometries(placements.map(({ tile, plane }) => {
      const x = (tile % columns) * 544 + 16;
      const y = Math.floor(tile / columns) * 160 + 16;
      const uv = plane.attributes.uv;
      for (let i = 0; i < uv.count; i++)
        uv.setXY(i, (x + uv.getX(i) * 512) / canvas.width,
          1 - (y + (1 - uv.getY(i)) * 128) / canvas.height);
      return plane;
    }));
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    map.add(new T.Mesh(geo, new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide })));
  }
  return { add, build };
}

// The slabs share an atlas. Keep the original UVs and gaps (stairs and
// tunnels), but submit them once instead of once per piece of pavement.
export function pavement(planes: T.PlaneGeometry[], material: T.Material) {
  const result = new T.Mesh(mergeGeometries(planes), material);
  result.receiveShadow = true;
  return result;
}
