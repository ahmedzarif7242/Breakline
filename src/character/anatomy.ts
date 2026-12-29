import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Infinite, 3D Head Scan by Lee Perry-Smith (CC BY 3.0). Trim below the neck
// for the custom wetsuit, leaving the original asset and UV layout intact.
export function buildHead(
  head: T.Bone,
  scan: T.Mesh,
  albedo: T.Texture,
  normal: T.Texture,
  hair: string,
  id: number,
) {
  const g = scan.geometry.clone(),
    a = g.attributes.position,
    index = g.index!,
    faces: number[] = []
  for (let i = 0; i < index.count; i += 3) {
    const tri = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
    if (tri.every((j) => a.getY(j) > -1.33)) faces.push(...tri)
  }
  for (let i = 0; i < a.count; i++) {
    const k = T.MathUtils.smoothstep(a.getY(i), -1.32, -0.71)
    a.setXYZ(
      i,
      a.getX(i) * (0.59 + 0.41 * k),
      a.getY(i),
      a.getZ(i) * (0.47 + 0.53 * k),
    )
  }
  g.setIndex(faces)
  albedo.colorSpace = T.SRGBColorSpace
  const face = new T.Mesh(
    g,
    new T.MeshStandardMaterial({
      map: albedo,
      normalMap: normal,
      normalScale: new T.Vector2(0.65, 0.65),
      color: ['#ffc790', '#a67059', '#ffe4c9'][id],
      roughness: 0.38,
    }),
  )
  face.rotation.y = Math.PI
  face.scale.set(0.055, 0.055, 0.055)
  face.position.set(0, -0.081, 0.01)
  head.add(face)
  // Layered, swept-back locks, merged into one draw call.
  const strands: T.BufferGeometry[] = []
  for (let i = 0; i < 116; i++) {
    const u = (i / 115) * 2 - 1,
      h = Math.sqrt(1 - u * u),
      x = 0.082 * u
    const rand = Math.sin(i * 179.8) * 0.5 + 0.5
    const p = new T.CatmullRomCurve3([
      new T.Vector3(x, 0.031 + 0.034 * h, -0.088 * h),
      new T.Vector3(
        x * 1.2 + 0.01 * h,
        0.057 + 0.073 * h + 0.018 * rand,
        -0.046 * h,
      ),
      new T.Vector3(
        x * 1.24 + 0.012 * h,
        0.03 + 0.119 * h + 0.018 * rand,
        0.037,
      ),
      new T.Vector3(x * 1.14, 0.01 + 0.076 * h, 0.094 + 0.033 * rand),
      new T.Vector3(
        x * 0.95 - 0.01,
        -0.045 + 0.055 * h + 0.03 * rand,
        0.126 + 0.041 * rand,
      ),
    ])
    const lock = new T.TubeGeometry(p, 11, 0.009 + 0.011 * rand, 5, false)
    const pos = lock.attributes.position
    const colors = []
    const color = new T.Color(hair).multiplyScalar(0.23 + rand * 0.65)
    for (let j = 0; j < pos.count; j++) {
      const t = Math.floor(j / 6) / 11,
        pt = p.getPointAt(t)
      const v = new T.Vector3().fromBufferAttribute(pos, j).lerp(pt, t ** 3)
      pos.setXYZ(j, v.x, v.y, v.z)
      colors.push(color.r, color.g, color.b)
    }
    lock.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    strands.push(lock)
  }
  head.add(
    new T.Mesh(
      mergeGeometries(strands),
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.32 }),
    ),
  )
  strands.forEach((g) => g.dispose())
}
export function muscle(joint: string, t: number) {
  const bulge = Math.sin(t * Math.PI)
  if (joint.startsWith('Foot')) return 0.93 + bulge * 0.38 * t * 2
  if (joint.startsWith('Hand')) return 0.95 + bulge * 0.33
  if (joint.startsWith('Elbow')) return 1 + bulge * 0.17
  if (joint.startsWith('Hem')) return 1.06 + 0.04 * Math.sin(14 * t)
  if (joint === 'Spine') return 1 + 0.085 * bulge
  return 1
}
