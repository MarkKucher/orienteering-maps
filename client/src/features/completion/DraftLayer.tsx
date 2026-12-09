import { memo, useId } from 'react'
import type { Point } from '../../shared/map/mapCoordinates'
import type { DraftFeature } from './draftMap'
import { areaSymbols, cssColor, lineSymbols } from './mapperSymbols'

function pathData(points: Point[]) {
  return 'M' + points.map(({ x, y }) => `${x},${y}`).join(' L')
}

function priority(feature: DraftFeature) {
  return feature.shape === 'area' ? areaSymbols[feature.kind].color : lineSymbols[feature.kind].color
}

// Keep the expensive paths independent of the opacity slider.
const DraftShapes = memo(function DraftShapes({ features, scale }: { features: DraftFeature[]; scale: number }) {
  const patternId = useId()
  const metres = (native: number) => native * scale / 1_000_000
  const pattern = areaSymbols.trees.pattern!
  const spacing = metres(pattern.spacing)
  const ordered = features.toSorted((a, b) => priority(b) - priority(a)
    || Number(a.shape === 'line') - Number(b.shape === 'line'))
  return (
    <>
      <defs>
        <pattern id={patternId} patternUnits="userSpaceOnUse" width={spacing} height={spacing}
          patternTransform={`rotate(${pattern.angle * 180 / Math.PI})`}>
          <rect width={spacing} height={spacing} fill={cssColor(areaSymbols.trees.color)} />
          <circle cx={spacing / 2} cy={spacing / 2} r={metres(pattern.radius)} fill={cssColor(pattern.color)} />
        </pattern>
      </defs>
      {ordered.map((feature, index) => {
        if (feature.shape === 'area') {
          const symbol = areaSymbols[feature.kind]
          const d = feature.rings.map(ring => pathData(ring) + ' Z').join(' ')
          return <path key={index} data-map-kind={feature.kind} d={d} fillRule="evenodd"
            fill={symbol.pattern ? `url(#${patternId})` : cssColor(symbol.color)} />
        }
        const symbol = lineSymbols[feature.kind]
        const d = pathData(feature.points)
        const dash = symbol.dash && `${metres(symbol.dash.length)} ${metres(symbol.dash.gap)}`
        return (
          <g key={index} data-map-kind={feature.kind} fill="none" strokeLinejoin="round">
            {symbol.border && <path d={d} stroke={cssColor(0)} strokeWidth={metres(symbol.width + 2 * symbol.border)} />}
            <path d={d} stroke={cssColor(symbol.color)} strokeWidth={metres(symbol.width)} strokeDasharray={dash} />
          </g>
        )
      })}
    </>
  )
})

export default function DraftLayer({ features, scale, opacity }: { features: DraftFeature[]; scale: number; opacity: number }) {
  return (
    <g opacity={opacity} aria-label="Drawn map layer">
      <DraftShapes features={features} scale={scale} />
    </g>
  )
}
