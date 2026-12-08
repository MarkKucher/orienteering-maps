import { readOsm } from './osm'
import type { OsmMap } from './osm'
import type { Bounds } from './mapCoordinates'

export const defaultMapScale = 4000

export type MapSources = {
  map: OsmMap
  mapName: string
  photo: { url: string; width: number; height: number; name: string }
  scale: number
  requestedBounds?: Bounds
}

// Local uploads and online downloads enter the same workspace here.
export async function loadMapSources(
  mapFile: { data: Blob; name: string },
  photoFile: { data: Blob; name: string },
  { scale = defaultMapScale, requestedBounds }: { scale?: number; requestedBounds?: Bounds } = {},
): Promise<MapSources> {
  const map = readOsm(await mapFile.data.text(), requestedBounds)
  const url = URL.createObjectURL(photoFile.data)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    return {
      map,
      mapName: mapFile.name,
      scale,
      requestedBounds,
      photo: { url, width: image.naturalWidth, height: image.naturalHeight, name: photoFile.name },
    }
  } catch {
    URL.revokeObjectURL(url)
    throw new Error('The aerial image could not be opened. Try a JPG, PNG, or WebP file.')
  }
}
