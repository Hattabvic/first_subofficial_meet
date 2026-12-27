import React from 'react';
import { Check, Flame } from 'lucide-react';
import {
  getCurrentRoutineStreak,
  getLastSevenRoutineDays,
  isRoutineComplete,
} from '../services/dailyRoutine.js';

const ROUTINE_ITEMS = [
  { field: 'fajr', label: 'الفجر' },
  { field: 'wird', label: 'الورد' },
  { field: 'arrived_safe', label: 'صومت انهاردة' },
];

export default function DailyRoutineCard({
  rows,
  today,
  loading,
  saving,
  error,
  onToggle,
  onSubmit,
}) {
  const todayRow = rows.find((row) => row.date === today) || { date: today };
  const complete = isRoutineComplete(todayRow);
  const streak = getCurrentRoutineStreak(rows, today);

  return (
    <section
      dir="rtl"
      className="mb-4 rounded-3xl border border-blush-200 bg-white/95 p-4 shadow-sm"
      aria-labelledby="daily-routine-title"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="daily-routine-title" className="font-marhey text-sm font-bold text-rose-charcoal">
          روتيننا اليومي
        </h2>
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-blush-50 px-2.5 py-1 text-[10px] font-alexandria font-bold text-blush-700">
          <Flame size={12} />
          {streak} يوم متواصل
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {ROUTINE_ITEMS.map(({ field, label }) => {
          const checked = Boolean(todayRow[field]);
          return (
            <button
              key={field}
              type="button"
              role="checkbox"
              aria-checked={checked}
              disabled={loading || saving}
              onClick={() => onToggle(field)}
              className={`flex min-h-11 items-center gap-2 rounded-2xl border px-3 py-2 text-right text-xs font-alexandria font-semibold transition-colors disabled:opacity-60 ${
                checked
                  ? 'border-blush-300 bg-blush-50 text-blush-700'
                  : 'border-blush-100 bg-white text-rose-charcoal/75 hover:bg-blush-50/60'
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                  checked ? 'border-blush-400 bg-blush-400 text-white' : 'border-blush-200 bg-white'
                }`}
              >
                {checked && <Check size={13} strokeWidth={3} />}
              </span>
              {label}
            </button>
          );
        })}
      </div>

      {complete && (
        <button
          type="button"
          disabled={saving || loading || Boolean(todayRow.submitted_at)}
          onClick={onSubmit}
          className={`mt-3 w-full rounded-2xl px-4 py-2.5 text-xs font-alexandria font-bold transition-colors disabled:cursor-default ${
            todayRow.submitted_at
              ? 'border border-blush-200 bg-blush-50 text-blush-700'
              : 'bg-gradient-to-r from-blush-500 to-blush-400 text-white shadow-blush-sm hover:from-blush-600 hover:to-blush-500 disabled:opacity-60'
          }`}
        >
          {todayRow.submitted_at ? 'تم إرسال الروتين' : 'إرسال الروتين'}
        </button>
      )}
      {complete && (
        <p className="mt-3 rounded-2xl bg-blush-50 px-3 py-2 text-center text-[11px] font-alexandria font-bold text-blush-700">
          الله ينور يحمص ربنا يثبتك
        </p>
      )}
      {loading && (
        <p className="mt-2 text-center text-[10px] font-alexandria text-rose-charcoal/50">
          بنجهز روتين النهاردة...
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-center text-[10px] font-alexandria text-rose-charcoal/70">
          {error}
        </p>
      )}
    </section>
  );
}
