import { layerPointToMap } from '../alignment/alignment'
import type { LayerAlignment } from '../alignment/alignment'
import type { Section, SectionKind } from '../separator/sections'
import { clipPolyline } from '../../shared/map/clipPolyline'
import type { Point } from '../../shared/map/mapCoordinates'
import type { OsmMap } from '../../shared/map/osm'
import type { OsmTags } from '../../shared/map/osmAreas'

export type AreaKind = Exclude<SectionKind, 'unclassified'>
export type LineKind = 'road' | 'path' | 'stream'
export type DraftArea = { shape: 'area'; kind: AreaKind; rings: Point[][] }
export type DraftLine = { shape: 'line'; kind: LineKind; points: Point[] }
export type DraftFeature = DraftArea | DraftLine
export type DraftMap = { features: DraftFeature[]; omittedAreas: number }
export type ImportedSections = DraftMap & { fileName: string; includesLines: boolean }

export function lineKindFromTags(tags: OsmTags): LineKind | undefined {
  if (tags.area === 'yes') return
  if (tags.waterway && !['riverbank', 'dock', 'boatyard', 'dam', 'weir'].includes(tags.waterway)) return 'stream'
  if (['path', 'footway', 'steps', 'bridleway', 'track', 'cycleway'].includes(tags.highway)) return 'path'
  if (tags.highway && !['proposed', 'construction', 'abandoned', 'platform', 'rest_area', 'services'].includes(tags.highway)) {
    return 'road'
  }
}

export function createDraftMap(
  map: OsmMap, alignment: LayerAlignment, sections: Section[], imported: ImportedSections | null,
): DraftMap {
  const align = (point: Point) => layerPointToMap(point, alignment)
  const features: DraftFeature[] = imported ? [...imported.features] : []
  let omittedAreas = imported?.omittedAreas ?? 0
  if (!imported) {
    for (const { kind, rings } of sections) {
      if (kind === 'unclassified') omittedAreas++
      else features.push({ shape: 'area', kind, rings: rings.map(ring => ring.map(align)) })
    }
  }
  if (!imported?.includesLines) {
    for (const { tags, points } of map.lineWays) {
      const kind = lineKindFromTags(tags)
      if (kind) {
        for (const part of clipPolyline(points, map.frame)) {
          features.push({ shape: 'line', kind, points: part.map(align) })
        }
      }
    }
  }
  return { features, omittedAreas }
}
