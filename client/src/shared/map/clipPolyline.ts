import type { Point, ViewBox } from './mapCoordinates'

// Clip each segment to the frame. A line that leaves the frame and comes
// back can produce two separate paths.
export function clipPolyline(points: Point[], frame: ViewBox): Point[][] {
  const parts: Point[][] = []
  for (let index = 1; index < points.length; index++) {
    const a = points[index - 1]
    const b = points[index]
    const dx = b.x - a.x
    const dy = b.y - a.y
    if (dx === 0 && dy === 0) continue

    let start = 0
    let end = 1
    for (const [direction, distance] of [
      [-dx, a.x - frame.x], [dx, frame.x + frame.width - a.x],
      [-dy, a.y - frame.y], [dy, frame.y + frame.height - a.y],
    ]) {
      if (direction === 0 && distance < 0) {
        end = -1
        break
      }
      if (direction < 0) start = Math.max(start, distance / direction)
      if (direction > 0) end = Math.min(end, distance / direction)
    }
    if (start >= end) continue
    const first = start === 0 ? a : { x: a.x + start * dx, y: a.y + start * dy }
    const last = end === 1 ? b : { x: a.x + end * dx, y: a.y + end * dy }
    const part = parts.at(-1)
    const previous = part?.at(-1)
    if (previous && Math.hypot(previous.x - first.x, previous.y - first.y) < 1e-8) part!.push(last)
    else parts.push([first, last])
  }
  return parts
}
