interface LevelSliderProps {
  currentLevel: number;
  maxLevel: number;
  disabled?: boolean;
  className?: string;
}

export function LevelSlider({ 
  currentLevel, 
  maxLevel, 
  disabled = false, 
  className = '' 
}: LevelSliderProps) {
  const percentage = (currentLevel / maxLevel) * 100;

  const getSliderColor = () => {
    if (percentage <= 25) return 'bg-gray-400';
    if (percentage <= 50) return 'bg-blue-500';
    if (percentage <= 75) return 'bg-purple-500';
    if (percentage <= 90) return 'bg-orange-500';
    return 'bg-red-500';
  };

  const getSliderBackground = () => {
    if (disabled) return 'bg-gray-100';
    return 'bg-gray-200';
  };

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex justify-between items-center text-sm">
        <span className="font-medium">Уровень</span>
        <span className={`font-bold ${disabled ? 'text-gray-400' : 'text-blue-600'}`}>
          {currentLevel}/{maxLevel}
        </span>
      </div>
      
      <div className={`relative h-3 rounded-full ${getSliderBackground()}`}>
        <div 
          className={`absolute top-0 left-0 h-3 rounded-full transition-all duration-300 ${getSliderColor()}`}
          style={{ width: `${percentage}%` }}
        />
        
        {/* Level markers */}
        <div className="absolute top-0 left-0 w-full h-3 flex justify-between">
          {Array.from({ length: maxLevel }, (_, i) => (
            <div
              key={i}
              className={`w-0.5 ${i < currentLevel ? 'bg-white' : 'bg-gray-300'}`}
              style={{ marginLeft: i === 0 ? '0' : `${(100 / maxLevel) * i}%` }}
            />
          ))}
        </div>
      </div>
      
      {/* Progress percentage */}
      <div className="text-center text-xs text-gray-600">
        Прогресс: {Math.round(percentage)}%
      </div>
    </div>
  );
}
