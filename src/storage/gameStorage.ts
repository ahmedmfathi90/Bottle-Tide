import AsyncStorage from '@react-native-async-storage/async-storage';
import { FlaskId, PaletteId, WallpaperId } from '../engine/catalog';
import { BANK_STARTING_STEPS, BANK_STEP_MS, BankState, todayKey } from '../engine/coinBank';

const STORAGE_KEY = 'bottletide_save_v1';
/** Save key used while the game was called AquaSort (test builds only) */
const LEGACY_STORAGE_KEY = 'aquasort_save_v1';

export interface PlayerStats {
  levelsCompleted: number;
  bonusBottlesUsed: number;
  restartsUsed: number;
  undosUsed: number;
}

export interface SavedState extends BankState {
  currentLevel: number;
  coins: number;
  hints: number;
  undos: number;
  bonusBottles: number;
  playerId: string;
  ownedPalettes: PaletteId[];
  equippedPalette: PaletteId;
  ownedFlasks: FlaskId[];
  equippedFlask: FlaskId;
  ownedWallpapers: WallpaperId[];
  equippedWallpaper: WallpaperId;
  claimedAchievements: string[];
  stats: PlayerStats;
  shopIntroSeen: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  colorblindSymbols: boolean;
}

function generatePlayerId(): string {
  const chars = '0123456789abcdef';
  let id = '';
  for (let i = 0; i < 12; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  return id;
}

export function createDefaultState(): SavedState {
  return {
    currentLevel: 1,
    coins: 300,
    hints: 3,
    undos: 5,
    bonusBottles: 1,
    playerId: generatePlayerId(),
    ownedPalettes: ['classic'],
    equippedPalette: 'classic',
    ownedFlasks: ['classic'],
    equippedFlask: 'classic',
    ownedWallpapers: ['midnight'],
    equippedWallpaper: 'midnight',
    claimedAchievements: [],
    stats: {
      levelsCompleted: 0,
      bonusBottlesUsed: 0,
      restartsUsed: 0,
      undosUsed: 0,
    },
    bankFillStartAt: Date.now() - BANK_STARTING_STEPS * BANK_STEP_MS,
    bankAdFillsDay: todayKey(Date.now()),
    bankAdFillsUsed: 0,
    shopIntroSeen: false,
    soundEnabled: true,
    hapticsEnabled: true,
    colorblindSymbols: false,
  };
}

export async function loadSavedState(): Promise<SavedState> {
  const defaults = createDefaultState();
  try {
    // Fall back to the pre-rename save so existing players keep their progress
    const raw =
      (await AsyncStorage.getItem(STORAGE_KEY)) ??
      (await AsyncStorage.getItem(LEGACY_STORAGE_KEY));
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SavedState>;
    return {
      ...defaults,
      ...parsed,
      playerId: parsed.playerId || defaults.playerId,
      stats: {
        ...defaults.stats,
        ...(parsed.stats ?? {}),
      },
      ownedPalettes: Array.isArray(parsed.ownedPalettes) ? parsed.ownedPalettes : ['classic'],
      ownedFlasks: Array.isArray(parsed.ownedFlasks) ? parsed.ownedFlasks : ['classic'],
      ownedWallpapers: Array.isArray(parsed.ownedWallpapers) ? parsed.ownedWallpapers : ['midnight'],
      claimedAchievements: Array.isArray(parsed.claimedAchievements) ? parsed.claimedAchievements : [],
    };
  } catch {
    return defaults;
  }
}

export async function saveState(state: SavedState): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors gracefully
  }
}
