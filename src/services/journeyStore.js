/**
 * journeyStore.js
 * Combines:
 *  1) Calendar-driven map movement with manually confirmed milestones
 *  2) Custom stages, overrides & live messages from Supabase (with localStorage fallback)
 *  3) Journey progress and outfit resolution
 */

import { CHAPTERS, MAP_NODES, DEFAULT_MESSAGES } from '../data/journeyConfig.js';
import { resolveTimeline } from './journeyProgress.js';
import {
  isCloudConfigured,
  fetchCloudState,
  upsertCloudState,
  fetchCloudMessages,
  upsertCloudMessage,
  updateCloudMessageRead,
  deleteCloudMessage,
} from './supabaseClient.js';

const STATE_KEY    = 'masar_journey_state_v1';
const MESSAGES_KEY = 'masar_army_messages_v1';
const READ_KEY     = 'masar_read_message_ids_v1';
const DELETED_MESSAGES_KEY = 'masar_deleted_message_ids_v1';
const CONTENT_CACHE_RESET_KEY = 'masar_content_cache_reset_v1';
const CONTENT_CACHE_RESET_VERSION = '2026-12-27';
const CONTENT_CACHE_KEYS = [
  MESSAGES_KEY,
  READ_KEY,
  DELETED_MESSAGES_KEY,
  'masar_daily_routine_v1',
  'masar_quick_moods_v1',
];

export function resetLocalContentCachesOnce() {
  if (typeof localStorage === 'undefined') return;

  try {
    if (localStorage.getItem(CONTENT_CACHE_RESET_KEY) === CONTENT_CACHE_RESET_VERSION) return;
    CONTENT_CACHE_KEYS.forEach((key) => localStorage.removeItem(key));
    localStorage.setItem(CONTENT_CACHE_RESET_KEY, CONTENT_CACHE_RESET_VERSION);
  } catch (error) {
    console.error('تعذر مسح بيانات المحتوى المحلية القديمة.', error);
  }
}

resetLocalContentCachesOnce();

export const DEFAULT_JOURNEY_STATE = {
  fastedDaysCount: 0,
  outfitOverride: null,
  nodeOverrides: {},
  customNodes: [],
  chapterOverrides: {},
  previewDateOverride: null,
};

export function loadLocalState() {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return { ...DEFAULT_JOURNEY_STATE };
    return { ...DEFAULT_JOURNEY_STATE, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_JOURNEY_STATE };
  }
}

export function saveLocalState(nextState) {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(nextState));
  } catch {
    // ignore storage quota issues
  }
}

export function loadLocalMessages() {
  try {
    const raw = localStorage.getItem(MESSAGES_KEY);
    if (!raw) return [...DEFAULT_MESSAGES];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...DEFAULT_MESSAGES];
  } catch {
    return [...DEFAULT_MESSAGES];
  }
}

export function saveLocalMessages(msgs) {
  try {
    localStorage.setItem(MESSAGES_KEY, JSON.stringify(msgs));
  } catch {
    // ignore
  }
}

export function loadReadMessageIds() {
  try {
    const raw = localStorage.getItem(READ_KEY);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
}

export function markMessageRead(id) {
  const set = loadReadMessageIds();
  set.add(id);
  try {
    localStorage.setItem(READ_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // ignore
  }
  return set;
}

export function loadDeletedMessageIds() {
  try {
    const raw = localStorage.getItem(DELETED_MESSAGES_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function saveDeletedMessageIds(ids) {
  try {
    localStorage.setItem(DELETED_MESSAGES_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // ignore
  }
}

export async function syncJourneyFromCloud() {
  if (!isCloudConfigured) {
    return {
      state: loadLocalState(),
      messages: loadLocalMessages(),
      cloudSynced: false,
    };
  }

  const [cloudState, cloudMsgs] = await Promise.all([
    fetchCloudState(),
    fetchCloudMessages(),
  ]);

  let state = loadLocalState();
  if (cloudState) {
    state = { ...DEFAULT_JOURNEY_STATE, ...cloudState };
    saveLocalState(state);
  }

  const deletedIds = loadDeletedMessageIds();
  if (deletedIds.size > 0) {
    const deletionResults = await Promise.all(
      Array.from(deletedIds).map((id) => deleteCloudMessage(id))
    );
    Array.from(deletedIds).forEach((id, index) => {
      if (deletionResults[index]) deletedIds.delete(id);
    });
    saveDeletedMessageIds(deletedIds);
  }

  let messages = loadLocalMessages();
  if (cloudMsgs) {
    const visibleCloudMessages = cloudMsgs.filter((msg) => !deletedIds.has(msg.id));
    const localReplies = loadLocalMessages().filter(
      (msg) => msg.sender === 'her' && !deletedIds.has(msg.id)
    );
    const cloudIds = new Set(visibleCloudMessages.map((msg) => msg.id));
    const missingReplies = localReplies.filter((msg) => !cloudIds.has(msg.id));

    if (missingReplies.length > 0) {
      await Promise.all(missingReplies.map((msg) => upsertCloudMessage(msg)));
    }

    messages = [
      ...visibleCloudMessages,
      ...missingReplies.filter(
        (msg) => !visibleCloudMessages.some((cloudMsg) => cloudMsg.id === msg.id)
      ),
    ];
    saveLocalMessages(messages);
  }

  return { state, messages, cloudSynced: Boolean(cloudState || cloudMsgs) };
}

export async function persistJourneyState(nextState) {
  saveLocalState(nextState);
  await upsertCloudState(nextState);
}

export async function persistMessage(msg, allMessages) {
  saveLocalMessages(allMessages);
  return upsertCloudMessage(msg);
}

export async function persistMessageRead(id, readAt, allMessages) {
  if (isCloudConfigured) {
    const updated = await updateCloudMessageRead(id, readAt);
    if (!updated) throw new Error('تعذر تسجيل قراءة الرسالة في Supabase.');
  }

  const updatedMessages = allMessages.map((message) =>
    message.id === id ? { ...message, isRead: true, readAt } : message
  );
  saveLocalMessages(updatedMessages);
  return updatedMessages;
}

export async function removeMessage(id, remainingMessages) {
  saveLocalMessages(remainingMessages);
  const deletedIds = loadDeletedMessageIds();
  deletedIds.add(id);
  saveDeletedMessageIds(deletedIds);
  await deleteCloudMessage(id);
}

/* ── Autonomous Time Engine ─────────────────────────────────── */

function parseDateMs(iso, endOfDay = false) {
  if (!iso) return 0;
  const suffix = iso.includes('T') ? '' : endOfDay ? 'T23:59:59' : 'T00:00:00';
  return new Date(`${iso}${suffix}`).getTime();
}

function formatArabicMonthYear(iso) {
  if (!iso) return '';
  try {
    return new Date(`${iso}T12:00:00`).toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'long',
    });
  } catch {
    return iso;
  }
}

export function getEffectiveNow(state) {
  if (state?.previewDateOverride) {
    const t = new Date(state.previewDateOverride).getTime();
    if (!Number.isNaN(t)) return t;
  }
  return Date.now();
}

/**
 * Resolves all chapters with unlock state based on effective date + admin overrides.
 */
export function resolveChapters(state) {
  const nowMs = getEffectiveNow(state);
  return CHAPTERS.map((ch) => {
    const ov = state?.chapterOverrides?.[ch.id] || {};
    const unlockDate = ov.unlockDate || ch.unlockDate;
    const isDateReached = nowMs >= parseDateMs(unlockDate);
    const isUnlocked = ov.forceUnlock === true || (ov.forceUnlock !== false && isDateReached);

    return {
      ...ch,
      unlockDate,
      isUnlocked,
    };
  });
}

/**
 * Resolves every map node with calendar status, manual completion, custom stages,
 * current hero outfit, and separate time/completion progress.
 */
export function resolveJourneyMap(state) {
  const nowMs = getEffectiveNow(state);

  const timeline = resolveTimeline(
    MAP_NODES,
    Array.isArray(state?.customNodes)
      ? state.customNodes.map((node) => ({ ...node, isCustom: true }))
      : [],
    state?.nodeOverrides || {},
    nowMs
  );
  const resolvedNodes = timeline.nodes.map((node) => ({
    ...node,
    dateLabel:
      state?.nodeOverrides?.[node.id]?.dateLabel ||
      (state?.nodeOverrides?.[node.id]?.startDate || !node.dateLabel
        ? formatArabicMonthYear(node.startDate)
        : node.dateLabel),
  }));
  const activeIndex = timeline.timelineIndex;
  const currentNode = resolvedNodes[activeIndex] || null;
  const completedCount = resolvedNodes.filter((n) => n.status === 'completed').length;
  const completionProgress = resolvedNodes.length
    ? Math.round((completedCount / resolvedNodes.length) * 100)
    : 0;

  // Days remaining until major Chapter 2 finish (Engagement: 2028-11-01) & Army end (2028-03-15)
  const armyEndMs = parseDateMs(
    state?.nodeOverrides?.['node-service-2']?.endDate || '2028-03-15',
    true
  );
  const engagementMs = parseDateMs(
    state?.nodeOverrides?.['node-engagement']?.startDate || '2028-11-01',
    false
  );
  const daysToArmyEnd = Math.max(0, Math.ceil((armyEndMs - nowMs) / (1000 * 60 * 60 * 24)));
  const daysToEngagement = Math.max(0, Math.ceil((engagementMs - nowMs) / (1000 * 60 * 60 * 24)));
  const armyCompleted =
    resolvedNodes.find((node) => node.id === 'node-service-2')?.status === 'completed';
  const engagementCompleted =
    resolvedNodes.find((node) => node.id === 'node-engagement')?.status === 'completed';

  const currentOutfit = state?.outfitOverride || currentNode?.outfit || 'casual';

  return {
    nodes: resolvedNodes,
    activeIndex,
    currentNode,
    currentOutfit,
    timeProgress: timeline.timeProgress,
    totalProgress: timeline.timeProgress,
    completionProgress,
    completedCount,
    totalNodeCount: resolvedNodes.length,
    armyCompleted,
    engagementCompleted,
    daysToArmyEnd,
    daysToEngagement,
    nowMs,
  };
}
