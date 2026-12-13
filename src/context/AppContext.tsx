import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  ACHIEVEMENTS,
  AchievementDef,
  FlaskId,
  getPaletteById,
  getWallpaperById,
  PaletteId,
  PaletteItem,
  WallpaperId,
  WallpaperItem,
} from '../engine/catalog';
import {
  adFillsLeft,
  BANK_CAPACITY,
  bankCoins,
  fillStartAfterCollect,
  todayKey,
} from '../engine/coinBank';
import { initializeAds } from '../services/ads';
import {
  createDefaultState,
  loadSavedState,
  SavedState,
  saveState,
} from '../storage/gameStorage';


interface AppContextValue {
  state: SavedState;
  loaded: boolean;
  palette: PaletteItem;
  wallpaper: WallpaperItem;
  setSoundEnabled: (v: boolean) => void;
  setHapticsEnabled: (v: boolean) => void;
  setColorblindSymbols: (v: boolean) => void;
  addCoins: (amount: number) => void;
  completeCurrentLevel: (coinReward: number) => void;
  consumeHint: () => boolean;
  addHints: (amount: number) => void;
  consumeUndo: () => boolean;
  addUndos: (amount: number) => void;
  consumeBonusBottle: () => boolean;
  addBonusBottles: (amount: number) => void;
  recordRestart: () => void;
  markShopIntroSeen: () => void;
  /** Moves the bank's coins into the wallet; returns the amount collected (0 if empty) */
  collectBank: () => number;
  /** Call after a rewarded ad: gives a full bank; false when today's ad fills are used up */
  fillBankWithAd: () => boolean;
  buyOrEquipPalette: (id: PaletteId, price: number) => boolean;
  buyOrEquipFlask: (id: FlaskId, price: number) => boolean;
  buyOrEquipWallpaper: (id: WallpaperId, price: number) => boolean;
  getAchievementProgress: (def: AchievementDef) => number;
  claimAchievement: (def: AchievementDef) => boolean;
  deleteProgress: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<SavedState>(() => createDefaultState());
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    void initializeAds();
    let mounted = true;
    loadSavedState().then((saved) => {
      if (mounted) {
        setState(saved);
        setLoaded(true);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const updateState = useCallback((updater: (prev: SavedState) => SavedState) => {
    setState((prev) => {
      const next = updater(prev);
      void saveState(next);
      return next;
    });
  }, []);

  const setSoundEnabled = useCallback(
    (soundEnabled: boolean) => updateState((p) => ({ ...p, soundEnabled })),
    [updateState]
  );

  const setHapticsEnabled = useCallback(
    (hapticsEnabled: boolean) => updateState((p) => ({ ...p, hapticsEnabled })),
    [updateState]
  );

  const setColorblindSymbols = useCallback(
    (colorblindSymbols: boolean) => updateState((p) => ({ ...p, colorblindSymbols })),
    [updateState]
  );

  const addCoins = useCallback(
    (amount: number) => updateState((p) => ({ ...p, coins: p.coins + amount })),
    [updateState]
  );

  const completeCurrentLevel = useCallback(
    (coinReward: number) => {
      updateState((p) => ({
        ...p,
        currentLevel: p.currentLevel + 1,
        coins: p.coins + coinReward,
        stats: {
          ...p.stats,
          levelsCompleted: Math.max(p.stats.levelsCompleted, p.currentLevel),
        },
      }));
    },
    [updateState]
  );

  const consumeHint = useCallback(() => {
    let ok = false;
    updateState((p) => {
      if (p.hints <= 0) return p;
      ok = true;
      return { ...p, hints: p.hints - 1 };
    });
    return ok;
  }, [updateState]);

  const addHints = useCallback(
    (amount: number) => updateState((p) => ({ ...p, hints: p.hints + amount })),
    [updateState]
  );

  const consumeUndo = useCallback(() => {
    let ok = false;
    updateState((p) => {
      if (p.undos <= 0) return p;
      ok = true;
      return {
        ...p,
        undos: p.undos - 1,
        stats: { ...p.stats, undosUsed: p.stats.undosUsed + 1 },
      };
    });
    return ok;
  }, [updateState]);

  const addUndos = useCallback(
    (amount: number) => updateState((p) => ({ ...p, undos: p.undos + amount })),
    [updateState]
  );

  const consumeBonusBottle = useCallback(() => {
    let ok = false;
    updateState((p) => {
      if (p.bonusBottles <= 0) return p;
      ok = true;
      return {
        ...p,
        bonusBottles: p.bonusBottles - 1,
        stats: { ...p.stats, bonusBottlesUsed: p.stats.bonusBottlesUsed + 1 },
      };
    });
    return ok;
  }, [updateState]);

  const addBonusBottles = useCallback(
    (amount: number) => updateState((p) => ({ ...p, bonusBottles: p.bonusBottles + amount })),
    [updateState]
  );

  const recordRestart = useCallback(() => {
    updateState((p) => ({
      ...p,
      stats: { ...p.stats, restartsUsed: p.stats.restartsUsed + 1 },
    }));
  }, [updateState]);

  const markShopIntroSeen = useCallback(() => {
    updateState((p) => (p.shopIntroSeen ? p : { ...p, shopIntroSeen: true }));
  }, [updateState]);

  const collectBank = useCallback(() => {
    const now = Date.now();
    const amount = bankCoins(state, now);
    if (amount <= 0) return 0;
    updateState((p) => ({
      ...p,
      coins: p.coins + amount,
      bankFillStartAt: fillStartAfterCollect(p, now),
    }));
    return amount;
  }, [state, updateState]);

  const fillBankWithAd = useCallback(() => {
    const now = Date.now();
    if (adFillsLeft(state, now) <= 0) return false;
    const today = todayKey(now);
    updateState((p) => ({
      ...p,
      coins: p.coins + BANK_CAPACITY,
      bankFillStartAt: now,
      bankAdFillsDay: today,
      bankAdFillsUsed: (p.bankAdFillsDay === today ? p.bankAdFillsUsed : 0) + 1,
    }));
    return true;
  }, [state, updateState]);

  const buyOrEquipPalette = useCallback(
    (id: PaletteId, price: number) => {
      if (state.ownedPalettes.includes(id)) {
        updateState((p) => ({ ...p, equippedPalette: id }));
        return true;
      }
      if (state.coins < price) return false;
      updateState((p) => ({
        ...p,
        coins: p.coins - price,
        ownedPalettes: [...p.ownedPalettes, id],
        equippedPalette: id,
      }));
      return true;
    },
    [state.ownedPalettes, state.coins, updateState]
  );

  const buyOrEquipFlask = useCallback(
    (id: FlaskId, price: number) => {
      if (state.ownedFlasks.includes(id)) {
        updateState((p) => ({ ...p, equippedFlask: id }));
        return true;
      }
      if (state.coins < price) return false;
      updateState((p) => ({
        ...p,
        coins: p.coins - price,
        ownedFlasks: [...p.ownedFlasks, id],
        equippedFlask: id,
      }));
      return true;
    },
    [state.ownedFlasks, state.coins, updateState]
  );

  const buyOrEquipWallpaper = useCallback(
    (id: WallpaperId, price: number) => {
      if (state.ownedWallpapers.includes(id)) {
        updateState((p) => ({ ...p, equippedWallpaper: id }));
        return true;
      }
      if (state.coins < price) return false;
      updateState((p) => ({
        ...p,
        coins: p.coins - price,
        ownedWallpapers: [...p.ownedWallpapers, id],
        equippedWallpaper: id,
      }));
      return true;
    },
    [state.ownedWallpapers, state.coins, updateState]
  );

  const getAchievementProgress = useCallback(
    (def: AchievementDef) => {
      if (def.statKey === 'allTasks') {
        const tasks = ACHIEVEMENTS.filter((a) => a.statKey !== 'allTasks');
        return tasks.filter((a) => state.claimedAchievements.includes(a.id)).length;
      }
      return state.stats[def.statKey];
    },
    [state.stats, state.claimedAchievements]
  );

  const claimAchievement = useCallback(
    (def: AchievementDef) => {
      if (state.claimedAchievements.includes(def.id)) return false;
      if (getAchievementProgress(def) < def.target) return false;
      updateState((p) => ({
        ...p,
        coins: p.coins + def.reward,
        claimedAchievements: [...p.claimedAchievements, def.id],
      }));
      return true;
    },
    [state.claimedAchievements, getAchievementProgress, updateState]
  );

  const deleteProgress = useCallback(() => {
    updateState((p) => ({
      ...createDefaultState(),
      soundEnabled: p.soundEnabled,
      hapticsEnabled: p.hapticsEnabled,
    }));
  }, [updateState]);

  const palette = useMemo(() => getPaletteById(state.equippedPalette), [state.equippedPalette]);
  const wallpaper = useMemo(
    () => getWallpaperById(state.equippedWallpaper),
    [state.equippedWallpaper]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      loaded,
      palette,
      wallpaper,
      setSoundEnabled,
      setHapticsEnabled,
      setColorblindSymbols,
      addCoins,
      completeCurrentLevel,
      consumeHint,
      addHints,
      consumeUndo,
      addUndos,
      consumeBonusBottle,
      addBonusBottles,
      recordRestart,
      markShopIntroSeen,
      collectBank,
      fillBankWithAd,
      buyOrEquipPalette,
      buyOrEquipFlask,
      buyOrEquipWallpaper,
      getAchievementProgress,
      claimAchievement,
      deleteProgress,
    }),
    [
      state,
      loaded,
      palette,
      wallpaper,
      setSoundEnabled,
      setHapticsEnabled,
      setColorblindSymbols,
      addCoins,
      completeCurrentLevel,
      consumeHint,
      addHints,
      consumeUndo,
      addUndos,
      consumeBonusBottle,
      addBonusBottles,
      recordRestart,
      markShopIntroSeen,
      collectBank,
      fillBankWithAd,
      buyOrEquipPalette,
      buyOrEquipFlask,
      buyOrEquipWallpaper,
      getAchievementProgress,
      claimAchievement,
      deleteProgress,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
