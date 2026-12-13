/**
 * Liquid "finishes": each color set in the shop draws its liquid differently
 * (glitter, metallic, neon, marble...), not just with different colors.
 * Used by the in-game bottles and by the shop previews so both always match.
 */
import React from 'react';
import { Circle, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import type { LiquidFinish } from '../engine/catalog';

export interface Shade {
  base: string;
  light: string;
  dark: string;
}

export const FINISH_LABEL: Record<LiquidFinish, string> = {
  gloss: 'Classic',
  glitter: 'Glitter',
  metallic: 'Metallic',
  neon: 'Neon glow',
  pearl: 'Pearl',
  ombre: 'Ombre',
  marble: 'Marble swirl',
  bubbly: 'Fizzy',
  lava: 'Lava lamp',
};


const gradId = (prefix: string, finish: LiquidFinish, key: string) => `${prefix}_${finish}_${key}`;

/** Fill for a layer's main rectangle: a flat color or a gradient defined by FinishDefs */
export function finishFill(prefix: string, finish: LiquidFinish, key: string, shade: Shade): string {
  switch (finish) {
    case 'metallic':
    case 'neon':
    case 'pearl':
    case 'ombre':
      return `url(#${gradId(prefix, finish, key)})`;
    default:
      return shade.base;
  }
}

/** Gradient definitions for one color; place inside <Defs>. Renders nothing for flat finishes. */
export function FinishGradient({
  prefix,
  finish,
  colorKey,
  shade,
}: {
  prefix: string;
  finish: LiquidFinish;
  colorKey: string;
  shade: Shade;
}) {
  const id = gradId(prefix, finish, colorKey);
  switch (finish) {
    case 'metallic':
      return (
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={shade.dark} />
          <Stop offset="0.22" stopColor={shade.light} />
          <Stop offset="0.4" stopColor={shade.base} />
          <Stop offset="0.62" stopColor={shade.dark} />
          <Stop offset="0.82" stopColor={shade.light} />
          <Stop offset="1" stopColor={shade.dark} />
        </LinearGradient>
      );
    case 'neon':
      return (
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={shade.dark} />
          <Stop offset="0.35" stopColor={shade.base} />
          <Stop offset="0.5" stopColor={shade.light} />
          <Stop offset="0.65" stopColor={shade.base} />
          <Stop offset="1" stopColor={shade.dark} />
        </LinearGradient>
      );
    case 'pearl':
      return (
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={shade.light} />
          <Stop offset="0.3" stopColor={shade.base} />
          <Stop offset="0.5" stopColor="#FCE7F3" stopOpacity={0.9} />
          <Stop offset="0.7" stopColor={shade.base} />
          <Stop offset="1" stopColor="#CFFAFE" />
        </LinearGradient>
      );
    case 'ombre':
      return (
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade.light} />
          <Stop offset="1" stopColor={shade.dark} />
        </LinearGradient>
      );
    default:
      return null;
  }
}

const GLITTER = [
  { x: 0.14, y: 0.24, r: 1.2 },
  { x: 0.36, y: 0.62, r: 1.0 },
  { x: 0.58, y: 0.2, r: 1.4 },
  { x: 0.8, y: 0.5, r: 0.9 },
  { x: 0.26, y: 0.86, r: 1.1 },
  { x: 0.7, y: 0.8, r: 1.3 },
  { x: 0.48, y: 0.42, r: 0.8 },
  { x: 0.9, y: 0.18, r: 0.9 },
];

const BUBBLES = [
  { x: 0.22, y: 0.7, r: 2.6 },
  { x: 0.62, y: 0.3, r: 1.8 },
  { x: 0.78, y: 0.72, r: 2.2 },
  { x: 0.4, y: 0.28, r: 1.3 },
  { x: 0.5, y: 0.8, r: 1.1 },
];

function star(cx: number, cy: number, r: number): string {
  const i = r * 0.28;
  return `M ${cx} ${cy - r} L ${cx + i} ${cy - i} L ${cx + r} ${cy} L ${cx + i} ${cy + i} L ${cx} ${cy + r} L ${cx - i} ${cy + i} L ${cx - r} ${cy} L ${cx - i} ${cy - i} Z`;
}

/** Decoration drawn on top of a layer's fill (flecks, bubbles, swirls...). */
export function FinishOverlay({
  finish,
  x,
  y,
  w,
  h,
  shade,
  seed,
}: {
  finish: LiquidFinish;
  x: number;
  y: number;
  w: number;
  h: number;
  shade: Shade;
  seed: number;
}) {
  if (h < 6) return null;
  const shift = (v: number) => (v + seed * 0.23) % 1;

  switch (finish) {
    case 'gloss':
      return (
        <>
          <Circle cx={x + w * shift(0.28)} cy={y + h * 0.56} r={1.6} fill="#FFFFFF" opacity={0.42} />
          <Circle cx={x + w * 0.68} cy={y + h * 0.34} r={1.1} fill="#FFFFFF" opacity={0.35} />
        </>
      );
    case 'glitter':
      return (
        <>
          {GLITTER.map((g, i) => (
            <Circle
              key={i}
              cx={x + w * shift(g.x)}
              cy={y + h * g.y}
              r={g.r}
              fill={i % 3 === 0 ? '#FFFFFF' : i % 3 === 1 ? shade.light : '#FDE68A'}
              opacity={0.9}
            />
          ))}
          <Path d={star(x + w * shift(0.66), y + h * 0.36, Math.min(4, h * 0.22))} fill="#FFFFFF" opacity={0.95} />
        </>
      );
    case 'metallic':
      return <Rect x={x} y={y} width={w} height={Math.min(2, h)} fill="#FFFFFF" opacity={0.35} />;
    case 'neon':
      return (
        <>
          <Rect x={x + w * 0.47} y={y} width={w * 0.06} height={h} fill="#FFFFFF" opacity={0.45} />
          <Rect x={x} y={y + h - 1} width={w} height={1} fill={shade.light} opacity={0.6} />
        </>
      );
    case 'pearl':
      return (
        <>
          <Ellipse cx={x + w * shift(0.35)} cy={y + h * 0.4} rx={w * 0.16} ry={h * 0.18} fill="#FFFFFF" opacity={0.3} />
          <Circle cx={x + w * shift(0.7)} cy={y + h * 0.7} r={1.4} fill="#FFFFFF" opacity={0.7} />
        </>
      );
    case 'ombre':
      return <Circle cx={x + w * shift(0.3)} cy={y + h * 0.3} r={1.2} fill="#FFFFFF" opacity={0.4} />;
    case 'marble': {
      const a = y + h * 0.35;
      const b = y + h * 0.7;
      return (
        <>
          <Path
            d={`M ${x} ${a} C ${x + w * 0.3} ${a - h * 0.3} ${x + w * 0.6} ${a + h * 0.3} ${x + w} ${a - h * 0.05}`}
            stroke={shade.light}
            strokeWidth={2}
            fill="none"
            opacity={0.75}
          />
          <Path
            d={`M ${x} ${b} C ${x + w * 0.35} ${b + h * 0.2} ${x + w * 0.65} ${b - h * 0.25} ${x + w} ${b + h * 0.05}`}
            stroke={shade.dark}
            strokeWidth={1.5}
            fill="none"
            opacity={0.55}
          />
        </>
      );
    }
    case 'bubbly':
      return (
        <>
          {BUBBLES.map((b, i) => (
            <Circle
              key={i}
              cx={x + w * shift(b.x)}
              cy={y + h * b.y}
              r={b.r}
              fill="rgba(255,255,255,0.12)"
              stroke="#FFFFFF"
              strokeWidth={0.8}
              opacity={0.75}
            />
          ))}
        </>
      );
    case 'lava':
      return (
        <>
          <Ellipse cx={x + w * shift(0.32)} cy={y + h * 0.55} rx={w * 0.2} ry={h * 0.26} fill={shade.light} opacity={0.75} />
          <Ellipse cx={x + w * shift(0.72)} cy={y + h * 0.3} rx={w * 0.12} ry={h * 0.16} fill={shade.light} opacity={0.6} />
          <Ellipse cx={x + w * shift(0.6)} cy={y + h * 0.8} rx={w * 0.1} ry={h * 0.1} fill={shade.dark} opacity={0.45} />
        </>
      );
    default:
      return null;
  }
}
