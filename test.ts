import R from '@dimforge/rapier3d-compat'
import { Ride } from './src/game/session'
import { keys } from './src/game/data'
await R.init()
for (let i = 0; i < 5; i++) {
  const s = new Ride(i, i % 3, i % 3)
  s.press('Space')
  for (let f = 0; f < 60 * 125 && !s.done; f++) {
    if (f === 80) {
      s.press('Space')
      s.press('KeyE')
    }
    if (f === 240) keys.add('KeyA')
    if (f === 277) keys.clear()
    if (f % 240 === 0) s.press('KeyQ')
    s.advance(1 / 60)
    if (!Number.isFinite(s.y)) throw Error('physics')
  }
  console.log(i, s.tricks, s.strikes, s.tubeTime, s.done, s.label)
  if (!s.tricks || s.done !== !!i) throw Error('mode ' + i)
  s.world.free()
}
const r = new Ride(0, 0, 0)
const run = (seconds: number) => {
  for (let i = 0; i < seconds * 90; i++) r.advance(1 / 90)
}
keys.add('ArrowDown')
run(0.6)
keys.clear()
if (r.dive < 0.8) throw Error('duck dive')
r.press('Space')
keys.add('KeyW')
run(1.5)
keys.clear()
if (r.speed < 6 || r.stand !== 1) throw Error('pop up')
r.press('KeyC')
if (r.camera !== 1) throw Error('camera')
r.press('Space')
r.press('KeyQ')
run(0.55)
if (!r.air || !r.spin) throw Error('rotation')
run(2)
if (!r.airLanded) throw Error('landing')
keys.add('KeyD')
keys.add('ShiftLeft')
run(4)
keys.clear()
if (!r.strikes) throw Error('wipeout')
run(4)
if (r.fall || r.stand) throw Error('recover')
r.world.free()
console.log('Dive, pop-up, camera, spin, landing, wipeout and recovery passed')
