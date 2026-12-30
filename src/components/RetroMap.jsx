import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Lock, Calendar, Shield } from 'lucide-react';
import { STICKERS, OUTFIT_SPRITES } from '../data/retroAssets';
import { OUTFIT_LABELS } from '../data/journeyConfig';
import MilestoneModal from './MilestoneModal.jsx';
import { roundPercent } from '../utils/interactionMessages';
import { QUICK_MOOD_OPTIONS } from '../services/quickMoods.js';
import { resolveMapLayout } from '../services/journeyMapLayout.js';

export default function RetroMap({
  journey,
  previewDate,
  onClearPreviewDate,
  onConfirmNodeCompleted,
  onSendQuickMood,
}) {
  const [selectedNode, setSelectedNode] = useState(null);
  const [lockedToast, setLockedToast]   = useState(false);
  const [heroBounce, setHeroBounce] = useState(false);
  const [moodToast, setMoodToast] = useState('');
  const [moodError, setMoodError] = useState('');
  const [moodSending, setMoodSending] = useState(false);
  const [moodCooldown, setMoodCooldown] = useState(false);
  const heroRef = useRef(null);
  const cooldownTimer = useRef(null);
  const toastTimer = useRef(null);
  const moodLock = useRef(false);

  const heroSprite = OUTFIT_SPRITES[journey.currentOutfit] || OUTFIT_SPRITES.casual;

  useEffect(() => {
    if (!previewDate) return undefined;
    const timer = window.setTimeout(() => {
      heroRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
    return () => window.clearTimeout(timer);
  }, [previewDate]);

  useEffect(() => {
    return () => {
      window.clearTimeout(cooldownTimer.current);
      window.clearTimeout(toastTimer.current);
    };
  }, []);

  const { nodeCoords, segments, heroPosition } = useMemo(
    () => resolveMapLayout(journey),
    [journey]
  );

  const handleNodeClick = (node) => {
    if (node.status === 'upcoming') {
      setLockedToast(true);
      setTimeout(() => setLockedToast(false), 2600);
      return;
    }
    setSelectedNode(node);
  };

  const handleQuickMood = async (mood) => {
    if (moodLock.current || moodSending || moodCooldown) return;
    moodLock.current = true;
    setMoodSending(true);
    setMoodError('');
    try {
      await onSendQuickMood(mood.key);
      setMoodToast('وصلتني 💙');
      setHeroBounce(true);
      setMoodCooldown(true);
      window.clearTimeout(cooldownTimer.current);
      window.clearTimeout(toastTimer.current);
      cooldownTimer.current = window.setTimeout(() => {
        setMoodCooldown(false);
        setHeroBounce(false);
        moodLock.current = false;
      }, 1800);
      toastTimer.current = window.setTimeout(() => setMoodToast(''), 2200);
    } catch {
      setMoodError('تعذر تسجيل المود، حاولي تاني.');
      moodLock.current = false;
    } finally {
      setMoodSending(false);
    }
  };

  return (
    <div className="stage-enter w-full pb-24 md:pb-10">
      {/* ════════════════════════════════════════════════════════════
          COMPACT DESKTOP-FIRST HUD BAR (Clean, Minimal Micro-Copy)
          ════════════════════════════════════════════════════════════ */}
      {previewDate && (
        <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-alexandria font-bold text-amber-800">
            معاينة الخريطة بتاريخ {previewDate} — التغييرات للتجربة فقط، والإنجازات لا تُحفظ تلقائيًا.
          </p>
          <button
            type="button"
            onClick={onClearPreviewDate}
            className="px-3 py-1.5 rounded-xl bg-white border border-amber-300 text-[10px] font-alexandria font-bold text-amber-800"
          >
            إنهاء المعاينة والعودة لليوم
          </button>
        </div>
      )}
      <div className="bg-white/90 backdrop-blur-xl rounded-3xl border border-blush-200/90 shadow-blush-sm p-4 sm:p-5 mb-8">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col items-center justify-between gap-3 md:flex-row">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-16 rounded-2xl bg-blush-50 border border-blush-200 flex items-center justify-center p-1 shrink-0">
                <img
                  src={heroSprite}
                  alt="شخصيتي"
                  className="h-full w-auto object-contain"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full bg-blush-100 text-blush-700 text-[11px] font-alexandria font-bold">
                    {OUTFIT_LABELS[journey.currentOutfit]}
                  </span>
                  <span className="text-xs font-alexandria font-extrabold text-blush-600">
                    تقدم المحطة {roundPercent(journey.currentNode?.timeProgress)}%
                  </span>
                </div>
                <p className="text-[10px] sm:text-[11px] font-alexandria font-semibold text-rose-charcoal/75 mt-1">
                  إجمالي الرحلة {roundPercent(journey.timeProgress)}% · إنجازات مؤكدة: {journey.completedCount} / {journey.totalNodeCount}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="px-3 py-1.5 rounded-2xl bg-blush-50 border border-blush-100 text-[11px] font-alexandria font-bold text-rose-charcoal flex items-center gap-1.5">
                <Shield size={12} className="text-emerald-600" />
                <span>
                  {journey.armyCompleted
                    ? 'الجيش: تم ✅'
                    : journey.daysToArmyEnd > 0
                    ? `موعد نهاية الجيش: ${journey.daysToArmyEnd} يوم`
                    : 'موعد الجيش انتهى — بانتظار التأكيد'}
                </span>
              </span>
              <span className="px-3 py-1.5 rounded-2xl bg-blush-50 border border-blush-100 text-[11px] font-alexandria font-bold text-blush-600 flex items-center gap-1.5">
                <Calendar size={12} />
                <span>
                  {journey.engagementCompleted
                    ? 'الخطوبة: تمت 💍'
                    : journey.daysToEngagement > 0
                    ? `موعد الخطوبة: ${journey.daysToEngagement} يوم`
                    : 'موعد الخطوبة انتهى — بانتظار التأكيد'}
                </span>
              </span>
            </div>
          </div>

          <div className="border-t border-blush-100 pt-3">
            <p className="mb-2 text-center text-[10px] font-alexandria font-semibold text-rose-charcoal/60">
              مودك النهاردة؟
            </p>
            <div className="mx-auto grid max-w-3xl grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {QUICK_MOOD_OPTIONS.map((mood) => (
                <button
                  key={mood.key}
                  type="button"
                  disabled={moodSending || moodCooldown}
                  onClick={() => handleQuickMood(mood)}
                  className="rounded-full border border-blush-200 bg-blush-50/80 px-3 py-2 text-[10px] sm:text-[11px] font-alexandria font-bold text-rose-charcoal/80 transition-all hover:border-blush-300 hover:bg-blush-100 active:scale-95 disabled:cursor-default disabled:opacity-60"
                >
                  {mood.label}
                </button>
              ))}
            </div>
            {moodToast && (
              <p role="status" className="mood-toast mx-auto mt-2 w-fit rounded-full border border-blush-200 bg-blush-50 px-3 py-1 text-center text-xs font-alexandria font-bold text-blush-600">
                {moodToast}
              </p>
            )}
            {moodError && (
              <p role="alert" className="mt-2 text-center text-[10px] font-alexandria text-rose-charcoal/70">
                {moodError}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════
          AIRY WINDING S-CURVE GAME BOARD (Candy Crush / Mario Style)
          ════════════════════════════════════════════════════════════ */}
      <div className="max-w-4xl mx-auto bg-white/80 rounded-5xl border-2 border-blush-200/70 shadow-blush-sm px-3 sm:px-8 py-8 relative overflow-hidden">
        {/* Clean Minimal Board Title */}
        <div className="text-center mb-12">
          <h1 className="font-marhey font-black text-2xl sm:text-3xl text-rose-charcoal">
            خريطة الرحلة 🗺️🎀
          </h1>
          <p className="text-[11px] sm:text-xs font-alexandria font-semibold text-rose-charcoal/75 mt-1">
            الشخصية تتحرك مع الأيام؛ علامة الإنجاز تظهر بعد تأكيد المحطة.
          </p>
        </div>

        {/* Winding SVG + Positioned Stepping Dots & Milestones */}
        <div className="relative w-full h-[1780px] sm:h-[1950px] max-w-3xl mx-auto">
          {/* 1. Winding S-Curve SVG Track */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            {segments.map((seg) => (
              <path
                key={seg.id}
                d={seg.d}
                fill="none"
                stroke={seg.isCompleted ? '#FF69B4' : '#F3D1DC'}
                strokeWidth="4"
                strokeDasharray="6 6"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>

          {/* 2. Stepping Dots Along Every Curve Segment */}
          {segments.map((seg) =>
            seg.dots.map((dot) => (
              <div
                key={dot.id}
                style={{ left: `${dot.x}%`, top: `${dot.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-300 pointer-events-none ${
                  dot.isCompleted
                    ? 'w-3.5 h-3.5 sm:w-4 sm:h-4 bg-[#FF69B4] ring-4 ring-pink-200/70 shadow-sm'
                    : 'w-3 h-3 sm:w-3.5 sm:h-3.5 bg-[#F3D1DC] ring-2 ring-white/80'
                }`}
              />
            ))
          )}

          {/* 3. Milestone Nodes (Sprite + 2-3 Word Title + Date Pill ONLY) */}
          {journey.nodes.map((node, idx) => {
            const coord = nodeCoords[idx];
            const isLocked = node.status === 'upcoming';
            const isActive = node.status === 'active';
            const isOverdue = node.status === 'overdue';
            const sticker  = STICKERS[node.stickerKey] || STICKERS['obs-celebration'];

            return (
              <button
                key={node.id}
                type="button"
                onClick={() => handleNodeClick(node)}
                style={{ left: `${coord.x}%`, top: `${coord.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 group flex flex-col items-center focus:outline-none transition-transform duration-200 ${
                  isLocked ? 'cursor-pointer' : 'hover:scale-105 active:scale-95 cursor-pointer'
                }`}
              >
                {/* Sprite Circle Halo */}
                <div
                  className={`relative w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-3xl flex items-center justify-center p-2 transition-all duration-300 ${
                    isActive
                      ? 'bg-white border-2 border-[#FF69B4] shadow-blush-md ring-4 ring-pink-200/70'
                      : isOverdue
                      ? 'bg-white border-2 border-amber-400 shadow-sm ring-4 ring-amber-100'
                      : isLocked
                      ? 'bg-white/75 border border-blush-200 opacity-60 grayscale-[35%]'
                      : 'bg-white border-2 border-emerald-300 shadow-sm group-hover:shadow-blush-sm'
                  }`}
                >
                  <img
                    src={sticker}
                    alt={node.title}
                    className="max-h-full max-w-full object-contain"
                  />

                  {/* Padlock Badge for Locked Future Milestones */}
                  {isLocked && (
                    <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-white border border-blush-200 shadow-sm flex items-center justify-center text-blush-500">
                      <Lock size={12} />
                    </span>
                  )}

                  {/* Checkmark Dot for Completed Milestones */}
                  {node.status === 'completed' && (
                    <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-emerald-500 text-white text-[11px] font-bold border-2 border-white shadow-sm flex items-center justify-center">
                      ✓
                    </span>
                  )}
                  {isOverdue && (
                    <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-amber-500 text-white text-[11px] font-bold border-2 border-white shadow-sm flex items-center justify-center">
                      !
                    </span>
                  )}
                </div>

                {/* Short 2-3 Word Title */}
                <span
                  className={`mt-1.5 px-2.5 py-0.5 rounded-full font-marhey font-bold text-xs sm:text-sm whitespace-nowrap shadow-sm border ${
                    isLocked
                      ? 'bg-white/80 text-rose-charcoal/60 border-blush-100'
                      : 'bg-white text-rose-charcoal border-blush-200/80'
                  }`}
                >
                  {node.title}
                </span>

                {/* Tiny Date Pill */}
                <span className="mt-1 px-2 py-0.5 rounded-full bg-blush-100/90 text-blush-800 font-alexandria font-bold text-[10px] sm:text-[11px] whitespace-nowrap">
                  {node.dateLabel}
                </span>
              </button>
            );
          })}

          {/* 4. Dynamic Hero Sprite Standing on Top of the Active Dot */}
          <div
            ref={heroRef}
            style={{ left: `${heroPosition.x}%`, top: `${heroPosition.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-[82%] z-20 flex flex-col items-center transition-all duration-700"
          >
            <span className="mb-1 px-2.5 py-0.5 rounded-full bg-[#FF69B4] text-white font-alexandria font-bold text-[10px] shadow-md whitespace-nowrap">
              أنت هنا 📍
            </span>
            <div
              className={`w-14 h-16 sm:w-16 sm:h-20 rounded-2xl bg-white/90 border-2 border-blush-200 shadow-blush-sm p-1.5 flex items-center justify-center ${
                heroBounce ? 'hero-bounce' : ''
              }`}
            >
              <img
                src={heroSprite}
                alt="موقعي الحالي"
                className="max-w-full max-h-full object-contain drop-shadow-sm floating-element"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Concise Milestone Pop-up Modal (Only for Unlocked Nodes) */}
      <MilestoneModal
        node={selectedNode}
        onClose={() => setSelectedNode(null)}
        onConfirmComplete={
          !previewDate &&
          selectedNode &&
          ['active', 'overdue'].includes(selectedNode.status)
            ? async () => {
                await onConfirmNodeCompleted(selectedNode.id);
                setSelectedNode(null);
              }
            : null
        }
      />

      {/* Brief Locked Toast rendered cleanly via portal at viewport bottom */}
      {lockedToast &&
        createPortal(
          <div className="fixed bottom-20 md:bottom-8 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
            <div className="px-5 py-3 rounded-2xl bg-rose-charcoal text-white font-alexandria font-bold text-xs shadow-lg stage-enter whitespace-nowrap">
              مقفول لحد ما نوصل للمحطة دي سوا 🔒
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
