import { sectionKindFromTags, sectionKinds } from '../separator/sections'
import type { SectionKind } from '../separator/sections'
import { localProjection } from '../../shared/map/mapCoordinates'
import type { Bounds } from '../../shared/map/mapCoordinates'
import { signedArea } from '../../shared/map/polygon'
import { lineKindFromTags } from './draftMap'
import type { DraftFeature, ImportedSections, LineKind } from './draftMap'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function list(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error('Expected an array of coordinates.')
  return value
}

export function readSections(text: string, fileName: string, bounds: Bounds): ImportedSections {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('The sections file is invalid JSON.')
  }
  if (!isRecord(data) || data.type !== 'FeatureCollection' || !Array.isArray(data.features)) {
    throw new Error('Choose a GeoJSON FeatureCollection saved from Rozbíjač.')
  }
  const project = localProjection(bounds)
  const features: DraftFeature[] = []
  let omittedAreas = 0
  let includesLines = false
  let areaCount = 0

  function readPath(value: unknown) {
    return list(value).map(position => {
      const [lon, lat] = list(position)
      if (typeof lon !== 'number' || typeof lat !== 'number'
        || !Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon) > 180 || Math.abs(lat) >= 90) {
        throw new Error('Expected WGS84 longitude and latitude.')
      }
      return project({ lon, lat })
    })
  }

  function readPolygon(value: unknown) {
    const rings = list(value).map(readPath)
    if (!rings.length || rings.some(ring => {
      const first = ring[0]
      const last = ring.at(-1)
      return ring.length < 4 || first.x !== last?.x || first.y !== last.y || Math.abs(signedArea(ring)) < 1e-8
    })) throw new Error('Expected a polygon with closed, non-empty rings.')
    return rings
  }

  for (const [index, feature] of data.features.entries()) {
    if (!isRecord(feature) || feature.type !== 'Feature') throw new Error(`Invalid GeoJSON feature ${index + 1}.`)
    const { geometry } = feature
    if (!isRecord(geometry)) continue
    const properties = isRecord(feature.properties) ? feature.properties : {}
    const tags = Object.fromEntries(Object.entries(properties).filter((entry): entry is [string, string] => typeof entry[1] === 'string'))
    try {
      if (geometry.type === 'Polygon' || geometry.type === 'MultiPolygon') {
        const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : list(geometry.coordinates)
        const kind = tags.kind === 'skip' ? 'unclassified'
          : Object.hasOwn(sectionKinds, tags.kind ?? '') ? tags.kind as SectionKind
            : sectionKindFromTags(tags)
        for (const polygon of polygons) {
          const rings = readPolygon(polygon)
          areaCount++
          if (kind === 'unclassified') omittedAreas++
          else features.push({ shape: 'area', kind, rings })
        }
      }
      // The prototype also saved roads and paths in the same file.
      if (geometry.type === 'LineString' || geometry.type === 'MultiLineString') {
        includesLines = true
        const paths = geometry.type === 'LineString' ? [geometry.coordinates] : list(geometry.coordinates)
        const explicit: Record<string, LineKind> = { road: 'road', path: 'path', water: 'stream', stream: 'stream' }
        const kind = Object.hasOwn(explicit, tags.kind) ? explicit[tags.kind] : lineKindFromTags(tags)
        for (const path of paths) {
          const points = readPath(path)
          if (points.length < 2) throw new Error('A line needs at least two positions.')
          if (kind && tags.kind !== 'skip') features.push({ shape: 'line', kind, points })
        }
      }
    } catch (problem) {
      const reason = problem instanceof Error ? problem.message : 'Invalid coordinates.'
      throw new Error(`GeoJSON feature ${index + 1}. ${reason}`)
    }
  }
  if (!areaCount) throw new Error('The GeoJSON file contains no sections.')
  return { features, omittedAreas, includesLines, fileName }
}
