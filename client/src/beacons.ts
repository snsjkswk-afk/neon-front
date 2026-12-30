import * as T from "three";
import { returnWait } from "../../shared/world.ts";

// Reuse three instance batches across rounds. The core, collar and luminous
// fins share the same instance colour to match the tactical map.
export function beaconDisplay(scene) {
  const marker = new T.Object3D();
  const tint = new T.Color();
  const bodies = [
    new T.OctahedronGeometry(0.24),
    new T.TorusGeometry(0.36, 0.023, 5, 28),
    new T.CylinderGeometry(0.018, 0.06, 0.67, 6),
  ];
  let capacity = 0;
  const batches: T.InstancedMesh[] = [];
  const materials = [
    new T.MeshStandardMaterial({
      metalness: 0.36,
      roughness: 0.23,
      emissive: 0x25252b,
    }),
    new T.MeshBasicMaterial(),
    new T.MeshBasicMaterial(),
  ];
  return (items, team, tick, time) => {
    const count = items?.length ?? 0;
    if (count > capacity) {
      capacity = Math.max(16, count * 2);
      for (const m of batches) {
        scene.remove(m);
        m.dispose();
      }
      batches.length = 0;
      bodies.forEach((g, i) => {
        const m = new T.InstancedMesh(g, materials[i], capacity);
        m.frustumCulled = false;
        m.instanceMatrix.setUsage(T.DynamicDrawUsage);
        scene.add(m);
        batches.push(m);
      });
    }
    for (let i = 0; i < count; i++) {
      const b = items[i];
      const pulse = Math.sin(time * (b.until - tick < 90 ? 14 : 4) + b.x);
      tint.set(b.team === team ? 0x56ecff : 0xff9b37);
      marker.position.set(b.x, b.y + 0.88 + pulse * 0.07, b.z);
      marker.rotation.set(0, time * 2, 0);
      marker.scale.set(1, 1.55, 1);
      marker.updateMatrix();
      batches[0].setMatrixAt(i, marker.matrix);
      marker.rotation.set(Math.PI / 2, 0, 0);
      marker.position.y = b.y + 0.08;
      marker.scale.setScalar(1 + pulse * 0.16);
      marker.updateMatrix();
      batches[1].setMatrixAt(i, marker.matrix);
      marker.position.y = b.y + 0.43;
      marker.rotation.set(0, 0, 0);
      marker.scale.setScalar(1);
      marker.updateMatrix();
      batches[2].setMatrixAt(i, marker.matrix);
      for (const m of batches) m.setColorAt(i, tint);
    }
    for (const m of batches) {
      m.visible = count > 0;
      m.count = count;
      if (!count) continue;
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor!.needsUpdate = true;
    }
  };
}

export function beaconHint(items, me, tick, yaw) {
  let nearest,
    distance = Infinity;
  for (const b of items) {
    const d = Math.hypot(b.x - me.x, b.z - me.z, b.y - me.y);
    if (d < distance) {
      nearest = b;
      distance = d;
    }
  }
  if (!nearest) return { side: "take", text: "夺取橙标 +1　回收蓝标阻止得分" };
  const a = Math.atan2(nearest.x - me.x, me.z - nearest.z) - yaw;
  const arrow = "↑↗→↘↓↙←↖"[((Math.round((a * 4) / Math.PI) % 8) + 8) % 8];
  const floor =
    nearest.y > me.y + 1.1 ? "上层" : nearest.y < me.y - 1.1 ? "下层" : "";
  const own = nearest.team === me.team;
  const wait = own ? returnWait(nearest, tick) : 0;
  const action = wait ? "蓝标解锁" : own ? "回收蓝标" : "夺取橙标";
  const clock = wait
    ? (Math.ceil(wait / 3) / 10).toFixed(1)
    : Math.ceil((nearest.until - tick) / 30);
  return {
    side: own ? "return" : "take",
    text: `${arrow} ${action}　${floor}${Math.round(distance)}m · ${clock}s`,
  };
}
