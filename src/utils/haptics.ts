import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export function triggerSelectionHaptic(enabled: boolean): void {
  if (!enabled || Platform.OS === 'web') return;
  void Haptics.selectionAsync().catch(() => {});
}

export function triggerPourHaptic(enabled: boolean): void {
  if (!enabled || Platform.OS === 'web') return;
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function triggerInvalidHaptic(enabled: boolean): void {
  if (!enabled || Platform.OS === 'web') return;
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
}

export function triggerTubeCompleteHaptic(enabled: boolean): void {
  if (!enabled || Platform.OS === 'web') return;
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}

export function triggerWinHaptic(enabled: boolean): void {
  if (!enabled || Platform.OS === 'web') return;
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}
