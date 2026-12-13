import { ColorId } from './types';

export interface LiquidColorSpec {
  id: ColorId;
  /** Main body color */
  base: string;
  /** Brighter top / meniscus highlight */
  light: string;
  /** Deeper bottom shade */
  dark: string;
  /** Colorblind symbol */
  symbol: string;
  nameEn: string;
  nameAr: string;
}

export const LIQUID_COLORS: Record<ColorId, LiquidColorSpec> = {
  coral: {
    id: 'coral',
    base: '#FF5E6C',
    light: '#FF8A94',
    dark: '#D93B49',
    symbol: '●',
    nameEn: 'Coral',
    nameAr: 'مرجاني',
  },
  ocean: {
    id: 'ocean',
    base: '#3B82F6',
    light: '#6FA6FF',
    dark: '#1D5FD1',
    symbol: '▲',
    nameEn: 'Ocean',
    nameAr: 'أزرق',
  },
  emerald: {
    id: 'emerald',
    base: '#10B981',
    light: '#4ADEA8',
    dark: '#058C60',
    symbol: '■',
    nameEn: 'Emerald',
    nameAr: 'زمردي',
  },
  amber: {
    id: 'amber',
    base: '#F59E0B',
    light: '#FBC249',
    dark: '#C97A00',
    symbol: '◆',
    nameEn: 'Amber',
    nameAr: 'كهرماني',
  },
  violet: {
    id: 'violet',
    base: '#8B5CF6',
    light: '#B08FFF',
    dark: '#6634D9',
    symbol: '★',
    nameEn: 'Violet',
    nameAr: 'بنفسجي',
  },
  rose: {
    id: 'rose',
    base: '#EC4899',
    light: '#F77BBA',
    dark: '#C42373',
    symbol: '♥',
    nameEn: 'Rose',
    nameAr: 'وردي',
  },
  cyan: {
    id: 'cyan',
    base: '#06B6D4',
    light: '#4DD9F0',
    dark: '#028AA3',
    symbol: '✦',
    nameEn: 'Cyan',
    nameAr: 'سماوي',
  },
  lime: {
    id: 'lime',
    base: '#84CC16',
    light: '#AEE851',
    dark: '#609E07',
    symbol: '✚',
    nameEn: 'Lime',
    nameAr: 'ليموني',
  },
  tangerine: {
    id: 'tangerine',
    base: '#F97316',
    light: '#FB9B54',
    dark: '#CE5104',
    symbol: '⬟',
    nameEn: 'Tangerine',
    nameAr: 'برتقالي',
  },
  indigo: {
    id: 'indigo',
    base: '#6366F1',
    light: '#9194FA',
    dark: '#4245C7',
    symbol: '◉',
    nameEn: 'Indigo',
    nameAr: 'نيلي',
  },
  magenta: {
    id: 'magenta',
    base: '#D946EF',
    light: '#EC82FC',
    dark: '#AE20C4',
    symbol: '❖',
    nameEn: 'Magenta',
    nameAr: 'أرجواني',
  },
  gold: {
    id: 'gold',
    base: '#EAB308',
    light: '#FBE05E',
    dark: '#B88900',
    symbol: '☀',
    nameEn: 'Gold',
    nameAr: 'ذهبي',
  },
};

export const COLOR_ORDER: ColorId[] = [
  'coral',
  'ocean',
  'emerald',
  'amber',
  'violet',
  'cyan',
  'rose',
  'lime',
  'tangerine',
  'indigo',
  'magenta',
  'gold',
];
