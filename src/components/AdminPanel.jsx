import React, { useEffect, useState } from 'react';
import {
  Lock,
  Send,
  Trash2,
  MapPin,
  BookOpen,
  Clock,
  Cloud,
  CloudOff,
  CheckCircle2,
  RotateCcw,
  ArrowRight,
  Shirt,
  Sparkles,
  Eye,
  Plus,
  Pencil,
  Flame,
  Circle,
} from 'lucide-react';
import { CHAPTERS, MAP_NODES, OUTFIT_LABELS } from '../data/journeyConfig';
import { OUTFIT_SPRITES, STICKERS } from '../data/retroAssets';
import { isCloudConfigured } from '../services/supabaseClient';
import MilestoneModal from './MilestoneModal.jsx';
import {
  getCurrentRoutineStreak,
  getLastSevenRoutineDays,
  isRoutineComplete,
} from '../services/dailyRoutine.js';
import { countQuickMoods } from '../services/quickMoods.js';

const ADMIN_PIN = import.meta.env.VITE_ADMIN_PIN || '2026';

const MOOD_PRESETS = [
  'من قلب الخدمة 🎖️',
  'وحشتيني 💖',
  'إنجاز وفرحة ✨',
  'اطمني أنا بخير 🤲',
  'مفاجأة 🎀',
];

const OUTFIT_CHOICES = [
  { id: 'casual', label: 'كاجوال',     sub: 'بداية الحكاية' },
  { id: 'army',   label: 'لبس الجيش',  sub: 'الخدمة العسكرية' },
  { id: 'work',   label: 'لبس الشغل',  sub: 'العمل والاستقرار' },
  { id: 'groom',  label: 'بدلة العريس', sub: 'الفاتحة والفرح' },
];

function getLocalDate() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function formatNodeDate(isoDate) {
  if (!isoDate) return '';
  return new Date(`${isoDate}T12:00:00`).toLocaleDateString('ar-EG', {
    month: 'long',
    year: 'numeric',
  });
}

function formatReadDateTime(isoDate) {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleString('ar-EG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function makeNodeDraft(node = {}, statusOverride = 'auto') {
  return {
    title: node.title || '',
    chapterId: node.chapterId || 'chapter-2',
    type: node.type || 'milestone',
    startDate: node.startDate || getLocalDate(),
    endDate: node.endDate || getLocalDate(),
    dateLabel: node.dateLabel || '',
    outfit: node.outfit || 'army',
    stickerKey: node.stickerKey || 'obs-celebration',
    characterStickerKey: node.characterStickerKey || '',
    description: node.description || '',
    promiseNote: node.promiseNote || '',
    statusOverride,
  };
}

function NodeEditorForm({ draft, onChange, onPreview, onSave, onCancel, error, saveLabel }) {
  const update = (key, value) => onChange({ ...draft, [key]: value });
  const selectedSticker = STICKERS[draft.stickerKey];

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
      className="mt-3 bg-blush-50/70 rounded-2xl border border-blush-200 p-3 space-y-3"
    >
      <div>
        <label className="text-[10px] font-alexandria text-rose-charcoal/65 block mb-1">اسم المحطة</label>
        <input
          required
          value={draft.title}
          onChange={(event) => update('title', event.target.value)}
          className="w-full py-2 px-3 rounded-xl border border-blush-200 text-xs font-alexandria"
          placeholder="مثال: أول يوم شغل"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="text-[10px] font-alexandria text-rose-charcoal/65">
          بداية المحطة
          <input
            required
            type="date"
            value={draft.startDate}
            onChange={(event) => update('startDate', event.target.value)}
            className="mt-1 w-full py-2 px-2 rounded-xl border border-blush-200 text-[11px] font-alexandria"
          />
        </label>
        <label className="text-[10px] font-alexandria text-rose-charcoal/65">
          نهاية المحطة
          <input
            required
            type="date"
            min={draft.startDate}
            value={draft.endDate}
            onChange={(event) => update('endDate', event.target.value)}
            className="mt-1 w-full py-2 px-2 rounded-xl border border-blush-200 text-[11px] font-alexandria"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="text-[10px] font-alexandria text-rose-charcoal/65">
          الفصل
          <select
            value={draft.chapterId}
            onChange={(event) => update('chapterId', event.target.value)}
            className="mt-1 w-full py-2 px-2 rounded-xl border border-blush-200 text-[11px] font-alexandria bg-white"
          >
            {CHAPTERS.map((chapter) => (
              <option key={chapter.id} value={chapter.id}>{chapter.title}</option>
            ))}
          </select>
        </label>
        <label className="text-[10px] font-alexandria text-rose-charcoal/65">
          نوع المحطة
          <select
            value={draft.type}
            onChange={(event) => update('type', event.target.value)}
            className="mt-1 w-full py-2 px-2 rounded-xl border border-blush-200 text-[11px] font-alexandria bg-white"
          >
            <option value="obstacle">عائق</option>
            <option value="milestone">إنجاز</option>
            <option value="companion">دعم</option>
            <option value="start">بداية</option>
            <option value="finale">نهاية</option>
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="text-[10px] font-alexandria text-rose-charcoal/65">
          الزي
          <select
            value={draft.outfit}
            onChange={(event) => update('outfit', event.target.value)}
            className="mt-1 w-full py-2 px-2 rounded-xl border border-blush-200 text-[11px] font-alexandria bg-white"
          >
            {OUTFIT_CHOICES.map((outfit) => (
              <option key={outfit.id} value={outfit.id}>{outfit.label}</option>
            ))}
          </select>
        </label>
        <label className="text-[10px] font-alexandria text-rose-charcoal/65">
          حالة الإنجاز
          <select
            value={draft.statusOverride}
            onChange={(event) => update('statusOverride', event.target.value)}
            className="mt-1 w-full py-2 px-2 rounded-xl border border-blush-200 text-[11px] font-alexandria bg-white"
          >
            <option value="auto">حسب التاريخ — دون إكمال تلقائي</option>
            <option value="active">جارية</option>
            <option value="completed">تمت — تأكيد يدوي</option>
            <option value="locked">مؤجلة / مقفولة</option>
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="text-[10px] font-alexandria text-rose-charcoal/65">
          الصورة على الخريطة
          <select
            value={draft.stickerKey}
            onChange={(event) => update('stickerKey', event.target.value)}
            className="mt-1 w-full py-2 px-2 rounded-xl border border-blush-200 text-[11px] font-alexandria bg-white"
          >
            {Object.keys(STICKERS).map((key) => (
              <option key={key} value={key}>{key.replace(/-/g, ' ')}</option>
            ))}
          </select>
        </label>
        <div className="flex items-center justify-center rounded-xl bg-white border border-blush-100">
          <img src={selectedSticker} alt="" className="h-16 w-16 object-contain" />
        </div>
      </div>

      <label className="text-[10px] font-alexandria text-rose-charcoal/65 block">
        صورة شخصية إضافية (اختياري)
        <select
          value={draft.characterStickerKey}
          onChange={(event) => update('characterStickerKey', event.target.value)}
          className="mt-1 w-full py-2 px-2 rounded-xl border border-blush-200 text-[11px] font-alexandria bg-white"
        >
          <option value="">بدون</option>
          {Object.keys(STICKERS).map((key) => (
            <option key={key} value={key}>{key.replace(/-/g, ' ')}</option>
          ))}
        </select>
      </label>

      <label className="text-[10px] font-alexandria text-rose-charcoal/65 block">
        التاريخ الظاهر على الخريطة (اختياري)
        <input
          value={draft.dateLabel}
          onChange={(event) => update('dateLabel', event.target.value)}
          className="mt-1 w-full py-2 px-3 rounded-xl border border-blush-200 text-xs font-alexandria"
          placeholder="يُعرض تلقائيًا من تاريخ البداية"
        />
      </label>

      <label className="text-[10px] font-alexandria text-rose-charcoal/65 block">
        وصف المحطة
        <textarea
          rows={2}
          value={draft.description}
          onChange={(event) => update('description', event.target.value)}
          className="mt-1 w-full py-2 px-3 rounded-xl border border-blush-200 text-xs font-alexandria resize-y"
        />
      </label>

      <label className="text-[10px] font-alexandria text-rose-charcoal/65 block">
        رسالة أو وعد يظهر عند فتحها
        <textarea
          rows={2}
          value={draft.promiseNote}
          onChange={(event) => update('promiseNote', event.target.value)}
          className="mt-1 w-full py-2 px-3 rounded-xl border border-blush-200 text-xs font-alexandria resize-y"
        />
      </label>

      {error && <p className="text-xs font-alexandria font-bold text-rose-600">{error}</p>}

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={onPreview}
          className="py-2 rounded-xl bg-white border border-blush-200 text-[11px] font-alexandria font-bold text-blush-600 flex items-center justify-center gap-1"
        >
          <Eye size={13} /> معاينة
        </button>
        <button
          type="submit"
          className="py-2 rounded-xl bg-gradient-to-r from-blush-500 to-blush-400 text-[11px] font-alexandria font-bold text-white"
        >
          {saveLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="py-2 rounded-xl bg-white border border-blush-200 text-[11px] font-alexandria font-bold text-rose-charcoal/70"
        >
          إلغاء
        </button>
      </div>
    </form>
  );
}

export default function AdminPanel({
  state,
  nodes: resolvedNodes,
  messages,
  onSaveState,
  onAddMessage,
  onDeleteMessage,
  onPreviewDateChange,
  previewDate,
  onExit,
  routineRows,
  routineError,
  fastedDaysCount,
  onSaveFastedDaysCount,
  quickMoodEntries,
  quickMoodError,
}) {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [tab, setTab]           = useState('messages');
  const [savedNotice, setSavedNotice] = useState('');
  const [editingNodeId, setEditingNodeId] = useState(null);
  const [nodeDraft, setNodeDraft] = useState(null);
  const [addingNode, setAddingNode] = useState(false);
  const [previewNode, setPreviewNode] = useState(null);
  const [nodeFormError, setNodeFormError] = useState('');
  const [fastedDaysInput, setFastedDaysInput] = useState(String(fastedDaysCount));
  const [fastedDaysError, setFastedDaysError] = useState('');

  // Compose message form
  const [title, setTitle]           = useState('');
  const [body, setBody]             = useState('');
  const [mood, setMood]             = useState(MOOD_PRESETS[0]);
  const [isScheduled, setScheduled] = useState(false);
  const [unlockDate, setUnlockDate] = useState('');
  const routineToday = getLocalDate();
  const currentRoutineStreak = getCurrentRoutineStreak(routineRows, routineToday);
  const routineRowsByDate = new Map(routineRows.map((row) => [row.date, row]));

  useEffect(() => {
    setFastedDaysInput(String(fastedDaysCount));
  }, [fastedDaysCount]);

  const handleSaveFastedDays = async (event) => {
    event.preventDefault();
    const count = Number(fastedDaysInput);
    if (!Number.isSafeInteger(count) || count < 0) {
      setFastedDaysError('اكتبي عدد أيام صحيح.');
      return;
    }
    try {
      await onSaveFastedDaysCount(count);
      setFastedDaysError('');
      flash('تم حفظ عدد أيام الصيام ✅');
    } catch {
      setFastedDaysError('تعذر حفظ عدد الأيام. حاولي مرة تانية.');
    }
  };

  const mapNodes = resolvedNodes?.length
    ? resolvedNodes
    : [...MAP_NODES, ...(state.customNodes || [])];

  const flash = (text) => {
    setSavedNotice(text);
    setTimeout(() => setSavedNotice(''), 2500);
  };

  const handlePinSubmit = (e) => {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      setUnlocked(true);
      setPinError(false);
    } else {
      setPinError(true);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;

    const nowIso = new Date().toISOString();
    const targetUnlock =
      isScheduled && unlockDate ? `${unlockDate}T09:00:00` : nowIso;

    const newMsg = {
      id: `msg-${Date.now()}`,
      title: title.trim(),
      body: body.trim(),
      mood,
      unlockAt: targetUnlock,
      createdAt: nowIso,
      isScheduled: Boolean(isScheduled && unlockDate),
      sender: 'army',
      replyTo: null,
    };

    await onAddMessage(newMsg);
    setTitle('');
    setBody('');
    setScheduled(false);
    setUnlockDate('');
    flash(isScheduled ? 'تمت جدولة الرسالة بنجاح ⏳' : 'تم إرسال الرسالة فوراً 💌');
  };

  const handleGlobalOutfitChange = async (outfitId) => {
    const nextState = {
      ...state,
      outfitOverride: outfitId === 'auto' ? null : outfitId,
    };
    await onSaveState(nextState);
    flash(outfitId === 'auto' ? 'تم تفعيل تغيير الزي التلقائي ✨' : `تم تغيير الزي إلى: ${OUTFIT_LABELS[outfitId]}`);
  };

  const updateNodeOverride = async (nodeId, patch) => {
    const prevOv = state.nodeOverrides?.[nodeId] || {};
    const merged = { ...prevOv, ...patch };
    // Remove undefined keys cleanly
    Object.keys(merged).forEach((k) => {
      if (merged[k] === undefined || merged[k] === '') delete merged[k];
    });

    const nextOverrides = { ...state.nodeOverrides };
    if (Object.keys(merged).length === 0) {
      delete nextOverrides[nodeId];
    } else {
      nextOverrides[nodeId] = merged;
    }

    await onSaveState({
      ...state,
      nodeOverrides: nextOverrides,
    });
    flash('تم تحديث المرحلة ✅');
  };

  const resetNodeOverride = async (nodeId) => {
    const nextOverrides = { ...state.nodeOverrides };
    delete nextOverrides[nodeId];
    await onSaveState({
      ...state,
      nodeOverrides: nextOverrides,
    });
    flash('تمت إعادة ضبط المرحلة للوضع الافتراضي ↺');
  };

  const beginAddNode = () => {
    const today = getLocalDate();
    setEditingNodeId(null);
    setAddingNode(true);
    setNodeFormError('');
    setNodeDraft(makeNodeDraft({
      chapterId: 'chapter-2',
      type: 'milestone',
      startDate: today,
      endDate: today,
      outfit: 'army',
      stickerKey: 'obs-celebration',
    }));
  };

  const beginEditNode = (node) => {
    setAddingNode(false);
    setEditingNodeId(node.id);
    setNodeFormError('');
    const draft = makeNodeDraft(
      node,
      state.nodeOverrides?.[node.id]?.statusOverride || 'auto'
    );
    draft.dateLabel =
      state.nodeOverrides?.[node.id]?.dateLabel ||
      (node.isCustom
        ? state.customNodes?.find((customNode) => customNode.id === node.id)?.dateLabel || ''
        : '');
    setNodeDraft(draft);
  };

  const previewDraftNode = () => {
    if (!nodeDraft) return;
    setPreviewNode({
      ...nodeDraft,
      id: editingNodeId || 'node-preview',
      dateLabel: nodeDraft.dateLabel || formatNodeDate(nodeDraft.startDate),
      status: nodeDraft.statusOverride === 'completed' ? 'completed' : 'active',
    });
  };

  const saveNodeDraft = async () => {
    if (!nodeDraft?.title.trim()) {
      setNodeFormError('اكتب اسم المحطة أولاً.');
      return;
    }
    if (!nodeDraft.startDate || !nodeDraft.endDate || nodeDraft.endDate < nodeDraft.startDate) {
      setNodeFormError('راجع تاريخ البداية والنهاية.');
      return;
    }

    const id = editingNodeId || `custom-${Date.now()}`;
    const nodeData = {
      id,
      title: nodeDraft.title.trim(),
      chapterId: nodeDraft.chapterId,
      type: nodeDraft.type,
      startDate: nodeDraft.startDate,
      endDate: nodeDraft.endDate,
      dateLabel: nodeDraft.dateLabel.trim(),
      outfit: nodeDraft.outfit,
      stickerKey: nodeDraft.stickerKey,
      characterStickerKey: nodeDraft.characterStickerKey || undefined,
      description: nodeDraft.description.trim(),
      promiseNote: nodeDraft.promiseNote.trim(),
    };
    const statusOverride =
      nodeDraft.statusOverride === 'auto' ? undefined : nodeDraft.statusOverride;
    const existingNode = mapNodes.find((node) => node.id === editingNodeId);

    if (addingNode || existingNode?.isCustom) {
      const customNodes = state.customNodes || [];
      const nextCustomNodes = addingNode
        ? [...customNodes, nodeData]
        : customNodes.map((node) => (node.id === id ? nodeData : node));
      const nodeOverrides = { ...state.nodeOverrides };
      const override = { ...(nodeOverrides[id] || {}), statusOverride };
      Object.keys(override).forEach((key) => {
        if (override[key] === undefined || override[key] === '') delete override[key];
      });
      if (Object.keys(override).length) nodeOverrides[id] = override;
      else delete nodeOverrides[id];

      await onSaveState({ ...state, customNodes: nextCustomNodes, nodeOverrides });
    } else {
      await updateNodeOverride(id, {
        title: nodeData.title,
        chapterId: nodeData.chapterId,
        type: nodeData.type,
        startDate: nodeData.startDate,
        endDate: nodeData.endDate,
        dateLabel: nodeData.dateLabel || undefined,
        outfitOverride: nodeData.outfit,
        stickerKey: nodeData.stickerKey,
        characterStickerKey: nodeData.characterStickerKey || null,
        description: nodeData.description,
        promiseNote: nodeData.promiseNote,
        statusOverride,
      });
    }

    setAddingNode(false);
    setEditingNodeId(null);
    setNodeDraft(null);
    setNodeFormError('');
    setPreviewNode(null);
    flash(addingNode ? 'تمت إضافة المحطة ✅' : 'تم حفظ تعديلات المحطة ✅');
  };

  const deleteCustomNode = async (nodeId) => {
    if (!window.confirm('هل تريد حذف هذه المحطة من الرحلة؟')) return;
    const nodeOverrides = { ...state.nodeOverrides };
    delete nodeOverrides[nodeId];
    await onSaveState({
      ...state,
      customNodes: (state.customNodes || []).filter((node) => node.id !== nodeId),
      nodeOverrides,
    });
    flash('تم حذف المحطة.');
  };

  const updateChapterOverride = async (chapterId, patch) => {
    const prevOv = state.chapterOverrides?.[chapterId] || {};
    const merged = { ...prevOv, ...patch };
    Object.keys(merged).forEach((k) => {
      if (merged[k] === undefined || merged[k] === '') delete merged[k];
    });

    await onSaveState({
      ...state,
      chapterOverrides: {
        ...state.chapterOverrides,
        [chapterId]: merged,
      },
    });
    flash('تم تحديث الفصل ✅');
  };

  if (!unlocked) {
    return (
      <div className="stage-enter w-full pb-12">
        <button
          onClick={onExit}
          className="mb-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/80 border border-blush-200 text-xs font-alexandria font-semibold text-rose-charcoal"
        >
          <ArrowRight size={14} />
          <span>الرجوع للموقع</span>
        </button>

        <div className="bg-white/95 backdrop-blur-xl rounded-4xl border-2 border-blush-200 shadow-card-glow p-6 text-center">
          <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-blush-100 border border-blush-200 flex items-center justify-center text-blush-600">
            <Lock size={26} />
          </div>
          <h1 className="font-marhey font-bold text-xl text-rose-charcoal">
            لوحة التحكم السرية 🛡️
          </h1>
          <p className="text-xs font-alexandria text-rose-charcoal/60 mt-1 mb-5">
            أدخل الـ PIN لإدارة الخريطة، الزي، وإرسال رسائل من الجيش
          </p>

          <form onSubmit={handlePinSubmit} className="space-y-3 max-w-xs mx-auto">
            <input
              type="password"
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                setPinError(false);
              }}
              placeholder="أدخل رمز PIN"
              className="w-full text-center tracking-[0.4em] font-alexandria font-bold text-lg py-3 px-4 rounded-2xl border-2 border-blush-200 focus:border-blush-500 outline-none bg-blush-50/40"
            />
            {pinError && (
              <p className="text-xs font-alexandria font-bold text-rose-500">
                الرمز غير صحيح ❌
              </p>
            )}
            <button
              type="submit"
              className="w-full py-3 rounded-2xl font-alexandria font-bold text-sm text-white bg-gradient-to-r from-blush-500 to-blush-400 shadow-blush-sm"
            >
              دخول 🔓
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="stage-enter w-full pb-20 space-y-4">
      {/* Top Bar */}
      <div className="flex items-center justify-between bg-white/95 rounded-3xl border border-blush-200 px-4 py-3 shadow-sm">
        <div>
          <h1 className="font-marhey font-bold text-base text-rose-charcoal">
            لوحة تحكم القائد 🎖️🎀
          </h1>
          <p className="text-[10px] font-alexandria flex items-center gap-1 mt-0.5">
            {isCloudConfigured ? (
              <span className="text-emerald-600 flex items-center gap-1 font-bold">
                <Cloud size={11} /> متصل بالسحابة (Supabase)
              </span>
            ) : (
              <span className="text-amber-600 flex items-center gap-1 font-semibold">
                <CloudOff size={11} /> وضع محلي (بانتظار ربط Supabase)
              </span>
            )}
          </p>
        </div>
        <button
          onClick={onExit}
          className="px-3.5 py-1.5 rounded-full bg-blush-50 border border-blush-200 text-xs font-alexandria font-bold text-blush-600"
        >
          خروج
        </button>
      </div>

      <section className="rounded-3xl border border-blush-200 bg-white/95 p-4 shadow-sm">
        <h2 className="font-marhey text-sm font-bold text-rose-charcoal">
          ملخص المود آخر 7 أيام
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {countQuickMoods(quickMoodEntries).map((mood) => (
            <div
              key={mood.key}
              className="flex items-center justify-between gap-2 rounded-2xl bg-blush-50/70 px-3 py-2"
            >
              <span className="text-[10px] font-alexandria font-semibold text-rose-charcoal/75">
                {mood.label}
              </span>
              <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-alexandria font-bold text-blush-700">
                {mood.count}
              </span>
            </div>
          ))}
        </div>
        <h3 className="mt-4 text-[11px] font-alexandria font-bold text-rose-charcoal/75">
          أحدث الاختيارات
        </h3>
        {quickMoodEntries.length ? (
          <div className="mt-2 space-y-1.5">
            {quickMoodEntries.slice(0, 5).map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-blush-100 px-3 py-2"
              >
                <span className="text-[10px] font-alexandria text-rose-charcoal/80">
                  {entry.mood_label}
                </span>
                <time
                  dateTime={entry.created_at}
                  className="shrink-0 text-[9px] font-alexandria text-rose-charcoal/55"
                >
                  {new Date(entry.created_at).toLocaleString('ar-EG', {
                    day: 'numeric',
                    month: 'short',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </time>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-[10px] font-alexandria text-rose-charcoal/55">
            {quickMoodError || 'لسه مفيش مودات مسجلة في الفترة دي.'}
          </p>
        )}
        {quickMoodError && quickMoodEntries.length > 0 && (
          <p role="alert" className="mt-2 text-[10px] font-alexandria text-rose-charcoal/60">
            {quickMoodError}
          </p>
        )}
      </section>

      <section className="rounded-3xl border border-blush-200 bg-white/95 p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-marhey text-sm font-bold text-rose-charcoal">روتيننا اليومي</h2>
          <span className="flex items-center gap-1 rounded-full bg-blush-50 px-2.5 py-1 text-[10px] font-alexandria font-bold text-blush-700">
            <Flame size={12} />
            {currentRoutineStreak} يوم متواصل
          </span>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {getLastSevenRoutineDays(routineToday).map((date) => {
            const complete = isRoutineComplete(routineRowsByDate.get(date));
            const weekday = new Date(`${date}T12:00:00`).toLocaleDateString('ar-EG', {
              weekday: 'short',
            });
            return (
              <div key={date} className="flex flex-col items-center gap-1 rounded-xl bg-blush-50/70 px-1 py-2">
                <span className="text-[9px] font-alexandria text-rose-charcoal/65">{weekday}</span>
                {complete ? (
                  <CheckCircle2 size={15} className="text-blush-500" aria-label="مكتمل" />
                ) : (
                  <Circle size={15} className="text-blush-200" aria-label="غير مكتمل" />
                )}
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-[10px] font-alexandria text-rose-charcoal/65">
          إجمالي أيام الصيام التي سجلتيها
        </p>
        <form onSubmit={handleSaveFastedDays} className="mt-1.5 flex gap-2">
          <input
            required
            type="number"
            min="0"
            step="1"
            value={fastedDaysInput}
            onChange={(event) => setFastedDaysInput(event.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-blush-200 bg-blush-50/40 px-3 py-2 text-xs font-alexandria"
            aria-label="إجمالي أيام الصيام"
          />
          <button
            type="submit"
            className="rounded-xl bg-gradient-to-r from-blush-500 to-blush-400 px-4 py-2 text-[11px] font-alexandria font-bold text-white"
          >
            حفظ العدد
          </button>
        </form>
        {(fastedDaysError || routineError) && (
          <p role="alert" className="mt-2 text-[10px] font-alexandria text-rose-charcoal/70">
            {fastedDaysError || routineError}
          </p>
        )}
      </section>

      {savedNotice && (
        <div className="bg-emerald-500 text-white px-4 py-2.5 rounded-2xl text-xs font-alexandria font-bold flex items-center gap-2 shadow-sm">
          <CheckCircle2 size={15} />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* Time-Travel Simulator (Local Preview Only) */}
      <div className="bg-white/95 rounded-3xl border border-blush-200 p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-alexandria font-bold text-rose-charcoal flex items-center gap-1.5">
            <Clock size={14} className="text-blush-500" />
            <span>معاينة التاريخ (تجربة شكل الخريطة في المستقبل)</span>
          </span>
          {previewDate && (
            <button
              onClick={() => onPreviewDateChange(null)}
              className="text-[10px] font-alexandria font-bold text-blush-600 flex items-center gap-1 bg-blush-50 px-2 py-0.5 rounded-full"
            >
              <RotateCcw size={10} /> رجوع لليوم
            </button>
          )}
        </div>
        <input
          type="date"
          value={previewDate || ''}
          onChange={(e) => onPreviewDateChange(e.target.value || null)}
          className="w-full py-2 px-3 rounded-xl border border-blush-200 text-xs font-alexandria bg-blush-50/40"
        />
      </div>

      {/* 4 Clean Tabs */}
      <div className="grid grid-cols-4 gap-1.5 bg-white/85 p-1.5 rounded-2xl border border-blush-200">
        {[
          { id: 'messages', label: 'الرسائل', icon: Send },
          { id: 'outfit',   label: 'الزي',    icon: Shirt },
          { id: 'map',      label: 'المراحل', icon: MapPin },
          { id: 'chapters', label: 'الفصول',  icon: BookOpen },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`py-2 rounded-xl text-[11px] font-alexandria font-bold flex items-center justify-center gap-1 transition-all ${
                active
                  ? 'bg-gradient-to-r from-blush-500 to-blush-400 text-white shadow-sm'
                  : 'text-rose-charcoal/65 hover:bg-blush-50'
              }`}
            >
              <Icon size={13} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── TAB 1: MESSAGES ── */}
      {tab === 'messages' && (
        <div className="space-y-4">
          <form
            onSubmit={handleSendMessage}
            className="bg-white/95 rounded-3xl border border-blush-200 p-4 space-y-3"
          >
            <h2 className="font-marhey font-bold text-sm text-rose-charcoal">
              كتابة رسالة جديدة ليها 💌
            </h2>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="عنوان الرسالة (مثلاً: وحشتيني من الكتيبة 🎖️)"
              className="w-full py-2.5 px-3.5 rounded-xl border border-blush-200 text-xs font-alexandria outline-none focus:border-blush-500"
              required
            />

            <div className="flex flex-wrap gap-1.5">
              {MOOD_PRESETS.map((m) => (
                <button
                  type="button"
                  key={m}
                  onClick={() => setMood(m)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-alexandria font-semibold border ${
                    mood === m
                      ? 'bg-blush-500 text-white border-blush-500'
                      : 'bg-blush-50 text-rose-charcoal/70 border-blush-200'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <textarea
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="اكتب رسالتك من القلب هنا..."
              className="w-full py-2.5 px-3.5 rounded-xl border border-blush-200 text-xs font-alexandria outline-none focus:border-blush-500 resize-none"
              required
            />

            <label className="flex items-center gap-2 text-xs font-alexandria text-rose-charcoal cursor-pointer">
              <input
                type="checkbox"
                checked={isScheduled}
                onChange={(e) => setScheduled(e.target.checked)}
                className="accent-blush-500"
              />
              <span>جدولة الرسالة لتُفتح في تاريخ مستقبلي ⏳</span>
            </label>

            {isScheduled && (
              <input
                type="date"
                value={unlockDate}
                onChange={(e) => setUnlockDate(e.target.value)}
                className="w-full py-2 px-3 rounded-xl border border-blush-200 text-xs font-alexandria"
                required
              />
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-blush-500 to-blush-400 text-white font-alexandria font-bold text-xs flex items-center justify-center gap-2 shadow-blush-sm"
            >
              <Send size={14} />
              <span>{isScheduled ? 'حفظ وجدولة الرسالة' : 'إرسال الرسالة فوراً'}</span>
            </button>
          </form>

          <div className="bg-white/95 rounded-3xl border border-blush-200 p-4 space-y-2.5">
            <h3 className="font-alexandria font-bold text-xs text-rose-charcoal/75">
              الرسائل الحالية ({messages.length})
            </h3>
            {messages.map((m) => (
              <div
                key={m.id}
                className="flex items-start justify-between gap-2 p-2.5 rounded-2xl bg-blush-50/70 border border-blush-100"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-alexandria font-bold ${
                      m.sender === 'her'
                        ? 'bg-violet-100 text-violet-700'
                        : 'bg-blush-100 text-blush-700'
                    }`}>
                      {m.sender === 'her' ? 'رد منها 💕' : 'رسالة منك 💌'}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full border text-[9px] font-alexandria font-bold ${
                      m.isRead
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-slate-100 text-slate-700 border-slate-200'
                    }`}>
                      {m.isRead ? 'اتقرت ✅' : 'لسه'}
                    </span>
                  </div>
                  <p className="text-xs font-alexandria font-bold text-rose-charcoal">
                    {m.sender === 'her' ? 'ردها:' : m.title}
                  </p>
                  {m.sender === 'her' && (
                    <p className="mt-1 text-xs font-alexandria font-medium text-rose-charcoal/85 whitespace-pre-line leading-relaxed">
                      {m.body}
                    </p>
                  )}
                  <p className="text-[10px] sm:text-[11px] font-alexandria font-semibold text-rose-charcoal/70" dir="ltr">
                    فتح: {m.unlockAt?.slice(0, 10)} • {m.mood}
                  </p>
                  {m.isRead && m.readAt && (
                    <p className="mt-1 text-[9px] font-alexandria font-semibold text-emerald-800">
                      وقت القراءة:{' '}
                      <time dateTime={m.readAt} dir="ltr">
                        {formatReadDateTime(m.readAt)}
                      </time>
                    </p>
                  )}
                </div>
                <button
                  onClick={() => onDeleteMessage(m.id)}
                  className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 shrink-0"
                  title="حذف"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── TAB 2: OUTFIT SELECTOR ── */}
      {tab === 'outfit' && (
        <div className="bg-white/95 rounded-3xl border border-blush-200 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-marhey font-bold text-base text-rose-charcoal">
                تغيير الزي بتاعك 👕🎖️
              </h2>
              <p className="text-[11px] font-alexandria text-rose-charcoal/60">
                اختار مظهر شخصيتك على الخريطة والفصول، أو سيبه يتغيّر تلقائي مع المرحلة.
              </p>
            </div>
          </div>

          {/* Auto mode option */}
          <button
            type="button"
            onClick={() => handleGlobalOutfitChange('auto')}
            className={`w-full p-3 rounded-2xl border-2 flex items-center justify-between transition-all ${
              !state.outfitOverride
                ? 'bg-gradient-to-r from-blush-50 to-white border-blush-500 shadow-sm'
                : 'bg-blush-50/40 border-blush-100 hover:border-blush-200'
            }`}
          >
            <div className="flex items-center gap-2.5 text-right">
              <div className="w-9 h-9 rounded-xl bg-blush-100 text-blush-600 flex items-center justify-center">
                <Sparkles size={16} />
              </div>
              <div>
                <p className="text-xs font-alexandria font-bold text-rose-charcoal">
                  تلقائي حسب المرحلة الحالية
                </p>
                <p className="text-[10px] font-alexandria text-rose-charcoal/55">
                  يتغيّر لوحده بين كاجوال ← جيش ← شغل ← بدلة عريس
                </p>
              </div>
            </div>
            {!state.outfitOverride && (
              <span className="px-2.5 py-0.5 rounded-full bg-blush-500 text-white text-[10px] font-alexandria font-bold">
                مفعّل
              </span>
            )}
          </button>

          {/* 4 Visual Outfit Sprites */}
          <div className="grid grid-cols-2 gap-3">
            {OUTFIT_CHOICES.map((o) => {
              const active = state.outfitOverride === o.id;
              return (
                <button
                  type="button"
                  key={o.id}
                  onClick={() => handleGlobalOutfitChange(o.id)}
                  className={`p-3 rounded-3xl border-2 flex flex-col items-center text-center transition-all ${
                    active
                      ? 'bg-gradient-to-b from-blush-50 to-white border-blush-500 shadow-blush-sm'
                      : 'bg-white border-blush-100 hover:border-blush-300'
                  }`}
                >
                  <div className="w-16 h-24 rounded-2xl bg-blush-50/70 flex items-center justify-center p-1 mb-2">
                    <img
                      src={OUTFIT_SPRITES[o.id]}
                      alt={o.label}
                      className="h-full w-auto object-contain"
                    />
                  </div>
                  <p className="font-marhey font-bold text-sm text-rose-charcoal">
                    {o.label}
                  </p>
                  <p className="text-[10px] font-alexandria text-rose-charcoal/55">
                    {o.sub}
                  </p>
                  {active && (
                    <span className="mt-2 px-2.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-alexandria font-bold">
                      مختار الآن ✓
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── TAB 3: STAGES & DATES CONTROL ── */}
      {tab === 'map' && (
        <div className="space-y-3">
          <div className="bg-white/95 rounded-3xl border border-blush-200 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-marhey font-bold text-sm text-rose-charcoal">محطات الرحلة</h2>
                <p className="text-[10px] font-alexandria text-rose-charcoal/60 mt-1">
                  مرور التاريخ يحرّك الشخصية، لكن إنجاز المحطة يحتاج تأكيدك.
                </p>
              </div>
              <button
                type="button"
                onClick={beginAddNode}
                className="shrink-0 px-3 py-2 rounded-xl bg-gradient-to-r from-blush-500 to-blush-400 text-white text-[11px] font-alexandria font-bold flex items-center gap-1"
              >
                <Plus size={14} /> إضافة محطة
              </button>
            </div>
            {addingNode && nodeDraft && (
              <NodeEditorForm
                draft={nodeDraft}
                onChange={setNodeDraft}
                onPreview={previewDraftNode}
                onSave={saveNodeDraft}
                onCancel={() => {
                  setAddingNode(false);
                  setNodeDraft(null);
                  setNodeFormError('');
                }}
                error={nodeFormError}
                saveLabel="إضافة"
              />
            )}
          </div>

          {mapNodes.map((node) => {
            const ov = state.nodeOverrides?.[node.id] || {};
            const hasOv = Object.keys(ov).length > 0;
            const isEditing = editingNodeId === node.id;
            const statusLabel = {
              completed: 'تم التأكيد ✅',
              active: 'جارية',
              overdue: 'عدّى موعدها — بانتظار التأكيد',
              upcoming: 'قادمة',
            }[node.status];
            return (
              <div
                key={node.id}
                className="bg-white/95 rounded-3xl border border-blush-200 p-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={STICKERS[node.stickerKey]}
                      alt=""
                      className="w-12 h-12 object-contain rounded-xl bg-blush-50 border border-blush-100"
                    />
                    <div className="min-w-0">
                      <h3 className="font-marhey font-bold text-sm text-rose-charcoal truncate">
                        {node.title}
                      </h3>
                      <p className={`text-[10px] font-alexandria mt-0.5 ${
                        node.status === 'overdue' ? 'text-amber-700 font-bold' : 'text-rose-charcoal/55'
                      }`}>
                        {statusLabel} · {node.dateLabel}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {hasOv && !node.isCustom && (
                      <button
                        type="button"
                        onClick={() => resetNodeOverride(node.id)}
                        className="text-[10px] font-alexandria font-semibold text-blush-600 bg-blush-50 px-2.5 py-1.5 rounded-xl flex items-center gap-1 hover:bg-blush-100"
                        title="رجوع للافتراضي"
                      >
                        <RotateCcw size={12} /> افتراضي
                      </button>
                    )}
                    {node.isCustom && (
                      <button
                        type="button"
                        onClick={() => deleteCustomNode(node.id)}
                        className="p-2 rounded-xl text-rose-500 hover:bg-rose-50"
                        title="حذف المحطة"
                        aria-label={`حذف ${node.title}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => (isEditing ? setEditingNodeId(null) : beginEditNode(node))}
                      className="px-3 py-1.5 rounded-xl border border-blush-200 bg-blush-50 text-[10px] font-alexandria font-bold text-blush-700 flex items-center gap-1"
                    >
                      <Pencil size={12} /> {isEditing ? 'إغلاق' : 'تعديل'}
                    </button>
                  </div>
                </div>

                {isEditing && nodeDraft && (
                  <NodeEditorForm
                    draft={nodeDraft}
                    onChange={setNodeDraft}
                    onPreview={previewDraftNode}
                    onSave={saveNodeDraft}
                    onCancel={() => {
                      setEditingNodeId(null);
                      setNodeDraft(null);
                      setNodeFormError('');
                    }}
                    error={nodeFormError}
                    saveLabel="حفظ"
                  />
                )}
              </div>
            );
          })}
          <MilestoneModal node={previewNode} onClose={() => setPreviewNode(null)} />
        </div>
      )}

      {/* ── TAB 4: CHAPTERS ── */}
      {tab === 'chapters' && (
        <div className="space-y-3">
          {CHAPTERS.map((ch) => {
            const ov = state.chapterOverrides?.[ch.id] || {};
            const mode =
              ov.forceUnlock === true
                ? 'unlocked'
                : ov.forceUnlock === false
                ? 'locked'
                : 'auto';

            return (
              <div
                key={ch.id}
                className="bg-white/95 rounded-3xl border border-blush-200 p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-marhey font-bold text-sm text-rose-charcoal">
                      {ch.title}
                    </h3>
                    <p className="text-[10px] font-alexandria text-rose-charcoal/55">
                      الفتح التلقائي: {ov.unlockDate || ch.unlockDate}
                    </p>
                  </div>

                  <select
                    value={mode}
                    onChange={(e) => {
                      const v = e.target.value;
                      updateChapterOverride(ch.id, {
                        forceUnlock: v === 'auto' ? undefined : v === 'unlocked',
                      });
                    }}
                    className="text-[11px] font-alexandria font-bold py-1.5 px-2.5 rounded-xl border border-blush-200 bg-blush-50"
                  >
                    <option value="auto">تلقائي</option>
                    <option value="unlocked">مفتوح 🔓</option>
                    <option value="locked">مقفول 🔒</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-alexandria text-rose-charcoal/60 block mb-0.5">
                    تاريخ فتح الفصل
                  </label>
                  <input
                    type="date"
                    value={ov.unlockDate || ch.unlockDate}
                    onChange={(e) =>
                      updateChapterOverride(ch.id, { unlockDate: e.target.value })
                    }
                    className="w-full py-1.5 px-2.5 rounded-xl border border-blush-200 text-[11px] font-alexandria"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
