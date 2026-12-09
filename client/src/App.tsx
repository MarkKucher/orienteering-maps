import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, NavLink, Route, Routes } from 'react-router'
import AlignmentPage from './features/alignment/AlignmentPage'
import { initialAlignment } from './features/alignment/alignment'
import type { Alignment } from './features/alignment/alignment'
import SeparatorPage from './features/separator/SeparatorPage'
import { createSections } from './features/separator/sections'
import type { Section } from './features/separator/sections'
import SourcesPage from './features/sources/SourcesPage'
import type { MapSources } from './shared/map/mapSources'
import { ButtonLink } from './shared/ui/Button'
import PageHeading from './shared/ui/PageHeading'
import Panel from './shared/ui/Panel'
import styles from './App.module.css'

export default function App() {
  // Keep the loaded files, alignment, and section edits available between routes.
  const [sources, setSources] = useState<MapSources | null>(null)
  const [alignment, setAlignment] = useState(initialAlignment)
  const [sectionHistory, setSectionHistory] = useState<Section[][]>([])
  const photoUrl = sources?.photo.url

  useEffect(() => {
    if (photoUrl) return () => URL.revokeObjectURL(photoUrl)
  }, [photoUrl])

  function openSources(loaded: MapSources, configuration: Alignment = initialAlignment) {
    setSectionHistory([createSections(loaded.map)])
    setSources(loaded)
    setAlignment(configuration)
  }

  return (
    <BrowserRouter>
      <header className={styles.topbar}>
        <div className={styles.navRow}>
          <span className={styles.brand}>Orienteering Maps</span>
          <nav className={styles.nav} aria-label="Workspace">
            <NavLink to="/" end>Sources</NavLink>
            <NavLink to="/alignment">Zarovnávač</NavLink>
            <NavLink to="/separator">Rozbíjač</NavLink>
          </nav>
        </div>
      </header>
      <main className={styles.content}>
        <Routes>
          <Route path="/" element={<SourcesPage sources={sources} onLoad={openSources} />} />
          <Route path="/alignment" element={
            <AlignmentPage sources={sources} alignment={alignment} setAlignment={setAlignment} />
          } />
          <Route path="/separator" element={sources ? (
            <SeparatorPage key={sources.photo.url} sources={sources} alignment={alignment}
              history={sectionHistory} setHistory={setSectionHistory} />
          ) : (
            <>
              <PageHeading title="Rozbíjač" description="Split and classify mapped sections." />
              <Panel>
                <p>Load an OSM extract and aerial image to start editing sections.</p>
                <ButtonLink to="/" variant="primary">Choose source files</ButtonLink>
              </Panel>
            </>
          )} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </BrowserRouter>
  )
}
