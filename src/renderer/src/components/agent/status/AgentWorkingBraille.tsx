import {
  BOX,
  GRID_COLUMNS,
  GRID_ROWS,
  FRAMES,
  STILL
} from '#shared/agent-status/presentation/agent-working-braille'
import React from 'react'
import { cn } from '@/lib/class-names'
import { observeOffscreenAnimation } from '@/lib/window-activity/offscreen-animation-pause'
import { handleBrailleSpinnerAnimationStart } from '@/components/ui/shared-animation-clock'

// Multi-color diagonal gradient tiled per 12x12 Braille cell so every frame glows with vibrant gradient dots.
const BRAILLE_GRAD_ID = 'orca-harness-braille-grad'
const BRAILLE_PAT_ID = 'orca-harness-braille-pat'
const DOTS = (
  <span
    style={{ width: `${100 * GRID_COLUMNS}%`, height: `${100 * GRID_ROWS}%` }}
    className="agent-working-braille-frames absolute top-0 left-0 block"
  >
    <svg
      viewBox={`0 0 ${GRID_COLUMNS * BOX} ${GRID_ROWS * BOX}`}
      className="agent-working-braille-gradient-svg block size-full"
    >
      <defs>
        <linearGradient id={BRAILLE_GRAD_ID} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="35%" stopColor="#818cf8" />
          <stop offset="70%" stopColor="#f472b6" />
          <stop offset="100%" stopColor="#fbbf24" />
        </linearGradient>
        <pattern id={BRAILLE_PAT_ID} width={BOX} height={BOX} patternUnits="userSpaceOnUse">
          <rect width={BOX} height={BOX} fill={`url(#${BRAILLE_GRAD_ID})`} />
        </pattern>
      </defs>
      <path d={FRAMES.lit} fill={`url(#${BRAILLE_PAT_ID})`} className="motion-reduce:hidden" />
      <path
        d={FRAMES.half}
        fill={`url(#${BRAILLE_PAT_ID})`}
        opacity={0.5}
        className="motion-reduce:hidden"
      />
      {/* Reduced motion lights every dot so the still mark looks intentional (#9515). */}
      <path d={STILL} fill={`url(#${BRAILLE_PAT_ID})`} className="motion-safe:hidden" />
    </svg>
  </span>
)

/** The "New agent loader": every braille frame sits in one grid stepped on the compositor
 *  (main.css), so each mark costs a single animation and no JS. */
export function AgentWorkingBraille({
  className,
  style
}: {
  className?: string
  style?: React.CSSProperties
}): React.JSX.Element {
  return (
    <span
      ref={observeOffscreenAnimation}
      aria-hidden="true"
      onAnimationStart={handleBrailleSpinnerAnimationStart}
      data-agent-spinner=""
      style={style}
      className={cn('relative block shrink-0 overflow-hidden', className)}
    >
      {DOTS}
    </span>
  )
}
