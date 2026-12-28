import { useState } from "react"
import { GAME_MODES, DIFFICULTY } from "../constants"
import { UsersIcon, CpuIcon, GlobeIcon, BarChart3Icon, TrophyIcon, CircleHelpIcon, ChevronRightIcon, ArrowLeftIcon, FlameIcon, Gamepad2Icon, GraduationCapIcon, SproutIcon, SwordsIcon, TimerIcon, InfinityIcon, ZapIcon, HourglassIcon, CheckIcon } from "lucide-react"
import Button from "./Button"
import IconButton from "./IconButton"
import { useI18n } from "../i18n/i18n"
import LanguageToggle from "./LanguageToggle"
import { loadStats } from "../stats"
import { ACHIEVEMENTS, loadUnlocked, totalPlayed } from "../achievements"

const DIFFICULTY_ORDER = [DIFFICULTY.EASY, DIFFICULTY.MEDIUM, DIFFICULTY.HARD]
// Time options (see TIME_CONTROLS), shown after choosing 1 or 2 players.
const TIME_OPTIONS = [
  { key: 'none', icon: InfinityIcon, accent: 'green', hint: 'time.noneHint' },
  { key: '3', icon: ZapIcon, accent: 'red', hint: 'time.fastHint' },
  { key: '5', icon: TimerIcon, accent: 'gold', hint: 'time.mediumHint' },
  { key: '10', icon: HourglassIcon, accent: 'blue', hint: 'time.slowHint' },
]

const DIFFICULTY_ACCENT = { [DIFFICULTY.EASY]: 'green', [DIFFICULTY.MEDIUM]: 'gold', [DIFFICULTY.HARD]: 'red' }
const DIFFICULTY_ICON = { [DIFFICULTY.EASY]: SproutIcon, [DIFFICULTY.MEDIUM]: SwordsIcon, [DIFFICULTY.HARD]: FlameIcon }

// Each mode has its colour: a tinted card and a solid icon tile.
const MODE_ACCENT = {
  red: { tile: 'bg-red-500 text-white', tint: 'from-red-500/25 via-red-500/[0.06] border-red-500/35' },
  blue: { tile: 'bg-blue-500 text-white', tint: 'from-blue-500/25 via-blue-500/[0.06] border-blue-500/35' },
  gold: { tile: 'bg-yellow-500 text-[#1a1a1a]', tint: 'from-yellow-500/25 via-yellow-500/[0.06] border-yellow-500/35' },
  green: { tile: 'bg-green-500 text-white', tint: 'from-green-500/25 via-green-500/[0.06] border-green-500/35' },
}

// A full-width row card: icon tile, title + subtitle, chevron.
function MenuRow({ accent, icon: Icon, title, subtitle, onClick, selected = false }) {
  const colors = MODE_ACCENT[accent]
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center gap-4 min-h-[76px] px-4 py-3 rounded-2xl text-left bg-gradient-to-r ${colors.tint} to-transparent bg-surface border transition-colors active:scale-[0.99] motion-reduce:transform-none [@media(hover:hover)]:hover:bg-surface-2`}
    >
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${colors.tile}`}>
        <Icon className="h-6 w-6" />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-base font-semibold text-white">{title}</span>
        {subtitle && <span className="block text-[13px] leading-snug text-gray-300">{subtitle}</span>}
      </span>
      {selected ? <CheckIcon className="h-5 w-5 shrink-0 text-yellow-500" /> : <ChevronRightIcon className="h-5 w-5 shrink-0 text-gray-400" />}
    </button>
  )
}

// onStart(mode, difficulty?, timeControl?) starts a game; guardStart(action) may first offer the guided game.
// Steps: modes → (1 player) difficulty → time; 2 players go straight to time; online starts directly.
export default function GameMode({ onStart, guardStart = (action) => action(), timeControl = 'none', onStartTutorial, onOpenHowToPlay, onOpenStats, onOpenAchievements }) {
  const { t } = useI18n()
  const [step, setStep] = useState('modes') // 'modes' | 'difficulty' | 'time'
  const [pending, setPending] = useState({ mode: null, level: null }) // what the time step will start
  const [progress] = useState(() => {
    const stats = loadStats()
    const unlocked = loadUnlocked()
    return {
      played: totalPlayed(stats),
      streak: Math.max(stats.online.streak, ...Object.values(stats.ai).map((r) => r.streak)),
      achievements: ACHIEVEMENTS.filter((a) => unlocked[a.id]).length,
    }
  })

  function handleClickDoublePlayer() {
    guardStart(() => {
      setPending({ mode: GAME_MODES.DOUBLE, level: null })
      setStep('time')
    })
  }

  function handleClickOnline() {
    guardStart(() => onStart(GAME_MODES.ONLINE))
  }

  function handleSelectDifficulty(level) {
    setPending({ mode: GAME_MODES.SINGLE, level })
    setStep('time')
  }

  function goBack() {
    setStep(step === 'time' && pending.mode === GAME_MODES.SINGLE ? 'difficulty' : 'modes')
  }

  return (
    <>
      {/* Absolute boxes ignore main's padding, so the notch / status bar inset is applied here. */}
      <header className='w-full absolute top-[env(safe-area-inset-top)] flex justify-end items-center gap-1 px-2 sm:px-4 py-2 z-30'>
          <IconButton label={t('achievements.title')} onClick={onOpenAchievements}>
            <TrophyIcon className="h-6 w-6" />
          </IconButton>
          <IconButton label={t('stats.title')} onClick={onOpenStats}>
            <BarChart3Icon className="h-6 w-6" />
          </IconButton>
          <IconButton label={t('common.howToPlay')} onClick={onOpenHowToPlay}>
            <CircleHelpIcon className="h-6 w-6" />
          </IconButton>
          <div className="ml-1">
            <LanguageToggle />
          </div>
      </header>
      <div className="min-h-full w-full shrink-0 flex flex-col items-center justify-center bg-app text-white px-4 pb-6 pt-16 relative overflow-hidden" style={{
          // A warm glow at the top and faint ruled lines, like a notebook page.
          backgroundImage:
            'radial-gradient(ellipse 80% 50% at 50% 0%, rgba(234,179,8,0.12), transparent 70%), repeating-linear-gradient(0deg, rgba(255,255,255,0.03) 0 1px, transparent 1px 30px)',
        }}
      >
        <div className="relative flex flex-col items-center w-full max-w-sm">
          <h1 className="text-5xl md:text-6xl font-extrabold leading-none text-center tracking-tight">
            <span className="text-blue-500">Tic</span>{' '}
            <span className="text-red-500">Tac</span>{' '}
            <span className="text-white">Loco</span>
          </h1>
          <p className="mt-3 mb-8 text-center text-base text-gray-300">{t('menu.subtitle')}</p>

          {step === 'time' ? (
            <div className="flex flex-col items-center gap-3 w-full">
              <p className="text-lg font-semibold mb-1">{t('time.choose')}</p>
              {TIME_OPTIONS.map(({ key, icon, accent, hint }) => (
                <MenuRow
                  key={key}
                  accent={accent}
                  icon={icon}
                  onClick={() => onStart(pending.mode, pending.level, key)}
                  title={key === 'none' ? t('time.none') : `${key} min`}
                  subtitle={t(hint)}
                  selected={key === timeControl}
                />
              ))}
              <p className="px-1 text-center text-[13px] leading-snug text-gray-400">{t('time.hint')}</p>
              <Button variant="ghost" className="mt-1" onClick={goBack}>
                <ArrowLeftIcon className="h-5 w-5" />
                {t('common.backPlain')}
              </Button>
            </div>
          ) : step === 'difficulty' ? (
            <div className="flex flex-col items-center gap-3 w-full">
              <p className="text-lg font-semibold mb-1">{t('menu.chooseDifficulty')}</p>
              {DIFFICULTY_ORDER.map((level) => (
                <MenuRow
                  key={level}
                  accent={DIFFICULTY_ACCENT[level]}
                  icon={DIFFICULTY_ICON[level]}
                  onClick={() => handleSelectDifficulty(level)}
                  title={t(`difficulty.${level}`)}
                  subtitle={t(`difficulty.${level}Hint`)}
                />
              ))}
              <Button variant="ghost" className="mt-2" onClick={goBack}>
                <ArrowLeftIcon className="h-5 w-5" />
                {t('common.backPlain')}
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-3 w-full">
              <MenuRow accent="red" icon={CpuIcon} onClick={() => guardStart(() => setStep('difficulty'))} title={t('menu.singlePlayer')} subtitle={t('menu.singlePlayerSub')} />
              <MenuRow accent="blue" icon={UsersIcon} onClick={handleClickDoublePlayer} title={t('menu.twoPlayers')} subtitle={t('menu.twoPlayersSub')} />
              <MenuRow accent="gold" icon={GlobeIcon} onClick={handleClickOnline} title={t('menu.online')} subtitle={t('menu.onlineSub')} />

              {/* Progress strip (or, before the first game, the way into the guided game). */}
              {progress.played > 0 ? (
                <button
                  type="button"
                  onClick={onOpenAchievements}
                  className="mt-1 w-full min-h-11 flex items-center justify-center gap-5 rounded-xl px-4 py-2 text-[15px] text-gray-200 bg-white/[0.05] border border-white/10 [@media(hover:hover)]:hover:bg-white/10 transition-colors tabular-nums"
                >
                  <span className="flex items-center gap-1.5"><TrophyIcon className="h-4 w-4 text-yellow-500" />{progress.achievements}/{ACHIEVEMENTS.length}</span>
                  <span className="flex items-center gap-1.5"><FlameIcon className="h-4 w-4 text-orange-400" />{progress.streak}</span>
                  <span className="flex items-center gap-1.5"><Gamepad2Icon className="h-4 w-4 text-gray-400" />{progress.played}</span>
                </button>
              ) : (
                onStartTutorial && (
                  <button
                    type="button"
                    onClick={onStartTutorial}
                    className="mt-1 w-full min-h-11 flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-[15px] font-medium text-gray-900 bg-amber-50 border border-amber-300 [@media(hover:hover)]:hover:bg-white transition-colors"
                  >
                    <GraduationCapIcon className="h-5 w-5 text-amber-600" />
                    {t('menu.firstTime')}
                  </button>
                )
              )}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
