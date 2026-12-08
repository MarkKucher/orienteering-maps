import { useId } from 'react'
import type { OsmMap } from './osm'

export default function OsmLayer({ map, opacity = 1, clipToFrame = false, transform }: {
  map: OsmMap
  opacity?: number
  clipToFrame?: boolean
  transform?: string
}) {
  const clipId = useId()
  return (
    <g opacity={opacity} clipPath={clipToFrame ? `url(#${clipId})` : undefined}
      fill="none" strokeLinejoin="round" strokeLinecap="round">
      {clipToFrame && <clipPath id={clipId}><rect {...map.frame} fill="black" /></clipPath>}
      <g transform={transform}>
        <path d={map.otherPath} stroke="#1b4338" strokeWidth="2.7" vectorEffect="non-scaling-stroke" />
        <path d={map.otherPath} stroke="#f8ce6e" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />
        <path d={map.buildingPath} stroke="#15372e" strokeWidth="3" vectorEffect="non-scaling-stroke" />
        <path d={map.buildingPath} stroke="#baf4c7" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </g>
    </g>
  )
}
