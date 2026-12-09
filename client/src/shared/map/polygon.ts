import type { Point } from './mapCoordinates'

// Rings include the first vertex again as their final vertex.
export function signedArea(ring: Point[]) {
  let twiceArea = 0
  for (let i = 1; i < ring.length; i++) {
    const previous = ring[i - 1]
    const current = ring[i]
    twiceArea += previous.x * current.y - current.x * previous.y
  }
  return twiceArea / 2
}

export function insideRing(point: Point, ring: Point[]) {
  let inside = false
  for (let i = 1; i < ring.length; i++) {
    const a = ring[i - 1]
    const b = ring[i]
    if ((a.y > point.y) !== (b.y > point.y)
      && point.x < a.x + (b.x - a.x) * (point.y - a.y) / (b.y - a.y)) inside = !inside
  }
  return inside
}

export function insidePolygon(point: Point, [outer, ...holes]: Point[][]) {
  return insideRing(point, outer) && !holes.some(hole => insideRing(point, hole))
}
