import React from 'react';
import { Lock, Sparkles, ChevronLeft, Map, CheckCircle2, Clock } from 'lucide-react';
import bowPinkImg from '../assets/bow-pink.png';
import kittyHeadImg from '../assets/kitty-head.png';
import { OUTFIT_SPRITES, STICKERS } from '../data/retroAssets';

export default function ChaptersHub({ chapters, journey, onOpenChapter1, onOpenMap }) {
  const stageProgress = Math.max(
    0,
    Math.min(100, Math.round(journey.currentNode?.timeProgress || 0))
  );

  return (
    <div className="stage-enter w-full pb-24 md:pb-10">
      {/* ── Spacious Hero Header Banner ── */}
      <div className="bg-white/90 backdrop-blur-xl rounded-4xl border border-blush-200/90 shadow-blush-sm p-6 sm:p-8 mb-8 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-20 h-24 rounded-3xl bg-blush-50 border border-blush-200 flex items-center justify-center p-1.5 shrink-0">
              <img
                src={OUTFIT_SPRITES[journey.currentOutfit] || OUTFIT_SPRITES.casual}
                alt="شخصيتنا"
                className="h-full w-auto object-contain floating-element"
              />
            </div>

            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-blush-100 text-blush-700 text-[11px] font-alexandria font-bold mb-1.5">
                <Sparkles size={11} />
                <span>حكايتنا خطوة بخطوة</span>
              </span>
              <h1 className="text-2xl sm:text-3xl font-black font-marhey text-rose-charcoal">
                المسار والرحلة 🎀
              </h1>
              <p className="text-xs sm:text-sm font-alexandria font-semibold text-rose-charcoal/75 mt-1">
                من تذكرة المستقبل لحد بيتنا والفرح 💕
              </p>
            </div>
          </div>

          {/* Right Progress Summary */}
          <div className="sm:w-64 bg-blush-50/80 border border-blush-100 rounded-3xl p-4">
            <div className="flex items-center justify-between text-xs font-alexandria mb-2">
              <span className="text-rose-charcoal/75 font-bold">تقدم المحطة الحالية</span>
              <span className="font-extrabold text-blush-700" dir="ltr">{stageProgress}%</span>
            </div>
            <p className="font-marhey font-bold text-sm text-rose-charcoal mb-2.5 truncate">
              {journey.currentNode?.title || 'لم تبدأ الرحلة بعد'}
            </p>
            <div
              role="progressbar"
              aria-label={`تقدم محطة ${journey.currentNode?.title || 'الرحلة'}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={stageProgress}
              className="w-full h-2.5 bg-white rounded-full overflow-hidden p-0.5 border border-blush-200/70"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-blush-500 to-emerald-400 transition-all duration-500"
                style={{ width: `${stageProgress}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-alexandria font-semibold text-rose-charcoal/75" dir="ltr">
              <span>وقت الرحلة: {Math.round(journey.timeProgress)}%</span>
              <span className="whitespace-nowrap">
                محطات مكتملة:{' '}
                <bdi dir="ltr" className="font-bold">
                  {journey.completedCount} / {journey.totalNodeCount}
                </bdi>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Chapters Grid (3 Columns on Desktop, Stacked on Mobile) ── */}
      <div className="flex items-center justify-between px-1 mb-4">
        <h2 className="font-marhey font-bold text-lg text-rose-charcoal flex items-center gap-2">
          <img src={bowPinkImg} alt="" className="w-5 h-auto" />
          <span>فصول الحكاية</span>
        </h2>
        <span className="text-xs font-alexandria text-rose-charcoal/55 bg-white/85 px-3 py-1 rounded-full border border-blush-100">
          {chapters.filter((c) => c.isUnlocked).length} / {chapters.length} مفتوح
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {chapters.map((ch) => {
          const isCh1 = ch.id === 'chapter-1';
          const isCh2 = ch.id === 'chapter-2';
          const isCh3 = ch.id === 'chapter-3';

          const previewImg = isCh1
            ? kittyHeadImg
            : isCh2
            ? OUTFIT_SPRITES.army
            : STICKERS['her-bride'];

          const handleOpen = () => {
            if (!ch.isUnlocked) return;
            if (isCh1) onOpenChapter1();
            else onOpenMap();
          };

          return (
            <button
              key={ch.id}
              type="button"
              onClick={handleOpen}
              disabled={!ch.isUnlocked}
              aria-label={`${isCh1 ? 'الملف الشخصي، ' : ''}${ch.title}، الفصل ${ch.number}`}
              className={`text-right w-full rounded-4xl border-2 p-5 flex flex-col justify-between transition-all duration-300 ${
                ch.isUnlocked
                  ? `bg-white/92 shadow-blush-sm hover:shadow-blush-md hover:-translate-y-1 cursor-pointer active:scale-[0.99] ${
                      isCh2
                        ? 'border-blush-400 ring-2 ring-blush-200/70 shadow-blush-md'
                        : 'border-blush-200'
                    }`
                  : 'bg-white/65 border-blush-100/90 opacity-80 cursor-not-allowed'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-alexandria font-bold ${
                      ch.isUnlocked
                        ? 'bg-gradient-to-r from-blush-500 to-blush-400 text-white'
                        : 'bg-blush-100 text-rose-charcoal/50'
                    }`}
                  >
                    {isCh1 ? 'الملف الشخصي · ' : ''}CHAPTER {ch.number}
                  </span>

                  {ch.isUnlocked ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-alexandria font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                      <CheckCircle2 size={11} />
                      مفتوح
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-alexandria font-bold text-rose-charcoal/50 bg-blush-50 border border-blush-200 px-2 py-0.5 rounded-full">
                      <Lock size={11} />
                      {ch.unlockDate}
                    </span>
                  )}
                </div>

                {/* Centered Avatar */}
                <div
                  className={`w-24 h-24 mx-auto mb-4 rounded-3xl border flex items-center justify-center p-2 ${
                    ch.isUnlocked
                      ? 'bg-blush-50/80 border-blush-200'
                      : 'bg-blush-50/40 border-blush-100 grayscale opacity-70'
                  }`}
                >
                  <img
                    src={previewImg}
                    alt={ch.title}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>

                <div className="text-center">
                  <h3 className="font-marhey font-bold text-lg text-rose-charcoal">
                    {ch.title}
                  </h3>
                  <p className="text-xs font-alexandria font-semibold text-blush-600 mt-1">
                    {ch.subtitle}
                  </p>
                  <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-alexandria font-semibold text-rose-charcoal/70 mt-2" dir="ltr">
                    <Clock size={10} />
                    {ch.period}
                  </span>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-blush-100 flex items-center justify-between text-xs font-alexandria font-bold">
                {isCh1 && (
                  <>
                    <span className="text-blush-600">افتحي ملفنا الشخصي 🎀</span>
                    <ChevronLeft size={16} className="text-blush-500" />
                  </>
                )}
                {isCh2 && (
                  <>
                    <span className="text-blush-600 flex items-center gap-1.5">
                      <Map size={14} />
                      <span>افتحي الخريطة</span>
                    </span>
                    <ChevronLeft size={16} className="text-blush-500" />
                  </>
                )}
                {isCh3 && (
                  <>
                    <span className="text-rose-charcoal/50 flex items-center gap-1.5">
                      <Lock size={13} />
                      <span>{ch.isUnlocked ? 'افتحي الفصل 👰' : 'بعد الخطوبة 💍'}</span>
                    </span>
                    {ch.isUnlocked && <ChevronLeft size={16} className="text-blush-500" />}
                  </>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
