import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Google AdMob configuration.
 * Official Google test IDs are active by default; replace with production IDs
 * before final Play Store / App Store release.
 */
export const ADMOB_UNIT_IDS = {
  android: {
    banner: 'ca-app-pub-3940256099942544/6300978111',
    interstitial: 'ca-app-pub-3940256099942544/1033173712',
    rewarded: 'ca-app-pub-3940256099942544/5224354917',
  },
  ios: {
    banner: 'ca-app-pub-3940256099942544/2934735716',
    interstitial: 'ca-app-pub-3940256099942544/4411468910',
    rewarded: 'ca-app-pub-3940256099942544/1712485313',
  },
};

export function getAdUnitId(kind: 'banner' | 'interstitial' | 'rewarded'): string {
  return Platform.OS === 'ios' ? ADMOB_UNIT_IDS.ios[kind] : ADMOB_UNIT_IDS.android[kind];
}

type AdsModule = typeof import('react-native-google-mobile-ads');

/**
 * Loads the AdMob native module lazily. A static import would crash in Expo Go
 * and on web, where the native module does not exist.
 */
export function loadAdsModule(): AdsModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('react-native-google-mobile-ads') as AdsModule;
  } catch {
    return null;
  }
}

export function isNativeAdsAvailable(): boolean {
  if (Platform.OS === 'web') return false;
  if (Constants.appOwnership === 'expo') return false;
  const mod = loadAdsModule();
  return Boolean(mod && mod.default);
}

let initialized = false;
const readyListeners = new Set<() => void>();

export function isAdsInitialized(): boolean {
  return initialized;
}

export function onAdsInitialized(cb: () => void): () => void {
  if (initialized) {
    cb();
    return () => {};
  }
  readyListeners.add(cb);
  return () => {
    readyListeners.delete(cb);
  };
}

let privacyOptionsRequired = false;
const privacyListeners = new Set<(required: boolean) => void>();

function setPrivacyOptionsRequired(required: boolean) {
  privacyOptionsRequired = required;
  privacyListeners.forEach((cb) => cb(required));
}

/** True when the player is in a region (EEA, UK, Switzerland) where they can change their ad choices. */
export function isPrivacyOptionsRequired(): boolean {
  return privacyOptionsRequired;
}

export function onPrivacyOptionsChange(cb: (required: boolean) => void): () => void {
  privacyListeners.add(cb);
  return () => {
    privacyListeners.delete(cb);
  };
}

async function startMobileAds(mod: AdsModule) {
  if (initialized) return;
  await mod.default().initialize();
  initialized = true;
  readyListeners.forEach((cb) => cb());
  readyListeners.clear();
}

/**
 * Asks for ad consent where the law requires it (Google UMP), then starts AdMob.
 * Ads are only requested once consent allows it.
 */
export async function initializeAds(): Promise<void> {
  if (initialized || !isNativeAdsAvailable()) return;
  const mod = loadAdsModule()!;
  try {
    await mod.AdsConsent.gatherConsent();
  } catch {
    // The form could not be loaded (e.g. offline); a choice saved earlier still applies.
  }
  try {
    const info = await mod.AdsConsent.getConsentInfo();
    setPrivacyOptionsRequired(
      info.privacyOptionsRequirementStatus === mod.AdsConsentPrivacyOptionsRequirementStatus.REQUIRED
    );
    if (info.canRequestAds) await startMobileAds(mod);
  } catch {
    // Ads stay off for this session.
  }
}

/** Opens Google's privacy options form so the player can change their ad choices. */
export async function showPrivacyOptions(): Promise<void> {
  if (!isNativeAdsAvailable()) return;
  const mod = loadAdsModule()!;
  try {
    await mod.AdsConsent.showPrivacyOptionsForm();
    const info = await mod.AdsConsent.getConsentInfo();
    if (info.canRequestAds) await startMobileAds(mod);
  } catch {
    // Form unavailable right now.
  }
}

export async function showRewardedAd(): Promise<boolean> {
  // No ads available (web, Expo Go, or no ad consent): give the reward anyway.
  if (!isNativeAdsAvailable() || !initialized) {
    return new Promise((resolve) => {
      setTimeout(() => resolve(true), 600);
    });
  }

  return new Promise((resolve) => {
    try {
      const { RewardedAd, RewardedAdEventType, AdEventType } = loadAdsModule()!;
      const rewarded = RewardedAd.createForAdRequest(getAdUnitId('rewarded'), {
        requestNonPersonalizedAdsOnly: true,
      });

      let earned = false;
      let settled = false;

      const finish = (result: boolean) => {
        if (settled) return;
        settled = true;
        unsubLoaded();
        unsubEarned();
        unsubClosed();
        unsubError();
        resolve(result);
      };

      const unsubLoaded = rewarded.addAdEventListener(RewardedAdEventType.LOADED, () => {
        rewarded.show();
      });
      const unsubEarned = rewarded.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
        earned = true;
      });
      const unsubClosed = rewarded.addAdEventListener(AdEventType.CLOSED, () => {
        finish(earned);
      });
      const unsubError = rewarded.addAdEventListener(AdEventType.ERROR, () => {
        finish(false);
      });

      rewarded.load();
    } catch {
      resolve(false);
    }
  });
}

let levelsSinceInterstitial = 0;

export async function maybeShowInterstitialAd(): Promise<void> {
  levelsSinceInterstitial++;
  if (levelsSinceInterstitial < 3) return;
  levelsSinceInterstitial = 0;

  if (!isNativeAdsAvailable() || !initialized) return;

  try {
    const { InterstitialAd, AdEventType } = loadAdsModule()!;
    const interstitial = InterstitialAd.createForAdRequest(getAdUnitId('interstitial'), {
      requestNonPersonalizedAdsOnly: true,
    });
    const unsubLoaded = interstitial.addAdEventListener(AdEventType.LOADED, () => {
      interstitial.show();
      unsubLoaded();
    });
    interstitial.load();
  } catch {
    // Non-fatal
  }
}
