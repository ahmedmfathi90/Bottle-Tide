export const TUBE_CAPACITY = 4;

export type DifficultyId = 'easy' | 'medium' | 'hard' | 'expert';

export type ColorId =
  | 'coral'
  | 'ocean'
  | 'emerald'
  | 'amber'
  | 'violet'
  | 'rose'
  | 'cyan'
  | 'lime'
  | 'tangerine'
  | 'indigo'
  | 'magenta'
  | 'gold';

/** Bottom-to-top array of color IDs, max length = TUBE_CAPACITY */
export type Tube = ColorId[];

export type Board = Tube[];

export interface Move {
  from: number;
  to: number;
  color: ColorId;
  count: number;
}

export interface HistoryEntry {
  board: Board;
  move: Move;
}

export interface LevelConfig {
  level: number;
  difficulty: DifficultyId;
  colorCount: number;
  emptyTubes: number;
  label: DifficultyId;
  isDaily?: boolean;
  seed: number;
}

export interface PourAnimationState {
  fromIndex: number;
  toIndex: number;
  color: ColorId;
  count: number;
  /** Number of units already inside target before this pour */
  targetStartCount: number;
  /** Number of units inside source before this pour */
  sourceStartCount: number;
}
