import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { BookOpen, Map, Mail, HelpCircle } from 'lucide-react';
import FloatingBackground from './components/FloatingBackground.jsx';
import ChaptersHub        from './components/ChaptersHub.jsx';
import Chapter1Flow       from './components/Chapter1Flow.jsx';
import RetroMap           from './components/RetroMap.jsx';
import ArmyMessages       from './components/ArmyMessages.jsx';
import AdminPanel         from './components/AdminPanel.jsx';
import DailyRoutineCard   from './components/DailyRoutineCard.jsx';
import WelcomeTourModal   from './components/WelcomeTourModal.jsx';
import PwaInstallTip      from './components/PwaInstallTip.jsx';
import bowPinkImg         from './assets/bow-pink.png';
import {
  getLocalDate,
  isRoutineComplete,
  loadDailyRoutineRows,
  saveDailyRoutineRow,
} from './services/dailyRoutine.js';
import {
  filterQuickMoodsLastSevenDays,
  loadQuickMoods,
  sendQuickMood,
} from './services/quickMoods.js';
import {
  DEFAULT_JOURNEY_STATE,
  loadLocalState,
  loadLocalMessages,
  loadReadMessageIds,
  markMessageRead,
  persistMessageRead,
  syncJourneyFromCloud,
  persistJourneyState,
  persistMessage,
  removeMessage,
  resolveChapters,
  resolveJourneyMap,
  getEffectiveNow,
} from './services/journeyStore';

const PREVIEW_DATE_KEY = 'masar_journey_preview_date_v1';
const TOUR_SEEN_KEY    = 'hasSeenTour_v1';

function hasSeenTour() {
  try {
    return localStorage.getItem(TOUR_SEEN_KEY) === 'true';
  } catch {
    return false;
  }
}

function loadPreviewDate() {
  try {
    return localStorage.getItem(PREVIEW_DATE_KEY) || null;
  } catch {
    return null;
  }
}

export default function App() {
  // Default to 'chapters' or allow ?admin=1 / /admin
  const [view, setView] = useState(() => {
    if (typeof window !== 'undefined') {
      const p = window.location.pathname;
      const q = new URLSearchParams(window.location.search);
      if (p.endsWith('/admin') || q.get('admin') === '1') return 'admin';
    }
    return 'chapters';
  });

  const [state, setState]       = useState(loadLocalState);
  const [messages, setMessages] = useState(loadLocalMessages);
  const [readIds, setReadIds]   = useState(loadReadMessageIds);
  const [previewDate, setPreviewDateState] = useState(loadPreviewDate);
  const [secretTapCount, setSecretTapCount] = useState(0);
  const [routineRows, setRoutineRows] = useState([]);
  const [routineLoading, setRoutineLoading] = useState(true);
  const [routineSaving, setRoutineSaving] = useState(false);
  const [routineError, setRoutineError] = useState('');
  const [quickMoodEntries, setQuickMoodEntries] = useState([]);
  const [quickMoodError, setQuickMoodError] = useState('');
  const [showTour, setShowTour] = useState(() => view !== 'admin' && !hasSeenTour());
  const readReceiptRequests = useRef(new Set());

  const handleCloseTour = useCallback(() => {
    setShowTour(false);
    try {
      localStorage.setItem(TOUR_SEEN_KEY, 'true');
    } catch {
      // Ignore storage failures so the modal still closes cleanly.
    }
  }, []);

  const setPreviewDate = useCallback((date) => {
    setPreviewDateState(date);
    try {
      if (date) localStorage.setItem(PREVIEW_DATE_KEY, date);
      else localStorage.removeItem(PREVIEW_DATE_KEY);
    } catch {
      // The preview still works in this tab when browser storage is unavailable.
    }
  }, []);

  useEffect(() => {
    const syncPreviewDate = (event) => {
      if (event.key === PREVIEW_DATE_KEY || event.key === null) {
        setPreviewDateState(event.key === null ? null : event.newValue || null);
      }
    };
    window.addEventListener('storage', syncPreviewDate);
    return () => window.removeEventListener('storage', syncPreviewDate);
  }, []);

  useEffect(() => {
    if (view !== 'admin') return undefined;
    let active = true;
    setQuickMoodError('');
    loadQuickMoods()
      .then((entries) => {
        if (active) setQuickMoodEntries(entries || []);
      })
      .catch(() => {
        if (active) setQuickMoodError('تعذر تحميل ملخص المود.');
      });
    return () => {
      active = false;
    };
  }, [view]);

  // Sync with cloud on mount & every 60s
  useEffect(() => {
    let active = true;
    const sync = async () => {
      const res = await syncJourneyFromCloud();
      if (!active) return;
      setState(res.state);
      setMessages(res.messages);
    };
    sync();
    const interval = setInterval(sync, 15000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    let active = true;
    loadDailyRoutineRows()
      .then((rows) => {
        if (active) setRoutineRows(rows || []);
      })
      .catch(() => {
        if (active) setRoutineError('تعذر تحميل الروتين اليومي. حاولي تحديث الصفحة.');
      })
      .finally(() => {
        if (active) setRoutineLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Re-evaluate time-based unlocks once a minute automatically
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 60000);
    return () => clearInterval(t);
  }, []);

  const effectiveState = useMemo(
    () => ({
      ...DEFAULT_JOURNEY_STATE,
      ...state,
      previewDateOverride: previewDate,
    }),
    [state, previewDate, tick]
  );

  const nowMs    = useMemo(() => getEffectiveNow(effectiveState), [effectiveState]);
  const chapters = useMemo(() => resolveChapters(effectiveState), [effectiveState]);
  const journey  = useMemo(() => resolveJourneyMap(effectiveState), [effectiveState]);

  const unreadCount = useMemo(
    () =>
      messages.filter(
        (m) =>
          m.sender !== 'her' &&
          new Date(m.unlockAt).getTime() <= nowMs &&
          !readIds.has(m.id)
      ).length,
    [messages, nowMs, readIds]
  );

  const handleSaveState = useCallback(async (nextState) => {
    const cleanState = { ...nextState, previewDateOverride: null };
    setState(cleanState);
    await persistJourneyState(cleanState);
  }, []);

  const handleConfirmNodeCompleted = useCallback(async (nodeId) => {
    const nextState = {
      ...state,
      nodeOverrides: {
        ...state.nodeOverrides,
        [nodeId]: {
          ...(state.nodeOverrides?.[nodeId] || {}),
          statusOverride: 'completed',
        },
      },
    };
    setState(nextState);
    await persistJourneyState(nextState);
  }, [state]);

  const handleAddMessage = useCallback(
    async (msg) => {
      const next = [msg, ...messages];
      setMessages(next);
      await persistMessage(msg, next);
    },
    [messages]
  );

  const handleDeleteMessage = useCallback(
    async (id) => {
      const next = messages.filter((m) => m.id !== id);
      setMessages(next);
      await removeMessage(id, next);
    },
    [messages]
  );

  const handleReadMessage = useCallback(async (id) => {
    const updated = markMessageRead(id);
    setReadIds(new Set(updated));
    const message = messages.find((item) => item.id === id);
    if (!message || message.isRead || readReceiptRequests.current.has(id)) return;

    readReceiptRequests.current.add(id);
    try {
      const nextMessages = await persistMessageRead(
        id,
        new Date().toISOString(),
        messages
      );
      setMessages(nextMessages);
    } finally {
      readReceiptRequests.current.delete(id);
    }
  }, [messages]);

  const handleSendReply = useCallback(async (body) => {
    const nowIso = new Date().toISOString();
    const reply = {
      id: `reply-${Date.now()}`,
      title: 'رد جديد منها',
      body,
      mood: 'رد شخصي 💕',
      unlockAt: nowIso,
      createdAt: nowIso,
      isScheduled: false,
      sender: 'her',
      replyTo: null,
    };
    const next = [reply, ...messages];
    setMessages(next);
    const saved = await persistMessage(reply, next);
    if (!saved) {
      throw new Error('تعذر حفظ الرد في السحابة');
    }
  }, [messages]);

  const handleRoutineToggle = useCallback(async (field) => {
    const today = getLocalDate();
    const existing = routineRows.find((row) => row.date === today) || { date: today };
    const nextRow = { ...existing, [field]: !existing[field], submitted_at: null };
    setRoutineSaving(true);
    setRoutineError('');
    try {
      await saveDailyRoutineRow(nextRow);
      setRoutineRows((rows) => [
        ...rows.filter((row) => row.date !== today),
        nextRow,
      ]);
    } catch {
      setRoutineError('تعذر حفظ التغيير. حاولي مرة تانية.');
    } finally {
      setRoutineSaving(false);
    }
  }, [routineRows]);

  const handleSubmitRoutine = useCallback(async () => {
    const today = getLocalDate();
    const existing = routineRows.find((row) => row.date === today) || { date: today };
    if (!isRoutineComplete(existing)) {
      setRoutineError('كمّلي اختيارات الروتين الأول.');
      return;
    }

    setRoutineSaving(true);
    setRoutineError('');
    try {
      const submittedRow = {
        ...existing,
        submitted_at: new Date().toISOString(),
      };
      await saveDailyRoutineRow(submittedRow);
      setRoutineRows((rows) => [
        ...rows.filter((row) => row.date !== today),
        submittedRow,
      ]);
    } catch {
      setRoutineError('تعذر إرسال الروتين. حاولي مرة تانية.');
    } finally {
      setRoutineSaving(false);
    }
  }, [routineRows]);

  const handleSaveFastedDaysCount = useCallback(async (count) => {
    await handleSaveState({ ...state, fastedDaysCount: count });
  }, [handleSaveState, state]);

  const handleSendQuickMood = useCallback(async (moodKey) => {
    const entry = await sendQuickMood(moodKey);
    setQuickMoodEntries((entries) =>
      filterQuickMoodsLastSevenDays([entry, ...entries], Date.now())
    );
    setQuickMoodError('');
    return entry;
  }, []);

  // Secret 5-tap gesture on the top bow opens /admin
  const handleSecretBowTap = () => {
    const nextCount = secretTapCount + 1;
    if (nextCount >= 5) {
      setSecretTapCount(0);
      setView('admin');
    } else {
      setSecretTapCount(nextCount);
    }
  };

  const navItems = [
    { id: 'chapters', label: 'الفصول',  icon: BookOpen },
    { id: 'map',      label: 'الخريطة', icon: Map },
    { id: 'messages', label: 'الرسائل', icon: Mail, badge: unreadCount },
  ];

  const showNav = view !== 'chapter1' && view !== 'admin';

  return (
    <div className="app-shell flex flex-col items-center justify-start px-3 sm:px-6 lg:px-8 select-none relative overflow-x-hidden">
      {/* ── Ambient Pastel Sky & Pixel Clouds ── */}
      <FloatingBackground />

      {/* ── Desktop-First Spacious Header ── */}
      {view !== 'chapter1' && (
        <header className="w-full max-w-5xl mx-auto flex items-center justify-between py-2 sm:py-3 mb-4 sm:mb-6 relative z-10">
          <div className="flex items-center gap-2.5">
            <span className="font-marhey font-black text-lg sm:text-xl text-rose-charcoal">
              خاص لحمص 🎀
            </span>
            {previewDate && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-alexandria font-bold">
                معاينة: {previewDate}
              </span>
            )}
          </div>

          {/* Desktop Horizontal Navigation Tabs */}
          {showNav && (
            <nav
              aria-label="التنقل الرئيسي"
              className="hidden md:flex items-center gap-1.5 bg-white/85 backdrop-blur-xl rounded-full border border-blush-200/90 shadow-blush-sm p-1.5"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setView(item.id)}
                    className={`relative px-5 py-2 rounded-full font-alexandria font-bold text-xs flex items-center gap-2 transition-all duration-200 ${
                      active
                        ? 'bg-gradient-to-r from-blush-500 to-blush-400 text-white shadow-sm'
                        : 'text-rose-charcoal/75 hover:bg-blush-50'
                    }`}
                  >
                    <Icon size={15} />
                    <span>{item.label}</span>
                    {item.badge > 0 && (
                      <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          )}

          <div className="flex items-center gap-1.5">
            {showNav && (
              <button
                type="button"
                onClick={() => setShowTour(true)}
                className="w-9 h-9 rounded-full bg-white/70 hover:bg-white border border-blush-100 shadow-sm flex items-center justify-center text-blush-600 transition-colors"
                aria-label="جولة سريعة في الموقع"
                title="جولة سريعة"
              >
                <HelpCircle size={17} />
              </button>
            )}

            <button
              type="button"
              onClick={handleSecretBowTap}
              className="p-2 rounded-full bg-white/70 hover:bg-white border border-blush-100 shadow-sm transition-colors"
              aria-label="فيونكة"
            >
              <img src={bowPinkImg} alt="Bow" className="w-6 h-auto drop-shadow-sm opacity-90" />
            </button>
          </div>
        </header>
      )}

      {/* ── Non-intrusive PWA Install Tip (hidden on Chapter 1 & Admin) ── */}
      {showNav && <PwaInstallTip />}

      {/* ── Main Content Canvas (Spacious max-w-5xl Desktop-First) ── */}
      <main className="w-full max-w-5xl mx-auto relative z-10 flex-1">
        {view === 'chapters' && (
          <ChaptersHub
            chapters={chapters}
            journey={journey}
            onOpenChapter1={() => setView('chapter1')}
            onOpenMap={() => setView('map')}
          />
        )}

        {view === 'chapter1' && (
          <div className="max-w-md mx-auto">
            <Chapter1Flow onExitChapter={() => setView('chapters')} />
          </div>
        )}

        {view === 'map' && (
          <RetroMap
            journey={journey}
            previewDate={previewDate}
            onClearPreviewDate={() => setPreviewDate(null)}
            onConfirmNodeCompleted={handleConfirmNodeCompleted}
            onSendQuickMood={handleSendQuickMood}
          />
        )}

        {view === 'messages' && (
          <>
            <DailyRoutineCard
              rows={routineRows}
              today={getLocalDate()}
              loading={routineLoading}
              saving={routineSaving}
              error={routineError}
              onToggle={handleRoutineToggle}
              onSubmit={handleSubmitRoutine}
            />
            <ArmyMessages
              messages={messages}
              nowMs={nowMs}
              readIds={readIds}
              onReadMessage={handleReadMessage}
              onSendReply={handleSendReply}
            />
          </>
        )}

        {view === 'admin' && (
          <div className="max-w-2xl mx-auto">
            <AdminPanel
              state={state}
              nodes={journey.nodes}
              messages={messages}
              onSaveState={handleSaveState}
              onAddMessage={handleAddMessage}
              onDeleteMessage={handleDeleteMessage}
              previewDate={previewDate}
              onPreviewDateChange={setPreviewDate}
              onExit={() => setView('chapters')}
              routineRows={routineRows}
              routineError={routineError}
              fastedDaysCount={state.fastedDaysCount || 0}
              onSaveFastedDaysCount={handleSaveFastedDaysCount}
              quickMoodEntries={quickMoodEntries}
              quickMoodError={quickMoodError}
            />
          </div>
        )}
      </main>

      {/* ── Mobile Bottom Nav (only shown below md breakpoint) ── */}
      {showNav && (
        <nav
          aria-label="التنقل على الموبايل"
          className="md:hidden fixed bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-md z-40
                     bg-white/92 backdrop-blur-xl rounded-3xl border-2 border-blush-200/90 shadow-blush-lg p-1.5 grid grid-cols-3 gap-1"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setView(item.id)}
                className={`relative py-2.5 rounded-2xl font-alexandria font-bold text-xs flex flex-col items-center justify-center gap-0.5 transition-all duration-200 ${
                  active
                    ? 'bg-gradient-to-r from-blush-500 to-blush-400 text-white shadow-sm'
                    : 'text-rose-charcoal/70 hover:bg-blush-50'
                }`}
              >
                <div className="relative">
                  <Icon size={17} className={active ? 'stroke-[2.5]' : 'stroke-[2]'} />
                  {item.badge > 0 && (
                    <span className="absolute -top-1.5 -left-2.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center border border-white">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="text-[11px]">{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* ── First-Visit Welcome Tour Modal ── */}
      <WelcomeTourModal isOpen={showTour} onClose={handleCloseTour} />
    </div>
  );
}
