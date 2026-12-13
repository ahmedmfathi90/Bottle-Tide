export function isNativeAdsAvailable(): boolean {
  return false;
}

export function isAdsInitialized(): boolean {
  return false;
}

export function onAdsInitialized(_cb: () => void): () => void {
  return () => {};
}

export async function initializeAds(): Promise<void> {}

export async function showRewardedAd(): Promise<boolean> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(true), 500);
  });
}

export async function maybeShowInterstitialAd(): Promise<void> {}

export function loadAdsModule(): null {
  return null;
}
