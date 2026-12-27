import { TURNS, GAME_MODES } from "../constants"
import Mark from "./Mark"
import { UserIcon, CpuIcon } from "lucide-react"
import { useI18n } from "../i18n/i18n"

// One player in the turn row: avatar + mark; the player to move is highlighted.
function Player({ icon: Icon, mark, active, mirrored = false }) {
  return (
    <div
      className={`flex items-center gap-1.5 sm:gap-2 rounded-2xl px-2 sm:px-3 py-1.5 transition-all duration-300 ${mirrored ? 'flex-row-reverse' : ''} ${
        active ? 'bg-white/[0.06] ring-1 ring-inset ring-yellow-500/40' : 'opacity-40'
      }`}
    >
      <Icon className="h-7 w-7 sm:h-9 sm:w-9 text-gray-200" />
      <span className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center">
        <Mark value={mark} />
      </span>
    </div>
  )
}

export default function Turns({ turn, endGameOpacity, gameMode, isAiThinking, score }) {
  const { t } = useI18n()
  const isSingle = gameMode === GAME_MODES.SINGLE

  return (
    <section className={`flex flex-col justify-center items-center space-y-2 ${endGameOpacity}`}>
      <div className="flex justify-center items-center gap-2 sm:gap-4">
        <Player icon={UserIcon} mark={TURNS.X} active={turn === TURNS.X} />
        {/* Session wins, X – O */}
        <span className="min-w-[4rem] text-center text-2xl font-semibold tabular-nums text-white" aria-label={t('game.score')}>
          {score[TURNS.X]}<span className="mx-1.5 text-gray-400">–</span>{score[TURNS.O]}
        </span>
        <Player icon={isSingle ? CpuIcon : UserIcon} mark={TURNS.O} active={turn === TURNS.O} mirrored />
      </div>

      {/* Fixed height reserves the row so the board doesn't jump when it appears. */}
      <div className="h-5 flex items-center">
        {isSingle && isAiThinking && turn === TURNS.O && (
          <span className="flex items-center gap-2 text-sm text-gray-300">
            {t('game.aiThinking')}
            <span className="flex gap-1.5">
              <span className="ai-dot w-2.5 h-2.5 rounded-full border-2 border-blue-500" style={{ animationDelay: '0ms' }} />
              <span className="ai-dot w-2.5 h-2.5 rounded-full border-2 border-blue-500" style={{ animationDelay: '200ms' }} />
              <span className="ai-dot w-2.5 h-2.5 rounded-full border-2 border-blue-500" style={{ animationDelay: '400ms' }} />
            </span>
          </span>
        )}
      </div>
    </section>
  )
}
