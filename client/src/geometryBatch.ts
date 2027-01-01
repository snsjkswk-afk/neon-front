import * as T from "three";

// Rigs use flat triangles for BatchedMesh. Streets can retain each part's
// original vertex sharing without welding UV seams or hard-edge normals.
type Part = T.Mesh<
  T.BufferGeometry,
  T.MeshBasicMaterial | T.MeshStandardMaterial
>;

export function mergeParts(parts: Part[], indexed = false) {
  let count = 0, elements = 0;
  for (const { geometry } of parts) {
    const vertices = geometry.attributes.position.count;
    const size = geometry.index?.count ?? vertices;
    count += indexed ? vertices : size;
    elements += size;
  }
  const Index = count > 65535 ? Uint32Array : Uint16Array;
  const indices = indexed ? new Index(elements) : null;

  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const normalMatrix = new T.Matrix3();
  const point = new T.Vector3();
  let offset = 0, cursor = 0;
  for (const mesh of parts) {
    mesh.updateMatrix();
    normalMatrix.getNormalMatrix(mesh.matrix);
    const { index, attributes } = mesh.geometry;
    const { position, normal, uv } = attributes;
    const size = index?.count ?? position.count;
    if (indices) {
      for (let i = 0; i < size; i++)
        indices[cursor++] = offset + (index ? index.getX(i) : i);
    }
    const end = indices ? position.count : size;
    const color = mesh.material.color;
    for (let i = 0; i < end; i++, offset++) {
      const j = index && !indices ? index.getX(i) : i;
      const k = offset * 3;
      point
        .fromBufferAttribute(position, j)
        .applyMatrix4(mesh.matrix)
        .toArray(positions, k);
      if (normal)
        point
          .fromBufferAttribute(normal, j)
          .applyNormalMatrix(normalMatrix)
          .toArray(normals, k);
      color.toArray(colors, k);
      if (uv) {
        uvs[offset * 2] = uv.getX(j);
        uvs[offset * 2 + 1] = uv.getY(j);
      }
    }
  }
  const result = new T.BufferGeometry();
  if (indices) result.setIndex(new T.BufferAttribute(indices, 1));
  result.setAttribute("position", new T.BufferAttribute(positions, 3));
  result.setAttribute("normal", new T.BufferAttribute(normals, 3));
  result.setAttribute("color", new T.BufferAttribute(colors, 3));
  result.setAttribute("uv", new T.BufferAttribute(uvs, 2));
  return result;
}
