import { useShop } from "../hooks/useShop";
import { ShopService } from "../molot/ShopService";
import { TemplateItem } from "../molot/ShopTypes";
import type { PlayerState } from "../types";
import { getRarityColorByTag } from "../theme/RarityColors";
import "./ShopPanel.css";

interface ShopPanelProps {
  isOpen: boolean;
  onClose: () => void;
  playerState: PlayerState;
  addMoney: (amount: number) => void;
}

export function ShopPanel({ isOpen, onClose, playerState, addMoney }: ShopPanelProps) {
  const { tabs, currentTab, setCurrentTab, items, buyItem } = useShop({
    playerState,
    addMoney,
  });

  if (!isOpen) return null;

  return (
    <div className="shop-modal-backdrop">
      <div className="shop-modal">
        <div className="shop-modal__header">
          <h2 className="shop-modal__title">Магазин</h2>
          <div className="shop-modal__actions">
            <button type="button" onClick={onClose}>
              Закрыть
            </button>
          </div>
        </div>
        <div className="shop-modal__content">
          <div className="shop-tabs">
            {tabs.map((tab: string) => (
              <button
                key={tab}
                type="button"
                className={`shop-tab ${currentTab === tab ? "active" : ""}`}
                onClick={() => setCurrentTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
          <div className="shop-items">
            {items.map((item: TemplateItem) => (
              <div key={item.typeId} className="shop-item">
                <div className="shop-item__name">{item.customName || item.typeId}</div>
                {item.rarities.map((rarity) => {
                  const price = ShopService.getInstance().getItemPrice(item, rarity);
                  const canAfford = playerState.coins >= price;
                  return (
                    <div key={rarity} className="shop-item-rarity">
                      <div className="shop-item__rarity" style={{ color: getRarityColorByTag(item.tag, rarity) }}>Редкость {rarity}</div>
                      <div className="shop-item__price">{price} монет</div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => buyItem(item, rarity)}
                      >
                        Купить
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
