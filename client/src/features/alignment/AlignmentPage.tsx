import { useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import AerialLayer from '../../shared/map/AerialLayer'
import MapViewport from '../../shared/map/MapViewport'
import OsmLayer from '../../shared/map/OsmLayer'
import type { Point } from '../../shared/map/mapCoordinates'
import type { MapSources } from '../../shared/map/mapSources'
import { Button, ButtonLink } from '../../shared/ui/Button'
import NumberField from '../../shared/ui/NumberField'
import PageHeading from '../../shared/ui/PageHeading'
import Panel from '../../shared/ui/Panel'
import { initialAlignment, layerTransform, minimumLayerScale, moveLayer } from './alignment'
import type { Alignment, AlignmentLayer, LayerAlignment } from './alignment'
import { downloadAlignmentConfig } from './alignmentConfig'
import styles from './AlignmentPage.module.scss'

type Props = {
  sources: MapSources | null
  alignment: Alignment
  setAlignment: Dispatch<SetStateAction<Alignment>>
}

export default function AlignmentPage({ sources, alignment, setAlignment }: Props) {
  const [selectedLayer, setSelectedLayer] = useState<AlignmentLayer>('photo')
  const [showPhoto, setShowPhoto] = useState(true)
  const [showOsm, setShowOsm] = useState(true)
  const layer = alignment[selectedLayer]
  const selectedLayerVisible = selectedLayer === 'photo' ? showPhoto : showOsm

  function updateLayer(changes: Partial<LayerAlignment>) {
    setAlignment(current => ({
      ...current,
      [selectedLayer]: { ...current[selectedLayer], ...changes },
    }))
  }

  function dragLayer(delta: Point) {
    if (!selectedLayerVisible) return
    setAlignment(current => ({
      ...current,
      [selectedLayer]: moveLayer(current[selectedLayer], delta),
    }))
  }

  return (
    <>
      <PageHeading title="Zarovnávač" description="Match landmarks in the aerial image and the OpenStreetMap layer." />
      {sources ? (
        <div className={styles.workspace}>
          <aside className={styles.sidebar} aria-label="Alignment controls">
            <Panel aria-labelledby="registration-heading">
              <div className={styles.cardHeading}>
                <h2 id="registration-heading">Layer alignment</h2>
                <Button onClick={() => updateLayer(initialAlignment[selectedLayer])}>Reset layer</Button>
              </div>
              <p className={styles.modeLabel}>Adjust layer</p>
              <div className={styles.modes} aria-label="Layer to adjust" role="group">
                <Button aria-pressed={selectedLayer === 'photo'} onClick={() => setSelectedLayer('photo')}>Aerial photo</Button>
                <Button aria-pressed={selectedLayer === 'osm'} onClick={() => setSelectedLayer('osm')}>OSM vectors</Button>
              </div>
              <p className={styles.dragHelp}>
                Left-drag to move the selected layer. Right-drag or swipe with two fingers to pan. Pinch or use the mouse wheel to zoom.
              </p>
              <div className={styles.fields} key={selectedLayer}>
                <NumberField label="East offset" unit="m" value={layer.east} onChange={east => updateLayer({ east })} />
                <NumberField label="North offset" unit="m" value={layer.north} onChange={north => updateLayer({ north })} />
                <NumberField label="Rotation" unit="° CW" value={layer.rotation} onChange={rotation => updateLayer({ rotation })} />
                <NumberField label="Layer scale" unit="×" min={minimumLayerScale} value={layer.scale}
                  onChange={scale => updateLayer({ scale })} />
              </div>
              <div className={styles.opacity}>
                <span><label htmlFor="layer-opacity">Layer opacity</label><output aria-hidden="true">{layer.opacity}%</output></span>
                <input id="layer-opacity" type="range" min="0" max="100" value={layer.opacity}
                  onChange={event => updateLayer({ opacity: event.currentTarget.valueAsNumber })} />
              </div>
              <div className={styles.configActions}>
                <Button variant="primary" onClick={() => downloadAlignmentConfig(alignment)}>Save alignment JSON</Button>
                <ButtonLink to="/separator">Continue to Rozbíjač</ButtonLink>
              </div>
            </Panel>
          </aside>

          <Panel className={styles.canvasCard} aria-labelledby="map-heading">
            <div className={styles.canvasHeader}>
              <h2 id="map-heading">Map overlay</h2>
              <div className={styles.layers} aria-label="Map layers" role="group">
                <label><input type="checkbox" checked={showPhoto} onChange={event => setShowPhoto(event.target.checked)} /> Aerial</label>
                <label><input type="checkbox" checked={showOsm} onChange={event => setShowOsm(event.target.checked)} /> OSM</label>
              </div>
            </div>
            <MapViewport
              key={sources.photo.url}
              frame={sources.map.frame}
              label="Registered aerial photograph and OpenStreetMap ways. Use the alignment fields for keyboard adjustments."
              onPrimaryDrag={dragLayer}
            >
              {showPhoto && (
                <AerialLayer
                  photo={sources.photo}
                  mapWidth={sources.map.frame.width}
                  transform={layerTransform(alignment.photo)}
                  opacity={alignment.photo.opacity / 100}
                />
              )}
              {showOsm && (
                <OsmLayer map={sources.map} opacity={alignment.osm.opacity / 100}
                  clipToFrame={!!sources.requestedBounds} transform={layerTransform(alignment.osm)} />
              )}
            </MapViewport>
            <footer className={styles.mapInfo} aria-live="polite">
              <span>{sources.mapName} · {sources.photo.name}</span>
              <span>1:{sources.scale.toLocaleString('en')}</span>
              <span>{sources.map.wayCount} OSM ways{sources.map.skippedWays > 0
                && ` · ${sources.map.skippedWays} incomplete ways skipped`}</span>
              <span>
                <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>
                {sources.requestedBounds && (
                  <> · <a href="https://www.gku.sk/gku/produkty-sluzby/zbgis/wms.html" target="_blank" rel="noreferrer">Orthophoto © GKÚ Bratislava</a></>
                )}
              </span>
            </footer>
          </Panel>
        </div>
      ) : (
        <Panel className={styles.empty}>
          <h2>Load your map sources first</h2>
          <p>Choose an OSM extract and an aerial image to start aligning them.</p>
          <ButtonLink to="/" variant="primary">Choose source files</ButtonLink>
        </Panel>
      )}
    </>
  )
}
