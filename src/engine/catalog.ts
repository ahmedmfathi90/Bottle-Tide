import { ImageSourcePropType } from 'react-native';
import { ColorId } from './types';

export type PaletteId =
  | 'classic'
  | 'neon'
  | 'pastel'
  | 'sunset'
  | 'oceanic'
  | 'mocha'
  | 'kelp'
  | 'arctic'
  | 'lava'
  | 'tropic'
  | 'pearl'
  | 'aurora'
  | 'reef'
  | 'abyss_glow';
export type FlaskId =
  | 'classic'
  | 'hourglass'
  | 'flute'
  | 'potion'
  | 'tapered'
  | 'ribbed'
  | 'square'
  | 'barrel'
  | 'pear'
  | 'cone';
export type WallpaperId =
  | 'midnight'
  | 'starry'
  | 'bokeh'
  | 'vortex'
  | 'twilight'
  | 'lagoon'
  | 'reef'
  | 'seabed'
  | 'aurora'
  | 'moonsea'
  | 'glow'
  | 'rain';

export type LiquidFinish =
  | 'gloss'
  | 'glitter'
  | 'metallic'
  | 'neon'
  | 'pearl'
  | 'ombre'
  | 'marble'
  | 'bubbly'
  | 'lava';

export type WallpaperDecor =
  | 'blobs'
  | 'stars'
  | 'bokeh'
  | 'vortex'
  | 'image'
  | 'reef'
  | 'seabed'
  | 'aurora'
  | 'moonsea'
  | 'glow'
  | 'rain';

export interface PaletteItem {
  id: PaletteId;
  name: string;
  price: number;
  preview: [string, string, string, string];
  colors: Record<ColorId, { base: string; light: string; dark: string }>;
  /** How the liquid is drawn (glitter, metallic, neon...) */
  finish: LiquidFinish;
}

export interface FlaskItem {
  id: FlaskId;
  name: string;
  price: number;
}

export interface WallpaperItem {
  id: WallpaperId;
  name: string;
  price: number;
  bgGradient: [string, string, string];
  blobColor: string;
  image?: ImageSourcePropType;
  decor: WallpaperDecor;
}

export interface AchievementDef {
  id: string;
  title: string;
  subtitle: string;
  target: number;
  reward: number;
  statKey: 'levelsCompleted' | 'bonusBottlesUsed' | 'restartsUsed' | 'undosUsed' | 'allTasks';
  icon: string;
}

type ColorSpec = { base: string; light: string; dark: string };

export function mixHex(hex: string, target: number, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) =>
    Math.round(c + (target - c) * amount)
  );
  return `#${ch.map((c) => c.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

/** Builds a full palette from 12 base colors, deriving the light and dark shades. */
function shades(bases: Record<ColorId, string>): Record<ColorId, ColorSpec> {
  const out = {} as Record<ColorId, ColorSpec>;
  (Object.keys(bases) as ColorId[]).forEach((id) => {
    out[id] = {
      base: bases[id],
      light: mixHex(bases[id], 255, 0.35),
      dark: mixHex(bases[id], 0, 0.28),
    };
  });
  return out;
}

const EXTRA_PALETTES: PaletteItem[] = [
  {
    id: 'kelp',
    name: 'Kelp Forest',
    price: 900,
    finish: 'marble',
    preview: ['#2F855A', '#D69E2E', '#2C7A7B', '#9C4221'],
    colors: shades({
      ocean: '#2C7A7B', amber: '#D69E2E', coral: '#C05621', emerald: '#2F855A',
      violet: '#6B46C1', rose: '#B83280', cyan: '#4FD1C5', lime: '#9AE62E',
      tangerine: '#ED8936', indigo: '#2B6CB0', magenta: '#97266D', gold: '#ECC94B',
    }),
  },
  {
    id: 'arctic',
    name: 'Arctic Ice',
    price: 1400,
    finish: 'ombre',
    preview: ['#E0F2FE', '#38BDF8', '#A78BFA', '#1E3A8A'],
    colors: shades({
      ocean: '#38BDF8', amber: '#FDE68A', coral: '#FDA4AF', emerald: '#6EE7B7',
      violet: '#A78BFA', rose: '#F9A8D4', cyan: '#A5F3FC', lime: '#D9F99D',
      tangerine: '#FDBA74', indigo: '#1E3A8A', magenta: '#E879F9', gold: '#F5F5F4',
    }),
  },
  {
    id: 'lava',
    name: 'Lava Lamp',
    price: 2200,
    finish: 'lava',
    preview: ['#DC2626', '#F97316', '#FACC15', '#1C1917'],
    colors: shades({
      ocean: '#0369A1', amber: '#FACC15', coral: '#DC2626', emerald: '#15803D',
      violet: '#7C2D12', rose: '#BE123C', cyan: '#0E7490', lime: '#A3E635',
      tangerine: '#F97316', indigo: '#44403C', magenta: '#9D174D', gold: '#FDE047',
    }),
  },
  {
    id: 'tropic',
    name: 'Tropic Splash',
    price: 2000,
    finish: 'bubbly',
    preview: ['#FF5E78', '#00C2A8', '#FFC93C', '#3D5AFE'],
    colors: shades({
      ocean: '#3D5AFE', amber: '#FFC93C', coral: '#FF5E78', emerald: '#00C2A8',
      violet: '#9B5DE5', rose: '#F15BB5', cyan: '#00BBF9', lime: '#8AC926',
      tangerine: '#FF8C42', indigo: '#283593', magenta: '#C2185B', gold: '#FEE440',
    }),
  },
  {
    id: 'pearl',
    name: 'Pearl Shimmer',
    price: 3000,
    finish: 'pearl',
    preview: ['#F5D0FE', '#BAE6FD', '#FDE68A', '#C7D2FE'],
    colors: shades({
      ocean: '#93C5FD', amber: '#FCD34D', coral: '#FCA5A5', emerald: '#86EFAC',
      violet: '#C4B5FD', rose: '#F9A8D4', cyan: '#99F6E4', lime: '#D9F99D',
      tangerine: '#FDBA74', indigo: '#A5B4FC', magenta: '#F0ABFC', gold: '#FEF08A',
    }),
  },
  {
    id: 'aurora',
    name: 'Stardust Glitter',
    price: 3600,
    finish: 'glitter',
    preview: ['#22D3EE', '#A3E635', '#E879F9', '#6366F1'],
    colors: shades({
      ocean: '#22D3EE', amber: '#FACC15', coral: '#FB7185', emerald: '#34D399',
      violet: '#A78BFA', rose: '#F472B6', cyan: '#67E8F9', lime: '#A3E635',
      tangerine: '#FB923C', indigo: '#6366F1', magenta: '#E879F9', gold: '#FDE047',
    }),
  },
  {
    id: 'reef',
    name: 'Reef Marble',
    price: 2600,
    finish: 'marble',
    preview: ['#FF6F61', '#00B4D8', '#FFD166', '#06D6A0'],
    colors: shades({
      ocean: '#00B4D8', amber: '#FFD166', coral: '#FF6F61', emerald: '#06D6A0',
      violet: '#7209B7', rose: '#F72585', cyan: '#48CAE4', lime: '#B5E48C',
      tangerine: '#F4A261', indigo: '#3A0CA3', magenta: '#B5179E', gold: '#FFB703',
    }),
  },
  {
    id: 'abyss_glow',
    name: 'Abyss Neon',
    price: 5000,
    finish: 'neon',
    preview: ['#00F5D4', '#F15BB5', '#9B5DE5', '#FEE440'],
    colors: shades({
      ocean: '#00BBF9', amber: '#FEE440', coral: '#FF477E', emerald: '#00F5D4',
      violet: '#9B5DE5', rose: '#F15BB5', cyan: '#72EFDD', lime: '#B9FF66',
      tangerine: '#FF9E00', indigo: '#4361EE', magenta: '#D100D1', gold: '#FFD60A',
    }),
  },
];

const BASE_PALETTES: PaletteItem[] = [
  {
    id: 'classic',
    name: 'Classic',
    price: 0,
    finish: 'gloss',
    preview: ['#28A8EA', '#F59E0B', '#D92654', '#22C55E'],
    colors: {
      ocean: { base: '#28A8EA', light: '#66D0FF', dark: '#157AB5' },
      amber: { base: '#F59E0B', light: '#FCD34D', dark: '#C47604' },
      coral: { base: '#C81D4E', light: '#F43F6E', dark: '#8F1136' },
      emerald: { base: '#4D9B2A', light: '#7CD14F', dark: '#35701B' },
      violet: { base: '#8B5CF6', light: '#B794F4', dark: '#6333D6' },
      rose: { base: '#EC4899', light: '#F986C0', dark: '#BD2570' },
      cyan: { base: '#06B6D4', light: '#55DFF5', dark: '#04859C' },
      lime: { base: '#84CC16', light: '#B4EC51', dark: '#5F960B' },
      tangerine: { base: '#F97316', light: '#FBA45D', dark: '#C45006' },
      indigo: { base: '#6366F1', light: '#989BFA', dark: '#4144C7' },
      magenta: { base: '#D946EF', light: '#EE8AFD', dark: '#A621BA' },
      gold: { base: '#EAB308', light: '#FDE047', dark: '#B48404' },
    },
  },
  {
    id: 'neon',
    name: 'Neon Reef',
    price: 800,
    finish: 'neon',
    preview: ['#EEFF00', '#00FF66', '#FF1E7A', '#00E5FF'],
    colors: {
      ocean: { base: '#00D4FF', light: '#70EBFF', dark: '#0099C2' },
      amber: { base: '#EEFF00', light: '#F8FF7A', dark: '#B8C700' },
      coral: { base: '#FF1E7A', light: '#FF6AA8', dark: '#C40D58' },
      emerald: { base: '#00E676', light: '#69F0AE', dark: '#00A854' },
      violet: { base: '#AA00FF', light: '#D580FF', dark: '#7700B3' },
      rose: { base: '#FF4081', light: '#FF80AB', dark: '#C51162' },
      cyan: { base: '#18FFFF', light: '#84FFFF', dark: '#00B8D4' },
      lime: { base: '#76FF03', light: '#B2FF59', dark: '#54B800' },
      tangerine: { base: '#FF6D00', light: '#FF9E40', dark: '#C43E00' },
      indigo: { base: '#536DFE', light: '#8C9EFF', dark: '#304FFE' },
      magenta: { base: '#E040FB', light: '#EA80FC', dark: '#AA00FF' },
      gold: { base: '#FFD600', light: '#FFFF52', dark: '#C7A500' },
    },
  },
  {
    id: 'pastel',
    name: 'Sea Glass',
    price: 2400,
    finish: 'pearl',
    preview: ['#FF9EAA', '#9CE5FF', '#FFE38E', '#C3A6FF'],
    colors: {
      ocean: { base: '#7AD7F0', light: '#B3EAFA', dark: '#4BB4D1' },
      amber: { base: '#FFD97D', light: '#FFEBB5', dark: '#E0B24C' },
      coral: { base: '#FF9EAA', light: '#FFC7CE', dark: '#DB6F7E' },
      emerald: { base: '#8CE0B0', light: '#B9F0D1', dark: '#5BB883' },
      violet: { base: '#C3A6FF', light: '#DFCFFF', dark: '#9573DB' },
      rose: { base: '#F9A8D4', light: '#FCD0E8', dark: '#D678AB' },
      cyan: { base: '#81E6D9', light: '#B5F3EB', dark: '#52BFB1' },
      lime: { base: '#C5E88D', light: '#DDF3BA', dark: '#99C259' },
      tangerine: { base: '#FFB482', light: '#FFD2B5', dark: '#DB864F' },
      indigo: { base: '#A5B4FC', light: '#C9D2FE', dark: '#7689DB' },
      magenta: { base: '#F0ABFC', light: '#F7CEFD', dark: '#C87AD6' },
      gold: { base: '#FDE68A', light: '#FEF2BD', dark: '#D9BD55' },
    },
  },
  {
    id: 'sunset',
    name: 'Coral Sunset',
    price: 1200,
    finish: 'ombre',
    preview: ['#FF8C42', '#D1499B', '#6A4C93', '#FFD166'],
    colors: {
      ocean: { base: '#4EA8DE', light: '#82C5EC', dark: '#2E7FB0' },
      amber: { base: '#FFD166', light: '#FFE4A3', dark: '#D4A235' },
      coral: { base: '#EF476F', light: '#F57D99', dark: '#BF284D' },
      emerald: { base: '#06D6A0', light: '#54EBC2', dark: '#04A178' },
      violet: { base: '#7B2CBF', light: '#A563DE', dark: '#561A8A' },
      rose: { base: '#D1499B', light: '#E381BC', dark: '#9E2B70' },
      cyan: { base: '#118AB2', light: '#47B2D6', dark: '#0B6380' },
      lime: { base: '#A7C957', light: '#C4DE87', dark: '#7FA133' },
      tangerine: { base: '#FF8C42', light: '#FFB280', dark: '#D16520' },
      indigo: { base: '#5E60CE', light: '#8E90E0', dark: '#3E40A1' },
      magenta: { base: '#C77DFF', light: '#DDB0FF', dark: '#994FD4' },
      gold: { base: '#F4A261', light: '#F8C195', dark: '#C97A3C' },
    },
  },
  {
    id: 'oceanic',
    name: 'Soda Fizz',
    price: 1200,
    finish: 'bubbly',
    preview: ['#0077B6', '#00B4D8', '#2EC4B6', '#023E8A'],
    colors: {
      ocean: { base: '#0077B6', light: '#33A0D6', dark: '#005380' },
      amber: { base: '#F4D35E', light: '#F8E396', dark: '#C9A832' },
      coral: { base: '#EE6C4D', light: '#F49982', dark: '#BF492C' },
      emerald: { base: '#2EC4B6', light: '#68DCD1', dark: '#1D9489' },
      violet: { base: '#5A189A', light: '#8948C7', dark: '#3C0E69' },
      rose: { base: '#E07A5F', light: '#ECA390', dark: '#B3563D' },
      cyan: { base: '#00B4D8', light: '#48D0EC', dark: '#0086A1' },
      lime: { base: '#80ED99', light: '#ADF5BE', dark: '#52C46C' },
      tangerine: { base: '#F77F00', light: '#FAA44A', dark: '#C26100' },
      indigo: { base: '#023E8A', light: '#2864B3', dark: '#01285C' },
      magenta: { base: '#9D4EDD', light: '#BD84EB', dark: '#742BB0' },
      gold: { base: '#FCBF49', light: '#FDD585', dark: '#CF9523' },
    },
  },
  {
    id: 'mocha',
    name: 'Bronze Chrome',
    price: 3200,
    finish: 'metallic',
    preview: ['#6F4E37', '#C89F7B', '#3E2723', '#D4A373'],
    colors: {
      ocean: { base: '#457B9D', light: '#73A2BF', dark: '#2E5873' },
      amber: { base: '#D4A373', light: '#E5C3A1', dark: '#A8794B' },
      coral: { base: '#A44A3F', light: '#C77267', dark: '#7A3027' },
      emerald: { base: '#606C38', light: '#8A965E', dark: '#414A23' },
      violet: { base: '#6D597A', light: '#9682A3', dark: '#4D3C57' },
      rose: { base: '#B56576', light: '#CF8F9D', dark: '#8A4453' },
      cyan: { base: '#5F9EA0', light: '#8AC0C2', dark: '#417375' },
      lime: { base: '#99A86B', light: '#B9C495', dark: '#73804A' },
      tangerine: { base: '#BC6C25', light: '#D69154', dark: '#8C4B13' },
      indigo: { base: '#355070', light: '#5C7799', dark: '#21354D' },
      magenta: { base: '#8F5D5D', light: '#B38484', dark: '#693E3E' },
      gold: { base: '#DDA15E', light: '#EAC08F', dark: '#B07838' },
    },
  },
];

export const PALETTE_CATALOG: PaletteItem[] = [...BASE_PALETTES, ...EXTRA_PALETTES];

export const FLASK_CATALOG: FlaskItem[] = [
  { id: 'classic', name: 'Classic Bottle', price: 0 },
  { id: 'hourglass', name: 'Hourglass', price: 600 },
  { id: 'flute', name: 'Crystal Flute', price: 600 },
  { id: 'potion', name: 'Round Potion', price: 900 },
  { id: 'tapered', name: 'Tapered Lab', price: 1200 },
  { id: 'ribbed', name: 'Royal Vial', price: 1800 },
  { id: 'square', name: 'Square Jar', price: 1000 },
  { id: 'barrel', name: 'Little Barrel', price: 1400 },
  { id: 'pear', name: 'Teardrop', price: 2000 },
  { id: 'cone', name: 'Lab Cone', price: 2400 },
];

export const WALLPAPER_CATALOG: WallpaperItem[] = [
  {
    id: 'midnight',
    name: 'Abyss',
    price: 0,
    bgGradient: ['#04121F', '#082A45', '#05192B'],
    blobColor: '#0B3B5C',
    decor: 'blobs',
  },
  {
    id: 'starry',
    name: 'Night Tide',
    price: 1400,
    bgGradient: ['#080A1A', '#111633', '#0A0D24'],
    blobColor: '#1E295E',
    decor: 'stars',
  },
  {
    id: 'bokeh',
    name: 'Bubbles',
    price: 700,
    bgGradient: ['#052033', '#0A3550', '#041A2A'],
    blobColor: '#0EA5E9',
    decor: 'bokeh',
  },
  {
    id: 'vortex',
    name: 'Whirlpool',
    price: 900,
    bgGradient: ['#03201F', '#0A3D3A', '#041B1A'],
    blobColor: '#0D9488',
    decor: 'vortex',
  },
  {
    id: 'twilight',
    name: 'Twilight Lake',
    price: 1600,
    bgGradient: ['#0C1D3D', '#18345E', '#0A1630'],
    blobColor: '#1E3A8A',
    image: require('../../assets/art/scenic-start-bg.jpg') as ImageSourcePropType,
    decor: 'image',
  },
  {
    id: 'lagoon',
    name: 'Crystal Lagoon',
    price: 2200,
    bgGradient: ['#0A2342', '#0D3B66', '#081C36'],
    blobColor: '#0E7490',
    image: require('../../assets/art/unified-bg.jpg') as ImageSourcePropType,
    decor: 'image',
  },
  {
    id: 'reef',
    name: 'Coral Garden',
    price: 1200,
    bgGradient: ['#06324A', '#0B4F6C', '#062A3F'],
    blobColor: '#FB7185',
    decor: 'reef',
  },
  {
    id: 'seabed',
    name: 'Sandy Seabed',
    price: 1500,
    bgGradient: ['#0A3A55', '#0F5272', '#1D4E5F'],
    blobColor: '#C8A96B',
    decor: 'seabed',
  },
  {
    id: 'aurora',
    name: 'Polar Lights',
    price: 2600,
    bgGradient: ['#030B1A', '#0A1F3A', '#06233A'],
    blobColor: '#34D399',
    decor: 'aurora',
  },
  {
    id: 'moonsea',
    name: 'Moonlit Sea',
    price: 2000,
    bgGradient: ['#0B1530', '#14254D', '#081A33'],
    blobColor: '#FDE68A',
    decor: 'moonsea',
  },
  {
    id: 'glow',
    name: 'Bioluminescence',
    price: 3200,
    bgGradient: ['#020B14', '#041E2B', '#021018'],
    blobColor: '#22D3EE',
    decor: 'glow',
  },
  {
    id: 'rain',
    name: 'Rain on Water',
    price: 1000,
    bgGradient: ['#0E2233', '#1A3447', '#0C1F2E'],
    blobColor: '#7DD3FC',
    decor: 'rain',
  },
];

const TASKS: AchievementDef[] = [
  { id: 'first_splash', title: 'First Splash', subtitle: 'Clear 5 levels', target: 5, reward: 40, statKey: 'levelsCompleted', icon: 'water' },
  { id: 'stream_runner', title: 'Stream Runner', subtitle: 'Clear 20 levels', target: 20, reward: 80, statKey: 'levelsCompleted', icon: 'boat' },
  { id: 'river_keeper', title: 'River Keeper', subtitle: 'Clear 50 levels', target: 50, reward: 150, statKey: 'levelsCompleted', icon: 'fish' },
  { id: 'lake_warden', title: 'Lake Warden', subtitle: 'Clear 120 levels', target: 120, reward: 280, statKey: 'levelsCompleted', icon: 'compass' },
  { id: 'tide_master', title: 'Tide Master', subtitle: 'Clear 250 levels', target: 250, reward: 500, statKey: 'levelsCompleted', icon: 'moon' },
  { id: 'ocean_sage', title: 'Ocean Sage', subtitle: 'Clear 600 levels', target: 600, reward: 900, statKey: 'levelsCompleted', icon: 'planet' },
  { id: 'deep_legend', title: 'Deep Legend', subtitle: 'Clear 1200 levels', target: 1200, reward: 1800, statKey: 'levelsCompleted', icon: 'diamond' },
  { id: 'spare_flask', title: 'Spare Flask', subtitle: 'Add an extra bottle 15 times', target: 15, reward: 120, statKey: 'bonusBottlesUsed', icon: 'flask' },
  { id: 'clean_slate', title: 'Clean Slate', subtitle: 'Restart a level 30 times', target: 30, reward: 80, statKey: 'restartsUsed', icon: 'refresh' },
  { id: 'rewind', title: 'Rewind', subtitle: 'Undo 40 moves', target: 40, reward: 100, statKey: 'undosUsed', icon: 'arrow-undo' },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  ...TASKS,
  {
    id: 'grand_collector',
    title: 'Grand Collector',
    subtitle: 'Finish every other task',
    target: TASKS.length,
    reward: 2000,
    statKey: 'allTasks',
    icon: 'trophy',
  },
];

export function getPaletteById(id: PaletteId): PaletteItem {
  return PALETTE_CATALOG.find((p) => p.id === id) ?? PALETTE_CATALOG[0];
}

export function getWallpaperById(id: WallpaperId): WallpaperItem {
  return WALLPAPER_CATALOG.find((w) => w.id === id) ?? WALLPAPER_CATALOG[0];
}
