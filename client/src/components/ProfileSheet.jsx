import { useEffect, useId, useState } from 'react'
import { LockIcon, XIcon } from 'lucide-react'
import Button from './Button'
import IconButton from './IconButton'
import AvatarArt from './AvatarArt'
import { useI18n } from '../i18n/i18n'
import { NAME_MAX, cleanName } from '../profile'
import { CHARACTERS } from '../characters'
import { COLORS, MAIN_COLORS, SECOND_COLORS, mainColorFor } from '../colors'
import { TURNS } from '../constants'
import { isUnlocked, loadUnlocks } from '../unlocks'

const CLASSIC_SWATCH = `linear-gradient(135deg, ${COLORS.rojo.hex} 50%, ${COLORS.azul.hex} 50%)`

// Bottom sheet to edit the player's name, character and mark colours. Locked characters show
// blurred (a hint of what's coming) and locked items say how to earn them.
// onSave receives { name, avatar, colors }.
export default function ProfileSheet({ profile, onSave, onClose }) {
  const { t } = useI18n()
  const titleId = useId()
  const nameId = useId()
  const [name, setName] = useState(profile.name)
  const [avatar, setAvatar] = useState(profile.avatar)
  const [colors, setColors] = useState(profile.colors)
  const [hint, setHint] = useState('')
  const [unlocks] = useState(loadUnlocks)
  const accent = COLORS[mainColorFor(colors, TURNS.X)].hex

  // Escape closes without saving, like tapping outside.
  useEffect(() => {
    const onKeyDown = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  function save(e) {
    e.preventDefault()
    onSave({ name: cleanName(name) || profile.name, avatar, colors })
  }

  // Tapping a locked item tells how to earn it instead of selecting it.
  function choose(id, apply) {
    if (isUnlocked(id, unlocks)) {
      apply()
      setHint('')
    } else {
      setHint(`${t('profile.earnedBy')} ${t(`unlock.${id}`)}`)
    }
  }

  const swatches = (list, key) => (
    <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label={t(`profile.${key}Color`)}>
      {list.map((id) => {
        const locked = !isUnlocked(id, unlocks)
        const selected = colors[key] === id
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={`${t(`color.${id}`)}${locked ? ` · ${t('profile.locked')}` : ''}`}
            onClick={() => choose(id, () => setColors((c) => ({ ...c, [key]: id })))}
            style={{ background: id === 'clasico' ? CLASSIC_SWATCH : COLORS[id].hex }}
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-transform active:scale-90 motion-reduce:transform-none ${
              selected ? 'ring-2 ring-white ring-offset-[3px] ring-offset-surface' : ''
            } ${locked ? 'opacity-40' : ''}`}
          >
            {locked && <LockIcon className="h-4 w-4 text-[#141414]" strokeWidth={2.6} />}
          </button>
        )
      })}
    </div>
  )

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60" onClick={onClose}>
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onSubmit={save}
        onClick={(e) => e.stopPropagation()}
        className="sheet-up w-full max-w-md max-h-[94dvh] overflow-y-auto rounded-t-3xl bg-surface border-t border-white/10 shadow-modal px-4 sm:px-5 pt-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-4"
      >
        <span className="self-center h-1.5 w-10 shrink-0 rounded-full bg-gray-600" aria-hidden="true" />
        <div className="flex items-center justify-between">
          <h2 id={titleId} className="text-xl font-medium uppercase tracking-[3px] text-white">{t('profile.title')}</h2>
          <IconButton label={t('common.close')} onClick={onClose}>
            <XIcon className="h-5 w-5" />
          </IconButton>
        </div>

        <div className="flex items-center gap-4">
          <div className="shrink-0 flex h-[104px] w-[104px] items-center justify-center rounded-[26px] bg-app border border-white/[0.07]">
            <AvatarArt avatar={avatar} color={accent} size={92} />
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
              className="h-12 w-full rounded-xl bg-app border border-white/15 px-3.5 text-[17px] font-semibold text-white focus:border-gold focus:outline-none"
            />
          </label>
        </div>

        <section className="flex flex-col gap-2.5">
          <h3 className="text-xs font-medium uppercase tracking-[1.5px] text-gray-400">{t('profile.character')}</h3>
          <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label={t('profile.character')}>
            {CHARACTERS.map((id) => {
              const locked = !isUnlocked(id, unlocks)
              const selected = avatar === id
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={`${t(`character.${id}`)}${locked ? ` · ${t('profile.locked')}` : ''}`}
                  onClick={() => choose(id, () => setAvatar(id))}
                  className={`relative flex h-[88px] flex-col items-center justify-center gap-1 rounded-2xl transition-colors ${
                    selected ? 'bg-surface-2 ring-2 ring-inset ring-gold' : 'bg-app ring-1 ring-inset ring-white/[0.06] [@media(hover:hover)]:hover:ring-white/20'
                  }`}
                >
                  <span className={locked ? 'blur-[5px] opacity-80' : ''}>
                    <AvatarArt avatar={id} color={accent} size={52} />
                  </span>
                  <span className="text-xs font-semibold text-gray-300">{t(`character.${id}`)}</span>
                  {locked && (
                    <span className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-surface-2">
                      <LockIcon className="h-3 w-3 text-gold" strokeWidth={2.6} />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </section>

        <section className="flex flex-col gap-2.5">
          <h3 className="text-xs font-medium uppercase tracking-[1.5px] text-gray-400">
            {t('profile.mainColor')} <span className="normal-case tracking-normal text-gray-500">· {t('profile.mainColorHint')}</span>
          </h3>
          {swatches(MAIN_COLORS, 'main')}
        </section>

        <section className="flex flex-col gap-2.5">
          <h3 className="text-xs font-medium uppercase tracking-[1.5px] text-gray-400">
            {t('profile.secondColor')} <span className="normal-case tracking-normal text-gray-500">· {t('profile.secondColorHint')}</span>
          </h3>
          {swatches(SECOND_COLORS, 'second')}
        </section>

        <p className="min-h-5 text-[13px] text-gold" aria-live="polite">{hint}</p>

        <Button type="submit" variant="primary" className="w-full h-12 shrink-0">{t('profile.save')}</Button>
      </form>
    </div>
  )
}
