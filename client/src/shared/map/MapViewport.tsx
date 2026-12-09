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
  onMapClick?: (point: Point) => void
  onMapHover?: (point: Point) => void
}

type Drag = {
  pointerId: number
  previous: Point
  screenToMap: DOMMatrix
  onMove?: Props['onPrimaryDrag']
  clickStart?: Point
}

function pointerPoint(event: PointerEvent<SVGSVGElement>, screenToMap: DOMMatrix) {
  return new DOMPoint(event.clientX, event.clientY).matrixTransform(screenToMap)
}

function movedPastClick(event: PointerEvent<SVGSVGElement>, start: Point) {
  return Math.hypot(event.clientX - start.x, event.clientY - start.y) >= 4
}

export default function MapViewport({ frame, label, children, onPrimaryDrag, onMapClick, onMapHover }: Props) {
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
    let lastPan = -Infinity

    const handleWheel = (event: WheelEvent) => {
      const { deltaMode, deltaX, deltaY } = event
      if (event.metaKey || (deltaX === 0 && deltaY === 0)) return
      // Chrome and Firefox send touchpad pinches as Ctrl-modified wheel events.
      const pinch = event.ctrlKey
      event.preventDefault()
      if (drag.current) return
      const matrix = svg.getScreenCTM()
      if (!matrix) return
      const screenToMap = matrix.inverse()

      // Browsers use wheel events for both devices. A swipe usually starts with
      // sideways movement or small pixel steps, and can accelerate as it continues.
      const swipe = !pinch && (deltaX !== 0 || (deltaMode === WheelEvent.DOM_DELTA_PIXEL
        && (Math.abs(deltaY) < 40 || event.timeStamp - lastPan < 160)))
      if (swipe) lastPan = event.timeStamp

      let pixelsX = deltaX
      let pixelsY = deltaY
      if (deltaMode === WheelEvent.DOM_DELTA_LINE) {
        pixelsX *= 16
        pixelsY *= 16
      } else if (deltaMode === WheelEvent.DOM_DELTA_PAGE) {
        pixelsX *= svg.clientWidth
        pixelsY *= svg.clientHeight
      }

      if (!pinch && (swipe || event.shiftKey)) {
        // A direction vector (w = 0) uses the SVG scale without its translation.
        const delta = new DOMPoint(pixelsX, pixelsY, 0, 0).matrixTransform(screenToMap)
        setView(current => ({ ...current, x: current.x + delta.x, y: current.y + delta.y }))
        return
      }

      const zoomRate = pinch ? 0.01 : 0.002
      const factor = Math.exp(Math.max(-1, Math.min(1, pixelsY * zoomRate)))
      const anchor = new DOMPoint(event.clientX, event.clientY).matrixTransform(screenToMap)
      zoom(factor, anchor)
    }

    // Keep scrolling and pinch zoom on the map while the pointer is over it.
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
    const start = pointerPoint(event, screenToMap)
    const onMove = primaryButton && event.pointerType !== 'touch' ? onPrimaryDrag : undefined
    const clickStart = primaryButton && onMapClick ? { x: event.clientX, y: event.clientY } : undefined
    drag.current = { pointerId: event.pointerId, previous: start, screenToMap, onMove, clickStart }
    setPanning(!onMove && !clickStart)
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function moveDrag(event: PointerEvent<SVGSVGElement>) {
    const active = drag.current
    if (!active) {
      if (onMapHover) {
        const matrix = event.currentTarget.getScreenCTM()
        if (matrix) onMapHover(pointerPoint(event, matrix.inverse()))
      }
      return
    }
    if (active.pointerId !== event.pointerId) return
    if (active.clickStart) {
      if (!movedPastClick(event, active.clickStart)) return
      active.clickStart = undefined
      setPanning(!active.onMove)
    }
    // Keep the transform from drag-start so panning cannot affect the next delta.
    const current = pointerPoint(event, active.screenToMap)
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

  function finishDrag(event: PointerEvent<SVGSVGElement>) {
    const active = drag.current
    if (active?.pointerId !== event.pointerId) return
    stopDrag(event)
    if (active.clickStart && !movedPastClick(event, active.clickStart)) {
      onMapClick?.(pointerPoint(event, active.screenToMap))
    }
  }

  return (
    <div className={styles.viewport}>
      <svg
        ref={map}
        className={styles.map}
        style={{ cursor: panning ? 'grabbing' : onPrimaryDrag ? 'move' : onMapClick ? 'crosshair' : 'grab' }}
        viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
        role="img"
        aria-label={label}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={finishDrag}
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
