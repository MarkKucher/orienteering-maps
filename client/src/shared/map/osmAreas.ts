import type { LonLat, Point } from './mapCoordinates'
import { insideRing, signedArea } from './polygon'

export type OsmTags = Record<string, string>
export type OsmArea = { id: string; sourceId: string; tags: OsmTags; rings: Point[][] }
export type OsmWay = { id: string; refs: string[]; tags: OsmTags; points: LonLat[] }

export function osmTags(element: Element): OsmTags {
  return Object.fromEntries([...element.querySelectorAll('tag[k][v]')].map(tag => [
    tag.getAttribute('k')!, tag.getAttribute('v')!,
  ]))
}

function isArea(tags: OsmTags) {
  if (tags.area) return tags.area === 'yes'
  if (tags.natural) return !['coastline', 'cliff', 'tree_row', 'ridge', 'arete', 'valley', 'tree'].includes(tags.natural)
  if (tags.waterway) return ['riverbank', 'dock', 'boatyard'].includes(tags.waterway)
  if (tags.highway) return ['rest_area', 'services'].includes(tags.highway)
  return Boolean(tags.building && tags.building !== 'no')
    || ['landuse', 'landcover', 'leisure', 'amenity', 'water', 'area:highway', 'aeroway'].some(key => Boolean(tags[key]))
}

// The members of an OSM ring may arrive in any order and direction.
function stitchRings(ways: OsmWay[]) {
  const pending = [...ways]
  const rings: LonLat[][] = []
  while (pending.length) {
    const first = pending.pop()!
    const points = [...first.points]
    let end = first.refs.at(-1)
    while (first.refs[0] !== end) {
      const index = pending.findIndex(way => way.refs[0] === end || way.refs.at(-1) === end)
      if (index < 0) return null
      const [next] = pending.splice(index, 1)
      const reversed = next.refs[0] !== end
      points.push(...(reversed ? next.points.toReversed() : next.points).slice(1))
      end = reversed ? next.refs[0] : next.refs.at(-1)
    }
    if (points.length < 4) return null
    rings.push(points)
  }
  return rings
}

function readMultipolygon(relation: Element, ways: Map<string, OsmWay>, project: (point: LonLat) => Point) {
  const outer: OsmWay[] = []
  const inner: OsmWay[] = []
  for (const member of relation.querySelectorAll('member[type="way"]')) {
    const role = member.getAttribute('role') || 'outer'
    if (role !== 'outer' && role !== 'inner') continue
    const way = ways.get(member.getAttribute('ref') ?? '')
    if (!way) return null
    const members = role === 'inner' ? inner : outer
    members.push(way)
  }
  const shells = stitchRings(outer)
  const holes = stitchRings(inner)
  if (!shells?.length || !holes) return null
  const polygons = shells.map(ring => [ring.map(project)])
  for (const hole of holes) {
    const ring = hole.map(project)
    const owners = polygons.filter(([shell]) => insideRing(ring[0], shell))
    const owner = owners.sort((a, b) => Math.abs(signedArea(a[0])) - Math.abs(signedArea(b[0])))[0]
    if (!owner) return null
    owner.push(ring)
  }
  return { polygons, outer }
}

export function readOsmAreas(document: XMLDocument, ways: OsmWay[], project: (point: LonLat) => Point) {
  const areas: OsmArea[] = []
  const waysById = new Map(ways.map(way => [way.id, way]))
  const representedWays = new Set<string>()
  for (const relation of document.querySelectorAll('osm > relation[id]')) {
    const relationTags = osmTags(relation)
    if (relationTags.type !== 'multipolygon') continue
    const result = readMultipolygon(relation, waysById, project)
    if (!result) continue
    // Older relations sometimes have their area tags on the outer way.
    const taggedOuter = isArea(relationTags) ? undefined : result.outer.find(way => isArea(way.tags))
    const tags = { ...taggedOuter?.tags, ...relationTags }
    const id = `relation/${relation.getAttribute('id')}`
    result.polygons.forEach((rings, index) => {
      areas.push({ id: result.polygons.length === 1 ? id : `${id}/${index + 1}`, sourceId: id, tags, rings })
    })
    for (const way of result.outer) {
      const repeatsArea = Object.entries(way.tags).some(([key, value]) => tags[key] === value && isArea({ [key]: value }))
      if (repeatsArea) representedWays.add(way.id)
    }
  }
  for (const { id, refs, points, tags } of ways) {
    if (representedWays.has(id) || refs.length < 4 || refs[0] !== refs.at(-1) || !isArea(tags)) continue
    const sourceId = `way/${id}`
    areas.push({ id: sourceId, sourceId, tags, rings: [points.map(project)] })
  }
  return areas
}
