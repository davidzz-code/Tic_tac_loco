import { useState } from "react"
import { GAME_MODES, DIFFICULTY } from "../constants"
import { XIcon, CircleIcon, UserIcon, CpuIcon, GlobeIcon, BarChart3Icon, TrophyIcon } from "lucide-react"
import { useI18n } from "../i18n/i18n"
import LanguageToggle from "./LanguageToggle"

const DIFFICULTY_ORDER = [DIFFICULTY.EASY, DIFFICULTY.MEDIUM, DIFFICULTY.HARD]

const DIFFICULTY_STYLES = {
  [DIFFICULTY.EASY]: 'hover:border-green-500 hover:text-green-700',
  [DIFFICULTY.MEDIUM]: 'hover:border-yellow-500 hover:text-yellow-700',
  [DIFFICULTY.HARD]: 'hover:border-red-500 hover:text-red-700',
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
      <header className='w-full absolute top-[env(safe-area-inset-top)] flex justify-end items-center gap-2 px-4 py-2 z-30'>
          <button
            className="p-2 rounded-full bg-transparent border-0 text-gray-300 hover:text-white hover:bg-white/10 transition duration-200"
            onClick={onOpenAchievements}
            aria-label={t('achievements.title')}
            title={t('achievements.title')}
          >
            <TrophyIcon className="h-6 w-6 md:h-5 md:w-5" />
          </button>
          <button
            className="p-2 rounded-full bg-transparent border-0 text-gray-300 hover:text-white hover:bg-white/10 transition duration-200"
            onClick={onOpenStats}
            aria-label={t('stats.title')}
            title={t('stats.title')}
          >
            <BarChart3Icon className="h-6 w-6 md:h-5 md:w-5" />
          </button>
          <LanguageToggle />
          <button
            className="px-3 py-1 border-2 border-white rounded-md hover:bg-gray-800 hover:text-white transition duration-300 text-sm md:text-base"
            onClick={() => setIsHowToPlayOpen(true)}
          >
            {t('common.howToPlay')}
          </button>
      </header>
      <div className="min-h-full w-full shrink-0 flex flex-col items-center justify-center bg-[#242424] text-white px-4 pb-4 pt-16 relative">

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
                index % 2 === 0 ? "hover:text-[#EF4444]" : "hover:text-[#3C82F6]"
              }`}
            >
              {char === " " ? " " : char}
            </span>
          ))}
        </h1>

        <p className="text-gray-400 text-base md:text-lg mb-10 text-center z-10">
          {t('menu.subtitle')}
        </p>

        {choosingDifficulty ? (
          <div className="flex flex-col items-center gap-4 w-full max-w-xl z-10">
            <p className="text-lg font-semibold">{t('menu.chooseDifficulty')}</p>
            <div className="flex flex-row gap-4 flex-wrap justify-center">
              {DIFFICULTY_ORDER.map((level) => (
                <button
                  key={level}
                  onClick={() => handleSelectDifficulty(level)}
                  className={`w-28 h-20 flex items-center justify-center bg-gray-200 text-[#242424] font-semibold rounded-lg border-2 border-transparent hover:scale-105 transition-all duration-200 ${DIFFICULTY_STYLES[level]}`}
                >
                  {t(`difficulty.${level}`)}
                </button>
              ))}
            </div>
            <button
              onClick={() => setChoosingDifficulty(false)}
              className="mt-2 text-sm text-gray-400 hover:text-white transition-colors duration-200"
            >
              {t('common.back')}
            </button>
          </div>
        ) : (
          <div className="flex flex-row flex-wrap gap-6 w-full max-w-3xl items-stretch justify-center z-10">
            <button
              onClick={() => guardStart(() => setChoosingDifficulty(true))}
              className="w-44 h-36 flex flex-col items-center justify-center p-4 bg-gray-200 text-[#242424] rounded-lg border-0 hover:scale-105 hover:ring-4 hover:ring-[#EF4444]/60 transition-all duration-200 ease-in-out group"
            >
              <div className="flex items-center gap-2 group-hover:text-[#EF4444] transition-colors duration-200">
                <UserIcon className="h-8 w-8" />
                <CpuIcon className="h-8 w-8" />
              </div>
              <span className="mt-3 text-base font-bold leading-tight">{t('menu.singlePlayer')}</span>
              <span className="text-xs text-gray-500 leading-tight">{t('menu.singlePlayerSub')}</span>
            </button>
            <button
              onClick={handleClickDoublePlayer}
              className="w-44 h-36 flex flex-col items-center justify-center p-4 bg-gray-200 text-[#242424] rounded-lg border-0 hover:scale-105 hover:ring-4 hover:ring-[#3C82F6]/60 transition-all duration-200 ease-in-out group"
            >
              <div className="flex items-center gap-2 group-hover:text-[#3C82F6] transition-colors duration-200">
                <UserIcon className="h-8 w-8" />
                <UserIcon className="h-8 w-8" />
              </div>
              <span className="mt-3 text-base font-bold leading-tight">{t('menu.twoPlayers')}</span>
              <span className="text-xs text-gray-500 leading-tight">{t('menu.twoPlayersSub')}</span>
            </button>
            <button
              onClick={handleClickOnline}
              className="w-44 h-36 flex flex-col items-center justify-center p-4 bg-gray-200 text-[#242424] rounded-lg border-0 hover:scale-105 hover:ring-4 hover:ring-[#3C82F6]/60 transition-all duration-200 ease-in-out group"
            >
              <GlobeIcon className="h-8 w-8 group-hover:text-[#3C82F6] transition-colors duration-200" />
              <span className="mt-3 text-base font-bold leading-tight">{t('menu.online')}</span>
              <span className="text-xs leading-tight opacity-0 select-none" aria-hidden="true">·</span>
            </button>
          </div>
        )}
      </div>
    </>
  )
}
