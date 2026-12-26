import { useState } from 'react'
import { ArrowRight, BookOpen, Cpu, Repeat2 } from 'lucide-react'
import stats from '../data/rankings.json'
import { books } from './core'
import './lab.css'
const format = (n: number) => n.toLocaleString('en-US')
const pct = (n: number) => (n * 100).toFixed(1) + '%'
const cp = (n: number) => (n > 0 ? '+' : '') + (n / 100).toFixed(2)
function notation(moves: string[], start = 0) {
  return moves
    .map(
      (m, i) =>
        ((start + i) % 2 ? (i ? '' : 1 + (start >> 1) + '... ') : (start + i) / 2 + 1 + '. ') + m,
    )
    .join(' ')
}
export function Lab({ choose }: { choose: (index: number, study: boolean) => void }) {
  const [speed, setSpeed] = useState<keyof (typeof stats.rows)[number]['counts']>('All')
  const [side, setSide] = useState('All'),
    [order, sort] = useState('Win rate'),
    [selected, select] = useState<number>()
  const rows = stats.rows
    .map((r) => {
      const line = books[r.index],
        [wins, draws, losses] = r.counts[speed],
        n = wins + draws + losses
      return {
        ...r,
        line,
        n,
        wins,
        draws,
        losses,
        rate: n ? wins / n : 0,
        experiment: line.title.startsWith('Experiment'),
      }
    })
    .filter(
      (r) => (side === 'All' || r.line.color === side) && (order !== 'Experiments' || r.experiment),
    )
    .sort((a, b) =>
      order === 'Win rate' ? (a.n >= 200 && b.n >= 200 ? b.rate - a.rate : b.n - a.n) : b.cp - a.cp,
    )
  const r = rows.find((r) => r.index === selected) || rows[0]
  const sample =
    speed === 'All' ? Object.values(stats.sample).reduce((a, b) => a + b, 0) : stats.sample[speed]
  return (
    <section className="lab">
      <div className="labtools">
        <div className="seg">
          {['Win rate', 'Stockfish', 'Experiments'].map((key) => (
            <button
              className={order === key ? 'active' : ''}
              key={key}
              onClick={() => {
                sort(key)
                select(undefined)
              }}
            >
              {key}
            </button>
          ))}
        </div>
        <select
          aria-label="Gambit side"
          value={side}
          onChange={(e) => {
            setSide(e.target.value)
            select(undefined)
          }}
        >
          <option value="All">Both colors</option>
          <option value="w">White</option>
          <option value="b">Black</option>
        </select>
        <select
          aria-label="Time control"
          value={speed}
          onChange={(e) => {
            setSpeed(e.target.value as typeof speed)
            select(undefined)
          }}
        >
          {['All', 'Bullet', 'Blitz', 'Rapid', 'Classical'].map((t) => (
            <option key={t} value={t}>
              {t === 'All' ? 'All speeds' : t}
            </option>
          ))}
        </select>
      </div>
      <p>
        {format(sample)} rated Lichess games · {stats.month} · From the side offering the gambit
      </p>
      <div className="labgrid">
        <div className="scores">
          <div className="labrow labels">
            <span>Gambit</span>
            <span>Win rate</span>
            <span>Games</span>
            <span>Engine</span>
          </div>
          {rows.map((row) => (
            <button
              key={row.index}
              className={'labrow ' + (r === row ? 'picked' : '')}
              onClick={() => select(row.index)}
            >
              <span>
                <img src={'assets/' + row.line.color + 'N.svg'} />
                {row.line.name.replace(' Gambit', '')}
                {row.experiment && <small>Lab</small>}
              </span>
              <b>{row.n >= 200 ? pct(row.rate) : '—'}</b>
              <span>{format(row.n)}</span>
              <span className={row.cp < -100 ? 'warn' : ''}>{cp(row.cp)}</span>
            </button>
          ))}
        </div>
        <article key={r.index}>
          <small>
            {r.experiment ? 'Rookline experiment' : 'Opening study'} · Play as{' '}
            {r.line.color === 'w' ? 'White' : 'Black'}
          </small>
          <h2>{r.line.name}</h2>
          <strong>{notation(r.prefix)}</strong>
          {r.n > 0 && (
            <>
              <div className="ratio">
                <i style={{ width: pct(r.rate) }} />
                <i style={{ width: pct(r.draws / r.n) }} />
              </div>
              <div className="line">
                <span>{format(r.wins)} wins</span>
                <span>{format(r.draws)} draws</span>
                <span>{format(r.losses)} losses</span>
              </div>
            </>
          )}
          {r.n < 200 && (
            <small className="warn">
              {r.n ? 'Too few games to rank.' : 'No matching games in this sample.'}
            </small>
          )}
          <p>{r.line.intro}</p>
          <h3>
            <Cpu size={18} /> Stockfish 17 · {cp(r.cp)}
          </h3>
          <p>
            {r.cp < -150
              ? 'High risk. Accurate defense leaves a clear disadvantage.'
              : r.cp < -50
                ? 'The opponent has the edge with accurate play.'
                : r.cp < 20
                  ? 'The engine sees a close game after the offer.'
                  : 'The engine sees a small edge for your side.'}{' '}
            Depth 17 suggests this reply.
          </p>
          <strong>{notation(r.pv, r.prefix.length)}</strong>
          <div className="actions">
            <button onClick={() => choose(r.index, false)}>
              <Repeat2 /> Drill
            </button>
            <button className="primary" onClick={() => choose(r.index, true)}>
              <BookOpen /> Learn <ArrowRight />
            </button>
          </div>
        </article>
      </div>
      <p className="method">
        Wins divided by all matching results, including draws. The first million rated standard
        games with a recorded result in the November Lichess sample are matched by exact moves
        through the offer. Declines count. Different player strengths and overlapping lines can
        affect results. At least 200 games are required to rank. Engine values are in pawns for the
        offering side. Neither measure proves a forced win.
      </p>
    </section>
  )
}
