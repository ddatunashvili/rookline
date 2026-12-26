const assert = require('node:assert/strict')
const { EventEmitter } = require('node:events')
const { PassThrough } = require('node:stream')
const { Chess } = require('chess.js')
const test = require('node:test')

test('coach runs only on request, limits input and handles CLI failures', async (t) => {
  let child,
    input,
    args,
    options,
    available = true
  t.mock.method(require('node:child_process'), 'spawn', (file, flags, opts) => {
    args = flags
    options = opts
    child = Object.assign(new EventEmitter(), {
      stdin: new PassThrough(),
      stdout: new PassThrough(),
      stderr: new PassThrough(),
      kill() {
        this.killed = true
      },
    })
    child.stdin.on('data', (chunk) => (input = JSON.parse(chunk.toString())))
    return child
  })
  const coach = require('./claude.cjs')
  t.mock.method(require('node:fs'), 'existsSync', () => available)
  const request = {
    fen: new Chess().fen(),
    played: 'e2e4',
    comment: 'private',
    before: { cp: 15, best: 'd2d4', pv: ['d2d4', 'd7d5'] },
    after: { cp: -10, best: 'c7c5', pv: ['c7c5'] },
  }
  assert.ok(coach.explain({ ...request, played: 'e2e5' }).error)
  assert.equal(child, undefined)
  const result = coach.explain(request)
  assert.equal(options.shell, false)
  for (const flag of [
    '--print',
    '--safe-mode',
    '--strict-mcp-config',
    '--no-session-persistence',
    '--tools',
  ])
    assert.ok(args.includes(flag))
  assert.equal(args[args.indexOf('--tools') + 1], '')
  assert.equal(input.played, 'e4')
  assert.deepEqual(input.before.bestLine, ['d4', 'd5'])
  assert.equal(input.after.score, -0.1)
  assert.ok(!JSON.stringify(input).includes('private'))
  assert.ok(coach.explain(request).error)
  child.stdout.write(
    JSON.stringify({ subtype: 'success', result: 'Control the center.', metadata: 'private' }),
  )
  child.emit('close', 0)
  assert.deepEqual(await result, { text: 'Control the center.' })
  for (const code of [0, 1]) {
    const bad = coach.explain(request)
    child.stderr.write('private')
    child.stdout.write('private')
    child.emit('close', code)
    assert.match((await bad).error, /^Claude could not/)
  }
  available = false
  assert.match(coach.explain(request).error, /not found/)
  available = true
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const slow = coach.explain(request)
  t.mock.timers.tick(60001)
  assert.ok(child.killed)
  assert.match((await slow).error, /timed out/)
})
