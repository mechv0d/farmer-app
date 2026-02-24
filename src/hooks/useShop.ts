import { useState } from "react";
import { ShopService } from "../molot/ShopService";
import { TemplateItem } from "../molot/ShopTypes";
import { addItemToStash } from "../molot/StashService";
import type { PlayerState } from "../types";

interface UseShopProps {
  playerState: PlayerState;
  addMoney: (amount: number) => void;
}

export function useShop({ playerState, addMoney }: UseShopProps) {
  const shopService = ShopService.getInstance();
  const [currentTab, setCurrentTab] = useState<string>(shopService.getAvailableTabs()[0] || "");

  const tabs = shopService.getAvailableTabs();
  const items = shopService.getItemsForTab(currentTab);

  const buyItem = (templateItem: TemplateItem, rarity: number) => {
    const price = shopService.getItemPrice(templateItem, rarity);
    if (playerState.coins < price) {
      // Not enough money
      return false;
    }

    // Deduct money
    addMoney(-price);

    // Create item
    const itemNode = shopService.createItemFromTemplate(templateItem, rarity);

    // Add to stash
    addItemToStash(itemNode);

    return true;
  };

  return {
    tabs,
    currentTab,
    setCurrentTab,
    items,
    buyItem,
  };
}
