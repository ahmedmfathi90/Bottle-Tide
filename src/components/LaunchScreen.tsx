import React, { useEffect, useState } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';

// Same image and width as the native splash in app.json, so the icon doesn't jump.
const SPLASH_IMAGE = require('../../assets/splash-icon.png');
const FOX_MARK = require('../../assets/brand/quiet-fox-mark.png');
const SPLASH_WIDTH = 240;
const MIN_VISIBLE_MS = 1500;
const FADE_MS = 350;

type Props = {
  ready: boolean;
  title: string;
  background: string;
  titleColor: string;
  subtleColor: string;
  titleFont?: string;
  brandFont?: string;
};

export function LaunchScreen({
  ready,
  title,
  background,
  titleColor,
  subtleColor,
  titleFont,
  brandFont,
}: Props) {
  const [minTimePassed, setMinTimePassed] = useState(false);
  const [gone, setGone] = useState(false);
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    const timer = setTimeout(() => setMinTimePassed(true), MIN_VISIBLE_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!ready || !minTimePassed) return;
    Animated.timing(opacity, {
      toValue: 0,
      duration: FADE_MS,
      useNativeDriver: true,
    }).start(() => setGone(true));
  }, [ready, minTimePassed, opacity]);

  if (gone) return null;

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.root, { backgroundColor: background, opacity }]}
      pointerEvents={ready && minTimePassed ? 'none' : 'auto'}
    >
      <Image source={SPLASH_IMAGE} style={styles.icon} />
      <View style={styles.titleWrap}>
        <Text style={[styles.title, { color: titleColor }, titleFont ? { fontFamily: titleFont } : null]}>
          {title}
        </Text>
      </View>
      <View style={styles.brand}>
        <Text style={[styles.by, { color: subtleColor }, brandFont ? { fontFamily: brandFont } : null]}>
          by
        </Text>
        <View style={styles.brandRow}>
          <Image source={FOX_MARK} style={styles.fox} />
          <Text style={[styles.brandName, brandFont ? { fontFamily: brandFont } : null]}>
            <Text style={{ color: titleColor }}>Quiet </Text>
            <Text style={styles.brandFox}>Fox</Text>
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  icon: {
    width: SPLASH_WIDTH,
    height: SPLASH_WIDTH,
  },
  titleWrap: {
    position: 'absolute',
    top: '50%',
    marginTop: 72,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
  },
  brand: {
    position: 'absolute',
    bottom: 56,
    alignItems: 'center',
  },
  by: {
    fontSize: 13,
    marginBottom: 4,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fox: {
    width: 30,
    height: 30,
    marginRight: 8,
  },
  brandName: {
    fontSize: 20,
    fontWeight: '800',
  },
  brandFox: {
    color: '#F3822E',
  },
});
