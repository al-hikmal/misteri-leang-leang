export type StoryPuzzleId = 'story_symbol_sequence' | 'story_acoustic_sequence' | 'story_altar_sequence';
export const STORY_PUZZLE_SOLUTIONS: Record<StoryPuzzleId, readonly string[]> = {
  story_symbol_sequence: ['hand', 'boar', 'hand', 'sun'],
  story_acoustic_sequence: ['drop', 'low', 'high', 'low'],
  story_altar_sequence: ['sun', 'hand', 'water', 'boar'],
};
export function isStoryPuzzleSolution(id: StoryPuzzleId, input: readonly string[]): boolean {
  const solution = STORY_PUZZLE_SOLUTIONS[id];
  return input.length === solution.length && input.every((value, index) => value === solution[index]);
}
