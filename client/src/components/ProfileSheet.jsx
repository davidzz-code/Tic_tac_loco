import { useEffect, useId, useState } from 'react'
import { XIcon } from 'lucide-react'
import Button from './Button'
import IconButton from './IconButton'
import AvatarArt from './AvatarArt'
import { useI18n } from '../i18n/i18n'
import { NAME_MAX, cleanName } from '../profile'
import { PARTS, PART_KEYS, randomAvatar } from '../avatar'

// Bottom sheet to edit the player's name and avatar: a tab per part, and a gallery that shows
// your own avatar with each option of that part. onSave receives { name, avatar }.
export default function ProfileSheet({ profile, onSave, onClose }) {
  const { t } = useI18n()
  const titleId = useId()
  const nameId = useId()
  const [name, setName] = useState(profile.name)
  const [avatar, setAvatar] = useState(profile.avatar)
  const [part, setPart] = useState('eyes')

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
        className="sheet-up w-full max-w-md max-h-[94dvh] rounded-t-3xl bg-surface border-t border-white/10 shadow-modal px-4 sm:px-5 pt-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-3.5"
      >
        <span className="self-center h-1.5 w-10 shrink-0 rounded-full bg-gray-600" aria-hidden="true" />
        <div className="flex items-center justify-between">
          <h2 id={titleId} className="text-xl font-semibold text-white">{t('profile.title')}</h2>
          <IconButton label={t('common.close')} onClick={onClose}>
            <XIcon className="h-5 w-5" />
          </IconButton>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative shrink-0 flex h-[124px] w-[124px] items-center justify-center rounded-full bg-[radial-gradient(circle_at_50%_40%,#3a3a3a,#2b2b2b_70%)] border border-white/10">
            <AvatarArt avatar={avatar} size={104} />
            <button
              type="button"
              onClick={() => setAvatar(randomAvatar())}
              aria-label={t('avatar.random')}
              title={t('avatar.random')}
              className="absolute -right-1 bottom-0.5 flex h-11 w-11 items-center justify-center rounded-full bg-yellow-500 border-[3px] border-surface text-xl leading-none transition-transform active:scale-90 motion-reduce:transform-none"
            >
              🎲
            </button>
          </div>
          <label htmlFor={nameId} className="flex-1 min-w-0 flex flex-col gap-1.5 text-[13px] font-semibold text-gray-400">
            {t('profile.name')}
            <input
              id={nameId}
              value={name}
              maxLength={NAME_MAX}
              autoComplete="off"
              enterKeyHint="done"
              onChange={(e) => setName(e.target.value)}
              className="h-12 w-full rounded-xl bg-app border border-white/15 px-3.5 text-[17px] font-semibold text-white focus:border-yellow-500 focus:outline-none"
            />
          </label>
        </div>

        <div className="-mx-4 sm:-mx-5 px-4 sm:px-5 flex gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist">
          {PART_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={part === key}
              onClick={() => setPart(key)}
              className={`shrink-0 min-h-9 px-3.5 rounded-full text-[13px] font-semibold transition-colors ${
                part === key ? 'bg-white text-[#1a1a1a]' : 'bg-white/[0.06] text-gray-300 [@media(hover:hover)]:hover:bg-white/10'
              }`}
            >
              {t(`avatar.part.${key}`)}
            </button>
          ))}
        </div>

        <div className="min-h-0 overflow-y-auto rounded-2xl bg-surface-2/60 border border-white/10 p-2 grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={t(`avatar.part.${part}`)}>
          {PARTS[part].map((option) => {
            const selected = avatar[part] === option
            return (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setAvatar((a) => ({ ...a, [part]: option }))}
                className={`flex flex-col items-center gap-1 rounded-xl bg-app px-0.5 pt-2 pb-1.5 transition-shadow ${
                  selected ? 'ring-2 ring-inset ring-yellow-500' : 'ring-1 ring-inset ring-white/[0.06] [@media(hover:hover)]:hover:ring-white/20'
                }`}
              >
                <AvatarArt avatar={{ ...avatar, [part]: option }} size={50} />
                <span className="max-w-full truncate px-0.5 text-[10.5px] font-semibold leading-tight text-gray-300">{t(`avatar.${part}.${option}`)}</span>
              </button>
            )
          })}
        </div>

        <Button type="submit" variant="primary" className="w-full h-12 shrink-0">{t('profile.save')}</Button>
      </form>
    </div>
  )
}
