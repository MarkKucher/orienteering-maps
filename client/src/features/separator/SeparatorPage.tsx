import { useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { layerTransform, mapPointToLayer } from '../alignment/alignment'
import type { Alignment } from '../alignment/alignment'
import AerialLayer from '../../shared/map/AerialLayer'
import MapViewport from '../../shared/map/MapViewport'
import OsmLayer from '../../shared/map/OsmLayer'
import type { Point } from '../../shared/map/mapCoordinates'
import type { MapSources } from '../../shared/map/mapSources'
import { insidePolygon } from '../../shared/map/polygon'
import { Button, ButtonLink } from '../../shared/ui/Button'
import PageHeading from '../../shared/ui/PageHeading'
import Panel from '../../shared/ui/Panel'
import SectionLayer from './SectionLayer'
import { splitSection } from './sectionCut'
import { sectionArea, sectionKinds, sectionLabel } from './sections'
import type { Section, SectionKind } from './sections'
import { downloadSections } from './sectionsGeoJson'
import styles from './SeparatorPage.module.scss'

type Props = {
  sources: MapSources
  alignment: Alignment
  history: Section[][]
  setHistory: Dispatch<SetStateAction<Section[][]>>
}

export default function SeparatorPage({ sources, alignment, history, setHistory }: Props) {
  const [selectedId, setSelectedId] = useState('')
  const [cut, setCut] = useState<{ start?: Point } | null>(null)
  const [preview, setPreview] = useState<Point | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [showPhoto, setShowPhoto] = useState(true)
  const [showOsm, setShowOsm] = useState(true)
  const sections = history[history.length - 1]
  const selected = sections.find(section => section.id === selectedId)
  const osmTransform = layerTransform(alignment.osm)

  function selectSection(id: string) {
    setSelectedId(id)
    setCut(null)
    setPreview(null)
    setMessage('')
    setError('')
  }

  function handleMapClick(point: Point) {
    const localPoint = mapPointToLayer(point, alignment.osm)
    if (cut && selected) {
      if (!cut.start) {
        setCut({ start: localPoint })
        setError('')
        return
      }
      try {
        const pieces = splitSection(selected, cut.start, localPoint)
        const next = sections.flatMap(section => section === selected ? pieces : [section])
        setHistory(current => [...current, next])
        selectSection(pieces[0].id)
        setMessage('Section split. Select either piece to change its type.')
      } catch (problem) {
        setCut({})
        setPreview(null)
        setError(problem instanceof Error ? problem.message : 'Could not cut this section.')
      }
      return
    }

    // When mapped areas overlap, prefer the smaller section at the click.
    const matches = sections.filter(section => insidePolygon(localPoint, section.rings))
    matches.sort((a, b) => sectionArea(a) - sectionArea(b))
    selectSection(matches[0]?.id ?? '')
  }

  function changeKind(kind: SectionKind) {
    if (!selected || kind === selected.kind) return
    const next = sections.map(section => section === selected ? { ...section, kind } : section)
    setHistory(current => [...current, next])
    setError('')
    setMessage(`Section type set to ${sectionKinds[kind].label}.`)
  }

  function undo() {
    const previous = history.at(-2)
    if (!previous) return
    const restored = previous.find(section => section.id === selectedId || selectedId.startsWith(`${section.id}/`))
    setHistory(current => current.slice(0, -1))
    selectSection(restored?.id ?? '')
    setMessage('Last edit undone.')
  }

  return (
    <>
      <PageHeading title="Rozbíjač" description="Split and classify mapped sections using the aligned aerial image." />
      <div className={styles.workspace}>
        <aside className={styles.sidebar}>
          <Panel className={styles.controls} aria-labelledby="section-tools">
            <h2 id="section-tools">Section tools</h2>
            {sections.length ? (
              <>
                <label className={styles.field}>
                  Section
                  <select value={selected?.id ?? ''} disabled={!!cut}
                    onChange={event => selectSection(event.currentTarget.value)}>
                    <option value="">Click a section or choose one</option>
                    {sections.map(section => <option key={section.id} value={section.id}>{sectionLabel(section)}</option>)}
                  </select>
                </label>
                <label className={styles.field}>
                  Section type
                  <select value={selected?.kind ?? ''} disabled={!selected || !!cut}
                    onChange={event => changeKind(event.currentTarget.value as SectionKind)}>
                    <option value="" disabled>Select a section first</option>
                    {Object.entries(sectionKinds).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
                  </select>
                </label>
                <div className={styles.actions}>
                  {cut ? (
                    <Button onClick={() => selectSection(selectedId)}>Cancel cut</Button>
                  ) : (
                    <Button disabled={!selected} onClick={() => { setMessage(''); setError(''); setCut({}) }}>Draw a cut</Button>
                  )}
                  <Button disabled={history.length < 2} onClick={undo}>Undo last edit</Button>
                </div>
                {cut && (
                  <p role="status">{cut.start
                    ? 'Click the other side of the section to finish the cut.'
                    : 'Click just outside the selected section to start the cut.'}</p>
                )}
                {error && <p className={styles.error} role="alert">{error}</p>}
                {message && <p role="status">{message}</p>}
              </>
            ) : <p>This OSM extract has no editable areas. Load an extract that includes closed area ways or multipolygons.</p>}
            <Button variant="primary" disabled={!sections.length}
              onClick={() => downloadSections(sections, sources.map.bounds, alignment.osm, sources.scale)}>
              Save sections GeoJSON
            </Button>
            <ButtonLink to="/completion">Continue to Vyplňovač</ButtonLink>
            <ButtonLink to="/alignment">Back to Zarovnávač</ButtonLink>
          </Panel>
        </aside>
        <Panel className={styles.canvas} aria-labelledby="sections-map">
          <div className={styles.mapBar}>
            <h2 id="sections-map">Sections map</h2>
            <div className={styles.layers} role="group" aria-label="Map layers">
              <label><input type="checkbox" checked={showPhoto} onChange={event => setShowPhoto(event.target.checked)} /> Aerial</label>
              <label><input type="checkbox" checked={showOsm} onChange={event => setShowOsm(event.target.checked)} /> OSM</label>
            </div>
          </div>
          <MapViewport frame={sources.map.frame} label="Aligned aerial image, OSM vectors and editable sections"
            onMapClick={handleMapClick}
            onMapHover={cut?.start ? point => setPreview(mapPointToLayer(point, alignment.osm)) : undefined}>
            {showPhoto && <AerialLayer photo={sources.photo} mapWidth={sources.map.frame.width}
              transform={layerTransform(alignment.photo)} opacity={alignment.photo.opacity / 100} />}
            {showOsm && <OsmLayer map={sources.map} transform={osmTransform}
              opacity={alignment.osm.opacity / 100} clipToFrame={!!sources.requestedBounds} />}
            <SectionLayer sections={sections} selectedId={selectedId} transform={osmTransform} />
            {cut?.start && (
              <g transform={osmTransform} pointerEvents="none" stroke="#fff1af">
                {preview && <line x1={cut.start.x} y1={cut.start.y} x2={preview.x} y2={preview.y}
                  strokeWidth="2" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />}
                <circle cx={cut.start.x} cy={cut.start.y} r="2" fill="#173c30" vectorEffect="non-scaling-stroke" />
              </g>
            )}
          </MapViewport>
          <footer className={styles.mapBar}>
            <span>{sections.length} sections · 1:{sources.scale.toLocaleString('en')}</span>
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
