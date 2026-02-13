import { useEffect, useState } from 'react'
import { onPhaseChange } from './useGameTime'
import { readStringProperty, readNumberProperty, calculateDropCount } from '../molot/DataNodeHelper'
import { BuildingService } from '../molot/BuildingService'
import { ItemCreator } from '../molot/ItemCreator'
import { getPriceByRarity } from '../molot/ItemDefinitions'
import { ITEM_DEFINITIONS } from '../molot/ItemDefinitions'
import { StableService } from '../molot/StableService'
import { addItemToStash } from '../molot/StashService'

interface AnimalSatisfaction {
  [animalId: string]: boolean
}

// Global satisfaction state to avoid closure issues
let globalAnimalSatisfaction: AnimalSatisfaction = {}
const satisfactionListeners = new Set<() => void>()

function updateSatisfaction(newSatisfaction: AnimalSatisfaction) {
  globalAnimalSatisfaction = { ...newSatisfaction }
  satisfactionListeners.forEach(listener => listener())
}

export const useStableWork = () => {
  const [, forceUpdate] = useState({})

  // Subscribe to satisfaction changes
  useEffect(() => {
    const listener = () => {
      forceUpdate({})
    }
    satisfactionListeners.add(listener)
    return () => {
      satisfactionListeners.delete(listener)
    }
  }, [])

  const animalSatisfaction = globalAnimalSatisfaction

  // Get all animals from player's stables
  const getAnimals = () => {
    const stableService = StableService.getInstance()
    const animalNodes = stableService.getAllAnimals()
    
    const animals: any[] = []
    for (const animalNode of animalNodes) {
      // Check if this is an animal (has Animal subnode)
      const animalSubnode = animalNode.getAllChildren().find(sub => sub.localName === 'Animal')
      if (animalSubnode) {
        animals.push({
          id: animalNode.fullName,
          node: animalNode,
          animal: animalSubnode,
          rarity: readNumberProperty(animalNode, 'RarityLvl', 1)
        })
      }
    }
    return animals
  }

  // Manual trigger functions for debug purposes
  const manualTriggerEvening = () => {
    console.log('=== Manual Evening Trigger ===')
    handleEvening('evening', 1)
  }

  const manualTriggerMorning = () => {
    console.log('=== Manual Morning Trigger ===')
    handleMorning('morning', 1)
  }

  // Evening: animals consume food
  const handleEvening = (phaseId: string, dayCounter: number) => {
    if (phaseId !== 'evening') return

    console.log(`Evening of day ${dayCounter}: Animals consuming food`)
    
    const animals = getAnimals()
    const newSatisfaction: AnimalSatisfaction = {}

    // Debug: Check available buildings and storage
    console.log('=== Debug: Available Buildings ===')
    const buildings = BuildingService.getPlayerBuildings()
    console.log('Total buildings:', buildings.length)
    buildings.forEach(building => {
      console.log('Building:', building.fullName)
      const storageNode = building.getAllChildren().find(child => 
        child.localName === 'Storage' || child.fullName.includes('.Storage')
      )
      if (storageNode) {
        const storedItemTypeId = readStringProperty(storageNode, 'ItemTypeId', '')
        const currentCount = readNumberProperty(storageNode, 'CurrentCount', 0)
        const maxCount = readNumberProperty(storageNode, 'MaxCount', 0)
        console.log(`  Storage: ${storedItemTypeId} (${currentCount}/${maxCount})`)
      } else {
        console.log('  No storage found')
      }
    })
    console.log('=== End Debug Buildings ===')

    for (const animal of animals) {
      const inputItemTypeId = readStringProperty(animal.animal, 'InputItemTypeId', '')
      const inputItemCount = readNumberProperty(animal.animal, 'InputItemCount', 0)

      console.log(`Animal ${animal.id} checking food requirements:`)
      console.log(`  InputItemTypeId: ${inputItemTypeId}`)
      console.log(`  InputItemCount: ${inputItemCount}`)

      if (!inputItemTypeId || inputItemCount <= 0) {
        console.log(`Animal ${animal.id} has no food requirements`)
        newSatisfaction[animal.id] = false
        continue
      }

      // Check if we have required goods before consuming
      const hasGoods = BuildingService.hasRequiredGood(inputItemTypeId, inputItemCount)
      console.log(`BuildingService.hasRequiredGood(${inputItemTypeId}, ${inputItemCount}): ${hasGoods}`)

      // Try to consume required food
      const canConsume = BuildingService.consumeGood(inputItemTypeId, inputItemCount)
      
      if (canConsume) {
        newSatisfaction[animal.id] = true
        console.log(`Animal ${animal.id} consumed ${inputItemCount} of ${inputItemTypeId} - SATISFIED`)
      } else {
        newSatisfaction[animal.id] = false
        console.log(`Animal ${animal.id} couldn't get ${inputItemCount} of ${inputItemTypeId} - NOT SATISFIED`)
      }
    }

    console.log('Final satisfaction state:', newSatisfaction)
    updateSatisfaction(newSatisfaction)
  }

  // Morning: satisfied animals produce items
  const handleMorning = (phaseId: string, dayCounter: number) => {
    if (phaseId !== 'morning') return

    console.log(`Morning of day ${dayCounter}: Animals producing items`)
    console.log('Current satisfaction state:', animalSatisfaction)

    const animals = getAnimals()
    const itemCreator = ItemCreator.getInstance()

    for (const animal of animals) {
      console.log(`\nChecking animal ${animal.id} for production:`)
      
      // Check if animal was satisfied yesterday evening
      if (!animalSatisfaction[animal.id]) {
        console.log(`Animal ${animal.id} was not satisfied, no production`)
        continue
      }

      console.log(`Animal ${animal.id} WAS satisfied - checking production parameters...`)

      const outputItemTypeId = readStringProperty(animal.animal, 'OutputItemTypeId', '')
      const outputCount = readStringProperty(animal.animal, 'OutputCount', '1')
      const outputIsSellable = readStringProperty(animal.animal, 'OutputIsSellable', 'true') === 'true'
      const outputCustomIcon = readStringProperty(animal.animal, 'OutputCustomIcon', 'undefined')

      console.log(`  OutputItemTypeId: ${outputItemTypeId}`)
      console.log(`  OutputCount: ${outputCount}`)
      console.log(`  OutputIsSellable: ${outputIsSellable}`)
      console.log(`  OutputCustomIcon: ${outputCustomIcon}`)

      if (!outputItemTypeId) {
        console.log(`Animal ${animal.id} has no output item type`)
        continue
      }

      // Get item definition for name and price
      const itemDef = ITEM_DEFINITIONS.find(def => def.typeId === outputItemTypeId)
      if (!itemDef) {
        console.log(`No definition found for output item: ${outputItemTypeId}`)
        continue
      }

      console.log(`Found item definition: ${itemDef.name}`)

      // Calculate output count from range (e.g., "1-2") using DataNodeHelper
      const actualCount = calculateDropCount(outputCount)
      console.log(`Calculated actual count: ${actualCount}`)

      // Get price from item definitions based on animal's rarity
      const price = getPriceByRarity(outputItemTypeId, animal.rarity)
      console.log(`Price for rarity ${animal.rarity}: ${price}`)

      // Create produced items
      for (let i = 0; i < actualCount; i++) {
        console.log(`Creating item ${i+1}/${actualCount}...`)
        
        const producedItem = itemCreator.createItemFromRaw(
          '', // empty namePrefix
          outputItemTypeId,
          itemDef.name,
          outputIsSellable,
          price,
          animal.rarity,
          outputCustomIcon !== 'undefined' ? outputCustomIcon : undefined
        )

        if (producedItem) {
          // Add to player stash using StashService
          addItemToStash(producedItem)
          console.log(`✅ Animal ${animal.id} produced ${itemDef.name} (rarity ${animal.rarity}, price ${price})`)
        } else {
          console.log(`❌ Failed to create item ${itemDef.name}`)
        }
      }
    }

    // Clear all satisfaction flags after production
    console.log('\nClearing all satisfaction flags after production')
    updateSatisfaction({})
  }

  useEffect(() => {
    // Subscribe to phase changes
    const unsubscribeEvening = onPhaseChange(handleEvening)
    const unsubscribeMorning = onPhaseChange(handleMorning)

    return () => {
      unsubscribeEvening()
      unsubscribeMorning()
    }
  }, [animalSatisfaction])

  return {
    animalSatisfaction,
    getAnimals,
    manualTriggerEvening,
    manualTriggerMorning
  }
}
