import R from '@dimforge/rapier3d-compat'
import { clamp, water, size, lip, curl } from '../ocean/wave'
import { keys, boards, stick, held } from './data'
let nextId = 0
export class Ride {
  readonly id = ++nextId
  maneuver = 0
  actionTime = 0
  airLanded = false
  world = new R.World({ x: 0, y: -9.81, z: 0 })
  body = this.world.createRigidBody(R.RigidBodyDesc.dynamic().lockRotations())
  x = 3
  y = 0
  z = 0
  t = 0
  elapsed = 0
  speed = 6
  angle = 0
  lean = 0
  pitch = 0
  roll = 0
  power = 1
  height = 3
  face = 3
  air = 0
  spin = 0
  trick = 0
  splash = 0
  fall = 0
  stand = 0
  dive = 0
  barrel = false
  tubeTime = 0
  tube = 0
  score = 0
  combo = 0
  best = 0
  chain = 0
  tricks = 0
  label = ''
  points = 0
  message = 0
  cooldown = 0
  lastTurn = 0
  turning = 0
  strikes = 0
  done = false
  camera = 0
  maxWave = 0
  distance = 0
  danger = 0
  accumulator = 0
  constructor(
    public mode: number,
    public board: number,
    public spot: number,
  ) {
    this.world.createCollider(
      R.ColliderDesc.cuboid(0.23, 0.035, 0.94).setMass(77),
      this.body,
    )
    this.world.timestep = 1 / 90
    this.reset()
  }
  get duration() {
    return [0, 120, 90, 0, 60][this.mode]
  }
  get target() {
    return [
      'Find your line',
      this.tricks < 5
        ? 'Land 5 tricks  ·  ' + this.tricks + '/5'
        : 'Ride the tube  ·  ' + Math.min(3, this.tubeTime).toFixed(1) + '/3 s',
      'Highest score wins',
      'Stay upright',
      'Trick points only',
    ][this.mode]
  }
  reset() {
    this.x = 3 + lip(this.z, this.t)
    this.y = water(this.x, this.z, this.t, this.power) + 0.09
    this.body.setTranslation({ x: this.x, y: this.y, z: this.z }, true)
    this.body.setLinvel({ x: 0, y: 0, z: -6 }, true)
    this.speed = 6
    this.stand =
      this.danger =
      this.angle =
      this.lean =
      this.air =
      this.spin =
      this.trick =
      this.dive =
        0
  }
  award(name: string, value: number, quality = 1) {
    this.combo = Math.min(10, this.chain > 0 ? this.combo + 1 : 1)
    this.chain = 4
    this.best = Math.max(this.best, this.combo)
    this.points = Math.round(
      value *
        (0.55 + this.speed / 20) *
        (0.7 + this.height * 0.12) *
        quality *
        this.combo,
    )
    this.score += this.points
    this.tricks++
    this.label = name
    this.message = 1.55
  }
  wipe() {
    this.maneuver = this.actionTime = 0
    this.fall = 3.4
    this.strikes++
    this.splash = 1
    this.chain = this.combo = this.air = this.trick = this.spin = 0
    this.label = 'Wipeout'
    this.points = 0
    this.message = 2
    this.barrel = false
  }
  press(code: string) {
    if (code === 'KeyC') this.camera = (this.camera + 1) % 3
    if (this.fall || this.done) return
    if (code === 'Space' && !this.air) {
      if (!this.stand) {
        this.stand = 0.01
        this.dive = 0
      } else if (this.stand === 1 && !this.maneuver && this.speed > 4) {
        this.air = 0.001
        this.splash = 0.7
        this.body.setLinvel(
          {
            x: this.body.linvel().x,
            y: 4.5 + this.speed * 0.12,
            z: this.body.linvel().z,
          },
          true,
        )
      }
    }
    if (
      (code === 'KeyQ' || code === 'KeyE') &&
      this.stand === 1 &&
      !this.trick
    ) {
      const dir = code === 'KeyQ' ? -1 : 1
      if (this.air) this.trick = dir
      else if (this.cooldown <= 0 && this.speed > 4) {
        this.maneuver = dir
        this.actionTime = 0.67
        this.splash = 1
        this.cooldown = 1.15
      }
    }
  }
  advance(dt: number) {
    this.accumulator += Math.min(0.125, dt) * (this.air ? 0.72 : 1)
    while (this.accumulator >= 1 / 90 && !this.done) {
      this.step(1 / 90)
      this.accumulator -= 1 / 90
    }
  }
  step(dt: number) {
    this.t += dt
    this.elapsed += dt / (this.air ? 0.72 : 1)
    this.splash = Math.max(0, this.splash - dt * 2)
    this.message -= dt
    this.cooldown -= dt
    this.chain -= dt
    if (this.chain <= 0) this.combo = 0
    if (
      (this.duration && this.elapsed >= this.duration) ||
      (this.mode === 1 && this.tricks >= 5 && this.tubeTime >= 3)
    )
      this.done = true
    if (this.fall) {
      this.fall = Math.max(0, this.fall - dt)
      if (!this.fall) {
        if (this.mode === 3) this.done = true
        this.reset()
      }
      return
    }
    const b = boards[this.board],
      steering = clamp(
        stick.x + held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft'),
        -1,
        1,
      )
    const thrust = clamp(
      stick.y + held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown'),
      -1,
      1,
    )
    let turn = steering
    if (this.maneuver) {
      this.actionTime -= dt
      turn = clamp(
        this.maneuver * Math.sin((0.67 - this.actionTime) * 7.9) +
          0.5 * steering,
        -1,
        1,
      )
      if (this.actionTime <= 0) {
        if (this.danger < 0.4)
          this.award(
            this.maneuver < 0
              ? this.face < 1.6
                ? 'Floater'
                : 'Snap'
              : 'Cutback',
            this.maneuver < 0 ? 95 : 125,
            1 - this.danger,
          )
        this.maneuver = 0
      }
    }
    const hard = held('ShiftLeft', 'ShiftRight'),
      weight = this.stand * (1 + 0.55 * hard)
    this.power =
      [1, 1.2, 0.83][this.spot] *
      (this.mode === 3 ? 1 + Math.min(0.85, this.elapsed / 100) : 1)
    const { x, z, t, power: p } = this
    this.height = size(z, t, p)
    this.face = x - lip(z, t)
    const h = water(x, z, t, p),
      sx = (water(x + 0.23, z, t, p) - water(x - 0.23, z, t, p)) / 0.46
    const sz = (water(x, z + 0.65, t, p) - water(x, z - 0.65, t, p)) / 1.3
    if (this.stand) this.stand = Math.min(1, this.stand + dt * 1.65)
    this.dive += ((!this.stand && thrust < 0 ? 1 : 0) - this.dive) * dt * 6
    this.lean += (turn * weight - this.lean) * dt * 6
    this.angle +=
      (turn * (0.72 + 0.65 * hard + 0.32 * Math.abs(this.maneuver)) * b.turn -
        this.angle) *
      dt *
      (this.air ? 1.3 : 3.3)
    const sn = Math.sin(this.angle),
      cs = Math.cos(this.angle),
      slope = sx * sn - sz * cs
    const push = clamp(1 - Math.abs(this.face - 2.5) / 5) * this.height * 0.66
    const drag = this.speed * this.speed * (0.042 + 0.025 * Math.abs(this.lean))
    if (!this.air)
      this.speed = clamp(
        this.speed +
          dt *
            ((this.stand ? 2.3 + push : 1.6) +
              thrust * 3.7 -
              drag -
              3.4 * slope),
        2,
        b.speed + 2,
      )
    const v = this.body.linvel(),
      lift = 0.045 + 0.00048 * this.speed ** 2
    // Spring buoyancy with moving-surface damping, rail grip and shoreward flow.
    const flow = 2.1 + 0.4 * Math.sin(0.5 * t),
      vx =
        sn * this.speed +
        clamp(
          (3.12 + Math.sin(t * 0.64) * 0.64 - this.face) * flow * 0.54,
          -3,
          3,
        )
    const vz = -cs * this.speed,
      vy = this.air
        ? v.y
        : v.y +
          dt *
            (9.81 + (h + lift - this.y) * 380 + 29 * (vx * sx + vz * sz - v.y))
    const grip = dt * (this.air ? 1 : 8 * b.grip)
    this.body.setLinvel(
      { x: v.x + (vx - v.x) * grip, y: vy, z: v.z + (vz - v.z) * grip },
      true,
    )
    this.world.step()
    const pos = this.body.translation()
    this.x = pos.x
    this.y = pos.y
    this.z = pos.z
    this.roll +=
      ((this.air ? -0.18 * this.trick : Math.atan(sx * cs + sz * sn) * 0.56) -
        0.27 * this.lean -
        this.roll) *
      dt *
      9
    this.pitch +=
      ((this.air ? v.y * 0.075 : Math.atan(slope) * 0.78 + 0.055) -
        this.pitch) *
      dt *
      10
    if (this.air) {
      this.air += dt
      this.spin += dt * this.trick * 5.65
      if (this.air > 0.25 && this.y <= water(this.x, this.z, t, p) + lift) {
        let quality = 1 - Math.abs(Math.sin(this.spin / 2)) * 0.76
        if (quality < 0.38 / b.grip || Math.abs(this.lean) > 1.48) {
          this.wipe()
          return
        }
        this.award(
          this.trick
            ? (this.trick < 0 ? 'Backside ' : 'Frontside ') +
                (Math.abs(this.spin) > 5.65 ? '360' : 'air')
            : 'Straight air',
          this.trick ? 320 : 160,
          quality,
        )
        this.airLanded = true
        this.air = this.trick = this.spin = 0
        this.splash = 1
        this.body.setLinvel({ x: v.x, y: 0, z: v.z }, true)
      }
    }
    const c = curl(z, t, p)
    this.barrel =
      !!this.stand &&
      !this.air &&
      c > 0.68 &&
      this.face > 1.6 &&
      this.face < 4.1
    if (this.stand === 1) {
      this.maxWave = Math.max(this.maxWave, this.height)
      this.distance += dt * this.speed
      if (this.mode !== 4) this.score += dt * this.speed * (this.barrel ? 5 : 1)
      if (this.barrel) {
        this.tubeTime += dt
        this.tube += dt
        if (this.tube >= 1) {
          this.tube--
          this.award('Barrel', 150)
        }
      } else this.tube = 0
      if (!this.air && Math.abs(this.lean) > 0.6) {
        this.turning += dt
        if (this.turning > 0.42 && this.cooldown <= 0) {
          this.award(
            this.lastTurn * turn < 0
              ? 'Cutback'
              : this.face < 2
                ? 'Top turn'
                : this.face > 4
                  ? 'Bottom turn'
                  : hard
                    ? 'Power carve'
                    : 'Carve',
            hard ? 110 : 60,
          )
          this.lastTurn = turn
          this.cooldown = 1
          this.turning = 0
        }
      } else this.turning = 0
      const unsafe =
        this.face < -0.35 ||
        this.face > 8 ||
        this.speed < 3 ||
        (c > 0.94 && this.face > 4.15 && this.face < 5.1) ||
        (this.mode === 3 && t > 8 && c > 0.85 && Math.abs(this.lean) < 0.18)
      this.danger = clamp(this.danger + dt * (unsafe ? 1 : -1.6), 0, 2)
      if (this.danger > 0.95 * b.grip) this.wipe()
    } else if (this.mode === 3 && t > 6) this.wipe()
  }
}
export const initialize = () => R.init()
