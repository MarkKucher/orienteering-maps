import type { Point } from '../../shared/map/mapCoordinates'

export type LayerAlignment = {
  east: number
  north: number
  rotation: number
  scale: number
  opacity: number
}

export type Alignment = { photo: LayerAlignment; osm: LayerAlignment }
export type AlignmentLayer = keyof Alignment

export const minimumLayerScale = 0.01
export const initialAlignment: Alignment = {
  photo: { east: 0, north: 0, rotation: 0, scale: 1, opacity: 100 },
  osm: { east: 0, north: 0, rotation: 0, scale: 1, opacity: 80 },
}

export function moveLayer(alignment: LayerAlignment, delta: Point): LayerAlignment {
  // SVG y increases downwards; the north offset increases upwards.
  return { ...alignment, east: alignment.east + delta.x, north: alignment.north - delta.y }
}

// SVG applies the scale and rotation about the map centre before translating in ground metres.
export function layerTransform(alignment: LayerAlignment) {
  return `translate(${alignment.east} ${-alignment.north}) rotate(${alignment.rotation}) scale(${alignment.scale})`
}

// Before any manual adjustments, the image spans the OSM width and preserves its aspect ratio.
export function photoPlacement(mapWidth: number, imageWidth: number, imageHeight: number) {
  const height = mapWidth * imageHeight / imageWidth
  return {
    x: -mapWidth / 2,
    y: -height / 2,
    width: mapWidth,
    height,
  }
}
