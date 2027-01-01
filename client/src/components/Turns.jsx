import { TURNS, GAME_MODES } from "../constants"
import Mark from "./Mark"
import { UserIcon, CpuIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { useI18n } from "../i18n/i18n"
import { formatClock } from "../chessClock"
import AvatarArt from "./AvatarArt"
import { useMarkColors } from "../markColorsContext"

// Timed mode: a player's remaining time (re-renders only itself, ten times a second).
// Red under ten seconds, pulsing while it runs.
function PlayerClock({ clock, mark }) {
  const [ms, setMs] = useState(() => clock.remaining(mark))
  useEffect(() => {
    const id = setInterval(() => setMs(clock.remaining(mark)), 100)
    return () => clearInterval(id)
  }, [clock, mark])
  const running = clock.running() === mark
  const low = ms < 10_000
  return (
    <span className={`tabular-nums text-lg font-semibold leading-none ${low ? 'text-red-400' : running ? 'text-white' : 'text-gray-400'} ${low && running ? 'animate-pulse motion-reduce:animate-none' : ''}`}>
      {formatClock(ms)}
    </span>
  )
}

// One player in the turn row: icon (or the local player's avatar) + mark (+ clock in timed games);
// the player to move is highlighted.
function Player({ icon: Icon, avatar = null, name = null, mark, active, mirrored = false, clock = null }) {
  const colors = useMarkColors()
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div
        className={`flex items-center gap-1.5 sm:gap-2 rounded-2xl px-2 sm:px-3 py-1.5 transition-all duration-300 ${mirrored ? 'flex-row-reverse' : ''} ${
          active ? 'bg-white/[0.06] ring-1 ring-inset ring-gold/40' : 'opacity-40'
        }`}
      >
        {avatar ? (
          <span className="flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-surface-2">
            <AvatarArt avatar={avatar} color={colors[mark].hex} size={32} className="sm:h-10 sm:w-10" />
          </span>
        ) : (
          <Icon className="h-7 w-7 sm:h-9 sm:w-9 text-gray-200" />
        )}
        <span className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center">
          <Mark value={mark} />
        </span>
      </div>
      {name && <span className="max-w-[9rem] truncate text-[13px] font-semibold leading-none text-gray-200">{name}</span>}
      {clock && <PlayerClock clock={clock} mark={mark} />}
    </div>
  )
}

// myAvatar: the local player's character, shown vs the AI (as ✕) and online (as playerSymbol).
// Online, both players' names are shown too, and the rival's avatar (opponent: { name, avatar }).
export default function Turns({ turn, endGameOpacity, gameMode, isAiThinking, score, chessClock = null, myAvatar = null, playerSymbol = null, myName = null, opponent = null }) {
  const { t } = useI18n()
  const aiColor = useMarkColors()[TURNS.O].hex
  const isSingle = gameMode === GAME_MODES.SINGLE
  const isOnline = gameMode === GAME_MODES.ONLINE
  const me = isSingle ? TURNS.X : isOnline ? playerSymbol : null
  // Online: what to show for each mark (yours or the rival's).
  const seat = (mark) => (!isOnline || !me ? {} : mark === me ? { avatar: myAvatar, name: myName } : { avatar: opponent?.avatar ?? null, name: opponent?.name ?? null })

  return (
    <section className={`flex flex-col justify-center items-center space-y-2 ${endGameOpacity}`}>
      <div className="flex justify-center items-start gap-2 sm:gap-4">
        <Player icon={UserIcon} avatar={me === TURNS.X ? myAvatar : null} {...seat(TURNS.X)} mark={TURNS.X} active={turn === TURNS.X} clock={chessClock} />
        {/* Session wins, X – O */}
        <span className="min-w-[4rem] mt-3.5 sm:mt-[18px] text-center text-2xl font-semibold tabular-nums text-white" aria-label={t('game.score')}>
          {score[TURNS.X]}<span className="mx-1.5 text-gray-400">–</span>{score[TURNS.O]}
        </span>
        {/* Against the AI only your clock runs, so the AI has none. */}
        <Player icon={isSingle ? CpuIcon : UserIcon} avatar={me === TURNS.O ? myAvatar : null} {...seat(TURNS.O)} mark={TURNS.O} active={turn === TURNS.O} mirrored clock={isSingle ? null : chessClock} />
      </div>

      {/* Fixed height reserves the row so the board doesn't jump when it appears. */}
      <div className="h-5 flex items-center">
        {isSingle && isAiThinking && turn === TURNS.O && (
          <span className="flex items-center gap-2 text-sm text-gray-300">
            {t('game.aiThinking')}
            <span className="flex gap-1.5">
              <span className="ai-dot w-2.5 h-2.5 rounded-full border-2" style={{ animationDelay: '0ms', borderColor: aiColor }} />
              <span className="ai-dot w-2.5 h-2.5 rounded-full border-2" style={{ animationDelay: '200ms', borderColor: aiColor }} />
              <span className="ai-dot w-2.5 h-2.5 rounded-full border-2" style={{ animationDelay: '400ms', borderColor: aiColor }} />
            </span>
          </span>
        )}
      </div>
    </section>
  )
}
