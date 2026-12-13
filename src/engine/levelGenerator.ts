import { isSolvable } from './solver';
import { Board, ColorId, TUBE_CAPACITY } from './types';
import { isTubeCompleted } from './waterSort';

export interface StageSpec {
  level: number;
  colorCount: number;
  emptyTubes: number;
  isHard: boolean;
  hasMystery: boolean;
  allowBonusBottle: boolean;
  coinReward: number;
  seed: number;
}

const STAGE_PALETTE: ColorId[] = [
  'emerald',
  'coral',
  'ocean',
  'amber',
  'violet',
  'rose',
  'cyan',
  'lime',
  'tangerine',
  'indigo',
  'magenta',
  'gold',
];

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Bottle Tide progression:
 * - Level 1: two-bottle tutorial (learn to pick up and pour)
 * - Level 2: three-bottle tutorial (learn the same-color rule)
 * - Levels 3+: generated boards; the extra-bottle booster unlocks at level 3
 * - Every 7th level is a "Deep Dive" challenge with murky (hidden) layers
 */
export const DEEP_DIVE_EVERY = 7;

export function getStageSpec(level: number): StageSpec {
  const lvl = Math.max(1, Math.floor(level));
  const isHard = lvl >= DEEP_DIVE_EVERY && lvl % DEEP_DIVE_EVERY === 0;

  let colorCount: number;
  if (lvl === 1) colorCount = 1;
  else if (lvl === 2) colorCount = 2;
  else if (lvl <= 5) colorCount = 3;
  else if (lvl <= 9) colorCount = 4;
  else if (lvl <= 14) colorCount = 5;
  else if (lvl <= 22) colorCount = 6;
  else if (lvl <= 32) colorCount = 7;
  else if (lvl <= 45) colorCount = 8;
  else if (lvl <= 65) colorCount = 9;
  else if (lvl <= 90) colorCount = 10;
  else colorCount = Math.min(12, 10 + Math.floor((lvl - 91) / 30));

  return {
    level: lvl,
    colorCount,
    emptyTubes: lvl === 1 ? 0 : lvl === 2 ? 1 : 2,
    isHard,
    hasMystery: isHard,
    allowBonusBottle: lvl >= 3,
    coinReward: lvl <= 2 ? 0 : isHard ? 60 : 20 + Math.min(20, Math.floor(lvl / 10) * 2),
    seed: lvl * 6131 + 31337,
  };
}

export function generateStageBoard(spec: StageSpec): Board {
  // Tutorial 1: pour one half-full bottle into the other
  if (spec.level === 1) {
    return [['emerald', 'emerald'], ['emerald', 'emerald']];
  }

  // Tutorial 2: two colors, one spare bottle
  if (spec.level === 2) {
    return [
      ['coral', 'emerald', 'emerald'],
      ['emerald', 'coral', 'coral'],
      ['emerald', 'coral'],
    ];
  }

  const palette = STAGE_PALETTE.slice(0, spec.colorCount);

  for (let attempt = 0; attempt < 40; attempt++) {
    const rng = createRng(spec.seed + attempt * 9973);
    const pool: ColorId[] = [];
    for (const c of palette) {
      for (let i = 0; i < TUBE_CAPACITY; i++) pool.push(c);
    }

    const mixed = shuffle(pool, rng);
    const board: Board = [];
    for (let t = 0; t < spec.colorCount; t++) {
      board.push(mixed.slice(t * TUBE_CAPACITY, (t + 1) * TUBE_CAPACITY));
    }
    for (let e = 0; e < spec.emptyTubes; e++) {
      board.push([]);
    }

    if (board.some((tube) => isTubeCompleted(tube))) continue;

    let transitions = 0;
    for (const tube of board) {
      for (let i = 1; i < tube.length; i++) {
        if (tube[i] !== tube[i - 1]) transitions++;
      }
    }
    if (transitions < Math.max(spec.colorCount, 4)) continue;

    if (isSolvable(board, 3500)) {
      return board;
    }
  }

  // Fallback guaranteed-solvable staggered pattern
  const fallback: Board = [];
  for (let t = 0; t < spec.colorCount; t++) {
    const tube: ColorId[] = [];
    for (let s = 0; s < TUBE_CAPACITY; s++) {
      tube.push(palette[(t + s) % spec.colorCount]);
    }
    fallback.push(tube);
  }
  for (let e = 0; e < spec.emptyTubes; e++) {
    fallback.push([]);
  }
  return fallback;
}

export function createStageHiddenMask(board: Board, hasMystery: boolean): boolean[][] {
  if (!hasMystery) {
    return board.map((tube) => tube.map(() => false));
  }
  // Deep Dive: every layer except the top one starts hidden
  return board.map((tube) =>
    tube.map((_, slotIdx) => slotIdx < tube.length - 1)
  );
}
