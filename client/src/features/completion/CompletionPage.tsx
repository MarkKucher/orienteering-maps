import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { layerTransform } from '../alignment/alignment'
import type { Alignment } from '../alignment/alignment'
import type { Section } from '../separator/sections'
import AerialLayer from '../../shared/map/AerialLayer'
import MapViewport from '../../shared/map/MapViewport'
import OsmLayer from '../../shared/map/OsmLayer'
import type { MapSources } from '../../shared/map/mapSources'
import { Button, ButtonLink } from '../../shared/ui/Button'
import PageHeading from '../../shared/ui/PageHeading'
import Panel from '../../shared/ui/Panel'
import { createDraftMap } from './draftMap'
import type { ImportedSections } from './draftMap'
import DraftLayer from './DraftLayer'
import { readSections } from './importSections'
import styles from './CompletionPage.module.scss'

type Props = {
  sources: MapSources
  alignment: Alignment
  sections: Section[]
  imported: ImportedSections | null
  onImport: (file: ImportedSections | null) => void
}

function OpacitySlider({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className={styles.opacity}>
      <span>{label}<span aria-hidden="true">{value}%</span></span>
      <input type="range" min="0" max="100" value={value}
        onChange={event => onChange(event.currentTarget.valueAsNumber)} />
    </label>
  )
}

export default function CompletionPage({ sources, alignment, sections, imported, onImport }: Props) {
  const [aerialOpacity, setAerialOpacity] = useState(40)
  const [osmOpacity, setOsmOpacity] = useState(0)
  const [mapOpacity, setMapOpacity] = useState(100)
  const [importError, setImportError] = useState('')
  const [exportError, setExportError] = useState('')
  const [exporting, setExporting] = useState(false)
  const importRequest = useRef(0)
  const draft = useMemo(() => createDraftMap(sources.map, alignment.osm, sections, imported),
    [sources.map, alignment.osm, sections, imported])

  useEffect(() => () => { importRequest.current++ }, [])

  async function loadSections(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    if (!file) return
    // Let the same file be picked again after editing it.
    event.currentTarget.value = ''
    const request = ++importRequest.current
    setImportError('')
    try {
      const text = await file.text()
      if (request === importRequest.current) {
        onImport(readSections(text, file.name, sources.map.bounds))
        setExportError('')
      }
    } catch (problem) {
      if (request === importRequest.current) {
        setImportError(problem instanceof Error ? problem.message : 'Could not open the sections file.')
      }
    }
  }

  function useWorkspaceSections() {
    importRequest.current++
    onImport(null)
    setImportError('')
    setExportError('')
  }

  async function exportMap() {
    setExporting(true)
    setExportError('')
    try {
      const { downloadXmap } = await import('./xmap')
      downloadXmap(draft.features, sources.map.bounds, sources.scale)
    } catch (problem) {
      setExportError(problem instanceof Error ? problem.message : 'Could not export the Mapper file.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <>
      <PageHeading title="Vyplňovač" description="Preview the drawn map and export it to OpenOrienteering Mapper." />
      <div className={styles.workspace}>
        <aside className={styles.sidebar}>
          <Panel className={styles.controls} aria-labelledby="map-input">
            <h2 id="map-input">Sections</h2>
            <label className={styles.file}>
              Load sections GeoJSON
              <input type="file" accept=".geojson,.json,application/geo+json,application/json" onChange={loadSections} />
            </label>
            <p role="status">{imported?.fileName ?? 'Using sections from Rozbíjač'}</p>
            {importError && <p className={styles.error} role="alert">{importError}</p>}
            {imported && <Button onClick={useWorkspaceSections}>Use workspace sections</Button>}
            {draft.omittedAreas > 0 && <p>{draft.omittedAreas} sections without a drawing symbol are omitted.</p>}
          </Panel>
          <Panel className={styles.controls} aria-labelledby="preview-layers">
            <h2 id="preview-layers">Layer opacity</h2>
            <OpacitySlider label="Aerial image" value={aerialOpacity} onChange={setAerialOpacity} />
            <OpacitySlider label="OSM vectors" value={osmOpacity} onChange={setOsmOpacity} />
            <OpacitySlider label="Drawn map" value={mapOpacity} onChange={setMapOpacity} />
          </Panel>
          <Panel className={styles.controls}>
            <Button variant="primary" disabled={!draft.features.length || exporting} onClick={exportMap}>
              {exporting ? 'Preparing XMAP…' : 'Export Mapper file (.xmap)'}
            </Button>
            {exportError && <p className={styles.error} role="alert">{exportError}</p>}
            {!draft.features.length && <p>Classify a section in Rozbíjač or load a GeoJSON file with classified sections.</p>}
            <ButtonLink to="/separator">Back to Rozbíjač</ButtonLink>
          </Panel>
        </aside>
        <Panel className={styles.canvas} aria-labelledby="drawn-map-preview">
          <div className={styles.mapBar}>
            <h2 id="drawn-map-preview">Drawn map preview</h2>
            <span>1:{sources.scale.toLocaleString('en')} · {draft.features.length} objects</span>
          </div>
          <MapViewport frame={sources.map.frame} label="Drawn map with aerial and OSM reference layers">
            <AerialLayer photo={sources.photo} mapWidth={sources.map.frame.width}
              transform={layerTransform(alignment.photo)} opacity={aerialOpacity / 100} />
            <OsmLayer map={sources.map} transform={layerTransform(alignment.osm)}
              opacity={osmOpacity / 100} clipToFrame={!!sources.requestedBounds} />
            <DraftLayer features={draft.features} scale={sources.scale} opacity={mapOpacity / 100} />
          </MapViewport>
          <footer className={styles.mapBar}>
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>
            {sources.requestedBounds && (
              <a href="https://www.gku.sk/gku/produkty-sluzby/zbgis/wms.html" target="_blank" rel="noreferrer">Orthophoto © GKÚ Bratislava</a>
            )}
          </footer>
        </Panel>
      </div>
    </>
  )
}
