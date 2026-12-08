import { centreLimits, paperSizes, slovakCoverage } from './mapArea'
import type { AreaSelection, PaperSize } from './mapArea'
import styles from './SourcesPage.module.scss'

type Props = {
  selection: AreaSelection
  scale: number
  onChange: (selection: AreaSelection) => void
}

export default function CoordinateFields({ selection, scale, onChange }: Props) {
  const { mode, coordinates, paper } = selection
  const limits = mode === 'centre'
    ? centreLimits(paper, scale, coordinates.lat.trim() ? Number(coordinates.lat) : NaN)
    : slovakCoverage

  function coordinate(key: keyof AreaSelection['coordinates'], label: string, min: number, max: number) {
    return (
      <label className={styles.field} key={key}>
        {label}
        <input
          required
          type="number"
          inputMode="decimal"
          step="any"
          min={min}
          max={max}
          aria-describedby="coordinate-range"
          value={coordinates[key]}
          onChange={event => onChange({
            ...selection,
            coordinates: { ...coordinates, [key]: event.currentTarget.value },
          })}
        />
      </label>
    )
  }

  return (
    <>
      <fieldset className={styles.method}>
        <legend>Define area by</legend>
        <label>
          <input type="radio" name="area" checked={mode === 'centre'}
            onChange={() => onChange({ ...selection, mode: 'centre' })} />
          Centre point
        </label>
        <label>
          <input type="radio" name="area" checked={mode === 'rectangle'}
            onChange={() => onChange({ ...selection, mode: 'rectangle' })} />
          Rectangle edges
        </label>
      </fieldset>
      <div className={styles.coordinateGrid}>
        {mode === 'centre' ? (
          <>
            {coordinate('lat', 'Latitude', limits.south, limits.north)}
            {coordinate('lon', 'Longitude', limits.west, limits.east)}
          </>
        ) : (
          <>
            {coordinate('south', 'South latitude', limits.south, limits.north)}
            {coordinate('north', 'North latitude', limits.south, limits.north)}
            {coordinate('west', 'West longitude', limits.west, limits.east)}
            {coordinate('east', 'East longitude', limits.west, limits.east)}
          </>
        )}
      </div>
      <p className={styles.hint} id="coordinate-range">
        Slovak coverage box {slovakCoverage.south}°–{slovakCoverage.north}° N,
        {' '}{slovakCoverage.west}°–{slovakCoverage.east}° E.
        {mode === 'centre' && ' Centre limits leave room for the selected sheet.'}
      </p>
      {mode === 'centre' && (
        <label className={styles.field}>
          Paper size
          <select value={paper} onChange={event => onChange({ ...selection, paper: event.currentTarget.value as PaperSize })}>
            {Object.entries(paperSizes).map(([key, size]) => (
              <option key={key} value={key}>{size.label} ({size.width} × {size.height} mm)</option>
            ))}
          </select>
        </label>
      )}
    </>
  )
}
