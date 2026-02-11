import { useGameTime } from '../hooks/useGameTime'
import { StatPill } from './StatPill'

export const TimeWidget = () => {
  const { dayCounter, currentPhase, timeInTOD, dayProgress } = useGameTime()

  const progressPercent = Math.round(dayProgress * 100)
  const phaseProgress = currentPhase.duration > 0 ? timeInTOD / currentPhase.duration : 0
  const phasePercent = Math.min(100, Math.max(0, Math.round(phaseProgress * 100)))

  return (
    <section>
      <h2>Игровое время</h2>
      <div className="time-widget">
        <div className="time-widget__info">
          <StatPill
            className="time-widget__pill time-widget__pill--day"
            iconSrc="/time_day_indicator.png"
            iconAlt="День"
          >
            <span className="time-widget__pill-label">День:</span>
            <strong className="time-widget__pill-value">{dayCounter}</strong>
          </StatPill>
          <StatPill
            className="time-widget__pill time-widget__pill--phase"
            iconSrc="/time_phase_indicator.png"
            iconAlt="Фаза"
          >
            <span className="time-widget__pill-label">Фаза:</span>
            <strong className="time-widget__pill-value">{currentPhase.name}</strong>
          </StatPill>
        </div>

        <div className="time-widget__progress">
          <div
            className="time-widget__progress-fill"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="time-widget__phase-slider">
          <div className="time-widget__phase-label-row">
            <span className="time-widget__phase-label-text">Ход фазы:</span>
            <span className="time-widget__phase-percent">{phasePercent}%</span>
          </div>
          <div className="time-widget__phase-bar">
            <div
              className="time-widget__phase-bar-fill"
              style={{ width: `${phasePercent}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  )
}

