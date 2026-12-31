import * as T from "three";

// A street is mostly axis-aligned boxes. Keep one draw per batch, but don't
// send their back faces through the vertex shader. The camera can turn in
// place without changing a single index. Slopes and curved faces always stay.
export function streetFaces(source: T.BufferGeometry, baked: T.BufferGeometry) {
  const p = source.attributes.position;
  const groups = Array.from({ length: 6 }, () => [] as number[]);
  const fixed: number[] = [];
  const a = new T.Vector3(),
    b = new T.Vector3(),
    n = new T.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1).sub(a);
    n.fromBufferAttribute(p, i + 2)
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
    if (axis < 0) fixed.push(i, i + 1, i + 2);
    else groups[axis * 2 + Number(n.getComponent(axis) < 0)].push(i);
  }
  const Index = p.count > 65535 ? Uint32Array : Uint16Array;
  const index = new T.BufferAttribute(new Index(p.count), 1);
  index.setUsage(T.DynamicDrawUsage);
  index.array.set(fixed);
  source.setIndex(index);
  baked.setIndex(index);
  const sides = groups.map((faces, k) => {
    const axis = k >> 1,
      sign = k % 2 ? -1 : 1;
    const plane = (i: number) => sign * p.getComponent(i, axis);
    faces.sort((u, v) => plane(u) - plane(v));
    const limits = Float32Array.from(faces, plane);
    const ids = new Index(faces.length * 3);
    for (let i = 0; i < ids.length; i++)
      ids[i] = faces[Math.floor(i / 3)] + (i % 3);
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
