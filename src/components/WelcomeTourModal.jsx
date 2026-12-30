import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Map, Flame, Mail, Sparkles } from 'lucide-react';
import bowPinkImg from '../assets/bow-pink.png';

const TOUR_SLIDES = [
  {
    id: 'welcome',
    title: 'أهلاً بيكي في مساحتنا 🎀',
    description: 'هنا بنوثّق رحلتنا سوا خطوة بخطوة في مكان مخصوص لينا.',
    badge: '1 / 5',
    visual: 'bow',
  },
  {
    id: 'chapters',
    title: 'فصول الحكاية 📖',
    description: 'كل مرحلة في قصتنا ليها فصل؛ Chapter 1 فيه تذكرة بدايتنا والباقي بيفتح في وقته.',
    badge: '2 / 5',
    icon: BookOpen,
  },
  {
    id: 'map',
    title: 'خريطة الرحلة ومودك 🗺️',
    description: 'هنا هنقدر نتابع المحطات اللي اتفقنا عليها ونحدد وصلنا لفين و ممكن تقولي مودك كان ايه انهاردة',
    badge: '3 / 5',
    icon: Map,
  },
  {
    id: 'routine',
    title: 'روتيننا اليومي 🌸',
    description: '  مساحة بسيطة لو حبيتي تشاركيني الروتين اللي كنا بنعمله سوا ',
    badge: '4 / 5',
    icon: Flame,
  },
  {
    id: 'messages',
    title: 'صندوق الرسائل 💌',
    description: 'هنا هتلاقي رسايل مني ليكي هتفتح في تاريخ محدد و تقدري تردي عليها',
    badge: '5 / 5',
    icon: Mail,
  },
];

export default function WelcomeTourModal({ isOpen, onClose }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (isOpen) setStep(0);
  }, [isOpen]);

  if (!isOpen) return null;

  const current = TOUR_SLIDES[step];
  const isLast = step === TOUR_SLIDES.length - 1;
  const Icon = current.icon;

  const handleNext = () => {
    if (isLast) {
      onClose();
    } else {
      setStep((s) => Math.min(s + 1, TOUR_SLIDES.length - 1));
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-rose-charcoal/40 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-tour-title"
      dir="rtl"
    >
      <div
        className="w-full max-w-sm sm:max-w-md bg-white/95 backdrop-blur-xl rounded-4xl border-2 border-blush-200 shadow-blush-lg p-6 sm:p-7 relative stage-enter text-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Skip Button */}
        <div className="flex items-center justify-between mb-4">
          <span className="px-2.5 py-0.5 rounded-full bg-blush-50 border border-blush-100 text-[10px] font-alexandria font-bold text-blush-600">
            {current.badge}
          </span>

          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1 rounded-full text-xs font-alexandria font-semibold text-rose-charcoal/60 hover:text-blush-600 hover:bg-blush-50 transition-colors"
          >
            تخطي
          </button>
        </div>

        {/* Slide Visual */}
        <div className="w-20 h-20 mx-auto mb-4 rounded-3xl bg-gradient-to-br from-blush-50 to-blush-100/90 border border-blush-200/80 flex items-center justify-center shadow-sm">
          {current.visual === 'bow' ? (
            <img
              src={bowPinkImg}
              alt="فيونكة"
              className="w-11 h-auto drop-shadow-sm floating-element"
            />
          ) : (
            <Icon size={32} className="text-blush-500 stroke-[2.2] floating-element" />
          )}
        </div>

        {/* Slide Copy */}
        <h2
          id="welcome-tour-title"
          className="font-marhey font-black text-xl sm:text-2xl text-rose-charcoal leading-snug"
        >
          {current.title}
        </h2>
        <p className="mt-2.5 text-xs sm:text-sm font-alexandria font-medium text-rose-charcoal/75 leading-relaxed max-w-xs mx-auto">
          {current.description}
        </p>

        {/* Primary Action Button */}
        <button
          type="button"
          onClick={handleNext}
          className="w-full mt-6 py-3.5 px-6 rounded-2xl font-alexandria font-bold text-sm text-white
                     bg-gradient-to-r from-blush-500 to-blush-400 shadow-blush-sm hover:shadow-blush-md
                     active:scale-[0.98] transition-all flex items-center justify-center gap-2"
        >
          <span>{isLast ? 'يلا نبدأ' : 'التالي'}</span>
          {isLast && <Sparkles size={15} />}
        </button>

        {/* Progress Dots */}
        <div
          className="mt-5 flex items-center justify-center gap-2"
          aria-label="تقدم الجولة الترحيبية"
        >
          {TOUR_SLIDES.map((slide, idx) => {
            const active = idx === step;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => setStep(idx)}
                aria-label={`الشريحة ${idx + 1}`}
                className={`h-2 rounded-full transition-all duration-300 ${
                  active
                    ? 'w-6 bg-blush-500'
                    : 'w-2 bg-blush-200 hover:bg-blush-300'
                }`}
              />
            );
          })}
        </div>
      </div>
    </div>,
    document.body
  );
}
