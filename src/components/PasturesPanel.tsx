import { PastureCard } from './PastureCard';
import { usePastureRent } from '../hooks/usePastureRent';
import { useMoneySync } from '../hooks/useMoneySync';
import '../styles/pastures.css';

export function PasturesPanel() {
  const { money: playerMoney, actualMoney, isAnimating, updateMoney } = useMoneySync();
  const { totalRent, pastureService } = usePastureRent();

  const pastureConfigs = pastureService.getAllPastureConfigs();

  return (
    <div className="pastures-container">
      {/* Header */}
      <div className="pastures-header">
        <h2 className="pastures-title">Пастбища</h2>
        
        {/* Stats */}
        <div className="pastures-stats">
          <div className={`stat-card money ${isAnimating ? 'animating' : ''}`}>
            <div className="stat-label">Ваши монеты</div>
            <div className="stat-value">{playerMoney.toLocaleString()}</div>
          </div>
          <div className="stat-card rent">
            <div className="stat-label">Общая рента/фаза</div>
            <div className="stat-value">+{totalRent.toLocaleString()}</div>
          </div>
          <div className="stat-card count">
            <div className="stat-label">Куплено пастбищ</div>
            <div className="stat-value">{pastureService.getPastures().length}/4</div>
          </div>
        </div>

        {/* Info */}
        <div className="pastures-info">
          <div className="pastures-info-title">Как работает:</div>
          <ul className="pastures-info-list">
            <li>Рента начисляется при смене фазы дня (утро → день → вечер → ночь)</li>
            <li>Пастбище можно купить только один раз</li>
            <li>Апгрейд увеличивает ренту в следующую фазу дня</li>
            <li>Рента не начисляется когда вкладка не в фокусе</li>
          </ul>
        </div>
      </div>

      {/* Pastures Grid */}
      <div className="pastures-grid">
        {pastureConfigs.map((config) => (
          <PastureCard
            key={config.id}
            config={config}
            pastureService={pastureService}
            playerMoney={playerMoney}
            actualMoney={actualMoney}
            onMoneyChange={updateMoney}
          />
        ))}
      </div>

      {/* Summary */}
      <div className="pastures-summary">
        <h3 className="pastures-summary-title">Сводка</h3>
        <div className="pastures-summary-grid">
          <div className="pastures-summary-item">
            <div className="pastures-summary-label">Куплено пастбищ</div>
            <div className="pastures-summary-value money">{pastureService.getPastures().length}/4</div>
          </div>
          <div className="pastures-summary-item">
            <div className="pastures-summary-label">Следующий доход</div>
            <div className="pastures-summary-value rent">+{totalRent.toLocaleString()} монет</div>
          </div>
          <div className="pastures-summary-item">
            <div className="pastures-summary-label">Прогресс</div>
            <div className="pastures-summary-value progress">
              {Math.round((pastureService.getPastures().length / 4) * 100)}%
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
