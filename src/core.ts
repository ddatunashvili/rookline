import { Chess, Move, Color } from 'chess.js'
import lines from '../data/openings.json'
import puzzles from '../data/puzzles.json'
import moveTap from '../assets/move.wav'
import captureTap from '../assets/capture.wav'
export const books = lines
type Line = (typeof lines)[number]
export const trainingSide = (line: Line) => (line.trap?.attacker ?? line.color) as Color

// Keep the original card keys and opening order for existing progress.
// A defender plays the escape at the critical position, never the historical mistake.
const defenses = books.map((line) => {
  const t = line.trap
  if (!t) return
  return {
    ...line,
    color: t.ply % 2 ? 'b' : 'w',
    start: t.ply,
    title: line.title.replace('Trap · ', 'Defense · '),
    intro: t.note,
    note: t.note,
    moves: [...line.moves.slice(0, t.ply), t.move],
    checks: [...line.checks.slice(0, t.ply + 1), t.after],
  }
})
export const playable = [...books, ...defenses.filter((l) => l !== undefined)]
export function trainingLine(index: number, player: Color) {
  const line = books[index]
  return line.trap && player !== trainingSide(line) ? defenses[index]! : line
}
export const pool = puzzles
export type Puzzle = (typeof puzzles)[number] & { personal?: boolean }
export const themeNames: Record<string, string> = {
  mixed: 'Mixed tactics',
  fork: 'Fork',
  pin: 'Pin',
  skewer: 'Skewer',
  discoveredAttack: 'Discovered attack',
  mateIn1: 'Mate in 1',
  mateIn2: 'Mate in 2',
  mateIn3: 'Mate in 3',
  deflection: 'Deflection',
  attraction: 'Attraction',
  backRankMate: 'Back rank mate',
  hangingPiece: 'Hanging piece',
  sacrifice: 'Sacrifice',
  personal: 'My mistakes',
}
export const pieces = { p: 'pawn', b: 'bishop', n: 'knight', r: 'rook', q: 'queen', k: 'king' }
export const opposite = (c: Color) => (c === 'w' ? 'b' : 'w')
export const side = (c: Color) => (c === 'w' ? 'White' : 'Black')
export const initial = new Chess().fen()
export function position(moves: string[], fen = initial) {
  const b = new Chess(fen)
  for (const m of moves) b.move(m)
  return b
}
export function parse(fen: string, m?: string) {
  if (!m) return
  try {
    return new Chess(fen).move(m)
  } catch {
    return
  }
}
export const label = (v: number) =>
  Math.abs(v) === 10000
    ? 'Mate'
    : Math.abs(v) > 9800
      ? (v < 0 ? '−' : '') + 'M' + (10000 - Math.abs(v))
      : (v > 0 ? '+' : '') + (v / 100).toFixed(1)
export function outcome(b: Chess) {
  if (b.isCheckmate()) return side(opposite(b.turn())) + ' wins by checkmate'
  if (b.isStalemate()) return 'Draw by stalemate'
  if (b.isThreefoldRepetition()) return 'Draw by repetition'
  if (b.isInsufficientMaterial()) return 'Draw by insufficient material'
  if (b.isDraw()) return 'Draw by the 50-move rule'
  return ''
}
export function reason(m: Move) {
  if (m.san.endsWith('#')) return 'This delivers checkmate. The king has no escape.'
  if (m.isKingsideCastle() || m.isQueensideCastle())
    return 'Castling brings the king to safety and activates the rook.'
  if (m.promotion) return 'The pawn promotes to a ' + pieces[m.promotion] + '.'
  const after = new Chess(m.after)
  const targets = after
    .board()
    .flat()
    .filter(
      (p) =>
        p &&
        p.color !== m.color &&
        p.type !== 'p' &&
        after.attackers(p.square, m.color).includes(m.to),
    )
  const main = m.captured
    ? 'Capture the ' +
      pieces[m.captured] +
      ' on ' +
      (m.isEnPassant() ? 'the adjacent file en passant' : m.to) +
      '.'
    : 'Move the ' + pieces[m.piece] + ' from ' + m.from + ' to ' + m.to + '.'
  if (targets.length > 1)
    return (
      main +
      ' It attacks both the ' +
      pieces[targets[0]!.type] +
      ' and the ' +
      pieces[targets[1]!.type] +
      '.'
    )
  if (after.inCheck()) return main + ' The opponent must deal with check.'
  if (targets.length)
    return (
      main +
      ' This puts pressure on the ' +
      pieces[targets[0]!.type] +
      ' on ' +
      targets[0]!.square +
      '.'
    )
  return main
}
export const today = () => new Date().toLocaleDateString('sv-SE')
export type Track = {
  rating: number
  streak: number
  best: number
  themes: Record<string, [number, number]>
  cards: Record<string, { due: number; step: number }>
  saved: Puzzle[]
  recent: string[]
  solved: number
  attempts: number
  days: Record<string, { puzzles: number; drills: number; learn: number }>
  history: number[]
  sound: boolean
}
export const defaults: Track = {
  rating: 1200,
  streak: 0,
  best: 0,
  themes: {},
  cards: {},
  saved: [],
  recent: [],
  solved: 0,
  attempts: 0,
  days: {},
  history: [1200],
  sound: true,
}
export function read(): Track {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem('rook-v1') || '{}') }
  } catch {
    return defaults
  }
}
export function day(s: Track) {
  return s.days[today()] || { puzzles: 0, drills: 0, learn: 0 }
}
export function count(s: Track, t: keyof ReturnType<typeof day>) {
  const d = day(s)
  return { ...s, days: { ...s.days, [today()]: { ...d, [t]: d[t] + 1 } } }
}
export function record(s: Track, p: Puzzle, win: boolean) {
  const delta = p.personal
    ? 0
    : Math.round(32 * ((win ? 1 : 0) - 1 / (1 + 10 ** ((p.rating - s.rating) / 400))))
  const rating = Math.max(100, s.rating + delta),
    streak = win ? s.streak + 1 : 0
  const themes = { ...s.themes }
  for (const t of p.themes) {
    const [right, all] = themes[t] || [0, 0]
    themes[t] = [right + Number(win), all + 1]
  }
  return {
    ...(win ? count(s, 'puzzles') : s),
    rating,
    streak,
    best: Math.max(s.best, streak),
    themes,
    recent: [p.id, ...s.recent].slice(0, 100),
    solved: s.solved + Number(win),
    attempts: s.attempts + 1,
    history: [...s.history, rating].slice(-40),
  }
}
export function pick(s: Track, theme: string): Puzzle | undefined {
  const choices = (theme === 'personal' ? s.saved : pool).filter(
    (x) => theme === 'mixed' || x.themes.includes(theme),
  )
  const fresh = choices.filter((x) => !s.recent.includes(x.id))
  const list = fresh.length ? fresh : choices
  return list.sort((a, b) => Math.abs(a.rating - s.rating) - Math.abs(b.rating - s.rating))[
    Math.floor(Math.random() * Math.min(25, list.length))
  ]
}
export type Props = { s: Track; update: (fn: (s: Track) => Track) => void }
export function schedule(s: Track, id: string, passed: boolean) {
  const current = s.cards[id]
  const now = Date.now()
  // Early practice counts toward today's goal, but cannot advance a review.
  if (passed && current && current.due > now) return count(s, 'drills')
  const step = passed ? Math.min(6, (current?.step ?? 0) + 1) : 0
  const due = now + [10, 1440, 4320, 10080, 20160, 43200, 86400][step] * 60000
  return { ...(passed ? count(s, 'drills') : s), cards: { ...s.cards, [id]: { due, step } } }
}
export function dueCards(s: Track) {
  return Object.entries(s.cards)
    .filter(([, c]) => c.due <= Date.now())
    .sort((a, b) => a[1].due - b[1].due)
    .map((x) => x[0])
}
let context: AudioContext
const taps = new Map<Uint8Array, Promise<AudioBuffer>>()
export async function sound(capture = false) {
  if (!read().sound) return
  try {
    context ??= new AudioContext({ latencyHint: 'interactive' })
    const clip = capture ? captureTap : moveTap
    if (!taps.has(clip)) taps.set(clip, context.decodeAudioData(clip.slice().buffer))
    const [buffer] = await Promise.all([taps.get(clip)!, context.resume()])
    const source = context.createBufferSource()
    source.buffer = buffer
    const gain = context.createGain()
    gain.gain.value = 0.65
    source.connect(gain).connect(context.destination)
    source.start()
  } catch {}
}
