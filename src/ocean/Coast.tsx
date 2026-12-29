import * as T from 'three'
import { useTexture } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, useEffect } from 'react'
import type { Ride } from '../game/session'
function landscape(spot: number) {
  const group = new T.Group()
  let seed = 54 + spot
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const rock = new T.DodecahedronGeometry(1, 1),
    leaf = new T.SphereGeometry(1, 6, 4),
    trunk = new T.CylinderGeometry(0.1, 0.18, 1, 6)
  const batches = new Map<T.BufferGeometry, T.Object3D[]>()
  function add(
    g: T.BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    ry = 0,
  ) {
    const obj = new T.Object3D()
    obj.position.set(x, y, z)
    obj.scale.set(w, h, d)
    obj.rotation.set(0, ry, rz, 'YXZ')
    obj.updateMatrix()
    obj.userData.color = color
    if (!batches.has(g)) batches.set(g, [])
    batches.get(g)!.push(obj)
  }
  {
    for (let i = 0; i < 39; i++) {
      const z = i * 3 - 65,
        h = 7 + 11 * rand() + 6 * Math.sin(i * 0.31 + spot)
      add(
        rock,
        rand() > 0.5 ? '#265748' : '#396350',
        52 + rand() * 8,
        -2,
        z,
        9,
        h,
        11,
      )
      add(rock, '#493f36', 33 + rand() * 7, 0, z, 1 + rand() * 2, rand() * 2, 2)
      add(rock, '#e9cd96', 46, -0.8, z, 12, 2.3, 12)
      const x = 37 + rand() * 5,
        k = 4 + rand() * 5,
        tilt = rand() * 0.34
      add(trunk, '#65533a', x, k / 2, z, 1, k, 1, tilt)
      for (let m = 0; m < 8; m++) {
        let a = m * 0.785
        add(
          leaf,
          m % 2 ? '#598027' : '#31662c',
          x - tilt * k + Math.cos(a),
          k - 0.15,
          z - Math.sin(a),
          1.85,
          0.16,
          0.42,
          rand() - 0.67,
          a,
        )
      }
    }
  }
  batches.forEach((items, g) => {
    const m = new T.InstancedMesh(
      g,
      new T.MeshStandardMaterial({ roughness: 1, flatShading: true }),
      items.length,
    )
    items.forEach((v, i) => {
      m.setMatrixAt(i, v.matrix)
      m.setColorAt(i, new T.Color(v.userData.color))
    })
    group.add(m, m.clone(), m.clone())
  })
  return group
}
export function Coast({ s }: { s: Ride }) {
  const sky = useTexture(import.meta.env.BASE_URL + 'sky.png')
  const coast = useMemo(() => landscape(s.spot), [s])
  const light = useRef<T.DirectionalLight>(null!)

  useEffect(
    () => () => {
      coast.traverse((m) => {
        if (m instanceof T.InstancedMesh) {
          m.dispose()
          m.geometry.dispose()
          m.material.dispose()
        }
      })
    },
    [coast],
  )
  useFrame(() => {
    coast.position.z = s.z + (-s.z % 117)
    coast.children.forEach((m, i) => (m.position.z = ((i % 3) - 1) * 117 - 45))
    light.current.intensity = 2.3 + 0.35 * Math.sin(s.t * 0.4)
  })
  return (
    <>
      <mesh frustumCulled={false} renderOrder={-5}>
        <sphereGeometry args={[900, 40, 20]} />
        <shaderMaterial
          uniforms={{ sky: { value: sky }, bearing: { value: s.spot * 0.29 } }}
          side={T.BackSide}
          depthWrite={false}
          vertexShader={`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`}
          fragmentShader={`uniform sampler2D sky;uniform float bearing; varying vec3 v;
 void main(){vec3 d=normalize(v);float u=(atan(d.x,-d.z)+bearing)/2.72+.55;
 vec3 c=texture2D(sky,vec2(1.-abs(mod(u,2.)-1.),.035+asin(d.y)*1.52)).rgb;
 gl_FragColor=vec4(mix(c,vec3(.61,.83,.96),.28*(1.-smoothstep(.0,.32,d.y))),1.);
 #include <colorspace_fragment>
 }`}
        />
      </mesh>
      <fogExp2 attach="fog" args={['#b4dfec', 0.014]} />
      <hemisphereLight args={['#fffafa', '#84d7ef', 1.75]} />
      <directionalLight ref={light} position={[7, 6, -4]} />
      <primitive object={coast} />
    </>
  )
}
