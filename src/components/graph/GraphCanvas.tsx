import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Maximize2, Minus, Plus } from 'lucide-react'
import { IconButton } from '@/components/ui/Button'
import type { GraphNode, GraphView, Point } from '@/services/graph/knowledgeGraph'
import { edgeColors, edgeDash, nodeColors } from '@/components/graph/graphStyle'
import { cx } from '@/utils/cx'

interface Transform {
  x: number
  y: number
  k: number
}

interface GraphCanvasProps {
  view: GraphView
  positions: Map<string, Point>
  focus: string
  selected: string | null
  onSelect: (node: GraphNode) => void
  onOpen: (node: GraphNode) => void
}

const clampScale = (value: number): number => Math.min(3, Math.max(0.3, value))

const truncate = (value: string, size: number): string => (value.length > size ? `${value.slice(0, size - 1)}…` : value)

export const GraphCanvas = ({ view, positions, focus, selected, onSelect, onOpen }: GraphCanvasProps) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 800, height: 560 })
  const [transform, setTransform] = useState<Transform>({ x: 0, y: 0, k: 1 })
  const pointers = useRef(new Map<number, Point>())
  const pinchStart = useRef<{ distance: number; k: number } | null>(null)
  const moved = useRef(false)

  useEffect(() => {
    const element = containerRef.current
    if (element === null) return
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect
      if (rect !== undefined) setSize({ width: rect.width, height: rect.height })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const fit = useCallback(() => {
    const points = [...positions.values()]
    if (points.length === 0) return
    const xs = points.map((point) => point.x)
    const ys = points.map((point) => point.y)
    const width = Math.max(...xs) - Math.min(...xs) + 200
    const height = Math.max(...ys) - Math.min(...ys) + 160
    const k = clampScale(Math.min(size.width / width, size.height / height, 1.4))
    const centerX = (Math.max(...xs) + Math.min(...xs)) / 2
    const centerY = (Math.max(...ys) + Math.min(...ys)) / 2
    setTransform({ x: -centerX * k, y: -centerY * k, k })
  }, [positions, size])

  useEffect(() => {
    fit()
  }, [fit])

  useEffect(() => {
    const element = containerRef.current
    if (element === null) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      setTransform((current) => ({ ...current, k: clampScale(current.k * (event.deltaY < 0 ? 1.1 : 0.9)) }))
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
  }, [])

  const zoom = (factor: number) => setTransform((current) => ({ ...current, k: clampScale(current.k * factor) }))

  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    moved.current = false
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      if (a !== undefined && b !== undefined) pinchStart.current = { distance: Math.hypot(a.x - b.x, a.y - b.y), k: transform.k }
    }
  }

  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const previous = pointers.current.get(event.pointerId)
    if (previous === undefined) return
    const next = { x: event.clientX, y: event.clientY }
    pointers.current.set(event.pointerId, next)
    if (pointers.current.size === 2 && pinchStart.current !== null) {
      const [a, b] = [...pointers.current.values()]
      if (a === undefined || b === undefined) return
      const distance = Math.hypot(a.x - b.x, a.y - b.y)
      const start = pinchStart.current
      setTransform((current) => ({ ...current, k: clampScale(start.k * (distance / start.distance)) }))
      moved.current = true
      return
    }
    const dx = next.x - previous.x
    const dy = next.y - previous.y
    if (Math.abs(dx) + Math.abs(dy) > 2) moved.current = true
    if (moved.current) {
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.setPointerCapture(event.pointerId)
      setTransform((current) => ({ ...current, x: current.x + dx, y: current.y + dy }))
    }
  }

  const onPointerUp = (event: ReactPointerEvent<SVGSVGElement>) => {
    pointers.current.delete(event.pointerId)
    if (pointers.current.size < 2) pinchStart.current = null
  }

  const highlighted = selected ?? focus
  const labelSize = 12 / Math.min(1, transform.k)
  const neighborIds = new Set(view.edges.filter((edge) => edge.source === highlighted || edge.target === highlighted).flatMap((edge) => [edge.source, edge.target]))

  return (
    <div ref={containerRef} className="relative h-full min-h-[420px] w-full overflow-hidden rounded-2xl border border-line bg-surface">
      <svg
        width={size.width}
        height={size.height}
        className="absolute inset-0 block cursor-grab touch-none select-none active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        role="img"
        aria-label="Mapa de conhecimento"
      >
        <g transform={`translate(${size.width / 2 + transform.x} ${size.height / 2 + transform.y}) scale(${transform.k})`}>
          {view.edges.map((edge) => {
            const a = positions.get(edge.source)
            const b = positions.get(edge.target)
            if (a === undefined || b === undefined) return null
            const active = edge.source === highlighted || edge.target === highlighted
            return (
              <line
                key={edge.id}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={edgeColors[edge.group]}
                strokeWidth={active ? 2 : 1.2}
                strokeDasharray={edgeDash[edge.group]}
                opacity={active ? 0.9 : 0.35}
              />
            )
          })}
          {view.nodes.map((node) => {
            const point = positions.get(node.id)
            if (point === undefined) return null
            const isFocus = node.id === focus
            const isSelected = node.id === selected
            const dimmed = !neighborIds.has(node.id) && node.id !== highlighted
            const radius = isFocus ? 16 : 10
            return (
              <g
                key={node.id}
                transform={`translate(${point.x} ${point.y})`}
                className={cx('cursor-pointer outline-none', dimmed && 'opacity-50')}
                tabIndex={0}
                role="button"
                aria-label={node.label}
                onClick={() => {
                  if (!moved.current) onSelect(node)
                }}
                onDoubleClick={() => onOpen(node)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') onOpen(node)
                  if (event.key === ' ') {
                    event.preventDefault()
                    onSelect(node)
                  }
                }}
              >
                <circle r={radius + 10} fill="transparent" />
                <circle r={radius} fill={nodeColors[node.type]} stroke={isSelected ? 'var(--color-ink)' : 'var(--color-surface)'} strokeWidth={isSelected ? 3 : 2} />
                <text y={radius + 14} textAnchor="middle" className="fill-ink font-medium" style={{ fontSize: labelSize, paintOrder: 'stroke', stroke: 'var(--color-surface)', strokeWidth: 3 }}>
                  {truncate(node.label, isFocus ? 32 : 22)}
                </text>
              </g>
            )
          })}
        </g>
      </svg>
      <div className="absolute right-3 bottom-3 flex flex-col gap-1.5 rounded-xl border border-line bg-surface p-1 shadow-[var(--shadow-soft)]">
        <IconButton icon={Plus} label="Aproximar" onClick={() => zoom(1.25)} />
        <IconButton icon={Minus} label="Afastar" onClick={() => zoom(0.8)} />
        <IconButton icon={Maximize2} label="Enquadrar" onClick={fit} />
      </div>
    </div>
  )
}
