import { Board, DifficultyId, TUBE_CAPACITY } from './types';

/**
 * Generates a boolean mask matching `board` where `true` means that liquid
 * segment is currently hidden as a mystery `?` block until uncovered.
 *
 * - Easy stages 1-3: no hidden blocks (clean onboarding)
 * - Easy stages 4+: bottom 1-2 layers hidden in half the tubes
 * - Medium / Hard / Expert: all non-top layers hidden in alternating or all tubes!
 */
export function createHiddenMask(
  board: Board,
  difficulty: DifficultyId,
  level: number
): boolean[][] {
  const isEasyEarly = difficulty === 'easy' && level <= 3;

  return board.map((tube, tubeIdx) => {
    if (tube.length <= 1 || isEasyEarly) {
      return tube.map(() => false);
    }

    const shouldHideTube =
      difficulty === 'hard' ||
      difficulty === 'expert' ||
      (difficulty === 'medium' && tubeIdx % 2 === 0) ||
      (difficulty === 'easy' && level >= 4 && tubeIdx % 2 === 1);

    if (!shouldHideTube) {
      return tube.map(() => false);
    }

    return tube.map((_, slotIdx) => {
      // Never hide the topmost visible layer
      if (slotIdx === tube.length - 1) return false;
      // On Easy, only hide the bottom-most 2 slots
      if (difficulty === 'easy') return slotIdx < Math.min(2, TUBE_CAPACITY - 2);
      return true;
    });
  });
}

/**
 * After a pour updates `board`, reveal any newly exposed top contiguous run
 * in the source tube (and ensure empty/top slots are never hidden).
 */
export function revealUncoveredMask(board: Board, prevMask: boolean[][]): boolean[][] {
  return board.map((tube, tubeIdx) => {
    const oldTubeMask = prevMask[tubeIdx] ?? [];
    const nextTubeMask = tube.map((_, slotIdx) => oldTubeMask[slotIdx] ?? false);

    if (tube.length === 0) return [];

    // Always reveal the top color and any immediately matching colors directly under it
    const topColor = tube[tube.length - 1];
    for (let i = tube.length - 1; i >= 0; i--) {
      if (tube[i] === topColor) {
        nextTubeMask[i] = false;
      } else {
        break;
      }
    }
    return nextTubeMask;
  });
}

export function cloneMask(mask: boolean[][]): boolean[][] {
  return mask.map((row) => [...row]);
}
