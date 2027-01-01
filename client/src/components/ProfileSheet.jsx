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
import { isUnlocked, loadUnlocks, unlockProgress } from '../unlocks'
import { loadStats } from '../stats'

const CLASSIC_SWATCH = `linear-gradient(135deg, ${COLORS.rojo.hex} 50%, ${COLORS.azul.hex} 50%)`

// A small ✕ or ○ in a given colour (the profile shows marks outside any game colours).
function Glyph({ mark, color, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="3.6" aria-hidden="true">
      {mark === TURNS.X ? <path d="M5 5 L19 19 M19 5 L5 19" /> : <circle cx="12" cy="12" r="7.5" />}
    </svg>
  )
}

// Where a tooltip sits against its item, so it never runs off the sheet.
const TIP_ALIGN = { left: 'left-0', center: 'left-1/2 -translate-x-1/2', right: 'right-0' }
const swatchAlign = (index) => (index <= 2 ? 'left' : index === 3 ? 'center' : 'right')

// Shown above a locked item: what it is and how to earn it (with progress when it's a count).
function UnlockTip({ label, how, progress, align }) {
  return (
    <>
      <span aria-hidden="true" className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-[3px] h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-r border-b border-white/15 bg-[#3a3a3a]" />
      <span role="status" className={`pointer-events-none absolute bottom-full z-10 mb-2 w-52 rounded-xl border border-white/15 bg-[#3a3a3a] px-3 py-2.5 text-left shadow-[0_12px_32px_rgba(0,0,0,0.6)] ${TIP_ALIGN[align]}`}>
        <span className="flex items-center gap-1.5 text-[13px] font-semibold text-white">
          <LockIcon className="h-3.5 w-3.5 shrink-0 text-gold" strokeWidth={2.6} />
          {label}
        </span>
        <span className="mt-1 block text-[13px] leading-snug text-gray-200">{how}</span>
        {progress && <span className="mt-1.5 block text-xs font-semibold tabular-nums text-gold">{progress}</span>}
      </span>
    </>
  )
}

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
  const [tip, setTip] = useState(null) // { id, align } of the locked item whose tooltip is open
  const [unlocks] = useState(loadUnlocks)
  const [stats] = useState(loadStats)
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

  // Tapping a locked item opens its tooltip (or closes it) instead of selecting it.
  function choose(e, id, align, apply) {
    e.stopPropagation()
    if (isUnlocked(id, unlocks)) {
      apply()
      setTip(null)
    } else {
      setTip((open) => (open?.id === id ? null : { id, align }))
    }
  }

  const tipFor = (id, label) => {
    if (tip?.id !== id) return null
    const progress = unlockProgress(id, { stats })
    return (
      <UnlockTip
        label={label}
        how={t(`unlock.${id}`)}
        progress={progress && t('profile.progress').replace('{n}', progress[0]).replace('{goal}', progress[1])}
        align={tip.align}
      />
    )
  }

  const swatches = (list, key) => (
    <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label={t(`profile.${key}Color`)}>
      {list.map((id, index) => {
        const locked = !isUnlocked(id, unlocks)
        const selected = colors[key] === id
        return (
          <span key={id} className="relative">
            <button
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`${t(`color.${id}`)}${locked ? ` · ${t('profile.locked')}` : ''}`}
              aria-expanded={locked ? tip?.id === id : undefined}
              onClick={(e) => choose(e, id, list.length > 3 ? swatchAlign(index) : 'left', () => setColors((c) => ({ ...c, [key]: id })))}
              style={{ background: id === 'clasico' ? CLASSIC_SWATCH : COLORS[id].hex }}
              className={`flex h-11 w-11 items-center justify-center rounded-full transition-transform active:scale-90 motion-reduce:transform-none ${
                selected ? 'ring-2 ring-white ring-offset-[3px] ring-offset-surface' : ''
              } ${locked ? 'opacity-40' : ''}`}
            >
              {locked && <LockIcon className="h-4 w-4 text-[#141414]" strokeWidth={2.6} />}
            </button>
            {tipFor(id, t(`color.${id}`))}
          </span>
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
        onClick={(e) => {
          e.stopPropagation()
          setTip(null)
        }}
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
          <div className="flex-1 min-w-0 flex flex-col gap-2.5">
            <label htmlFor={nameId} className="flex flex-col gap-1.5 text-[13px] font-semibold text-gray-400">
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
            <p className="flex items-center gap-2 text-[13px] font-semibold text-gray-400">
              {t('profile.yourMarks')}
              <Glyph mark={TURNS.X} color={COLORS[mainColorFor(colors, TURNS.X)].hex} />
              <Glyph mark={TURNS.O} color={COLORS[mainColorFor(colors, TURNS.O)].hex} />
            </p>
          </div>
        </div>

        <section className="flex flex-col gap-2.5">
          <h3 className="text-xs font-medium uppercase tracking-[1.5px] text-gray-400">{t('profile.character')}</h3>
          <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label={t('profile.character')}>
            {CHARACTERS.map((id, index) => {
              const locked = !isUnlocked(id, unlocks)
              const selected = avatar === id
              return (
                <span key={id} className="relative">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={`${t(`character.${id}`)}${locked ? ` · ${t('profile.locked')}` : ''}`}
                    aria-expanded={locked ? tip?.id === id : undefined}
                    onClick={(e) => choose(e, id, ['left', 'center', 'right'][index % 3], () => setAvatar(id))}
                    className={`relative flex h-[88px] w-full flex-col items-center justify-center gap-1 rounded-2xl transition-colors ${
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
                  {tipFor(id, t(`character.${id}`))}
                </span>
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

        <Button type="submit" variant="primary" className="w-full h-12 shrink-0">{t('profile.save')}</Button>
      </form>
    </div>
  )
}
