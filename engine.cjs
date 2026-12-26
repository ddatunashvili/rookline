const path = require('node:path'),
  os = require('node:os')
const { spawn } = require('node:child_process')
const { Chess } = require('chess.js')
let engine,
  pending,
  queue = Promise.resolve()
function start() {
  const root = require('electron').app.isPackaged ? process.resourcesPath : __dirname
  const proc = (engine = spawn(path.join(root, 'engine', 'stockfish.exe'), [], {
    windowsHide: true,
  }))
  if (proc.pid) os.setPriority(proc.pid, os.constants.priority.PRIORITY_BELOW_NORMAL)
  const lost = () => {
    if (engine === proc) {
      engine = null
      pending?.reject(Error('Engine stopped'))
      pending = null
    }
  }
  proc.on('error', lost).on('exit', lost)
  proc.stdin.on('error', lost)
  require('node:readline')
    .createInterface({ input: proc.stdout })
    .on('line', (line) => {
      if (proc !== engine || !pending) return
      const match = line.match(/score (cp|mate) (-?\d+).* pv (.+)/)
      if (match) {
        const n = Number(match[2])
        pending.cp = (match[1] === 'mate' ? Math.sign(n) * (10000 - Math.abs(n)) : n) * pending.sign
        pending.pv = match[3].trim().split(' ').slice(0, 8)
      }
      if (line.startsWith('bestmove ')) {
        const { cp, pv, resolve } = pending
        pending = null
        resolve({ cp, pv, best: line.split(' ')[1] })
      }
    })
  proc.stdin.write('uci\nsetoption name Threads value 1\nsetoption name Hash value 32\nisready\n')
}
function search(fen, level) {
  const b = new Chess(fen)
  const sign = b.turn() === 'w' ? 1 : -1
  if (b.isGameOver())
    return Promise.resolve({ best: '', cp: b.isCheckmate() ? -10000 * sign : 0, pv: [] })
  const skill = Number.isInteger(level) ? Math.min(20, Math.max(0, level)) : 20
  const job = queue.then(
    () =>
      new Promise((resolve, reject) => {
        if (!engine) start()
        const timer = setTimeout(() => {
          stop()
          reject(Error('Stockfish timed out'))
        }, 12000)
        pending = {
          sign,
          cp: 0,
          pv: [],
          resolve: (r) => {
            clearTimeout(timer)
            resolve(r)
          },
          reject: (e) => {
            clearTimeout(timer)
            reject(e)
          },
        }
        const limit = level == null ? 'depth 13 movetime 240' : 'movetime ' + (100 + skill * 24)
        engine.stdin.write(
          'setoption name Skill Level value ' +
            skill +
            '\nposition fen ' +
            b.fen() +
            '\ngo ' +
            limit +
            '\n',
        )
      }),
  )
  queue = job.catch(() => {})
  return job
}
function stop() {
  engine?.kill()
  engine = null
  pending = null
}
module.exports = { search, stop }
