import proj4 from 'proj4'
import { localUnprojection } from '../../shared/map/mapCoordinates'
import type { Bounds, Point } from '../../shared/map/mapCoordinates'
import type { AreaKind, DraftFeature, LineKind } from './draftMap'
import { areaSymbols, colors, lineSymbols, rgbChannels } from './mapperSymbols'

function colorXml({ name, cmyk }: typeof colors[number], id: number) {
  const [c, m, y, k] = cmyk
  const [r, g, b] = rgbChannels(id).map(value => value.toFixed(5))
  return `<color priority="${id}" name="${name}" c="${c}" m="${m}" y="${y}" k="${k}" opacity="1"><cmyk method="custom"/><rgb method="cmyk" r="${r}" g="${g}" b="${b}"/></color>`
}

function areaSymbolXml({ name, code, color, pattern }: typeof areaSymbols[AreaKind], id: number) {
  const trees = pattern ? `<pattern type="2" angle="${pattern.angle}" line_spacing="${pattern.spacing}" line_offset="0" offset_along_line="0" point_distance="${pattern.spacing}"><symbol type="1" code=""><point_symbol rotatable="true" inner_radius="${pattern.radius}" inner_color="${pattern.color}" outer_width="0" outer_color="-1" elements="0"/></symbol></pattern>` : ''
  return `<symbol type="4" id="${id}" code="${code}" name="${name}"><area_symbol inner_color="${color}" min_area="0" patterns="${pattern ? 1 : 0}">${trees}</area_symbol></symbol>`
}

function lineSymbolXml({ name, code, color, width, border, dash }: typeof lineSymbols[LineKind], id: number) {
  const outline = border ? `<borders><border color="0" width="${border}" shift="${border / 2}"/></borders>` : ''
  return `<symbol type="2" id="${id}" code="${code}" name="${name}"><line_symbol color="${color}" line_width="${width}" minimum_length="0" join_style="1" cap_style="0" dashed="${!!dash}" start_offset="0" end_offset="0" segment_length="4000" end_length="0" dash_length="${dash?.length ?? 0}" break_length="${dash?.gap ?? 0}" dashes_in_group="1" in_group_break_length="0" mid_symbols_per_spot="1" mid_symbol_distance="0">${outline}</line_symbol></symbol>`
}

function nativePath(points: Point[], project: (point: Point) => Point) {
  const path: Point[] = []
  for (const point of points) {
    const native = project(point)
    const previous = path.at(-1)
    if (native.x !== previous?.x || native.y !== previous?.y) path.push(native)
  }
  return path
}

function objectXml(feature: DraftFeature, symbol: number, project: (point: Point) => Point) {
  const area = feature.shape === 'area'
  const paths = (area ? feature.rings : [feature.points]).map(path => nativePath(path, project))
  const minimum = area ? 4 : 2
  if (paths[0].length < minimum) return ''

  const coords = paths.filter(path => path.length >= minimum).flatMap(path => {
    const first = path[0]
    const last = path[path.length - 1]
    const closed = first.x === last.x && first.y === last.y
    // Close the ring and end its part. The outer ring and holes share an object.
    return path.map(({ x, y }, index) => `<coord x="${x}" y="${y}"${closed && index === path.length - 1 ? ' flags="18"' : ''}/>`)
  })
  return `<object type="1" symbol="${symbol}"><coords count="${coords.length}">\n${coords.join('\n')}\n</coords><pattern rotation="0"><coord x="0" y="0"/></pattern></object>`
}

export function toXmap(features: DraftFeature[], bounds: Bounds, scale: number) {
  if (!Number.isSafeInteger(scale) || scale < 1) throw new Error('Choose a positive whole number for the map scale.')
  const lon = ((bounds.west + bounds.east) / 2).toFixed(9)
  const lat = ((bounds.south + bounds.north) / 2).toFixed(9)
  const spec = `+proj=tmerc +lat_0=${lat} +lon_0=${lon} +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs`
  const projection = proj4('EPSG:4326', spec)
  const unproject = localUnprojection(bounds)
  const nativeUnitsPerMetre = 1_000_000 / scale
  const project = (point: Point) => {
    const { lon, lat } = unproject(point)
    const [east, north] = projection.forward([lon, lat])
    const x = Math.round(east * nativeUnitsPerMetre)
    const y = Math.round(-north * nativeUnitsPerMetre)
    if (![x, y].every(coordinate => Number.isInteger(coordinate) && Math.abs(coordinate) <= 2_147_483_647)) {
      throw new Error('A feature is outside the coordinate range for this map scale.')
    }
    return { x, y }
  }

  const areaKinds = Object.keys(areaSymbols) as AreaKind[]
  const lineKinds = Object.keys(lineSymbols) as LineKind[]
  const symbols = [
    ...areaKinds.map((kind, index) => areaSymbolXml(areaSymbols[kind], index)),
    ...lineKinds.map((kind, index) => lineSymbolXml(lineSymbols[kind], areaKinds.length + index)),
  ]
  const objects = features.map(feature => {
    const id = feature.shape === 'area' ? areaKinds.indexOf(feature.kind) : areaKinds.length + lineKinds.indexOf(feature.kind)
    return objectXml(feature, id, project)
  }).filter(Boolean)
  if (!objects.length) throw new Error('There is no drawable geometry at this map scale.')

  return `<?xml version="1.0" encoding="UTF-8"?>
<map xmlns="http://openorienteering.org/apps/mapper/xml/v2" version="9">
<notes>Orienteering draft
Map data © OpenStreetMap contributors (ODbL), https://www.openstreetmap.org/copyright</notes>
<georeferencing scale="${scale}" declination="0" grivation="0">
  <projected_crs id="PROJ.4"><spec language="PROJ.4">${spec}</spec><parameter>${spec}</parameter><ref_point x="0" y="0"/></projected_crs>
  <geographic_crs id="Geographic coordinates"><spec language="PROJ.4">+proj=latlong +datum=WGS84</spec><ref_point_deg lat="${lat}" lon="${lon}"/></geographic_crs>
</georeferencing>
<colors count="${colors.length}">
${colors.map(colorXml).join('\n')}
</colors>
<barrier version="6" required="0.6.0">
<symbols count="${symbols.length}" id="Sprint draft">
${symbols.join('\n')}
</symbols>
<parts count="1" current="0"><part name="Orienteering draft"><objects count="${objects.length}">
${objects.join('\n')}
</objects></part></parts>
<view><map_view zoom="1" position_x="0" position_y="0"/></view>
</barrier>
</map>
`
}

export function downloadXmap(features: DraftFeature[], bounds: Bounds, scale: number) {
  const xml = toXmap(features, bounds, scale)
  const url = URL.createObjectURL(new Blob([xml], { type: 'application/xml' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `orienteering-${scale}.xmap`
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
