import { forwardRef, useImperativeHandle, useRef } from 'react'

export interface LabelItem {
  key: string
  x: number
  y: number
  title: string
  process: string
  /** Anchor is behind the visible surface (deep structure or far side). */
  hidden: boolean
  /** Where the anchor is relative to what the viewer can see. */
  depth: 'surface' | 'inner' | 'deep' | 'far' | 'fissure'
  color: string
}

export interface LabelLayerHandle {
  update: (items: LabelItem[], width: number, height: number, topInset?: number) => void
}

const MAX = 6

/**
 * DOM label overlay with leader lines. Updated imperatively from the render
 * loop (no React re-render per frame). Labels are pushed toward the side of
 * the view their anchor is on, kept inside the viewport and de-overlapped.
 */
export const LabelLayer = forwardRef<LabelLayerHandle>(function LabelLayer(_, ref) {
  const boxes = useRef<(HTMLDivElement | null)[]>([])
  const lines = useRef<(SVGLineElement | null)[]>([])
  const dots = useRef<(SVGCircleElement | null)[]>([])
  const cache = useRef<string[]>([])

  useImperativeHandle(ref, () => ({
    update(items, W, H, topInset = 6) {
      const compact = W < 520
      const placed: { i: number; side: 'l' | 'r'; x: number; y: number; w: number; h: number }[] = []
      for (let i = 0; i < MAX; i++) {
        const el = boxes.current[i]
        const line = lines.current[i]
        const dot = dots.current[i]
        if (!el || !line || !dot) continue
        const it = items[i]
        if (!it) {
          el.style.display = 'none'
          line.style.display = 'none'
          dot.style.display = 'none'
          cache.current[i] = ''
          continue
        }
        const sig = `${it.title}|${it.process}|${it.depth}|${compact}`
        if (cache.current[i] !== sig) {
          el.innerHTML = ''
          const t = document.createElement('div')
          t.className = 'lbl-title'
          t.textContent = it.title
          if (it.depth !== 'surface') {
            const d = document.createElement('span')
            d.className = 'lbl-depth'
            d.textContent = it.depth === 'deep' ? 'deep' : it.depth === 'inner' ? 'inner surface' : it.depth === 'fissure' ? 'in fissure' : 'far side'
            t.appendChild(d)
          }
          el.appendChild(t)
          if (it.process) {
            const p = document.createElement('div')
            p.className = 'lbl-proc'
            p.textContent = it.process
            el.appendChild(p)
          }
          el.classList.toggle('is-hidden', it.hidden)
          cache.current[i] = sig
        }
        el.style.display = 'block'
        el.style.setProperty('--accent', it.color)
        const w = el.offsetWidth
        const h = el.offsetHeight
        const side: 'l' | 'r' = it.x < W / 2 ? 'l' : 'r'
        const gap = compact ? 18 : 34
        let x = side === 'l' ? it.x - gap - w : it.x + gap
        x = Math.max(6, Math.min(W - w - 6, x))
        placed.push({ i, side, x, y: it.y - h / 2, w, h })
      }
      for (const side of ['l', 'r'] as const) {
        const col = placed.filter((p) => p.side === side).sort((a, b) => a.y - b.y)
        for (let k = 0; k < col.length; k++) {
          const minY = k === 0 ? topInset : col[k - 1].y + col[k - 1].h + 5
          col[k].y = Math.max(col[k].y, minY)
        }
        // push back up if we ran off the bottom (the left column stays clear of the colour legend)
        const bottomPad = side === 'l' ? (compact ? 78 : 82) : 6
        for (let k = col.length - 1; k >= 0; k--) {
          const maxY = k === col.length - 1 ? H - col[k].h - bottomPad : col[k + 1].y - col[k].h - 5
          col[k].y = Math.min(col[k].y, maxY)
        }
      }
      for (const p of placed) {
        const it = items[p.i]
        const el = boxes.current[p.i]!
        const line = lines.current[p.i]!
        const dot = dots.current[p.i]!
        el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`
        const ex = p.x + (it.x < p.x ? 0 : p.x + p.w < it.x ? p.w : p.w / 2)
        const ey = p.y + p.h / 2
        line.style.display = 'block'
        line.setAttribute('x1', it.x.toFixed(1))
        line.setAttribute('y1', it.y.toFixed(1))
        line.setAttribute('x2', ex.toFixed(1))
        line.setAttribute('y2', ey.toFixed(1))
        line.classList.toggle('is-hidden', it.hidden)
        dot.style.display = 'block'
        dot.setAttribute('cx', it.x.toFixed(1))
        dot.setAttribute('cy', it.y.toFixed(1))
        dot.classList.toggle('is-hidden', it.hidden)
        dot.style.setProperty('--accent', it.color)
      }
    },
  }))

  return (
    <div className="label-layer" aria-hidden="true">
      <svg className="label-lines">
        {Array.from({ length: MAX }, (_, i) => (
          <g key={i}>
            <line ref={(e) => { lines.current[i] = e }} style={{ display: 'none' }} />
            <circle r={3.5} ref={(e) => { dots.current[i] = e }} style={{ display: 'none' }} />
          </g>
        ))}
      </svg>
      {Array.from({ length: MAX }, (_, i) => (
        <div key={i} className="lbl" ref={(e) => { boxes.current[i] = e }} style={{ display: 'none' }} />
      ))}
    </div>
  )
})
