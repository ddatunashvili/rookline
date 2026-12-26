import { useEffect, useState, useRef } from 'react'
import { Chess, Color, Square, Move, Piece } from 'chess.js'
import {
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Check,
  RotateCcw,
} from 'lucide-react'
import { side, opposite, label, pieces } from './core'
const files = 'abcdefgh'
const img = (p: Piece) => 'assets/' + p.color + p.type.toUpperCase() + '.svg'
const square = (x: number, y: number, flip: boolean) =>
  (files[flip ? 7 - x : x] + (flip ? 1 + y : 8 - y)) as Square
const point = (s: Square, flip: boolean) =>
  [files.indexOf(s[0]), 8 - Number(s[1])].map((n) => (flip ? 7 - n : n) * 100 + 50)
type Arrow = [Square, Square]
function ArrowShape({ a, flip }: { a: Arrow; flip: boolean }) {
  const [x, y] = point(a[0], flip),
    [u, v] = point(a[1], flip)
  const length = Math.hypot(u - x, v - y)
  if (!length) return <circle cx={x} cy={y} r="42" stroke="#ec634a" fill="none" strokeWidth="10" />
  return (
    <path
      transform={`translate(${x} ${y}) rotate(${(Math.atan2(v - y, u - x) * 180) / Math.PI})`}
      d={`M-3 -10 H${length - 34} v-17 L${length + 5} 0 l-39 27 v-17 H-3Z`}
      fill="#fca52d"
      opacity=".92"
    />
  )
}
type BoardProps = {
  b: Chess
  player?: Color
  score?: number
  onMove?: (m: Move) => void
  hint?: Move
  last?: Move
  bot?: string
  badge?: string
  focus?: Square
  premove?: string
  queue?: (lan?: string) => void
}
export function Board({
  b,
  player = 'w',
  score,
  onMove,
  hint,
  last = b.history({ verbose: true }).at(-1),
  bot = 'Opponent',
  badge = 'You',
  focus,
  premove,
  queue,
}: BoardProps) {
  const [reverse, flip] = useState(false),
    [sel, select] = useState<Square>(),
    [arrows, draw] = useState<Arrow[]>([]),
    [promotion, promote] = useState<Move[]>()
  const drag = useRef<
    { from: Square; x: number; y: number; right: boolean; prior?: Square } | undefined
  >(undefined)
  const [ghost, setGhost] = useState<{ x: number; y: number; from: Square }>()
  const ref = useRef<HTMLDivElement>(null)
  const flipped = (player === 'b') !== reverse,
    bottom = flipped ? 'b' : 'w',
    fen = b.fen()
  useEffect(() => {
    select(undefined)
    draw([])
    promote(undefined)
    drag.current = undefined
    setGhost(undefined)
  }, [fen, flipped])
  const mover = queue ? player : b.turn()
  const interactive = !!(onMove || queue)
  // A premove may depend on a capture, check or en passant opportunity.
  function candidates(square: Square) {
    if (!queue) return b.moves({ square, verbose: true })
    if (b.get(square)?.color !== player) return []
    const possible = new Map<string, Move>()
    const tmp = new Chess(fen)
    for (const reply of tmp.moves({ verbose: true })) {
      tmp.move(reply)
      if (tmp.get(square)?.color === player)
        for (const m of tmp.moves({ square, verbose: true })) possible.set(m.lan, m)
      tmp.undo()
    }
    return Array.from(possible.values())
  }
  const choices = sel ? candidates(sel) : []
  function deliver(m: Move) {
    if (queue) queue(m.lan)
    else onMove?.(m)
  }
  const at = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect(),
      x = Math.floor((8 * (e.clientX - r.left)) / r.width),
      y = Math.floor((8 * (e.clientY - r.top)) / r.height)
    if (x >= 0 && x < 8 && y >= 0 && y < 8) return square(x, y, flipped)
  }
  function down(e: React.PointerEvent) {
    const from = at(e)
    if (!from || promotion || !e.isPrimary) return
    e.preventDefault()
    ref.current!.setPointerCapture(e.pointerId)
    const right = e.button === 2
    if (right && queue && premove) {
      queue()
      select(undefined)
      return
    }
    drag.current = { from, x: e.clientX, y: e.clientY, right, prior: sel }
    if (right) return
    draw([])
    if (interactive && b.get(from)?.color === mover) select(from)
  }
  function motion(e: React.PointerEvent) {
    const d = drag.current
    if (!d || d.right || !interactive || b.get(d.from)?.color !== mover) return
    if (Math.hypot(d.x - e.clientX, d.y - e.clientY) > 4)
      setGhost({ x: e.clientX, y: e.clientY, from: d.from })
  }
  function up(e: React.PointerEvent) {
    const d = drag.current,
      to = at(e)
    drag.current = undefined
    setGhost(undefined)
    if (!d || !to) return
    if (d.right) {
      draw((arr) =>
        arr.some((a) => a[0] === d.from && a[1] === to)
          ? arr.filter((a) => a[0] !== d.from || a[1] !== to)
          : [...arr, [d.from, to]],
      )
      return
    }
    if (!interactive) return
    const from = d.from !== to ? d.from : d.prior
    const moves = from ? (from === sel ? choices : candidates(from)).filter((m) => m.to === to) : []
    if (moves.length) {
      select(undefined)
      if (moves.length > 1) promote(moves)
      else deliver(moves[0])
    } else select(b.get(to)?.color === mover && d.prior !== to ? to : undefined)
  }
  function row(c: Color) {
    const lost = b.history({ verbose: true }).filter((m) => m.captured && m.color === c)
    return (
      <div className="player">
        <span className={'avatar ' + c}>
          <img src={img({ color: c, type: 'p' })} />
        </span>
        <strong>{c === player ? badge : bot}</strong>
        <span>{side(c)}</span>
        {b.turn() === c && !b.isGameOver() && <i className="turn" />}
        <div className="lost">
          {lost.map((m, i) => (
            <img key={i} src={img({ color: opposite(c), type: m.captured! })} />
          ))}
        </div>
        {c === bottom && (
          <button className="icon" title="Flip board" onClick={() => flip(!reverse)}>
            <ArrowDownUp size={18} />
          </button>
        )}
        {c !== bottom && score != null && (
          <span className="numeric" title="White’s evaluation">
            {label(score)}
          </span>
        )}
      </div>
    )
  }
  return (
    <section className="stage">
      {row(opposite(bottom))}
      <div className="boardwrap">
        <div className={'eval ' + (flipped ? 'reverse' : '')} title="Evaluation for White">
          <div style={{ height: 50 + 46 * Math.tanh((score || 0) / 460) + '%' }} />
        </div>
        <div
          className="board"
          ref={ref}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={down}
          onPointerMove={motion}
          onPointerUp={up}
          onPointerCancel={() => {
            setGhost(undefined)
            drag.current = undefined
          }}
        >
          {Array.from({ length: 64 }, (_, i) => {
            const x = i % 8,
              y = i >> 3,
              s = square(x, y, flipped),
              p = b.get(s),
              legal = choices.find((m) => m.to === s)
            return (
              <div
                key={s}
                data-square={s}
                className={[
                  'sq',
                  (x + y) % 2 ? 'dark' : 'light',
                  last && (s === last.from || s === last.to) ? 'moved' : '',
                  s === sel || s === focus ? 'selected' : '',
                  p?.type === 'k' && p.color === b.turn() && b.inCheck() ? 'check' : '',
                  interactive && p?.color === mover ? 'grab' : '',
                  premove && [premove.slice(0, 2), premove.slice(2, 4)].includes(s) ? 'queued' : '',
                ].join(' ')}
              >
                {x === 0 && <span className="rank">{s[1]}</span>}
                {y === 7 && <span className="file">{s[0]}</span>}
                {p && ghost?.from !== s && (
                  <img alt={side(p.color) + ' ' + pieces[p.type]} src={img(p)} />
                )}
                {legal && <i className={p ? 'capture' : 'dot'} />}
              </div>
            )
          })}
          <svg className="arrows" viewBox="0 0 800 800">
            {arrows.map((a, i) => (
              <ArrowShape key={i} a={a} flip={flipped} />
            ))}
            {hint && <ArrowShape a={[hint.from, hint.to]} flip={flipped} />}
          </svg>
          {ghost && b.get(ghost.from) && (
            <img
              className="ghost"
              style={{ top: ghost.y, left: ghost.x }}
              src={img(b.get(ghost.from)!)}
            />
          )}
          {promotion && (
            <div className="promotion" onPointerDown={(e) => e.stopPropagation()}>
              {promotion.map((m) => (
                <button
                  key={m.promotion}
                  onClick={() => {
                    promote(undefined)
                    deliver(m)
                  }}
                >
                  <img src={img({ color: m.color, type: m.promotion! })} />
                </button>
              ))}
              <button onClick={() => promote(undefined)}>Cancel</button>
            </div>
          )}
        </div>
      </div>
      {row(bottom)}
    </section>
  )
}
export function MoveList({
  moves,
  index,
  jump,
  marks = [],
}: {
  moves: Move[]
  index: number
  jump?: (n: number) => void
  marks?: string[]
}) {
  const el = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const list = el.current,
      cur = list?.querySelector<HTMLElement>('.current')
    if (list) list.scrollTop = cur ? cur.offsetTop - list.clientHeight / 2 + 16 : 0
  }, [index])
  const offset = moves[0]?.color === 'b' ? 1 : 0
  return (
    <div className="moves" ref={el}>
      {!moves.length && <span>Moves will appear here</span>}
      {Array.from({ length: Math.ceil((moves.length + offset) / 2) }, (_, i) => (
        <div className="moveRow" key={i}>
          <span>{Number(moves[0].before.split(' ')[5]) + i}.</span>
          {[0, 1].map((j) => {
            const k = i * 2 + j - offset,
              m = moves[k]
            return m ? (
              <button
                key={j}
                className={(index === k + 1 ? 'current ' : '') + (marks[k] || '')}
                disabled={!jump}
                onClick={() => jump?.(k + 1)}
              >
                {m.san}
                {marks[k] === 'Blunder' ? (
                  ' ??'
                ) : marks[k] === 'Mistake' ? (
                  ' ?'
                ) : marks[k] === 'Best' ? (
                  <Check size={14} />
                ) : null}
              </button>
            ) : (
              <span key={j} />
            )
          })}
        </div>
      ))}
    </div>
  )
}
export function Steps({
  pos,
  end,
  jump,
  reset,
}: {
  pos: number
  end: number
  jump: (i: number) => void
  reset?: () => void
}) {
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        !bar.current?.offsetWidth ||
        document.querySelector('.workspace:not([hidden]) .overlay,#root > .overlay') ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        (e.target instanceof Element && e.target.closest('input,select,textarea,[contenteditable]'))
      )
        return
      const n = (
        { ArrowLeft: pos - 1, ArrowRight: pos + 1, Home: 0, End: end } as Record<string, number>
      )[e.key]
      if (n !== undefined) {
        e.preventDefault()
        if (n >= 0 && n <= end) jump(n)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [pos, end, jump])
  return (
    <div className="steps" ref={bar}>
      {reset && (
        <button title="Restart" onClick={reset}>
          <RotateCcw size={17} />
        </button>
      )}
      {[ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight].map((Icon, i) => (
        <button
          key={i}
          disabled={i < 2 ? !pos : pos === end}
          title={['First move', 'Previous move', 'Next move', 'Latest move'][i]}
          onClick={() => jump([0, pos - 1, pos + 1, end][i])}
        >
          {i === 2 && 'Next'}
          <Icon size={20} />
          {i === 1 && 'Prev'}
        </button>
      ))}
    </div>
  )
}
