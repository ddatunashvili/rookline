const { writeFileSync } = require('node:fs')
const assert = require('node:assert/strict')

const pool = require('../data/puzzles.json')
module.exports = async (win) => {
  const wc = win.webContents
  const wait = (ms) => new Promise((r) => setTimeout(r, ms))
  const js = (code) =>
    wc.executeJavaScript(
      '(()=>{const el=s=>document.querySelector(".workspace:not([hidden]) "+s), btn=t=>[...document.querySelectorAll("button")].find(b=>b.offsetWidth&&b.textContent.trim()===t);' +
        code +
        '})()',
      true,
    )
  const until = async (code, name) => {
    for (let n = 0; n < 100; n++) {
      if (await js('return ' + code)) return
      await wait(80)
    }
    throw Error('Timed out on ' + name + ': ' + (await js('return document.body.innerText')))
  }
  const click = async (text) => {
    const find = 'btn(' + JSON.stringify(text) + ')'
    await until(find + ' && !' + find + '.disabled', text)
    await js(find + '.click()')
    await wait(80)
  }
  const shot = async (name) => {
    wc.invalidate()
    await wait(450)
    writeFileSync('dist/' + name + '.png', (await wc.capturePage()).toPNG())
  }
  const coord = (s) =>
    js(
      'const r=el(\'[data-square="' +
        s +
        '"]\').getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)}',
    )
  async function move(from, to, drag = false, right = false) {
    const a = await coord(from),
      b = await coord(to),
      button = right ? 'right' : 'left'
    const send = async (type, point) => {
      wc.sendInputEvent({ type, button, ...point, clickCount: 1 })
      await wait(30)
    }
    await send('mouseDown', a)
    if (!drag) {
      await send('mouseUp', a)
      await send('mouseDown', b)
    } else await send('mouseMove', b)
    await send('mouseUp', b)
    await wait(70)
  }
  await until('btn("Show move")', 'startup')
  await click('Updates')
  assert(
    await js(
      'return document.querySelector("[role=status]").textContent.includes("runs from source")',
    ),
  )
  await js('document.querySelector(".foot [title=Close]").click()')
  await until('!document.querySelector(".foot .modal")', 'close updates')
  await shot('home')
  await js(`
    window.tapLengths = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.tapLengths.push(Math.round(this.buffer.duration * 1000))
      return start.apply(this, args)
    }
  `)
  await move('a3', 'c5', true, true)
  assert(await js('return el(".arrows").childElementCount===2'), 'Draw arrow')
  await move('f2', 'f4')
  await until('el(".coach h3").textContent.includes("Nf3")', 'click move')
  await until(
    'window.tapLengths.includes(180) && window.tapLengths.includes(227)',
    'move and capture sounds',
  )
  await move('g1', 'f3', true)
  await until('el(".coach h3").textContent.includes("h4")', 'drag move')
  for (let i = 0; i < 5; i++) await click('Show move')
  await click('Start drill')
  await move('f2', 'f4')
  await click('Hint')
  assert(await js('return !!el(".arrows path")'))
  const card = (key) =>
    js('return JSON.parse(localStorage.getItem("rook-v1")).cards[' + JSON.stringify(key) + ']')
  const missed = await card('0w')
  assert.equal(missed.step, 0)
  assert(
    Math.abs(missed.due - Date.now() - 600000) < 5000,
    'Hint immediately schedules ten minutes',
  )
  await click('Retry')
  for (const m of ['f2f4', 'g1f3', 'h2h4', 'f3e5', 'd2d4', 'e5d3', 'c1f4']) {
    await until('btn("Hint")', 'drill turn')
    await move(m.slice(0, 2), m.slice(2))
  }
  await until('el(".coach h3").innerText.includes("Drill complete")', 'retry finished')
  assert.deepEqual(await card('0w'), missed, 'Retry preserves the pending review')
  async function chooseTrap(name) {
    await js('el(".cover").click()')
    await click('Trap · ' + name)
    assert(await js('return el(".side").innerText.includes("Black")'))
    await click('Black')
    await until('el(".cover").innerText.includes("Defense")', 'defending side')
  }
  await chooseTrap('The exposed king')
  await move('b1', 'c3')
  const clean = await card('2w')
  assert.equal(clean.step, 1)
  for (let i = 0; i < 5; i++) {
    await click('Drill')
    await move('b1', 'c3')
    assert.deepEqual(await card('2w'), clean, 'Early drill cannot change due date or step')
  }
  await click('Drill')
  await move('d5', 'b7')
  await chooseTrap('Siberian')
  const wrong = await card('2w')
  assert.equal(wrong.step, 0)
  assert(Math.abs(wrong.due - Date.now() - 600000) < 5000, 'Wrong move survives changing lines')
  await move('c3', 'b5')
  assert.equal((await card('9w')).step, 1)
  console.log('Scheduling, hints, retries, unfinished drills and defensive lines passed')
  await js('el(".cover").click()')
  await wait(100)
  await click('Adler Variation')
  assert(await js('return el(".side").innerText.includes("Black")'))
  await click('Learn')
  await move('e7', 'e5')
  await until('el(".coach h3").textContent.includes("Ng4")', 'Black training')
  console.log('Gambits, mouse input, arrows and drill passed')
  await click('Tactics')
  await js(
    'const e=el("select");e.value="mateIn1";e.dispatchEvent(new Event("change",{bubbles:true}))',
  )
  await wait(130)
  const id = await js('return el(".tiny b").innerText.split("#")[1]')
  const p = pool.find((p) => p.id === id)
  assert(p?.themes.includes('mateIn1'))
  const m = p.moves[1]
  await move(m.slice(0, 2), m.slice(2, 4))
  if (m[4]) await js('el(\'.promotion img[src$="' + m[4].toUpperCase() + '.svg"]\').click()')
  await until('btn("Next puzzle")', 'mate')
  assert(await js('return JSON.parse(localStorage.getItem("rook-v1")).solved===1'))
  await click('Prev')
  await click('Resume puzzle')
  await click('Next puzzle')
  await click('Hint')
  console.log('Tactics, rating and hint passed')
  await click('Play')
  await click('New game')
  await click('Start game')
  await click('Hint')
  await move('e2', 'e4')
  await move('g1', 'f3')
  await until('el(".queued")', 'queue premove')
  await until('el(".moves").querySelectorAll("button").length===3', 'legal premove played')
  await until('el(".moves").querySelectorAll("button").length===4', 'reply to premove')
  await click('Take back')
  await until('el(".moves").querySelectorAll("button").length===2', 'Stockfish reply')
  await click('Take back')
  assert(await js('return el(".moves").querySelectorAll("button").length===0'))
  await move('d2', 'd4')
  await until('el(".moves").querySelectorAll("button").length===2', 'Stockfish reply')
  await js('window.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowLeft"}))')
  await click('Resume')
  await click('Review game')
  await until('document.body.innerText.includes("Analysis complete")', 'game analysis')
  console.log('Play, engine, takeback and review passed')
  await click('Import PGN')
  await js(
    'const t=el("textarea"); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,"value").set.call(t,"1. f3 e5 2. g4 Qh4#");t.dispatchEvent(new Event("input",{bubbles:true}))',
  )
  await click('Analyze game')
  await until(
    'document.body.innerText.includes("Analysis complete")&&el(".moves .Blunder")',
    'PGN blunder',
  )
  await js('el(".moves .Blunder").click()')
  await until('btn("Ask Claude")', 'Stockfish evidence ready for Claude')
  await shot('review')
  await click('Save puzzle')
  await click('Practice')
  await until('el("select").value==="personal"', 'mistake puzzle')
  await click('Play')
  await click('Review game')
  await until(
    'el(".moves").querySelectorAll("button").length===2 && el(".moves button").innerText.includes("d4")',
    'reopen played game after PGN import',
  )
  await click('Play')
  await click('New game')
  await js(
    'const select=el(".modal").querySelectorAll("select")[1];select.value="-2";select.dispatchEvent(new Event("change",{bubbles:true}))',
  )
  await until('el("textarea")', 'custom setup')
  const setup = '[SetUp "1"]\n[FEN "k7/8/Q1K5/8/8/8/8/8 b - - 0 1"]\n\n*'
  await js(
    'const t=el("textarea");Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,"value").set.call(t,' +
      JSON.stringify(setup) +
      ');t.dispatchEvent(new Event("input",{bubbles:true}))',
  )
  await click('Start game')
  await until('el(".moves button")?.innerText==="Kb8"', 'forced engine move')
  for (const [from, to, ending] of [
    ['a6', 'b7', 'checkmate'],
    ['c6', 'b6', 'stalemate'],
  ]) {
    await move(from, to)
    await until('el(".coach h3").innerText.includes("' + ending + '")', ending)
    const restored = await js(
      'btn("Take back").click();return Promise.resolve().then(()=>[el(".moves button")?.innerText,el(".coach h3").innerText])',
    )
    assert.deepEqual(restored, ['Kb8', 'Your move'], 'Undo must preserve the previous engine move')
  }
  console.log('Repeated review and terminal takebacks passed')
  await click('Game review')
  await click('My games')
  await js(
    'const match=[...el(".gameList").querySelectorAll("button")].find(b=>b.innerText.includes("f3 e5"));match.click()',
  )
  await until('el(".moves").querySelectorAll("button").length===4', 'saved PGN restored')
  await click('Openings')
  await move('e2', 'e4')
  await until('el(".coach h3").textContent.includes("Nf3")', 'Italian opening')
  await js('el(".cover").click()')
  await until('el(".library").querySelectorAll("button").length===12', 'opening library')
  await js('el(".library button").click()')
  await click('Progress')
  assert(await js('return document.body.innerText.includes("Mate in 1")'))
  await click('Gambits')
  win.setContentSize(990, 650)
  await shot('small')
  assert(await js('return el(".board").getBoundingClientRect().bottom < innerHeight'))
  await click('Play from here')
  await click('Start game')
  await until('el(".moves").querySelectorAll("button").length===5', 'resume opening')
  console.log('PGN, mistakes, progress, opening setup and compact view passed')
  await click('Gambit lab')
  await shot('lab')
  assert(await js('return document.querySelectorAll("button.labrow").length===21'))
  await click('Experiments')
  await click('Learn')
  await until('el(".cover").innerText.includes("Lantern")', 'study top experiment')
  console.log('Openings, history, Claude controls, premoves and ranking filters passed')
}
