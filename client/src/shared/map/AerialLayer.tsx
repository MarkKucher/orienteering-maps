import type { MapSources } from './mapSources'

export default function AerialLayer({ photo, mapWidth, transform, opacity = 1 }: {
  photo: MapSources['photo']
  mapWidth: number
  transform?: string
  opacity?: number
}) {
  // Start centred on the OSM frame and keep the photo's aspect ratio.
  const height = mapWidth * photo.height / photo.width
  return <image href={photo.url} x={-mapWidth / 2} y={-height / 2} width={mapWidth}
    height={height} transform={transform} opacity={opacity} />
}
