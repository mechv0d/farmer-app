import type { ReactNode } from 'react'
import { PanelIcon } from './PanelIcon'

type StatPillProps = {
  className?: string
  iconSrc?: string | null
  iconAlt?: string
  children: ReactNode
}

export const StatPill = ({ className, iconSrc, iconAlt, children }: StatPillProps) => {
  const mergedClassName = ['stat-pill', className].filter(Boolean).join(' ')

  return (
    <span className={mergedClassName}>
      {iconSrc ? <PanelIcon src={iconSrc} alt={iconAlt ?? ''} /> : null}
      {children}
    </span>
  )
}


