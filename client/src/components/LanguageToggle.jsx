import { useI18n } from '../i18n/i18n'

const LANGS = ['es', 'en']

export default function LanguageToggle() {
  const { lang, setLang } = useI18n()

  return (
    <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.06] border border-white/10" role="group">
      {LANGS.map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          className={`relative h-9 min-w-[2.75rem] px-2.5 rounded-lg uppercase text-sm transition-colors duration-150 after:absolute after:-inset-y-1 after:inset-x-0 after:content-[''] ${
            lang === code ? 'bg-white text-[#1a1a1a] font-semibold' : 'text-gray-300 [@media(hover:hover)]:hover:bg-white/10'
          }`}
        >
          {code}
        </button>
      ))}
    </div>
  )
}
