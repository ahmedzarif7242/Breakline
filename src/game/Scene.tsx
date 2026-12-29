import { Canvas, useFrame } from '@react-three/fiber'
import { useRef, useEffect, useState } from 'react'
import { Vector3, PerspectiveCamera } from 'three'
import { Sea } from '../ocean/Sea'
import { Coast } from '../ocean/Coast'
import { Rider } from '../character/Rider'
import { Spray } from './Spray'
import { audio } from './audio'
import type { Ride } from './session'
import { water } from '../ocean/wave'
type Props = {
  s: Ride
  q: number
  id: number
  volume: number
  paused: boolean
  refresh: () => void
}
function Director({ s, paused, volume, refresh }: Props) {
  const target = useRef(new Vector3()),
    last = useRef(-1),
    frames = useRef(0),
    time = useRef(0)
  useFrame(({ camera: cam, setDpr, viewport }, dt) => {
    const camera = cam as PerspectiveCamera
    if (paused) return
    s.advance(dt)
    const { x, y, z, angle, fall, barrel, air } = s
    const side = s.camera === 2 && !barrel,
      near = s.camera === 1
    const d = barrel ? 3 : near ? 2.65 : side ? -1.6 : 3.6 + s.speed * 0.053
    const extra = side ? 3.05 : barrel ? 0.1 : air ? 1.65 : 1.4
    const cx = x + extra - Math.sin(angle) * d * 0.59
    const cz = z + d * Math.cos(angle * 0.58)
    const shake = 0.055 * s.splash * Math.sin(s.t * 62)
    const cy =
      fall > 1.1
        ? water(cx, cz, s.t, s.power) - 0.64
        : Math.max(
            y + (barrel ? 1.19 : near ? 1.36 : 1.82) + shake,
            water(cx, cz, s.t, s.power) + 0.86,
          )
    const k = last.current < 0 ? 1 : 1 - Math.exp(-dt * 8)
    camera.position.lerp(new Vector3(cx, cy, cz), k)
    target.current.lerp(
      new Vector3(
        x + Math.sin(angle) * 1.4,
        y + (air ? 0.4 : 0.78),
        z - (side ? 0.05 : 1.6),
      ),
      k,
    )
    camera.lookAt(target.current)
    camera.rotateZ(-0.048 * s.lean + shake * 0.13)
    camera.fov +=
      ((camera.aspect < 0.9 ? 78 : 58) +
        s.speed * 0.48 +
        (barrel ? 7 : 0) -
        camera.fov) *
      k
    camera.updateProjectionMatrix()
    if (s.elapsed - last.current > 0.06 || s.done) {
      last.current = s.elapsed
      audio.update(s, volume)
      refresh()
    }
    time.current += dt
    frames.current++
    if (time.current > 3) {
      if (frames.current / time.current < 39)
        setDpr(Math.max(0.65, viewport.dpr * 0.82))
      time.current = frames.current = 0
    }
  }, -1)
  return null
}
export default function Scene(props: Props) {
  const { s, q, id } = props
  const [ready, set] = useState(false)
  useEffect(() => {
    set(true)
    return () => audio.stop()
  }, [])
  return (
    <div className={'scene ' + (s.fall > 1 || s.dive > 0.6 ? 'sub' : '')}>
      <Canvas
        frameloop={props.paused ? 'demand' : 'always'}
        dpr={Math.min(devicePixelRatio, [0.75, 1, 1.35, 1.8][q])}
        camera={{ near: 0.06, far: 2500 }}
        gl={{ antialias: q > 0, powerPreference: 'high-performance' }}
      >
        {ready && (
          <>
            <Director {...props} />
            <Coast s={s} />
            <Sea s={s} q={q} />
            <Rider s={s} id={id} />
            <Spray s={s} q={q} />
          </>
        )}
      </Canvas>
    </div>
  )
}
