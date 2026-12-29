// Coordinates travel with the main swell. Positive x points toward shore.
export const clamp = (n: number, l = 0, h = 1) => Math.min(h, Math.max(l, n))
export const lip = (z: number, t: number) =>
  0.55 * Math.sin(z * 0.085 + t * 0.48) + 0.28 * Math.sin(z * 0.19 - t * 0.7)
export const size = (z: number, t: number, p: number) =>
  p *
  (3.35 +
    1.35 *
      Math.sin(0.056 * z - 0.6 * t + 0.42 * Math.sin(0.029 * z + 0.36 * t)) +
    0.57 * Math.cos(0.107 * z + 0.21 * t))
export const curl = (z: number, t: number, p: number) => {
  const a =
    clamp((size(z, t, p) - 2.8) / 1.4) *
    clamp(0.78 + 0.55 * Math.sin(0.096 * z - 0.86 * t))
  return a * a * (3 - 2 * a)
}
export function water(x: number, z: number, t: number, p: number) {
  const d = x - lip(z, t)
  return (
    size(z, t, p) *
      Math.exp((-d * d - 2.4 * Math.max(0, d)) / (d < 0 ? 32 : 12.4)) +
    0.09 * Math.sin(x * 1.1 + z * 0.7 + t * 2 + 0.58 * Math.sin(z * 0.41)) +
    0.035 * Math.sin(z * 1.7 - x * 2 + t * 3) +
    0.08 * Math.sin(x * 0.8 - z * 0.42 + t * 1.52) +
    0.23 * Math.sin(x * 0.47 + z * 0.15 + t * 0.84) +
    (0.39 * Math.sin(x * 0.34 + 0.1 * z + 0.31 * t) +
      0.17 * Math.sin(x * 0.81 - 0.42 * z + t * 1.4) +
      0.11 * Math.cos(x * 1.22 + z * 0.71 + t * 0.64)) *
      clamp((Math.abs(d) - 6) / 7)
  )
}
