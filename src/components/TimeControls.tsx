import { useGameTime } from '../hooks/useGameTime'

const SPEED_OPTIONS = [0.1, 0.5, 1, 2, 3, 5, 10]

export const TimeControls = () => {
  const { speedMultiplier, setSpeedMultiplier } = useGameTime()

  return (
    <section>
      <h2>Скорость времени</h2>
      <div className="time-controls">
        {SPEED_OPTIONS.map((value) => (
          <button
            key={value}
            type="button"
            className={value === speedMultiplier ? 'time-controls__button--active' : ''}
            onClick={() => setSpeedMultiplier(value)}
          >
            x{value}
          </button>
        ))}
      </div>
      {/* <p>Текущий коэффициент: {speedMultiplier}</p> */}
    </section>
  )
}

