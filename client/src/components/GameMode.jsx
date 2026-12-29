import { useState } from "react"
import { GAME_MODES, DIFFICULTY } from "../constants"
import { UsersIcon, CpuIcon, GlobeIcon, BarChart3Icon, TrophyIcon, ChevronRightIcon, ArrowLeftIcon, ArrowRightIcon, FlameIcon, SproutIcon, SwordsIcon, TimerIcon, InfinityIcon, ZapIcon, HourglassIcon, CheckIcon, PencilIcon } from "lucide-react"
import Button from "./Button"
import { useI18n } from "../i18n/i18n"
import LanguageToggle from "./LanguageToggle"
import { loadStats } from "../stats"
import { ACHIEVEMENTS, loadUnlocked, totalPlayed } from "../achievements"
import { loadProfile, saveProfile, cleanName, suggestName, NAME_MAX } from "../profile"
import AvatarArt from "./AvatarArt"
import ProfileSheet from "./ProfileSheet"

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


// Faint ✕ / ○ mesh over the menu background.
function MeshBackground() {
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.07]" aria-hidden="true">
      <defs>
        <pattern id="menu-mesh" width="92" height="92" patternUnits="userSpaceOnUse" patternTransform="rotate(-12)">
          <path d="M17.8 17.8 L31.8 31.8 M31.8 17.8 L17.8 31.8" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="70.8" cy="70.8" r="5.7" fill="none" stroke="#fff" strokeWidth="2.8" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#menu-mesh)" />
    </svg>
  )
}

function Avatar({ avatar, size, className }) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full bg-surface border-2 border-yellow-500 ${className}`}>
      <AvatarArt avatar={avatar} size={size} />
    </span>
  )
}

const HEADER_BUTTON = 'flex h-11 w-11 items-center justify-center rounded-[14px] bg-white/[0.08] border border-white/[0.12] text-gray-200 transition-colors [@media(hover:hover)]:hover:bg-white/[0.14] [@media(hover:hover)]:hover:text-white'

// onStart(mode, difficulty?, timeControl?) starts a game; guardStart(action) may first offer the guided game.
// Steps: modes → (1 player) difficulty → time; 2 players go straight to time; online starts directly.
export default function GameMode({ onStart, guardStart = (action) => action(), timeControl = 'none', onOpenHowToPlay, onOpenStats, onOpenAchievements }) {
  const { t, lang } = useI18n()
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
  const [profile, setProfile] = useState(() => loadProfile(lang))
  const [editingProfile, setEditingProfile] = useState(false)
  // Until the first game the panel asks for a name; afterwards it is a compact row.
  const [introducing] = useState(() => !profile.confirmed && progress.played === 0)

  function updateProfile(changes) {
    const next = { ...profile, ...changes }
    saveProfile(next)
    setProfile(next)
  }

  // Picking a mode accepts the profile as it is (the suggested name is fine).
  function pickMode(action) {
    if (!profile.confirmed) updateProfile({ confirmed: true, name: cleanName(profile.name) || suggestName(lang) })
    guardStart(action)
  }

  function handleClickDoublePlayer() {
    pickMode(() => {
      setPending({ mode: GAME_MODES.DOUBLE, level: null })
      setStep('time')
    })
  }

  function handleClickOnline() {
    pickMode(() => onStart(GAME_MODES.ONLINE))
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
      <header className="w-full absolute top-[env(safe-area-inset-top)] flex justify-between items-center px-4 py-2 z-30">
        <div className="flex gap-2">
          <button type="button" className={HEADER_BUTTON} aria-label={t('achievements.title')} title={t('achievements.title')} onClick={onOpenAchievements}>
            <TrophyIcon className="h-[22px] w-[22px]" />
          </button>
          <button type="button" className={HEADER_BUTTON} aria-label={t('stats.title')} title={t('stats.title')} onClick={onOpenStats}>
            <BarChart3Icon className="h-[22px] w-[22px]" />
          </button>
        </div>
        <LanguageToggle />
      </header>
      <div
        className="min-h-full w-full shrink-0 flex flex-col items-center text-white px-4 pt-20 pb-[max(1.25rem,env(safe-area-inset-bottom))] relative overflow-hidden"
        style={{ background: 'linear-gradient(170deg, #121212 0%, #1a1a1a 30%, #242424 65%, #303030 100%)' }}
      >
        <MeshBackground />
        <div className="relative flex-1 flex flex-col items-center justify-center w-full max-w-sm">
          <h1 className="text-5xl md:text-6xl font-extrabold leading-none text-center tracking-tight">
            <span className="text-blue-500">Tic</span>{' '}
            <span className="text-red-500">Tac</span>{' '}
            <span className="text-white">Loco</span>
          </h1>
          <p className="mt-3 mb-8 text-center text-base text-gray-300">{t('menu.subtitle')}</p>

          <div className="w-full rounded-3xl bg-surface-2 border border-white/[0.16] shadow-modal p-3 min-[360px]:p-4 flex flex-col gap-3.5">
            {step === 'time' ? (
              <>
                <p className="text-lg font-semibold text-center">{t('time.choose')}</p>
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
                <p className="px-1 text-center text-[13px] leading-snug text-gray-300">{t('time.hint')}</p>
                <Button variant="ghost" className="self-center" onClick={goBack}>
                  <ArrowLeftIcon className="h-5 w-5" />
                  {t('common.backPlain')}
                </Button>
              </>
            ) : step === 'difficulty' ? (
              <>
                <p className="text-lg font-semibold text-center">{t('menu.chooseDifficulty')}</p>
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
                <Button variant="ghost" className="self-center" onClick={goBack}>
                  <ArrowLeftIcon className="h-5 w-5" />
                  {t('common.backPlain')}
                </Button>
              </>
            ) : (
              <>
                {introducing && !profile.confirmed ? (
                  <div className="flex flex-col gap-2.5 pb-1">
                    <div className="flex items-center gap-3.5">
                      <button type="button" className="relative" aria-label={t('profile.changeAvatar')} onClick={() => setEditingProfile(true)}>
                        <Avatar avatar={profile.avatar} size={54} className="h-16 w-16" />
                        <span className="absolute -right-1 -bottom-1 flex h-[26px] w-[26px] items-center justify-center rounded-full bg-yellow-500 border-2 border-surface-2 text-[#1a1a1a]">
                          <PencilIcon className="h-3.5 w-3.5" />
                        </span>
                      </button>
                      <label className="flex-1 min-w-0 flex flex-col gap-1.5 text-xs font-semibold text-gray-300">
                        {t('profile.yourName')}
                        <input
                          value={profile.name}
                          maxLength={NAME_MAX}
                          autoComplete="off"
                          enterKeyHint="done"
                          onChange={(e) => updateProfile({ name: e.target.value })}
                          className="h-[46px] rounded-xl bg-app border-2 border-white/15 px-3 text-[17px] font-bold text-white focus:border-yellow-500 focus:outline-none"
                        />
                      </label>
                    </div>
                    <p className="text-[13px] leading-snug text-gray-300">{t('profile.hint')}</p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditingProfile(true)}
                    aria-label={`${t('profile.edit')}: ${profile.name}`}
                    className="-mx-1 -mt-1 px-1 pb-3 flex items-center gap-3 text-left border-b border-white/[0.12] rounded-t-xl"
                  >
                    <Avatar avatar={profile.avatar} size={36} className="h-[42px] w-[42px]" />
                    <span className="flex-1 min-w-0">
                      <span className="block truncate text-base font-bold text-white">{profile.name}</span>
                      <span className="flex items-center gap-2.5 text-[13px] text-gray-300 tabular-nums">
                        <span className="flex items-center gap-1"><FlameIcon className="h-3.5 w-3.5 text-orange-400" />{t('profile.streak')} {progress.streak}</span>
                        <span className="flex items-center gap-1"><TrophyIcon className="h-3.5 w-3.5 text-yellow-500" />{progress.achievements}/{ACHIEVEMENTS.length}</span>
                      </span>
                    </span>
                    <PencilIcon className="h-[18px] w-[18px] shrink-0 text-gray-400" />
                  </button>
                )}
                <MenuRow accent="red" icon={CpuIcon} onClick={() => pickMode(() => setStep('difficulty'))} title={t('menu.singlePlayer')} subtitle={t('menu.singlePlayerSub')} />
                <MenuRow accent="blue" icon={UsersIcon} onClick={handleClickDoublePlayer} title={t('menu.twoPlayers')} subtitle={t('menu.twoPlayersSub')} />
                <MenuRow accent="gold" icon={GlobeIcon} onClick={handleClickOnline} title={t('menu.online')} subtitle={t('menu.onlineSub')} />
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenHowToPlay}
          className="relative mt-6 min-h-11 px-3 inline-flex items-center gap-1.5 rounded-xl text-[15px] font-semibold text-gray-200 [@media(hover:hover)]:hover:text-white"
        >
          {t('menu.howToPlay')}
          <ArrowRightIcon className="h-4 w-4" />
        </button>
      </div>

      {editingProfile && (
        <ProfileSheet
          profile={profile}
          onClose={() => setEditingProfile(false)}
          onSave={(changes) => {
            updateProfile(changes)
            setEditingProfile(false)
          }}
        />
      )}
    </>
  )
}
