import { Camera, ArrowUp } from 'lucide-react'
import type { Ride } from '../game/session'
import { keys, stick } from '../game/data'
import { clamp } from '../ocean/wave'
export function Touch({ s }: { s: Ride }) {
  function move(e: React.PointerEvent<HTMLDivElement>) {
    const el = e.currentTarget
    if (!el.hasPointerCapture(e.pointerId)) return
    const r = el.getBoundingClientRect()
    stick.x = clamp((e.clientX - r.x - r.width / 2) / 40, -1, 1)
    stick.y = clamp((r.y + r.height / 2 - e.clientY) / 40, -1, 1)
  }
  return (
    <div className="touch">
      <div
        className="joy"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          move(e)
        }}
        onPointerMove={move}
        onLostPointerCapture={() => (stick.x = stick.y = 0)}
      >
        <i
          style={{
            transform:
              'translate(' + stick.x * 36 + 'px,' + -stick.y * 36 + 'px)',
          }}
        />
      </div>
      <div>
        {['KeyC', 'ShiftLeft', 'KeyQ', 'KeyE', 'Space'].map((key, i) => (
          <button
            key={key}
            aria-label={['Change camera', 'Carve', 'Snap', 'Cut', 'Jump'][i]}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              keys.add(key)
              s.press(key)
            }}
            onLostPointerCapture={() => keys.delete(key)}
          >
            {[<Camera />, 'Carve', 'Snap', 'Cut', <ArrowUp />][i]}
          </button>
        ))}
      </div>
    </div>
  )
}
