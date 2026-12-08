import { minimumLayerScale } from './alignment'
import type { Alignment, LayerAlignment } from './alignment'

const format = 'orienteering-alignment'
const version = 1

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function readLayer(value: unknown, name: string): LayerAlignment {
  const settings: Record<string, unknown> = isRecord(value) ? value : {}
  const { east, north, rotation, scale, opacity } = settings
  if (!isFiniteNumber(east) || !isFiniteNumber(north) || !isFiniteNumber(rotation)
    || !isFiniteNumber(scale) || scale < minimumLayerScale
    || !isFiniteNumber(opacity) || !Number.isInteger(opacity) || opacity < 0 || opacity > 100) {
    throw new Error(`The alignment JSON has invalid settings for the ${name} layer.`)
  }
  return { east, north, rotation, scale, opacity }
}

export function readAlignmentConfig(text: string): Alignment {
  let config: unknown
  try {
    config = JSON.parse(text)
  } catch {
    throw new Error('The alignment file is not valid JSON.')
  }
  if (!isRecord(config) || config.format !== format || config.version !== version || !isRecord(config.layers)) {
    throw new Error('Choose an alignment JSON saved by this version of Zarovnávač.')
  }
  return {
    photo: readLayer(config.layers.photo, 'aerial photo'),
    osm: readLayer(config.layers.osm, 'OSM'),
  }
}

export function downloadAlignmentConfig(alignment: Alignment) {
  const text = JSON.stringify({ format, version, layers: alignment }, null, 2) + '\n'
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'alignment.json'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
