const { Chess } = require('chess.js')
const { spawn } = require('node:child_process')
const os = require('node:os')
const path = require('node:path')
const fs = require('node:fs')

const system =
  'Explain one chess move to a beginner in under 75 words, plain text. Use only the supplied Stockfish evidence. Compare the move with the best choice, explain a concrete threat or idea and give a practical takeaway. Use standard algebraic notation. Positive scores favor White. Do not invent moves.'
const args = [
  '--print',
  '--safe-mode',
  '--tools',
  '',
  '--strict-mcp-config',
  '--disable-slash-commands',
  '--permission-mode',
  'dontAsk',
  '--no-session-persistence',
  '--output-format',
  'json',
  '--system-prompt',
  system,
]
const missing = 'Claude CLI not found. Install Claude Code for Windows and restart Rookline.'
const failed =
  'Claude could not explain this move. Check your CLI sign-in, connection and usage limits.'
let active

function play(board, uci) {
  if (typeof uci !== 'string' || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) throw Error()
  return board.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san
}

function analysis(fen, { cp, best, pv }) {
  if (!Number.isInteger(cp) || Math.abs(cp) > 10000 || !Array.isArray(pv)) throw Error()
  const board = new Chess(fen)
  const n = Math.abs(cp)
  const score =
    n >= 9900
      ? (cp > 0 ? 'White' : 'Black') + (n === 10000 ? ' wins by mate' : ' mates in ' + (10000 - n))
      : cp / 100
  const line = best ? (pv[0] === best ? pv.slice(0, 8) : [best]) : []
  return { score, bestLine: line.map((move) => play(board, move)) }
}

function prompt({ fen, played, before, after }) {
  if (typeof fen !== 'string' || fen.length > 120) throw Error()
  const board = new Chess(fen)
  const start = board.fen()
  const move = play(board, played)
  return JSON.stringify({
    position: start,
    played: move,
    resultingPosition: board.fen(),
    before: analysis(start, before),
    after: analysis(board.fen(), after),
  })
}

function stop() {
  active?.kill()
}

function explain(request) {
  if (active) return { error: 'Another explanation is in progress. Try again shortly.' }
  let input
  try {
    input = prompt(request)
  } catch {
    return { error: 'This position or Stockfish line is invalid. Reanalyze the game.' }
  }
  const local = path.join(os.homedir(), '.local', 'bin', 'claude.exe')
  const exe = [
    local,
    ...(process.env.PATH || '')
      .split(path.delimiter)
      .filter((dir) => path.isAbsolute(dir))
      .map((dir) => path.join(dir, 'claude.exe')),
  ].find((file) => fs.existsSync(file))
  if (!exe) return { error: missing }

  return new Promise((resolve) => {
    let child
    try {
      child = spawn(exe, args, { cwd: os.tmpdir(), windowsHide: true, shell: false })
    } catch {
      return resolve({ error: failed })
    }
    active = child
    let output = ''
    const timer = setTimeout(() => abort('Claude timed out. Try again.'), 60000)
    function finish(result) {
      clearTimeout(timer)
      if (active === child) active = undefined
      resolve(result)
    }
    function abort(error) {
      child.kill()
      finish({ error })
    }
    child.on('error', (err) => finish({ error: err.code === 'ENOENT' ? missing : failed }))
    child.stderr.resume()
    child.stdout.setEncoding('utf8').on('data', (chunk) => {
      output += chunk
      if (output.length > 131072) abort(failed)
    })
    child.on('close', (code) => {
      // Never return raw diagnostics, paths or CLI metadata to the renderer.
      if (code === 0) {
        try {
          const reply = JSON.parse(output)
          if (
            reply.subtype === 'success' &&
            !reply.is_error &&
            typeof reply.result === 'string' &&
            reply.result.trim()
          )
            return finish({ text: reply.result.trim().slice(0, 3000) })
        } catch {}
      }
      finish({ error: failed })
    })
    child.stdin.on('error', () => abort(failed))
    child.stdin.end(input)
  })
}

module.exports = { explain, stop }
