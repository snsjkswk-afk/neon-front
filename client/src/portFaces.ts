import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// A street is mostly axis-aligned boxes. Keep one draw per batch, but don't
// send their back faces through the vertex shader. The camera can turn in
// place without changing a single index. Slopes and curved faces always stay.
export function streetFaces(source: T.BufferGeometry, baked: T.BufferGeometry, base = 0) {
  const p = source.attributes.position;
  const original = source.index;
  const count = original?.count ?? p.count;
  const vertex = (i: number) => original ? original.getX(i) : i;
  const groups = Array.from({ length: 6 }, () => [] as number[]);
  const fixed: number[] = [];
  const a = new T.Vector3(),
    b = new T.Vector3(),
    n = new T.Vector3();
  for (let i = 0; i < count; i += 3) {
    const x = vertex(i), y = vertex(i + 1), z = vertex(i + 2);
    a.fromBufferAttribute(p, x);
    b.fromBufferAttribute(p, y).sub(a);
    n.fromBufferAttribute(p, z)
      .sub(a)
      .crossVectors(b, n);
    const axis =
      n.y === 0 && n.z === 0
        ? 0
        : n.x === 0 && n.z === 0
          ? 1
          : n.x === 0 && n.y === 0
            ? 2
            : -1;
    if (axis < 0) fixed.push(base + x, base + y, base + z);
    else groups[axis * 2 + Number(n.getComponent(axis) < 0)].push(i);
  }
  const Index = base + p.count > 65535 ? Uint32Array : Uint16Array;
  const index = new T.BufferAttribute(new Index(count), 1);
  index.setUsage(T.DynamicDrawUsage);
  index.array.set(fixed);
  source.setIndex(index);
  baked.setIndex(index);
  const sides = groups.map((faces, k) => {
    const axis = k >> 1,
      sign = k % 2 ? -1 : 1;
    const plane = (i: number) => sign * p.getComponent(vertex(i), axis);
    faces.sort((u, v) => plane(u) - plane(v));
    const limits = Float32Array.from(faces, plane);
    const ids = new Index(faces.length * 3);
    for (let i = 0; i < ids.length; i++)
      ids[i] = base + vertex(faces[Math.floor(i / 3)] + (i % 3));
    return { limits, ids, axis, sign, count: 0 };
  });
  const start = fixed.length;
  let changed = true;
  return (camera: T.Vector3) => {
    for (const side of sides) {
      const eye = camera.getComponent(side.axis) * side.sign + 0.001;
      const { limits } = side;
      let end = side.count;
      while (end < limits.length && limits[end] <= eye) end++;
      while (end > 0 && limits[end - 1] > eye) end--;
      if (end !== side.count) changed = true;
      side.count = end;
    }
    if (changed) {
      let offset = start;
      for (const { ids, count } of sides) {
        if (!count) continue;
        index.array.set(ids.subarray(0, 3 * count), offset);
        offset += 3 * count;
      }
      index.needsUpdate = true;
      source.setDrawRange(0, offset);
      baked.setDrawRange(0, offset);
      changed = false;
    }
    return source.drawRange.count > 0;
  };
}

// Pack neighbouring street sectors without giving up per-sector occlusion.
// Vertices stay on the GPU. Repack the visible index ranges only when a
// sector enters/leaves view or an axis-aligned face changes sides.
export function streetBatch(parts: T.BufferGeometry[]) {
  const geometry = mergeGeometries(parts);
  const full = geometry.index!;
  const caster = new T.BufferGeometry();
  caster.setAttribute("position", geometry.attributes.position);
  caster.setIndex(full);
  const index = full.clone().setUsage(T.DynamicDrawUsage);
  geometry.setIndex(index);
  let base = 0;
  const sectors = parts.map((source) => {
    // The combined geometry owns the vertex data. Retain just a local
    // index and range per sector, leaving the input geometry reusable.
    const part = new T.BufferGeometry();
    part.setAttribute("position", source.attributes.position);
    part.setIndex(source.index);
    part.computeBoundingBox();
    const faces = streetFaces(part, part, base);
    base += part.attributes.position.count;
    part.deleteAttribute("position");
    return { part, faces, bounds: part.boundingBox!, offset: -1, version: -1 };
  });
  geometry.computeBoundingSphere();
  function select(eye: T.Vector3, visible: (box: T.Box3) => boolean) {
    let count = 0, dirty = false;
    for (const sector of sectors) {
      if (!visible(sector.bounds) || !sector.faces(eye)) {
        sector.offset = -1;
        continue;
      }
      const src = sector.part.index!, n = sector.part.drawRange.count;
      if (sector.offset !== count || sector.version !== src.version) {
        index.array.set(src.array.subarray(0, n), count);
        sector.offset = count;
        sector.version = src.version;
        dirty = true;
      }
      count += n;
    }
    if (dirty) {
      index.clearUpdateRanges();
      index.addUpdateRange(0, count);
      index.needsUpdate = true;
    }
    geometry.setDrawRange(0, count);
    return count > 0;
  }
  return { geometry, caster, select };
}
