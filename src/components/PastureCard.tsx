import { PastureService, type PastureConfig } from '../molot/PastureService';
import { LevelSlider } from './LevelSlider';
import { CollapsibleRentTable } from './CollapsibleRentTable';
import '../styles/pastures.css';

interface PastureCardProps {
  config: PastureConfig;
  pastureService: PastureService;
  playerMoney: number;
  actualMoney: number; // For purchase/upgrade checks
  onMoneyChange?: () => void;
}

export function PastureCard({ 
  config, 
  pastureService, 
  playerMoney, 
  actualMoney,
  onMoneyChange
}: PastureCardProps) {
  const isPurchased = pastureService.isPasturePurchased(config.id);
  const currentLevel = pastureService.getPastureLevel(config.id);
  const currentRent = pastureService.getPastureRent(config.id);
  const upgradeCost = pastureService.getUpgradeCost(config.id);
  const canUpgrade = upgradeCost > 0 && actualMoney >= upgradeCost && currentLevel < config.maxLevel;
  const canBuy = !isPurchased && actualMoney >= config.buyPrice;

  const handleBuy = () => {
    if (pastureService.buyPasture(config.id)) {
      onMoneyChange?.();
    }
  };

  const handleUpgrade = () => {
    if (pastureService.upgradePasture(config.id)) {
      onMoneyChange?.();
    }
  };

  return (
    <div className={`pasture-card ${isPurchased ? 'purchased' : 'not-purchased'}`}>
      {/* Header */}
      <div className="pasture-card-header">
        <div>
          <h3 className="pasture-card-title">{config.name}</h3>
          <div className="pasture-card-badges">
            {isPurchased ? (
              <>
                <span className="pasture-card-badge">
                  Уровень {currentLevel}/{config.maxLevel}
                </span>
                <span className="pasture-card-badge rent">
                  +{currentRent} монет/фаза
                </span>
              </>
            ) : (
              <span className="pasture-card-badge">Не куплено</span>
            )}
          </div>
        </div>
        <div className="pasture-card-number">#{config.id}</div>
      </div>

      {/* Content */}
      <div className="pasture-card-content">
        {/* Purchase button */}
        {!isPurchased && (
          <button
            onClick={handleBuy}
            disabled={!canBuy}
            className={`pasture-purchase-btn ${canBuy ? 'can-buy' : 'cannot-buy'}`}
          >
            {canBuy ? `Купить за ${config.buyPrice} монет` : `Недостаточно монет (нужно ${config.buyPrice})`}
          </button>
        )}

        {/* Purchased pasture info */}
        {isPurchased && (
          <>
            {/* Rent display */}
            <div className="pasture-rent-display">
              <div className="pasture-rent-label">Текущая рента</div>
              <div className="pasture-rent-value">+{currentRent}</div>
              <div className="pasture-rent-unit">монет за фазу дня</div>
            </div>

            {/* Level slider */}
            <LevelSlider
              currentLevel={currentLevel}
              maxLevel={config.maxLevel}
              disabled={currentLevel >= config.maxLevel}
            />

            {/* Upgrade button */}
            {currentLevel < config.maxLevel && (
              <button
                onClick={handleUpgrade}
                disabled={!canUpgrade}
                className={`pasture-upgrade-btn ${canUpgrade ? 'can-upgrade' : 'cannot-upgrade'}`}
              >
                {canUpgrade 
                  ? `Апгрейд до ${currentLevel + 1} ур. за ${upgradeCost} монет`
                  : `Недостаточно монет (нужно ${upgradeCost})`
                }
              </button>
            )}

            {/* Max level indicator */}
            {currentLevel >= config.maxLevel && (
              <div className="pasture-max-level">
                🏆 Максимальный уровень достигнут!
              </div>
            )}

            {/* Collapsible rent table */}
            <CollapsibleRentTable
              rentByLevel={config.rentByLevel}
              currentLevel={currentLevel}
            />
          </>
        )}

        {/* Cost breakdown for unpurchased pasture */}
        {!isPurchased && (
          <div className="pasture-cost-breakdown">
            <div className="pasture-cost-title">Стоимость улучшений:</div>
            <div className="pasture-cost-list">
              {config.upgradeCosts.map((cost, index) => (
                <div key={index} className="pasture-cost-item">
                  <span>Ур. {index + 1} → {index + 2}:</span>
                  <span className="pasture-cost-value">{cost} монет</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
