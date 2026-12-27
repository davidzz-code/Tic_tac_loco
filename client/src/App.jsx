import './App.css'
import { GAME_MODES, TURNS, DIFFICULTY, PENCIL_TRAVEL_MS } from './constants'
import React, { useState, useEffect, useRef, useCallback } from 'react'
import { io } from 'socket.io-client'
import LanguageToggle from './components/LanguageToggle'
import { useI18n } from './i18n/i18n'
import Turns from './components/Turns'
import Board from './components/Board'
import { pencilDrawMs, xGapMs } from './components/Pencil'
import GameMode from './components/GameMode'
import RoomManager from './components/RoomManager'
import confetti from 'canvas-confetti'
import WinnerModal from './components/WinnerModal'
import HowToPlay from './components/HowToPlay'
import StatsModal from './components/StatsModal'
import Tutorial, { TUTORIAL_DONE_KEY } from './components/Tutorial'
import { recordGame, loadStats } from './stats'
import { unlockAchievements, totalPlayed } from './achievements'
import ConfirmDialog from './components/ConfirmDialog'
import SettingsMenu from './components/SettingsMenu'
import { getAiMove } from './aiEngine'
import { playMark, setMuted, primeAudio } from './sound'
import { vibrate, setHaptics } from './haptics'
import { createStopwatch } from './stopwatch'
import GameClock from './components/GameClock'
import { useDelayedFlag } from './useDelayedFlag'
import { RotateCcwIcon, ArrowLeftIcon } from 'lucide-react'
import { checkWinnerSmallBoard, checkEndGame, findMainWinner, redirectMove } from './board'
import { loadSavedGame, clearSavedGame, readGameMode, readDifficulty } from './savedGame'

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3000'

// Map server room-error codes to i18n keys (falls back to the raw message).
const ROOM_ERR_KEY = { exists: 'online.err.exists', not_found: 'online.err.notFound', full: 'online.err.full', invalid: 'online.err.notFound' }

const createEmptyBoard = () => Array.from({ length: 9 }, () => Array(9).fill(null))

const createActiveSquares = () =>
  Array.from({ length: 9 }, () => ({
    opacity: 'opacity-100',
    disableClick: false,
    hover: 'hover:cursor-pointer',
  }))

function App() {
  const { t } = useI18n()
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState(false)
  const [statsTab, setStatsTab] = useState(null) // 'stats' | 'achievements' while the stats screen is open
  const closeStats = useCallback(() => setStatsTab(null), [])
  const [tutorialOpen, setTutorialOpen] = useState(false)
  // A local game in progress is restored from storage (validated; see savedGame.js).
  const [savedGame] = useState(loadSavedGame)
  const [board, setBoard] = useState(() => savedGame?.board ?? createEmptyBoard())
  const [turn, setTurn] = useState(() => savedGame?.turn ?? TURNS.X)
  const [winner, setWinner] = useState(null)
  const [endGameOpacity, setEndGameOpacity] = useState('')
  const [activeSquares, setActiveSquares] = useState(() => savedGame?.activeSquares ?? createActiveSquares())

  const [gameMode, setGameMode] = useState(readGameMode)
  const [isGameModeSelected, setIsGameModeSelected] = useState(
    () => window.localStorage.getItem('is-game-mode-selected') === 'true' && readGameMode() !== ''
  )
  const [difficulty, setDifficulty] = useState(readDifficulty)
  const [soundMuted, setSoundMuted] = useState(() => window.localStorage.getItem('sound-muted') === 'true')
  const [showPencil, setShowPencil] = useState(() => window.localStorage.getItem('show-pencil') === 'true')
  const [hapticsOn, setHapticsOn] = useState(() => window.localStorage.getItem('haptics') !== 'false')
  const [confirmTap, setConfirmTap] = useState(() => window.localStorage.getItem('confirm-tap') !== 'false')
  const [confirm, setConfirm] = useState(null)
  const [winningLine, setWinningLine] = useState(null)  // the 3 winning sub-board indices, to draw the line
  const [resultVisible, setResultVisible] = useState(false) // delays the winner modal so the winning line is seen
  const [lastMove, setLastMove] = useState(null) // newest mark, for the pencil animation
  const pencilBusyUntilRef = useRef(0) // when the current pencil finishes drawing, so pencils never overlap
  // The next playable sub-board is only revealed once the mark is drawn; until then the board is locked.
  const [boardLocked, setBoardLocked] = useState(false)
  const revealTimersRef = useRef(new Set())
  const endTimersRef = useRef(new Set()) // delayed end-of-game modal / confetti, cancelled on reset
  // Turn shown in the UI; switches together with the sub-board reveal, after the mark is drawn.
  const [displayTurn, setDisplayTurn] = useState(turn)
  const [score, setScore] = useState({ [TURNS.X]: 0, [TURNS.O]: 0, draws: 0 }) // this session, per mode
  // Game duration: runs from the first move to the end; resumes after a reload of a local game in progress.
  const [clock] = useState(() => createStopwatch(savedGame?.elapsedMs ?? 0))
  const [gameDurationMs, setGameDurationMs] = useState(null)
  const [newAchievements, setNewAchievements] = useState([]) // unlocked by the game that just ended
  const maxDeficitRef = useRef(0) // largest sub-board lead the rival had this game (for "comeback")

  const [aiMove, setAiMove] = useState(null)
  const [isAiThinking, setIsAiThinking] = useState(false)
  const showAiThinking = useDelayedFlag(isAiThinking)
  const aiThinkingRef = useRef(false)
  const aiWorkerRef = useRef(null)
  const aiRequestIdRef = useRef(0)
  const aiPendingRef = useRef(null) // the request the worker is computing: { id, board, forcedSub, difficulty, minThinkMs, start }

  // Online multiplayer
  const socketRef = useRef(null)
  const [playerSymbol, setPlayerSymbol] = useState(null)
  const [roomId, setRoomId] = useState('')
  const [onlineStatus, setOnlineStatus] = useState('connecting') // connecting | menu | waiting | playing | ended
  const onlineStatusRef = useRef(onlineStatus)
  onlineStatusRef.current = onlineStatus
  const [onlineEndReason, setOnlineEndReason] = useState(null) // why the match ended: 'left' (opponent) | 'lost' (connection)
  const [rematch, setRematch] = useState(null) // online rematch request: null | 'me' | 'opponent'
  const [onlineMessage, setOnlineMessage] = useState('')
  const [remoteMove, setRemoteMove] = useState(null)

  // Reset only the game board state (used locally and when the opponent resets).
  const resetLocal = useCallback(() => {
    setBoard(createEmptyBoard())
    setActiveSquares(createActiveSquares())
    setTurn(TURNS.X)
    setEndGameOpacity('opacity-100 blur-none')
    setWinner(null)
    setRemoteMove(null)
    setWinningLine(null)
    setResultVisible(false)
    setLastMove(null)
    pencilBusyUntilRef.current = 0
    revealTimersRef.current.forEach(clearTimeout)
    revealTimersRef.current.clear()
    endTimersRef.current.forEach(clearTimeout)
    endTimersRef.current.clear()
    setBoardLocked(false)
    setDisplayTurn(TURNS.X)
    clock.reset()
    setGameDurationMs(null)
    setNewAchievements([])
    maxDeficitRef.current = 0
    setRematch(null)
  }, [clock])

  // Pause the game clock while the app is in the background.
  useEffect(() => {
    let pausedByVisibility = false
    const onVisibilityChange = () => {
      if (document.hidden && clock.isRunning()) {
        clock.pause()
        pausedByVisibility = true
        // The app may be killed in the background: keep the clock of a saved local game exact.
        if (window.localStorage.getItem('board')) window.localStorage.setItem('game-elapsed', String(Math.round(clock.elapsed())))
      } else if (!document.hidden && pausedByVisibility) {
        clock.start()
        pausedByVisibility = false
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [clock])

  // The AI search runs in a Web Worker so it never blocks the UI thread.
  useEffect(() => {
    let worker
    try {
      worker = new Worker(new URL('./aiWorker.js', import.meta.url), { type: 'module' })
    } catch (error) {
      console.error('Could not start AI worker, will compute on main thread:', error)
      return
    }
    // One listener for the worker's whole life; replies to old requests are ignored by id.
    worker.onmessage = (event) => {
      const pending = aiPendingRef.current
      if (!pending || event.data.id !== pending.id) return
      aiPendingRef.current = null
      scheduleAiMove(event.data.move, pending.minThinkMs, pending.start, pending.id)
    }
    // If the worker dies, finish the pending request (and later ones) on the main thread.
    worker.onerror = (error) => {
      console.error('AI worker failed, computing on main thread:', error)
      worker.terminate()
      aiWorkerRef.current = null
      const pending = aiPendingRef.current
      aiPendingRef.current = null
      if (pending) scheduleAiMove(getAiMove(pending.board, pending.forcedSub, pending.difficulty), pending.minThinkMs, pending.start, pending.id)
    }
    aiWorkerRef.current = worker
    return () => worker.terminate()
  }, [])

  // (After the worker exists.) A restored local game keeps its clock running, and if it was the AI's turn
  // (the app was reloaded or killed while it was thinking) the AI moves now.
  useEffect(() => {
    if (!savedGame) return
    clock.start()
    if (gameMode === GAME_MODES.SINGLE && isGameModeSelected && savedGame.turn === TURNS.O) {
      const open = savedGame.activeSquares?.flatMap((s, i) => (s.disableClick ? [] : [i])) ?? []
      triggerAiMove(savedGame.board, open.length === 1 ? open[0] : -1)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keep the sound module in sync with the mute setting.
  useEffect(() => {
    setMuted(soundMuted)
  }, [soundMuted])

  // Unlock audio on the first user interaction (browser autoplay policy).
  useEffect(() => {
    const unlock = () => {
      primeAudio()
      window.removeEventListener('pointerdown', unlock)
    }
    window.addEventListener('pointerdown', unlock)
    return () => window.removeEventListener('pointerdown', unlock)
  }, [])

  function toggleSound() {
    setSoundMuted((prev) => {
      const next = !prev
      window.localStorage.setItem('sound-muted', String(next))
      return next
    })
  }

  useEffect(() => {
    setHaptics(hapticsOn)
  }, [hapticsOn])

  function changeHaptics(next) {
    setHapticsOn(next)
    setHaptics(next) // right away, so the confirmation buzz below isn't swallowed
    window.localStorage.setItem('haptics', String(next))
    if (next) vibrate(15)
  }

  function changeConfirmTap(next) {
    setConfirmTap(next)
    window.localStorage.setItem('confirm-tap', String(next))
  }

  function changeShowPencil(next) {
    setShowPencil(next)
    window.localStorage.setItem('show-pencil', String(next))
  }

  // Open a socket while in online mode; tear it down when leaving.
  useEffect(() => {
    if (gameMode !== GAME_MODES.ONLINE) return

    setOnlineStatus('connecting')
    setOnlineMessage('')
    const socket = io(SERVER_URL, { transports: ['websocket', 'polling'] })
    socketRef.current = socket

    // Reconnecting must not silently throw a player out of a finished match back to the lobby.
    socket.on('connect', () => setOnlineStatus((status) => (status === 'connecting' ? 'menu' : status)))
    socket.on('connect_error', () => setOnlineMessage('online.connectError'))
    // The server closes the room when a player drops, so a lost connection ends the match.
    socket.on('disconnect', () => {
      if (onlineStatusRef.current === 'playing') {
        clock.pause()
        setOnlineEndReason('lost')
        setOnlineStatus('ended')
      } else if (onlineStatusRef.current === 'waiting') {
        setOnlineMessage('online.connectionLost')
        setOnlineStatus('menu')
      }
    })
    socket.on('roomCreated', ({ roomId, symbol }) => {
      setRoomId(roomId)
      setPlayerSymbol(symbol)
      setOnlineStatus('waiting')
    })
    socket.on('roomJoined', ({ roomId, symbol }) => {
      setRoomId(roomId)
      setPlayerSymbol(symbol)
    })
    socket.on('startGame', () => {
      resetLocal()
      setOnlineEndReason(null)
      setOnlineStatus('playing')
    })
    socket.on('opponentMove', ({ boardIndex, squareIndex }) => setRemoteMove([boardIndex, squareIndex]))
    socket.on('opponentWantsRematch', () => setRematch((r) => r ?? 'opponent'))
    socket.on('rematchStart', () => resetLocal())
    socket.on('opponentLeft', () => {
      clock.pause()
      setOnlineEndReason('left')
      setOnlineStatus('ended')
    })
    socket.on('roomError', ({ code, message }) => setOnlineMessage(ROOM_ERR_KEY[code] || message || ''))

    return () => {
      socket.disconnect()
      socketRef.current = null
    }
  }, [gameMode, resetLocal, clock])

  // The AI move is computed off the fresh board and applied here, after the
  // turn has advanced to O, so updateBoard places the AI's mark correctly.
  useEffect(() => {
    if (!aiMove) return
    updateBoard(aiMove[0], aiMove[1])
    setAiMove(null)
    aiThinkingRef.current = false
    setIsAiThinking(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiMove])

  // Apply the opponent's move after the turn state has advanced to their symbol.
  useEffect(() => {
    if (!remoteMove) return
    updateBoard(remoteMove[0], remoteMove[1], true)
    setRemoteMove(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remoteMove])

  function scheduleAiMove(move, minThinkMs, start, requestId) {
    const remaining = Math.max(0, minThinkMs - (performance.now() - start))
    setTimeout(() => {
      if (!aiThinkingRef.current || requestId !== aiRequestIdRef.current) return
      if (move) {
        setAiMove(move)
      } else {
        aiThinkingRef.current = false
        setIsAiThinking(false)
      }
    }, remaining)
  }

  function triggerAiMove(currentBoard, forcedSub) {
    if (aiThinkingRef.current) return
    aiThinkingRef.current = true
    setIsAiThinking(true)

    const minThinkMs = 500 + Math.random() * 400
    const start = performance.now()
    const requestId = ++aiRequestIdRef.current
    const worker = aiWorkerRef.current

    if (worker) {
      aiPendingRef.current = { id: requestId, board: currentBoard, forcedSub, difficulty, minThinkMs, start }
      worker.postMessage({ board: currentBoard, forcedSub, difficulty, id: requestId })
    } else {
      setTimeout(() => {
        scheduleAiMove(getAiMove(currentBoard, forcedSub, difficulty), minThinkMs, start, requestId)
      }, 0)
    }
  }

  function resetGame() {
    resetLocal()
    setAiMove(null)
    aiThinkingRef.current = false
    aiRequestIdRef.current++
    aiPendingRef.current = null
    setIsAiThinking(false)

    clearSavedGame()
  }

  // Online, a rematch needs both players: ask, and the server starts it once the other agrees.
  function handleRematch() {
    if (gameMode !== GAME_MODES.ONLINE) {
      resetGame()
      return
    }
    socketRef.current?.emit('rematchRequest')
    setRematch((r) => (r === 'opponent' ? r : 'me'))
  }

  function resetGameMode() {
    resetGame()
    setIsGameModeSelected(false)
    setGameMode('')
    setPlayerSymbol(null)
    setRoomId('')
    setOnlineMessage('')
    setOnlineStatus('connecting')
    setOnlineEndReason(null)
    setScore({ [TURNS.X]: 0, [TURNS.O]: 0, draws: 0 })
    window.localStorage.removeItem('game-mode')
    window.localStorage.removeItem('is-game-mode-selected')
  }

  function handleCreateRoom(code) {
    socketRef.current?.emit('createRoom', code)
  }

  function handleJoinRoom(code) {
    socketRef.current?.emit('joinRoom', code)
  }

  // The local player's mark; null in 2-player games on one device.
  function myMark() {
    if (gameMode === GAME_MODES.SINGLE) return TURNS.X
    if (gameMode === GAME_MODES.ONLINE) return playerSymbol
    return null
  }

  const countSubBoards = (board, mark) => board.filter((sub) => sub === mark).length

  function scheduleEnd(fn, ms) {
    const timer = setTimeout(() => {
      endTimersRef.current.delete(timer)
      fn()
    }, ms)
    endTimersRef.current.add(timer)
  }

  function saveGameStats(endResult, durationMs, finalBoard, combo) {
    const me = myMark()
    const mode = gameMode === GAME_MODES.SINGLE ? 'ai' : gameMode === GAME_MODES.ONLINE ? 'online' : 'local'
    const outcome = !me
      ? (endResult === TURNS.X ? 'x' : endResult === TURNS.O ? 'o' : 'draw')
      : (endResult === false ? 'draw' : endResult === me ? 'win' : 'loss')
    const stats = recordGame({ mode, difficulty, outcome, durationMs })
    const rival = me === TURNS.X ? TURNS.O : TURNS.X
    const game = {
      mode, difficulty, outcome, durationMs, combo,
      mySubBoards: me ? countSubBoards(finalBoard, me) : 0,
      rivalSubBoards: me ? countSubBoards(finalBoard, rival) : 0,
      maxDeficit: maxDeficitRef.current,
    }
    setNewAchievements(unlockAchievements({ stats, game }))
  }

  function updateBoard(boardIndex, squareIndex, isRemote = false) {
    if (!Array.isArray(board[boardIndex]) || board[boardIndex][squareIndex] !== null || winner !== null) return
    // Online: no moves once the match is over (opponent left / connection lost), and only on your turn.
    if (gameMode === GAME_MODES.ONLINE && (onlineStatus !== 'playing' || (!isRemote && turn !== playerSymbol))) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // A move made while the other pencil is still drawing waits for it to finish.
    const now = performance.now()
    const pencilStartMs = reducedMotion ? 0 : Math.max(0, pencilBusyUntilRef.current - now)
    const travelMs = showPencil ? PENCIL_TRAVEL_MS : 0
    const pencilDelayMs = reducedMotion ? 0 : pencilStartMs + travelMs
    if (!reducedMotion) pencilBusyUntilRef.current = now + pencilStartMs + pencilDrawMs(turn, showPencil)
    playMark(turn, pencilDelayMs / 1000, xGapMs(showPencil) / 1000)
    // Tap feedback only for the local player's own taps (not AI or remote moves).
    if (!isRemote && !(gameMode === GAME_MODES.SINGLE && turn === TURNS.O)) vibrate(12)

    const newBoard = [...board]
    newBoard[boardIndex] = [...newBoard[boardIndex]]
    newBoard[boardIndex][squareIndex] = turn
    setBoard(newBoard)

    const newTurn = turn === TURNS.X ? TURNS.O : TURNS.X
    setTurn(newTurn)

    setLastMove({ mark: turn, cellId: `${boardIndex}-${squareIndex}`, delayMs: pencilDelayMs, startDelayMs: pencilStartMs })

    clock.start()

    const smallBoardWinner = checkWinnerSmallBoard(newBoard[boardIndex])
    let gameEnded = false
    let endResult = null // winning mark, or false for a draw
    let endCombo = null

    if (smallBoardWinner) {
      newBoard[boardIndex] = smallBoardWinner
      const me = myMark()
      if (me) {
        const rival = me === TURNS.X ? TURNS.O : TURNS.X
        maxDeficitRef.current = Math.max(maxDeficitRef.current, countSubBoards(newBoard, rival) - countSubBoards(newBoard, me))
      }
      setBoard(newBoard)
      setLastMove({ mark: turn, cellId: `${boardIndex}-big`, delayMs: pencilDelayMs, startDelayMs: pencilStartMs })
    }

    const mainResult = smallBoardWinner ? findMainWinner(newBoard) : null
    if (mainResult) {
      // Mark the game over now (blocks further moves) but delay the modal +
      // blur so the winning-line animation is seen first.
      setWinner(mainResult.mark)
      setWinningLine(mainResult.combo)
      setScore((s) => ({ ...s, [mainResult.mark]: s[mainResult.mark] + 1 }))
      gameEnded = true
      endResult = mainResult.mark
      endCombo = mainResult.combo
      const celebrate = gameMode !== GAME_MODES.ONLINE || mainResult.mark === playerSymbol
      scheduleEnd(() => {
        if (celebrate) {
          confetti()
          vibrate([40, 60, 40])
        }
        setEndGameOpacity('opacity-70 blur-sm')
        setResultVisible(true)
      }, 1500 + pencilDelayMs)
    } else if (checkEndGame(newBoard)) {
      // Draw: no winner and no sub-board left to play (won or full).
      setWinner(false)
      setScore((s) => ({ ...s, draws: s.draws + 1 }))
      gameEnded = true
      endResult = false
      scheduleEnd(() => {
        setEndGameOpacity('opacity-70 blur-sm')
        setResultVisible(true)
      }, 700 + pencilDelayMs)
    }
    if (gameEnded) {
      // A finished game is not resumed after a reload.
      clearSavedGame()
      clock.pause()
      setGameDurationMs(clock.elapsed())
      saveGameStats(endResult, clock.elapsed(), newBoard, endCombo)
    }

    const newActiveSquares = redirectMove(newBoard, squareIndex, activeSquares)
    const revealMs = reducedMotion ? 0 : pencilBusyUntilRef.current - now
    if (revealMs > 0) {
      setBoardLocked(true)
      const timer = setTimeout(() => {
        revealTimersRef.current.delete(timer)
        setActiveSquares(newActiveSquares)
        setDisplayTurn(newTurn)
        if (revealTimersRef.current.size === 0) setBoardLocked(false)
      }, revealMs)
      revealTimersRef.current.add(timer)
    } else {
      setActiveSquares(newActiveSquares)
      setDisplayTurn(newTurn)
    }

    if (gameMode !== GAME_MODES.ONLINE && !gameEnded) {
      window.localStorage.setItem('board', JSON.stringify(newBoard))
      window.localStorage.setItem('turn', newTurn)
      window.localStorage.setItem('active-squares', JSON.stringify(newActiveSquares))
      window.localStorage.setItem('game-elapsed', String(Math.round(clock.elapsed())))
    }

    if (gameMode === GAME_MODES.SINGLE && newTurn === TURNS.O && !gameEnded) {
      triggerAiMove(newBoard, squareIndex)
    }

    if (gameMode === GAME_MODES.ONLINE && !isRemote) {
      socketRef.current?.emit('move', { roomId, boardIndex, squareIndex })
    }
  }

  const inOnlineLobby =
    gameMode === GAME_MODES.ONLINE &&
    (onlineStatus === 'connecting' || onlineStatus === 'menu' || onlineStatus === 'waiting')

  // Which mark to preview (ghost) on hover — only when it's your turn to move.
  const previewMark =
    winner !== null ? null
    : gameMode === GAME_MODES.DOUBLE ? turn
    : gameMode === GAME_MODES.SINGLE ? (turn === TURNS.X ? TURNS.X : null)
    : gameMode === GAME_MODES.ONLINE ? (turn === playerSymbol && onlineStatus === 'playing' ? turn : null)
    : null

  // Only warn about reset/exit when there's an in-progress board to lose.
  const boardHasMoves = board.some((sub) => (typeof sub === 'string' ? true : sub.some(Boolean)))

  // Before the very first game, offer the guided game once.
  function guardStart(action) {
    if (window.localStorage.getItem(TUTORIAL_DONE_KEY) || totalPlayed(loadStats()) > 0) {
      action()
      return
    }
    setConfirm({
      title: t('tutorial.offerTitle'),
      message: t('tutorial.offerMsg'),
      confirmLabel: t('tutorial.offerConfirm'),
      cancelLabel: t('tutorial.offerCancel'),
      danger: false,
      onConfirm: () => setTutorialOpen(true),
      onCancel: () => {
        window.localStorage.setItem(TUTORIAL_DONE_KEY, 'skipped')
        action()
      },
    })
  }

  function startTutorial() {
    setIsHowToPlayOpen(false)
    setTutorialOpen(true)
  }

  function playAiAfterTutorial() {
    setTutorialOpen(false)
    resetGame()
    setDifficulty(DIFFICULTY.EASY)
    window.localStorage.setItem('difficulty', DIFFICULTY.EASY)
    setGameMode(GAME_MODES.SINGLE)
    setIsGameModeSelected(true)
    window.localStorage.setItem('game-mode', GAME_MODES.SINGLE)
    window.localStorage.setItem('is-game-mode-selected', true)
  }

  function requestReset() {
    if (boardHasMoves && winner === null) {
      setConfirm({
        title: t('confirm.resetTitle'),
        message: t('confirm.resetMsg'),
        confirmLabel: t('confirm.resetConfirm'),
        onConfirm: resetGame,
      })
    } else {
      resetGame()
    }
  }

  function requestExit() {
    if (boardHasMoves) {
      setConfirm({
        title: t('confirm.exitTitle'),
        message: gameMode === GAME_MODES.ONLINE ? t('confirm.exitMsgOnline') : t('confirm.exitMsgLocal'),
        confirmLabel: t('confirm.exitConfirm'),
        onConfirm: resetGameMode,
      })
    } else {
      resetGameMode()
    }
  }

  return (
    // Fixed to the visible viewport like an app shell: the document itself never scrolls, so mobile
    // browsers don't hide their toolbar and drag the header away. Taller screens (menu) scroll inside.
    <main className="fixed inset-0 overflow-y-auto overscroll-contain flex flex-col items-center pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
      {statsTab && <StatsModal initialTab={statsTab} onClose={closeStats} />}
      {isHowToPlayOpen && (
        <HowToPlay setIsHowToPlayOpen={setIsHowToPlayOpen} onStartTutorial={!isGameModeSelected && !tutorialOpen ? startTutorial : undefined}/>
      )}
      <ConfirmDialog
        open={!!confirm}
        title={confirm?.title}
        message={confirm?.message}
        confirmLabel={confirm?.confirmLabel}
        cancelLabel={confirm?.cancelLabel ?? t('common.cancel')}
        danger={confirm?.danger ?? true}
        onConfirm={() => { confirm?.onConfirm?.(); setConfirm(null) }}
        onCancel={() => { confirm?.onCancel?.(); setConfirm(null) }}
      />
      {tutorialOpen ? (
        <Tutorial onExit={() => setTutorialOpen(false)} onPlayAi={playAiAfterTutorial} />
      ) : !isGameModeSelected ? (
        <GameMode guardStart={guardStart} setIsGameModeSelected={setIsGameModeSelected} setGameMode={setGameMode} setIsHowToPlayOpen={setIsHowToPlayOpen} onOpenStats={() => setStatsTab('stats')} onOpenAchievements={() => setStatsTab('achievements')} setDifficulty={setDifficulty}/>
      ) : inOnlineLobby ? (
        <RoomManager
          onlineStatus={onlineStatus}
          roomId={roomId}
          message={onlineMessage ? t(onlineMessage) : ''}
          onCreate={handleCreateRoom}
          onJoin={handleJoinRoom}
          onBack={resetGameMode}
        />
      ) : (
        <>
          <header className={`w-full flex justify-between items-center px-2 sm:px-4 py-1 sm:py-2 ${endGameOpacity}`}>
            <div className="flex items-center gap-2 md:gap-3">
              <button
                className="p-2 md:p-1.5 rounded-full bg-transparent border-0 text-gray-300 hover:text-white hover:bg-white/10 transition duration-200"
                onClick={requestExit}
                aria-label={t('game.exitToMenu')}
                title={t('game.exitToMenu')}
              >
                <ArrowLeftIcon className="h-6 w-6 md:h-5 md:w-5" />
              </button>
              <h2 className="text-xl sm:text-2xl md:text-3xl font-semibold whitespace-nowrap" style={{ lineHeight: 1 }}>Tic Tac Loco</h2>
              {gameMode === GAME_MODES.SINGLE && (
                <span className="hidden sm:inline-flex items-center leading-none px-2.5 py-1 border border-gray-500 text-gray-300 rounded-full text-xs md:text-sm translate-y-[2px]">
                  {t(`difficulty.${difficulty}`)}
                </span>
              )}
              {gameMode === GAME_MODES.ONLINE && (
                <span className="hidden sm:inline-flex items-center leading-none px-2.5 py-1 border border-gray-500 text-gray-300 rounded-full text-xs md:text-sm translate-y-[2px]">
                  {t('online.room')} {roomId} · {playerSymbol}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 sm:gap-2">
              {gameMode !== GAME_MODES.ONLINE && (
                <button
                  className="p-2 md:p-1.5 rounded-full bg-transparent border-0 text-gray-300 hover:text-white hover:bg-white/10 transition duration-200"
                  onClick={requestReset}
                  aria-label={t('game.restart')}
                  title={t('game.restart')}
                >
                  <RotateCcwIcon className="h-6 w-6 md:h-5 md:w-5" />
                </button>
              )}
              <button
                className="p-2 md:p-1.5 rounded-full bg-transparent border-0 text-gray-300 hover:text-white hover:bg-white/10 transition duration-200"
                onClick={() => setIsHowToPlayOpen(true)}
                aria-label={t('common.howToPlay')}
                title={t('common.howToPlay')}
              >
                <span className="inline-flex items-center justify-center h-6 w-6 md:h-5 md:w-5 text-2xl font-bold leading-none">?</span>
              </button>
              <SettingsMenu
                soundOn={!soundMuted}
                onSoundChange={toggleSound}
                hapticsOn={hapticsOn}
                onHapticsChange={changeHaptics}
                confirmTap={confirmTap}
                onConfirmTapChange={changeConfirmTap}
                showPencil={showPencil}
                onShowPencilChange={changeShowPencil}
              />
              {/* On narrow phones the language lives in the settings menu instead. */}
              <div className="hidden sm:flex">
                <LanguageToggle />
              </div>
            </div>
          </header>
          {/* Spread over the screen: clock on top, board in the middle, players row at the bottom. */}
          <section className="flex-1 min-h-0 w-full flex flex-col items-center justify-between pb-3 md:pb-6">
            <div className={`flex flex-col items-center gap-1 pt-1 ${endGameOpacity}`}>
              {gameMode === GAME_MODES.ONLINE && onlineStatus === 'ended' && (
                <div className="px-4 py-2 bg-red-500/20 border border-red-500 text-red-300 rounded-md text-sm">
                  {t(onlineEndReason === 'lost' ? 'online.connectionLost' : 'online.opponentLeft')}
                </div>
              )}
              {gameMode === GAME_MODES.ONLINE && onlineStatus === 'playing' && !winner && (
                <p className={`text-sm font-semibold ${displayTurn === playerSymbol ? 'text-green-400' : 'text-gray-400'}`}>
                  {displayTurn === playerSymbol ? t('game.yourTurn') : t('game.opponentTurn')}
                </p>
              )}
              <GameClock clock={clock} />
            </div>
            <div className="flex justify-center w-full max-w-md md:max-w-full px-3 sm:px-0">
              <Board board={board} updateBoard={updateBoard} turn={turn} endGameOpacity={endGameOpacity} activeSquares={activeSquares} gameMode={gameMode} previewMark={previewMark} winningLine={winningLine} winner={winner} lastMove={lastMove} boardLocked={boardLocked} showPencil={showPencil} confirmTap={confirmTap} />
            </div>
            <Turns turn={displayTurn} endGameOpacity={endGameOpacity} gameMode={gameMode} isAiThinking={showAiThinking} score={score} />
            {resultVisible && (
              <WinnerModal
                winner={winner}
                gameMode={gameMode}
                playerSymbol={playerSymbol}
                score={score}
                durationMs={gameDurationMs}
                onRematch={handleRematch}
                onChangeMode={resetGameMode}
                rematch={rematch}
                opponentGone={gameMode === GAME_MODES.ONLINE && onlineStatus === 'ended'}
                newAchievements={newAchievements}
                onShowStats={() => setStatsTab('stats')}
                onShowAchievements={() => setStatsTab('achievements')}
              />
            )}
          </section>
        </>
      )}
    </main>
  )
}

export default App
