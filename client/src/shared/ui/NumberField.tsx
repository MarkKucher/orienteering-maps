import { useState } from 'react'
import styles from './ui.module.scss'

type Props = {
  label: string
  unit: string
  value: number
  min?: number
  onChange: (value: number) => void
}

export default function NumberField({ label, unit, value, min, onChange }: Props) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <label className={styles.field}>
      {label}
      <span className={styles.fieldInput}>
        <input
          type="number"
          step="any"
          min={min}
          value={draft ?? value.toFixed(2)}
          onChange={event => {
            const input = event.currentTarget
            setDraft(input.value)
            if (Number.isFinite(input.valueAsNumber) && input.validity.valid) {
              onChange(input.valueAsNumber)
            }
          }}
          onBlur={() => setDraft(null)}
        />
        <span aria-hidden="true">{unit}</span>
      </span>
    </label>
  )
}
