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

export default function WinnerModal({ winner, gameMode, playerSymbol, score, durationMs, newAchievements = [], onRematch, onChangeMode, onShowStats, onShowAchievements, rematch = null, opponentGone = false }) {
  const { t } = useI18n()
  if (winner === null) return null

  const { title, subtitle, tone } = resultKeys(winner, gameMode, playerSymbol)

  return (
    <section className="fixed inset-0 z-40 flex justify-center overflow-y-auto px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="winner-title"
        className="winner-modal my-auto w-full max-w-sm px-5 py-6 sm:px-6 sm:py-8 flex flex-col items-center text-center bg-[#343434] rounded-lg border-2 border-white shadow-2xl"
      >
        <div className="flex justify-center items-center gap-2 h-16 sm:h-20 mb-3 sm:mb-4">
          {winner ? (
            <div className="w-16 h-16 sm:w-20 sm:h-20 flex justify-center items-center"><Mark value={winner} animate /></div>
          ) : (
            <>
              <div className="w-14 h-14 flex justify-center items-center"><Mark value={TURNS.X} animate /></div>
              <div className="w-14 h-14 flex justify-center items-center"><Mark value={TURNS.O} animate /></div>
            </>
          )}
        </div>

        <h2 id="winner-title" className={`text-2xl sm:text-3xl font-semibold ${TITLE_COLOR[tone]}`}>{t(title)}</h2>
        <p className="mt-2 text-sm text-gray-400">{t(subtitle)}</p>
        {durationMs != null && (
          <p className="mt-3 flex items-center gap-1.5 text-sm text-gray-300 tabular-nums">
            <TimerIcon className="h-4 w-4 text-gray-400" />
            {t('result.duration')} {formatDuration(durationMs)}
          </p>
        )}

        {newAchievements.length > 0 && (
          <button
            onClick={onShowAchievements}
            className="achievement-pop mt-4 w-full rounded-xl border border-yellow-600/40 bg-yellow-600/10 px-3 py-2.5 text-left hover:bg-yellow-600/15 transition-colors"
          >
            <span className="block text-xs font-semibold uppercase tracking-wide text-yellow-400">
              {t(newAchievements.length === 1 ? 'achievements.unlockedOne' : 'achievements.unlockedMany')}
            </span>
            {newAchievements.slice(0, 3).map(({ id, icon: Icon }) => (
              <span key={id} className="mt-1.5 flex items-center gap-2">
                <Icon className="h-5 w-5 shrink-0 text-yellow-400" />
                <span className="text-sm font-medium text-white">{t(`achievement.${id}.name`)}</span>
              </span>
            ))}
            {newAchievements.length > 3 && (
              <span className="mt-1 block text-xs text-gray-400">+{newAchievements.length - 3} {t('achievements.more')}</span>
            )}
          </button>
        )}

        {/* Running score for this session (resets when going back to the menu). */}
        <div className="mt-4 sm:mt-6 w-full flex justify-center items-center gap-6 py-3 border-y border-gray-600">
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

        {/* Online: what the other player is doing about a rematch. */}
        {(opponentGone || rematch === 'opponent') && (
          <p className={`mt-4 text-sm ${opponentGone ? 'text-red-300' : 'text-yellow-400'}`}>
            {t(opponentGone ? 'result.opponentGone' : 'result.opponentWantsRematch')}
          </p>
        )}
        <footer className="w-full mt-4 sm:mt-6 flex justify-center gap-3">
          <button
            className="px-3 sm:px-4 py-2 whitespace-nowrap border-2 border-gray-500 text-gray-300 rounded-md hover:bg-gray-700 transition duration-200"
            onClick={onChangeMode}
          >
            {t('result.changeMode')}
          </button>
          {!opponentGone && (
            <button
              autoFocus
              disabled={rematch === 'me'}
              className="px-3 sm:px-4 py-2 whitespace-nowrap border-2 border-white text-white rounded-md hover:bg-gray-700 transition duration-200 disabled:opacity-50 disabled:hover:bg-transparent"
              onClick={onRematch}
            >
              {t(rematch === 'me' ? 'result.waitingRematch' : rematch === 'opponent' ? 'result.acceptRematch' : 'result.rematch')}
            </button>
          )}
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
