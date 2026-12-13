import React, { useEffect, useMemo } from 'react';
import { Image, ImageSourcePropType, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

const CONFETTI_SPRITES: ImageSourcePropType[] = [
  require('../../assets/confetti/piece_01.png'),
  require('../../assets/confetti/piece_02.png'),
  require('../../assets/confetti/piece_03.png'),
  require('../../assets/confetti/piece_04.png'),
  require('../../assets/confetti/piece_05.png'),
  require('../../assets/confetti/piece_06.png'),
  require('../../assets/confetti/piece_07.png'),
  require('../../assets/confetti/piece_08.png'),
  require('../../assets/confetti/piece_09.png'),
  require('../../assets/confetti/piece_10.png'),
  require('../../assets/confetti/piece_11.png'),
  require('../../assets/confetti/piece_12.png'),
  require('../../assets/confetti/piece_13.png'),
  require('../../assets/confetti/piece_14.png'),
  require('../../assets/confetti/piece_15.png'),
  require('../../assets/confetti/piece_16.png'),
];

interface ParticleSpec {
  id: number;
  sprite: ImageSourcePropType;
  size: number;
  /** Initial spawn jitter around burst center */
  startX: number;
  startY: number;
  /** Outward burst displacement */
  burstX: number;
  burstY: number;
  /** Gentle post-burst gravity drift */
  fallY: number;
  swayX: number;
  /** Initial & final tumble rotation in degrees */
  rotStart: number;
  rotEnd: number;
  /** Paper-flutter flip cycles */
  flipCycles: number;
  delayMs: number;
  durationMs: number;
}

/** Deterministic PRNG so burst composition is rich, balanced, and jitter-free */
function seeded(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

interface ParticleProps {
  spec: ParticleSpec;
  active: boolean;
  originX: number;
  originY: number;
}

const ConfettiParticle: React.FC<ParticleProps> = ({
  spec,
  active,
  originX,
  originY,
}) => {
  const progress = useSharedValue(0);

  useEffect(() => {
    if (active) {
      progress.value = 0;
      progress.value = withDelay(
        spec.delayMs,
        withTiming(1, {
          duration: spec.durationMs,
          easing: Easing.out(Easing.quad),
        })
      );
    } else {
      progress.value = 0;
    }
  }, [active, spec.delayMs, spec.durationMs, progress]);

  const animatedStyle = useAnimatedStyle(() => {
    const t = progress.value;
    // Fast radial expansion with air drag (first ~45%), then gentle flutter & gravity drift
    const burstEase = 1 - Math.pow(1 - Math.min(1, t * 1.45), 3);
    const driftT = Math.max(0, (t - 0.18) / 0.82);

    const x =
      spec.startX +
      spec.burstX * burstEase +
      Math.sin(t * Math.PI * 2.5) * spec.swayX * driftT;
    const y =
      spec.startY +
      spec.burstY * burstEase +
      spec.fallY * driftT * driftT;

    const rotate = spec.rotStart + (spec.rotEnd - spec.rotStart) * t;
    const scaleX = Math.cos(t * Math.PI * spec.flipCycles);
    const scale = interpolate(t, [0, 0.08, 0.85, 1], [0.25, 1, 0.95, 0.8]);
    const opacity = interpolate(t, [0, 0.06, 0.68, 1], [0, 1, 0.95, 0]);

    return {
      opacity,
      transform: [
        { translateX: originX + x - spec.size / 2 },
        { translateY: originY + y - spec.size / 2 },
        { rotate: `${rotate}deg` },
        { scaleX: Math.abs(scaleX) < 0.18 ? 0.18 * (scaleX >= 0 ? 1 : -1) : scaleX },
        { scale },
      ],
    };
  });

  return (
    <Animated.View pointerEvents="none" style={[styles.particle, animatedStyle]}>
      <Image
        source={spec.sprite}
        style={{ width: spec.size, height: spec.size }}
        resizeMode="contain"
      />
    </Animated.View>
  );
};

interface ConfettiFestivalProps {
  active: boolean;
  count?: number;
}

/**
 * Victory confetti burst
 * powered by the 16 sliced confetti sprites from the user's artwork.
 */
export const ConfettiFestival: React.FC<ConfettiFestivalProps> = ({
  active,
  count = 56,
}) => {
  const { width, height } = useWindowDimensions();

  const originX = width / 2;
  const originY = height * 0.41;

  const particles = useMemo<ParticleSpec[]>(() => {
    const spreadW = Math.min(width * 0.56, 250);
    const spreadUp = Math.min(height * 0.34, 260);

    return Array.from({ length: count }, (_, i) => {
      const r1 = seeded(i * 7 + 1);
      const r2 = seeded(i * 7 + 2);
      const r3 = seeded(i * 7 + 3);
      const r4 = seeded(i * 7 + 4);
      const r5 = seeded(i * 7 + 5);
      const r6 = seeded(i * 7 + 6);

      // Full 360° fan biased upward & wide horizontally horizontally
      const angle = (i / count) * Math.PI * 2 + (r1 - 0.5) * 0.35;
      const power = 0.32 + r2 * 0.78;
      const burstX = Math.cos(angle) * spreadW * power * 1.15;
      // Bias slightly upward so pieces arch above the praise text
      const burstY = Math.sin(angle) * spreadUp * power - spreadUp * 0.24 * r3;

      return {
        id: i,
        sprite: CONFETTI_SPRITES[i % CONFETTI_SPRITES.length],
        size: 15 + Math.round(r4 * 17),
        startX: (r5 - 0.5) * 28,
        startY: (r6 - 0.5) * 18,
        burstX,
        burstY,
        fallY: 65 + r3 * 115,
        swayX: (r4 - 0.5) * 26,
        rotStart: (r1 - 0.5) * 180,
        rotEnd: (r1 - 0.5) * 180 + (r5 > 0.5 ? 1 : -1) * (160 + r2 * 260),
        flipCycles: 1.5 + Math.floor(r6 * 3),
        delayMs: Math.round(r2 * 95),
        durationMs: 1350 + Math.round(r3 * 550),
      };
    });
  }, [count, width, height]);

  if (!active) return null;

  return (
    <View pointerEvents="none" style={styles.overlay}>
      {particles.map((spec) => (
        <ConfettiParticle
          key={spec.id}
          spec={spec}
          active={active}
          originX={originX}
          originY={originY}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
    zIndex: 15,
  },
  particle: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});
