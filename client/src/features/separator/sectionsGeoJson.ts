import { layerPointToMap } from '../alignment/alignment'
import type { LayerAlignment } from '../alignment/alignment'
import { localUnprojection } from '../../shared/map/mapCoordinates'
import type { Bounds } from '../../shared/map/mapCoordinates'
import { signedArea } from '../../shared/map/polygon'
import type { Section } from './sections'

export function sectionsGeoJson(sections: Section[], bounds: Bounds, osmAlignment: LayerAlignment, scale: number) {
  const unproject = localUnprojection(bounds)
  return {
    type: 'FeatureCollection',
    mapScale: scale,
    attribution: '© OpenStreetMap contributors',
    features: sections.map(section => ({
      type: 'Feature',
      id: section.id,
      properties: { ...section.tags, sourceId: section.sourceId, kind: section.kind },
      geometry: {
        type: 'Polygon',
        coordinates: section.rings.map((ring, index) => {
          // Map Y points south. Reverse as needed for GeoJSON's right-hand rule.
          const reverse = index === 0 ? signedArea(ring) > 0 : signedArea(ring) < 0
          return (reverse ? ring.toReversed() : ring).map(point => {
            const { lon, lat } = unproject(layerPointToMap(point, osmAlignment))
            return [lon, lat]
          })
        }),
      },
    })),
  }
}

export function downloadSections(sections: Section[], bounds: Bounds, osmAlignment: LayerAlignment, scale: number) {
  const data = sectionsGeoJson(sections, bounds, osmAlignment, scale)
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/geo+json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'sections.geojson'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
