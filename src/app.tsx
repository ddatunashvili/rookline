import { createRoot } from 'react-dom/client'
import { useState, useEffect } from 'react'
import {
  BookOpen,
  Puzzle,
  Swords,
  ScanSearch,
  ChartNoAxesCombined,
  Volume2,
  VolumeX,
  Flame,
  CircleHelp,
  ChevronRight,
  Target,
  CircleCheck,
  Clock3,
  LibraryBig,
  FlaskConical,
  Download,
  RefreshCw,
} from 'lucide-react'
import { Learn, Tactics, Modal } from './Train'
import { Play, Review, Setup, Game } from './Game'
import { books, day, dueCards, read, themeNames, Track } from './core'
import { Lab } from './Lab'
import './style.css'
const names = ['Gambits', 'Tactics', 'Play', 'Game review', 'Progress', 'Gambit lab', 'Openings']
const titles = [
  'Gambit trainer',
  'Tactics trainer',
  'Play Stockfish',
  'Game review',
  'Progress',
  'Gambit lab',
  'Openings',
]
function Updates() {
  const [state, setState] = useState<UpdateState>()
  const [open, show] = useState(false)
  useEffect(() => {
    const off = window.rook.onUpdate(setState)
    window.rook.updates().then((initial) => setState((current) => current ?? initial))
    return off
  }, [])
  if (!state) return null
  const { phase, version, next, percent } = state
  const ready = phase === 'ready'
  const message = {
    development:
      'Automatic updates are available in the Windows installer from GitHub Releases. This copy runs from source.',
    idle: 'Rookline will check for updates shortly.',
    checking: 'Checking GitHub Releases…',
    current: 'You have the latest version.',
    downloading: `Downloading Rookline ${next} · ${percent}%`,
    ready: `Version ${next} will install when you close Rookline. Finish your game before restarting.`,
    error: 'Couldn’t update right now. You can keep playing offline and try again later.',
    untrusted: 'Rookline couldn’t verify this release. The update was blocked.',
  }[phase]
  return (
    <>
      <button
        className={'updateButton' + (ready ? ' ready' : '')}
        onClick={() => show(true)}
        title={message}
      >
        {ready ? <Download /> : <RefreshCw />}
        {ready ? 'Update ready' : phase === 'downloading' ? `Update ${percent}%` : 'Updates'}
      </button>
      {open && (
        <Modal title={`Rookline ${version}`} close={() => show(false)}>
          <p role="status">{message}</p>
          {phase !== 'development' && (
            <>
              {phase === 'downloading' && <progress max="100" value={percent} />}
              <small>
                Rookline checks GitHub at launch and every six hours. Verified updates download
                automatically. Your games and progress stay on this device.
              </small>
              <button
                className="primary"
                disabled={phase === 'checking' || phase === 'downloading'}
                onClick={() => window.rook.updates(ready ? 'restart' : 'check')}
              >
                {ready ? 'Restart and install' : 'Check for updates'}
              </button>
            </>
          )}
        </Modal>
      )}
    </>
  )
}
function App() {
  const [tab, go] = useState(0),
    [s, set] = useState(read),
    [guide, help] = useState(false),
    [setup, play] = useState<Setup>(),
    [game, review] = useState<Game>(),
    [puzzle, practice] = useState<{ theme: string; fen?: string }>(),
    [lesson, learn] = useState<{ card: string; study?: boolean }>()
  const [, tick] = useState(0)
  useEffect(() => {
    const t = setInterval(() => tick(Date.now()), 60000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    localStorage.setItem('rook-v1', JSON.stringify(s))
  }, [s])
  const props = { s, update: set }
  const d = day(s),
    daily = Math.min(d.puzzles, 3) + Math.min(d.learn, 1) + Math.min(d.drills, 1)
  const due = dueCards(s)
  const weak = Object.entries(s.themes).sort(([, a], [, b]) => a[0] / a[1] - b[0] / b[1])
  const train = (theme: string) => {
    practice({ theme })
    go(1)
  }
  const drill = (card: string) => {
    learn({ card })
    go(books[parseInt(card)].opening ? 6 : 0)
  }
  return (
    <>
      <aside>
        <div className="brand">
          <img src="assets/mark.svg" />
          Rookline
        </div>
        <nav>
          {[0, 6, 1, 2, 3, 5, 4].map((i) => {
            const Icon = [
              BookOpen,
              Puzzle,
              Swords,
              ScanSearch,
              ChartNoAxesCombined,
              FlaskConical,
              LibraryBig,
            ][i]
            return (
              <button key={i} onClick={() => go(i)} className={tab === i ? 'active' : ''}>
                <Icon />
                {names[i]}
              </button>
            )
          })}
        </nav>
        <div className="foot">
          <Updates />
          <button onClick={() => help(true)}>
            <CircleHelp /> How to play
          </button>
          <div className="offline">
            <i className="turn" /> Local engine
          </div>
        </div>
      </aside>
      <main>
        <header>
          <h1>{titles[tab]}</h1>
          <button className="goal" onClick={() => go(4)}>
            <span
              style={{ background: 'conic-gradient(var(--accent) ' + daily * 20 + '%,#42494a 0)' }}
            />{' '}
            Daily goal <b>{daily}/5</b>
          </button>
          <span className="streak" title="Puzzle streak">
            <Flame />
            {s.streak}
          </span>
          <button
            className="icon"
            title={s.sound ? 'Mute sounds' : 'Enable sounds'}
            onClick={() => set({ ...s, sound: !s.sound })}
          >
            {s.sound ? <Volume2 /> : <VolumeX />}
          </button>
        </header>
        <div className="workspace" hidden={tab !== 0}>
          <Learn
            {...props}
            request={lesson && !books[parseInt(lesson.card)].opening ? lesson : undefined}
            play={(idx, player, ply) => {
              play({ idx, player, ply })
              go(2)
            }}
          />
        </div>
        <div className="workspace" hidden={tab !== 6}>
          <Learn
            {...props}
            opening
            request={lesson && books[parseInt(lesson.card)].opening ? lesson : undefined}
            play={(idx, player, ply) => {
              play({ idx, player, ply })
              go(2)
            }}
          />
        </div>
        {tab === 5 && (
          <Lab
            choose={(index, study) => {
              learn({ card: index + books[index].color, study })
              go(0)
            }}
          />
        )}
        <div className="workspace" hidden={tab !== 1}>
          <Tactics {...props} active={tab === 1} request={puzzle} />
        </div>
        <div className="workspace" hidden={tab !== 2}>
          <Play
            active={tab === 2}
            request={setup}
            review={(g) => {
              review({ ...g })
              go(3)
            }}
          />
        </div>
        <div className="workspace" hidden={tab !== 3}>
          <Review
            {...props}
            active={tab === 3}
            request={game}
            practice={(fen) => {
              practice({ theme: 'personal', fen })
              go(1)
            }}
          />
        </div>
        {tab === 4 && (
          <div className="progress">
            <section>
              <h3>Tactics rating</h3>
              <strong>{s.rating}</strong>
              <p>
                {s.solved} solved · {s.attempts} attempts · Best streak {s.best}
              </p>
              {s.history.length > 1 && (
                <svg viewBox="0 0 360 62">
                  <polyline
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="2"
                    points={s.history
                      .map((v, i) =>
                        [
                          (i * 358) / (s.history.length - 1) + 1,
                          55 -
                            (48 * (v - Math.min(...s.history))) /
                              Math.max(30, Math.max(...s.history) - Math.min(...s.history)),
                        ].join(','),
                      )
                      .join(' ')}
                  />
                </svg>
              )}
            </section>
            <section>
              <h3>
                <Target /> Today’s plan
              </h3>
              {['Learn one gambit line', 'Complete a clean drill', 'Solve three puzzles'].map(
                (item, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      if (i === 2) train(weak[0]?.[0] || 'mixed')
                      else if (i) drill(due[0] || Object.keys(s.cards)[0] || '0w')
                      else go(0)
                    }}
                  >
                    {item}
                    <span>
                      {[d.learn, d.drills, d.puzzles][i] >= [1, 1, 3][i] ? (
                        <CircleCheck />
                      ) : (
                        [d.learn, d.drills, d.puzzles][i] + ' / ' + [1, 1, 3][i]
                      )}
                    </span>
                  </button>
                ),
              )}
            </section>
            <section>
              <h3>Weakest themes first</h3>
              {!weak.length && <p>Play a puzzle to see your first-try accuracy by theme.</p>}
              {weak.map(([k, [n, total]]) => (
                <button key={k} onClick={() => train(k)}>
                  {themeNames[k]}
                  <span>
                    {Math.round((n * 100) / total)}% · {total} tried
                  </span>
                  <ChevronRight />
                </button>
              ))}
              <button onClick={() => train('personal')}>
                Saved mistakes <span>{s.saved.length}</span>
                <ChevronRight />
              </button>
            </section>
            <section>
              <h3>
                <Clock3 /> Spaced review
              </h3>
              <p>
                {due.length} due · {Object.keys(s.cards).length} lines in rotation
              </p>
              {Object.keys(s.cards)
                .sort((a, b) => s.cards[a].due - s.cards[b].due)
                .map((key) => (
                  <button key={key} onClick={() => drill(key)}>
                    <div>
                      {books[parseInt(key)].name} · {key.endsWith('b') ? 'Black' : 'White'}
                      <small>{books[parseInt(key)].title}</small>
                    </div>
                    <span>
                      {due.includes(key)
                        ? 'Due now'
                        : new Date(s.cards[key].due).toLocaleString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                    </span>
                  </button>
                ))}
              {!Object.keys(s.cards).length && (
                <button onClick={() => go(0)}>
                  Learn your first line <ChevronRight />
                </button>
              )}
            </section>
          </div>
        )}
      </main>
      {guide && (
        <Modal title="How to play" close={() => help(false)}>
          <p>
            Drag a piece or click it and its destination. Dots show legal moves. Right-drag to draw
            arrows or right-click a square to circle it. Left-click to clear. Use the left and right
            arrow keys for history, Home and End for the first and latest positions. In Play, move
            during Stockfish’s turn to queue a premove. Escape or right-click cancels it. Review
            saved games under Game review → My games.
          </p>
          <p>
            Open the illustrated banner to choose a gambit. Switch sides with the color button. In
            Learn, follow the arrow or show the move. Switch sides in a trap to practice the
            defense. Clean reviews return in 1, 3, 7, 14, 30 and 60 days. Early practice keeps the
            due date. A hint or miss schedules another try in 10 minutes.
          </p>
          <p>
            Hints, skips and wrong answers count as a miss in Tactics. Solve without help to build a
            streak. Personal puzzles test one best move and leave your rating unchanged.
          </p>
          <p>
            The bar shows White’s advantage. In review, choose a move and press Best to see the
            alternative. Short searches are estimates. Only Ask Claude sends the selected position
            and engine lines to Claude via the local CLI.
          </p>
          <small>
            Stockfish 17 · GPLv3 · Cburnett pieces by Colin M. L. Burnett · GPLv2+ · Lichess puzzles
            and original sounds · CC0
          </small>
        </Modal>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
