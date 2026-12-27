import React from 'react';
import { createPortal } from 'react-dom';
import { X, CheckCircle2, Flame, Calendar, Heart } from 'lucide-react';
import { STICKERS, OUTFIT_SPRITES } from '../data/retroAssets';

export default function MilestoneModal({ node, onClose, onConfirmComplete }) {
  if (!node) return null;

  const isCompleted = node.status === 'completed';
  const isOverdue = node.status === 'overdue';
  const mainSticker = STICKERS[node.stickerKey];
  const extraHer    = node.characterStickerKey ? STICKERS[node.characterStickerKey] : null;
  const heroSprite  = OUTFIT_SPRITES[node.outfit];

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-rose-charcoal/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-4xl border-2 border-blush-200 shadow-blush-lg stage-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Pastel Header */}
        <div
          className={`relative px-6 pt-6 pb-5 text-center rounded-t-[1.9rem] ${
            isCompleted
              ? 'bg-gradient-to-br from-emerald-500 to-teal-400 text-white'
              : isOverdue
              ? 'bg-gradient-to-br from-amber-500 to-orange-400 text-white'
              : 'bg-gradient-to-br from-blush-500 to-blush-400 text-white'
          }`}
        >
          <button
            onClick={onClose}
            aria-label="إغلاق"
            className="absolute top-4 left-4 w-8 h-8 rounded-full bg-white/25 hover:bg-white/40 flex items-center justify-center transition-colors"
          >
            <X size={16} />
          </button>

          <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-alexandria font-bold bg-white/25 mb-3">
            {isCompleted ? <CheckCircle2 size={12} /> : <Flame size={12} />}
            <span>
              {isCompleted
                ? 'محطة مكتملة'
                : isOverdue
                ? 'عدّى موعدها — بانتظار التأكيد'
                : 'المحطة الحالية'}
            </span>
          </span>

          <div className="flex items-end justify-center gap-3 h-24 my-1">
            {mainSticker && (
              <img
                src={mainSticker}
                alt={node.title}
                className="h-24 w-auto object-contain drop-shadow-md floating-element"
              />
            )}
            {extraHer && (
              <img
                src={extraHer}
                alt=""
                className="h-20 w-auto object-contain drop-shadow-md"
              />
            )}
            {heroSprite && node.stickerKey !== `me-${node.outfit}` && (
              <img
                src={heroSprite}
                alt=""
                className="h-20 w-auto object-contain drop-shadow-md"
              />
            )}
          </div>

          <h2 className="text-xl font-black font-marhey mt-2">{node.title}</h2>
          <p className="text-[11px] font-alexandria opacity-90 flex items-center justify-center gap-1 mt-1">
            <Calendar size={11} />
            <span>{node.dateLabel}</span>
          </p>
        </div>

        {/* Concise 1-2 sentence heartfelt message */}
        <div className="p-6 space-y-4 text-center">
          <p className="text-sm font-alexandria font-medium text-rose-charcoal/85 leading-relaxed">
            {node.description}
          </p>

          <div className="bg-blush-50/90 rounded-2xl border border-blush-200/80 px-4 py-3">
            <p className="text-xs font-alexandria font-bold text-blush-700 flex items-center justify-center gap-1.5">
              <Heart size={13} className="fill-blush-500 text-blush-500 shrink-0" />
              <span>{node.promiseNote}</span>
            </p>
          </div>

          <button
            onClick={onClose}
            className="w-full py-3 rounded-2xl font-alexandria font-bold text-xs text-white bg-gradient-to-r from-blush-500 to-blush-400 shadow-blush-sm hover:opacity-95 transition-opacity"
          >
            إغلاق 🎀
          </button>
          {onConfirmComplete && (
            <button
              onClick={() => {
                if (window.confirm(`هل تؤكد إنجاز محطة "${node.title}"؟`)) {
                  onConfirmComplete();
                }
              }}
              className="w-full py-3 rounded-2xl font-alexandria font-bold text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-colors"
            >
              تأكيد إنجاز المحطة ✅
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
