import Mark from "./Mark"
import { GAME_MODES, TURNS } from "../constants"
import { useI18n } from "../i18n/i18n"
import { TimerIcon, BarChart3Icon } from "lucide-react"
import { formatDuration } from "../stopwatch"

// Title/subtitle keys from the local player's point of view.
function resultKeys(winner, gameMode, playerSymbol) {
  if (winner === false) return { title: 'result.draw', subtitle: 'result.drawSub', tone: 'draw' }
  if (gameMode === GAME_MODES.DOUBLE) return { title: winner === TURNS.X ? 'result.winsX' : 'result.winsO', subtitle: 'result.winsSub', tone: 'win' }
  const me = gameMode === GAME_MODES.SINGLE ? TURNS.X : playerSymbol
  if (winner === me) return { title: 'result.youWin', subtitle: gameMode === GAME_MODES.SINGLE ? 'result.youWinAiSub' : 'result.youWinSub', tone: 'win' }
  return { title: 'result.youLose', subtitle: gameMode === GAME_MODES.SINGLE ? 'result.youLoseAiSub' : 'result.youLoseSub', tone: 'lose' }
}

const TITLE_COLOR = { win: 'text-white', lose: 'text-gray-300', draw: 'text-white' }

export default function WinnerModal({ winner, gameMode, playerSymbol, score, durationMs, onRematch, onChangeMode, onShowStats }) {
  const { t } = useI18n()
  if (winner === null) return null

  const { title, subtitle, tone } = resultKeys(winner, gameMode, playerSymbol)

  return (
    <section className="fixed inset-0 z-40 flex justify-center items-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="winner-title"
        className="winner-modal w-full max-w-sm px-6 py-8 flex flex-col items-center text-center bg-[#343434] rounded-lg border-2 border-white shadow-2xl"
      >
        <div className="flex justify-center items-center gap-2 h-20 mb-4">
          {winner ? (
            <div className="w-20 h-20 flex justify-center items-center"><Mark value={winner} animate /></div>
          ) : (
            <>
              <div className="w-14 h-14 flex justify-center items-center"><Mark value={TURNS.X} animate /></div>
              <div className="w-14 h-14 flex justify-center items-center"><Mark value={TURNS.O} animate /></div>
            </>
          )}
        </div>

        <h2 id="winner-title" className={`text-3xl font-semibold ${TITLE_COLOR[tone]}`}>{t(title)}</h2>
        <p className="mt-2 text-sm text-gray-400">{t(subtitle)}</p>
        {durationMs != null && (
          <p className="mt-3 flex items-center gap-1.5 text-sm text-gray-300 tabular-nums">
            <TimerIcon className="h-4 w-4 text-gray-400" />
            {t('result.duration')} {formatDuration(durationMs)}
          </p>
        )}

        {/* Running score for this session (resets when going back to the menu). */}
        <div className="mt-6 w-full flex justify-center items-center gap-6 py-3 border-y border-gray-600">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 flex justify-center items-center"><Mark value={TURNS.X} /></div>
            <span className="text-xl font-semibold text-white tabular-nums">{score[TURNS.X]}</span>
          </div>
          <div className="flex flex-col items-center leading-tight">
            <span className="text-xl font-semibold text-gray-300 tabular-nums">{score.draws}</span>
            <span className="text-xs text-gray-400">{t('result.draws')}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xl font-semibold text-white tabular-nums">{score[TURNS.O]}</span>
            <div className="w-6 h-6 flex justify-center items-center"><Mark value={TURNS.O} /></div>
          </div>
        </div>

        <footer className="w-full mt-6 flex justify-center gap-3">
          <button
            className="px-4 py-2 border-2 border-gray-500 text-gray-300 rounded-md hover:bg-gray-700 transition duration-200"
            onClick={onChangeMode}
          >
            {t('result.changeMode')}
          </button>
          <button
            autoFocus
            className="px-4 py-2 border-2 border-white text-white rounded-md hover:bg-gray-700 transition duration-200"
            onClick={onRematch}
          >
            {t('result.rematch')}
          </button>
        </footer>
        <button
          className="mt-4 flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-transparent border-0 text-sm text-gray-400 hover:text-white transition-colors duration-200"
          onClick={onShowStats}
        >
          <BarChart3Icon className="h-4 w-4 text-yellow-500" />
          {t('result.showStats')}
        </button>
      </div>
    </section>
  )
}
