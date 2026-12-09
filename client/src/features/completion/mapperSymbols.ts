import type { AreaKind, LineKind } from './draftMap'

// Mapper paints lower-priority numbers above higher ones. Keep this order for
// both the on-screen draft and the XMAP palette.
export const colors = [
  { name: 'Paths and outlines', cmyk: [0, 0, 0, 1] },
  { name: 'Building', cmyk: [0, 0, 0, 0.6] },
  { name: 'Water', cmyk: [0.75, 0.16, 0, 0] },
  { name: 'Paving', cmyk: [0, 0.18, 0.32, 0.04] },
  { name: 'Scattered trees', cmyk: [0.44, 0, 0.52, 0.07] },
  { name: 'Vegetation', cmyk: [0.36, 0, 0.6, 0] },
  { name: 'Open land', cmyk: [0, 0.18, 0.85, 0] },
  { name: 'Forest', cmyk: [0, 0, 0, 0] },
]

type SymbolInfo = { name: string; code: string; color: number }
type AreaSymbol = SymbolInfo & { pattern?: typeof treePattern }
type LineSymbol = SymbolInfo & { width: number; border?: number; dash?: { length: number; gap: number } }

// Widths and spacing are in thousandths of a paper millimetre.
const treePattern = { color: 4, spacing: 900, radius: 240, angle: Math.PI / 4 }
export const areaSymbols: Record<AreaKind, AreaSymbol> = {
  open: { name: 'Open land', code: '401', color: 6 },
  trees: { name: 'Open land with scattered trees', code: '402', color: 6, pattern: treePattern },
  forest: { name: 'Forest', code: '405', color: 7 },
  vegetation: { name: 'Dense vegetation', code: '406', color: 5 },
  paved: { name: 'Paved ground', code: '501', color: 3 },
  building: { name: 'Building footprint', code: '521', color: 1 },
  water: { name: 'Water area', code: '301', color: 2 },
}

export const lineSymbols: Record<LineKind, LineSymbol> = {
  road: { name: 'Road centreline', code: '501.8', color: 3, width: 750, border: 100 },
  path: { name: 'Path centreline', code: '506', color: 0, width: 250, dash: { length: 1450, gap: 400 } },
  stream: { name: 'Watercourse', code: '305', color: 2, width: 220 },
}

export function rgbChannels(index: number) {
  const [cyan, magenta, yellow, black] = colors[index].cmyk
  return [cyan, magenta, yellow].map(channel => (1 - channel) * (1 - black))
}

export function cssColor(index: number) {
  return `rgb(${rgbChannels(index).map(channel => Math.round(channel * 255)).join(', ')})`
}
