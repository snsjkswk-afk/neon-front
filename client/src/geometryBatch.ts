import * as T from "three";

// Emit triangles directly in draw order. A per-piece clone, expanded index
// buffer and second merge are especially costly for the thousands of small
// boxes in the port. Keep the same flat triangle layout for streetFaces.
type Part = T.Mesh<
  T.BufferGeometry,
  T.MeshBasicMaterial | T.MeshStandardMaterial
>;

export function mergeParts(parts: Part[]) {
  let count = 0;
  for (const { geometry } of parts)
    count += geometry.index?.count ?? geometry.attributes.position.count;

  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const normalMatrix = new T.Matrix3();
  const point = new T.Vector3();
  let offset = 0;
  for (const mesh of parts) {
    mesh.updateMatrix();
    normalMatrix.getNormalMatrix(mesh.matrix);
    const { index, attributes } = mesh.geometry;
    const { position, normal, uv } = attributes;
    const end = index?.count ?? position.count;
    const color = mesh.material.color;
    for (let i = 0; i < end; i++, offset++) {
      const j = index ? index.getX(i) : i;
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
  result.setAttribute("position", new T.BufferAttribute(positions, 3));
  result.setAttribute("normal", new T.BufferAttribute(normals, 3));
  result.setAttribute("color", new T.BufferAttribute(colors, 3));
  result.setAttribute("uv", new T.BufferAttribute(uvs, 2));
  return result;
}
