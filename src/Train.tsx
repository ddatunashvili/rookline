import { useState, useMemo, useEffect } from 'react'
import { Color, Move, Chess } from 'chess.js'
import {
  BookOpen,
  Repeat2,
  Lightbulb,
  ChevronDown,
  ArrowRight,
  X,
  Search,
  Flag,
  Swords,
  Flame,
  Layers,
  CheckCircle2,
} from 'lucide-react'
import { Board, MoveList, Steps } from './Board'
import {
  books,
  playable,
  trainingLine,
  trainingSide,
  position,
  side,
  opposite,
  parse,
  reason,
  Props,
  sound,
  dueCards,
  count,
  schedule,
  pick,
  record,
  themeNames,
  Puzzle,
  pieces,
} from './core'

export function Modal({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: React.ReactNode
}) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [close])
  return (
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <section className="modal" role="dialog" aria-label={title}>
        <div className="line">
          <h2>{title}</h2>
          <button className="icon" title="Close" onClick={close}>
            <X size={19} />
          </button>
        </div>
        {children}
      </section>
    </div>
  )
}
function Library({
  choose,
  opening,
  close,
  s,
}: {
  opening: boolean
  choose: (i: number, c: Color) => void
  close: () => void
  s: Props['s']
}) {
  const [q, query] = useState(''),
    [color, setColor] = useState('All')
  const list = books.filter(
    (l) =>
      !!l.opening === opening &&
      (color === 'All' || side(trainingSide(l)) === color) &&
      (l.name + ' ' + l.title + ' ' + l.eco).toLowerCase().includes(q.toLowerCase()),
  )
  return (
    <Modal title={opening ? 'Opening library' : 'Gambit library'} close={close}>
      <div className="line">
        <div className="search">
          <Search size={18} />
          <input
            autoFocus
            placeholder={opening ? 'Search openings' : 'Search gambits or lines'}
            value={q}
            onChange={(e) => query(e.target.value)}
          />
        </div>
        <select value={color} onChange={(e) => setColor(e.target.value)}>
          {['All', 'White', 'Black'].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <div className="library">
        {list.map((l, i) => {
          const k = books.indexOf(l)
          return (
            <div key={k}>
              {list[i - 1]?.name !== l.name && (
                <h3>
                  <img src={'assets/' + trainingSide(l) + 'N.svg'} />
                  {l.name} <small>{l.eco}</small>
                </h3>
              )}
              <button onClick={() => choose(k, trainingSide(l))}>
                {l.title}
                {s.cards[k + trainingSide(l)] && <CheckCircle2 size={15} />}
                <ChevronDown size={15} />
              </button>
            </div>
          )
        })}
        {!list.length && <p>No matching lines.</p>}
      </div>
    </Modal>
  )
}
export function Learn({
  s,
  update,
  request,
  opening = false,
  play,
}: {
  opening?: boolean
  request?: { card: string; study?: boolean }
  play: (i: number, c: Color, ply: number) => void
} & Props) {
  const group = books.filter((l) => !!l.opening === opening)
  const [idx, change] = useState(books.indexOf(group[0])),
    [player, setPlayer] = useState<Color>('w'),
    [drill, mode] = useState(false),
    [len, setLen] = useState(group[0].start),
    [view, jump] = useState(group[0].start)
  const [library, open] = useState(false),
    [feedback, msg] = useState(''),
    [help, hint] = useState(false),
    [miss, error] = useState(false)
  const [reply, wait] = useState(false)
  const l = trainingLine(idx, player),
    playIdx = playable.indexOf(l),
    card = idx + player,
    due = dueCards(s).filter((key) => !!books[parseInt(key)].opening === opening)
  const line = useMemo(() => position(l.moves).history({ verbose: true }), [l])
  const b = useMemo(() => position(l.moves.slice(0, view)), [l, view]),
    next = line[len],
    done = len === line.length,
    back = view < len
  const start = l.start + Number(player !== l.color)
  useEffect(() => {
    if (!reply) return
    const timer = setTimeout(() => {
      jump(len)
      wait(false)
      sound(!!line[len - 1].captured)
    }, 340)
    return () => clearTimeout(timer)
  }, [reply, len, line])
  function begin(i = idx, c = player, d = drill) {
    const selected = trainingLine(i, c)
    const n = selected.start + Number(c !== selected.color)
    wait(false)
    change(i)
    setPlayer(c)
    mode(d)
    setLen(n)
    jump(n)
    msg('')
    hint(false)
    error(false)
    open(false)
  }
  function review(id: string) {
    begin(parseInt(id), id.slice(-1) as Color, true)
  }
  useEffect(() => {
    if (request) begin(parseInt(request.card), request.card.slice(-1) as Color, !request.study)
  }, [request])
  function recordMiss() {
    if (!drill || miss) return
    error(true)
    update((s) => schedule(s, card, false))
  }
  function advance(m: Move) {
    if (m.san !== next.san) {
      msg(m.san + ' is legal. Try another move for this line.')
      recordMiss()
      return
    }
    const n = Math.min(len + 2, line.length)
    sound(!!m.captured)
    setLen(n)
    jump(len + 1)
    wait(n > len + 1)
    msg('')
    hint(false)
    if (n === line.length)
      update((s) =>
        drill
          ? miss
            ? s
            : schedule(s, card, true)
          : {
              ...count(s, 'learn'),
              cards: { ...s.cards, [card]: s.cards[card] || { due: Date.now(), step: 0 } },
            },
      )
  }
  const show = !drill || help,
    steps = line.slice(start).filter((m) => m.color === player).length,
    played = line.slice(start, len).filter((m) => m.color === player).length
  const loss = next ? (l.checks[len][0] as number) - (l.checks[len + 1][0] as number) : 0
  const caution = loss * (player === 'w' ? 1 : -1) > 110 && l.checks[len][1] !== next?.san
  const nextIdx = books.indexOf(group[(group.indexOf(books[idx]) + 1) % group.length])
  return (
    <>
      <Board
        key={card}
        b={b}
        score={drill && !done ? undefined : (l.checks[view][0] as number)}
        player={player}
        onMove={!back && !done ? advance : undefined}
        hint={!back && show ? next : undefined}
      />
      <section className="panel learn">
        <button
          className="cover"
          title={opening ? 'Opening library' : 'Gambit library'}
          onClick={() => open(true)}
        >
          <span className="eyebrow">
            <Layers size={15} />
            {opening ? 'Opening library' : 'Gambit library'} <ChevronDown size={15} />
          </span>
          <h2>{l.name}</h2>
          <span>{l.title}</span>
        </button>
        <div className="body">
          <div className="line modes">
            <div className="seg">
              {[BookOpen, Repeat2].map((Icon, i) => (
                <button
                  className={i === Number(drill) ? 'active' : ''}
                  key={i}
                  onClick={() => begin(idx, player, !!i)}
                >
                  <Icon size={17} />
                  {i ? 'Drill' : 'Learn'}
                </button>
              ))}
            </div>
            <button
              className="side"
              title="Switch training side"
              onClick={() => begin(idx, opposite(player))}
            >
              <img src={'assets/' + player + 'K.svg'} />
              {side(player)}
              <Repeat2 size={14} />
            </button>
          </div>
          <div className="line tiny">
            <span>{done ? 'Complete' : (drill ? 'Drill' : 'Lesson') + ' progress'}</span>
            <b>
              {played} / {steps}
            </b>
          </div>
          <div className="meter">
            {Array.from({ length: steps }, (_, i) => (
              <i className={i < played ? 'filled' : i === played ? 'here' : ''} key={i} />
            ))}
          </div>
          <div className="coach" key={view}>
            <h3>
              {reply ? (
                'Opponent’s reply…'
              ) : back ? (
                'Reviewing the line'
              ) : done ? (
                drill ? (
                  miss ? (
                    'Keep practicing'
                  ) : (
                    'Drill complete'
                  )
                ) : (
                  'Line complete'
                )
              ) : show ? (
                <>
                  Play <em>{next.san}</em>
                </>
              ) : (
                side(player) + ' to move'
              )}
            </h3>
            {!back && feedback && <p className="warn">{feedback}</p>}
            <p>
              {back
                ? view
                  ? reason(line[view - 1])
                  : 'Starting position.'
                : done
                  ? drill
                    ? s.cards[card].due <= Date.now()
                      ? 'Review due now.'
                      : 'Next review on ' +
                        new Date(s.cards[card].due).toLocaleString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        }) +
                        '.'
                    : l.note
                  : !show
                    ? 'Recall the next move without an arrow. Use a hint if you get stuck.'
                    : len === l.start
                      ? l.intro
                      : reason(next) + ' ' + l.note}
            </p>
            {!back && !done && caution && (
              <p className="warn">
                Risky line.{' '}
                {show
                  ? 'Stockfish prefers ' + l.checks[len][1] + '.'
                  : 'This historical move gives up an advantage.'}
              </p>
            )}
          </div>
          <div className="line tiny">
            <b>Moves · {l.eco}</b>
            {!!view && !b.isGameOver() && (
              <button className="playHere" onClick={() => play(playIdx, player, view)}>
                <Swords /> Play from here
              </button>
            )}
          </div>
          <MoveList
            moves={line.slice(0, reply ? view : len)}
            index={view}
            jump={reply ? undefined : jump}
          />
          <Steps pos={view} end={len} jump={reply ? () => {} : jump} reset={() => begin()} />
          <div className="actions">
            {reply ? (
              <button disabled>Waiting for reply…</button>
            ) : back ? (
              <button className="primary" onClick={() => jump(len)}>
                Resume lesson
              </button>
            ) : done ? (
              <>
                {line.at(-1)?.san.endsWith('#') ? (
                  <button onClick={() => begin()}>
                    <Repeat2 /> Repeat
                  </button>
                ) : (
                  <button onClick={() => play(playIdx, player, len)}>
                    <Swords /> Play on
                  </button>
                )}
                <button
                  className="primary"
                  onClick={() =>
                    !drill
                      ? begin(idx, player, true)
                      : due.length
                        ? review(due[0])
                        : begin(nextIdx, trainingSide(books[nextIdx]), false)
                  }
                >
                  {!drill ? 'Start drill' : due.length ? 'Next review' : 'Next line'} <ArrowRight />
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => {
                    if (drill) {
                      hint(true)
                      recordMiss()
                      msg('Hint used. Review scheduled.')
                    } else msg(reason(next))
                  }}
                >
                  <Lightbulb /> Hint
                </button>
                {drill ? (
                  <button onClick={() => begin()}>
                    <Repeat2 /> Retry
                  </button>
                ) : (
                  <button className="primary" onClick={() => advance(next)}>
                    Show move <ArrowRight />
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </section>
      {library && (
        <Library
          opening={opening}
          choose={(i, c) => begin(i, c, drill)}
          s={s}
          close={() => open(false)}
        />
      )}
    </>
  )
}

const tacticIdeas: Record<string, string> = {
  fork: 'One piece attacks two targets. Look for knight jumps and pawn pushes that also give check.',
  pin: 'Find a defender that cannot move without exposing its king or a more valuable piece behind it.',
  skewer:
    'Attack the more valuable piece first. When it moves, take the piece behind it on the same line.',
  discoveredAttack:
    'Move the front piece with a threat to uncover a second attack by a bishop, rook or queen.',
  mateIn1: 'Check every escape square. The final check must also prevent blocks and captures.',
  mateIn2: 'Find a forcing first move. Before moving, name your mating reply to every defense.',
  mateIn3:
    'Start with checks and forcing threats. Work out the opponent’s best defense before committing.',
  deflection: 'Lure a defender away from the square or piece it must protect.',
  attraction: 'Force a piece onto a square where a follow-up check or capture becomes decisive.',
  backRankMate:
    'Look for a trapped king behind its pawns. Clear the back rank for your rook or queen.',
  hangingPiece:
    'Look for an undefended piece, then check whether capturing it allows a stronger reply.',
  sacrifice: 'Give up material only after calculating the forcing moves that follow.',
  personal: 'Reconsider your move. Check forcing replies and compare them with your original plan.',
}
export function Tactics({
  s,
  update,
  request,
  active,
}: { request?: { theme: string; fen?: string }; active: boolean } & Props) {
  const [theme, choose] = useState('mixed'),
    [p, set] = useState<Puzzle | undefined>(() => pick(s, 'mixed')),
    [len, setLen] = useState(1),
    [help, hint] = useState(0),
    [feedback, msg] = useState(''),
    [failed, fail] = useState(false),
    [done, finish] = useState(false),
    [score, evaluate] = useState<number>(),
    [alt, setAlt] = useState('')
  const [reply, wait] = useState(false)
  const [history, view] = useState<number>()
  const back = history !== undefined && history < len
  function start(t = theme, state = s) {
    wait(false)
    view(undefined)
    const next = pick(state, t)
    choose(t)
    set(next)
    setLen(next?.personal ? 0 : 1)
    hint(0)
    msg('')
    fail(false)
    finish(false)
    setAlt('')
  }
  useEffect(() => {
    if (request) {
      start(request.theme)
      if (request.fen) set(s.saved.find((p) => p.fen === request.fen))
    }
  }, [request])
  const b = useMemo(
    () =>
      position(alt ? [...p!.moves.slice(0, len - 1), alt] : p?.moves.slice(0, len) || [], p?.fen),
    [p, len, alt],
  )
  const fen = b.fen()
  useEffect(() => {
    let alive = true
    evaluate(undefined)
    if (active && done)
      window.rook
        .search(fen)
        .then((r) => alive && evaluate(r.cp))
        .catch(() => {})
    return () => {
      alive = false
    }
  }, [fen, active, done])
  const next = parse(fen, p?.moves[len])
  useEffect(() => {
    if (!reply) return
    const timer = setTimeout(() => {
      sound(!!next?.captured)
      setLen(len + 1)
      wait(false)
      msg('Correct. Find the continuation.')
    }, 380)
    return () => clearTimeout(timer)
  }, [reply, len, p])
  function miss() {
    if (!failed && p) update((s) => record(s, p, false))
    fail(true)
  }
  function move(m: Move) {
    if (!p) return
    if (m.lan !== p.moves[len] && !m.san.endsWith('#')) {
      miss()
      msg(m.san + ' isn’t the solution. Try again.')
      return
    }
    sound(!!m.captured)
    hint(0)
    if (m.san.endsWith('#') || len + 1 === p.moves.length) {
      if (m.lan !== p.moves[len]) setAlt(m.lan)
      setLen(len + 1)
      finish(true)
      if (!failed) update((s) => record(s, p, true))
      msg(
        failed
          ? 'Good recovery. Try the next one unaided.'
          : p.personal
            ? 'You found the engine move.'
            : 'Solved on your first try!',
      )
    } else {
      setLen(len + 1)
      wait(true)
      msg('Correct.')
    }
  }
  return (
    <>
      <Board
        key={p?.id}
        b={back ? position(b.history().slice(0, history), p?.fen) : b}
        player={
          p
            ? new Chess(p.fen).turn() === 'w'
              ? p.personal
                ? 'w'
                : 'b'
              : p.personal
                ? 'b'
                : 'w'
            : 'w'
        }
        score={back ? undefined : score}
        hint={!back && help > 1 ? next : undefined}
        focus={!back && help === 1 ? next?.from : undefined}
        onMove={!back && !reply && !done && p ? move : undefined}
      />
      <section className="panel">
        <div className="body">
          <h2>Tactics</h2>
          <select aria-label="Theme" value={theme} onChange={(e) => start(e.target.value)}>
            {Object.entries(themeNames).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
          <div className="line stats">
            <b>
              {s.rating} <small>Rating</small>
            </b>
            <b>
              <Flame size={18} />
              {s.streak} <small>Streak</small>
            </b>
          </div>
          {p ? (
            <>
              <div className="coach">
                <h3>
                  {back ? 'Reviewing moves' : done ? 'Puzzle solved' : side(b.turn()) + ' to move'}
                </h3>
                <p>
                  {back
                    ? 'Use Next to replay the sequence.'
                    : feedback || tacticIdeas[theme] || 'Find the best continuation.'}
                </p>
                {done && !back && <p>{tacticIdeas[p.themes[0]]}</p>}
                {help > 0 && next && (
                  <p className="warn">
                    {help === 1
                      ? 'Look at the ' + pieces[next.piece] + ' on ' + next.from + '.'
                      : 'Try ' + next.san + '.'}
                  </p>
                )}
                {done && <p>{p.themes.map((t) => themeNames[t]).join(' · ')}</p>}
              </div>
              <div className="line tiny">
                <b>{p.personal ? 'From review' : 'Puzzle #' + p.id}</b>
                {!p.personal && <span>{p.rating} rating</span>}
              </div>
              <MoveList
                moves={b.history({ verbose: true })}
                index={history ?? len}
                jump={reply ? undefined : (n) => view(n === len ? undefined : n)}
              />
              <Steps
                pos={history ?? len}
                end={len}
                jump={reply ? () => {} : (n) => view(n === len ? undefined : n)}
              />
              {back ? (
                <button className="primary" onClick={() => view(undefined)}>
                  Resume puzzle
                </button>
              ) : (
                <div className="actions">
                  {!done && (
                    <button
                      disabled={reply || help >= 2}
                      onClick={() => {
                        miss()
                        hint(help + 1)
                        msg('Hint used. This attempt is marked for practice.')
                      }}
                    >
                      <Lightbulb />
                      Hint
                    </button>
                  )}
                  <button
                    className="primary"
                    disabled={reply}
                    onClick={() => {
                      if (!done && !failed) {
                        miss()
                        start(theme, record(s, p, false))
                      } else start()
                    }}
                  >
                    {done ? 'Next puzzle' : 'Skip puzzle'} <ArrowRight />
                  </button>
                </div>
              )}
            </>
          ) : (
            <p>Save a position in Game review to practice it here.</p>
          )}
        </div>
      </section>
    </>
  )
}
