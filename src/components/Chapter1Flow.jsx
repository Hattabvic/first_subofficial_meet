import React, { useState, useCallback } from 'react';
import Stage1_Terms    from './Stage1_Terms.jsx';
import Stage2_Question from './Stage2_Question.jsx';
import Stage3_Scratch  from './Stage3_Scratch.jsx';
import Stage4_Ticket   from './Stage4_Ticket.jsx';
import { ArrowRight }  from 'lucide-react';
import bowPinkImg      from '../assets/bow-pink.png';

const STEP_LABELS = ['الشروط', 'السؤال', 'الخربشة', 'التذكرة'];

/**
 * Chapter1Flow — Preserves the original 4-stage "تذكرة للمستقبل" experience
 * inside Chapter 1, with a button to return to the Chapters Hub.
 */
export default function Chapter1Flow({ onExitChapter }) {
  const [stage, setStage] = useState(0);

  const next = useCallback(() => setStage((s) => Math.min(s + 1, 3)), []);
  const prev = useCallback(() => setStage((s) => Math.max(s - 1, 0)), []);

  return (
    <div className="w-full">
      {/* ── Chapter 1 Internal Stepper Bar ── */}
      <div className="flex items-center justify-between mb-3 px-1 h-10">
        {stage > 0 ? (
          <button
            onClick={prev}
            className="flex min-h-8 items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold font-alexandria
                       text-rose-charcoal/80 bg-white/80 hover:bg-white hover:text-blush-600 active:scale-95
                       shadow-sm border border-blush-200/60 backdrop-blur-md transition-all duration-200"
            aria-label="الرجوع للخطوة السابقة"
          >
            <ArrowRight size={14} className="stroke-[2.5]" />
            <span>رجوع</span>
          </button>
        ) : (
          <button
            onClick={onExitChapter}
            className="flex min-h-8 items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold font-alexandria
                       text-rose-charcoal/80 bg-white/80 hover:bg-white hover:text-blush-600 active:scale-95
                       shadow-sm border border-blush-200/60 backdrop-blur-md transition-all duration-200"
          >
            <ArrowRight size={14} className="stroke-[2.5]" />
            <span>الفصول</span>
          </button>
        )}

        <div
          aria-label="التقدم بين المراحل"
          className="flex items-center gap-1 bg-white/75 backdrop-blur-md px-2.5 py-1 rounded-full border border-blush-200/60 shadow-sm"
        >
          {STEP_LABELS.map((lbl, idx) => {
            const isActive = stage === idx;
            const isDone   = stage > idx;
            return (
              <button
                key={idx}
                onClick={() => {
                  if (idx < stage) setStage(idx);
                }}
                disabled={idx > stage}
                title={lbl}
                aria-label={`المرحلة ${idx + 1}: ${lbl}`}
                aria-current={isActive ? 'step' : undefined}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
              >
                <span
                  className={`transition-all duration-300 rounded-full flex items-center justify-center ${
                    isActive
                      ? 'w-6 h-6 bg-gradient-to-r from-blush-500 to-blush-400 text-white text-[11px] font-bold shadow-sm'
                      : isDone
                      ? 'w-5 h-5 bg-blush-200 text-blush-700 text-[10px] font-medium hover:bg-blush-300'
                      : 'w-2 h-2 bg-blush-200/80'
                  }`}
                >
                  {isActive ? idx + 1 : isDone ? '✓' : ''}
                </span>
              </button>
            );
          })}
          <span className="whitespace-nowrap text-[10px] font-semibold text-blush-700 sm:hidden">
            {STEP_LABELS[stage]}
          </span>
        </div>

        <button
          onClick={onExitChapter}
          title="العودة لقائمة الفصول"
          className="px-2.5 py-1 rounded-full text-[11px] font-alexandria font-semibold bg-white/70 border border-blush-200/70 text-blush-600 hover:bg-white flex items-center gap-1"
        >
          <img src={bowPinkImg} alt="" className="w-3.5 h-auto" />
          <span className="hidden sm:inline">كل الفصول</span>
        </button>
      </div>

      {/* ── Original 4 Stages ── */}
      <div key={stage}>
        {stage === 0 && <Stage1_Terms onNext={next} />}
        {stage === 1 && <Stage2_Question onNext={next} onBack={prev} />}
        {stage === 2 && <Stage3_Scratch onNext={next} onBack={prev} />}
        {stage === 3 && <Stage4_Ticket onBack={prev} />}
      </div>
    </div>
  );
}
