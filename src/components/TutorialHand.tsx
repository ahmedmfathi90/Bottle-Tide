import React, { useEffect } from 'react';
import { Image, ImageSourcePropType, StyleSheet } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

const HAND_IMG = require('../../assets/art/tutorial-hand.png') as ImageSourcePropType;

interface TutorialHandProps {
  x: number;
  y: number;
  visible: boolean;
}

/**
 * Uses the user's exact transparent pointing hand asset:
 * glides directly to the next bottle with zero overshoot (smooth cubic timing),
 * with a tight, clean tap-press pulse right on the bottle.
 */
export const TutorialHand: React.FC<TutorialHandProps> = ({ x, y, visible }) => {
  const posX = useSharedValue(x);
  const posY = useSharedValue(y);
  const tapT = useSharedValue(0);
  const opacity = useSharedValue(visible ? 1 : 0);

  useEffect(() => {
    // Direct smooth glide with ZERO spring overshoot/bounce-back!
    posX.value = withTiming(x, {
      duration: 280,
      easing: Easing.out(Easing.cubic),
    });
    posY.value = withTiming(y, {
      duration: 280,
      easing: Easing.out(Easing.cubic),
    });
  }, [x, y, posX, posY]);

  useEffect(() => {
    opacity.value = withTiming(visible ? 1 : 0, { duration: 160 });
  }, [visible, opacity]);

  useEffect(() => {
    tapT.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 360, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 420, easing: Easing.out(Easing.cubic) })
      ),
      -1,
      false
    );
  }, [tapT]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateX: posX.value },
      { translateY: posY.value },
    ],
  }));

  const handStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(tapT.value, [0, 1], [4, 0]) },
      { translateY: interpolate(tapT.value, [0, 1], [5, 0]) },
      { scale: interpolate(tapT.value, [0, 0.85, 1], [1, 0.92, 0.94]) },
    ],
  }));

  const rippleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(tapT.value, [0, 0.5, 0.75, 1], [0, 0, 0.65, 0]),
    transform: [
      { scale: interpolate(tapT.value, [0.5, 1], [0.4, 1.85]) },
    ],
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.root, containerStyle]}>
      <Animated.View style={[styles.ripple, rippleStyle]} />

      <Animated.View style={handStyle}>
        <Image source={HAND_IMG} style={styles.handImg} resizeMode="contain" />
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    left: 0,
    top: 0,
    zIndex: 75,
  },
  ripple: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  handImg: {
    width: 66,
    height: 66,
  },
});
