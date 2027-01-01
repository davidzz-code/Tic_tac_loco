import Mark from "./Mark"
import { GAME_MODES, TURNS } from "../constants"
import { useI18n } from "../i18n/i18n"
import { TimerIcon, BarChart3Icon } from "lucide-react"
import { formatDuration } from "../stopwatch"
import Button from "./Button"
import AvatarArt from "./AvatarArt"
import { COLORS, mainColorFor } from "../colors"
import { loadProfile } from "../profile"

// Title key from the local player's point of view.
function resultKeys(winner, gameMode, playerSymbol) {
  if (winner === false) return { title: 'result.draw', tone: 'draw' }
  if (gameMode === GAME_MODES.DOUBLE) return { title: winner === TURNS.X ? 'result.winsX' : 'result.winsO', tone: 'win' }
  const me = gameMode === GAME_MODES.SINGLE ? TURNS.X : playerSymbol
  if (winner === me) return { title: 'result.youWin', tone: 'win' }
  return { title: 'result.youLose', tone: 'lose' }
}

const TITLE_COLOR = { win: 'text-white', lose: 'text-gray-300', draw: 'text-white' }
// Games that ended off the board say why.
const REASON_KEY = { timeout: 'result.timeout', forfeit: 'result.forfeit', disconnected: 'result.disconnected' }

export default function WinnerModal({ winner, gameMode, playerSymbol, score, durationMs, newAchievements = [], newUnlocks = [], onRematch, onChangeMode, onShowStats, onShowAchievements, rematch = null, opponentGone = false, endReason = null }) {
  const { t } = useI18n()
  if (winner === null) return null

  const { title, tone } = resultKeys(winner, gameMode, playerSymbol)

  return (
    <section className="fixed inset-0 z-40 flex justify-center overflow-y-auto px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="winner-title"
        className="winner-modal my-auto w-full max-w-sm px-5 py-6 sm:px-6 sm:py-8 flex flex-col items-center text-center bg-surface rounded-2xl border border-white/10 shadow-modal"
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
        {REASON_KEY[endReason] && <p className="mt-2 text-sm text-red-300">{t(REASON_KEY[endReason])}</p>}
        {durationMs != null && (
          <p className="mt-3 flex items-center gap-1.5 text-sm text-gray-300 tabular-nums">
            <TimerIcon className="h-4 w-4 text-gray-400" />
            {t('result.duration')} {formatDuration(durationMs)}
          </p>
        )}

        {newAchievements.length > 0 && (
          <button
            onClick={onShowAchievements}
            className="achievement-pop mt-4 w-full rounded-xl border border-gold/40 bg-gold/10 px-3 py-2.5 text-left [@media(hover:hover)]:hover:bg-gold/15 transition-colors"
          >
            <span className="block text-sm font-semibold text-gold">
              {t(newAchievements.length === 1 ? 'achievements.unlockedOne' : 'achievements.unlockedMany')}
            </span>
            {newAchievements.slice(0, 3).map(({ id, icon: Icon }) => (
              <span key={id} className="mt-1.5 flex items-center gap-2">
                <Icon className="h-5 w-5 shrink-0 text-gold" />
                <span className="text-sm font-medium text-white">{t(`achievement.${id}.name`)}</span>
              </span>
            ))}
            {newAchievements.length > 3 && (
              <span className="mt-1 block text-[13px] text-gray-400">+{newAchievements.length - 3} {t('achievements.more')}</span>
            )}
          </button>
        )}

        {newUnlocks.length > 0 && (
          <div className="achievement-pop mt-3 w-full rounded-xl border border-gold/40 bg-gold/10 px-3 py-2.5 text-left">
            <span className="block text-sm font-semibold text-gold">{t('unlock.title')}</span>
            {newUnlocks.map(({ id, kind }) => (
              <span key={id} className="mt-2 flex items-center gap-2.5">
                {kind === 'character' ? (
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-app">
                    <AvatarArt avatar={id} color={COLORS[mainColorFor(loadProfile().colors, TURNS.X)].hex} size={32} />
                  </span>
                ) : (
                  <span className="h-7 w-7 shrink-0 mx-1 rounded-full" style={{ background: COLORS[id].hex }} />
                )}
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-white">{t(`${kind}.${id}`)}</span>
                  <span className="block text-[13px] text-gray-400">{t('unlock.useIt')}</span>
                </span>
              </span>
            ))}
          </div>
        )}

        {/* Running score for this session (resets when going back to the menu). */}
        <div className="mt-4 sm:mt-6 w-full flex justify-center items-center gap-6 py-3 border-y border-white/10">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 flex justify-center items-center"><Mark value={TURNS.X} /></div>
            <span className="text-xl font-semibold text-white tabular-nums">{score[TURNS.X]}</span>
          </div>
          <div className="flex flex-col items-center leading-tight">
            <span className="text-xl font-semibold text-gray-300 tabular-nums">{score.draws}</span>
            <span className="text-[13px] text-gray-400">{t('result.draws')}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xl font-semibold text-white tabular-nums">{score[TURNS.O]}</span>
            <div className="w-6 h-6 flex justify-center items-center"><Mark value={TURNS.O} /></div>
          </div>
        </div>

        {/* Online: what the other player is doing about a rematch. */}
        {((opponentGone && !REASON_KEY[endReason]) || rematch === 'opponent') && (
          <p className={`mt-4 text-sm ${opponentGone ? 'text-red-300' : 'text-gold'}`}>
            {t(opponentGone ? 'result.opponentGone' : 'result.opponentWantsRematch')}
          </p>
        )}
        <footer className="w-full mt-4 sm:mt-6 flex flex-col gap-2">
          {!opponentGone && (
            <Button
              variant="primary"
              className="w-full h-12"
              autoFocus
              disabled={rematch === 'me'}
              onClick={onRematch}
            >
              {t(rematch === 'me' ? 'result.waitingRematch' : rematch === 'opponent' ? 'result.acceptRematch' : 'result.rematch')}
            </Button>
          )}
          <Button variant="secondary" className="w-full" onClick={onChangeMode}>
            {t('result.changeMode')}
          </Button>
          <Button variant="ghost" className="self-center mt-1 text-sm font-medium text-gray-400" onClick={onShowStats}>
            <BarChart3Icon className="h-4 w-4 text-gold" />
            {t('result.showStats')}
          </Button>
        </footer>
      </div>
    </section>
  )
}
