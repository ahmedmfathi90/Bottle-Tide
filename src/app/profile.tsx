import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WallpaperBackground } from '../components/WallpaperBackground';
import { useApp } from '../context/AppContext';
import Constants from 'expo-constants';
import { PRIVACY_POLICY_URL } from '../constants/links';
import { ACHIEVEMENTS } from '../engine/catalog';
import {
  isPrivacyOptionsRequired,
  onPrivacyOptionsChange,
  showPrivacyOptions,
} from '../services/ads';
import { FONTS } from '../theme/fonts';
import { UI } from '../theme/ui';
import { triggerSelectionHaptic, triggerWinHaptic } from '../utils/haptics';
import { playGlassTapSound, playWinFanfareSound } from '../utils/sound';

const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';

function SettingToggle({
  icon,
  label,
  active,
  highlight,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  active: boolean;
  highlight?: boolean;
  onPress: () => void;
}) {
  return (
    <View style={styles.quickItem}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.quickCircle,
          active ? styles.quickCircleOn : styles.quickCircleOff,
          highlight && styles.quickCircleHighlight,
          { opacity: pressed ? 0.8 : 1 },
        ]}
      >
        <Ionicons name={icon} size={23} color={highlight ? '#042F2E' : '#FFFFFF'} />
      </Pressable>
      <Text style={styles.quickLabel}>{label}</Text>
    </View>
  );
}

export default function ProfileScreen() {
  const {
    state,
    wallpaper,
    setSoundEnabled,
    setHapticsEnabled,
    getAchievementProgress,
    claimAchievement,
    deleteProgress,
  } = useApp();

  const [privacyOptions, setPrivacyOptions] = useState(isPrivacyOptionsRequired);
  useEffect(() => onPrivacyOptionsChange(setPrivacyOptions), []);

  const tasksDone = state.claimedAchievements.filter((id) =>
    ACHIEVEMENTS.some((a) => a.id === id)
  ).length;

  const handleLoadProgress = () => {
    const msg = `Your progress is saved on this device.\nPlayer ID: ${state.playerId}\nLevel: ${state.currentLevel} • Coins: ${state.coins}`;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.alert(msg);
      return;
    }
    Alert.alert('Player info', msg);
  };

  const handleFeedback = () => {
    const msg = 'Thank you for playing Bottle Tide! We appreciate your feedback.';
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.alert(msg);
      return;
    }
    Alert.alert('Feedback', msg);
  };

  const handleDeleteProgress = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm('Reset all progress and start again from Level 1?')) {
        deleteProgress();
      }
      return;
    }
    Alert.alert(
      'Reset progress',
      'This resets your level, coins, shop items and tasks.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset', style: 'destructive', onPress: deleteProgress },
      ]
    );
  };

  return (
    <WallpaperBackground wallpaper={wallpaper}>
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            style={({ pressed }) => [styles.backCircle, { opacity: pressed ? 0.75 : 1 }]}
          >
            <Ionicons name="return-up-back" size={21} color="#FFFFFF" />
          </Pressable>

          <Text style={styles.title}>My Profile</Text>

          <Pressable
            onPress={() => router.push('/shop')}
            style={({ pressed }) => [styles.coinsPill, { opacity: pressed ? 0.8 : 1 }]}
          >
            <View style={styles.coinCircle}>
              <Ionicons name="water" size={13} color="#92400E" />
            </View>
            <Text style={styles.coinsText}>{state.coins}</Text>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Player card */}
          <View style={styles.playerCard}>
            <View style={styles.playerStat}>
              <Text style={styles.playerStatValue}>{state.currentLevel}</Text>
              <Text style={styles.playerStatLabel}>Level</Text>
            </View>
            <View style={styles.playerDivider} />
            <View style={styles.playerStat}>
              <Text style={styles.playerStatValue}>{state.stats.levelsCompleted}</Text>
              <Text style={styles.playerStatLabel}>Cleared</Text>
            </View>
            <View style={styles.playerDivider} />
            <View style={styles.playerStat}>
              <Text style={styles.playerStatValue}>
                {tasksDone}/{ACHIEVEMENTS.length}
              </Text>
              <Text style={styles.playerStatLabel}>Tasks</Text>
            </View>
          </View>
          <Pressable onPress={handleLoadProgress}>
            <Text style={styles.playerIdText}>Player ID · {state.playerId}</Text>
          </Pressable>

          {/* Settings row */}
          <View style={styles.quickRow}>
            <SettingToggle
              icon={state.soundEnabled ? 'volume-high' : 'volume-mute'}
              label="Sound"
              active={state.soundEnabled}
              onPress={() => {
                const next = !state.soundEnabled;
                setSoundEnabled(next);
                playGlassTapSound(next);
              }}
            />
            <SettingToggle
              icon="phone-portrait-outline"
              label="Vibration"
              active={state.hapticsEnabled}
              onPress={() => {
                const next = !state.hapticsEnabled;
                setHapticsEnabled(next);
                triggerSelectionHaptic(next);
              }}
            />
            <SettingToggle
              icon="chatbox-ellipses-outline"
              label="Feedback"
              active
              onPress={handleFeedback}
            />
            <SettingToggle
              icon="bag-handle"
              label="Shop"
              active
              highlight
              onPress={() => router.push('/shop')}
            />
          </View>

          <Text style={styles.sectionTitle}>Tasks</Text>

          <View style={styles.achievementsList}>
            {ACHIEVEMENTS.map((ach) => {
              const progress = Math.min(ach.target, getAchievementProgress(ach));
              const pct = Math.max(4, Math.min(100, (progress / ach.target) * 100));
              const claimed = state.claimedAchievements.includes(ach.id);
              const canClaim = !claimed && progress >= ach.target;

              return (
                <View key={ach.id} style={styles.achCard}>
                  <View
                    style={[
                      styles.achBadge,
                      claimed && styles.achBadgeDone,
                      canClaim && styles.achBadgeReady,
                    ]}
                  >
                    <Ionicons
                      name={claimed ? 'checkmark' : (ach.icon as keyof typeof Ionicons.glyphMap)}
                      size={24}
                      color={claimed ? '#4ADE80' : canClaim ? UI.coin : UI.accentBright}
                    />
                  </View>

                  <View style={styles.achBody}>
                    <View style={styles.achTopRow}>
                      <Text style={styles.achTitle}>{ach.title}</Text>
                      {canClaim ? (
                        <Pressable
                          onPress={() => {
                            if (claimAchievement(ach)) {
                              triggerWinHaptic(state.hapticsEnabled);
                              playWinFanfareSound(state.soundEnabled);
                            }
                          }}
                          style={styles.claimPill}
                        >
                          <Text style={styles.claimText}>Collect +{ach.reward}</Text>
                        </Pressable>
                      ) : claimed ? (
                        <Text style={styles.claimedTag}>Done</Text>
                      ) : null}
                    </View>

                    <View style={styles.achSubRow}>
                      <Text style={styles.achSubtitle}>
                        {ach.subtitle} · +{ach.reward}
                      </Text>
                      <View style={styles.miniCoin}>
                        <Ionicons name="water" size={9} color="#92400E" />
                      </View>
                    </View>

                    <View style={styles.progressRow}>
                      <View style={styles.progressTrack}>
                        <View style={[styles.progressFill, { width: `${pct}%` }]} />
                      </View>
                      <Text style={styles.progressText}>
                        {progress}/{ach.target}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>

          <View style={styles.legalRow}>
            <Pressable
              onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}
              style={({ pressed }) => [styles.legalBtn, { opacity: pressed ? 0.7 : 1 }]}
            >
              <Ionicons name="shield-checkmark-outline" size={16} color={UI.textSoft} />
              <Text style={styles.legalBtnText}>Privacy policy</Text>
            </Pressable>
            {privacyOptions && (
              <Pressable
                onPress={showPrivacyOptions}
                style={({ pressed }) => [styles.legalBtn, { opacity: pressed ? 0.7 : 1 }]}
              >
                <Ionicons name="options-outline" size={16} color={UI.textSoft} />
                <Text style={styles.legalBtnText}>Privacy options</Text>
              </Pressable>
            )}
          </View>

          <Pressable
            onPress={handleDeleteProgress}
            style={({ pressed }) => [styles.deleteBtn, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Ionicons name="trash-outline" size={16} color={UI.danger} />
            <Text style={styles.deleteBtnText}>Reset progress</Text>
          </Pressable>

          <Text style={styles.versionText}>Bottle Tide {APP_VERSION}</Text>
        </ScrollView>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 14,
  },
  backCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: UI.surface,
    borderWidth: 2,
    borderColor: UI.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 24,
    fontFamily: FONTS.bold,
  },
  coinsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: UI.surface,
    borderWidth: 1.5,
    borderColor: UI.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  coinCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FACC15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinsText: {
    color: '#E2E8F0',
    fontSize: 15,
    fontFamily: FONTS.bold,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 36,
  },
  quickRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 22,
  },
  quickItem: {
    alignItems: 'center',
    gap: 7,
  },
  quickCircle: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  quickCircleOn: {
    backgroundColor: UI.accentDeep,
    borderColor: UI.accent,
  },
  quickCircleOff: {
    backgroundColor: UI.surfaceSunken,
    borderColor: UI.borderSoft,
  },
  quickCircleHighlight: {
    backgroundColor: UI.coin,
    borderColor: '#FEF08A',
  },
  quickLabel: {
    color: UI.textSoft,
    fontSize: 12,
    fontFamily: FONTS.semiBold,
  },
  playerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: UI.surface,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: UI.border,
    paddingVertical: 14,
  },
  playerStat: {
    flex: 1,
    alignItems: 'center',
  },
  playerStatValue: {
    color: UI.text,
    fontSize: 24,
    fontFamily: FONTS.extraBold,
  },
  playerStatLabel: {
    color: UI.textMuted,
    fontSize: 12,
    fontFamily: FONTS.semiBold,
  },
  playerDivider: {
    width: 1,
    height: 34,
    backgroundColor: UI.borderSoft,
  },
  playerIdText: {
    color: UI.textMuted,
    fontSize: 12,
    fontFamily: FONTS.medium,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 18,
  },
  sectionTitle: {
    color: UI.text,
    fontSize: 18,
    fontFamily: FONTS.bold,
    marginBottom: 10,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 24,
    paddingVertical: 8,
  },
  deleteBtnText: {
    color: UI.danger,
    fontSize: 14,
    fontFamily: FONTS.semiBold,
  },
  achievementsList: {
    gap: 12,
  },
  achCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: UI.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: UI.borderSoft,
    padding: 14,
  },
  achBadge: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: UI.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  achBadgeDone: {
    backgroundColor: 'rgba(34, 197, 94, 0.2)',
  },
  achBadgeReady: {
    backgroundColor: 'rgba(250, 204, 21, 0.2)',
    borderWidth: 1.5,
    borderColor: '#FACC15',
  },
  achBody: {
    flex: 1,
    gap: 4,
  },
  achTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  achTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: FONTS.bold,
  },
  claimPill: {
    backgroundColor: '#22C55E',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  claimText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontFamily: FONTS.extraBold,
  },
  claimedTag: {
    color: '#4ADE80',
    fontSize: 12,
    fontFamily: FONTS.bold,
  },
  achSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  achSubtitle: {
    color: UI.textSoft,
    fontSize: 12,
    fontFamily: FONTS.medium,
  },
  miniCoin: {
    width: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: '#FACC15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  progressTrack: {
    flex: 1,
    height: 10,
    borderRadius: 5,
    backgroundColor: UI.surfaceSunken,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 5,
    backgroundColor: UI.accent,
  },
  progressText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: FONTS.bold,
    minWidth: 42,
    textAlign: 'right',
  },
  legalRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginTop: 18,
  },
  legalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: UI.borderSoft,
    backgroundColor: UI.surface,
  },
  legalBtnText: {
    color: UI.textSoft,
    fontSize: 13,
    fontFamily: FONTS.semiBold,
  },
  versionText: {
    color: UI.textMuted,
    fontSize: 13,
    fontFamily: FONTS.semiBold,
    textAlign: 'center',
    marginTop: 22,
  },
});
