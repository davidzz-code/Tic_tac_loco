import { useEffect, useRef, useState } from 'react'
import { GraduationCapIcon, XIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { useI18n } from '../i18n/i18n'
import { tutorialSlides } from '../i18n/translations'
import Button from './Button'
import IconButton from './IconButton'

const SWIPE_MIN_PX = 50

export default function HowToPlay({ onClose, onStartTutorial }) {
  const { t, lang } = useI18n()
  const [currentSlide, setCurrentSlide] = useState(0)
  const touchStart = useRef(null)

  const slides = tutorialSlides[lang] || tutorialSlides.es
  const slide = slides[currentSlide]
  const isLast = currentSlide === slides.length - 1

  const goTo = (index) => setCurrentSlide(Math.min(Math.max(index, 0), slides.length - 1))

  const closeHowToPlay = onClose

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeHowToPlay()
      if (e.key === 'ArrowRight') setCurrentSlide((i) => Math.min(i + 1, slides.length - 1))
      if (e.key === 'ArrowLeft') setCurrentSlide((i) => Math.max(i - 1, 0))
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slides.length])

  // Horizontal swipe changes slide on touch screens.
  function onTouchEnd(e) {
    if (!touchStart.current) return
    const dx = e.changedTouches[0].clientX - touchStart.current.x
    const dy = e.changedTouches[0].clientY - touchStart.current.y
    touchStart.current = null
    if (Math.abs(dx) >= SWIPE_MIN_PX && Math.abs(dx) > Math.abs(dy) * 1.5) goTo(currentSlide + (dx < 0 ? 1 : -1))
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-center items-center bg-black/60 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]"
      onClick={closeHowToPlay}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('common.howToPlay')}
        className="winner-modal flex flex-col w-full max-w-lg h-full max-h-[44rem] rounded-2xl bg-surface border border-white/10 shadow-modal"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => { touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }}
        onTouchEnd={onTouchEnd}
      >
        <header className="shrink-0 flex items-center justify-between pl-5 pr-2 pt-2">
          <h2 className="text-base font-semibold text-white">{t('common.howToPlay')}</h2>
          <IconButton label={t('common.close')} onClick={closeHowToPlay}>
            <XIcon className="h-6 w-6" />
          </IconButton>
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-2">
          {onStartTutorial && (
            <button
              type="button"
              className="mb-5 w-full min-h-11 flex items-center justify-center gap-2 px-4 rounded-xl border border-yellow-500/40 bg-yellow-500/10 text-[15px] font-semibold text-white [@media(hover:hover)]:hover:bg-yellow-500/15 transition-colors"
              onClick={onStartTutorial}
            >
              <GraduationCapIcon className="h-5 w-5 text-yellow-500" />
              {t('tutorial.learnByPlaying')}
            </button>
          )}

          <div key={currentSlide} className="settings-pop flex flex-col items-center text-center">
            <div className="flex justify-center items-center gap-2 text-xl mb-3">
              <span aria-hidden="true">{slide.emoji}</span>
              <h3 className="font-semibold text-white">{slide.title}</h3>
            </div>
            <p className="text-base text-gray-200 leading-relaxed">{slide.text}</p>
            {slide.secondText && <p className="mt-3 text-base text-gray-200 leading-relaxed">{slide.secondText}</p>}
            {slide.imgSrc.length > 0 && (
              <div className="mt-5 flex justify-center gap-3 w-full">
                {slide.imgSrc.map((src, index) => (
                  <img
                    key={src}
                    src={src}
                    alt={`${slide.title} ${index + 1}`}
                    width="1378"
                    height="1460"
                    className={`${slide.imgSrc.length === 2 ? 'w-[calc(50%-0.375rem)]' : 'w-full max-w-xs'} rounded-xl object-cover`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Pinned footer: previous · progress · next */}
        <footer className="shrink-0 flex items-center justify-between gap-3 px-3 py-3 border-t border-white/10">
          <Button variant="ghost" onClick={() => goTo(currentSlide - 1)} disabled={currentSlide === 0}>
            <ChevronLeftIcon className="h-5 w-5" />
            {t('common.previous')}
          </Button>
          <div className="flex gap-1.5" aria-hidden="true">
            {slides.map((_, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i === currentSlide ? 'w-4 bg-yellow-500' : 'w-1.5 bg-white/25'}`} />
            ))}
          </div>
          {isLast ? (
            <Button variant="primary" onClick={closeHowToPlay}>{t('common.gotIt')}</Button>
          ) : (
            <Button variant="secondary" onClick={() => goTo(currentSlide + 1)}>
              {t('common.next')}
              <ChevronRightIcon className="h-5 w-5" />
            </Button>
          )}
        </footer>
      </div>
    </div>
  )
}
