// Colorways for the 3D shoe model. The model ships with three painted
// textures (Midnight, Beach, Street); every other colorway is one of those
// with its accent hue rotated, its saturation changed and/or its black and
// white panels swapped. The shader that applies this is in three/shoe-material.ts.

export type ShoeBase = 'midnight' | 'beach' | 'street'

export interface Colorway {
  id: string
  base: ShoeBase
  /** Degrees to rotate the hue of colored panels. Greys are left alone. */
  hue: number
  /** Saturation multiplier for colored panels (0 = greyscale). */
  saturation: number
  /** Swap the black and white panels (a white upper becomes black, and back). */
  invertNeutrals: boolean
  /** Two colors for the little swatch dot in the UI. */
  swatch: [string, string]
}

export const COLORWAYS: Record<string, Colorway> = {
  'bred-signal': { id: 'bred-signal', base: 'street', hue: 0, saturation: 1.1, invertNeutrals: false, swatch: ['#1a1a1a', '#ed2024'] },
  'cream-signal': { id: 'cream-signal', base: 'street', hue: 0, saturation: 1, invertNeutrals: true, swatch: ['#efece6', '#ed2024'] },
  'emerald-vault': { id: 'emerald-vault', base: 'street', hue: 135, saturation: 1, invertNeutrals: false, swatch: ['#1a1a1a', '#1fa45a'] },
  'desert-sun': { id: 'desert-sun', base: 'street', hue: 38, saturation: 1.15, invertNeutrals: true, swatch: ['#efece6', '#f39a1e'] },
  'phantom': { id: 'phantom', base: 'street', hue: 0, saturation: 0, invertNeutrals: false, swatch: ['#111111', '#5a5a5a'] },
  'midnight-tide': { id: 'midnight-tide', base: 'midnight', hue: 0, saturation: 1, invertNeutrals: false, swatch: ['#1a1a1a', '#1d8fd1'] },
  'glacier': { id: 'glacier', base: 'midnight', hue: 0, saturation: 0.75, invertNeutrals: true, swatch: ['#f2f2ef', '#4aa3d8'] },
  'violet-haze': { id: 'violet-haze', base: 'midnight', hue: 62, saturation: 1.1, invertNeutrals: false, swatch: ['#1a1a1a', '#7b4ddb'] },
  'solar-lime': { id: 'solar-lime', base: 'midnight', hue: -118, saturation: 1.2, invertNeutrals: true, swatch: ['#efece6', '#9ad41c'] },
  'rose-quartz': { id: 'rose-quartz', base: 'beach', hue: 0, saturation: 1.3, invertNeutrals: false, swatch: ['#efece6', '#d9a0a0'] },
  'copper-canyon': { id: 'copper-canyon', base: 'beach', hue: 18, saturation: 2.6, invertNeutrals: false, swatch: ['#efece6', '#c46a3c'] },
  'ice-pink': { id: 'ice-pink', base: 'beach', hue: -20, saturation: 1.8, invertNeutrals: true, swatch: ['#1a1a1a', '#e58fb7'] },
}

/** The Air Jordan 1 "Chicago" has its own model and painted colors (see three/jordan-assets.ts). */
export const JORDAN_MODEL_ID = 'aj1-chicago'

/** True when this product art id has a 3D model to show. */
export function hasShoeModel(id: string): boolean {
  return id === JORDAN_MODEL_ID || id in COLORWAYS
}

export function getColorway(id: string): Colorway {
  return COLORWAYS[id] ?? COLORWAYS['bred-signal']!
}

export type ShoeView = 'hero' | 'side' | 'front' | 'back' | 'top'
export const SHOE_VIEWS: ShoeView[] = ['hero', 'side', 'back', 'top']
