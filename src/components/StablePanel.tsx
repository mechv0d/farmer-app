import React, { useState } from 'react';
import type { DataNode } from '../molot/DataNode';
import { StableService } from '../molot/StableService';
import { useStableWork } from '../hooks/useStableWork';
import { readNumberProperty, readStringProperty } from '../molot/DataNodeHelper';
import { ANIMAL_ITEM_PREFIX } from '../constants';

interface StablePanelProps {
  isDebug?: boolean;
}

export const StablePanel: React.FC<StablePanelProps> = ({ isDebug = false }) => {
  const [stables, setStables] = useState<DataNode[]>([]);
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
      <button onClick={createStable}>
        Create Stable {isDebug && '[Debug]'}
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
