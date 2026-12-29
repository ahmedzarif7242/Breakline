import type { Ride } from './session'
class SurfSound {
  context?: AudioContext
  master!: GainNode
  filter!: BiquadFilterNode
  channels: GainNode[] = []
  pan!: StereoPannerNode
  last = 0
  start() {
    if (this.context) {
      void this.context.resume()
      return
    }
    const a = (this.context = new AudioContext())
    this.master = a.createGain()
    this.master.gain.value = 0
    this.master.connect(a.destination)
    this.filter = a.createBiquadFilter()
    this.filter.connect(this.master)
    this.pan = a.createStereoPanner()
    this.pan.connect(this.filter)
    const buf = a.createBuffer(2, a.sampleRate * 6, a.sampleRate)
    for (let i = 0; i < 2; i++) {
      const data = buf.getChannelData(i)
      for (let j = 0; j < data.length; j++) data[j] = Math.random() * 2 - 1
    }
    for (const freq of [260, 780, 4200, 1250, 6200]) {
      const src = a.createBufferSource(),
        band = a.createBiquadFilter(),
        gain = a.createGain()
      band.type = 'bandpass'
      band.frequency.value = freq
      band.Q.value = 0.59
      src.buffer = buf
      src.loop = true
      src.connect(band)
      band.connect(gain)
      gain.gain.value = 0
      gain.connect(freq === 260 ? this.filter : this.pan)
      src.start(0, Math.random() * 5)
      this.channels.push(gain)
    }
  }
  update(s: Ride, volume: number) {
    if (!this.context) return
    const t = this.context.currentTime
    this.master.gain.setTargetAtTime(volume * 0.44, t, 0.07)
    this.filter.frequency.setTargetAtTime(
      s.fall > 1 || s.dive > 0.6 ? 320 : 15500,
      t,
      0.13,
    )
    this.pan.pan.setTargetAtTime(0.36 * s.lean, t, 0.1)
    const splash = s.splash,
      ride = s.air ? 0 : s.speed / 14
    const levels = [
      0.56 + 0.22 * Math.sin(s.t),
      s.height * 0.058 + (s.barrel ? 0.28 : 0),
      ride * 0.13 + splash * 0.35,
      0.18 * splash +
        0.08 * Math.abs(s.lean) +
        (!s.stand ? 0.1 * Math.abs(Math.sin(s.t * 5)) : 0),
      0.03 + s.speed * 0.004 + Math.abs(s.trick) * 0.09,
    ]
    levels.forEach((v, i) => this.channels[i].gain.setTargetAtTime(v, t, 0.065))
    if (s.tricks > this.last) this.channels[3].gain.setValueAtTime(0.55, t)
    this.last = s.tricks
  }
  stop() {
    if (this.context)
      this.master.gain.setTargetAtTime(0, this.context.currentTime, 0.035)
  }
}
export const audio = new SurfSound()
