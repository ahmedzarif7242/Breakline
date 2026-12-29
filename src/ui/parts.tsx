import type { ReactNode } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react'

// Top view of a board. The outline follows its numbers: the fast one is
// narrow, the one that turns hard is wide.
export function BoardShape({ color, width }: { color: string; width: number }) {
  return (
    <svg className="board-shape" viewBox="-12 0 24 60" aria-hidden="true">
      <g transform={`scale(${width} 1)`}>
        <path
          fill="#f3f7f4"
          d="M0 1C7 11 9.4 25 8.6 39 8.2 48 5.8 55 4 59h-8c-1.8-4-4.2-11-4.6-20C-9.4 25-7 11 0 1Z"
        />
        <path
          fill={color}
          d="M0 1c4 5.700 6.500 12.500 7.700 20L-6 12.500C-4.500 8.200-2.300 4.300 0 1Z"
        />
        <path fill="#15252b" d="M-5.600 44H5.600L4 56h-8Z" />
      </g>
    </svg>
  )
}

// A breaking wave drawn to scale, so the three spots compare at a glance.
export function Swell({ height }: { height: number }) {
  return (
    <svg className="swell" viewBox="0 0 72 48" aria-hidden="true">
      <path
        transform={`translate(0 48) scale(1 ${height / 6}) translate(0 -48)`}
        d="M0 48C20 46 24 5 47 3c12-1 19 8 16 17-3-7-11-8-15-1-6 11 5 25 24 29Z"
      />
    </svg>
  )
}

export function Meter({
  label,
  value,
  min,
  max,
}: {
  label: string
  value: number
  min: number
  max: number
}) {
  return (
    <span className="meter">
      {label}
      <i>
        <b style={{ width: ((value - min) / (max - min)) * 100 + '%' }} />
      </i>
    </span>
  )
}

// The bundled Barlow subset has no arrow glyphs, so arrows are drawn as icons.
const arrows: Record<string, ReactNode> = {
  up: <ArrowUp aria-label="Up arrow" />,
  down: <ArrowDown aria-label="Down arrow" />,
  left: <ArrowLeft aria-label="Left arrow" />,
  right: <ArrowRight aria-label="Right arrow" />,
}
export function Keys({ of }: { of: string }) {
  return (
    <span className="keys">
      {of.split(' ').map((k) => (
        <kbd key={k}>{arrows[k] ?? k}</kbd>
      ))}
    </span>
  )
}
