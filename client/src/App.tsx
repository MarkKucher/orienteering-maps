import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, NavLink, Route, Routes } from 'react-router'
import AlignmentPage from './features/alignment/AlignmentPage'
import { initialAlignment } from './features/alignment/alignment'
import type { Alignment } from './features/alignment/alignment'
import SourcesPage from './features/sources/SourcesPage'
import type { MapSources } from './shared/map/mapSources'
import styles from './App.module.css'

export default function App() {
  // Keep the loaded files and their registration available between routes.
  const [sources, setSources] = useState<MapSources | null>(null)
  const [alignment, setAlignment] = useState(initialAlignment)
  const photoUrl = sources?.photo.url

  useEffect(() => {
    if (photoUrl) return () => URL.revokeObjectURL(photoUrl)
  }, [photoUrl])

  function openSources(loaded: MapSources, configuration: Alignment = initialAlignment) {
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
          </nav>
        </div>
      </header>
      <main className={styles.content}>
        <Routes>
          <Route path="/" element={<SourcesPage sources={sources} onLoad={openSources} />} />
          <Route path="/alignment" element={
            <AlignmentPage sources={sources} alignment={alignment} setAlignment={setAlignment} />
          } />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </BrowserRouter>
  )
}
