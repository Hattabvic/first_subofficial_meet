import React, { useState } from 'react';
import { Mail, Lock, Sparkles, Clock, Heart, MailOpen, Send } from 'lucide-react';
import bowPinkImg from '../assets/bow-pink.png';
import { STICKERS } from '../data/retroAssets';
import { getUnreadArmyCount } from '../utils/interactionMessages';

function formatArabicDate(iso) {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}

function daysUntil(iso, nowMs) {
  const diff = new Date(iso).getTime() - nowMs;
  return Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export default function ArmyMessages({
  messages,
  nowMs,
  readIds,
  onReadMessage,
  onSendReply,
}) {
  const [openId, setOpenId] = useState(null);
  const [replyBody, setReplyBody] = useState('');
  const [replySent, setReplySent] = useState(false);
  const [replyError, setReplyError] = useState('');
  const [readReceiptError, setReadReceiptError] = useState('');

  const sorted = [...messages].sort(
    (a, b) => new Date(b.unlockAt).getTime() - new Date(a.unlockAt).getTime()
  );

  const inboxMessages = sorted.filter((m) => m.sender !== 'her');
  const unlocked = inboxMessages.filter((m) => new Date(m.unlockAt).getTime() <= nowMs);
  const locked   = [...inboxMessages]
    .filter((m) => new Date(m.unlockAt).getTime() > nowMs)
    .sort((a, b) => new Date(a.unlockAt).getTime() - new Date(b.unlockAt).getTime());

  const unreadArmyCount = getUnreadArmyCount(inboxMessages, readIds, nowMs);

  const handleOpen = async (msg) => {
    setOpenId((prev) => (prev === msg.id ? null : msg.id));
    setReadReceiptError('');
    try {
      await onReadMessage(msg.id);
    } catch (error) {
      setReadReceiptError(
        error instanceof Error ? error.message : 'تعذر تسجيل قراءة الرسالة.'
      );
    }
  };

  const handleSendReply = async (event) => {
    event.preventDefault();
    if (!replyBody.trim()) return;
    try {
      await onSendReply(replyBody.trim());
      setReplyBody('');
      setReplySent(true);
      setReplyError('');
      setTimeout(() => setReplySent(false), 2500);
    } catch {
      setReplySent(false);
      setReplyError('تعذر إرسال الرد الآن، حاولي مرة أخرى');
    }
  };

  return (
    <div className="stage-enter w-full max-w-3xl mx-auto pb-24 md:pb-10">
      {/* ── Header Banner ── */}
      <div className="bg-white/90 backdrop-blur-xl rounded-4xl border-2 border-blush-200/90 shadow-card-glow p-4 sm:p-5 mb-5 relative overflow-hidden">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-4 md:flex-nowrap">
          <div className={`relative w-14 h-16 sm:w-16 sm:h-20 rounded-2xl bg-gradient-to-b from-blush-50 to-blush-100 border border-blush-200 flex items-center justify-center p-1 shrink-0 order-1 ${
            unreadArmyCount > 0 ? 'message-alert-avatar' : ''
          }`}>
            <img
              src={STICKERS['her-support']}
              alt="رسائل"
              className="h-full w-auto object-contain floating-element"
            />
          </div>

          <form
            onSubmit={handleSendReply}
            className="order-3 basis-full bg-white/90 rounded-3xl border-2 border-blush-200/90 p-4 md:order-2 md:basis-auto md:flex-1 md:min-w-0 md:max-w-sm"
          >
            <h2 className="font-marhey font-bold text-sm text-rose-charcoal mb-2">
              اكتبِ رد ورسالة ليه 💌
            </h2>
            <textarea
              rows={3}
              value={replyBody}
              onChange={(event) => setReplyBody(event.target.value)}
              placeholder="اكتبِي اللي في قلبك..."
              className="w-full min-h-20 py-2.5 px-3.5 rounded-2xl border border-blush-200 text-sm font-alexandria outline-none focus:border-blush-500 resize-none"
              required
            />
            <button
              type="submit"
              className="mt-2 w-full py-3 rounded-2xl bg-gradient-to-r from-violet-500 to-blush-400 text-white font-alexandria font-bold text-sm flex items-center justify-center gap-2"
            >
              <Send size={14} />
              <span>إرسال الرد</span>
            </button>
            {replySent && (
              <p className="mt-2 text-center text-[11px] font-alexandria font-bold text-blush-600">
                تم إرسال ردك ووصله ✅
              </p>
            )}
            {replyError && (
              <p className="mt-2 text-center text-[11px] font-alexandria font-bold text-rose-600">
                {replyError}
              </p>
            )}
          </form>
          <div className="order-2 min-w-0 flex-1 md:order-3">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blush-100 text-blush-700 text-[10px] font-alexandria font-bold mb-1">
              <Mail size={11} />
              <span>صندوق الرسائل الخاص</span>
            </span>
            <h1 className="font-marhey font-black text-xl text-rose-charcoal">
              رسائل من الجيش 💌
            </h1>
            <p className="text-[11px] font-alexandria text-rose-charcoal/70 mt-0.5 leading-relaxed">
              كل ما أقدر أبعتلك كلمة أو تيجي رسالة مجدولة معادها، هتلاقيها هنا مستنياكي 🌸
            </p>
          </div>
        </div>
      </div>

      {readReceiptError && (
        <p
          role="alert"
          className="mb-4 rounded-2xl border border-rose-200 bg-white/90 px-3 py-2 text-[11px] font-alexandria font-semibold text-rose-700"
        >
          {readReceiptError}
        </p>
      )}

      {/* ── Unlocked Letters ── */}
      <div className="mb-6">
        <div className="flex items-center justify-between px-1 mb-3">
          <h2 className="font-marhey font-bold text-base text-rose-charcoal flex items-center gap-1.5">
            <img src={bowPinkImg} alt="" className="w-4 h-auto" />
            <span>الرسائل المفتوحة ({unlocked.length})</span>
          </h2>
        </div>

        {unlocked.length === 0 ? (
          <div className="bg-white/80 rounded-3xl border border-blush-200 p-6 text-center text-xs font-alexandria text-rose-charcoal/60">
            لسه مفيش رسائل مفتوحة دلوقتي.. أول رسالة هتفتح قريب 💕
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {unlocked.map((msg) => {
              const isUnread   = msg.sender !== 'her' && !readIds.has(msg.id);
              const isExpanded = openId === msg.id;

              return (
                <div
                  key={msg.id}
                  onClick={() => handleOpen(msg)}
                  className={`rounded-3xl border-2 p-4 transition-all duration-300 cursor-pointer active:scale-[0.99] ${
                    isExpanded
                      ? 'bg-white border-blush-400 shadow-blush-md'
                      : isUnread
                      ? 'bg-gradient-to-r from-blush-50 to-white border-blush-300 shadow-blush-sm'
                      : 'bg-white/85 border-blush-100 hover:border-blush-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                          isExpanded || isUnread
                            ? 'bg-gradient-to-br from-blush-500 to-blush-400 text-white'
                            : 'bg-blush-100 text-blush-600'
                        }`}
                      >
                        {isExpanded ? <MailOpen size={18} /> : <Mail size={18} />}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="font-marhey font-bold text-sm text-rose-charcoal">
                            {msg.title}
                          </h3>
                          {isUnread && (
                            <span className="px-2 py-0.5 rounded-full bg-blush-500 text-white text-[9px] font-alexandria font-bold animate-pulse">
                              جديدة ✨
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] sm:text-[11px] font-alexandria font-semibold text-rose-charcoal/70 mt-0.5" dir="ltr">
                          {formatArabicDate(msg.unlockAt)} • {msg.mood}
                        </p>
                      </div>
                    </div>
                  </div>

                  {isExpanded ? (
                    <div className="mt-3.5 pt-3 border-t border-blush-100 stage-enter">
                      <p className="text-xs font-alexandria font-medium text-rose-charcoal/90 leading-loose whitespace-pre-line bg-blush-50/60 p-3.5 rounded-2xl border border-blush-100">
                        {msg.body}
                      </p>
                      <div className="mt-2.5 flex items-center justify-end gap-1 text-[10px] font-alexandria font-bold text-blush-500">
                        <span>من قلبي ليكي</span>
                        <Heart size={11} className="fill-blush-500" />
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 text-[11px] font-alexandria text-blush-600 font-semibold flex items-center gap-1">
                      <Sparkles size={11} />
                      <span>اضغطي لفتح الرسالة وقراءتها</span>
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Locked Time-Capsule Letters ── */}
      {locked.length > 0 && (
        <div>
          <div className="flex items-center justify-between px-1 mb-3">
            <h2 className="font-marhey font-bold text-base text-rose-charcoal flex items-center gap-1.5">
              <Lock size={15} className="text-blush-500" />
              <span>رسائل مجدولة لسه هتتفتح ({locked.length})</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {locked.map((msg) => {
              const remaining = daysUntil(msg.unlockAt, nowMs);
              return (
                <div
                  key={msg.id}
                  className="rounded-3xl border border-dashed border-blush-300 bg-white/65 backdrop-blur-sm p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-blush-100/80 border border-blush-200 flex items-center justify-center text-blush-500 shrink-0">
                      <Lock size={18} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-marhey font-bold text-sm text-rose-charcoal/80 truncate">
                        {msg.title}
                      </h3>
                      <p className="text-[10px] sm:text-[11px] font-alexandria font-semibold text-rose-charcoal/70 flex items-center gap-1 mt-0.5" dir="ltr">
                        <Clock size={10} />
                        <span>تُفتح تلقائياً: {formatArabicDate(msg.unlockAt)}</span>
                      </p>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 rounded-xl bg-blush-100 text-blush-800 text-[10px] sm:text-[11px] font-alexandria font-bold shrink-0" dir="ltr">
                    بعد {remaining} يوم ⏳
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
