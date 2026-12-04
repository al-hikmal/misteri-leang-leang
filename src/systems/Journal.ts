import type { GameStateData, JournalEntry } from '../core/GameState';

export function addJournalEntry(state: GameStateData, entry: JournalEntry): boolean {
  if (state.journalEntries.some((existing) => existing.id === entry.id)) {
    return false;
  }
  state.journalEntries = [...state.journalEntries, entry];
  return true;
}
