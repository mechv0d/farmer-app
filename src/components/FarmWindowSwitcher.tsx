import React from 'react'

type WindowType = 'farm' | 'stable'

interface FarmWindowSwitcherProps {
  activeWindow: WindowType
  setActiveWindow: (window: WindowType) => void
}

export const FarmWindowSwitcher: React.FC<FarmWindowSwitcherProps> = ({
  activeWindow,
  setActiveWindow,
}) => {
  return (
    <div style={{ marginBottom: '1rem' }}>
      <button
        type="button"
        onClick={() => setActiveWindow('farm')}
        style={{
          marginRight: '0.5rem',
          backgroundColor: activeWindow === 'farm' ? '#4CAF50' : '#f0f0f0',
          color: activeWindow === 'farm' ? 'white' : 'black',
        }}
      >
        Ферма
      </button>
      <button
        type="button"
        onClick={() => setActiveWindow('stable')}
        style={{
          backgroundColor: activeWindow === 'stable' ? '#4CAF50' : '#f0f0f0',
          color: activeWindow === 'stable' ? 'white' : 'black',
        }}
      >
        Стойла
      </button>
    </div>
  )
}
