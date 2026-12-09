import { localProjection, mapViewBox } from './mapCoordinates'
import type { Bounds, LonLat, Point } from './mapCoordinates'
import { osmTags, readOsmAreas } from './osmAreas'
import type { OsmTags, OsmWay } from './osmAreas'

function readBounds(element: Element): Bounds | null {
  const values = ['minlon', 'minlat', 'maxlon', 'maxlat'].map((name) =>
    Number(element.getAttribute(name) ?? NaN),
  )
  const [west, south, east, north] = values
  if (!values.every(Number.isFinite) || west < -180 || east > 180
    || south <= -90 || north >= 90 || west >= east || south >= north) return null
  return { west, south, east, north }
}

export function readOsm(xml: string, requestedBounds?: Bounds) {
  const document = new DOMParser().parseFromString(xml, 'application/xml')
  if (document.querySelector('parsererror') || document.documentElement.localName !== 'osm') {
    throw new Error('Choose a valid OpenStreetMap XML file (.osm or .xml).')
  }
  if (requestedBounds && document.querySelector('osm > remark')) {
    throw new Error('OpenStreetMap returned an incomplete extract. Try a smaller area or load local files.')
  }

  const nodes = new Map<string, LonLat>()
  for (const node of document.querySelectorAll('osm > node')) {
    const id = node.getAttribute('id')
    const lon = Number(node.getAttribute('lon') ?? NaN)
    const lat = Number(node.getAttribute('lat') ?? NaN)
    if (id && Number.isFinite(lon) && Number.isFinite(lat) && Math.abs(lon) <= 180 && Math.abs(lat) < 90) {
      nodes.set(id, { lon, lat })
    }
  }

  // OSM ways reference node IDs. Do not join across a missing node.
  const ways: OsmWay[] = []
  let skippedWays = 0
  for (const way of document.querySelectorAll('osm > way')) {
    const refs = Array.from(way.querySelectorAll('nd'), node => node.getAttribute('ref') ?? '')
    const points = refs.flatMap(ref => {
      const location = nodes.get(ref)
      return location ? [location] : []
    })
    if (points.length < 2 || points.length !== refs.length) {
      skippedWays++
      continue
    }
    const id = way.getAttribute('id') ?? `imported-${ways.length + 1}`
    ways.push({ id, refs, points, tags: osmTags(way) })
  }
  if (ways.length === 0) {
    throw new Error('The OSM file has no drawable ways. Download an extract that includes ways and their nodes.')
  }

  // Exported bounds describe the chosen area more reliably than the tails of
  // roads that continue beyond it. Use the way coordinates when bounds are absent.
  const boundsElement = document.querySelector('osm > bounds')
  const bounds = requestedBounds ?? (boundsElement && readBounds(boundsElement)) ?? {
    west: Infinity, south: Infinity, east: -Infinity, north: -Infinity,
  }
  if (!Number.isFinite(bounds.west)) {
    for (const { points } of ways) {
      for (const { lon, lat } of points) {
        bounds.west = Math.min(bounds.west, lon)
        bounds.east = Math.max(bounds.east, lon)
        bounds.south = Math.min(bounds.south, lat)
        bounds.north = Math.max(bounds.north, lat)
      }
    }
  }
  const project = localProjection(bounds)
  const paths = { buildings: [] as string[], otherWays: [] as string[] }
  const lineWays: { points: Point[]; tags: OsmTags }[] = []
  for (const way of ways) {
    const points = way.points.map(project)
    const path = points.map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(3)},${y.toFixed(3)}`).join(' ')
    const building = 'building' in way.tags && way.tags.building !== 'no'
    paths[building ? 'buildings' : 'otherWays'].push(path)
    if (way.tags.highway || way.tags.waterway) lineWays.push({ points, tags: way.tags })
  }
  return {
    bounds,
    frame: mapViewBox(bounds, project),
    areas: readOsmAreas(document, ways, project),
    lineWays,
    buildingPath: paths.buildings.join(' '),
    otherPath: paths.otherWays.join(' '),
    wayCount: ways.length,
    skippedWays,
  }
}

export type OsmMap = ReturnType<typeof readOsm>
