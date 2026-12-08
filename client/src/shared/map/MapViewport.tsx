import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent, ReactNode } from 'react'
import { Button } from '../ui/Button'
import { fitView, zoomView } from './mapCoordinates'
import type { Point, ViewBox } from './mapCoordinates'
import styles from './MapViewport.module.css'

type Props = {
  frame: ViewBox
  label: string
  children: ReactNode
  // An editor may handle left-drag. Right-drag and touch still pan.
  onPrimaryDrag?: (delta: Point) => void
}

type Drag = {
  pointerId: number
  previous: Point
  screenToMap: DOMMatrix
  onMove?: Props['onPrimaryDrag']
}

export default function MapViewport({ frame, label, children, onPrimaryDrag }: Props) {
  const fitted = fitView(frame)
  const fittedWidth = fitted.width
  const [view, setView] = useState(fitted)
  const [panning, setPanning] = useState(false)
  const map = useRef<SVGSVGElement>(null)
  const drag = useRef<Drag | null>(null)

  const zoom = useCallback((factor: number, anchor?: Point) => {
    setView(current => {
      const ratio = current.width / fittedWidth
      const nextRatio = Math.min(3, Math.max(0.03, ratio * factor))
      const centre = anchor ?? { x: current.x + current.width / 2, y: current.y + current.height / 2 }
      return zoomView(current, nextRatio / ratio, centre)
    })
  }, [fittedWidth])

  useEffect(() => {
    const svg = map.current
    if (!svg) return

    const handleWheel = (event: WheelEvent) => {
      const { deltaMode, deltaY } = event
      if (event.ctrlKey || event.metaKey || deltaY === 0) return
      event.preventDefault()
      if (drag.current) return
      const matrix = svg.getScreenCTM()
      if (!matrix) return

      let pixels = deltaY
      if (deltaMode === WheelEvent.DOM_DELTA_LINE) pixels *= 16
      if (deltaMode === WheelEvent.DOM_DELTA_PAGE) pixels *= svg.clientHeight
      const factor = Math.exp(Math.max(-1, Math.min(1, pixels * 0.002)))
      const anchor = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
      zoom(factor, anchor)
    }

    // Cancel page scrolling while the pointer is over the map.
    svg.addEventListener('wheel', handleWheel, { passive: false })
    return () => svg.removeEventListener('wheel', handleWheel)
  }, [zoom])

  function startDrag(event: PointerEvent<SVGSVGElement>) {
    const primaryButton = event.button === 0
    const rightButton = event.button === 2
    if ((!primaryButton && !rightButton) || drag.current) return
    const matrix = event.currentTarget.getScreenCTM()
    if (!matrix) return
    const screenToMap = matrix.inverse()
    const start = new DOMPoint(event.clientX, event.clientY).matrixTransform(screenToMap)
    const onMove = primaryButton && event.pointerType !== 'touch' ? onPrimaryDrag : undefined
    drag.current = { pointerId: event.pointerId, previous: start, screenToMap, onMove }
    setPanning(!onMove)
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function moveDrag(event: PointerEvent<SVGSVGElement>) {
    const active = drag.current
    if (!active || active.pointerId !== event.pointerId) return
    // Keep the transform from drag-start so panning cannot affect the next delta.
    const current = new DOMPoint(event.clientX, event.clientY).matrixTransform(active.screenToMap)
    const delta = { x: current.x - active.previous.x, y: current.y - active.previous.y }
    active.previous = current
    if (active.onMove) {
      active.onMove(delta)
    } else {
      setView(previous => ({ ...previous, x: previous.x - delta.x, y: previous.y - delta.y }))
    }
  }

  function stopDrag(event: PointerEvent<SVGSVGElement>) {
    if (drag.current?.pointerId !== event.pointerId) return
    drag.current = null
    setPanning(false)
  }

  return (
    <div className={styles.viewport}>
      <svg
        ref={map}
        className={styles.map}
        style={{ cursor: panning ? 'grabbing' : onPrimaryDrag ? 'move' : 'grab' }}
        viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
        role="img"
        aria-label={label}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerCancel={stopDrag}
        onLostPointerCapture={stopDrag}
        onContextMenu={event => event.preventDefault()}
      >
        {children}
      </svg>
      <span className={styles.north} title="True north">↑ N</span>
      <div className={styles.zoom} aria-label="Map navigation" role="group">
        <Button onClick={() => zoom(0.8)} aria-label="Zoom in">+</Button>
        <Button onClick={() => zoom(1.25)} aria-label="Zoom out">−</Button>
        <Button onClick={() => setView(fitted)}>Fit</Button>
      </div>
    </div>
  )
}
