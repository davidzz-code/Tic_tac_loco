import { useState } from "react"
import { GAME_MODES, DIFFICULTY } from "../constants"
import { XIcon, CircleIcon, UsersIcon, CpuIcon, GlobeIcon, BarChart3Icon, TrophyIcon, CircleHelpIcon, ChevronRightIcon, ArrowLeftIcon } from "lucide-react"
import Button from "./Button"
import IconButton from "./IconButton"
import { useI18n } from "../i18n/i18n"
import LanguageToggle from "./LanguageToggle"

const DIFFICULTY_ORDER = [DIFFICULTY.EASY, DIFFICULTY.MEDIUM, DIFFICULTY.HARD]

const DIFFICULTY_DOT = {
  [DIFFICULTY.EASY]: 'bg-green-400',
  [DIFFICULTY.MEDIUM]: 'bg-yellow-500',
  [DIFFICULTY.HARD]: 'bg-red-500',
}

// A full-width row card: icon tile, title + subtitle, chevron.
function MenuRow({ icon, title, subtitle, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center gap-4 min-h-[76px] px-4 py-3 rounded-2xl bg-surface border border-white/10 text-left transition-colors active:scale-[0.99] motion-reduce:transform-none [@media(hover:hover)]:hover:bg-surface-2"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/5">{icon}</span>
      <span className="flex-1 min-w-0">
        <span className="block text-base font-semibold text-white">{title}</span>
        {subtitle && <span className="block text-[13px] text-gray-400 leading-snug">{subtitle}</span>}
      </span>
      <ChevronRightIcon className="h-5 w-5 shrink-0 text-gray-400" />
    </button>
  )
}

export default function GameMode({ setGameMode, setIsGameModeSelected, setIsHowToPlayOpen, onOpenStats, onOpenAchievements, setDifficulty, guardStart = (action) => action() }) {
  const { t } = useI18n()
  const [choosingDifficulty, setChoosingDifficulty] = useState(false)

  function startGame(mode) {
    setIsGameModeSelected(true)
    setGameMode(mode)
    window.localStorage.setItem('is-game-mode-selected', true)
    window.localStorage.setItem('game-mode', mode)
  }

  function handleClickDoublePlayer() {
    guardStart(() => startGame(GAME_MODES.DOUBLE))
  }

  function handleClickOnline() {
    guardStart(() => startGame(GAME_MODES.ONLINE))
  }

  function handleSelectDifficulty(level) {
    setDifficulty(level)
    window.localStorage.setItem('difficulty', level)
    startGame(GAME_MODES.SINGLE)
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
          <IconButton label={t('common.howToPlay')} onClick={() => setIsHowToPlayOpen(true)}>
            <CircleHelpIcon className="h-6 w-6" />
          </IconButton>
          <div className="ml-1">
            <LanguageToggle />
          </div>
      </header>
      <div className="min-h-full w-full shrink-0 flex flex-col items-center justify-center bg-app text-white px-4 pb-6 pt-16 relative">

        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 transform -translate-x-1/2 -translate-y-1/2 opacity-10">
            <XIcon size={200} className="text-[#EF4444]" />
          </div>
          <div className="absolute bottom-1/4 right-1/2 md:right-1/4 transform translate-x-1/2 translate-y-1/2 opacity-10">
            <CircleIcon size={200} className="text-[#3C82F6]" />
          </div>
        </div>

        <h1 className="text-5xl md:text-6xl font-bold mb-3 text-center z-10">
          {["T", "i", "c", " ", "T", "a", "c", " ", "L", "o", "c", "o"].map((char, index) => (
            <span
              key={index}
              className={`inline-block ${
                index % 2 === 0 ? "[@media(hover:hover)]:hover:text-[#EF4444]" : "[@media(hover:hover)]:hover:text-[#3C82F6]"
              }`}
            >
              {char === " " ? " " : char}
            </span>
          ))}
        </h1>

        <p className="text-gray-400 text-base md:text-lg mb-8 text-center z-10">
          {t('menu.subtitle')}
        </p>

        {choosingDifficulty ? (
          <div className="flex flex-col items-center gap-3 w-full max-w-sm z-10">
            <p className="text-lg font-semibold mb-1">{t('menu.chooseDifficulty')}</p>
            {DIFFICULTY_ORDER.map((level) => (
              <MenuRow
                key={level}
                onClick={() => handleSelectDifficulty(level)}
                icon={<span className={`h-3 w-3 rounded-full ${DIFFICULTY_DOT[level]}`} />}
                title={t(`difficulty.${level}`)}
                subtitle={t(`difficulty.${level}Hint`)}
              />
            ))}
            <Button variant="ghost" className="mt-2" onClick={() => setChoosingDifficulty(false)}>
              <ArrowLeftIcon className="h-5 w-5" />
              {t('common.backPlain')}
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-3 w-full max-w-sm z-10">
            <MenuRow
              onClick={() => guardStart(() => setChoosingDifficulty(true))}
              icon={<CpuIcon className="h-6 w-6 text-red-400" />}
              title={t('menu.singlePlayer')}
              subtitle={t('menu.singlePlayerSub')}
            />
            <MenuRow
              onClick={handleClickDoublePlayer}
              icon={<UsersIcon className="h-6 w-6 text-blue-400" />}
              title={t('menu.twoPlayers')}
              subtitle={t('menu.twoPlayersSub')}
            />
            <MenuRow
              onClick={handleClickOnline}
              icon={<GlobeIcon className="h-6 w-6 text-yellow-500" />}
              title={t('menu.online')}
              subtitle={t('menu.onlineSub')}
            />
          </div>
        )}
      </div>
    </>
  )
}
