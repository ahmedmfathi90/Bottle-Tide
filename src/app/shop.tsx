import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';
import { buildBottlePaths } from '../components/BottleView';
import {
  FINISH_LABEL,
  FinishGradient,
  FinishOverlay,
  finishFill,
  Shade,
} from '../components/liquidFinish';
import { CoinBankBar } from '../components/CoinBankBar';
import { WallpaperBackground } from '../components/WallpaperBackground';
import { useApp } from '../context/AppContext';
import {
  FLASK_CATALOG,
  FlaskItem,
  mixHex,
  PALETTE_CATALOG,
  PaletteItem,
  WALLPAPER_CATALOG,
  WallpaperItem,
} from '../engine/catalog';
import { FONTS } from '../theme/fonts';
import { UI } from '../theme/ui';
import { triggerInvalidHaptic, triggerSelectionHaptic } from '../utils/haptics';
import { playGlassTapSound } from '../utils/sound';

type ShopTab = 'palettes' | 'flask' | 'wallpaper';

const TABS: { id: ShopTab; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'palettes', label: 'Colors', icon: 'color-palette' },
  { id: 'flask', label: 'Bottles', icon: 'flask' },
  { id: 'wallpaper', label: 'Scenes', icon: 'image' },
];

// ---------------------------------------------------------------------------
// Previews
// ---------------------------------------------------------------------------

const FLASK_W = 42;
const FLASK_H = 104;

function shadeFor(item: PaletteItem, hex: string): Shade {
  const match = Object.values(item.colors).find((c) => c.base.toLowerCase() === hex.toLowerCase());
  return match ?? { base: hex, light: mixHex(hex, 255, 0.35), dark: mixHex(hex, 0, 0.28) };
}

/** A small bottle drawn with the color set's real liquid finish (same renderer as the game) */
function FinishBottle({ item, hexes, seed }: { item: PaletteItem; hexes: string[]; seed: number }) {
  const prefix = `shop_${item.id}_${seed}`;
  const geo = buildBottlePaths(FLASK_W, FLASK_H, 'classic');
  const layerH = (geo.liquidBottom - geo.liquidTop) / 4;
  const shades = hexes.map((h) => shadeFor(item, h));

  return (
    <Svg width={FLASK_W} height={FLASK_H} viewBox={`0 0 ${FLASK_W} ${FLASK_H}`}>
      <Defs>
        <ClipPath id={`${prefix}_clip`}>
          <Path d={geo.inner} />
        </ClipPath>
        {shades.map((sh, i) => (
          <FinishGradient key={i} prefix={prefix} finish={item.finish} colorKey={String(i)} shade={sh} />
        ))}
      </Defs>
      <G clipPath={`url(#${prefix}_clip)`}>
        {shades.map((sh, i) => {
          const y = geo.liquidBottom - layerH * (i + 1);
          return (
            <React.Fragment key={i}>
              <Rect
                x={geo.bodyL}
                y={y}
                width={geo.bodyW}
                height={layerH + 1}
                fill={finishFill(prefix, item.finish, String(i), sh)}
              />
              <FinishOverlay finish={item.finish} x={geo.bodyL} y={y} w={geo.bodyW} h={layerH} shade={sh} seed={i + seed} />
            </React.Fragment>
          );
        })}
      </G>
      <Path
        d={geo.outer}
        fill="none"
        stroke={UI.textSoft}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function PalettePreview({ item }: { item: PaletteItem }) {
  const [c0, c1, c2, c3] = item.preview;
  return (
    <View style={styles.previewBox}>
      <View style={styles.miniBottlesRow}>
        <FinishBottle item={item} hexes={[c0, c1, c2]} seed={0} />
        <FinishBottle item={item} hexes={[c3, c2, c0]} seed={1} />
      </View>
    </View>
  );
}


function FlaskPreview({ item }: { item: FlaskItem }) {
  const paths = buildBottlePaths(FLASK_W, FLASK_H, item.id);
  return (
    <View style={styles.previewBox}>
      <View style={styles.miniBottlesRow}>
        {[0, 1].map((n) => (
          <Svg key={n} width={FLASK_W} height={FLASK_H} viewBox={`0 0 ${FLASK_W} ${FLASK_H}`}>
            <Path
              d={paths.outer}
              fill="rgba(255,255,255,0.06)"
              stroke={UI.textSoft}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        ))}
      </View>
    </View>
  );
}

function ScenePreview({ item }: { item: WallpaperItem }) {
  return (
    <View style={styles.sceneFull}>
      <WallpaperBackground wallpaper={item} thumbnail />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Card + grid
// ---------------------------------------------------------------------------

interface CardProps {
  tag?: string;
  name: string;
  price: number;
  owned: boolean;
  equipped: boolean;
  affordable: boolean;
  preview: React.ReactNode;
  onPress: () => void;
}

function ShopCard({ tag, name, price, owned, equipped, affordable, preview, onPress }: CardProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        owned && styles.cardOwned,
        equipped && styles.cardEquipped,
        { transform: [{ scale: pressed ? 0.97 : 1 }] },
      ]}
    >
      {preview}
      <Text style={styles.itemName} numberOfLines={1}>
        {name}
      </Text>
      {tag && (
        <View style={styles.tagChip}>
          <Text style={styles.tagText}>{tag}</Text>
        </View>
      )}

      {!owned && (
        <View style={[styles.priceBar, !affordable && styles.priceBarLocked]}>
          <Text style={styles.priceText}>{price}</Text>
          <View style={styles.smallCoin}>
            <Ionicons name="water" size={11} color={UI.coinDeep} />
          </View>
        </View>
      )}

      {owned && !equipped && <Text style={styles.useHint}>Tap to use</Text>}

      {equipped && (
        <View style={styles.checkBadge}>
          <Ionicons name="checkmark" size={16} color="#042F2E" />
        </View>
      )}
    </Pressable>
  );
}

interface Entry {
  id: string;
  tag?: string;
  name: string;
  price: number;
  owned: boolean;
  equipped: boolean;
  preview: React.ReactNode;
  onPress: () => void;
}

function ShopSections({ entries, coins }: { entries: Entry[]; coins: number }) {
  const forSale = entries.filter((e) => !e.owned).sort((a, b) => a.price - b.price);
  const owned = entries.filter((e) => e.owned);

  const renderGrid = (list: Entry[]) => (
    <View style={styles.grid}>
      {list.map((e) => (
        <ShopCard
          key={e.id}
          tag={e.tag}
          name={e.name}
          price={e.price}
          owned={e.owned}
          equipped={e.equipped}
          affordable={coins >= e.price}
          preview={e.preview}
          onPress={e.onPress}
        />
      ))}
    </View>
  );

  return (
    <>
      {forSale.length > 0 ? (
        renderGrid(forSale)
      ) : (
        <View style={styles.allOwned}>
          <Ionicons name="trophy" size={22} color={UI.coin} />
          <Text style={styles.allOwnedText}>You own everything here!</Text>
        </View>
      )}

      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>Owned · {owned.length}</Text>
        <View style={styles.dividerLine} />
      </View>

      {renderGrid(owned)}
    </>
  );
}

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

export default function ShopScreen() {
  const {
    state,
    wallpaper,
    buyOrEquipPalette,
    buyOrEquipFlask,
    buyOrEquipWallpaper,
  } = useApp();

  const [tab, setTab] = useState<ShopTab>('palettes');
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 1800);
    return () => clearTimeout(id);
  }, [notice]);

  const entries = useMemo<Entry[]>(() => {
    const press = (name: string, price: number, owned: boolean, buyOrEquip: () => boolean) => () => {
      if (buyOrEquip()) {
        triggerSelectionHaptic(state.hapticsEnabled);
        playGlassTapSound(state.soundEnabled);
        setNotice(owned ? `${name} equipped` : `${name} unlocked!`);
      } else {
        triggerInvalidHaptic(state.hapticsEnabled);
        setNotice(`You need ${price - state.coins} more coins`);
      }
    };

    if (tab === 'palettes') {
      return PALETTE_CATALOG.map((item) => {
        const owned = state.ownedPalettes.includes(item.id);
        return {
          id: item.id,
          tag: FINISH_LABEL[item.finish],
          name: item.name,
          price: item.price,
          owned,
          equipped: state.equippedPalette === item.id,
          preview: <PalettePreview item={item} />,
          onPress: press(item.name, item.price, owned, () => buyOrEquipPalette(item.id, item.price)),
        };
      });
    }
    if (tab === 'flask') {
      return FLASK_CATALOG.map((item) => {
        const owned = state.ownedFlasks.includes(item.id);
        return {
          id: item.id,
          name: item.name,
          price: item.price,
          owned,
          equipped: state.equippedFlask === item.id,
          preview: <FlaskPreview item={item} />,
          onPress: press(item.name, item.price, owned, () => buyOrEquipFlask(item.id, item.price)),
        };
      });
    }
    return WALLPAPER_CATALOG.map((item) => {
      const owned = state.ownedWallpapers.includes(item.id);
      return {
        id: item.id,
        name: item.name,
        price: item.price,
        owned,
        equipped: state.equippedWallpaper === item.id,
        preview: <ScenePreview item={item} />,
        onPress: press(item.name, item.price, owned, () => buyOrEquipWallpaper(item.id, item.price)),
      };
    });
  }, [tab, state, buyOrEquipPalette, buyOrEquipFlask, buyOrEquipWallpaper]);

  return (
    <WallpaperBackground wallpaper={wallpaper}>
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.dismissTo('/') : router.replace('/'))}
            style={({ pressed }) => [styles.backCircle, { opacity: pressed ? 0.75 : 1 }]}
          >
            <Ionicons name="return-up-back" size={21} color="#FFFFFF" />
          </Pressable>

          <Text style={styles.title}>Shop</Text>

          <View style={styles.coinsPill}>
            <View style={styles.coinCircle}>
              <Ionicons name="water" size={13} color={UI.coinDeep} />
            </View>
            <Text style={styles.coinsText}>{state.coins}</Text>
          </View>
        </View>

        {/* Category tabs: the selected one grows */}
        <View style={styles.tabsBar}>
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <Pressable
                key={t.id}
                onPress={() => setTab(t.id)}
                style={[styles.tabBtn, active && styles.tabBtnActive]}
              >
                <Ionicons
                  name={t.icon}
                  size={active ? 28 : 20}
                  color={active ? UI.accentBright : UI.textMuted}
                />
                <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{t.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {notice && (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>{notice}</Text>
          </View>
        )}

        <ScrollView
          key={tab}
          contentContainerStyle={styles.gridContent}
          showsVerticalScrollIndicator={false}
        >
          <ShopSections entries={entries} coins={state.coins} />
        </ScrollView>

        {/* Coin bank: fills over time, collect any time, or watch an ad to fill it */}
        <CoinBankBar onNotice={setNotice} />
      </SafeAreaView>
    </WallpaperBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 14,
  },
  backCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: UI.surface,
    borderWidth: 2,
    borderColor: UI.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: UI.text,
    fontSize: 24,
    fontFamily: FONTS.bold,
  },
  coinsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: UI.surface,
    borderWidth: 1.5,
    borderColor: UI.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  coinCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: UI.coin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinsText: {
    color: UI.textSoft,
    fontSize: 15,
    fontFamily: FONTS.bold,
  },
  tabsBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginHorizontal: 18,
    backgroundColor: UI.surface,
    borderRadius: 18,
    padding: 4,
    gap: 4,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: UI.borderSoft,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 14,
    alignItems: 'center',
    gap: 2,
  },
  tabBtnActive: {
    flex: 1.6,
    paddingVertical: 10,
    backgroundColor: UI.surfaceRaised,
    borderWidth: 1.5,
    borderColor: UI.accent,
  },
  tabLabel: {
    color: UI.textMuted,
    fontSize: 11,
    fontFamily: FONTS.semiBold,
  },
  tabLabelActive: {
    color: UI.text,
    fontSize: 14,
    fontFamily: FONTS.bold,
  },
  notice: {
    alignSelf: 'center',
    backgroundColor: UI.surfaceSolid,
    borderColor: UI.border,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 6,
    marginTop: -4,
    marginBottom: 10,
  },
  noticeText: {
    color: UI.text,
    fontSize: 13,
    fontFamily: FONTS.semiBold,
  },
  gridContent: {
    paddingHorizontal: 18,
    paddingBottom: 20,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  card: {
    width: '48%',
    backgroundColor: UI.surface,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: UI.borderSoft,
    overflow: 'hidden',
  },
  cardOwned: {
    borderColor: UI.border,
    paddingBottom: 4,
  },
  cardEquipped: {
    borderColor: UI.accent,
    borderWidth: 2.5,
    backgroundColor: UI.surfaceRaised,
  },
  previewBox: {
    height: 128,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
  },
  miniBottlesRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  sceneFull: {
    height: 128,
    width: '100%',
    overflow: 'hidden',
  },
  tagChip: {
    alignSelf: 'center',
    backgroundColor: 'rgba(45, 212, 191, 0.16)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 1,
    marginTop: -4,
    marginBottom: 6,
  },
  tagText: {
    color: UI.accentBright,
    fontSize: 10,
    fontFamily: FONTS.bold,
  },
  itemName: {
    color: UI.textSoft,
    fontSize: 13,
    fontFamily: FONTS.semiBold,
    textAlign: 'center',
    paddingHorizontal: 8,
    paddingTop: 4,
    paddingBottom: 6,
  },
  useHint: {
    color: UI.textMuted,
    fontSize: 11,
    fontFamily: FONTS.medium,
    textAlign: 'center',
    marginTop: -6,
    paddingBottom: 6,
  },
  checkBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: UI.accent,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  priceBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: UI.accentDeep,
    paddingVertical: 8,
  },
  priceBarLocked: {
    backgroundColor: UI.surfaceSunken,
  },
  priceText: {
    color: UI.text,
    fontSize: 16,
    fontFamily: FONTS.extraBold,
  },
  smallCoin: {
    width: 19,
    height: 19,
    borderRadius: 10,
    backgroundColor: UI.coin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 22,
    marginBottom: 14,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: UI.border,
  },
  dividerText: {
    color: UI.accentBright,
    fontSize: 13,
    fontFamily: FONTS.bold,
  },
  allOwned: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 18,
  },
  allOwnedText: {
    color: UI.textSoft,
    fontSize: 14,
    fontFamily: FONTS.semiBold,
  },
});
