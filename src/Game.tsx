import { useState, useMemo, useEffect, useRef } from 'react'
import { Chess, Color, Move } from 'chess.js'
import { Cpu, Undo2, Lightbulb, FileUp, Plus, Bookmark, ArrowRight, ScanSearch } from 'lucide-react'
import { Board, MoveList, Steps } from './Board'
import { Modal } from './Train'
import { Coach } from './Coach'
import { History } from 'lucide-react'
import {
  Props,
  initial,
  playable as books,
  parse,
  position,
  side,
  opposite,
  reason,
  outcome,
  sound,
  label,
  pieces,
} from './core'

export type Setup = { idx: number; player: Color; ply: number }
export type Game = { fen: string; moves: string[]; player: Color }
function fromPGN(raw: string, player: Color): Game {
  const b = new Chess()
  b.loadPgn(raw.trim())
  const moves = b.history(),
    fen = b.history({ verbose: true })[0]?.before || b.fen()
  if (!moves.length && fen === initial) throw Error()
  return { fen, moves, player }
}
function SetupForm({
  init,
  begin,
  close,
}: {
  init: Setup
  begin: (g: Game, level: number) => void
  close: () => void
}) {
  const [idx, select] = useState(init.idx),
    [ply, to] = useState(init.ply),
    [player, color] = useState(init.player),
    [skill, level] = useState(6),
    [raw, input] = useState(''),
    [invalid, error] = useState(false)
  return (
    <Modal title="New game" close={close}>
      <label>
        Play as
        <select value={player} onChange={(e) => color(e.target.value as Color)}>
          <option value="w">White</option>
          <option value="b">Black</option>
        </select>
      </label>
      <label>
        Stockfish skill · {skill} / 20
        <input
          type="range"
          min="0"
          max="20"
          value={skill}
          onChange={(e) => level(+e.target.value)}
        />
      </label>
      <label>
        Starting position
        <select
          value={idx}
          onChange={(e) => {
            const i = +e.target.value
            select(i)
            to(i >= 0 ? books[i].start + 1 : 0)
          }}
        >
          <option value="-1">Standard position</option>
          <option value="-2">Custom opening from PGN</option>
          {books.map((l, i) => (
            <option value={i} key={i}>
              {l.name} · {l.title}
            </option>
          ))}
        </select>
      </label>
      {idx >= 0 && (
        <label>
          Start after
          <select value={ply} onChange={(e) => to(+e.target.value)}>
            {books[idx].moves.map((m, i) => (
              <option key={i} value={i + 1}>
                {1 + (i >> 1)}
                {i % 2 ? '... ' : '. '}
                {m}
              </option>
            ))}
          </select>
        </label>
      )}
      {idx === -2 && (
        <textarea
          placeholder="1. e4 c5 2. Nf3 d6"
          value={raw}
          onChange={(e) => input(e.target.value)}
        />
      )}
      {invalid && <p className="warn">Use a valid PGN with an unfinished position.</p>}
      <button
        className="primary"
        onClick={() => {
          try {
            const g =
              idx === -2
                ? fromPGN(raw, player)
                : { fen: initial, moves: idx < 0 ? [] : books[idx].moves.slice(0, ply), player }
            if (position(g.moves, g.fen).isGameOver()) throw Error()
            begin(g, skill)
          } catch {
            error(true)
          }
        }}
      >
        Start game <ArrowRight />
      </button>
    </Modal>
  )
}
type Entry = Game & { id: string; name: string; time: number }
function archive(): Entry[] {
  try {
    return JSON.parse(localStorage.getItem('rook-games') || '[]')
  } catch {
    return []
  }
}
function saveGame(g: Game, id: string, name: string) {
  const list = archive().filter((row) => row.id !== id)
  if (g.moves.length) list.unshift({ ...g, id, name, time: Date.now() })
  try {
    localStorage.setItem('rook-games', JSON.stringify(list.slice(0, 100)))
  } catch {
    return false
  }
  return true
}
function HistoryList({ open, close }: { open: (g: Game) => void; close: () => void }) {
  const [q, filter] = useState('')
  const list = archive().filter((r) =>
    (r.name + ' ' + r.moves.join(' ')).toLowerCase().includes(q.toLowerCase().trim()),
  )
  return (
    <Modal title="My games" close={close}>
      <input
        autoFocus
        value={q}
        placeholder="Find players, openings or moves"
        onChange={(e) => filter(e.target.value)}
      />
      <div className="gameList">
        {!list.length && (
          <p>{q ? 'No matching games.' : 'Play a game or import a PGN to save it here.'}</p>
        )}
        {list.map((r) => (
          <button key={r.id} onClick={() => open({ fen: r.fen, player: r.player, moves: r.moves })}>
            <b>{r.name}</b>
            <small>
              {new Date(r.time).toLocaleString()} · {r.moves.length} plies
            </small>
            <span>{r.moves.slice(0, 10).join(' ')}</span>
          </button>
        ))}
      </div>
    </Modal>
  )
}
const empty: Game = { fen: initial, moves: [], player: 'w' }
export function Play({
  request,
  active,
  review,
}: {
  request?: Setup
  active: boolean
  review: (g: Game) => void
}) {
  const [queued, queue] = useState<string>()
  const id = useRef(crypto.randomUUID())
  const [storageError, storage] = useState(false)
  const [g, game] = useState<Game>(empty),
    [floor, lock] = useState(0),
    [skill, level] = useState(6),
    [setup, open] = useState(false),
    [help, hint] = useState(false),
    [result, set] = useState<Evaluation>(),
    [failure, err] = useState(false),
    [attempt, retry] = useState(0),
    [view, jump] = useState(0)
  useEffect(() => {
    if (request) open(true)
  }, [request])
  const b = useMemo(() => position(g.moves, g.fen), [g]),
    len = g.moves.length,
    back = view !== len
  const display = useMemo(() => (back ? position(g.moves.slice(0, view), g.fen) : b), [b, view])
  const fen = display.fen(),
    end = outcome(b),
    thinking = !end && b.turn() !== g.player
  useEffect(() => {
    if (!g.moves.length && g === empty) return
    storage(!saveGame(g, id.current, 'Stockfish ' + skill + ' · You as ' + side(g.player)))
  }, [g, skill])
  useEffect(() => {
    if (back || setup || end || !active) queue(undefined)
  }, [back, setup, end, active])
  useEffect(() => {
    if (!queued) return
    const cancel = (e: KeyboardEvent) => {
      if (e.key === 'Escape') queue(undefined)
    }
    window.addEventListener('keydown', cancel)
    return () => window.removeEventListener('keydown', cancel)
  }, [queued])
  function push(m: Move) {
    game({ ...g, moves: [...g.moves, m.san] })
    jump(len + 1)
    sound(!!m.captured)
    hint(false)
    set(undefined)
  }
  useEffect(() => {
    let alive = true
    err(false)
    set(undefined)
    if (!active || setup) return
    const bot = thinking && !back
    if (!thinking && queued && !back && !end) {
      const premove = b.moves({ verbose: true }).find((m) => m.lan === queued)
      if (premove) {
        const t = setTimeout(() => {
          queue(undefined)
          push(premove)
        }, 170)
        return () => clearTimeout(t)
      }
      queue(undefined)
      return
    }
    // Give both clicks and drags time to land, even on low engine levels.
    Promise.all([
      window.rook.search(fen, bot ? skill : undefined),
      bot ? new Promise((resolve) => setTimeout(resolve, 1400)) : null,
    ])
      .then(([r]) => {
        if (!alive) return
        set(r)
        if (bot) {
          const m = parse(fen, r.best)
          if (m) push(m)
          else err(true)
        }
      })
      .catch(() => alive && err(true))
    return () => {
      alive = false
    }
  }, [g, active, setup, skill, view, attempt, thinking ? undefined : queued])
  // Even at mate or stalemate the turn identifies who made the last move.
  const take = len - (b.turn() === g.player ? 2 : 1)
  const canUndo = take >= floor
  return (
    <>
      <Board
        b={display}
        bot={'Stockfish · ' + skill}
        player={g.player}
        premove={queued}
        queue={!back && thinking && !setup ? queue : undefined}
        onMove={!back && !thinking && !queued && !end && !setup ? push : undefined}
        score={result?.cp}
        hint={!back && help ? parse(fen, result?.best) : undefined}
      />
      <section className="panel">
        <div className="body playBody">
          <div className="line">
            <h2>Play</h2>
            <button onClick={() => open(true)}>
              <Plus /> New game
            </button>
          </div>
          <div className="engine">
            <Cpu />
            <div>
              <h3>Stockfish 17</h3>
              <small>
                Skill {skill} of 20 · You play {side(g.player)}
              </small>
            </div>
          </div>
          <div className="coach">
            <h3>
              {back
                ? 'Viewing history'
                : end || (thinking ? 'Stockfish is thinking…' : 'Your move')}
            </h3>
            {storageError && <p className="warn">Game history could not be saved.</p>}
            {queued ? (
              <button onClick={() => queue(undefined)}>Cancel premove · {queued}</button>
            ) : thinking && !back && !failure ? (
              <p>Move now to queue a premove. Right-click to cancel.</p>
            ) : failure ? (
              <button onClick={() => retry(attempt + 1)}>Engine unavailable · Retry</button>
            ) : (
              <p>
                {back
                  ? 'Return to the latest move to play.'
                  : end
                    ? 'Review this game to study key moments.'
                    : help && result?.best
                      ? reason(parse(fen, result.best)!)
                      : b.inCheck()
                        ? 'Your king is in check.'
                        : side(b.turn()) + ' to move'}
              </p>
            )}
          </div>
          <MoveList moves={b.history({ verbose: true })} index={view} jump={jump} />
          <Steps pos={view} end={len} jump={jump} />
          <div className="actions">
            {back ? (
              <button onClick={() => jump(len)}>Resume</button>
            ) : (
              <>
                <button
                  disabled={!canUndo}
                  onClick={() => {
                    queue(undefined)
                    const n = take
                    game({ ...g, moves: g.moves.slice(0, n) })
                    jump(n)
                    hint(false)
                  }}
                >
                  <Undo2 />
                  Take back
                </button>
                <button disabled={!!end || thinking || !result} onClick={() => hint(!help)}>
                  <Lightbulb />
                  {help ? 'Hide hint' : 'Hint'}
                </button>
              </>
            )}
          </div>
          <button className="primary" disabled={!len} onClick={() => review(g)}>
            <ScanSearch /> Review game
          </button>
        </div>
      </section>
      {setup && (
        <SetupForm
          init={request || { idx: -1, ply: 0, player: g.player }}
          close={() => open(false)}
          begin={(g, k) => {
            id.current = crypto.randomUUID()
            queue(undefined)
            level(k)
            game(g)
            lock(g.moves.length)
            jump(g.moves.length)
            hint(false)
            open(false)
          }}
        />
      )}
    </>
  )
}
function grade(m: Move, before?: Evaluation, after?: Evaluation) {
  if (!before || !after) return ''
  if (before.best === m.lan) return 'Best'
  const value = (n: number) => Math.max(-1400, Math.min(1400, n))
  const loss = (value(before.cp) - value(after.cp)) * (m.color === 'w' ? 1 : -1)
  return loss >= 200 ? 'Blunder' : loss >= 90 ? 'Mistake' : loss >= 45 ? 'Inaccuracy' : 'Good'
}
function explanation(m: Move, prev: Evaluation, after: Evaluation) {
  const best = parse(m.before, prev.best),
    reply = parse(m.after, after.best)
  if (!best) return outcome(new Chess(m.after))
  if (m.lan === prev.best) return reason(m)
  const threat = reply
    ? reply.san.endsWith('#')
      ? ' It allows mate with ' + reply.san + '.'
      : reply.captured
        ? ' ' +
          side(reply.color) +
          ' can take the ' +
          pieces[reply.captured] +
          ' with ' +
          reply.san +
          '.'
        : ' ' + side(reply.color) + ' can reply ' + reply.san + '.'
    : ''
  return (
    'After ' +
    m.san +
    ', the evaluation changes from ' +
    label(prev.cp) +
    ' to ' +
    label(after.cp) +
    '.' +
    threat +
    ' Better is ' +
    best.san +
    '. ' +
    reason(best)
  )
}
export function Review({
  s,
  update,
  request,
  active,
  practice,
}: { request?: Game; active: boolean; practice: (fen: string) => void } & Props) {
  const [g, game] = useState<Game>(empty),
    [view, jump] = useState(0),
    [scores, results] = useState<Evaluation[]>([]),
    [raw, input] = useState(''),
    [invalid, error] = useState(''),
    [modal, open] = useState(false),
    [before, preview] = useState(false),
    [failed, err] = useState(false),
    [retry, again] = useState(0)
  const [history, browse] = useState(false)
  const progress = useRef<Evaluation[]>([])
  const moves = useMemo(() => position(g.moves, g.fen).history({ verbose: true }), [g])
  function go(i: number) {
    preview(false)
    jump(i)
  }
  function load(next: Game) {
    game(next)
    go(next.moves.length ? 1 : 0)
    progress.current = []
    results([])
    err(false)
    open(false)
  }
  useEffect(() => {
    if (request) load(request)
  }, [request])
  useEffect(() => {
    if (!active || !moves.length) return
    let live = true
    async function scan() {
      try {
        for (let i = progress.current.length; i <= moves.length && live; i++) {
          const score = await window.rook.search(i ? moves[i - 1].after : g.fen)
          if (!live) return
          progress.current = [...progress.current, score]
          results(progress.current)
        }
      } catch {
        if (live) err(true)
      }
    }
    scan()
    return () => {
      live = false
    }
  }, [active, g, retry])
  const at = before ? view - 1 : view,
    m = moves[view - 1],
    prev = scores[view - 1],
    cur = scores[view],
    marks = moves.map((m, i) => grade(m, scores[i], scores[i + 1])),
    status = marks[view - 1]
  const b = new Chess(at ? moves[at - 1].after : g.fen)
  const best = m && parse(m.before, prev?.best),
    saved = m && s.saved.some((p) => p.fen === m.before)
  const errors = marks
    .map((v, i) => (['Blunder', 'Mistake'].includes(v) ? i + 1 : 0))
    .filter(Boolean)
  return (
    <>
      <Board
        b={b}
        last={moves[at - 1]}
        player={g.player}
        badge="Player"
        bot="Opponent"
        score={scores[at]?.cp}
        hint={before ? best : undefined}
      />
      <section className="panel">
        <div className="body reviewBody">
          <div className="line">
            <button onClick={() => browse(true)}>
              <History /> My games
            </button>
            <button
              onClick={() => {
                open(true)
                error('')
              }}
            >
              <FileUp /> Import PGN
            </button>
          </div>
          {!moves.length ? (
            <>
              <div className="empty">
                <ScanSearch size={44} />
                <h3>Study a game</h3>
                <p>
                  Import a PGN or review a game from Play. Stockfish will find missed opportunities
                  on both sides.
                </p>
              </div>
              <button
                className="primary"
                onClick={() => load(fromPGN('1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7#', 'w'))}
              >
                Review a sample game
              </button>
            </>
          ) : (
            <>
              <div className="line tiny">
                {failed ? (
                  <button
                    onClick={() => {
                      err(false)
                      again(retry + 1)
                    }}
                  >
                    Retry analysis
                  </button>
                ) : (
                  <span>
                    {scores.length > moves.length
                      ? 'Analysis complete'
                      : 'Analyzing ' + Math.max(0, scores.length - 1) + ' / ' + moves.length}
                  </span>
                )}
                <button
                  disabled={!errors.length}
                  onClick={() => go(errors.find((k) => k > view) || errors[0])}
                >
                  {errors.length} errors <ArrowRight />
                </button>
              </div>
              <div className="coach review" key={view}>
                {m ? (
                  <>
                    <h3 className={status}>
                      {m.san} · {status || 'Analyzing…'}
                    </h3>
                    <p>{cur && prev ? explanation(m, prev, cur) : 'Calculating the best line…'}</p>
                  </>
                ) : (
                  <h3>Starting position</h3>
                )}
              </div>
              {m && prev && cur && <Coach move={m} before={prev} after={cur} />}
              <MoveList moves={moves} index={view} jump={go} marks={marks} />
              <Steps pos={view} end={moves.length} jump={go} />
              <div className="actions">
                <button disabled={!best} onClick={() => preview(!before)}>
                  {before ? 'Played ' + m?.san : 'Best ' + (best?.san || '…')}
                </button>
                <button
                  className="primary"
                  disabled={!best}
                  onClick={() => {
                    if (saved) {
                      practice(m.before)
                      return
                    }
                    if (best)
                      update((s) => ({
                        ...s,
                        saved: [
                          {
                            id: 'r' + Date.now(),
                            fen: m.before,
                            moves: [best.lan],
                            rating: s.rating,
                            themes: ['personal'],
                            personal: true,
                          },
                          ...s.saved,
                        ],
                      }))
                  }}
                >
                  <Bookmark />
                  {saved ? 'Practice' : 'Save puzzle'}
                </button>
              </div>
            </>
          )}
        </div>
      </section>
      {history && (
        <HistoryList
          close={() => browse(false)}
          open={(g) => {
            browse(false)
            load(g)
          }}
        />
      )}
      {modal && (
        <Modal title="Import PGN" close={() => open(false)}>
          <input
            type="file"
            accept=".pgn,.txt"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (file) input(await file.text())
            }}
          />
          <textarea
            value={raw}
            onChange={(e) => input(e.target.value)}
            placeholder="Paste one game here…"
          />
          {invalid && <p className="warn">{invalid}</p>}
          <button
            className="primary"
            onClick={() => {
              try {
                const next = fromPGN(raw, 'w')
                if (!next.moves.length) throw Error()
                const names = ['White', 'Black']
                  .map((key) => raw.match(new RegExp('\\[' + key + ' "([^"]+)"'))?.[1])
                  .filter(Boolean)
                saveGame(next, crypto.randomUUID(), names.join(' vs ') || 'Imported PGN')
                load(next)
              } catch {
                error('Could not read the game. Check the moves and import one PGN at a time.')
              }
            }}
          >
            Analyze game
          </button>
        </Modal>
      )}
    </>
  )
}
