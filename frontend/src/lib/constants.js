export const APP_NAME = 'Chassets';

export const ACCOUNT_TYPES = [
  { value: 'cash', label: 'Cash' },
  { value: 'debit', label: 'Debit' },
  { value: 'credit', label: 'Credit' },
];

// Flat pastel fills from the design tokens — used for icon tiles/swatches.
export const PALETTE = [
  { key: 'pastel-pink', hex: '#f8c8d8' },
  { key: 'pastel-pink-dark', hex: '#f29ebd' },
  { key: 'pastel-blue', hex: '#c5ddf5' },
  { key: 'pastel-blue-dark', hex: '#93bfea' },
  { key: 'lavender', hex: '#d8c7ef' },
  { key: 'mint', hex: '#cfe6df' },
  { key: 'butter', hex: '#f7cf54' },
  { key: 'peach', hex: '#f5b97e' },
];

export const colorHex = (key) => PALETTE.find((p) => p.key === key)?.hex || '#f8c8d8';

// Accent swatches for the theme picker (light-mode accent of each theme).
export const THEMES = [
  { key: 'pink', label: 'Pink', accent: '#ec5a8d' },
  { key: 'blue', label: 'Blue', accent: '#93bfea' },
  { key: 'lavender', label: 'Lavender', accent: '#b394e0' },
  { key: 'mint', label: 'Mint', accent: '#60ba96' },
];
