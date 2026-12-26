import { KILL_ATLAS_SIZE, KILL_ATLAS_URL, KILL_ICON_UV } from '../render/killIcons'
import type { KillIcon } from '../types'

/** One kill icon cut out of the atlas with CSS. */
export function KillIconView({ icon, scale = 1 }: { icon: KillIcon; scale?: number }) {
  const [u0, v0, u1, v1] = KILL_ICON_UV[icon]
  return (
    <span
      className="kill-icon"
      style={{
        width: (u1 - u0) * scale,
        height: (v1 - v0) * scale,
        backgroundImage: `url(${KILL_ATLAS_URL})`,
        backgroundSize: `${KILL_ATLAS_SIZE.w * scale}px ${KILL_ATLAS_SIZE.h * scale}px`,
        backgroundPosition: `${-u0 * scale}px ${-v0 * scale}px`,
      }}
    />
  )
}
