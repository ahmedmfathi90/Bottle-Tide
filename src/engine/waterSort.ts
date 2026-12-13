import { Board, ColorId, Move, Tube, TUBE_CAPACITY } from './types';

export function cloneBoard(board: Board): Board {
  return board.map((tube) => [...tube]);
}

export function getTopColor(tube: Tube): ColorId | null {
  if (tube.length === 0) return null;
  return tube[tube.length - 1];
}

/** Number of consecutive matching color units at the top of a tube */
export function getTopRunCount(tube: Tube): number {
  if (tube.length === 0) return 0;
  const top = tube[tube.length - 1];
  let count = 0;
  for (let i = tube.length - 1; i >= 0; i--) {
    if (tube[i] === top) count++;
    else break;
  }
  return count;
}

/** True if the tube has all slots filled with the exact same color */
export function isTubeCompleted(tube: Tube): boolean {
  if (tube.length !== TUBE_CAPACITY) return false;
  const first = tube[0];
  return tube.every((c) => c === first);
}

/** True if all units currently in the tube are the same color (or empty) */
export function isTubeUniform(tube: Tube): boolean {
  if (tube.length <= 1) return true;
  const first = tube[0];
  return tube.every((c) => c === first);
}

/** Check if pouring from `fromIndex` into `toIndex` is legal */
export function canPour(board: Board, fromIndex: number, toIndex: number): boolean {
  if (fromIndex === toIndex) return false;
  if (fromIndex < 0 || fromIndex >= board.length) return false;
  if (toIndex < 0 || toIndex >= board.length) return false;

  const source = board[fromIndex];
  const target = board[toIndex];

  if (source.length === 0) return false;
  if (target.length >= TUBE_CAPACITY) return false;

  const sourceTop = source[source.length - 1];
  if (target.length === 0) return true;

  const targetTop = target[target.length - 1];
  return sourceTop === targetTop;
}

/** Calculate how many units would be poured in a legal move */
export function getPourDetails(
  board: Board,
  fromIndex: number,
  toIndex: number
): Move | null {
  if (!canPour(board, fromIndex, toIndex)) return null;
  const source = board[fromIndex];
  const target = board[toIndex];
  const color = source[source.length - 1];
  const runCount = getTopRunCount(source);
  const freeSpace = TUBE_CAPACITY - target.length;
  const count = Math.min(runCount, freeSpace);

  return {
    from: fromIndex,
    to: toIndex,
    color,
    count,
  };
}

/** Return a new board with the pour applied */
export function applyPour(
  board: Board,
  fromIndex: number,
  toIndex: number
): { board: Board; move: Move } | null {
  const move = getPourDetails(board, fromIndex, toIndex);
  if (!move) return null;

  const next = cloneBoard(board);
  for (let i = 0; i < move.count; i++) {
    const unit = next[fromIndex].pop();
    if (unit) {
      next[toIndex].push(unit);
    }
  }
  return { board: next, move };
}

/** True when every tube is either empty or completed (4 identical colors) */
export function isBoardSolved(board: Board): boolean {
  return board.every((tube) => tube.length === 0 || isTubeCompleted(tube));
}

/** True when there is at least one meaningful legal move remaining */
export function hasAnyLegalMove(board: Board): boolean {
  for (let i = 0; i < board.length; i++) {
    const src = board[i];
    if (src.length === 0 || isTubeCompleted(src)) continue;
    for (let j = 0; j < board.length; j++) {
      if (i === j) continue;
      if (!canPour(board, i, j)) continue;
      // Avoid counting pointless moves (uniform tube into empty tube)
      if (board[j].length === 0 && isTubeUniform(src)) continue;
      return true;
    }
  }
  return false;
}

/** Count how many tubes are currently completed */
export function countCompletedTubes(board: Board): number {
  let count = 0;
  for (const tube of board) {
    if (isTubeCompleted(tube)) count++;
  }
  return count;
}

/** Star rating based on move efficiency relative to color count */
export function calculateStars(moves: number, colorCount: number, usedExtraTube: boolean): 1 | 2 | 3 {
  if (usedExtraTube) return moves <= colorCount * 5 ? 2 : 1;
  const par = Math.max(colorCount * 3 + 2, 8);
  if (moves <= par + 4) return 3;
  if (moves <= par + 12) return 2;
  return 1;
}
