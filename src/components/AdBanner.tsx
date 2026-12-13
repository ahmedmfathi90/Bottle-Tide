import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  getAdUnitId,
  isAdsInitialized,
  isNativeAdsAvailable,
  loadAdsModule,
  onAdsInitialized,
} from '../services/ads';

class AdErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export function AdBanner() {
  const [failed, setFailed] = useState(false);
  const [adsReady, setAdsReady] = useState(() => isAdsInitialized());

  useEffect(() => {
    if (!isNativeAdsAvailable() || adsReady) return;
    return onAdsInitialized(() => setAdsReady(true));
  }, [adsReady]);

  if (failed) return null;

  if (isNativeAdsAvailable()) {
    const ads = adsReady ? loadAdsModule() : null;
    if (!ads) return null;
    const { BannerAd, BannerAdSize } = ads;
    return (
      <AdErrorBoundary>
        <View style={styles.container}>
          <BannerAd
            unitId={getAdUnitId('banner')}
            size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
            requestOptions={{ requestNonPersonalizedAdsOnly: true }}
            onAdFailedToLoad={() => setFailed(true)}
          />
        </View>
      </AdErrorBoundary>
    );
  }

  return (
    <View style={styles.placeholder}>
      <Text style={styles.placeholderText}>AdMob Banner Slot (Test Mode)</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    backgroundColor: '#04121F',
    paddingVertical: 2,
  },
  placeholder: {
    height: 44,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(4, 18, 31, 0.85)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(45, 212, 191, 0.25)',
  },
  placeholderText: {
    color: 'rgba(165, 243, 252, 0.55)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
});
