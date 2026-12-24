import { useEffect, useState } from 'react';
import { GraduationCapIcon } from 'lucide-react'
import { useI18n } from '../i18n/i18n';
import { tutorialSlides } from '../i18n/translations';

export default function HowToPlay({ setIsHowToPlayOpen, onStartTutorial }) {
  const { t, lang } = useI18n();
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = tutorialSlides[lang] || tutorialSlides.es;

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  function closeHowToPlay() {
    setIsHowToPlayOpen(false);
  }

  useEffect(() => {
    const onKeyDown = (e) => e.key === 'Escape' && closeHowToPlay()
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const hasTwoImages = slides[currentSlide].imgSrc.length === 2;

  return (
    <div
      className="fixed inset-0 bg-gray-600 bg-opacity-80 flex justify-center items-center z-50 overflow-y-auto pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]"
      onClick={closeHowToPlay}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('common.howToPlay')}
        className={`bg-[#242424] border-2 border-white p-6 rounded-lg mx-6 w-full max-w-xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-sm font-semibold text-center">{t('common.howToPlay')}</h2>
          <button onClick={closeHowToPlay} aria-label={t('common.close')} className="text-md px-4 py-2 font-bold">X</button>
        </div>

        {onStartTutorial && (
          <button
            className="mb-5 w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-yellow-600/50 bg-yellow-600/10 text-sm font-medium text-white hover:bg-yellow-600/20 transition-colors"
            onClick={onStartTutorial}
          >
            <GraduationCapIcon className="h-5 w-5 text-yellow-400" />
            {t('tutorial.learnByPlaying')}
          </button>
        )}

        {/* Contenido */}
        <div className="flex flex-col items-center text-center">
          <div className="w-3/4">
            <div className="flex justify-center items-center gap-2 text-2xl mb-3">
              <span role="img" aria-label="objetivo">{slides[currentSlide].emoji}</span>
              <h2 className="font-semibold">{slides[currentSlide].title}</h2>
            </div>
            <p className='text-lg mb-4'>{slides[currentSlide].text}</p>
            <p className='text-lg'>{slides[currentSlide].secondText}</p>
          </div>
          {/* Mostrar imágenes */}
          {slides[currentSlide].imgSrc.length > 0 && (
            <div className={`flex ${hasTwoImages ? 'justify-center w-1/2' : 'w-1/2'} mt-4`}>
              {slides[currentSlide].imgSrc.map((src, index) => (
                <img
                  key={index}
                  src={src}
                  alt={`Instrucción visual ${index + 1}`}
                  className="w-full max-w-xs object-cover rounded-md"
                />
              ))}
            </div>
          )}
        </div>

        {/* Controles de navegación */}
        <div className="flex justify-between mt-4">
          <button
            onClick={prevSlide}
            className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
          >
            ←
          </button>
          <button
            onClick={nextSlide}
            className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
          >
            →
          </button>
        </div>
      </div>
    </div>
  );
}
