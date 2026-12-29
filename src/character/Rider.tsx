import { buildHead, muscle } from './anatomy'
import { useGLTF, useTexture } from '@react-three/drei'
import * as T from 'three'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, useEffect } from 'react'
import type { Ride } from '../game/session'
import { boards, surfers } from '../game/data'
import { clamp } from '../ocean/wave'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
const V = T.Vector3,
  up = new V(0, 1, 0)
function makeRider(
  s: Ride,
  id: number,
  scan: T.Mesh,
  base: T.Texture,
  normal: T.Texture,
) {
  const group = new T.Group(),
    body = new T.Group(),
    deck = new T.Group()
  group.add(deck, body)
  const [, skin, top, shorts, hair] = surfers[id],
    accent = boards[s.board].color
  const sphere = new T.SphereGeometry(1, 16, 12)
  function oval(
    root: T.Object3D,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    geo = sphere,
  ) {
    const o = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ color, roughness: 0.47 }),
    )
    o.scale.set(w, h, d)
    o.position.set(x, y, z)
    root.add(o)
    return o
  }
  const shape = new T.SphereGeometry(1, 36, 24),
    pos = shape.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i)
    pos.setXYZ(
      i,
      pos.getX(i) * (0.29 + 0.045 * z),
      pos.getY(i) * 0.052 + 0.119 * z ** 4 - z * 0.025,
      z * (1.08 + s.board * 0.036),
    )
  }
  shape.computeVertexNormals()
  oval(deck, '#fff7ea', 0, 0, 0, 1, 1, 1, shape)
  oval(deck, accent, 0, 0.057, -0.63, 0.14, 0.009, 0.245).rotation.x = 0.1
  oval(deck, '#17232b', 0, 0.052, 0.56, 0.21, 0.02, 0.32)
  for (let i = -1; i <= 1; i++)
    oval(
      deck,
      accent,
      i * 0.14,
      -0.055,
      0.8 - Math.abs(i) * 0.16,
      0.013,
      0.115,
      0.077,
    )
  const shadow = oval(deck, '#163543', 0, 0.061, 0, 0.24, 0.009, 0.68)
  shadow.material.transparent = true
  shadow.material.opacity = 0.12
  const bones: Record<string, T.Bone> = {}
  function joint(name: string) {
    const b = new T.Bone()
    b.name = name
    body.add(b)
    bones[name] = b
    return b
  }
  const hip = joint('Hips'),
    chest = joint('Chest'),
    head = joint('Head')
  oval(hip, shorts, 0, 0, 0, 0.146, 0.132, 0.177)
  buildHead(head, scan, base, normal, hair, id)
  if (id === 1) oval(head, hair, 0, 0.156, 0.11, 0.082, 0.077, 0.08)
  // Skin each continuous limb to its three joint frames.
  function skinTube(chain: T.Bone[], radii: number[], color: string, wide = 1) {
    const g = new T.CylinderGeometry(1, 1, 1, 32, 40, true),
      a = g.attributes.position
    const tint: number[] = []
    const ids = [],
      weights = []
    for (let i = 0; i < a.count; i++) {
      const v = (a.getY(i) + 0.5) * (chain.length - 1),
        k = Math.min(chain.length - 2, Math.floor(v)),
        f = v - k
      let r =
        T.MathUtils.lerp(radii[k], radii[k + 1], f) * muscle(chain[k].name, f)
      const angle = Math.atan2(a.getX(i), a.getZ(i)),
        stitched = color === shorts || color === top
      const crease =
        Math.sin(11 * angle + 6 * v + Math.sin(23 * v + angle) * 0.6) +
        0.48 * Math.sin(18 * angle + 15 * v)
      let shade = 1
      if (stitched) {
        r *= 1 + crease * (color === shorts ? 0.037 : 0.016)
        shade = 0.81 + 0.14 * crease
        if (color === shorts) {
          const band = v < 0.1 || v > 0.79 || Math.cos(angle * 2) > 0.93
          if (band) shade = 0.064
          if (v >= 0.12 && v < 0.16) shade = 0.23
        } else if (Math.cos(angle * 2) > 0.96) shade = 1.7
      }
      tint.push(shade, shade, shade)
      a.setXYZ(i, a.getX(i) * r, 0, a.getZ(i) * r * wide)
      ids.push(k, k + 1, 0, 0)
      weights.push(1 - f, f, 0, 0)
    }
    g.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids, 4))
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
    const mesh = new T.SkinnedMesh(
      g,
      new T.MeshStandardMaterial({
        color,
        vertexColors: true,
        roughness: color === skin ? 0.43 : 0.61,
        side: T.DoubleSide,
      }),
    )
    mesh.frustumCulled = false
    body.add(mesh)
    mesh.bind(new T.Skeleton(chain))
    return mesh
  }
  const waist = joint('Spine'),
    neck = joint('Neck')
  skinTube([hip, waist, chest, neck], [0.138, 0.123, 0.166, 0.075], top, 1.34)
  skinTube([neck, head], [0.066, 0.053], skin)
  const limbs = [-1, 1].map((side) => {
    const a = joint('Thigh' + side),
      b = joint('Knee' + side),
      c = joint('Foot' + side),
      d = joint('Shoulder' + side),
      e = joint('Elbow' + side),
      f = joint('Hand' + side),
      hem = joint('Hem' + side),
      sleeve = joint('Sleeve' + side)
    skinTube([c, b, a], [0.038, 0.065, 0.096], skin)
    skinTube([hem, a], [0.099, 0.116], shorts)
    skinTube([f, e, d], [0.035, 0.051, 0.08], skin)
    skinTube([sleeve, d], [0.082, 0.096], top)
    oval(d, top, 0, 0, 0, 0.095, 0.095, 0.096)
    oval(b, skin, 0, 0, 0, 0.058, 0.064, 0.06)
    oval(c, skin, 0.045, -0.023, 0, 0.124, 0.044, 0.05)
    oval(f, skin, 0, -0.033, 0, 0.043, 0.059, 0.021)
    for (let j = 0; j < 4; j++) {
      oval(
        f,
        skin,
        (j - 1.5) * 0.021,
        -0.105 + 0.006 * Math.abs(j - 1),
        0.007,
        0.009,
        0.048 - 0.004 * Math.abs(j - 1),
        0.01,
      ).rotation.x = -0.19
      oval(
        c,
        skin,
        0.147,
        -0.041,
        (j - 1.5) * 0.022,
        0.034 - j * 0.002,
        0.019,
        0.012,
      )
    }
    oval(f, skin, side * 0.044, -0.055, 0.012, 0.015, 0.038, 0.013).rotation.z =
      side * 0.5
    oval(hem, '#261c1b', 0, 0, 0, 0.108, 0.018, 0.108)
    oval(hem, '#131e24', 0, 0.027, 0, 0.102, 0.006, 0.102)
    oval(sleeve, top, 0, 0, 0, 0.084, 0.018, 0.084)
    if (side === 1) oval(c, '#151b22', 0, 0.047, 0, 0.052, 0.026, 0.052)
    return { side, a, b, c, d, e, f, hem, sleeve }
  })
  function orient(a: T.Bone, b: T.Bone) {
    a.quaternion.setFromUnitVectors(
      up,
      new V().subVectors(a.position, b.position).normalize(),
    )
  }
  function pose() {
    const { t, lean, fall, stand } = s,
      l = lean,
      pad = 1 - T.MathUtils.smoothstep(stand, 0.02, 0.93)
    const swim = clamp((fall - 0.12) * 2) * clamp((3.4 - fall) * 2),
      prone = Math.max(pad, swim)
    const crouch =
      0.12 * Math.abs(l) +
      0.1 * Math.abs(s.roll) +
      0.035 * Math.sin(t * 3.1 + s.pitch * 2) +
      0.14 * s.splash +
      (s.air ? 0.17 : s.barrel ? 0.1 : 0)
    group.position.set(s.x, s.y - 0.66 * s.dive, s.z)
    group.rotation.set(s.pitch, -s.angle - s.spin, s.roll, 'YXZ')
    body.position.set(-swim * 0.85, -swim * 0.42, swim * 0.35)
    body.rotation.z = swim * (1.35 + 0.25 * Math.sin(t * 5))
    body.rotation.x = -swim * 0.23
    hip.position.set(
      0.11 * l + s.roll * 0.24,
      (0.725 - crouch + 0.03 * Math.sin(t * 5)) * (1 - prone) + 0.182 * prone,
      0.14 * prone,
    )
    chest.position
      .copy(hip.position)
      .add(
        new V(
          (-0.035 + s.roll * 0.52 + l * 0.14) * (1 - prone),
          0.43 - 0.36 * prone,
          -0.18 - 0.32 * prone,
        ),
      )
    waist.position.lerpVectors(hip.position, chest.position, 0.45)
    waist.position.x -= 0.043 * (1 - prone)
    neck.position
      .copy(chest.position)
      .add(new V(0, 0.087 - 0.051 * prone, -0.073))
    head.position
      .copy(neck.position)
      .add(new V(0.02, 0.115 - prone * 0.064, -0.06 - prone * 0.075))
    head.rotation.set(0.05 - 0.21 * prone, -s.angle * 0.52, -s.roll * 0.55)
    for (const { side: i, a, b, c, d, e, f, hem, sleeve } of limbs) {
      a.position
        .copy(hip.position)
        .add(new V(i * 0.1 * prone, 0, i * 0.109 * (1 - prone)))
      c.position.set(
        -0.052 + i * 0.049 + prone * i * 0.075,
        0.133 + 0.087 * prone,
        i * 0.365 * (1 - prone) + prone * 0.98,
      )
      c.rotation.y = prone ? -1.57 : i < 0 ? 0.66 : 0
      const axis = new V().subVectors(c.position, a.position),
        len = axis.length()
      axis.normalize()
      const bend = new V(1, 0.25 * prone, i * 0.48)
      bend.addScaledVector(axis, -bend.dot(axis)).normalize()
      b.position
        .lerpVectors(a.position, c.position, 0.5)
        .addScaledVector(
          bend,
          Math.sqrt(Math.max(0.005, 0.415 ** 2 - len ** 2 / 4)) *
            (1 - prone * 0.68),
        )
      hem.position.lerpVectors(a.position, b.position, 0.8)
      d.position
        .copy(chest.position)
        .add(new V(i * (0.09 + 0.118 * prone), 0, i * 0.185 * (1 - prone)))
      const stroke = t * 5 + i * Math.PI * 0.5
      f.position
        .copy(d.position)
        .add(
          new V(
            -0.07 + l * 0.21 + i * 0.35,
            -0.18 + i * l * 0.27 + 0.079 * Math.sin(t * 4 + i),
            i * (0.49 + 0.045 * Math.sin(t * 2 + i)),
          ),
        )
      f.position.lerp(
        d.position
          .clone()
          .add(
            new V(i * 0.26, 0.34 * Math.sin(stroke), 0.47 * Math.cos(stroke)),
          ),
        prone,
      )
      e.position
        .lerpVectors(d.position, f.position, 0.5)
        .add(new V(-0.1, 0.055 + 0.055 * Math.sin(t * 2 + i), 0.035))
      sleeve.position.lerpVectors(d.position, e.position, 0.57)
      orient(a, b)
      orient(b, c)
      orient(hem, b)
      orient(d, e)
      orient(e, f)
      orient(f, e)
      f.rotateX(Math.PI)
      orient(sleeve, e)
    }
  }
  return { group, body, pose }
}
export function Rider({
  s,
  id,
  model,
}: {
  s: Ride
  id: number
  model?: string
}) {
  const scan = useGLTF(import.meta.env.BASE_URL + 'LeePerrySmith.glb').nodes
    .LeePerrySmith as T.Mesh
  const [base, normal] = useTexture([
    import.meta.env.BASE_URL + 'Map-COL.jpg',
    import.meta.env.BASE_URL + 'Infinite-Level_02_Tangent_SmoothUV.jpg',
  ])
  const rig = useMemo(
      () => makeRider(s, id, scan, base, normal),
      [s, id, scan, base, normal],
    ),
    mixer = useRef<T.AnimationMixer | null>(null)
  useEffect(() => {
    let live = true
    if (model)
      new GLTFLoader().load(model, (g) => {
        if (!live) return
        rig.body.visible = false
        rig.group.add(g.scene)
        mixer.current = new T.AnimationMixer(g.scene)
        if (g.animations[0]) mixer.current.clipAction(g.animations[0]).play()
      })
    return () => {
      live = false
      rig.group.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose()
          o.material.dispose()
          if (o instanceof T.SkinnedMesh) o.skeleton.dispose()
        }
      })
    }
  }, [rig, model])
  useFrame((_, dt) => {
    rig.pose()
    mixer.current?.update(dt)
  })
  return <primitive object={rig.group} />
}
