// OSM coordinates are longitude/latitude. The map uses local metres
// with east to the right and north up (negative SVG y).
export type Point = { x: number; y: number }
export type LonLat = { lon: number; lat: number }
export type Bounds = { west: number; south: number; east: number; north: number }
export type ViewBox = Point & { width: number; height: number }

export function metresPerDegree(latitude: number) {
  const radiansPerDegree = Math.PI / 180
  const equatorialRadius = 6378137
  const eccentricitySquared = 0.0066943799901413165
  const latitudeFactor = Math.sqrt(1 - eccentricitySquared * Math.sin(latitude * radiansPerDegree) ** 2)

  // WGS84 metres per degree at the centre, suitable for a neighbourhood extract.
  return {
    longitude: (equatorialRadius * Math.cos(latitude * radiansPerDegree) * radiansPerDegree) / latitudeFactor,
    latitude: (equatorialRadius * (1 - eccentricitySquared) * radiansPerDegree) / latitudeFactor ** 3,
  }
}

function localOrigin(bounds: Bounds) {
  const longitude = (bounds.west + bounds.east) / 2
  const latitude = (bounds.south + bounds.north) / 2
  return { longitude, latitude, metres: metresPerDegree(latitude) }
}

export function localProjection(bounds: Bounds) {
  const { longitude, latitude, metres } = localOrigin(bounds)
  return ({ lon, lat }: LonLat): Point => ({
    x: (lon - longitude) * metres.longitude,
    y: (latitude - lat) * metres.latitude,
  })
}

export function localUnprojection(bounds: Bounds) {
  const { longitude, latitude, metres } = localOrigin(bounds)
  return ({ x, y }: Point): LonLat => ({
    lon: longitude + x / metres.longitude,
    lat: latitude - y / metres.latitude,
  })
}

export function mapViewBox(bounds: Bounds, project: (coordinate: LonLat) => Point): ViewBox {
  const topLeft = project({ lon: bounds.west, lat: bounds.north })
  const bottomRight = project({ lon: bounds.east, lat: bounds.south })
  const width = Math.max(1, bottomRight.x - topLeft.x)
  const height = Math.max(1, bottomRight.y - topLeft.y)
  return { x: -width / 2, y: -height / 2, width, height }
}

export function fitView(frame: ViewBox): ViewBox {
  const padding = Math.max(frame.width, frame.height) * 0.035
  return {
    x: frame.x - padding,
    y: frame.y - padding,
    width: frame.width + 2 * padding,
    height: frame.height + 2 * padding,
  }
}

export function zoomView(view: ViewBox, factor: number, anchor: Point): ViewBox {
  return {
    x: anchor.x + (view.x - anchor.x) * factor,
    y: anchor.y + (view.y - anchor.y) * factor,
    width: view.width * factor,
    height: view.height * factor,
  }
}

