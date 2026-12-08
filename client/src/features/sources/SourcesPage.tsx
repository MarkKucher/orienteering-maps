import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { Button, ButtonLink } from '../../shared/ui/Button'
import PageHeading from '../../shared/ui/PageHeading'
import Panel from '../../shared/ui/Panel'
import { defaultMapScale, loadMapSources } from '../../shared/map/mapSources'
import type { MapSources } from '../../shared/map/mapSources'
import type { Alignment } from '../alignment/alignment'
import { readAlignmentConfig } from '../alignment/alignmentConfig'
import CoordinateFields from './CoordinateFields'
import { initialArea, selectedArea } from './mapArea'
import { loadOnlineSources } from './onlineSources'
import styles from './SourcesPage.module.scss'

type Props = {
  sources: MapSources | null
  onLoad: (sources: MapSources, alignment?: Alignment) => void
}

export default function SourcesPage({ sources, onLoad }: Props) {
  const navigate = useNavigate()
  const [method, setMethod] = useState<'coordinates' | 'files'>('coordinates')
  const [selection, setSelection] = useState(() => initialArea(sources?.requestedBounds))
  const [scaleInput, setScaleInput] = useState(String(sources?.scale ?? defaultMapScale))
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const pending = useRef<AbortController | null>(null)
  useEffect(() => () => pending.current?.abort(), [])

  const scale = Number(scaleInput)
  let preview: ReturnType<typeof selectedArea> | undefined
  if (method === 'coordinates' && Number.isSafeInteger(scale) && scale > 0) {
    try {
      preview = selectedArea(selection, scale)
    } catch {
      // Show the validation message on submission, after the user finishes editing.
    }
  }

  function loadLocalFiles(form: FormData) {
    const map = form.get('map')
    const photo = form.get('photo')
    if (!(map instanceof File) || !(photo instanceof File) || !map.size || !photo.size) {
      throw new Error('Choose an OSM file and an aerial image.')
    }
    return loadMapSources({ data: map, name: map.name }, { data: photo, name: photo.name }, { scale })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current) return
    if (!Number.isSafeInteger(scale) || scale < 1) {
      setError('Enter a positive whole number for the map scale.')
      return
    }

    const form = new FormData(event.currentTarget)
    const request = new AbortController()
    pending.current = request
    setLoading(true)
    setError('')
    try {
      const configFile = form.get('alignment')
      const alignment = configFile instanceof File && configFile.name
        ? readAlignmentConfig(await configFile.text())
        : undefined
      if (request.signal.aborted) return
      const loaded = method === 'coordinates'
        ? await loadOnlineSources(selectedArea(selection, scale).bounds, scale, request.signal)
        : await loadLocalFiles(form)
      if (request.signal.aborted) {
        URL.revokeObjectURL(loaded.photo.url)
        return
      }
      onLoad(loaded, alignment)
      void navigate('/alignment')
    } catch (problem) {
      if (!request.signal.aborted) {
        setError(problem instanceof Error ? problem.message : 'Could not load the files.')
      }
    } finally {
      pending.current = null
      if (!request.signal.aborted) setLoading(false)
    }
  }

  return (
    <>
      <PageHeading title="Source files" description="Fetch a matching OSM extract and aerial image for an area in Slovakia, or open your own files." />
      <div className={styles.content}>
        <Panel aria-labelledby="load-sources">
          <h2 id="load-sources">Load map sources</h2>
          <form onSubmit={handleSubmit}>
            <fieldset className={styles.formFields} disabled={loading}>
              <div role="group" aria-label="Source method" className={styles.sourceMethods}>
                <Button aria-pressed={method === 'coordinates'} onClick={() => { setMethod('coordinates'); setError('') }}>
                  From coordinates
                </Button>
                <Button aria-pressed={method === 'files'} onClick={() => { setMethod('files'); setError('') }}>
                  From files
                </Button>
              </div>
              <label className={styles.field}>
                Map scale
                <span className={styles.scaleInput}>
                  <span aria-hidden="true">1:</span>
                  <input aria-describedby="scale-help" type="number" min="1" step="1" required
                    value={scaleInput} onChange={event => setScaleInput(event.currentTarget.value)} />
                </span>
              </label>
              <p id="scale-help" className={styles.hint}>
                {method === 'files' || selection.mode === 'rectangle'
                  ? 'Scale sets the size on paper. The source area stays the same.'
                  : 'The scale and paper size determine how much ground to load around the centre.'}
              </p>
              {method === 'coordinates' ? (
                <>
                  <CoordinateFields selection={selection} scale={scale} onChange={setSelection} />
                  {preview && (
                    <p className={styles.coverage}>
                      {Math.round(preview.width)} × {Math.round(preview.height)} m on the ground
                      {selection.mode === 'rectangle' && (
                        <> · {Math.round(preview.width * 1000 / scale)} × {Math.round(preview.height * 1000 / scale)} mm on paper</>
                      )}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <label className={styles.field}>
                    OSM map
                    <input type="file" name="map" accept=".osm,.xml,application/xml,text/xml" required />
                  </label>
                  <label className={styles.field}>
                    Aerial image
                    <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required />
                  </label>
                </>
              )}
              <label className={styles.field}>
                Alignment JSON (optional)
                <input type="file" name="alignment" accept=".json,application/json" />
              </label>
              <Button type="submit" variant="primary">
                {method === 'coordinates' ? 'Fetch and open alignment' : 'Load and open alignment'}
              </Button>
            </fieldset>
            {loading && <p className={styles.progress} role="status">
              {method === 'coordinates' ? 'Fetching OpenStreetMap and the orthophoto…' : 'Opening your files…'}
            </p>}
            {error && <p className={styles.error} role="alert">{error}</p>}
          </form>
        </Panel>
        {sources && (
          <Panel aria-labelledby="current-files">
            <h2 id="current-files">Current files</h2>
            <dl className={styles.files}>
              <dt>OSM map</dt><dd>{sources.mapName}</dd>
              <dt>Aerial image</dt><dd>{sources.photo.name}</dd>
              <dt>Map scale</dt><dd>1:{sources.scale.toLocaleString('en')}</dd>
            </dl>
            <ButtonLink to="/alignment">Return to alignment</ButtonLink>
          </Panel>
        )}
      </div>
    </>
  )
}
