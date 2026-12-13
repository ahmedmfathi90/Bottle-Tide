import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { PaletteItem } from '../engine/catalog';
import { ColorId } from '../engine/types';

export interface PourStreamProps {
  mouthX: number;
  mouthY: number;
  targetCenterX: number;
  /** Starting liquid surface Y (or bottle bottom if empty) */
  targetBottomSurfaceY: number;
  /** Ending liquid surface Y after filling */
  targetEndSurfaceY: number;
  durationMs: number;
  color: ColorId;
  palette: PaletteItem;
  visible: boolean;
}

/**
 * Crisp vertical liquid stream pouring directly from the tilted bottle's lower lip
 * straight down into the target bottle's rising liquid surface.
 */
export const PourStreamOverlay: React.FC<PourStreamProps> = ({
  mouthX,
  mouthY,
  targetCenterX,
  targetBottomSurfaceY,
  targetEndSurfaceY,
  durationMs,
  color,
  palette,
  visible,
}) => {
  const [dropFrac, setDropFrac] = useState(0);
  const [riseFrac, setRiseFrac] = useState(0);

  useEffect(() => {
    if (!visible) return;

    const start = Date.now();
    const dropDur = 60;
    let rafId = 0;

    const tick = () => {
      const elapsed = Date.now() - start;
      const dp = Math.min(1, elapsed / dropDur);
      const rp = Math.min(1, elapsed / Math.max(120, durationMs));
      const easedRise = rp < 0.5 ? 2 * rp * rp : 1 - Math.pow(-2 * rp + 2, 2) / 2;

      setDropFrac(1 - Math.pow(1 - dp, 2));
      setRiseFrac(easedRise);

      if (rp < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      setDropFrac(0);
      setRiseFrac(0);
    };
  }, [visible, durationMs]);

  if (!visible) return null;

  const spec = palette.colors[color];
  const currentSurfaceY =
    targetBottomSurfaceY + (targetEndSurfaceY - targetBottomSurfaceY) * riseFrac;
  const currentEndY = mouthY + (currentSurfaceY - mouthY) * dropFrac;

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 45 }]}>
      <Svg width="100%" height="100%">
        <Line
          x1={mouthX}
          y1={mouthY}
          x2={targetCenterX}
          y2={currentEndY}
          stroke={spec.base}
          strokeWidth={5}
          strokeLinecap="round"
        />
        <Line
          x1={mouthX - 0.9}
          y1={mouthY}
          x2={targetCenterX - 0.9}
          y2={currentEndY}
          stroke={spec.light}
          strokeWidth={1.5}
          strokeLinecap="round"
          opacity={0.7}
        />
      </Svg>
    </View>
  );
};
