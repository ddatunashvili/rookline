declare module '*.css'
declare module '*.wav' {
  const data: Uint8Array<ArrayBuffer>
  export default data
}
interface Evaluation {
  cp: number
  best: string
  pv: string[]
}
interface UpdateState {
  version: string
  phase:
    | 'development'
    | 'idle'
    | 'checking'
    | 'current'
    | 'downloading'
    | 'ready'
    | 'error'
    | 'untrusted'
  percent?: number
  next?: string
}
interface Window {
  rook: {
    updates: (command?: 'check' | 'restart') => Promise<UpdateState>
    onUpdate: (receive: (state: UpdateState) => void) => () => void
    search: (fen: string, level?: number) => Promise<Evaluation>
    coach: (request: {
      fen: string
      played: string
      before: Evaluation
      after: Evaluation
    }) => Promise<{ text: string } | { error: string }>
  }
}
