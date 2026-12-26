import { useState } from 'react'
import type { Move } from 'chess.js'
import './coach.css'

type Props = { move: Move; before: Evaluation; after: Evaluation }

export function Coach(props: Props) {
  return (
    <MoveCoach
      key={JSON.stringify([props.move.before, props.move.lan, props.before, props.after])}
      {...props}
    />
  )
}

function MoveCoach({ move, before, after }: Props) {
  const [busy, setBusy] = useState(false)
  const [reply, setReply] = useState<{ text: string } | { error: string }>()
  async function ask() {
    setBusy(true)
    setReply(undefined)
    try {
      setReply(await window.rook.coach({ fen: move.before, played: move.lan, before, after }))
    } catch {
      setReply({ error: 'Could not reach Claude CLI. Restart Rookline and try again.' })
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="rook-coach" aria-label="Claude explanation">
      {!reply || 'error' in reply ? (
        <div className="rook-coach-controls">
          <button type="button" disabled={busy} onClick={ask}>
            {busy ? 'Asking Claude...' : reply ? 'Retry Claude' : 'Ask Claude'}
          </button>
          <span>
            Sends this position, move and Stockfish lines to Claude via local CLI. Usage may cost
            money.
          </span>
        </div>
      ) : null}
      <div role="status" aria-live="polite">
        {reply &&
          ('error' in reply ? (
            <span className="rook-coach-error">{reply.error}</span>
          ) : (
            <>
              <strong>Claude on {move.san}</strong> {reply.text}
            </>
          ))}
      </div>
    </section>
  )
}
