import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialGameState } from '../core/GameState';
import { addInventoryItem, hasInventoryItem } from './Inventory';

test('story inventory items are unique and remain in serializable game state', () => {
  const state = createInitialGameState('explorer', 0);
  const item = { id: 'story_uv', name: 'Senter UV', category: 'equipment' as const, description: 'Membaca cap tangan.', acquiredAtLevel: 0, iconKey: 'flashlight' };
  assert.equal(addInventoryItem(state, item), true);
  assert.equal(addInventoryItem(state, item), false);
  assert.equal(hasInventoryItem(state, 'story_uv'), true);
  const loaded = JSON.parse(JSON.stringify(state)) as typeof state;
  assert.equal(hasInventoryItem(loaded, 'story_uv'), true);
});
