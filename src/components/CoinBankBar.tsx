import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../context/AppContext';
import {
  adFillsLeft,
  BANK_CAPACITY,
  BANK_COINS_PER_STEP,
  bankCoins,
  isBankFull,
  msUntilNextStep,
} from '../engine/coinBank';
import { showRewardedAd } from '../services/ads';
import { FONTS } from '../theme/fonts';
import { UI } from '../theme/ui';
import { triggerInvalidHaptic, triggerWinHaptic } from '../utils/haptics';
import { playWinFanfareSound } from '../utils/sound';

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

/** Coin bank bar: fills by itself over time, collect any time, or watch an ad to fill it. */
export function CoinBankBar({ onNotice }: { onNotice: (msg: string) => void }) {
  const { state, collectBank, fillBankWithAd } = useApp();
  const [now, setNow] = useState(() => Date.now());
  const [busyAd, setBusyAd] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const coins = bankCoins(state, now);
  const full = isBankFull(state, now);
  const fillsLeft = adFillsLeft(state, now);
  const fillPct = coins / BANK_CAPACITY;

  const celebrate = () => {
    triggerWinHaptic(state.hapticsEnabled);
    playWinFanfareSound(state.soundEnabled);
  };

  const handleCollect = () => {
    const amount = collectBank();
    if (amount > 0) {
      celebrate();
      onNotice(`+${amount} coins collected`);
    } else {
      triggerInvalidHaptic(state.hapticsEnabled);
    }
  };

  const handleFill = async () => {
    if (busyAd) return;
    if (fillsLeft <= 0) {
      triggerInvalidHaptic(state.hapticsEnabled);
      onNotice('No more fills today, come back tomorrow');
      return;
    }
    setBusyAd(true);
    const earned = await showRewardedAd();
    setBusyAd(false);
    if (earned && fillBankWithAd()) {
      celebrate();
      onNotice(`+${BANK_CAPACITY} coins collected`);
    }
  };

  return (
    <View style={styles.bar}>
      {/* Jar */}
      <View style={styles.jar}>
        <View style={styles.jarLid} />
        <View style={styles.jarBody}>
          <View style={[styles.jarFill, { height: `${Math.round(fillPct * 100)}%` }]} />
        </View>
      </View>

      {/* Amount + status */}
      <View style={styles.info}>
        <Text style={styles.amount}>
          {coins}
          <Text style={styles.capacity}> / {BANK_CAPACITY}</Text>
        </Text>
        <Text style={[styles.caption, full && styles.captionFull]} numberOfLines={1}>
          {full
            ? 'Coin bank is full'
            : `+${BANK_COINS_PER_STEP} in ${formatCountdown(msUntilNextStep(state, now))}`}
        </Text>
      </View>

      {/* Collect */}
      <Pressable
        onPress={handleCollect}
        disabled={coins <= 0}
        style={({ pressed }) => [
          styles.collectBtn,
          { opacity: coins <= 0 ? 0.4 : pressed ? 0.85 : 1 },
        ]}
      >
        <Text style={styles.collectText}>Collect</Text>
      </Pressable>

      {/* Watch an ad to fill */}
      <Pressable
        onPress={handleFill}
        disabled={busyAd}
        style={({ pressed }) => [
          styles.fillBtn,
          { opacity: fillsLeft <= 0 || busyAd ? 0.4 : pressed ? 0.85 : 1 },
        ]}
      >
        <View style={styles.fillRow}>
          <Ionicons name="play" size={13} color="#042F2E" />
          <Text style={styles.fillText}>Fill</Text>
        </View>
        <Text style={styles.fillLeft}>{fillsLeft} left</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 18,
    marginBottom: 16,
    marginTop: 4,
    backgroundColor: UI.surfaceSolid,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: UI.accent,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  jar: {
    alignItems: 'center',
  },
  jarLid: {
    width: 20,
    height: 5,
    borderRadius: 2,
    backgroundColor: UI.accentBright,
    marginBottom: 1,
  },
  jarBody: {
    width: 30,
    height: 34,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: UI.textSoft,
    backgroundColor: 'rgba(255,255,255,0.06)',
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  jarFill: {
    width: '100%',
    backgroundColor: UI.coin,
  },
  info: {
    flex: 1,
  },
  amount: {
    color: UI.text,
    fontSize: 20,
    fontFamily: FONTS.extraBold,
  },
  capacity: {
    color: UI.textMuted,
    fontSize: 13,
    fontFamily: FONTS.semiBold,
  },
  caption: {
    color: UI.textMuted,
    fontSize: 11,
    fontFamily: FONTS.semiBold,
    marginTop: -4,
  },
  captionFull: {
    color: UI.coin,
  },
  collectBtn: {
    backgroundColor: UI.success,
    paddingHorizontal: 14,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  collectText: {
    color: UI.text,
    fontSize: 15,
    fontFamily: FONTS.extraBold,
  },
  fillBtn: {
    backgroundColor: UI.accent,
    paddingHorizontal: 10,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  fillText: {
    color: '#042F2E',
    fontSize: 14,
    fontFamily: FONTS.extraBold,
  },
  fillLeft: {
    color: '#042F2E',
    fontSize: 9,
    fontFamily: FONTS.bold,
    marginTop: -4,
  },
});

/** Small dot shown on the game's coin pill while the coin bank is full. */
export function BankReadyDot() {
  const { state } = useApp();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30 * 1000);
    return () => clearInterval(id);
  }, []);

  if (!isBankFull(state, now)) return null;
  return <View style={dotStyles.dot} />;
}

const dotStyles = StyleSheet.create({
  dot: {
    position: 'absolute',
    top: -3,
    right: -3,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: UI.secondary,
    borderWidth: 2,
    borderColor: UI.bg,
  },
});
