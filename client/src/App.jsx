import './App.css'
import { GAME_MODES, TURNS, DIFFICULTY, PENCIL_TRAVEL_MS, TIME_CONTROLS, DEV_TOOLS } from './constants'
import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useI18n } from './i18n/i18n'
import Turns from './components/Turns'
import Board from './components/Board'
import { pencilDrawMs, xGapMs } from './markTiming'
import GameMode from './components/GameMode'
import RoomManager from './components/RoomManager'
import { brandConfetti } from './celebrate'
import WinnerModal from './components/WinnerModal'
import DevTools from './components/DevTools'
import HowToPlay from './components/HowToPlay'
import StatsModal from './components/StatsModal'
import Tutorial, { TUTORIAL_DONE_KEY } from './components/Tutorial'
import { recordGame, loadStats } from './stats'
import { unlockAchievements, totalPlayed, loadUnlocked } from './achievements'
import { syncUnlocks } from './unlocks'
import { resolveMarkColors, markPalette } from './colors'
import { MarkColorsContext } from './markColorsContext'
import ConfirmDialog from './components/ConfirmDialog'
import GameHeader from './components/GameHeader'
import GameClock from './components/GameClock'
import { playMark } from './sound'
import { vibrate } from './haptics'
import { useDelayedFlag } from './hooks/useDelayedFlag'
import { useSettings } from './hooks/useSettings'
import { useGameClock } from './hooks/useGameClock'
import { useAiPlayer } from './hooks/useAiPlayer'
import { useOnlineRoom } from './hooks/useOnlineRoom'
import { useChessClock } from './hooks/useChessClock'
import { checkWinnerSmallBoard, checkEndGame, findMainWinner, redirectMove, createEmptyBoard, createActiveSquares, replayMoves } from './board'
import { loadSavedGame, clearSavedGame, readGameMode, readDifficulty, readTimeControl } from './savedGame'
import { loadProfile } from './profile'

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
  const settings = useSettings()
  const { showPencil, confirmTap } = settings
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
  const clock = useGameClock(savedGame?.elapsedMs ?? 0)
  const [gameDurationMs, setGameDurationMs] = useState(null)
  const [newAchievements, setNewAchievements] = useState([]) // unlocked by the game that just ended
  const [newUnlocks, setNewUnlocks] = useState([]) // characters / colours earned by that game
  const maxDeficitRef = useRef(0) // largest sub-board lead the rival had this game (for "comeback")
  const [endReason, setEndReason] = useState(null) // 'timeout' when the game ended on the clock

  // Timed mode: the menu's choice applies to new local games; each game keeps its own control.
  const [timeControl, setTimeControl] = useState(readTimeControl)
  const gameTimeControlRef = useRef(savedGame?.timeControl ?? 'none')
  const chess = useChessClock((mark) => handleTimeout(mark))

  // The AI and the online opponent play through updateBoard (always the latest one).
  const ai = useAiPlayer((boardIndex, squareIndex) => updateBoard(boardIndex, squareIndex))
  const showAiThinking = useDelayedFlag(ai.isThinking)

  // Reset only the game board state (used locally and when the opponent resets).
  const resetLocal = useCallback(() => {
    setBoard(createEmptyBoard())
    setActiveSquares(createActiveSquares())
    setTurn(TURNS.X)
    setEndGameOpacity('opacity-100 blur-none')
    setWinner(null)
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
    setNewUnlocks([])
    setEndReason(null)
    maxDeficitRef.current = 0
  }, [clock])

  const online = useOnlineRoom(gameMode === GAME_MODES.ONLINE, {
    onStart: resetLocal,
    onRematchStart: resetLocal,
    onOpponentMove: (boardIndex, squareIndex) => updateBoard(boardIndex, squareIndex, true),
    onResume: resumeFromMoves,
    onMatchEnd: handleOnlineMatchEnd,
  })
  const { playerSymbol } = online

  // Characters and colours earned before they existed (from saved stats and achievements).
  useEffect(() => {
    syncUnlocks({ stats: loadStats(), achievements: loadUnlocked() })
  }, [])

  // Colours of ✕ and ○ in this game: yours vs the AI, both players' online, classic on one device.
  const profile = loadProfile()
  const myColors = gameMode === GAME_MODES.DOUBLE ? null : profile.colors
  const rivalColors = gameMode === GAME_MODES.ONLINE ? online.opponent?.colors ?? null : null
  const markIds = playerSymbol === TURNS.O && gameMode === GAME_MODES.ONLINE
    ? resolveMarkColors(rivalColors, myColors)
    : resolveMarkColors(myColors, rivalColors)
  const markKey = `${markIds[TURNS.X]}|${markIds[TURNS.O]}`
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const markColors = useMemo(() => markPalette(markIds), [markKey])

  // A restored local game keeps its clock running, and if it was the AI's turn
  // (the app was reloaded or killed while it was thinking) the AI moves now.
  useEffect(() => {
    if (!savedGame) return
    clock.start()
    const control = gameMode !== GAME_MODES.ONLINE && TIME_CONTROLS[savedGame.timeControl]
    if (control) chess.reset(control, savedGame.clocks)?.start(savedGame.turn === TURNS.O && gameMode === GAME_MODES.SINGLE ? null : savedGame.turn)
    if (gameMode === GAME_MODES.SINGLE && isGameModeSelected && savedGame.turn === TURNS.O) {
      const open = savedGame.activeSquares?.flatMap((s, i) => (s.disableClick ? [] : [i])) ?? []
      ai.request(savedGame.board, open.length === 1 ? open[0] : -1, difficulty)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // A new local game gets the chosen time control (online games have no clock).
  function newGameClock(mode, chosen = timeControl) {
    const key = mode === GAME_MODES.ONLINE ? 'none' : chosen
    gameTimeControlRef.current = key
    chess.reset(TIME_CONTROLS[key])
  }

  function resetGame() {
    resetLocal()
    ai.cancel()
    clearSavedGame()
    newGameClock(gameMode)
  }

  // The running player's time is up: they lose.
  function handleTimeout(mark) {
    if (winner !== null) return
    ai.cancel()
    finishGame({ result: mark === TURNS.X ? TURNS.O : TURNS.X, finalBoard: board, reason: 'timeout' })
  }

  // Starts the clock of the player to move (the AI has none).
  function startTurnClock(mark) {
    if (!chess.clock || (gameMode === GAME_MODES.SINGLE && mark === TURNS.O)) return
    chess.clock.start(mark)
  }

  // Online, a rematch needs both players (see useOnlineRoom).
  function handleRematch() {
    if (gameMode !== GAME_MODES.ONLINE) {
      resetGame()
      return
    }
    online.requestRematch()
  }

  function resetGameMode() {
    resetGame()
    setIsGameModeSelected(false)
    setGameMode('')
    setScore({ [TURNS.X]: 0, [TURNS.O]: 0, draws: 0 })
    chess.reset(null)
    window.localStorage.removeItem('game-mode')
    window.localStorage.removeItem('is-game-mode-selected')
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

  // result: winning mark, or false for a draw. delayMs lets the last mark finish drawing first.
  // Online, after a reload: rebuild the match from the server's moves (no sounds, no stats).
  function resumeFromMoves(moves, elapsedMs = 0) {
    resetLocal()
    clock.reset(elapsedMs)
    const game = replayMoves(moves)
    setBoard(game.board)
    setActiveSquares(game.activeSquares)
    setTurn(game.turn)
    setDisplayTurn(game.turn)
    if (game.last) {
      const { mark, boardIndex, squareIndex, wonSubBoard } = game.last
      setLastMove({ mark, cellId: wonSubBoard ? `${boardIndex}-big` : `${boardIndex}-${squareIndex}`, delayMs: 0, startDelayMs: 0 })
    }
    if (game.winner === null) {
      if (moves.length > 0) clock.start()
      return
    }
    setWinner(game.winner)
    setWinningLine(game.combo)
    setEndGameOpacity('opacity-70 blur-sm')
    setResultVisible(true)
  }

  // Online, the match ended without a result on the board. Once the game has started, leaving counts:
  // the opponent leaving (or never coming back) is a win, losing our own connection is a loss.
  // With no move played yet it is just called off.
  function handleOnlineMatchEnd(reason) {
    clock.pause()
    const started = board.some((sub) => (typeof sub === 'string' ? true : sub.some(Boolean)))
    if (winner !== null || !started || !playerSymbol) return
    const rival = playerSymbol === TURNS.X ? TURNS.O : TURNS.X
    finishGame({ result: reason === 'left' ? playerSymbol : rival, finalBoard: board, reason: reason === 'left' ? 'forfeit' : 'disconnected' })
  }

  // record: false ends the game without saving stats or achievements (dev shortcut).
  function finishGame({ result, finalBoard, combo = null, delayMs = 0, reason = null, record = true }) {
    // Mark the game over now (blocks further moves) but delay the modal + blur so the
    // winning line (or the last mark) is seen first.
    setWinner(result)
    setEndReason(reason)
    if (result) {
      setWinningLine(combo)
      setScore((s) => ({ ...s, [result]: s[result] + 1 }))
    } else {
      setScore((s) => ({ ...s, draws: s.draws + 1 }))
    }
    const me = myMark()
    const celebrate = result && (!me || result === me)
    scheduleEnd(() => {
      if (celebrate) {
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) brandConfetti()
        vibrate([40, 60, 40])
      }
      setEndGameOpacity('opacity-70 blur-sm')
      setResultVisible(true)
    }, (combo ? 1500 : 700) + delayMs)
    // A finished game is not resumed after a reload.
    clearSavedGame()
    clock.pause()
    chess.clock?.stop()
    setGameDurationMs(clock.elapsed())
    if (record) saveGameStats(result, clock.elapsed(), finalBoard, combo, reason === 'forfeit' || reason === 'disconnected')
  }

  // offBoard: an online game decided by abandonment / lost connection, not on the board.
  function saveGameStats(endResult, durationMs, finalBoard, combo, offBoard = false) {
    const me = myMark()
    const mode = gameMode === GAME_MODES.SINGLE ? 'ai' : gameMode === GAME_MODES.ONLINE ? 'online' : 'local'
    const outcome = !me
      ? (endResult === TURNS.X ? 'x' : endResult === TURNS.O ? 'o' : 'draw')
      : (endResult === false ? 'draw' : endResult === me ? 'win' : 'loss')
    const stats = recordGame({ mode, difficulty, outcome, durationMs, offBoard })
    const rival = me === TURNS.X ? TURNS.O : TURNS.X
    const game = {
      mode, difficulty, outcome, durationMs, combo, offBoard,
      mySubBoards: me ? countSubBoards(finalBoard, me) : 0,
      rivalSubBoards: me ? countSubBoards(finalBoard, rival) : 0,
      maxDeficit: maxDeficitRef.current,
    }
    setNewAchievements(unlockAchievements({ stats, game }))
    setNewUnlocks(syncUnlocks({ stats, achievements: loadUnlocked() }))
  }

  function updateBoard(boardIndex, squareIndex, isRemote = false) {
    if (!Array.isArray(board[boardIndex]) || board[boardIndex][squareIndex] !== null || winner !== null) return
    // Online: no moves once the match is over (opponent left / connection lost), and only on your turn.
    if (gameMode === GAME_MODES.ONLINE && (online.status !== 'playing' || (!isRemote && turn !== playerSymbol))) return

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
    chess.clock?.moveMade(turn)

    const smallBoardWinner = checkWinnerSmallBoard(newBoard[boardIndex])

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
    // Draw: no winner and no sub-board left to play (won or full).
    const gameEnded = Boolean(mainResult) || checkEndGame(newBoard)
    if (gameEnded) finishGame({ result: mainResult ? mainResult.mark : false, finalBoard: newBoard, combo: mainResult?.combo, delayMs: pencilDelayMs })

    const newActiveSquares = redirectMove(newBoard, squareIndex, activeSquares)
    const revealMs = reducedMotion ? 0 : pencilBusyUntilRef.current - now
    if (revealMs > 0) {
      setBoardLocked(true)
      const timer = setTimeout(() => {
        revealTimersRef.current.delete(timer)
        setActiveSquares(newActiveSquares)
        setDisplayTurn(newTurn)
        if (!gameEnded) startTurnClock(newTurn)
        if (revealTimersRef.current.size === 0) setBoardLocked(false)
      }, revealMs)
      revealTimersRef.current.add(timer)
    } else {
      setActiveSquares(newActiveSquares)
      setDisplayTurn(newTurn)
      if (!gameEnded) startTurnClock(newTurn)
    }

    if (gameMode !== GAME_MODES.ONLINE && !gameEnded) {
      window.localStorage.setItem('board', JSON.stringify(newBoard))
      window.localStorage.setItem('turn', newTurn)
      window.localStorage.setItem('active-squares', JSON.stringify(newActiveSquares))
      window.localStorage.setItem('game-elapsed', String(Math.round(clock.elapsed())))
      window.localStorage.setItem('game-time-control', gameTimeControlRef.current)
      if (chess.clock) window.localStorage.setItem('game-clocks', JSON.stringify(chess.clock.snapshot()))
    }

    if (gameMode === GAME_MODES.SINGLE && newTurn === TURNS.O && !gameEnded) {
      ai.request(newBoard, squareIndex, difficulty)
    }

    if (gameMode === GAME_MODES.ONLINE && !isRemote) {
      online.sendMove(boardIndex, squareIndex)
    }
  }

  const inOnlineLobby =
    gameMode === GAME_MODES.ONLINE &&
    ['connecting', 'menu', 'waiting', 'searching', 'matched'].includes(online.status)

  // Which mark to preview (ghost) on hover — only when it's your turn to move.
  const previewMark =
    winner !== null ? null
    : gameMode === GAME_MODES.DOUBLE ? turn
    : gameMode === GAME_MODES.SINGLE ? (turn === TURNS.X ? TURNS.X : null)
    : gameMode === GAME_MODES.ONLINE ? (turn === playerSymbol && online.status === 'playing' ? turn : null)
    : null

  // Only warn about reset/exit when there's an in-progress board to lose.
  const boardHasMoves = board.some((sub) => (typeof sub === 'string' ? true : sub.some(Boolean)))
  // Your turn and you were sent to a closed board: you may play anywhere.
  const freeChoiceHint = previewMark !== null && !boardLocked && boardHasMoves && activeSquares.every((s) => !s.disableClick)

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

  // level: AI difficulty (vs AI only); timeKey: time control chosen for this game (remembered).
  function startGame(mode, level, timeKey) {
    if (level) {
      setDifficulty(level)
      window.localStorage.setItem('difficulty', level)
    }
    if (timeKey) {
      setTimeControl(timeKey)
      window.localStorage.setItem('time-control', timeKey)
    }
    setGameMode(mode)
    setIsGameModeSelected(true)
    newGameClock(mode, timeKey ?? timeControl)
    window.localStorage.setItem('game-mode', mode)
    window.localStorage.setItem('is-game-mode-selected', 'true')
  }

  function playAiAfterTutorial() {
    setTutorialOpen(false)
    resetGame()
    startGame(GAME_MODES.SINGLE, DIFFICULTY.EASY)
  }

  // Nobody to play online: leave the search and play the AI at the last difficulty.
  function playAiFromSearch() {
    resetGameMode()
    startGame(GAME_MODES.SINGLE, difficulty)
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
        message: gameMode === GAME_MODES.ONLINE ? t(winner === null ? 'confirm.exitMsgOnline' : 'confirm.exitMsgOnlineEnded') : t('confirm.exitMsgLocal'),
        confirmLabel: t('confirm.exitConfirm'),
        onConfirm: () => {
          // Leaving an online match in progress counts as a loss.
          if (gameMode === GAME_MODES.ONLINE && winner === null && playerSymbol) saveGameStats(playerSymbol === TURNS.X ? TURNS.O : TURNS.X, clock.elapsed(), board, null, true)
          resetGameMode()
        },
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
        <HowToPlay onClose={() => setIsHowToPlayOpen(false)} onStartTutorial={!isGameModeSelected && !tutorialOpen ? startTutorial : undefined} />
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
        <GameMode
          onStart={startGame}
          guardStart={guardStart}
          timeControl={timeControl}
          onOpenHowToPlay={() => setIsHowToPlayOpen(true)}
          onOpenStats={() => setStatsTab('stats')}
        />
      ) : inOnlineLobby ? (
        <MarkColorsContext.Provider value={markColors}>
        <RoomManager
          onlineStatus={online.status}
          roomId={online.roomId}
          message={online.message ? t(online.message) : ''}
          opponent={online.opponent}
          playerSymbol={playerSymbol}
          onCreate={online.createRoom}
          onJoin={online.joinRoom}
          onFindMatch={online.findMatch}
          onCancelSearch={online.cancelMatch}
          onPlayAi={playAiFromSearch}
          onBack={resetGameMode}
        />
        </MarkColorsContext.Provider>
      ) : (
        <MarkColorsContext.Provider value={markColors}>
          <GameHeader
            className={endGameOpacity}
            modeLabel={
              gameMode === GAME_MODES.SINGLE ? `${t('game.vsAi')} · ${t(`difficulty.${difficulty}`)}`
              : gameMode === GAME_MODES.ONLINE ? `${online.randomMatch ? t('menu.online') : `${t('online.room')} ${online.roomId}`} · ${playerSymbol ?? ''}`
              : t('game.twoPlayers')
            }
            onExit={requestExit}
            onRestart={gameMode !== GAME_MODES.ONLINE ? requestReset : null}
            onHelp={() => setIsHowToPlayOpen(true)}
            settings={settings}
          />
          {/* Spread over the screen: clock on top, board in the middle, players row at the bottom. */}
          <section className="relative flex-1 min-h-0 w-full flex flex-col items-center justify-between pb-3 md:pb-6">
            {/* Online notices float over the top of the screen, so the board never moves. */}
            {gameMode === GAME_MODES.ONLINE && (online.status === 'ended' || online.status === 'reconnecting' || (online.status === 'playing' && online.opponentAway)) && (
              <div className="pointer-events-none absolute inset-x-0 top-1 z-20 flex justify-center px-4" role="status">
                <div className={`pointer-events-none max-w-sm px-4 py-2 rounded-xl text-sm text-center shadow-modal backdrop-blur ${online.status === 'ended' ? 'bg-red-950/85 border border-red-500/70 text-red-200' : 'bg-[#2b2410]/90 border border-gold/60 text-yellow-100'}`}>
                  {t(online.status === 'ended' ? (online.endReason === 'lost' ? 'online.connectionLost' : 'online.opponentLeft') : online.status === 'reconnecting' ? 'online.reconnecting' : 'online.opponentAway')}
                </div>
              </div>
            )}
            <div className={`flex flex-col items-center gap-1 pt-1 ${endGameOpacity}`}>
              {gameMode === GAME_MODES.ONLINE && online.status === 'playing' && !winner && (
                <p className={`text-sm font-semibold ${displayTurn === playerSymbol ? 'text-gold' : 'text-gray-400'}`}>
                  {displayTurn === playerSymbol ? t('game.yourTurn') : t('game.opponentTurn')}
                </p>
              )}
              {!chess.clock && <GameClock clock={clock} />}
              {/* Fixed-height line so the board doesn't move when the hint appears. */}
              <p className={`h-5 text-sm text-gold transition-opacity duration-300 ${freeChoiceHint ? 'opacity-100' : 'opacity-0'}`} aria-live="polite">
                {freeChoiceHint ? t('game.playAnywhere') : ''}
              </p>
            </div>
            <div className="flex justify-center w-full max-w-md md:max-w-full px-3 sm:px-0">
              <Board board={board} updateBoard={updateBoard} turn={turn} endGameOpacity={endGameOpacity} activeSquares={activeSquares} gameMode={gameMode} previewMark={previewMark} winningLine={winningLine} winner={winner} lastMove={lastMove} boardLocked={boardLocked} showPencil={showPencil} confirmTap={confirmTap} reservedHeight={gameMode === GAME_MODES.ONLINE ? '16rem' : undefined} />
            </div>
            <Turns turn={displayTurn} endGameOpacity={endGameOpacity} gameMode={gameMode} isAiThinking={showAiThinking} score={score} chessClock={chess.clock} myAvatar={profile.avatar} playerSymbol={playerSymbol} myName={profile.name} opponent={online.opponent} />
            {DEV_TOOLS && winner === null && <DevTools onEnd={(result) => finishGame({ result, finalBoard: board, record: false })} />}
            {resultVisible && (
              <WinnerModal
                winner={winner}
                gameMode={gameMode}
                playerSymbol={playerSymbol}
                score={score}
                durationMs={gameDurationMs}
                endReason={endReason}
                onRematch={handleRematch}
                onChangeMode={resetGameMode}
                rematch={online.rematch}
                opponentGone={gameMode === GAME_MODES.ONLINE && online.status === 'ended'}
                newAchievements={newAchievements}
                newUnlocks={newUnlocks}
                onShowStats={() => setStatsTab('stats')}
                onShowAchievements={() => setStatsTab('achievements')}
              />
            )}
          </section>
        </MarkColorsContext.Provider>
      )}
    </main>
  )
}

export default App
