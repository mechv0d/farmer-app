import { useEffect, useState, useCallback } from 'react';
import { PastureService } from '../molot/PastureService';
import { onPhaseChange } from './useGameTime';
import { getPlayerHierarchyRoot } from '../molot/playerHierarchy';
import { readNumberProperty } from '../molot/DataNodeHelper';
import { DAY_PHASES } from '../constants';

export function usePastureRent() {
  const [totalRent, setTotalRent] = useState(0);
  const [lastPhaseId, setLastPhaseId] = useState<string>('');
  const pastureService = PastureService.getInstance();

  // Update total rent from pasture service
  const updateTotalRent = useCallback(() => {
    setTotalRent(pastureService.getTotalRent());
  }, []);

  // Initialize total rent
  useEffect(() => {
    updateTotalRent();
  }, [updateTotalRent]);

  // Handle phase changes and collect rent
  useEffect(() => {
    const unsubscribe = onPhaseChange((phaseId: string) => {
      // Only collect rent if phase has actually changed
      if (phaseId !== lastPhaseId) {
        const currentTotalRent = pastureService.getTotalRent();
        
        if (currentTotalRent > 0) {
          pastureService.collectRent();
          updateTotalRent();
          
          // Update player money display
          const root = getPlayerHierarchyRoot();
          const stats = root.getPath(['Player', 'Stats']);
          if (stats) {
            const newMoney = readNumberProperty(stats, 'Money', 0);
            // You could add a callback here to notify parent components
            console.log(`Rent collected: +${currentTotalRent} coins. New balance: ${newMoney}`);
          }
        }
        
        setLastPhaseId(phaseId);
      }
    });

    return () => {
      // Cleanup the listener
      unsubscribe();
    };
  }, [lastPhaseId, pastureService, updateTotalRent]);

  // Set initial phase
  useEffect(() => {
    const root = getPlayerHierarchyRoot();
    const timeNode = root.getChild('Time');
    if (timeNode) {
      const phaseIndex = readNumberProperty(timeNode, 'phaseIndex', 0);
      const currentPhaseId = DAY_PHASES[phaseIndex]?.id || '';
      setLastPhaseId(currentPhaseId);
    }
  }, []);

  return {
    totalRent,
    updateTotalRent,
    pastureService
  };
}
