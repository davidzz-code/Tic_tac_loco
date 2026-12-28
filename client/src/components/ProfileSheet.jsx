import { useEffect, useId, useState } from 'react'
import { XIcon } from 'lucide-react'
import Button from './Button'
import IconButton from './IconButton'
import { useI18n } from '../i18n/i18n'
import { AVATARS, NAME_MAX, avatarById, cleanName } from '../profile'

// Bottom sheet to edit the player's name and avatar. onSave receives { name, avatar }.
export default function ProfileSheet({ profile, onSave, onClose }) {
  const { t, lang } = useI18n()
  const titleId = useId()
  const nameId = useId()
  const [name, setName] = useState(profile.name)
  const [avatar, setAvatar] = useState(profile.avatar)

  // Escape closes without saving, like tapping outside.
  useEffect(() => {
    const onKeyDown = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  function save(e) {
    e.preventDefault()
    onSave({ name: cleanName(name) || profile.name, avatar })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60" onClick={onClose}>
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onSubmit={save}
        onClick={(e) => e.stopPropagation()}
        className="sheet-up w-full max-w-md rounded-t-3xl bg-surface border-t border-white/10 shadow-modal px-5 pt-2.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col gap-4"
      >
        <span className="self-center h-1.5 w-10 rounded-full bg-gray-600" aria-hidden="true" />
        <div className="flex items-center justify-between">
          <h2 id={titleId} className="text-xl font-semibold text-white">{t('profile.title')}</h2>
          <IconButton label={t('common.close')} onClick={onClose}>
            <XIcon className="h-5 w-5" />
          </IconButton>
        </div>

        <span className="self-center flex h-20 w-20 items-center justify-center rounded-full bg-surface-2 border-[3px] border-yellow-500 text-[44px] leading-none" aria-hidden="true">
          {avatarById(avatar).emoji}
        </span>

        <label htmlFor={nameId} className="flex flex-col gap-1.5 text-[13px] font-semibold text-gray-400">
          {t('profile.name')}
          <input
            id={nameId}
            value={name}
            maxLength={NAME_MAX}
            autoComplete="off"
            enterKeyHint="done"
            onChange={(e) => setName(e.target.value)}
            className="h-12 rounded-xl bg-app border border-white/15 px-3.5 text-[17px] font-semibold text-white focus:border-yellow-500 focus:outline-none"
          />
        </label>

        <fieldset className="flex flex-col gap-2.5">
          <legend className="mb-2.5 text-[13px] font-semibold text-gray-400">{t('profile.avatar')}</legend>
          <div className="grid grid-cols-5 gap-2.5" role="radiogroup">
            {AVATARS.map((a) => (
              <button
                key={a.id}
                type="button"
                role="radio"
                aria-checked={avatar === a.id}
                aria-label={a[lang] ?? a.es}
                onClick={() => setAvatar(a.id)}
                className={`aspect-square rounded-full bg-surface-2 text-[28px] leading-none flex items-center justify-center transition-shadow ${
                  avatar === a.id ? 'ring-[3px] ring-yellow-500' : '[@media(hover:hover)]:hover:ring-2 [@media(hover:hover)]:hover:ring-white/20'
                }`}
              >
                {a.emoji}
              </button>
            ))}
          </div>
        </fieldset>

        <Button type="submit" variant="primary" className="w-full h-12">{t('profile.save')}</Button>
      </form>
    </div>
  )
}
