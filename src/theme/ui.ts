/**
 * Bottle Tide UI palette: deep-ocean navy surfaces with aqua/teal accents,
 * coral as the secondary accent and gold reserved for coins.
 */
export const UI = {
  bg: '#061A2C',
  bgGradient: ['#04121F', '#082A45', '#05192B'] as [string, string, string],

  surface: 'rgba(9, 40, 64, 0.88)',
  surfaceSolid: '#0B2D49',
  surfaceRaised: '#103A5C',
  surfaceSunken: '#051423',

  border: 'rgba(45, 212, 191, 0.42)',
  borderSoft: 'rgba(94, 234, 212, 0.18)',

  accent: '#2DD4BF',
  accentBright: '#5EEAD4',
  accentDeep: '#0F766E',
  accentGradient: ['#2DD4BF', '#0EA5E9'] as [string, string],

  secondary: '#FB7185',
  secondaryDeep: '#E11D48',
  secondaryGradient: ['#FB7185', '#F97316'] as [string, string],

  coin: '#FACC15',
  coinDeep: '#92400E',

  success: '#22C55E',
  danger: '#EF4444',

  text: '#FFFFFF',
  textSoft: '#D6EEF5',
  textMuted: '#8FB8CC',
} as const;
