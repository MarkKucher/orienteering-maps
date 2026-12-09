import type { Point } from '../../shared/map/mapCoordinates'
import { insidePolygon, insideRing, signedArea } from '../../shared/map/polygon'
import type { Section } from './sections'

const tolerance = 0.00001 // Metres. Count a shared vertex only once.
const subtract = (a: Point, b: Point) => ({ x: a.x - b.x, y: a.y - b.y })
const cross = (a: Point, b: Point) => a.x * b.y - a.y * b.x
const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

type Crossing = { position: number; point: Point }

function boundaryCrossings(ring: Point[], start: Point, end: Point) {
  const direction = subtract(end, start)
  const length = distance(start, end)
  const crossings: Crossing[] = []
  const edgeCount = ring.length - 1
  for (let index = 0; index < edgeCount; index++) {
    const a = ring[index]
    const b = ring[index + 1]
    const edge = subtract(b, a)
    const edgeLength = distance(a, b)
    if (edgeLength <= tolerance) continue

    const offset = subtract(a, start)
    const determinant = cross(direction, edge)
    if (Math.abs(determinant) < 1e-12 * length * edgeLength) {
      if (Math.abs(cross(offset, direction)) > tolerance * length) continue
      const from = dot(offset, direction) / (length * length)
      const to = dot(subtract(b, start), direction) / (length * length)
      const overlap = Math.min(1, Math.max(from, to)) - Math.max(0, Math.min(from, to))
      if (overlap * length > tolerance) throw new Error('The cut follows a section boundary. Change its angle.')
      continue
    }

    const alongCut = cross(offset, edge) / determinant
    const alongEdge = cross(offset, direction) / determinant
    const cutTolerance = tolerance / length
    const edgeTolerance = tolerance / edgeLength
    if (alongCut < -cutTolerance || alongCut > 1 + cutTolerance
      || alongEdge < -edgeTolerance || alongEdge > 1 + edgeTolerance) continue

    let position = index + alongEdge
    let point = { x: a.x + alongEdge * edge.x, y: a.y + alongEdge * edge.y }
    if (alongEdge <= edgeTolerance) {
      position = index
      point = a
    } else if (alongEdge >= 1 - edgeTolerance) {
      position = (index + 1) % edgeCount
      point = b
    }
    if (!crossings.some(crossing => distance(point, crossing.point) <= tolerance)) crossings.push({ position, point })
  }
  return crossings
}

function boundaryArc(ring: Point[], from: Crossing, to: Crossing) {
  const edgeCount = ring.length - 1
  const stop = to.position <= from.position ? to.position + edgeCount : to.position
  const arc = [from.point]
  for (let index = Math.floor(from.position) + 1; index < stop; index++) arc.push(ring[index % edgeCount])
  return [...arc, to.point, from.point]
}

// Split along a finite chord so extending the line beyond the chosen clicks
// cannot accidentally cut a second part of a concave section.
export function splitSection(section: Section, start: Point, end: Point): Section[] {
  const [outside, ...holes] = section.rings
  if (distance(start, end) <= tolerance) throw new Error('Choose two different cut endpoints.')
  const crossings = boundaryCrossings(outside, start, end)
  if (crossings.length !== 2) throw new Error('Cross the selected section boundary exactly twice.')
  if (holes.some(hole => boundaryCrossings(hole, start, end).length)) {
    throw new Error('The cut touches an interior hole. Place it clear of the hole.')
  }
  const [first, second] = crossings
  const midpoint = { x: (first.point.x + second.point.x) / 2, y: (first.point.y + second.point.y) / 2 }
  if (!insidePolygon(midpoint, section.rings)) throw new Error('The cut must pass through the selected section.')

  const pieces = [[boundaryArc(outside, first, second)], [boundaryArc(outside, second, first)]]
  if (pieces.some(([ring]) => Math.abs(signedArea(ring)) < 0.0001)) {
    throw new Error('The cut only touches the edge. Move it farther into the section.')
  }
  for (const hole of holes) {
    const owner = pieces.find(([ring]) => insideRing(hole[0], ring))
    if (!owner) throw new Error('The cut would leave an interior ring outside both sections.')
    owner.push(hole)
  }
  return pieces.map((rings, index) => ({
    ...section,
    id: `${section.id}/${index === 0 ? 'a' : 'b'}`,
    rings,
  }))
}
