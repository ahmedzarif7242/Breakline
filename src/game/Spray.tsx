import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { useMemo } from 'react'
import type { Ride } from './session'
import { lip, water, curl, size as sizeAt } from '../ocean/wave'

// Fine drops, suspended mist and pockets of white water share a point buffer.
export function Spray({ s, q }: { s: Ride; q: number }) {
  const cloud = useMemo(() => {
    const n = [940, 1700, 2900, 4400][q],
      geo = new T.BufferGeometry()
    const pos = new T.BufferAttribute(new Float32Array(n * 3), 3)
    const state = new T.BufferAttribute(new Float32Array(n * 3), 3)
    geo.setAttribute('position', pos)
    geo.setAttribute('state', state)
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { scale: { value: 1 } },
      vertexShader: `
 attribute vec3 state; varying vec3 sp;uniform float scale;
 void main(){
 sp=state;vec4 eye=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*eye;
 gl_PointSize=clamp(state.y*scale/max(.05,-eye.z),1.,76.);
 }`,
      fragmentShader: `
 varying vec3 sp;
 void main(){
 vec2 p=gl_PointCoord-.5;float d=length(p);
 float alpha=(1.-smoothstep(.06,.5,d))*smoothstep(0.,.35,sp.x);
 if(sp.z>.5){
 float noise=fract(sin(dot(floor(gl_PointCoord*28.),vec2(67.3,115.2)))*4087.);
 alpha*=.061+.19*noise;
 }else alpha*=.88;
 gl_FragColor=vec4(mix(vec3(.72,.93,.98),vec3(1.),smoothstep(-.32,.24,p.x-p.y)),alpha);
 }`,
    })
    return {
      geo,
      mat,
      pos,
      state,
      vel: Array.from({ length: n }, () => new T.Vector3()),
      time: 0,
    }
  }, [q])
  useFrame(({ size, viewport }) => {
    const { pos: a, state, vel } = cloud,
      dt = s.t - cloud.time
    cloud.time = s.t
    if (dt <= 0) return
    cloud.mat.uniforms.scale.value = size.height * viewport.dpr * 0.84
    const sn = Math.sin(s.angle),
      cs = Math.cos(s.angle),
      turn = Math.abs(s.lean)
    const boost = s.splash * 4 + turn * 2.4,
      random = Math.random
    for (let i = 0; i < vel.length; i++) {
      const v = vel[i],
        mist = i % 5 === 0
      const life = state.getX(i) - dt * (mist ? 1.37 : 1.93)
      if (life > 0) {
        v.y += dt * (s.fall && i < vel.length * 0.54 ? 2 : mist ? -3.8 : -9.81)
        v.x += dt * (0.78 - v.x) * (mist ? 1.4 : 0.43)
        a.setXYZ(
          i,
          a.getX(i) + v.x * dt,
          a.getY(i) + v.y * dt,
          a.getZ(i) + v.z * dt,
        )
        state.setX(i, life)
        continue
      }
      state.setX(i, 0)
      const r = random(),
        u = random(),
        sign = random() > 0.5 ? -1 : 1
      let radius = mist ? 0.12 + 0.27 * u : 0.008 + 0.031 * u
      if (i < vel.length * 0.54) {
        if (s.air || random() > dt * (s.speed * 0.41 + boost * 6)) continue
        const side = random() < turn * 0.57 ? -Math.sign(s.lean) : sign
        const tail = 0.12 + random() * 0.78
        const x = s.x - sn * tail + side * cs * 0.235,
          z = s.z + cs * tail + side * sn * 0.216
        const y = water(x, z, s.t, s.power)
        a.setXYZ(i, x, y + 0.055 + u * 0.084, z)
        const out = side * (0.45 + r * (s.speed * 0.15 + boost)) - 0.69 * s.lean
        const carry = s.speed * (0.08 + 0.51 * u)
        v.set(
          out * cs + sn * carry,
          0.54 + r * (s.speed * 0.135 + boost),
          out * sn - cs * carry,
        )
        if (s.fall) {
          v.y = 1 + r
          a.setY(i, s.y - 1.3)
        }
      } else {
        const z = s.z + 3 - r * r * 47,
          x = lip(z, s.t),
          k = curl(z, s.t, s.power)
        if (k < 0.18 && u > 0.43) continue
        const stage = 0.025 + 0.975 * k
        const impact = k > 0.93 && random() < 0.68
        const edge = x + stage * stage * (10 - 5.08 * stage)
        const y =
          water(x, z, s.t, s.power) +
          stage * (3.6 - 2.8 * stage) -
          Math.max(0, (stage - 0.52) / 0.48) ** 2 *
            (sizeAt(z, s.t, s.power) + 1.03)
        a.setXYZ(
          i,
          edge + sign * 0.15 * random(),
          impact ? water(edge, z, s.t, s.power) + 0.06 : y + u * 0.18,
          z,
        )
        v.set(
          0.64 + u * 2.8,
          impact ? 1 + r * 5 : 1.8 - k * 2.9 + random() * 1.6,
          sign * random() * 1.3,
        )
        radius *= impact ? 4.1 : 2.1
      }
      state.setXYZ(i, 0.38 + random() * 0.62, radius, mist ? 1 : 0)
    }
    a.needsUpdate = state.needsUpdate = true
  })
  return (
    <points
      renderOrder={3}
      frustumCulled={false}
      geometry={cloud.geo}
      material={cloud.mat}
    />
  )
}
