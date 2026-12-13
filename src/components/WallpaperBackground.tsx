import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { ImageBackground, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { WallpaperDecor, WallpaperItem } from '../engine/catalog';

interface WallpaperBackgroundProps {
  wallpaper: WallpaperItem;
  children?: React.ReactNode;
  /** Shop card: fill a wide box, framing the most interesting part of the scene */
  thumbnail?: boolean;
}

// Which part of the tall (400x800) scene to keep when it is shown in a wide card
const THUMB_FOCUS: Record<WallpaperDecor, 'xMidYMin' | 'xMidYMid' | 'xMidYMax'> = {
  blobs: 'xMidYMax',
  stars: 'xMidYMid',
  bokeh: 'xMidYMid',
  vortex: 'xMidYMid',
  image: 'xMidYMid',
  reef: 'xMidYMax',
  seabed: 'xMidYMax',
  aurora: 'xMidYMin',
  moonsea: 'xMidYMin',
  glow: 'xMidYMin',
  rain: 'xMidYMax',
};

export const WallpaperBackground: React.FC<WallpaperBackgroundProps> = ({
  wallpaper,
  children,
  thumbnail,
}) => {
  if (wallpaper.decor === 'image' && wallpaper.image) {
    return (
      <ImageBackground
        source={wallpaper.image}
        resizeMode="cover"
        style={[styles.fill, { backgroundColor: wallpaper.bgGradient[0] }]}
      >
        <View style={styles.imageScrim}>{children}</View>
      </ImageBackground>
    );
  }

  return (
    <LinearGradient colors={wallpaper.bgGradient} style={styles.fill}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%" viewBox="0 0 400 800" preserveAspectRatio={`${thumbnail ? THUMB_FOCUS[wallpaper.decor] : 'xMidYMid'} slice`}>
          {wallpaper.decor === 'blobs' && (
            <>
              {/* Layered waves along the bottom */}
              <Path
                d="M 0 620 C 70 590 130 650 200 620 C 270 590 330 650 400 620 L 400 800 L 0 800 Z"
                fill={wallpaper.blobColor}
                opacity={0.35}
              />
              <Path
                d="M 0 690 C 80 660 140 715 210 690 C 280 665 340 715 400 690 L 400 800 L 0 800 Z"
                fill={wallpaper.blobColor}
                opacity={0.5}
              />
              {/* Light rays from the surface */}
              <Path d="M 120 0 L 170 0 L 110 420 L 80 420 Z" fill="#7DD3FC" opacity={0.04} />
              <Path d="M 250 0 L 290 0 L 270 360 L 240 360 Z" fill="#7DD3FC" opacity={0.035} />
              {/* Drifting bubbles */}
              {[
                [46, 180, 7], [70, 250, 4], [352, 140, 9], [330, 210, 5],
                [60, 520, 6], [345, 470, 7], [325, 540, 3.5],
              ].map(([cx, cy, r], i) => (
                <Circle
                  key={i}
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill="#FFFFFF"
                  fillOpacity={0.05}
                  stroke="#A5F3FC"
                  strokeOpacity={0.25}
                  strokeWidth={1.2}
                />
              ))}
            </>
          )}

          {wallpaper.decor === 'stars' && (
            <>
              {[
                [48, 92, 1.8], [142, 65, 1.3], [260, 110, 2.1], [345, 80, 1.5],
                [85, 220, 1.4], [310, 240, 2.0], [52, 410, 1.6], [358, 430, 1.8],
                [120, 560, 1.3], [290, 610, 2.0], [66, 700, 1.7], [330, 740, 1.5],
                [210, 180, 1.2], [190, 670, 1.5],
              ].map(([cx, cy, r], i) => (
                <Circle key={i} cx={cx} cy={cy} r={r} fill="#E0F2FE" opacity={0.75} />
              ))}
            </>
          )}

          {wallpaper.decor === 'bokeh' && (
            <>
              <Circle cx={75} cy={170} r={68} fill="none" stroke="#38BDF8" strokeWidth={3} opacity={0.22} />
              <Circle cx={320} cy={220} r={86} fill="#0EA5E9" opacity={0.12} />
              <Circle cx={110} cy={580} r={92} fill="none" stroke="#2DD4BF" strokeWidth={3} opacity={0.2} />
              <Circle cx={310} cy={650} r={74} fill="#14B8A6" opacity={0.14} />
              <Circle cx={200} cy={400} r={34} fill="none" stroke="#A5F3FC" strokeWidth={2} opacity={0.18} />
            </>
          )}

          {wallpaper.decor === 'reef' && (
            <>
              {/* Branching corals along the floor */}
              <Path d="M 40 800 L 40 690 M 40 720 L 18 680 M 40 705 L 66 660 M 66 660 L 60 630 M 66 660 L 88 640" stroke={wallpaper.blobColor} strokeWidth={9} strokeLinecap="round" opacity={0.45} />
              <Path d="M 330 800 L 330 700 M 330 735 L 300 690 M 330 715 L 362 668 M 300 690 L 292 660" stroke="#F59E0B" strokeWidth={8} strokeLinecap="round" opacity={0.4} />
              <Ellipse cx={200} cy={790} rx={90} ry={34} fill="#A855F7" opacity={0.22} />
              <Ellipse cx={120} cy={800} rx={70} ry={24} fill={wallpaper.blobColor} opacity={0.25} />
              <Ellipse cx={270} cy={805} rx={80} ry={26} fill="#2DD4BF" opacity={0.2} />
              {/* Small fish */}
              <Path d="M 280 240 q 18 -12 36 0 q -18 12 -36 0 Z M 316 240 l 10 -7 l 0 14 Z" fill="#FDE68A" opacity={0.35} />
              <Path d="M 90 380 q 14 -9 28 0 q -14 9 -28 0 Z M 90 380 l -8 -6 l 0 12 Z" fill="#FDBA74" opacity={0.3} />
              {[[60, 180, 5], [340, 330, 6], [210, 520, 4]].map(([cx, cy, r], i) => (
                <Circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke="#A5F3FC" strokeOpacity={0.3} strokeWidth={1.2} />
              ))}
            </>
          )}

          {wallpaper.decor === 'seabed' && (
            <>
              <Path d="M 0 700 C 90 660 170 720 260 690 C 320 670 370 690 400 680 L 400 800 L 0 800 Z" fill={wallpaper.blobColor} opacity={0.4} />
              <Path d="M 0 740 C 100 715 200 760 300 735 C 350 722 380 730 400 728 L 400 800 L 0 800 Z" fill={wallpaper.blobColor} opacity={0.55} />
              {/* Kelp */}
              <Path d="M 60 720 C 40 640 80 600 56 520 C 40 460 70 420 60 380" stroke="#22C55E" strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.35} />
              <Path d="M 345 700 C 365 630 330 590 352 520 C 365 470 340 440 350 400" stroke="#16A34A" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.32} />
              {/* Shell and starfish */}
              <Path d="M 180 745 l 6 -14 l 6 14 l 14 2 l -11 8 l 4 14 l -13 -8 l -13 8 l 4 -14 l -11 -8 Z" fill="#FB923C" opacity={0.5} />
              <Path d="M 250 752 q 12 -22 24 0 Z" fill="#FBCFE8" opacity={0.45} />
              <Path d="M 140 0 L 180 0 L 120 380 L 95 380 Z" fill="#BAE6FD" opacity={0.05} />
            </>
          )}

          {wallpaper.decor === 'aurora' && (
            <>
              <Path d="M -20 180 C 80 100 160 220 260 140 C 320 95 370 130 420 100 L 420 200 C 360 230 320 200 260 240 C 160 300 80 200 -20 270 Z" fill={wallpaper.blobColor} opacity={0.22} />
              <Path d="M -20 230 C 90 170 170 280 280 210 C 340 175 380 200 420 180 L 420 240 C 370 260 330 240 280 270 C 170 330 90 250 -20 300 Z" fill="#22D3EE" opacity={0.16} />
              <Path d="M -20 130 C 100 80 200 160 300 110 C 350 85 390 100 420 90 L 420 130 C 380 140 340 130 300 150 C 200 200 100 120 -20 180 Z" fill="#A78BFA" opacity={0.14} />
              {[[40, 60, 1.4], [120, 40, 1.1], [220, 70, 1.6], [330, 50, 1.2], [370, 300, 1.1], [30, 330, 1.3]].map(([cx, cy, r], i) => (
                <Circle key={i} cx={cx} cy={cy} r={r} fill="#E0F2FE" opacity={0.8} />
              ))}
              <Path d="M 0 640 C 100 620 300 660 400 640 L 400 800 L 0 800 Z" fill="#0B3B5C" opacity={0.55} />
              <Path d="M 70 640 l 40 -20 l 50 20 Z M 250 645 l 30 -14 l 40 14 Z" fill="#E0F2FE" opacity={0.25} />
            </>
          )}

          {wallpaper.decor === 'moonsea' && (
            <>
              <Defs>
                <RadialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
                  <Stop offset="0" stopColor={wallpaper.blobColor} stopOpacity={0.35} />
                  <Stop offset="1" stopColor={wallpaper.blobColor} stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Circle cx={290} cy={150} r={110} fill="url(#moonGlow)" />
              <Circle cx={290} cy={150} r={38} fill={wallpaper.blobColor} opacity={0.85} />
              <Path d="M 0 520 C 100 505 300 535 400 520 L 400 800 L 0 800 Z" fill="#0A1E3F" opacity={0.75} />
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <Rect key={i} x={290 - 30 + i * 4} y={540 + i * 26} width={60 - i * 8} height={3} rx={1.5} fill={wallpaper.blobColor} opacity={0.35 - i * 0.04} />
              ))}
              {[[40, 80, 1.3], [140, 60, 1.1], [60, 220, 1.5], [180, 180, 1.0], [370, 300, 1.2]].map(([cx, cy, r], i) => (
                <Circle key={i} cx={cx} cy={cy} r={r} fill="#FFFFFF" opacity={0.7} />
              ))}
            </>
          )}

          {wallpaper.decor === 'glow' && (
            <>
              {[
                [50, 150, 3], [90, 260, 2], [330, 120, 2.5], [300, 300, 3.5], [60, 470, 2.5],
                [200, 380, 2], [350, 520, 3], [140, 610, 2.2], [260, 690, 3], [30, 720, 2],
                [180, 120, 1.6], [240, 230, 1.8], [110, 380, 1.5], [310, 420, 1.6],
              ].map(([cx, cy, r], i) => (
                <React.Fragment key={i}>
                  <Circle cx={cx} cy={cy} r={r * 4} fill={i % 3 ? wallpaper.blobColor : '#A3E635'} opacity={0.08} />
                  <Circle cx={cx} cy={cy} r={r} fill={i % 3 ? '#A5F3FC' : '#D9F99D'} opacity={0.85} />
                </React.Fragment>
              ))}
              {/* Jellyfish */}
              <Path d="M 290 200 q 25 -40 50 0 Z M 296 200 q -3 20 4 36 M 310 200 q 3 22 -2 40 M 325 200 q -2 20 5 34" stroke="#F0ABFC" strokeWidth={2} fill="#F0ABFC" fillOpacity={0.2} opacity={0.55} />
              <Path d="M 70 540 q 18 -30 36 0 Z M 76 540 q -2 14 3 26 M 88 540 q 2 16 -2 28 M 99 540 q -2 14 4 24" stroke="#67E8F9" strokeWidth={1.6} fill="#67E8F9" fillOpacity={0.2} opacity={0.5} />
            </>
          )}

          {wallpaper.decor === 'rain' && (
            <>
              {Array.from({ length: 26 }).map((_, i) => {
                const x = (i * 53) % 400;
                const y = (i * 97) % 520;
                return (
                  <Path key={i} d={`M ${x} ${y} l -6 22`} stroke={wallpaper.blobColor} strokeWidth={1.4} strokeLinecap="round" opacity={0.3} />
                );
              })}
              <Path d="M 0 600 C 100 590 300 610 400 600 L 400 800 L 0 800 Z" fill="#0B2A3D" opacity={0.6} />
              {[[80, 650, 26], [240, 700, 34], [340, 640, 18], [150, 750, 22]].map(([cx, cy, r], i) => (
                <React.Fragment key={i}>
                  <Ellipse cx={cx} cy={cy} rx={r} ry={r * 0.3} fill="none" stroke={wallpaper.blobColor} strokeWidth={1.4} opacity={0.35} />
                  <Ellipse cx={cx} cy={cy} rx={r * 0.5} ry={r * 0.15} fill="none" stroke={wallpaper.blobColor} strokeWidth={1.2} opacity={0.45} />
                </React.Fragment>
              ))}
            </>
          )}

          {wallpaper.decor === 'vortex' && (
            <>
              <Circle cx={200} cy={400} r={240} fill="none" stroke="#0D9488" strokeWidth={28} opacity={0.18} />
              <Circle cx={200} cy={400} r={160} fill="none" stroke="#14B8A6" strokeWidth={22} opacity={0.16} />
              <Circle cx={200} cy={400} r={90} fill="none" stroke="#2DD4BF" strokeWidth={16} opacity={0.15} />
            </>
          )}
        </Svg>
      </View>
      {children}
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  imageScrim: {
    flex: 1,
    backgroundColor: 'rgba(4, 18, 31, 0.25)',
  },
});
