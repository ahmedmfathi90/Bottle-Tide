import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { FONTS } from '../theme/fonts';
import { UI } from '../theme/ui';
import { ConfettiFestival } from './ConfettiFestival';

interface VictoryOverlayProps {
  visible: boolean;
  level: number;
  coins: number;
  coinReward: number;
  onContinue: () => void;
  onDoubleCoins?: () => void;
  doubled?: boolean;
}

const PRAISE_WORDS = ['Splash!', 'Crystal Clear!', 'Making Waves!', 'Perfect Pour!', 'Smooth Flow!', 'Tidy Tide!'];

export const VictoryOverlay: React.FC<VictoryOverlayProps> = ({
  visible,
  level,
  coins,
  coinReward,
  onContinue,
  onDoubleCoins,
  doubled,
}) => {
  const [scaleAnim] = useState(() => new Animated.Value(0.85));
  const [opacityAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (visible) {
      scaleAnim.setValue(0.85);
      opacityAnim.setValue(0);
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 6,
          tension: 90,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, scaleAnim, opacityAnim]);

  const praise = PRAISE_WORDS[(level - 1) % PRAISE_WORDS.length];

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent>
      <Animated.View style={[styles.backdrop, { opacity: opacityAnim }]}>
        <LinearGradient
          colors={['#04213A', '#0B4A6B', '#062238']}
          style={StyleSheet.absoluteFill}
        />

        {/* Top coin balance pill */}
        <View style={styles.topCoins}>
          <View style={styles.coinCircle}>
            <Ionicons name="water" size={14} color="#92400E" />
          </View>
          <Text style={styles.coinCount}>{coins}</Text>
        </View>

        {/* Confetti festival burst from sliced sprites */}
        <ConfettiFestival active={visible} />

        <Animated.View style={[styles.centerContent, { transform: [{ scale: scaleAnim }] }]}>
          {/* Stacked gold coins emblem when level awards coins (Level 4+) */}
          {coinReward > 0 && (
            <View style={styles.coinStack}>
              <View style={styles.bigCoinBack} />
              <View style={styles.bigCoinFront}>
                <Ionicons name="water" size={38} color="#B45309" />
              </View>
            </View>
          )}

          <Text style={styles.praiseText}>{praise}</Text>

          {coinReward > 0 && (
            <View style={styles.rewardRow}>
              <Text style={styles.rewardText}>+{doubled ? coinReward * 2 : coinReward}</Text>
              <View style={styles.smallCoin}>
                <Ionicons name="water" size={12} color="#92400E" />
              </View>
            </View>
          )}
        </Animated.View>

        {/* Bottom CTAs */}
        <View style={styles.bottomActions}>
          {coinReward > 0 && onDoubleCoins && !doubled && (
            <Pressable
              onPress={onDoubleCoins}
              style={({ pressed }) => [
                styles.doubleBtn,
                { opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <Ionicons name="play-circle" size={20} color="#4ADE80" />
              <Text style={styles.doubleBtnText}>
                Watch a video: +{coinReward} more coins
              </Text>
            </Pressable>
          )}

          <Pressable
            onPress={onContinue}
            style={({ pressed }) => [
              styles.continueOuter,
              { transform: [{ scale: pressed ? 0.97 : 1 }] },
            ]}
          >
            <LinearGradient
              colors={UI.accentGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.continueGrad}
            >
              <Text style={styles.continueText}>Next Level</Text>
            </LinearGradient>
          </Pressable>
        </View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 56,
    paddingHorizontal: 28,
  },
  topCoins: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(17, 16, 43, 0.72)',
    borderWidth: 1.5,
    borderColor: UI.border,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 999,
  },
  coinCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FACC15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinCount: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: FONTS.bold,
  },
  centerContent: {
    alignItems: 'center',
    gap: 12,
  },
  coinStack: {
    width: 110,
    height: 98,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  bigCoinBack: {
    position: 'absolute',
    top: 6,
    right: 8,
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#F59E0B',
    borderWidth: 4,
    borderColor: '#FDE047',
  },
  bigCoinFront: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: '#FACC15',
    borderWidth: 5,
    borderColor: '#FEF08A',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 14,
    elevation: 10,
  },
  praiseText: {
    color: '#FFFFFF',
    fontSize: 38,
    fontFamily: FONTS.extraBold,
    letterSpacing: 0.4,
  },
  rewardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rewardText: {
    color: UI.textSoft,
    fontSize: 22,
    fontFamily: FONTS.bold,
  },
  smallCoin: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FACC15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomActions: {
    width: '100%',
    maxWidth: 320,
    alignItems: 'center',
    gap: 14,
  },
  doubleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(34, 197, 94, 0.16)',
    borderWidth: 1.5,
    borderColor: 'rgba(74, 222, 128, 0.5)',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  doubleBtnText: {
    color: '#DCFCE7',
    fontSize: 13,
    fontFamily: FONTS.bold,
  },
  continueOuter: {
    width: '100%',
    height: 58,
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: UI.accent,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 10,
  },
  continueGrad: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueText: {
    color: '#042F2E',
    fontSize: 20,
    fontFamily: FONTS.extraBold,
  },
});
