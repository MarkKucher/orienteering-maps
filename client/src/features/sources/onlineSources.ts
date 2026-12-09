import { loadMapSources } from '../../shared/map/mapSources'
import type { Bounds } from '../../shared/map/mapCoordinates'
import { validateArea } from './mapArea'

const overpassUrl = 'https://ovp.dresel.systems/api/interpreter'
const orthoUrl = 'https://zbgisws.skgeodesy.sk/zbgis_ortofoto_wms/service.svc/get'

export async function loadOnlineSources(bounds: Bounds, scale: number, signal: AbortSignal) {
  // Both providers and the workspace use the same rectangle to seven decimal places.
  const requestedBounds = {
    west: Number(bounds.west.toFixed(7)),
    south: Number(bounds.south.toFixed(7)),
    east: Number(bounds.east.toFixed(7)),
    north: Number(bounds.north.toFixed(7)),
  }
  const { west, south, east, north } = requestedBounds
  const { width, height } = validateArea(requestedBounds)
  const pixelsPerMetre = 1600 / Math.max(width, height)

  // Include multipolygons and the ways and nodes needed to assemble their rings.
  const mapUrl = new URL(overpassUrl)
  const box = `${south},${west},${north},${east}`
  mapUrl.searchParams.set('data',
    `[out:xml][timeout:20];(way(${box});rel["type"="multipolygon"](${box}););(._;way(r););out body;node(w);out skel qt;`)

  // WMS 1.1.1 orders its WGS84 box west, south, east, north.
  const photoUrl = new URL(orthoUrl)
  photoUrl.search = new URLSearchParams({
    SERVICE: 'WMS',
    VERSION: '1.1.1',
    REQUEST: 'GetMap',
    LAYERS: '1',
    STYLES: '',
    SRS: 'EPSG:4326',
    BBOX: [west, south, east, north].join(','),
    WIDTH: String(Math.round(width * pixelsPerMetre)),
    HEIGHT: String(Math.round(height * pixelsPerMetre)),
    FORMAT: 'image/jpeg',
  }).toString()

  const downloads = new AbortController()
  const deadline = AbortSignal.timeout(35000)
  const requestSignal = AbortSignal.any([signal, deadline, downloads.signal])
  try {
    const [map, photo] = await Promise.all([
      fetchFile(mapUrl, 'OpenStreetMap', requestSignal),
      fetchFile(photoUrl, 'Slovak orthophoto service', requestSignal),
    ])
    if (map.type.startsWith('text/html')) {
      throw new Error('OpenStreetMap returned an error page. Try again or load local files.')
    }
    if (!photo.type.startsWith('image/')) {
      throw new Error('The orthophoto service did not return an image. Try a different area or load local files.')
    }
    return await loadMapSources(
      { data: map, name: 'selected-area.osm' },
      { data: photo, name: 'selected-area.jpg' },
      { scale, requestedBounds },
    )
  } finally {
    // Cancel the other download if either request failed.
    downloads.abort()
  }
}

async function fetchFile(url: URL, provider: string, signal: AbortSignal) {
  try {
    const response = await fetch(url, { signal })
    if (!response.ok) {
      throw new Error(`${provider} returned HTTP ${response.status}. Try again or load local files.`)
    }
    return await response.blob()
  } catch (error) {
    if (signal.reason instanceof DOMException && signal.reason.name === 'TimeoutError') {
      throw new Error(`${provider} took too long to respond. Try again or load local files.`)
    }
    if (error instanceof TypeError) {
      throw new Error(`Could not reach ${provider}. Check your connection or load local files.`)
    }
    throw error
  }
}
