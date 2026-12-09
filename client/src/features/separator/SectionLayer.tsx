import { memo } from 'react'
import { sectionKinds } from './sections'
import type { Section } from './sections'

export default memo(function SectionLayer({ sections, selectedId, transform }: {
  sections: Section[]
  selectedId: string
  transform: string
}) {
  const selected = sections.find(section => section.id === selectedId)
  const ordered = selected ? [...sections.filter(section => section !== selected), selected] : sections
  return (
    <g transform={transform} pointerEvents="none">
      {ordered.map(section => {
        const active = section === selected
        const path = section.rings.map(ring =>
          `M${ring.slice(0, -1).map(({ x, y }) => `${x},${y}`).join(' L')} Z`,
        ).join(' ')
        return <path key={section.id} data-section-id={section.id} d={path}
          fill={sectionKinds[section.kind].color} fillOpacity={active ? 0.4 : 0.18} fillRule="evenodd"
          stroke={active ? '#fff1af' : '#173c30'} strokeOpacity={active ? 1 : 0.65}
          strokeWidth={active ? 3 : 1} vectorEffect="non-scaling-stroke" />
      })}
    </g>
  )
})
