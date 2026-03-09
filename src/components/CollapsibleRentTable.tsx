import { useState } from 'react';
import '../styles/pastures.css';

interface CollapsibleRentTableProps {
  rentByLevel: number[];
  currentLevel: number;
  className?: string;
}

export function CollapsibleRentTable({ 
  rentByLevel, 
  currentLevel, 
  className = '' 
}: CollapsibleRentTableProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className={`pasture-cost-breakdown ${className}`}>
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="pasture-cost-title pasture-rent-toggle"
      >
        Рента по уровням
        <svg
          className={`pasture-toggle-icon ${isExpanded ? 'expanded' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      
      {isExpanded && (
        <div className="pasture-cost-list">
          {rentByLevel.map((rent, index) => (
            <div 
              key={index}
              className={`pasture-cost-item ${index + 1 === currentLevel ? 'current-level' : ''}`}
            >
              <span className="pasture-level-info">
                Ур. {index + 1}
                {index + 1 === currentLevel && (
                  <span className="pasture-current-badge">Текущий</span>
                )}
              </span>
              <span className="pasture-cost-value">{rent} монет/фаза</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
