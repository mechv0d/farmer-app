import React, { useState } from 'react';
import type { DataNode } from '../molot/DataNode';
import { StableService } from '../molot/StableService';
import { useStableWork } from '../hooks/useStableWork';
import { readNumberProperty, readStringProperty } from '../molot/DataNodeHelper';
import { ANIMAL_ITEM_PREFIX } from '../constants';
import { getItemsByTypeId, removeItemFromStash } from '../molot/StashService';

interface StablePanelProps {
  isDebug?: boolean;
}

export const StablePanel: React.FC<StablePanelProps> = ({ isDebug = false }) => {
  const [stables, setStables] = useState<DataNode[]>([]);
  const [showStableModal, setShowStableModal] = useState(false);
  const stableService = StableService.getInstance();
  const { animalSatisfaction, getAnimals, manualTriggerEvening, manualTriggerMorning } = useStableWork();

  // Function to get stables
  const getStables = (): DataNode[] => {
    return stableService.getStables();
  };

  // Update stables on mount or when needed
  React.useEffect(() => {
    setStables(getStables());
  }, []);

  // Function to get available stables from stash
  const getAvailableStables = (): DataNode[] => {
    const stableItems = getItemsByTypeId('chicken_house');
    return stableItems.filter((item: DataNode) => {
      const tradeLocked = readStringProperty(item, 'TradeLocked', 'false') === 'true';
      const hasStable = item.getChild('Stable') !== undefined;
      return !tradeLocked && hasStable;
    });
  };

  // TODO: debug function, remove later
  const addAnimalToStable = (stable: DataNode) => {
    // Create a chicken using the new service method
    const animalItem = stableService.debugCreateAnimalToStable(
      stable,
      ANIMAL_ITEM_PREFIX, // namePrefix
      'chicken',
      'Курица',
      1, // size
      '0-2', // outputCount
      'egg', // outputItemTypeId
      'seed', // inputItemTypeId
      '1' // inputItemCount
    );

    // console.log(animalItem);

    if (animalItem) {
      // Refresh stables
      setStables(getStables());
    }
  };

  const createStable = () => {
    const stableNode = stableService.createStable(
      1, // animalSize
      5, // maxAnimalCount
      'Курятник' // stableName
    );

    if (stableNode) {
      // Refresh stables
      setStables(getStables());
    }
  };

  const placeStableFromStash = (stableItem: DataNode) => {
    const stableExtra = stableItem.getChild('Stable');
    if (!stableExtra) {
      alert('Неверная структура стойла');
      return;
    }

    const animalSize = readNumberProperty(stableExtra, 'AnimalSize', 1);
    const maxAnimalCount = readNumberProperty(stableExtra, 'MaxAnimalCount', 5);
    const stableName = readStringProperty(stableExtra, 'StableName', 'Стойло');

    const stableNode = stableService.createStable(animalSize, maxAnimalCount, stableName);
    if (stableNode) {
      removeItemFromStash(readNumberProperty(stableItem, 'iid', 0));
      setStables(getStables());
    }
  };

  // Debug function to simulate eat-produce cycle
  const simulateEatProduceCycle = () => {
    console.log('=== Debug: Simulating Eat-Produce Cycle ===');
    
    const animals = getAnimals();
    console.log('Found animals:', animals.length);
    
    // Simulate evening - animals try to eat
    console.log('\n--- Evening Phase (Animals Eating) ---');
    animals.forEach(animal => {
      const inputItemTypeId = readStringProperty(animal.animal, 'InputItemTypeId', '');
      const inputItemCount = readNumberProperty(animal.animal, 'InputItemCount', 0);
      
      console.log(`Animal ${animal.id}:`);
      console.log(`  Needs: ${inputItemCount} of ${inputItemTypeId}`);
      
      if (inputItemTypeId && inputItemCount > 0) {
        // This would normally be handled by useStableWork evening phase
        console.log(`  -> Would consume ${inputItemCount} of ${inputItemTypeId}`);
      } else {
        console.log(`  -> No food requirements`);
      }
    });
    
    // Simulate morning - satisfied animals produce
    console.log('\n--- Morning Phase (Animals Producing) ---');
    animals.forEach(animal => {
      const outputItemTypeId = readStringProperty(animal.animal, 'OutputItemTypeId', '');
      const outputCount = readStringProperty(animal.animal, 'OutputCount', '1');
      
      console.log(`Animal ${animal.id}:`);
      console.log(`  Produces: ${outputCount} of ${outputItemTypeId}`);
      
      if (outputItemTypeId) {
        console.log(`  -> Would produce items if satisfied`);
      } else {
        console.log(`  -> No production`);
      }
    });
    
    console.log('\nCurrent satisfaction state:', animalSatisfaction);
    console.log('=== End Debug Simulation ===');
  };

  // Debug function to manually trigger evening phase
  const triggerEveningPhase = () => {
    manualTriggerEvening();
  };

  // Debug function to manually trigger morning phase  
  const triggerMorningPhase = () => {
    manualTriggerMorning();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button onClick={createStable}>
          Create Stable {isDebug && '[Debug]'}
        </button>
      </div>
      <button onClick={() => setShowStableModal(true)}>
        Поставить стойло из стэша
      </button>
      {isDebug && (
        <>
          <button 
            onClick={simulateEatProduceCycle}
            style={{ marginLeft: '10px', backgroundColor: '#ff9800', color: 'white' }}
          >
            Simulate Eat-Produce Cycle [Debug]
          </button>
          <button 
            onClick={triggerEveningPhase}
            style={{ marginLeft: '10px', backgroundColor: '#9c27b0', color: 'white' }}
          >
            Trigger Evening [Debug]
          </button>
          <button 
            onClick={triggerMorningPhase}
            style={{ marginLeft: '10px', backgroundColor: '#4caf50', color: 'white' }}
          >
            Trigger Morning [Debug]
          </button>
        </>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
        {stables.map((stable) => (
          <StableCard key={stable.fullName} stable={stable} onAddAnimal={addAnimalToStable} isDebug={isDebug} />
        ))}
      </div>
      {showStableModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '20px',
            borderRadius: '8px',
            maxWidth: '500px',
            width: '90%',
            maxHeight: '80vh',
            overflowY: 'auto'
          }}>
            <h3>Выберите стойло для установки</h3>
            {getAvailableStables().length === 0 ? (
              <p>Нет доступных стойл в стэше.</p>
            ) : (
              getAvailableStables().map((item) => {
                const name = readStringProperty(item, 'Name', '');
                const rarity = readNumberProperty(item, 'RarityLvl', 1);
                const iid = readNumberProperty(item, 'iid', 0);
                return (
                  <div key={iid} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px',
                    border: '1px solid #ccc',
                    margin: '5px 0',
                    borderRadius: '4px'
                  }}>
                    <span>{name} (Редкость {rarity})</span>
                    <button onClick={() => { placeStableFromStash(item); setShowStableModal(false); }}>
                      Поставить
                    </button>
                  </div>
                );
              })
            )}
            <button onClick={() => setShowStableModal(false)} style={{ marginTop: '10px' }}>
              Закрыть
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const StableCard: React.FC<{ stable: DataNode; onAddAnimal: (stable: DataNode) => void; isDebug: boolean }> = ({ stable, onAddAnimal, isDebug }) => {
  const animalSize = readNumberProperty(stable, 'AnimalSize', 1);
  const maxAnimalCount = readNumberProperty(stable, 'MaxAnimalCount', 1);
  const stableId = readNumberProperty(stable, 'StableId', 0);
  const stableName = readStringProperty(stable, 'StableName', '');

  // Get animals using the service
  const stableService = StableService.getInstance();
  const animals = stableService.getStableAnimals(stable);
  const canAddAnimal = stableService.canAddAnimal(stable);

  return (
    <div style={{ border: '1px solid #ccc', padding: '1rem', borderRadius: '4px' }}>
      <h3>{stableName} (ID: {stableId})</h3>
      <p>Animal Size: {animalSize}</p>
      <p>Max Animals: {maxAnimalCount}</p>
      <p>Animals: {animals.length} / {maxAnimalCount}</p>
      <button onClick={() => onAddAnimal(stable)} disabled={!canAddAnimal}>
        Add Animal {isDebug && '[Debug]'}
      </button>
      <div>
        {animals.map((animalItem: DataNode) => (
          <AnimalItem key={animalItem.fullName} animalItem={animalItem} />
        ))}
      </div>
    </div>
  );
};

const AnimalItem: React.FC<{ animalItem: DataNode }> = ({ animalItem }) => {
  const animalNode = animalItem.getChild('Animal');
  if (!animalNode) return <div>No Animal data</div>;

  // Assuming animal has some properties, e.g., TypeId or something
  const typeId = readStringProperty(animalItem, 'TypeId', 'Unknown');
  // console.log(animalNode);

  return (
    <div style={{ margin: '0.5rem 0', padding: '0.5rem', background: '#111' }}>
      Animal: {typeId}
    </div>
  );
};
