import React, { useEffect, useId, useRef, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  Path,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { FlaskId, PaletteItem } from '../engine/catalog';
import { ColorId, Tube, TUBE_CAPACITY } from '../engine/types';
import { isTubeCompleted } from '../engine/waterSort';
import { FONTS } from '../theme/fonts';
import {
  FinishGradient,
  FinishOverlay,
  finishFill,
} from './liquidFinish';

export interface BottleFlyPour {
  /** Target lip anchor relative to this bottle's resting center (dst.centerX - src.centerX, dst.rimY - 6 - src.bottleCenterY) */
  targetAnchorX: number;
  targetAnchorY: number;
  /** Direction: +1 tilts right (clockwise, mouth on right), -1 tilts left (counter-clockwise, mouth on left) */
  dir: 1 | -1;
  /** Initial tilt angle when liquid reaches the neck lip */
  startTiltDeg: number;
  /** Final tilt angle at the end of the pour */
  endTiltDeg: number;
  color: ColorId;
  count: number;
  isDraining: boolean;
  flyDurationMs: number;
  drainDurationMs: number;
}

export interface BottleIncomingPour {
  color: ColorId;
  startCount: number;
  addCount: number;
  durationMs: number;
}

interface BottleViewProps {
  tube: Tube;
  hiddenSlots?: boolean[];
  index: number;
  width: number;
  height: number;
  palette: PaletteItem;
  flaskId: FlaskId;
  isSelected: boolean;
  isDashedBonus?: boolean;
  flyPour: BottleFlyPour | null;
  incomingPour: BottleIncomingPour | null;
  shakeKey: number;
  hintRole: 'from' | 'to' | null;
  disabled?: boolean;
  onPress: (index: number) => void;
}

/** 4-point star sparkle SVG path centered at (cx, cy) */
function starPath(cx: number, cy: number, r: number): string {
  const inner = r * 0.26;
  return [
    `M ${cx} ${cy - r}`,
    `L ${cx + inner} ${cy - inner}`,
    `L ${cx + r} ${cy}`,
    `L ${cx + inner} ${cy + inner}`,
    `L ${cx} ${cy + r}`,
    `L ${cx - inner} ${cy + inner}`,
    `L ${cx - r} ${cy}`,
    `L ${cx - inner} ${cy - inner}`,
    'Z',
  ].join(' ');
}

/** Generates the bottle inner & outer SVG path for any shop bottle shape */
export function buildBottlePaths(w: number, h: number, flaskId: FlaskId) {
  const corkHead = 18;
  const neckTop = corkHead + 3;
  const neckH = 12;
  const shoulderY = neckTop + neckH + 10;
  const bottomY = h - 5;
  const padX = 5;
  const bodyL = padX;
  const bodyR = w - padX;
  const bodyW = bodyR - bodyL;
  const neckW = Math.max(18, bodyW * (flaskId === 'flute' || flaskId === 'cone' ? 0.46 : 0.56));
  const neckL = (w - neckW) / 2;
  const neckR = neckL + neckW;
  const cx = w / 2;
  const neckBottom = neckTop + neckH;
  const midY = (shoulderY + bottomY) / 2;

  let cornerR = Math.min(14, bodyW * 0.3);
  if (flaskId === 'potion') cornerR = bodyW * 0.44;
  if (flaskId === 'square') cornerR = 4;
  if (flaskId === 'cone') cornerR = 6;

  // Left-hand side of the outline, from the bottom of the neck down to the bottom centre.
  // The right-hand side is the mirror image, traced back up.
  type Seg = { to: [number, number]; c?: [number, number] };
  const roundShoulder: Seg = { c: [bodyL, neckBottom + 4], to: [bodyL, shoulderY] };
  const corner = (x: number): Seg[] => [
    { to: [x, bottomY - cornerR] },
    { c: [x, bottomY], to: [x + cornerR, bottomY] },
    { to: [cx, bottomY] },
  ];

  let left: Seg[];
  switch (flaskId) {
    case 'hourglass': {
      const pinch = bodyW * 0.14;
      left = [
        roundShoulder,
        { c: [bodyL + pinch, midY], to: [bodyL, bottomY - cornerR] },
        { c: [bodyL, bottomY], to: [bodyL + cornerR, bottomY] },
        { to: [cx, bottomY] },
      ];
      break;
    }
    case 'tapered':
      left = [{ to: [bodyL + bodyW * 0.12, shoulderY] }, ...corner(bodyL)];
      break;
    case 'flute':
      left = [{ c: [bodyL, neckBottom + 2], to: [bodyL, shoulderY + 12] }, ...corner(bodyL)];
      break;
    case 'square':
      left = [{ to: [bodyL, neckBottom + 2] }, ...corner(bodyL)];
      break;
    case 'ribbed': {
      const ribs = 4;
      const top = shoulderY;
      const span = (bottomY - cornerR - top) / ribs;
      left = [roundShoulder];
      for (let i = 0; i < ribs; i++) {
        left.push({ c: [bodyL + 4, top + span * (i + 0.5)], to: [bodyL, top + span * (i + 1)] });
      }
      left.push({ c: [bodyL, bottomY], to: [bodyL + cornerR, bottomY] }, { to: [cx, bottomY] });
      break;
    }
    case 'barrel': {
      const inset = Math.min(6, bodyW * 0.12);
      left = [
        { c: [bodyL + inset, neckBottom + 4], to: [bodyL + inset, shoulderY] },
        { c: [bodyL - inset * 0.8, midY], to: [bodyL + inset, bottomY - cornerR] },
        { c: [bodyL + inset, bottomY], to: [bodyL + inset + cornerR, bottomY] },
        { to: [cx, bottomY] },
      ];
      break;
    }
    case 'pear': {
      const inset = bodyW * 0.16;
      const waist = shoulderY + (bottomY - shoulderY) * 0.3;
      left = [
        { c: [bodyL + inset, neckBottom + 4], to: [bodyL + inset, shoulderY] },
        { to: [bodyL + inset, waist] },
        { c: [bodyL, waist + (bottomY - waist) * 0.35], to: [bodyL, bottomY - cornerR] },
        { c: [bodyL, bottomY], to: [bodyL + cornerR, bottomY] },
        { to: [cx, bottomY] },
      ];
      break;
    }
    case 'cone':
      left = [{ to: [neckL - 2, shoulderY] }, ...corner(bodyL)];
      break;
    default:
      // classic & potion (potion differs only by its large corner radius)
      left = [roundShoulder, ...corner(bodyL)];
  }

  const mirror = ([x, y]: [number, number]): string => `${w - x} ${y}`;
  const parts: string[] = [`M ${neckL} ${neckTop}`, `L ${neckL} ${neckBottom}`];
  left.forEach((seg) => {
    parts.push(seg.c ? `Q ${seg.c[0]} ${seg.c[1]} ${seg.to[0]} ${seg.to[1]}` : `L ${seg.to[0]} ${seg.to[1]}`);
  });
  // Trace the mirrored right side back up: each segment reversed ends where the previous one began
  const starts: [number, number][] = [[neckL, neckBottom], ...left.map((seg) => seg.to)];
  for (let i = left.length - 1; i >= 0; i--) {
    const seg = left[i];
    const end = mirror(starts[i]);
    parts.push(seg.c ? `Q ${mirror(seg.c)} ${end}` : `L ${end}`);
  }
  parts.push(`L ${neckR} ${neckTop}`);
  const outer = parts.join(' ');

  const inner = `${outer} Z`;
  const liquidTop = shoulderY + 6;
  const liquidBottom = bottomY - 2.5;

  return {
    outer,
    inner,
    neckL,
    neckR,
    neckW,
    neckTop,
    bodyL,
    bodyR,
    bodyW,
    liquidTop,
    liquidBottom,
  };
}

/** Computes bottle center offset (dx, dy) so the pouring lip sits exactly on targetAnchor at angleDeg */
function computeLipAnchoredOffset(
  targetAnchorX: number,
  targetAnchorY: number,
  angleDeg: number,
  dir: 1 | -1,
  width: number,
  height: number,
  neckL: number,
  neckR: number,
  neckTop: number
) {
  const cx = width / 2;
  const cy = height / 2;
  // Pouring lip corner in bottle-local coordinates
  const lipLocalX = (dir > 0 ? neckR : neckL) - cx;
  const lipLocalY = neckTop - cy;
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const rotLipX = lipLocalX * cos - lipLocalY * sin;
  const rotLipY = lipLocalX * sin + lipLocalY * cos;

  return {
    dx: targetAnchorX - rotLipX,
    dy: targetAnchorY - rotLipY,
  };
}

const SPARKLE_STARS = [
  { xFrac: 0.28, yFrac: 0.34, r: 5.5, dot: false },
  { xFrac: 0.68, yFrac: 0.42, r: 7.2, dot: false },
  { xFrac: 0.42, yFrac: 0.54, r: 4.5, dot: false },
  { xFrac: 0.74, yFrac: 0.65, r: 6.4, dot: false },
  { xFrac: 0.32, yFrac: 0.74, r: 5.2, dot: false },
  { xFrac: 0.54, yFrac: 0.84, r: 7.0, dot: false },
  { xFrac: 0.24, yFrac: 0.58, r: 3.4, dot: true },
  { xFrac: 0.62, yFrac: 0.30, r: 4.2, dot: false },
  { xFrac: 0.48, yFrac: 0.68, r: 2.8, dot: true },
  { xFrac: 0.36, yFrac: 0.88, r: 3.0, dot: true },
  { xFrac: 0.72, yFrac: 0.82, r: 2.6, dot: true },
  { xFrac: 0.52, yFrac: 0.44, r: 2.4, dot: true },
];

export const BottleView: React.FC<BottleViewProps> = ({
  tube,
  hiddenSlots,
  index,
  width,
  height,
  palette,
  flaskId,
  isSelected,
  isDashedBonus,
  flyPour,
  incomingPour,
  shakeKey,
  hintRole,
  disabled,
  onPress,
}) => {
  const uid = useId().replace(/:/g, '');
  const clipId = `clip_${uid}_${index}`;
  const completed = !isDashedBonus && isTubeCompleted(tube);
  const completedColor = completed ? palette.colors[tube[0]] : null;

  const geo = buildBottlePaths(width, height, flaskId);
  const liquidH = geo.liquidBottom - geo.liquidTop;
  const layerH = liquidH / TUBE_CAPACITY;

  // Reanimated shared values for 60fps transforms & cork/glow/sparkle celebration
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const tilt = useSharedValue(0);
  const shakeX = useSharedValue(0);
  const popScale = useSharedValue(1);
  const corkY = useSharedValue(completed ? 0 : -30);
  const corkOpacity = useSharedValue(completed ? 1 : 0);
  const glowBurst = useSharedValue(0);
  const sparkleT = useSharedValue(0);
  const prevCompleted = useRef(completed);

  // Synchronized 60fps SVG liquid physics state (identical on Web, iOS & Android)
  const [liveTiltDeg, setLiveTiltDeg] = useState(0);
  const [liveDrain, setLiveDrain] = useState(0);
  const [liveFill, setLiveFill] = useState(0);

  const poseRef = useRef({ dx: 0, dy: 0, tiltDeg: 0 });

  // Primitive copies of the fly/pour request so the effect below depends on values, not object identity
  const hasFlyPour = flyPour != null;
  const fpDraining = flyPour?.isDraining ?? false;
  const fpAnchorX = flyPour?.targetAnchorX ?? 0;
  const fpAnchorY = flyPour?.targetAnchorY ?? 0;
  const fpDir = flyPour?.dir ?? 1;
  const fpStartTilt = flyPour?.startTiltDeg ?? 0;
  const fpEndTilt = flyPour?.endTiltDeg ?? 0;
  const fpFlyMs = flyPour?.flyDurationMs ?? 0;
  const fpDrainMs = flyPour?.drainDurationMs ?? 0;

  // 1) Bottle flight -> progressive pour tilt (lip locked to target mouth!) -> smooth return
  useEffect(() => {
    let rafId = 0;

    if (hasFlyPour && !fpDraining) {
      // Phase 1: Fly smoothly from resting/selected position to lip-anchored startTiltDeg
      const startDx = poseRef.current.dx;
      const startDy = poseRef.current.dy;
      const startAngle = poseRef.current.tiltDeg;

      const endAngle = fpDir * fpStartTilt;
      const endOffset = computeLipAnchoredOffset(
        fpAnchorX,
        fpAnchorY,
        endAngle,
        fpDir,
        width,
        height,
        geo.neckL,
        geo.neckR,
        geo.neckTop
      );

      const duration = fpFlyMs;
      const startTime = Date.now();

      const tick = () => {
        const p = Math.min(1, (Date.now() - startTime) / duration);
        // Smooth cubic ease-in-out for natural arc & tilt
        const eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        const curDx = startDx + (endOffset.dx - startDx) * eased;
        const curDy = startDy + (endOffset.dy - startDy) * eased;
        const curTilt = startAngle + (endAngle - startAngle) * eased;

        poseRef.current = { dx: curDx, dy: curDy, tiltDeg: curTilt };
        tx.value = curDx;
        ty.value = curDy;
        tilt.value = curTilt;
        setLiveTiltDeg(curTilt);

        if (p < 1) {
          rafId = requestAnimationFrame(tick);
        }
      };

      rafId = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(rafId);
    }

    if (hasFlyPour && fpDraining) {
      // Phase 2: Tilt deeper from startTiltDeg -> endTiltDeg while keeping the lip PINNED on targetAnchor!
      const startAngle = poseRef.current.tiltDeg;
      const endAngle = fpDir * fpEndTilt;
      const duration = fpDrainMs;
      const startTime = Date.now();

      const tick = () => {
        const p = Math.min(1, (Date.now() - startTime) / duration);
        const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        const curTilt = startAngle + (endAngle - startAngle) * eased;
        const anchored = computeLipAnchoredOffset(
          fpAnchorX,
          fpAnchorY,
          curTilt,
          fpDir,
          width,
          height,
          geo.neckL,
          geo.neckR,
          geo.neckTop
        );

        poseRef.current = { dx: anchored.dx, dy: anchored.dy, tiltDeg: curTilt };
        tx.value = anchored.dx;
        ty.value = anchored.dy;
        tilt.value = curTilt;
        setLiveTiltDeg(curTilt);
        setLiveDrain(eased);

        if (p < 1) {
          rafId = requestAnimationFrame(tick);
        }
      };

      rafId = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(rafId);
    }

    // Phase 3: Return smoothly to resting slot (or selected lift)
    const startDx = poseRef.current.dx;
    const startDy = poseRef.current.dy;
    const startAngle = poseRef.current.tiltDeg;

    if (Math.abs(startDx) > 0.5 || Math.abs(startAngle) > 0.5) {
      const targetY = isSelected ? -22 : 0;
      const duration = 230;
      const startTime = Date.now();

      const tick = () => {
        const p = Math.min(1, (Date.now() - startTime) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        const curDx = startDx * (1 - eased);
        const curDy = startDy + (targetY - startDy) * eased;
        const curTilt = startAngle * (1 - eased);

        poseRef.current = { dx: curDx, dy: curDy, tiltDeg: curTilt };
        tx.value = curDx;
        ty.value = curDy;
        tilt.value = curTilt;
        setLiveTiltDeg(curTilt);
        setLiveDrain(0);

        if (p < 1) {
          rafId = requestAnimationFrame(tick);
        }
      };

      rafId = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(rafId);
    }

    // Normal selection lift / deselect drop
    const targetY = isSelected ? -22 : 0;
    poseRef.current = { dx: 0, dy: targetY, tiltDeg: 0 };
    tx.value = withTiming(0, { duration: 160, easing: Easing.out(Easing.cubic) });
    ty.value = withSpring(targetY, { damping: 14, stiffness: 200 });
    tilt.value = withTiming(0, { duration: 160 });
    rafId = requestAnimationFrame(() => {
      setLiveTiltDeg(0);
      setLiveDrain(0);
    });
    return () => cancelAnimationFrame(rafId);
  }, [
    hasFlyPour,
    fpDraining,
    fpAnchorX,
    fpAnchorY,
    fpDir,
    fpStartTilt,
    fpEndTilt,
    fpFlyMs,
    fpDrainMs,
    isSelected,
    width,
    height,
    geo.neckL,
    geo.neckR,
    geo.neckTop,
    tx,
    ty,
    tilt,
  ]);

  // 2) Smooth 60fps target bottle liquid fill
  useEffect(() => {
    if (!incomingPour) return;
    const duration = incomingPour.durationMs;
    const startTime = Date.now();
    let rafId = 0;

    const tick = () => {
      const p = Math.min(1, (Date.now() - startTime) / duration);
      const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      setLiveFill(eased);
      if (p < 1) rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      setLiveFill(0);
    };
  }, [incomingPour]);

  // 3) Bottle-closing celebration:
  //    - Aqua cap drops straight down onto the bottle neck
  //    - Gentle seal cushion on bottle
  //    - Radiant color-matched glow flashes bright around & inside bottle, then fades cleanly back to 0
  //    - Rising 4-point star sparkles & glowing droplets burst upward inside the bottle and fade out
  useEffect(() => {
    if (completed && !prevCompleted.current) {
      corkY.value = -30;
      corkOpacity.value = withTiming(1, { duration: 70 });
      corkY.value = withSpring(0, { damping: 14, stiffness: 220 });

      popScale.value = withDelay(
        95,
        withSequence(
          withTiming(1.045, { duration: 95, easing: Easing.out(Easing.quad) }),
          withSpring(1, { damping: 12, stiffness: 200 })
        )
      );

      glowBurst.value = 0;
      glowBurst.value = withDelay(
        95,
        withSequence(
          withTiming(1, { duration: 170, easing: Easing.out(Easing.quad) }),
          withDelay(280, withTiming(0, { duration: 620, easing: Easing.inOut(Easing.quad) }))
        )
      );

      sparkleT.value = 0;
      sparkleT.value = withDelay(
        95,
        withTiming(1, { duration: 1050, easing: Easing.out(Easing.cubic) })
      );
    } else if (!completed) {
      corkY.value = -30;
      corkOpacity.value = 0;
      glowBurst.value = 0;
      sparkleT.value = 0;
    }
    prevCompleted.current = completed;
  }, [completed, corkY, corkOpacity, popScale, glowBurst, sparkleT]);

  // Invalid tap shake
  useEffect(() => {
    if (shakeKey <= 0) return;
    shakeX.value = withSequence(
      withTiming(-7, { duration: 38 }),
      withTiming(7, { duration: 38 }),
      withTiming(-5, { duration: 38 }),
      withTiming(5, { duration: 38 }),
      withTiming(0, { duration: 38 })
    );
  }, [shakeKey, shakeX]);

  const bottleStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.value + shakeX.value },
      { translateY: ty.value },
      { rotate: `${tilt.value}deg` },
      { scale: popScale.value },
    ],
  }));

  const corkStyle = useAnimatedStyle(() => ({
    opacity: corkOpacity.value,
    transform: [{ translateY: corkY.value }],
  }));

  const glowOverlayStyle = useAnimatedStyle(() => ({
    opacity: glowBurst.value,
  }));

  const sparkleOverlayStyle = useAnimatedStyle(() => ({
    opacity: interpolate(sparkleT.value, [0, 0.14, 0.68, 1], [0, 1, 0.85, 0]),
    transform: [{ translateY: interpolate(sparkleT.value, [0, 1], [18, -28]) }],
  }));

  // --- EXACT GRAVITY-LEVELED LIQUID LAYERS ---
  const isSourceDraining = Boolean(flyPour?.isDraining);
  const staticCount =
    isSourceDraining && flyPour
      ? Math.max(0, tube.length - flyPour.count)
      : tube.length;

  const isTilted = Math.abs(liveTiltDeg) > 1.5;
  const cx = width / 2;
  const cy = height / 2;

  // Compute screen-Y of the bottle's lowest interior point and pouring lip at liveTiltDeg
  const rad = (liveTiltDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const screenY = (x: number, y: number) => cy + (x - cx) * sin + (y - cy) * cos;

  const vMax = Math.max(
    screenY(geo.bodyL, geo.liquidBottom),
    screenY(geo.bodyR, geo.liquidBottom),
    screenY(geo.bodyL, geo.liquidTop),
    screenY(geo.bodyR, geo.liquidTop)
  );
  const lipX = liveTiltDeg >= 0 ? geo.neckR : geo.neckL;
  const vLip = screenY(lipX, geo.neckTop);

  // Build ordered list of liquid segments with fractional unit amounts
  interface LiquidSegment {
    colorId: ColorId;
    units: number;
    isHidden: boolean;
    key: string;
    layerIdx: number;
  }

  const segments: LiquidSegment[] = [];
  for (let i = 0; i < staticCount; i++) {
    segments.push({
      colorId: tube[i],
      units: 1,
      isHidden: Boolean(hiddenSlots?.[i]),
      key: `${i}_${tube[i]}`,
      layerIdx: i,
    });
  }

  if (isSourceDraining && flyPour) {
    const remDrainUnits = flyPour.count * (1 - liveDrain);
    if (remDrainUnits > 0.01) {
      segments.push({
        colorId: flyPour.color,
        units: remDrainUnits,
        isHidden: false,
        key: `drain_${flyPour.color}`,
        layerIdx: staticCount,
      });
    }
  }

  if (incomingPour && liveFill > 0.005) {
    segments.push({
      colorId: incomingPour.color,
      units: incomingPour.addCount * liveFill,
      isHidden: false,
      key: `fill_${incomingPour.color}`,
      layerIdx: staticCount,
    });
  }

  const totalUnits = segments.reduce((sum, s) => sum + s.units, 0);

  // Determine total vertical pool height in counter-rotated (horizontal) coordinates:
  // - Upright (tilt = 0): exact unit height (totalUnits * layerH), bottom at geo.liquidBottom
  // - Tilted & pouring: top surface sits right at the pouring lip (vLip) while liquid remains,
  //   and drains cleanly to 0 when the bottle empties completely!
  const uprightPoolH = totalUnits * layerH;
  const lipPoolH = Math.max(0, vMax - vLip);
  const tiltBlend = Math.min(1, Math.abs(liveTiltDeg) / 52);
  const smoothBlend = tiltBlend * tiltBlend * (3 - 2 * tiltBlend);

  let effectivePoolH = uprightPoolH;
  if (isTilted && totalUnits > 0) {
    if (isSourceDraining && flyPour && staticCount === 0) {
      // Bottle emptying completely: stay at the lip at start, thin smoothly to empty at the end
      const drainScale = Math.max(0, 1 - liveDrain);
      effectivePoolH = lipPoolH * Math.pow(drainScale, 0.72);
    } else {
      // Blend smoothly from upright height to lip-level pool as the bottle tilts into pour angle
      const targetTiltedH = Math.max(6, lipPoolH);
      effectivePoolH = uprightPoolH + (targetTiltedH - uprightPoolH) * smoothBlend;
    }
  }

  const strokeColor = isDashedBonus
    ? 'rgba(148, 137, 196, 0.42)'
    : hintRole
    ? '#FACC15'
    : isSelected
    ? '#E879F9'
    : 'rgba(165, 158, 212, 0.72)';

  const renderBottomY = isTilted ? vMax + 4 : geo.liquidBottom;
  const unitHeight = totalUnits > 0 ? effectivePoolH / totalUnits : layerH;
  const extraW = isTilted ? height * 2 : 0;

  let cursorY = renderBottomY;
  const positionedSegments = segments.map((seg, idx) => {
    const segH = seg.units * unitHeight;
    const topY = cursorY - segH;
    cursorY = topY;
    return {
      ...seg,
      topY,
      segH,
      isTop: idx === segments.length - 1,
    };
  });

  const usedColors = Array.from(
    new Set(positionedSegments.filter((seg) => !seg.isHidden).map((seg) => seg.colorId))
  );

  return (
    <Pressable
      onPress={() => onPress(index)}
      disabled={disabled}
      style={[
        styles.pressable,
        {
          width: width + 8,
          height: height + 16,
          zIndex: flyPour ? 60 : isSelected ? 20 : 1,
        },
      ]}
    >
      <Animated.View style={bottleStyle}>
        {/* Color-matched glow burst when a bottle is sealed */}
        {completed && completedColor && (
          <Animated.View
            pointerEvents="none"
            style={[styles.glowLayer, glowOverlayStyle]}
          >
            <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
              <Path
                d={geo.outer}
                fill={completedColor.light}
                fillOpacity={0.28}
                stroke={completedColor.base}
                strokeWidth={18}
                strokeOpacity={0.38}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Path
                d={geo.outer}
                fill="none"
                stroke={completedColor.light}
                strokeWidth={8}
                strokeOpacity={0.75}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </Animated.View>
        )}

        {/* Aqua cap that drops onto a completed bottle */}
        {completed && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.corkSvgWrap,
              {
                left: geo.neckL - 5,
                top: geo.neckTop - 12,
              },
              corkStyle,
            ]}
          >
            <Svg width={geo.neckW + 10} height={22} viewBox={`0 0 ${geo.neckW + 10} 22`}>
              {/* Lower tapered plug seating inside bottle neck */}
              <Path
                d={`M 8 10 L ${geo.neckW + 2} 10 L ${geo.neckW} 20 L 10 20 Z`}
                fill="#0F766E"
                stroke="#134E4A"
                strokeWidth={1.1}
              />
              {/* Rounded glossy cap */}
              <Rect
                x={2}
                y={2}
                width={geo.neckW + 6}
                height={10}
                rx={5}
                fill="#5EEAD4"
                stroke="#0D9488"
                strokeWidth={1.3}
              />
              {/* Top bright highlight */}
              <Rect
                x={7}
                y={4}
                width={geo.neckW - 4}
                height={3}
                rx={1.5}
                fill="#CCFBF1"
                opacity={0.9}
              />
            </Svg>
          </Animated.View>
        )}

        {/* Rising sparkles inside a completed bottle */}
        {completed && (
          <Animated.View
            pointerEvents="none"
            style={[styles.sparkleLayer, sparkleOverlayStyle]}
          >
            <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
              {SPARKLE_STARS.map((s, idx) =>
                s.dot ? (
                  <Circle
                    key={idx}
                    cx={width * s.xFrac}
                    cy={height * s.yFrac}
                    r={s.r}
                    fill="#FFFFFF"
                    opacity={0.9}
                  />
                ) : (
                  <Path
                    key={idx}
                    d={starPath(width * s.xFrac, height * s.yFrac, s.r)}
                    fill={idx % 2 === 0 ? '#FFFFFF' : '#FEF9C3'}
                  />
                )
              )}
            </Svg>
          </Animated.View>
        )}

        <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
          <Defs>
            <ClipPath id={clipId}>
              <Path d={geo.inner} />
            </ClipPath>
            {usedColors.map((cid) => (
              <FinishGradient
                key={cid}
                prefix={clipId}
                finish={palette.finish}
                colorKey={cid}
                shade={palette.colors[cid]}
              />
            ))}
          </Defs>

          {!isDashedBonus && (
            <Path d={geo.inner} fill="rgba(255, 255, 255, 0.04)" />
          )}

          {/* Gravity-leveled horizontal liquid inside bottle clip path */}
          {!isDashedBonus && (
            <G clipPath={`url(#${clipId})`}>
              <G rotation={-liveTiltDeg} originX={cx} originY={cy}>
                {positionedSegments.map((seg) => {
                  const spec = palette.colors[seg.colorId];
                  const fillColor = seg.isHidden
                    ? '#0B2236'
                    : finishFill(clipId, palette.finish, seg.colorId, spec);
                  return (
                    <React.Fragment key={seg.key}>
                      <Rect
                        x={geo.bodyL - extraW / 2}
                        y={seg.topY}
                        width={geo.bodyW + extraW}
                        height={seg.segH + 1.5}
                        fill={fillColor}
                      />
                      {seg.isHidden && !isTilted && (
                        <>
                          <Rect
                            x={geo.bodyL}
                            y={seg.topY + seg.segH - 1}
                            width={geo.bodyW}
                            height={1.2}
                            fill="rgba(148, 137, 196, 0.25)"
                          />
                          <SvgText
                            x={cx}
                            y={seg.topY + seg.segH * 0.68}
                            fontSize={Math.max(13, Math.min(16, geo.bodyW * 0.38))}
                            fontFamily={FONTS.bold}
                            fill="#94A3B8"
                            textAnchor="middle"
                          >
                            ?
                          </SvgText>
                        </>
                      )}
                      {!seg.isHidden && !isTilted && (
                        <FinishOverlay
                          finish={palette.finish}
                          x={geo.bodyL}
                          y={seg.topY}
                          w={geo.bodyW}
                          h={seg.segH}
                          shade={spec}
                          seed={seg.layerIdx}
                        />
                      )}
                      {seg.isTop && !seg.isHidden && seg.segH > 1 && (
                        isTilted ? (
                          <Rect
                            x={geo.bodyL - extraW / 2}
                            y={seg.topY}
                            width={geo.bodyW + extraW}
                            height={2.6}
                            fill={spec.light}
                          />
                        ) : (
                          <Ellipse
                            cx={cx}
                            cy={seg.topY + 1.2}
                            rx={geo.bodyW / 2 - 1}
                            ry={3.1}
                            fill={spec.light}
                          />
                        )
                      )}
                    </React.Fragment>
                  );
                })}
              </G>
            </G>
          )}

          {/* Subtle glass highlight */}
          {!isDashedBonus && (
            <Rect
              x={geo.bodyL + 5}
              y={geo.liquidTop + 4}
              width={2.6}
              height={Math.max(18, liquidH - 18)}
              rx={1.3}
              fill="#FFFFFF"
              opacity={0.22}
            />
          )}

          {/* Bottle outline */}
          <Path
            d={geo.outer}
            fill="none"
            stroke={strokeColor}
            strokeWidth={isDashedBonus ? 1.8 : isSelected || hintRole ? 2.4 : 1.9}
            strokeDasharray={isDashedBonus ? '5 4' : undefined}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Narrow bottle lip rim */}
          <Rect
            x={geo.neckL - 3}
            y={geo.neckTop - 3}
            width={geo.neckW + 6}
            height={5}
            rx={2.5}
            fill={isDashedBonus ? 'none' : 'rgba(255, 255, 255, 0.12)'}
            stroke={strokeColor}
            strokeWidth={isDashedBonus ? 1.4 : 1.8}
            strokeDasharray={isDashedBonus ? '3 3' : undefined}
          />
        </Svg>
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  pressable: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  glowLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 4,
  },
  corkSvgWrap: {
    position: 'absolute',
    zIndex: 8,
  },
  sparkleLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 10,
  },
});
