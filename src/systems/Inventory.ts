import type { GameStateData, InventoryItem } from '../core/GameState';

export function addInventoryItem(state: GameStateData, item: InventoryItem): boolean {
  if (state.inventory.some((existing) => existing.id === item.id)) {
    return false;
  }
  state.inventory = [...state.inventory, item];
  return true;
}

export function hasInventoryItem(state: GameStateData, id: string): boolean {
  return state.inventory.some((item) => item.id === id);
}
