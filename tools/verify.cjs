const { Chess } = require('chess.js'),
  assert = require('node:assert/strict')
const books = require('../data/openings.json'),
  puzzles = require('../data/puzzles.json')
for (const l of books) {
  if (l.title.startsWith('Trap')) {
    const { attacker, ply, move, after } = l.trap
    assert.equal(attacker, ply % 2 ? 'w' : 'b')
    assert.equal(l.checks[ply][1], move)
    assert.notEqual(l.moves[ply], move)
    assert((after[0] - l.checks[ply + 1][0]) * (attacker === 'b' ? 1 : -1) > 50)
    const defense = new Chess()
    for (const m of [...l.moves.slice(0, ply), move]) defense.move(m, { strict: true })
    assert(defense.moves().includes(after[1]))
  }
  const b = new Chess()
  assert.equal(l.checks.length, l.moves.length + 1)
  for (const [i, [score, best]] of l.checks.entries()) {
    assert(Number.isFinite(score))
    assert(best ? b.moves().includes(best) : b.isGameOver())
    if (l.moves[i]) b.move(l.moves[i], { strict: true })
  }
}
const stats = require('../data/rankings.json')
assert.equal(
  Object.values(stats.sample).reduce((a, b) => a + b),
  1000000,
)
for (const { index, prefix, pv, counts } of stats.rows) {
  const l = books[index]
  assert.deepEqual(l.moves.slice(0, l.start + 1), prefix)
  const board = new Chess()
  for (const m of [...prefix, ...pv]) board.move(m, { strict: true })
  for (const i of [0, 1, 2])
    assert.equal(
      counts.All[i],
      Object.keys(stats.sample).reduce((n, s) => n + counts[s][i], 0),
    )
}
console.log('Checked', books.length, 'opening lines and engine replies')
assert.equal(new Set(puzzles.map((p) => p.id)).size, puzzles.length)
for (const p of puzzles) {
  const b = new Chess(p.fen)
  for (const m of p.moves) b.move(m)
  if (p.themes.some((t) => t.startsWith('mateIn'))) assert(b.isCheckmate())
}
console.log('Verified', puzzles.length, 'puzzle sequences')
