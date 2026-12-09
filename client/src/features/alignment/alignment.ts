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

function rotatePoint(point: Point, degrees: number) {
  const angle = degrees * Math.PI / 180
  const cosine = Math.cos(angle)
  const sine = Math.sin(angle)
  return {
    x: point.x * cosine - point.y * sine,
    y: point.x * sine + point.y * cosine,
  }
}

export function layerPointToMap(point: Point, alignment: LayerAlignment): Point {
  const rotated = rotatePoint(point, alignment.rotation)
  return { x: rotated.x * alignment.scale + alignment.east, y: rotated.y * alignment.scale - alignment.north }
}

export function mapPointToLayer(point: Point, alignment: LayerAlignment): Point {
  return rotatePoint({
    x: (point.x - alignment.east) / alignment.scale,
    y: (point.y + alignment.north) / alignment.scale,
  }, -alignment.rotation)
}
