export const modes = [
  'Free Surf',
  'Challenges',
  'Time Attack',
  'Wave Survival',
  'Trick Competition',
]
export const boards = [
  { name: 'Pulse', speed: 11, turn: 1, grip: 1, color: '#ff6034' },
  { name: 'Vector', speed: 14, turn: 0.88, grip: 0.8, color: '#bafa40' },
  { name: 'Orbit', speed: 10, turn: 1.32, grip: 1.18, color: '#20cafa' },
]
export const surfers = [
  ['Kai', '#b56c44', '#101e2a', '#fb5022', '#422418'],
  ['Malia', '#804129', '#00baba', '#111527', '#21151a'],
  ['Finn', '#e09969', '#f6e6d3', '#1361bb', '#ae6c32'],
]
export const spots = ['Teahupo’o', 'Pipeline', 'Uluwatu']
export const keys = new Set<string>()
export const stick = { x: 0, y: 0 }
export function clear() {
  keys.clear()
  stick.x = stick.y = 0
}
export const held = (...k: string[]) => +k.some((v) => keys.has(v))
