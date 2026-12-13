import { Board, Move, TUBE_CAPACITY } from './types';
import {
  applyPour,
  canPour,
  getTopRunCount,
  isBoardSolved,
  isTubeCompleted,
  isTubeUniform,
} from './waterSort';

/**
 * Canonical key for a board state (sorts tube strings so permutations of tubes
 * map to the exact same state, drastically pruning the search space).
 */
function boardKey(board: Board): string {
  return board
    .map((tube) => tube.join(','))
    .sort()
    .join('|');
}

/**
 * Heuristic score (lower is closer to solved).
 * Counts color transitions inside tubes + non-empty incomplete tubes.
 */
function heuristic(board: Board): number {
  let transitions = 0;
  let incompleteNonEmpty = 0;
  for (const tube of board) {
    if (tube.length === 0) continue;
    if (!isTubeCompleted(tube)) {
      incompleteNonEmpty++;
    }
    for (let i = 1; i < tube.length; i++) {
      if (tube[i] !== tube[i - 1]) {
        transitions++;
      }
    }
  }
  return transitions * 3 + incompleteNonEmpty;
}

interface SearchNode {
  board: Board;
  firstMove: Move | null;
  g: number;
  f: number;
}

/**
 * Best-first / weighted A* solver for Water Sort.
 * Fast enough to run synchronously on mobile (< 15ms for typical levels).
 * Returns the first move of a winning sequence, or null if no solution found
 * within `maxStates`.
 */
export function findBestMove(board: Board, maxStates = 4500): Move | null {
  if (isBoardSolved(board)) return null;

  const visited = new Set<string>();
  const startKey = boardKey(board);
  visited.add(startKey);

  // Small binary min-heap for priority queue
  const heap: SearchNode[] = [
    {
      board,
      firstMove: null,
      g: 0,
      f: heuristic(board),
    },
  ];

  const push = (node: SearchNode) => {
    heap.push(node);
    let idx = heap.length - 1;
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      if (heap[parent].f <= heap[idx].f) break;
      const tmp = heap[parent];
      heap[parent] = heap[idx];
      heap[idx] = tmp;
      idx = parent;
    }
  };

  const pop = (): SearchNode | undefined => {
    if (heap.length === 0) return undefined;
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length > 0) {
      heap[0] = last;
      let idx = 0;
      const len = heap.length;
      while (true) {
        let smallest = idx;
        const left = idx * 2 + 1;
        const right = idx * 2 + 2;
        if (left < len && heap[left].f < heap[smallest].f) smallest = left;
        if (right < len && heap[right].f < heap[smallest].f) smallest = right;
        if (smallest === idx) break;
        const tmp = heap[idx];
        heap[idx] = heap[smallest];
        heap[smallest] = tmp;
        idx = smallest;
      }
    }
    return top;
  };

  let explored = 0;

  while (heap.length > 0 && explored < maxStates) {
    const current = pop()!;
    explored++;

    const b = current.board;
    let usedEmptyTarget = false;

    for (let i = 0; i < b.length; i++) {
      const src = b[i];
      if (src.length === 0 || isTubeCompleted(src)) continue;

      const srcUniform = isTubeUniform(src);
      const srcRun = getTopRunCount(src);

      for (let j = 0; j < b.length; j++) {
        if (i === j) continue;
        if (!canPour(b, i, j)) continue;

        const dst = b[j];
        // Never move a uniform tube into an empty tube (no progress)
        if (dst.length === 0) {
          if (srcUniform) continue;
          if (usedEmptyTarget) continue;
          usedEmptyTarget = true;
        } else {
          // Prune partial pours that split a uniform run unnecessarily unless it completes target
          const freeSpace = TUBE_CAPACITY - dst.length;
          if (srcRun > freeSpace && !isTubeUniform(dst)) {
            // Still allow if needed, just slightly less preferred via heuristic
          }
        }

        const result = applyPour(b, i, j);
        if (!result) continue;

        const firstMove = current.firstMove ?? result.move;
        if (isBoardSolved(result.board)) {
          return firstMove;
        }

        const key = boardKey(result.board);
        if (visited.has(key)) continue;
        visited.add(key);

        const nextG = current.g + 1;
        // Weighted A* (weight 2.5) finds solutions very quickly
        const nextF = nextG + heuristic(result.board) * 2.5;
        push({
          board: result.board,
          firstMove,
          g: nextG,
          f: nextF,
        });
      }
    }
  }

  return null;
}

export function isSolvable(board: Board, maxStates = 3000): boolean {
  if (isBoardSolved(board)) return true;
  return findBestMove(board, maxStates) !== null;
}
