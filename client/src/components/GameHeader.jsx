import { RotateCcwIcon, ArrowLeftIcon, CircleHelpIcon } from 'lucide-react'
import IconButton from './IconButton'
import SettingsMenu from './SettingsMenu'
import LanguageToggle from './LanguageToggle'
import { useI18n } from '../i18n/i18n'

// Game screen header: back, what's being played, restart (not online), help, settings, language.
export default function GameHeader({ className = '', modeLabel, onExit, onRestart, onHelp, settings }) {
  const { t } = useI18n()
  return (
    <header className={`w-full flex justify-between items-center gap-2 px-1 sm:px-4 py-1 sm:py-2 ${className}`}>
      <div className="flex items-center gap-1 sm:gap-3 min-w-0">
        <IconButton label={t('game.exitToMenu')} onClick={onExit}>
          <ArrowLeftIcon className="h-6 w-6" />
        </IconButton>
        <h2 className="hidden sm:block text-2xl md:text-3xl font-medium uppercase tracking-[4px] whitespace-nowrap" style={{ lineHeight: 1 }}>Tic Tac Loco</h2>
        {/* What you're playing; on phones it replaces the title. */}
        <span className="inline-flex items-center min-w-0 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/10 text-sm text-gray-200 whitespace-nowrap truncate">
          {modeLabel}
        </span>
      </div>
      <div className="flex items-center shrink-0">
        {onRestart && (
          <IconButton label={t('game.restart')} onClick={onRestart}>
            <RotateCcwIcon className="h-6 w-6" />
          </IconButton>
        )}
        <IconButton label={t('common.howToPlay')} onClick={onHelp}>
          <CircleHelpIcon className="h-6 w-6" />
        </IconButton>
        <SettingsMenu
          soundOn={settings.soundOn}
          onSoundChange={settings.setSoundOn}
          hapticsOn={settings.hapticsOn}
          onHapticsChange={settings.setHapticsOn}
          confirmTap={settings.confirmTap}
          onConfirmTapChange={settings.setConfirmTap}
          showPencil={settings.showPencil}
          onShowPencilChange={settings.setShowPencil}
        />
        {/* On narrow phones the language lives in the settings menu instead. */}
        <div className="hidden sm:flex ml-1">
          <LanguageToggle />
        </div>
      </div>
    </header>
  )
}
