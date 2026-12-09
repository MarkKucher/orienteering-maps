import polygonClipping from 'polygon-clipping'
import type { Polygon } from 'polygon-clipping'
import type { OsmMap } from '../../shared/map/osm'
import type { OsmArea, OsmTags } from '../../shared/map/osmAreas'
import { signedArea } from '../../shared/map/polygon'

export const sectionKinds = {
  open: { label: 'Open land', color: '#eccf64' },
  trees: { label: 'Open land with trees', color: '#b8cc64' },
  forest: { label: 'Forest', color: '#68a475' },
  vegetation: { label: 'Dense vegetation', color: '#399764' },
  paved: { label: 'Paving', color: '#d3a886' },
  building: { label: 'Building', color: '#989893' },
  water: { label: 'Water', color: '#6cb9db' },
  unclassified: { label: 'Unclassified', color: '#c9cbbf' },
}

export type SectionKind = keyof typeof sectionKinds
export type Section = OsmArea & { kind: SectionKind }

export function sectionKindFromTags(tags: OsmTags): SectionKind {
  if (tags.building && tags.building !== 'no') return 'building'
  if (tags.natural === 'water' || tags.water || tags.waterway === 'riverbank'
    || ['reservoir', 'basin'].includes(tags.landuse)) return 'water'
  if (tags.natural === 'wood' || tags.landuse === 'forest' || tags.landcover === 'trees') return 'forest'
  if (['orchard', 'vineyard'].includes(tags.landuse)) return 'trees'
  if (['scrub', 'heath'].includes(tags.natural)) return 'vegetation'
  if (tags.highway || tags['area:highway'] || tags.amenity === 'parking'
    || ['paved', 'asphalt', 'concrete', 'paving_stones'].includes(tags.surface)) return 'paved'
  if (['grass', 'meadow', 'farmland', 'village_green', 'recreation_ground'].includes(tags.landuse)
    || tags.natural === 'grassland' || tags.landcover === 'grass'
    || ['pitch', 'park', 'garden'].includes(tags.leisure)) return 'open'
  return 'unclassified'
}

export function sectionArea({ rings: [outside, ...holes] }: Section) {
  return Math.abs(signedArea(outside)) - holes.reduce((sum, hole) => sum + Math.abs(signedArea(hole)), 0)
}

// Keep sections in the original OSM layer's metres. The editor applies the
// current alignment when drawing them and converts clicks back into this space.
export function createSections({ areas, frame: { x, y, width, height } }: OsmMap) {
  const frame: Polygon = [[[x, y], [x + width, y], [x + width, y + height], [x, y + height], [x, y]]]
  const sections: Section[] = []
  for (const { id, sourceId, tags, rings } of areas) {
    const polygon: Polygon = rings.map(ring => ring.map(({ x, y }) => [x, y]))
    let pieces
    try {
      pieces = polygonClipping.intersection(polygon, frame)
    } catch {
      // An invalid source area should not prevent editing the other areas.
      continue
    }
    const kind = sectionKindFromTags(tags)
    pieces.forEach((piece, index) => {
      sections.push({
        id: pieces.length === 1 ? id : `${id}/clip${index + 1}`,
        sourceId,
        tags,
        kind,
        rings: piece.map(ring => ring.map(([x, y]) => ({ x, y }))),
      })
    })
  }
  return sections.sort((a, b) => sectionArea(b) - sectionArea(a))
}

export function sectionLabel(section: Section) {
  return `${section.tags.name || sectionKinds[section.kind].label} · ${section.id}`
}
