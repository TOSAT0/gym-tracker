import { type KeyboardEvent, type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { zoomFactor } from '../lib/appearance'
import { DragIcon } from './icons'

type Props<T> = {
  items: T[]
  keyOf: (item: T) => string
  nameOf: (item: T) => string
  onMove: (from: number, to: number) => void
  children: (item: T, index: number) => ReactNode
}

type Drag = { from: number; to: number; offset: number; height: number }

/** Distance from the edges, in pixels, within which the list scrolls while dragging. */
const EDGE = 70

/** List reordered by dragging the handle, or with the arrow keys. */
export function SortableList<T>({ items, keyOf, nameOf, onMove, children }: Props<T>) {
  const list = useRef<HTMLUListElement>(null)
  const stop = useRef<() => void>(undefined)
  const [drag, setDrag] = useState<Drag>()

  useEffect(() => () => stop.current?.(), [])

  function start(event: PointerEvent, from: number) {
    const scroller = list.current?.closest('main')
    if (!list.current || !scroller || event.button !== 0 || stop.current) return
    const rows = [...list.current.children].map((row) => row.getBoundingClientRect())
    const { height } = rows[from]!
    const middles = rows.map((row) => row.top + row.height / 2)
    const { pointerId, clientY: startY } = event
    const startScroll = scroller.scrollTop
    let y = startY
    let current: Drag = { from, to: from, offset: 0, height }

    const update = () => {
      const offset = y - startY + scroller.scrollTop - startScroll
      const middle = middles[from]! + offset
      const to = middles.filter((other, index) => (index < from ? other < middle : index > from && other <= middle)).length
      current = { from, to, offset, height }
      setDrag(current)
    }
    const move = (next: globalThis.PointerEvent) => {
      if (next.pointerId !== pointerId) return
      y = next.clientY
      update()
    }
    const end = (next: globalThis.PointerEvent) => {
      if (next.pointerId !== pointerId) return
      stop.current?.()
      setDrag(undefined)
      if (next.type === 'pointerup' && current.to !== from) onMove(from, current.to)
    }
    const timer = setInterval(() => {
      const { top, bottom } = scroller.getBoundingClientRect()
      const before = scroller.scrollTop
      if (y < top + EDGE) scroller.scrollTop -= 8
      else if (y > bottom - EDGE) scroller.scrollTop += 8
      if (scroller.scrollTop !== before) update()
    }, 16)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    stop.current = () => {
      clearInterval(timer)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      stop.current = undefined
    }
    setDrag(current)
  }

  function moveWithKeys(event: KeyboardEvent, from: number) {
    const to = from + (event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0)
    if (to === from || to < 0 || to >= items.length) return
    event.preventDefault()
    onMove(from, to)
  }

  const shift = (index: number) => {
    if (!drag) return undefined
    const move = (distance: number) => `translateY(${distance / zoomFactor()}px)`
    if (index === drag.from) return move(drag.offset)
    if (index > drag.from && index <= drag.to) return move(-drag.height)
    if (index < drag.from && index >= drag.to) return move(drag.height)
    return undefined
  }

  return (
    <ul className={drag ? 'rows sortable dragging' : 'rows sortable'} ref={list}>
      {items.map((item, index) => (
        <li key={keyOf(item)} className={index === drag?.from ? 'dragged' : undefined} style={{ transform: shift(index) }}>
          <button
            type="button"
            className="drag-handle"
            aria-label={`Move ${nameOf(item)}`}
            onPointerDown={(event) => start(event, index)}
            onKeyDown={(event) => moveWithKeys(event, index)}
          >
            <DragIcon />
          </button>
          {children(item, index)}
        </li>
      ))}
    </ul>
  )
}
