import type { FarmState } from '../types'
import { getPlotNodes } from '../molot/farmPlots'
import { FarmPlotCell } from './FarmPlotCell'

type FarmGridProps = {
  farmState: FarmState
  onPlotClick: (id: string) => void
  canAffordUnlock: boolean
}

export const FarmGrid = ({ farmState, onPlotClick, canAffordUnlock }: FarmGridProps) => {
  const plotNodes = getPlotNodes()

  return (
    <div className="farm-grid">
      {farmState.map((plot, index) => {
        const plotNode = plotNodes[index]
        if (!plotNode) {
          return null
        }

        return (
          <FarmPlotCell
            // React key остаётся тем же, чтобы не трогать существующую разметку
            key={plot.id}
            plotNode={plotNode}
            plotId={plot.id}
            onClick={onPlotClick}
            canAffordUnlock={canAffordUnlock}
          />
        )
      })}
    </div>
  )
}

