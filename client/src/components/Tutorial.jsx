import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { ArrowLeftIcon, GraduationCapIcon, LightbulbIcon } from 'lucide-react'
import Board from './Board'
import { TURNS } from '../constants'
import { checkWinnerSmallBoard, findMainWinner, redirectMove } from '../board'
import { playMark } from '../sound'
import { vibrate } from '../haptics'
import { unlockById } from '../achievements'
import { placeBubble } from '../coachPlacement'
import { layoutAnnotations } from '../tutorialAnnotations'
import { useI18n } from '../i18n/i18n'

const X = TURNS.X
const O = TURNS.O
const OPPONENT_DELAY_MS = 700

const ACTIVE = { opacity: 'opacity-100', disableClick: false, hover: 'hover:cursor-pointer' }
const DIMMED = { opacity: 'opacity-25', disableClick: true, hover: '' }
const allActive = () => Array.from({ length: 9 }, () => ACTIVE)
// While the coach is talking (or the opponent moves) nothing is clickable.
const locked = (squares) => squares.map((s) => ({ ...s, disableClick: true, hover: '' }))

// "A few moves later": X has won the top-left board and has two in a row in
// the centre board (cells 2, 4) and in the bottom-right board (cells 0, 4).
const FAST_FORWARD_BOARD = [
  X,
  [O, null, null, null, X, null, null, null, null],
  [null, null, null, null, O, null, null, null, X],
  [O, null, null, null, null, null, null, null, null],
  [O, null, X, null, X, null, null, null, O],
  [null, null, null, null, X, null, null, null, null],
  [null, null, O, null, null, null, null, null, null],
  [X, null, null, null, O, null, null, null, null],
  [X, null, O, null, X, null, null, null, null],
]

// Script. `target` = the cell the player must tap; steps without one advance with "Next".
const STEPS = ['intro', 'firstMove', 'sent', 'yourTurn', 'fastForward', 'winSmall', 'boardWon', 'freeChoice', 'done']
const TARGETS = { firstMove: [4, 2], yourTurn: [4, 4], winSmall: [4, 6], freeChoice: [8, 8] }
// What the coach bubble points at in each step (a cell, a sub-board, or the whole board).
const ANCHORS = {
  intro: null,
  firstMove: '[data-cell="4-2"]',
  sent: '[data-subboard="2"]',
  yourTurn: '[data-cell="4-4"]',
  fastForward: '[data-subboard="0"]',
  winSmall: '[data-cell="4-6"]',
  boardWon: '[data-subboard="4"]',
  freeChoice: '[data-cell="8-8"]',
}
// What each step talks about and must stay visible (the bubble never covers these
// if it can avoid it). The opponent's latest move is always protected too.
const NARROW_BUBBLE_PX = 220

const PROTECT = {
  intro: [],
  firstMove: ['[data-cell="4-2"]'],
  sent: ['[data-subboard="2"]', '[data-cell="4-2"]'],
  yourTurn: ['[data-cell="4-4"]', '[data-cell="2-4"]'],
  fastForward: ['[data-subboard="0"]', '[data-cell="4-0"]'],
  winSmall: ['[data-subboard="4"]'],
  boardWon: ['[data-subboard="4"]', '[data-subboard="6"]'],
  freeChoice: ['[data-subboard="0"]', '[data-subboard="4"]', '[data-subboard="8"]'],
}

// Green rings / arrows / lines drawn on the board for each step (see tutorialAnnotations.js):
// the picture carries the rule, the bubble text backs it up.
const ANNOTATIONS = {
  intro: [{ ring: { board: 4 } }],
  sent: [{ ring: { cell: [4, 2] } }, { arrow: { from: { cell: [4, 2] }, to: { board: 2 } } }, { ring: { board: 2 } }],
  yourTurn: [{ ring: { cell: [2, 4] } }, { arrow: { from: { cell: [2, 4] }, to: { board: 4 } } }, { ring: { board: 4 } }],
  fastForward: [{ ring: { cell: [4, 0] } }, { arrow: { from: { cell: [4, 0] }, to: { board: 0 } } }, { ring: { board: 0 } }],
  winSmall: [{ line: { from: { cell: [4, 2] }, to: { cell: [4, 6] } } }],
  boardWon: [{ ring: { cell: [4, 6] } }, { arrow: { from: { cell: [4, 6] }, to: { board: 6 } } }, { ring: { board: 6 } }],
  freeChoice: [
    { ring: { cell: [6, 4] } },
    { arrow: { from: { cell: [6, 4] }, to: { board: 4 } } },
    { ban: { board: 4 } },
    { line: { from: { board: 0 }, to: { board: 8 } } },
  ],
}
const ANNO_COLOR = '#4ade80' // green-400, as in the "How to play" screenshots
const ANNO_STAGGER_MS = 220

export const TUTORIAL_DONE_KEY = 'tutorial-done'

// Scripted first game that teaches the rules on the real board.
export default function Tutorial({ onExit, onPlayAi }) {
  const { t } = useI18n()
  const [step, setStep] = useState('intro')
  const [board, setBoard] = useState(() => Array.from({ length: 9 }, () => Array(9).fill(null)))
  const [active, setActive] = useState(() => locked(allActive()))
  const [lastMove, setLastMove] = useState(null)
  const [highlightBoard, setHighlightBoard] = useState(null)
  const [winningLine, setWinningLine] = useState(null)
  const [opponentMoving, setOpponentMoving] = useState(false)
  const [unlocked, setUnlocked] = useState(null)
  const boardRef = useRef(board)
  boardRef.current = board
  const timers = useRef([])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const stageRef = useRef(null)
  const bubbleRef = useRef(null)
  const [placement, setPlacement] = useState(null) // { step, left, top, side, arrow }
  const [annotations, setAnnotations] = useState(null) // { step, items }

  // Measure the bubble, then put it where it covers nothing important (see coachPlacement.js).
  useLayoutEffect(() => {
    const stage = stageRef.current
    const bubbleEl = bubbleRef.current
    if (!stage || !bubbleEl) return
    const place = () => {
      const lastOpponentCell = lastMove?.mark === O ? stage.querySelector(`[data-cell="${lastMove.cellId}"]`) : null
      const protect = [...PROTECT[step].map((sel) => stage.querySelector(sel)), lastOpponentCell].filter(Boolean)
      const anno = layoutAnnotations(stage, ANNOTATIONS[step] ?? [])
      setAnnotations({ step, items: anno.items })
      // Measure the bubble at its normal width and a narrower one (taller) to fit smaller gaps.
      const normalWidth = Math.min(300, stage.clientWidth - 16)
      const sizes = [normalWidth, Math.min(NARROW_BUBBLE_PX, normalWidth)].map((width) => {
        bubbleEl.style.width = `${width}px`
        return { width, height: bubbleEl.offsetHeight }
      })
      const result = placeBubble({
        stage,
        board: stage.querySelector('[data-board]'),
        anchor: ANCHORS[step] ? stage.querySelector(ANCHORS[step]) : null,
        protect,
        protectRects: anno.rects,
        sizes,
      })
      bubbleEl.style.width = `${result.width}px`
      setPlacement({ step, ...result })
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [step, board, lastMove, opponentMoving])
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))

  const target = TARGETS[step]
  const stepNumber = STEPS.indexOf(step)

  // Places a mark (claiming the small board if it completes a line).
  function place(current, b, s, mark) {
    const next = [...current]
    next[b] = [...next[b]]
    next[b][s] = mark
    const smallWinner = checkWinnerSmallBoard(next[b])
    if (smallWinner) next[b] = smallWinner
    playMark(mark)
    setLastMove({ mark, cellId: smallWinner ? `${b}-big` : `${b}-${s}`, delayMs: 0, startDelayMs: 0 })
    setBoard(next)
    return next
  }

  function opponentPlays(b, s, nextStep) {
    setOpponentMoving(true)
    later(() => {
      const next = place(boardRef.current, b, s, O)
      setActive(redirectMove(next, s, allActive()))
      setOpponentMoving(false)
      setStep(nextStep)
    }, OPPONENT_DELAY_MS)
  }

  function finish() {
    window.localStorage.setItem(TUTORIAL_DONE_KEY, 'completed')
    setUnlocked(unlockById('tutorial'))
  }

  function handleTap(b, s) {
    if (!target || opponentMoving || b !== target[0] || s !== target[1]) return
    vibrate(12)
    const next = place(board, b, s, X)
    if (step === 'firstMove') {
      // The opponent is sent to the board matching the cell just played.
      setActive(locked(redirectMove(next, s, allActive())))
      setHighlightBoard(2)
      setStep('sent')
    } else if (step === 'yourTurn') {
      setActive(locked(redirectMove(next, s, allActive())))
      opponentPlays(4, 0, 'fastForward')
    } else if (step === 'winSmall') {
      setActive(locked(allActive()))
      setStep('boardWon')
    } else if (step === 'freeChoice') {
      setActive(locked(allActive()))
      setWinningLine(findMainWinner(next).combo)
      finish()
      later(() => {
        confetti()
        vibrate([40, 60, 40])
        setStep('done')
      }, 900)
    }
  }

  function handleNext() {
    if (step === 'intro') {
      setActive(allActive())
      setStep('firstMove')
    } else if (step === 'sent') {
      setHighlightBoard(null)
      opponentPlays(2, 4, 'yourTurn')
    } else if (step === 'fastForward') {
      setLastMove(null)
      setBoard(FAST_FORWARD_BOARD)
      setActive(allActive().map((s, i) => (i === 4 ? ACTIVE : DIMMED)))
      setStep('winSmall')
    } else if (step === 'boardWon') {
      opponentPlays(6, 4, 'freeChoice')
    }
  }

  function skip() {
    if (!window.localStorage.getItem(TUTORIAL_DONE_KEY)) window.localStorage.setItem(TUTORIAL_DONE_KEY, 'skipped')
    onExit()
  }

  const isDone = step === 'done'

  const dots = (
    <div className="flex gap-1.5" aria-hidden="true">
      {STEPS.map((id, i) => (
        <span key={id} className={`h-1.5 rounded-full transition-all duration-300 ${i === stepNumber ? 'w-4 bg-amber-500' : i < stepNumber ? 'w-1.5 bg-amber-400/70' : 'w-1.5 bg-gray-300'}`} />
      ))}
    </div>
  )

  const showBubble = !isDone && !opponentMoving && !winningLine
  const placed = placement?.step === step
  const ARROW_EDGE = {
    top: '-top-1.5 border-l border-t',
    bottom: '-bottom-1.5 border-r border-b',
    left: '-left-1.5 border-l border-b',
    right: '-right-1.5 border-r border-t',
  }

  return (
    <>
      <header className="w-full flex justify-between items-center px-2 sm:px-4 py-1 sm:py-2">
        <div className="flex items-center gap-2 md:gap-3">
          <button
            className="p-2 md:p-1.5 rounded-full bg-transparent border-0 text-gray-300 hover:text-white hover:bg-white/10 transition duration-200"
            onClick={skip}
            aria-label={t('game.exitToMenu')}
            title={t('game.exitToMenu')}
          >
            <ArrowLeftIcon className="h-6 w-6 md:h-5 md:w-5" />
          </button>
          <h2 className="text-xl sm:text-2xl md:text-3xl font-semibold whitespace-nowrap" style={{ lineHeight: 1 }}>{t('tutorial.title')}</h2>
        </div>
        {!isDone && (
          <button
            className="px-3 py-1.5 rounded-full bg-transparent border border-gray-500 text-sm text-gray-300 hover:text-white hover:border-white transition duration-200"
            onClick={skip}
          >
            {t('tutorial.skip')}
          </button>
        )}
      </header>

      {/* The whole game area is the stage, so the bubble can also use the free space around the board. */}
      <section ref={stageRef} className="relative flex-1 min-h-0 w-full flex flex-col items-center justify-center pb-3 md:pb-6">
        <div className="flex justify-center w-full max-w-md md:max-w-full px-3 sm:px-0">
          <Board
            board={board}
            updateBoard={handleTap}
            turn={X}
            endGameOpacity=""
            activeSquares={active}
            gameMode={null}
            previewMark={target && !opponentMoving ? X : null}
            winningLine={winningLine}
            winner={winningLine ? X : null}
            lastMove={lastMove}
            boardLocked={opponentMoving}
            showPencil={false}
            confirmTap={false}
            highlightBoard={highlightBoard}
            highlightCell={target && !opponentMoving ? `${target[0]}-${target[1]}` : null}
            reservedHeight="8rem"
          />
        </div>

        {/* What happens, drawn on the board: rings, arrows and lines that draw themselves in order. */}
        {showBubble && annotations?.step === step && (
          <svg key={`annotations-${step}`} className="pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible" aria-hidden="true">
            {annotations.items.map((item, i) => {
              const delay = i * ANNO_STAGGER_MS
              const stroke = { stroke: ANNO_COLOR, strokeWidth: 3, fill: 'none', strokeLinecap: 'round' }
              if (item.type === 'ring') {
                return (
                  <circle key={i} cx={item.cx} cy={item.cy} r={item.r} {...stroke} pathLength="1"
                    transform={`rotate(-90 ${item.cx} ${item.cy})`} className="anno-draw" style={{ animationDelay: `${delay}ms` }} />
                )
              }
              if (item.type === 'arrow') {
                const back = 11
                const half = 6.5
                const bx = item.x2 - Math.cos(item.angle) * back
                const by = item.y2 - Math.sin(item.angle) * back
                const px = -Math.sin(item.angle) * half
                const py = Math.cos(item.angle) * half
                return (
                  <g key={i}>
                    <line x1={item.x1} y1={item.y1} x2={bx} y2={by} {...stroke} pathLength="1" className="anno-draw" style={{ animationDelay: `${delay}ms` }} />
                    <polygon points={`${item.x2},${item.y2} ${bx + px},${by + py} ${bx - px},${by - py}`} fill={ANNO_COLOR}
                      className="anno-fade" style={{ animationDelay: `${delay + 250}ms` }} />
                  </g>
                )
              }
              if (item.type === 'line') {
                return (
                  <line key={i} x1={item.x1} y1={item.y1} x2={item.x2} y2={item.y2} {...stroke} strokeDasharray="2 9"
                    className="anno-fade" style={{ animationDelay: `${delay}ms` }} />
                )
              }
              return (
                <g key={i} className="anno-fade" style={{ animationDelay: `${delay}ms` }}>
                  <circle cx={item.cx} cy={item.cy} r={item.r} fill="#242424" {...stroke} />
                  <line x1={item.cx - item.r * 0.7} y1={item.cy + item.r * 0.7} x2={item.cx + item.r * 0.7} y2={item.cy - item.r * 0.7} {...stroke} />
                </g>
              )
            })}
          </svg>
        )}

        {/* Coach bubble (light, so it stands out on the dark board); hidden while the opponent moves. */}
        {showBubble && (
          <div
            key={`bubble-${step}`}
            ref={bubbleRef}
            role="status"
            className={`absolute z-40 rounded-2xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-gray-900 shadow-[0_12px_32px_rgba(0,0,0,0.55)] ${placed ? 'settings-pop' : 'invisible'}`}
            style={placed ? { left: placement.left, top: placement.top } : { left: 0, top: 0 }}
          >
            {placed && placement.arrow && (
              <span
                aria-hidden="true"
                className={`absolute h-3 w-3 rotate-45 bg-amber-50 border-amber-300 ${ARROW_EDGE[placement.arrow.edge]}`}
                style={placement.arrow.edge === 'top' || placement.arrow.edge === 'bottom'
                  ? { left: placement.arrow.offset - 6 }
                  : { top: placement.arrow.offset - 6 }}
              />
            )}
            <div className="flex items-start gap-2">
              <GraduationCapIcon className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
              <p className="text-[13px] min-[360px]:text-sm leading-snug">{t(`tutorial.${step}`)}</p>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
              {dots}
              {target ? (
                <span className="flex items-center gap-1 text-xs font-medium text-amber-700 whitespace-nowrap">
                  <LightbulbIcon className="h-3.5 w-3.5" />
                  {t('tutorial.tapHint')}
                </span>
              ) : (
                <button
                  className="px-3 py-1 rounded-md border-0 bg-gray-900 text-white text-xs font-medium hover:bg-gray-700 transition duration-200"
                  onClick={handleNext}
                >
                  {t('tutorial.next')}
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* End: sheet sliding up from the bottom, so the won board stays visible above. */}
      {isDone && (
        <div className="sheet-up fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="w-full max-w-md rounded-2xl border border-amber-300 bg-amber-50 p-4 text-gray-900 shadow-[0_12px_32px_rgba(0,0,0,0.55)]">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-200/70 text-amber-700">
                <GraduationCapIcon className="h-5 w-5" />
              </span>
              <p className="text-sm leading-relaxed">{t('tutorial.done')}</p>
            </div>
            {unlocked && (
              <p className="achievement-pop mt-3 flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-100 px-3 py-2 text-sm">
                <unlocked.icon className="h-5 w-5 shrink-0 text-amber-600" />
                <span><span className="font-medium text-amber-700">{t('achievements.unlockedOne')}</span> {t('achievement.tutorial.name')}</span>
              </p>
            )}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                className="px-3 py-2 whitespace-nowrap rounded-md border-2 border-gray-400 bg-transparent text-gray-800 text-sm hover:bg-amber-100 transition duration-200"
                onClick={onExit}
              >
                {t('tutorial.backToMenu')}
              </button>
              <button
                className="px-3 py-2 whitespace-nowrap rounded-md border-2 border-gray-900 bg-gray-900 text-white text-sm hover:bg-gray-700 transition duration-200"
                onClick={onPlayAi}
              >
                {t('tutorial.playAi')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
