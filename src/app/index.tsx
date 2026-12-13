import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BankReadyDot } from '../components/CoinBankBar';
import { AdBanner } from '../components/AdBanner';
import {
  BottleFlyPour,
  BottleIncomingPour,
  BottleView,
} from '../components/BottleView';
import { PourStreamOverlay } from '../components/PourStreamOverlay';
import { TutorialHand } from '../components/TutorialHand';
import { VictoryOverlay } from '../components/VictoryOverlay';
import { WallpaperBackground } from '../components/WallpaperBackground';
import { useApp } from '../context/AppContext';
import {
  createStageHiddenMask,
  generateStageBoard,
  getStageSpec,
} from '../engine/levelGenerator';
import { cloneMask, revealUncoveredMask } from '../engine/mystery';
import { findBestMove } from '../engine/solver';
import { Board, Move, PourAnimationState, TUBE_CAPACITY } from '../engine/types';
import {
  applyPour,
  canPour,
  cloneBoard,
  countCompletedTubes,
  getPourDetails,
  isBoardSolved,
  isTubeCompleted,
} from '../engine/waterSort';
import { maybeShowInterstitialAd, showRewardedAd } from '../services/ads';
import { FONTS } from '../theme/fonts';
import { UI } from '../theme/ui';
import {
  triggerInvalidHaptic,
  triggerPourHaptic,
  triggerSelectionHaptic,
  triggerTubeCompleteHaptic,
  triggerWinHaptic,
} from '../utils/haptics';
import {
  playBottleCompleteSound,
  playGlassTapSound,
  playWaterPourSound,
  playWinFanfareSound,
} from '../utils/sound';

const SHOP_INTRO_LEVEL = 4;

const FLY_TO_TARGET_MS = 230;
const ROW_GAP = 26;

function getStreamDurationMs(count: number): number {
  return 340 + Math.max(1, count) * 95;
}

/** Progressive pour angles: the emptier the source bottle, the steeper the tilt */
function getPourTiltAngles(sourceStartCount: number, pourCount: number) {
  const remaining = Math.max(0, sourceStartCount - pourCount);
  const startTable: Record<number, number> = { 4: 58, 3: 66, 2: 74, 1: 81 };
  const endTable: Record<number, number> = { 3: 68, 2: 76, 1: 83, 0: 90 };
  return {
    startTiltDeg: startTable[sourceStartCount] ?? 68,
    endTiltDeg: endTable[remaining] ?? 88,
  };
}

interface HistorySnapshot {
  board: Board;
  mask: boolean[][];
  move: Move;
}

export default function MainGameScreen() {
  const {
    state,
    loaded,
    palette,
    wallpaper,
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
  } = useApp();

  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  const spec = useMemo(() => getStageSpec(state.currentLevel), [state.currentLevel]);

  const [initialBoard, setInitialBoard] = useState<Board>(() => generateStageBoard(spec));
  const [initialMask, setInitialMask] = useState<boolean[][]>(() =>
    createStageHiddenMask(initialBoard, spec.hasMystery)
  );
  const [board, setBoard] = useState<Board>(() => cloneBoard(initialBoard));
  const [hiddenMask, setHiddenMask] = useState<boolean[][]>(() => cloneMask(initialMask));
  const [history, setHistory] = useState<HistorySnapshot[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [pourAnim, setPourAnim] = useState<PourAnimationState | null>(null);
  const [streamActive, setStreamActive] = useState(false);
  const [shakeMap, setShakeMap] = useState<Record<number, number>>({});
  const [hintMove, setHintMove] = useState<Move | null>(null);
  const [bonusActivated, setBonusActivated] = useState(false);
  const [pendingWin, setPendingWin] = useState(false);
  const [won, setWon] = useState(false);
  const [doubledCoins, setDoubledCoins] = useState(false);
  const [hardRibbonPhase, setHardRibbonPhase] = useState<'hard' | 'level'>('hard');
  const [busyAd, setBusyAd] = useState(false);

  const [boardSize, setBoardSize] = useState({
    width: Math.min(screenWidth, 460),
    height: Math.max(320, screenHeight - 300),
  });

  const flyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pourTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const winTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (flyTimerRef.current) {
      clearTimeout(flyTimerRef.current);
      flyTimerRef.current = null;
    }
    if (pourTimerRef.current) {
      clearTimeout(pourTimerRef.current);
      pourTimerRef.current = null;
    }
    if (winTimerRef.current) {
      clearTimeout(winTimerRef.current);
      winTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  // Reset the stage whenever the level changes. Done during render (React's
  // "adjust state when a prop changes" pattern) so there is no extra cascade render.
  const [stageSpec, setStageSpec] = useState(spec);
  if (stageSpec !== spec) {
    setStageSpec(spec);
    const fresh = generateStageBoard(spec);
    const freshMask = createStageHiddenMask(fresh, spec.hasMystery);
    setInitialBoard(fresh);
    setInitialMask(freshMask);
    setBoard(cloneBoard(fresh));
    setHiddenMask(cloneMask(freshMask));
    setHistory([]);
    setSelectedIndex(null);
    setPourAnim(null);
    setStreamActive(false);
    setHintMove(null);
    setBonusActivated(false);
    setPendingWin(false);
    setWon(false);
    setDoubledCoins(false);
    setHardRibbonPhase('hard');
  }

  // Cancel animations from the previous level and run the Deep Dive ribbon timer
  useEffect(() => {
    clearTimers();
    if (!spec.isHard) return;
    const t = setTimeout(() => setHardRibbonPhase('level'), 1800);
    return () => clearTimeout(t);
  }, [spec, clearTimers]);

  const onBoardLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setBoardSize((prev) =>
        Math.abs(prev.width - width) < 1 && Math.abs(prev.height - height) < 1
          ? prev
          : { width, height }
      );
    }
  }, []);

  const triggerShake = useCallback((idx: number) => {
    setShakeMap((prev) => ({ ...prev, [idx]: (prev[idx] ?? 0) + 1 }));
  }, []);

  const activateBonusBottle = useCallback(async () => {
    if (!spec.allowBonusBottle || bonusActivated || pourAnim || won || busyAd) return;

    if (state.bonusBottles <= 0) {
      setBusyAd(true);
      const earned = await showRewardedAd();
      setBusyAd(false);
      if (!earned) return;
      addBonusBottles(1);
    } else {
      consumeBonusBottle();
    }

    setBoard((prev) => [...prev, []]);
    setHiddenMask((prev) => [...prev, []]);
    setBonusActivated(true);
    setHintMove(null);
    triggerTubeCompleteHaptic(state.hapticsEnabled);
    playBottleCompleteSound(state.soundEnabled);
  }, [
    spec.allowBonusBottle,
    bonusActivated,
    pourAnim,
    won,
    busyAd,
    state.bonusBottles,
    state.hapticsEnabled,
    state.soundEnabled,
    addBonusBottles,
    consumeBonusBottle,
  ]);

  const handleTubePress = useCallback(
    (index: number) => {
      if (pourAnim || won || pendingWin) return;

      // On Level 1 tutorial, only allow tapping the exact bottle the hand points at!
      if (spec.level === 1) {
        const expectedIdx = selectedIndex === null ? 0 : 1;
        if (index !== expectedIdx) return;
      }

      // Dashed bonus bottle placeholder tapped directly
      if (index === board.length) {
        void activateBonusBottle();
        return;
      }

      if (selectedIndex === index) {
        setSelectedIndex(null);
        triggerSelectionHaptic(state.hapticsEnabled);
        playGlassTapSound(state.soundEnabled);
        return;
      }

      if (selectedIndex === null) {
        const tube = board[index];
        if (tube.length === 0 || isTubeCompleted(tube)) {
          triggerShake(index);
          triggerInvalidHaptic(state.hapticsEnabled);
          return;
        }
        setSelectedIndex(index);
        triggerSelectionHaptic(state.hapticsEnabled);
        playGlassTapSound(state.soundEnabled);
        return;
      }

      if (!canPour(board, selectedIndex, index)) {
        triggerShake(index);
        triggerInvalidHaptic(state.hapticsEnabled);
        setSelectedIndex(null);
        return;
      }

      const pourDetails = getPourDetails(board, selectedIndex, index);
      if (!pourDetails) {
        setSelectedIndex(null);
        return;
      }

      const fromIdx = selectedIndex;
      const snapshot = cloneBoard(board);
      const maskSnapshot = cloneMask(hiddenMask);
      const prevCompleted = countCompletedTubes(board);

      setSelectedIndex(null);
      setHintMove(null);
      setStreamActive(false);
      setPourAnim({
        fromIndex: fromIdx,
        toIndex: index,
        color: pourDetails.color,
        count: pourDetails.count,
        targetStartCount: board[index].length,
        sourceStartCount: board[fromIdx].length,
      });
      triggerPourHaptic(state.hapticsEnabled);

      const pourDurationMs = getStreamDurationMs(pourDetails.count);

      flyTimerRef.current = setTimeout(() => {
        setStreamActive(true);
        playWaterPourSound(state.soundEnabled, pourDetails.count);

        pourTimerRef.current = setTimeout(() => {
          const result = applyPour(snapshot, fromIdx, index);
          setStreamActive(false);
          setPourAnim(null);

          if (!result) return;

          const nextBoard = result.board;
          const nextMask = revealUncoveredMask(nextBoard, maskSnapshot);

          setBoard(nextBoard);
          setHiddenMask(nextMask);
          setHistory((prev) => [
            ...prev,
            { board: snapshot, mask: maskSnapshot, move: result.move },
          ]);

          if (countCompletedTubes(nextBoard) > prevCompleted) {
            triggerTubeCompleteHaptic(state.hapticsEnabled);
            playBottleCompleteSound(state.soundEnabled);
          }

          if (isBoardSolved(nextBoard)) {
            setPendingWin(true);
            // Let the source bottle return and the cap/glow/sparkles play (~1.35s) before the win screen
            winTimerRef.current = setTimeout(() => {
              setPendingWin(false);
              setWon(true);
              triggerWinHaptic(state.hapticsEnabled);
              playWinFanfareSound(state.soundEnabled);
            }, 1350);
          }
        }, pourDurationMs);
      }, FLY_TO_TARGET_MS);
    },
    [
      pourAnim,
      won,
      pendingWin,
      spec.level,
      board,
      hiddenMask,
      selectedIndex,
      state.hapticsEnabled,
      state.soundEnabled,
      activateBonusBottle,
      triggerShake,
    ]
  );

  const handleRestart = useCallback(() => {
    if (pourAnim || won) return;
    clearTimers();
    setBoard(cloneBoard(initialBoard));
    setHiddenMask(cloneMask(initialMask));
    setHistory([]);
    setSelectedIndex(null);
    setHintMove(null);
    setBonusActivated(false);
    recordRestart();
    triggerSelectionHaptic(state.hapticsEnabled);
    playGlassTapSound(state.soundEnabled);
  }, [
    pourAnim,
    won,
    clearTimers,
    initialBoard,
    initialMask,
    recordRestart,
    state.hapticsEnabled,
    state.soundEnabled,
  ]);

  const handleUndo = useCallback(async () => {
    if (pourAnim || won || history.length === 0 || busyAd) return;

    if (state.undos <= 0) {
      setBusyAd(true);
      const earned = await showRewardedAd();
      setBusyAd(false);
      if (earned) addUndos(2);
      return;
    }

    if (!consumeUndo()) return;
    const last = history[history.length - 1];
    setBoard(cloneBoard(last.board));
    setHiddenMask(cloneMask(last.mask));
    setHistory((prev) => prev.slice(0, -1));
    setSelectedIndex(null);
    setHintMove(null);
    triggerSelectionHaptic(state.hapticsEnabled);
    playGlassTapSound(state.soundEnabled);
  }, [
    pourAnim,
    won,
    history,
    busyAd,
    state.undos,
    state.hapticsEnabled,
    state.soundEnabled,
    addUndos,
    consumeUndo,
  ]);

  const handleHint = useCallback(async () => {
    if (pourAnim || won || busyAd) return;

    if (state.hints <= 0) {
      setBusyAd(true);
      const earned = await showRewardedAd();
      setBusyAd(false);
      if (earned) addHints(2);
      return;
    }

    const best = findBestMove(board, 5000);
    if (best) {
      consumeHint();
      setHintMove(best);
      setSelectedIndex(best.from);
      triggerSelectionHaptic(state.hapticsEnabled);
      playGlassTapSound(state.soundEnabled);
    } else {
      triggerInvalidHaptic(state.hapticsEnabled);
    }
  }, [
    pourAnim,
    won,
    busyAd,
    state.hints,
    state.hapticsEnabled,
    state.soundEnabled,
    board,
    addHints,
    consumeHint,
  ]);

  const handleContinue = useCallback(async () => {
    const reward = doubledCoins ? spec.coinReward * 2 : spec.coinReward;
    setWon(false);
    completeCurrentLevel(reward);
    await maybeShowInterstitialAd();
  }, [doubledCoins, spec.coinReward, completeCurrentLevel]);

  const handleDoubleCoins = useCallback(async () => {
    if (busyAd || doubledCoins) return;
    setBusyAd(true);
    const earned = await showRewardedAd();
    setBusyAd(false);
    if (earned) {
      setDoubledCoins(true);
      addCoins(0); // state stays synced until Continue commits 2x
    }
  }, [busyAd, doubledCoins, addCoins]);

  // Display list includes the dashed bonus bottle placeholder from Level 3+ until activated!
  const showDashedSlot = spec.allowBonusBottle && !bonusActivated;
  const displayItems = useMemo(() => {
    const items = board.map((tube, idx) => ({ tube, idx, isDashed: false }));
    if (showDashedSlot) {
      items.push({ tube: [], idx: board.length, isDashed: true });
    }
    return items;
  }, [board, showDashedSlot]);

  // Arrange into 1 row (<= 4 bottles) or 2 rows (5+ bottles)
  const rows = useMemo(() => {
    const total = displayItems.length;
    if (total <= 4) return [displayItems];
    const topCount = Math.ceil(total / 2);
    return [displayItems.slice(0, topCount), displayItems.slice(topCount)];
  }, [displayItems]);

  const maxPerRow = Math.max(...rows.map((r) => r.length));
  const usableW = Math.min(screenWidth - 36, 440);
  const gap = maxPerRow >= 6 ? 6 : maxPerRow >= 4 ? 14 : 22;
  const rawW = Math.floor((usableW - gap * (maxPerRow - 1)) / maxPerRow) - 8;
  const bottleW = Math.max(44, Math.min(62, rawW));
  const maxRowH = rows.length === 2 ? Math.min(182, (screenHeight - 360) / 2) : 210;
  const bottleH = Math.max(134, Math.min(Math.round(bottleW * 3.0), Math.round(maxRowH)));

  // Deterministic slot coordinates used by the fly-and-pour animation
  const slotPositions = useMemo(() => {
    const slotW = bottleW + 8;
    const slotH = bottleH + 16;
    const totalH = rows.length * slotH + (rows.length - 1) * ROW_GAP;
    const startY = (boardSize.height - totalH) / 2;

    const map: Record<
      number,
      { centerX: number; bottleTopY: number; bottleCenterY: number; rimY: number }
    > = {};

    rows.forEach((row, rIdx) => {
      const rowW = row.length * slotW + Math.max(0, row.length - 1) * gap;
      const startX = (boardSize.width - rowW) / 2;
      const rowTopY = startY + rIdx * (slotH + ROW_GAP);

      row.forEach(({ idx }, cIdx) => {
        const centerX = startX + cIdx * (slotW + gap) + slotW / 2;
        const bottleTopY = rowTopY + 16;
        map[idx] = {
          centerX,
          bottleTopY,
          bottleCenterY: bottleTopY + bottleH / 2,
          rimY: bottleTopY + 18,
        };
      });
    });
    return map;
  }, [rows, bottleW, bottleH, gap, boardSize.width, boardSize.height]);

  const pourGeometry = useMemo(() => {
    if (!pourAnim) return null;
    const src = slotPositions[pourAnim.fromIndex];
    const dst = slotPositions[pourAnim.toIndex];
    if (!src || !dst) return null;

    const approachFromRight =
      src.centerX > dst.centerX ||
      (src.centerX === dst.centerX && dst.centerX < boardSize.width / 2);
    const dir: 1 | -1 = approachFromRight ? -1 : 1;
    const { startTiltDeg, endTiltDeg } = getPourTiltAngles(
      pourAnim.sourceStartCount,
      pourAnim.count
    );
    const drainDurationMs = getStreamDurationMs(pourAnim.count);

    // Exact pouring lip anchor directly above target bottle center
    const targetPourX = dst.centerX;
    const targetPourY = dst.rimY - 6;

    const targetAnchorX = targetPourX - src.centerX;
    const targetAnchorY = targetPourY - src.bottleCenterY;

    // Stream reaches smoothly from lip down to the target bottle's rising liquid surface
    const targetBottomY = dst.bottleTopY + bottleH - 7.5;
    const liquidSpan = bottleH - 56.5;
    const startFilledRatio = Math.min(1, pourAnim.targetStartCount / TUBE_CAPACITY);
    const endFilledRatio = Math.min(
      1,
      (pourAnim.targetStartCount + pourAnim.count) / TUBE_CAPACITY
    );
    const targetBottomSurfaceY = targetBottomY - startFilledRatio * liquidSpan + 2;
    const targetEndSurfaceY = targetBottomY - endFilledRatio * liquidSpan + 2;

    const flyTarget: BottleFlyPour = {
      targetAnchorX,
      targetAnchorY,
      dir,
      startTiltDeg,
      endTiltDeg,
      color: pourAnim.color,
      count: pourAnim.count,
      isDraining: streamActive,
      flyDurationMs: FLY_TO_TARGET_MS,
      drainDurationMs,
    };

    return {
      flyTarget,
      mouthX: targetPourX,
      mouthY: targetPourY,
      targetCenterX: dst.centerX,
      targetBottomSurfaceY,
      targetEndSurfaceY,
      drainDurationMs,
    };
  }, [pourAnim, slotPositions, bottleH, boardSize.width, streamActive]);

  // One-time shop introduction once the player has earned their first coins
  const showShopIntro = loaded && state.currentLevel === SHOP_INTRO_LEVEL && !state.shopIntroSeen && !won;

  // Level 1 animated hand target
  const showLvl1Hand = state.currentLevel === 1 && !won && !pendingWin && !pourAnim;
  const handTargetIdx = selectedIndex === null ? 0 : 1;
  const handPos = slotPositions[handTargetIdx];

  return (
    <WallpaperBackground wallpaper={wallpaper}>
      <SafeAreaView style={styles.safeArea}>
        {/* Top Bar: Menu | Coins Pill | Restart */}
        <View style={styles.topBar}>
          <Pressable
            onPress={() => router.push('/profile')}
            style={({ pressed }) => [styles.neonCircleBtn, { opacity: pressed ? 0.75 : 1 }]}
          >
            <Ionicons name="menu" size={22} color="#FFFFFF" />
          </Pressable>

          <Pressable
            onPress={() => {
              if (showShopIntro) markShopIntroSeen();
              router.push('/shop');
            }}
            style={({ pressed }) => [styles.coinsPill, { opacity: pressed ? 0.8 : 1 }]}
          >
            <View style={styles.coinIconWrap}>
              <View style={styles.coinCircle}>
                <Ionicons name="water" size={14} color="#92400E" />
              </View>
              {state.currentLevel >= SHOP_INTRO_LEVEL && (
                <View style={styles.coinPlusDot}>
                  <Ionicons name="add" size={10} color="#FFFFFF" />
                </View>
              )}
            </View>
            <Text style={styles.coinsText}>{state.coins}</Text>
            {state.currentLevel >= SHOP_INTRO_LEVEL && <BankReadyDot />}
          </Pressable>

          <Pressable
            onPress={handleRestart}
            style={({ pressed }) => [styles.neonCircleBtn, { opacity: pressed ? 0.75 : 1 }]}
          >
            <Ionicons name="refresh" size={21} color="#FFFFFF" />
          </Pressable>
        </View>

        {/* Level header / Deep Dive ribbon */}
        <View style={styles.levelHeader}>
          {spec.isHard ? (
            <LinearGradient
              colors={UI.accentGradient}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.hardRibbon}
            >
              <Text style={styles.hardRibbonText}>
                {hardRibbonPhase === 'hard' ? 'Deep Dive!' : `Level ${spec.level}`}
              </Text>
            </LinearGradient>
          ) : (
            <Text style={styles.levelTitle}>Level {spec.level}</Text>
          )}

          {/* Tutorial captions */}
          {spec.level === 1 && !won && (
            <Text style={styles.tutorialCaption}>
              {selectedIndex === null
                ? 'Tap a bottle to lift it'
                : 'Now tap the other bottle to pour'}
            </Text>
          )}
          {spec.level === 2 && !won && (
            <Text style={styles.tutorialCaption}>
              Liquid only lands on the same color{'\n'}or in an empty space
            </Text>
          )}
          {spec.isHard && !won && (
            <Text style={styles.tutorialCaption}>Murky water hides the lower layers</Text>
          )}
        </View>

        {/* Playfield */}
        <View style={styles.boardContainer} onLayout={onBoardLayout}>
          {rows.map((row, rIdx) => (
            <View key={rIdx} style={[styles.tubeRow, { gap }]}>
              {row.map(({ tube, idx, isDashed }) => {
                const isPouringFrom = !isDashed && pourAnim?.fromIndex === idx;
                const isPouringTo = !isDashed && pourAnim?.toIndex === idx && streamActive;

                const incomingPour: BottleIncomingPour | null =
                  isPouringTo && pourAnim && pourGeometry
                    ? {
                        color: pourAnim.color,
                        startCount: pourAnim.targetStartCount,
                        addCount: pourAnim.count,
                        durationMs: pourGeometry.drainDurationMs,
                      }
                    : null;

                const hintRole =
                  !isDashed && hintMove?.from === idx
                    ? 'from'
                    : !isDashed && hintMove?.to === idx
                    ? 'to'
                    : null;

                return (
                  <BottleView
                    key={idx}
                    tube={tube}
                    hiddenSlots={hiddenMask[idx]}
                    index={idx}
                    width={bottleW}
                    height={bottleH}
                    palette={palette}
                    flaskId={state.equippedFlask}
                    isSelected={!isDashed && selectedIndex === idx}
                    isDashedBonus={isDashed}
                    flyPour={isPouringFrom ? pourGeometry?.flyTarget ?? null : null}
                    incomingPour={incomingPour}
                    shakeKey={shakeMap[idx] ?? 0}
                    hintRole={hintRole}
                    disabled={Boolean(pourAnim) || won || pendingWin}
                    onPress={handleTubePress}
                  />
                );
              })}
            </View>
          ))}

          {/* Animated Liquid Stream */}
          {pourAnim && pourGeometry && (
            <PourStreamOverlay
              mouthX={pourGeometry.mouthX}
              mouthY={pourGeometry.mouthY}
              targetCenterX={pourGeometry.targetCenterX}
              targetBottomSurfaceY={pourGeometry.targetBottomSurfaceY}
              targetEndSurfaceY={pourGeometry.targetEndSurfaceY}
              durationMs={pourGeometry.drainDurationMs}
              color={pourAnim.color}
              palette={palette}
              visible={streamActive}
            />
          )}

          {/* Level 1 Custom Cartoon Gloved Pointing Hand with Tap Ripple */}
          {handPos && (
            <TutorialHand
              x={handPos.centerX - 2}
              y={handPos.bottleTopY + bottleH - 30}
              visible={showLvl1Hand}
            />
          )}
        </View>

        {/* Booster dock: Hint | Undo | Extra bottle */}
        <View style={styles.dockWrap}>
          <View style={styles.dockPill}>
            {/* Hint */}
            <Pressable
              onPress={handleHint}
              style={({ pressed }) => [styles.dockCircle, { opacity: pressed ? 0.75 : 1 }]}
            >
              <Ionicons name="bulb-outline" size={24} color="#FFFFFF" />
              <View style={[styles.countBadge, state.hints === 0 && styles.adBadge]}>
                <Text style={[styles.countBadgeText, state.hints === 0 && styles.adBadgeText]}>
                  {state.hints > 0 ? state.hints : '+'}
                </Text>
              </View>
            </Pressable>

            {/* Undo */}
            <Pressable
              onPress={handleUndo}
              disabled={history.length === 0 && state.undos > 0}
              style={({ pressed }) => [
                styles.dockCircle,
                { opacity: history.length === 0 && state.undos > 0 ? 0.45 : pressed ? 0.75 : 1 },
              ]}
            >
              <Ionicons name="return-up-back" size={24} color="#FFFFFF" />
              <View style={[styles.countBadge, state.undos === 0 && styles.adBadge]}>
                <Text style={[styles.countBadgeText, state.undos === 0 && styles.adBadgeText]}>
                  {state.undos > 0 ? state.undos : '+'}
                </Text>
              </View>
            </Pressable>

            {/* Bonus Bottle */}
            <Pressable
              onPress={activateBonusBottle}
              disabled={!spec.allowBonusBottle || bonusActivated}
              style={({ pressed }) => [
                styles.bonusBtn,
                (!spec.allowBonusBottle || bonusActivated) && styles.bonusBtnDim,
                { opacity: pressed ? 0.8 : 1 },
              ]}
            >
              <Ionicons
                name="flask"
                size={23}
                color={!spec.allowBonusBottle || bonusActivated ? '#2F6F6A' : '#042F2E'}
              />
              {spec.allowBonusBottle && !bonusActivated && (
                <View style={[styles.countBadge, state.bonusBottles === 0 && styles.adBadge]}>
                  <Text
                    style={[
                      styles.countBadgeText,
                      state.bonusBottles === 0 && styles.adBadgeText,
                    ]}
                  >
                    {state.bonusBottles > 0 ? state.bonusBottles : '+'}
                  </Text>
                </View>
              )}
            </Pressable>
          </View>
        </View>

        {/* AdMob Banner Slot */}
        <AdBanner />

        {/* One-time shop introduction */}
        {showShopIntro && (
          <View style={styles.shopIntroBackdrop}>
            <Pressable
              onPress={() => {
                markShopIntroSeen();
                router.push('/shop');
              }}
              style={styles.shopIntroCard}
            >
              <View style={styles.shopPreviewIcons}>
                <View style={styles.previewTile}>
                  <Ionicons name="flask-outline" size={28} color={UI.textSoft} />
                </View>
                <View style={[styles.previewTile, styles.previewTileCenter]}>
                  <Ionicons name="color-palette" size={32} color={UI.coin} />
                </View>
                <View style={styles.previewTile}>
                  <Ionicons name="image-outline" size={28} color={UI.textSoft} />
                </View>
              </View>
              <Text style={styles.shopIntroText}>
                Spend your coins on new{'\n'}colors, bottles and scenes
              </Text>
              <View style={styles.shopIntroCta}>
                <Text style={styles.shopIntroCtaText}>Take a look</Text>
              </View>
            </Pressable>
          </View>
        )}

        {/* Victory Overlay */}
        <VictoryOverlay
          visible={won}
          level={spec.level}
          coins={state.coins + (doubledCoins ? spec.coinReward * 2 : spec.coinReward)}
          coinReward={spec.coinReward}
          doubled={doubledCoins}
          onDoubleCoins={spec.coinReward > 0 ? handleDoubleCoins : undefined}
          onContinue={handleContinue}
        />
      </SafeAreaView>
    </WallpaperBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 8,
  },
  neonCircleBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: UI.surface,
    borderWidth: 2,
    borderColor: UI.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: UI.surface,
    borderWidth: 1.5,
    borderColor: UI.border,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  coinIconWrap: {
    position: 'relative',
  },
  coinCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FACC15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinPlusDot: {
    position: 'absolute',
    bottom: -3,
    right: -4,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#22C55E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinsText: {
    color: '#E2E8F0',
    fontSize: 16,
    fontFamily: FONTS.bold,
  },
  levelHeader: {
    alignItems: 'center',
    paddingTop: 12,
    minHeight: 74,
    gap: 12,
  },
  levelTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontFamily: FONTS.bold,
  },
  hardRibbon: {
    paddingHorizontal: 32,
    paddingVertical: 8,
    borderRadius: 12,
  },
  hardRibbonText: {
    color: '#042F2E',
    fontSize: 19,
    fontFamily: FONTS.extraBold,
  },
  tutorialCaption: {
    color: '#E2E8F0',
    fontSize: 15,
    fontFamily: FONTS.semiBold,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 28,
  },
  boardContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: ROW_GAP,
    position: 'relative',
  },
  tubeRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  dockWrap: {
    alignItems: 'center',
    paddingBottom: 14,
    paddingTop: 6,
  },
  dockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    backgroundColor: UI.surface,
    borderWidth: 2,
    borderColor: UI.border,
    borderRadius: 24,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  dockCircle: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: UI.surfaceRaised,
    borderWidth: 2,
    borderColor: UI.accent,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bonusBtn: {
    width: 54,
    height: 50,
    borderRadius: 18,
    backgroundColor: UI.accent,
    borderWidth: 2,
    borderColor: UI.accentBright,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bonusBtnDim: {
    backgroundColor: 'rgba(15, 118, 110, 0.3)',
    borderColor: 'rgba(45, 212, 191, 0.3)',
  },
  countBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  countBadgeText: {
    color: '#042F2E',
    fontSize: 11,
    fontFamily: FONTS.extraBold,
  },
  adBadge: {
    backgroundColor: '#22C55E',
  },
  adBadgeText: {
    color: '#FFFFFF',
  },
  shopIntroBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(2, 10, 18, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    zIndex: 80,
  },
  shopIntroCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: UI.surfaceSolid,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: UI.accent,
    padding: 24,
    alignItems: 'center',
    gap: 16,
  },
  shopPreviewIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  previewTile: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: UI.surfaceSunken,
    borderWidth: 2,
    borderColor: UI.accentBright,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewTileCenter: {
    width: 68,
    height: 68,
    transform: [{ translateY: -8 }],
  },
  shopIntroText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontFamily: FONTS.bold,
    textAlign: 'center',
    lineHeight: 26,
  },
  shopIntroCta: {
    backgroundColor: '#22C55E',
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 999,
  },
  shopIntroCtaText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: FONTS.extraBold,
  },
});
