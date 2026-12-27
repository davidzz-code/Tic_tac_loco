import { useCallback, useEffect, useRef, useState } from 'react'
import { getAiMove } from '../aiEngine'

const MIN_THINK_MS = 500
const THINK_JITTER_MS = 400

// The AI opponent. The search runs in a Web Worker so it never blocks the UI;
// a short minimum "thinking" time keeps it from answering instantly.
// `onMove(boardIndex, squareIndex)` is called with the AI's move (always the latest callback).
export function useAiPlayer(onMove) {
  const [isThinking, setIsThinking] = useState(false)
  const thinkingRef = useRef(false)
  const workerRef = useRef(null)
  const requestIdRef = useRef(0)
  const pendingRef = useRef(null) // the request the worker is computing
  const onMoveRef = useRef(onMove)
  onMoveRef.current = onMove

  const stopThinking = () => {
    thinkingRef.current = false
    setIsThinking(false)
  }

  // Plays the move once the minimum thinking time has passed, unless the request was cancelled.
  const deliver = useCallback((move, request) => {
    const remaining = Math.max(0, request.minThinkMs - (performance.now() - request.start))
    setTimeout(() => {
      if (!thinkingRef.current || request.id !== requestIdRef.current) return
      stopThinking()
      if (move) onMoveRef.current(move[0], move[1])
    }, remaining)
  }, [])

  useEffect(() => {
    let worker
    try {
      worker = new Worker(new URL('../aiWorker.js', import.meta.url), { type: 'module' })
    } catch (error) {
      console.error('Could not start AI worker, will compute on main thread:', error)
      return
    }
    // One listener for the worker's whole life; replies to old requests are ignored by id.
    worker.onmessage = (event) => {
      const pending = pendingRef.current
      if (!pending || event.data.id !== pending.id) return
      pendingRef.current = null
      deliver(event.data.move, pending)
    }
    // If the worker dies, finish the pending request (and later ones) on the main thread.
    worker.onerror = (error) => {
      console.error('AI worker failed, computing on main thread:', error)
      worker.terminate()
      workerRef.current = null
      const pending = pendingRef.current
      pendingRef.current = null
      if (pending) deliver(getAiMove(pending.board, pending.forcedSub, pending.difficulty), pending)
    }
    workerRef.current = worker
    return () => worker.terminate()
  }, [deliver])

  // forcedSub: the sub-board the AI is sent to (-1 = free choice).
  const request = useCallback((board, forcedSub, difficulty) => {
    if (thinkingRef.current) return
    thinkingRef.current = true
    setIsThinking(true)
    const req = { id: ++requestIdRef.current, board, forcedSub, difficulty, minThinkMs: MIN_THINK_MS + Math.random() * THINK_JITTER_MS, start: performance.now() }
    const worker = workerRef.current
    if (worker) {
      pendingRef.current = req
      worker.postMessage({ board, forcedSub, difficulty, id: req.id })
    } else {
      setTimeout(() => deliver(getAiMove(board, forcedSub, difficulty), req), 0)
    }
  }, [deliver])

  const cancel = useCallback(() => {
    requestIdRef.current++
    pendingRef.current = null
    stopThinking()
  }, [])

  return { isThinking, request, cancel }
}
