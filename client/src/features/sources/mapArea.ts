import { metresPerDegree, localProjection, mapViewBox } from '../../shared/map/mapCoordinates'
import type { Bounds, LonLat } from '../../shared/map/mapCoordinates'

export const paperSizes = {
  a5: { label: 'A5 landscape', width: 210, height: 148 },
  a4: { label: 'A4 landscape', width: 297, height: 210 },
}
export type PaperSize = keyof typeof paperSizes

export type AreaSelection = {
  mode: 'centre' | 'rectangle'
  coordinates: Record<'lat' | 'lon' | 'west' | 'south' | 'east' | 'north', string>
  paper: PaperSize
}

const sampleBounds: Bounds = { west: 17.1098, south: 48.1179, east: 17.1182, north: 48.1221 }
export const slovakCoverage: Bounds = { west: 16.8, south: 47.7, east: 22.6, north: 49.7 }
const maxAreaSide = 3000

export function initialArea(bounds: Bounds = sampleBounds): AreaSelection {
  return {
    mode: 'centre',
    paper: 'a5',
    coordinates: {
      lat: String(Number(((bounds.south + bounds.north) / 2).toFixed(7))),
      lon: String(Number(((bounds.west + bounds.east) / 2).toFixed(7))),
      west: String(bounds.west),
      south: String(bounds.south),
      east: String(bounds.east),
      north: String(bounds.north),
    },
  }
}

export function selectedArea(selection: AreaSelection, scale: number) {
  const { mode, coordinates, paper } = selection
  const number = (field: keyof AreaSelection['coordinates']) =>
    coordinates[field].trim() ? Number(coordinates[field]) : NaN
  const bounds = mode === 'centre'
    ? boundsFromCentre({ lat: number('lat'), lon: number('lon') }, paper, scale)
    : { west: number('west'), south: number('south'), east: number('east'), north: number('north') }
  return { bounds, ...validateArea(bounds) }
}

function sheetHalfExtent(latitude: number, paper: PaperSize, scale: number) {
  const metres = metresPerDegree(latitude)
  const size = paperSizes[paper]
  // Divide by 1000 for millimetres to metres, then by two for the distance to one edge.
  return {
    longitude: size.width * scale / (2000 * metres.longitude),
    latitude: size.height * scale / (2000 * metres.latitude),
  }
}

export function boundsFromCentre(centre: LonLat, paper: PaperSize, scale: number): Bounds {
  const margin = sheetHalfExtent(centre.lat, paper, scale)
  return {
    west: centre.lon - margin.longitude,
    south: centre.lat - margin.latitude,
    east: centre.lon + margin.longitude,
    north: centre.lat + margin.latitude,
  }
}

// Leave space around the centre so the selected sheet fits inside the coverage box.
export function centreLimits(paper: PaperSize, scale: number, latitude: number): Bounds {
  const { west, south, east, north } = slovakCoverage
  const size = paperSizes[paper]
  if (!Number.isSafeInteger(scale) || scale < 1 || size.width * scale / 1000 > maxAreaSide) {
    return slovakCoverage
  }

  const latitudeMargin = sheetHalfExtent(south, paper, scale).latitude
  const minLatitude = south + latitudeMargin
  const maxLatitude = north - latitudeMargin
  const centreLatitude = Number.isFinite(latitude)
    ? Math.max(minLatitude, Math.min(maxLatitude, latitude))
    : (minLatitude + maxLatitude) / 2
  const longitudeMargin = sheetHalfExtent(centreLatitude, paper, scale).longitude

  // Round inwards at the same precision used to request the sources.
  const precision = 10 ** 7
  return {
    west: Math.ceil((west + longitudeMargin) * precision) / precision,
    south: Math.ceil(minLatitude * precision) / precision,
    east: Math.floor((east - longitudeMargin) * precision) / precision,
    north: Math.floor(maxLatitude * precision) / precision,
  }
}

export function groundSize(bounds: Bounds) {
  const { width, height } = mapViewBox(bounds, localProjection(bounds))
  return { width, height }
}

export function validateArea(bounds: Bounds) {
  const { west, south, east, north } = bounds
  if (![west, south, east, north].every(Number.isFinite)) {
    throw new Error('Enter all coordinates as decimal degrees.')
  }
  if (west >= east || south >= north) {
    throw new Error('West must be smaller than east, and south must be smaller than north.')
  }
  // The chosen imagery service covers Slovakia. Border rectangles may contain blank imagery.
  if (west < slovakCoverage.west || east > slovakCoverage.east
    || south < slovakCoverage.south || north > slovakCoverage.north) {
    throw new Error('Choose a rectangle within the Slovak orthophoto service area.')
  }

  const size = groundSize(bounds)
  if (size.width < 10 || size.height < 10 || size.width > maxAreaSide || size.height > maxAreaSide) {
    throw new Error('Choose an area between 10 m and 3 km on each side.')
  }
  return size
}
