import { useEffect, useRef, useState } from 'react'
import { SettingsIcon, Volume2Icon, VolumeXIcon, PencilIcon, VibrateIcon, VibrateOffIcon, LanguagesIcon, PointerIcon } from 'lucide-react'
import LanguageToggle from './LanguageToggle'
import { canVibrate } from '../haptics'
import { useI18n } from '../i18n/i18n'

// Touch screens get the tap-to-confirm option; it has no effect with a mouse.
const isTouch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

// A whole row acts as the switch: icon tile, label + hint, and the toggle.
function SettingRow({ icon: Icon, label, hint, checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl bg-transparent border-0 text-left hover:bg-white/[0.06] transition-colors duration-150"
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors duration-200 ${
          checked ? 'bg-yellow-600/20 text-yellow-400' : 'bg-white/5 text-gray-500'
        }`}
      >
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-medium text-gray-100">{label}</span>
        <span className="block text-xs text-gray-400 leading-snug">{hint}</span>
      </span>
      <span
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${
          checked ? 'bg-yellow-600' : 'bg-white/15'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-md transition-transform duration-200 ease-out ${
            checked ? 'translate-x-5' : ''
          }`}
        />
      </span>
    </button>
  )
}

// Gear button in the game header with a dropdown of preferences.
export default function SettingsMenu({ soundOn, onSoundChange, hapticsOn, onHapticsChange, confirmTap, onConfirmTapChange, showPencil, onShowPencilChange }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false)
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative flex">
      <button
        className={`p-2 md:p-1.5 rounded-full bg-transparent border-0 hover:text-white hover:bg-white/10 transition duration-200 ${open ? 'text-white bg-white/10' : 'text-gray-300'}`}
        onClick={() => setOpen((o) => !o)}
        aria-label={t('settings.title')}
        aria-expanded={open}
        title={t('settings.title')}
      >
        <SettingsIcon className={`h-6 w-6 md:h-5 md:w-5 transition-transform duration-300 ${open ? 'rotate-90' : ''}`} />
      </button>
      {open && (
        <div className="settings-pop absolute right-0 top-full mt-3 z-50 w-72 max-w-[calc(100vw-2rem)] p-2 rounded-2xl bg-[#2b2b2b]/95 backdrop-blur-md border border-white/10 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.7)]">
          <div className="flex items-center gap-2 px-2.5 pt-1.5 pb-2.5 mb-1 border-b border-white/10">
            <SettingsIcon className="h-4 w-4 text-yellow-500" />
            <span className="text-sm font-semibold text-white">{t('settings.title')}</span>
          </div>
          <SettingRow
            icon={soundOn ? Volume2Icon : VolumeXIcon}
            label={t('settings.sound')}
            hint={t('settings.soundHint')}
            checked={soundOn}
            onChange={onSoundChange}
          />
          {canVibrate && (
            <SettingRow
              icon={hapticsOn ? VibrateIcon : VibrateOffIcon}
              label={t('settings.haptics')}
              hint={t('settings.hapticsHint')}
              checked={hapticsOn}
              onChange={onHapticsChange}
            />
          )}
          {isTouch && (
            <SettingRow
              icon={PointerIcon}
              label={t('settings.confirmTap')}
              hint={t('settings.confirmTapHint')}
              checked={confirmTap}
              onChange={onConfirmTapChange}
            />
          )}
          <SettingRow
            icon={PencilIcon}
            label={t('settings.pencils')}
            hint={t('settings.pencilsHint')}
            checked={showPencil}
            onChange={onShowPencilChange}
          />
          {/* Only on narrow phones, where the header has no room for the language toggle. */}
          <div className="sm:hidden flex items-center gap-3 px-2.5 py-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-yellow-600/20 text-yellow-400">
              <LanguagesIcon className="h-[18px] w-[18px]" />
            </span>
            <span className="flex-1 text-sm font-medium text-gray-100">{t('settings.language')}</span>
            <LanguageToggle />
          </div>
        </div>
      )}
    </div>
  )
}
