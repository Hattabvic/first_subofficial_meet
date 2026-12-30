import {
  fetchCloudQuickMoods,
  insertCloudQuickMood,
  isCloudConfigured,
} from './supabaseClient.js';

const QUICK_MOODS_KEY = 'masar_quick_moods_v1';
const WEEK_IN_MS = 7 * 24 * 60 * 60 * 1000;

export const QUICK_MOOD_OPTIONS = [
  { key: 'heavy_work_day', label: 'يوم تقيل في الشغل 😮‍💨' },
  { key: 'happy_today', label: 'مبسوطة النهاردة 😊' },
  { key: 'miss_you', label: ' غيابك طال ياعم' },
  { key: 'left_work', label: 'سيبت الشغل' },
  { key: 'want_hit_you', label: 'عايزة اضربك 😠' },
];

export function filterQuickMoodsLastSevenDays(entries, now = Date.now()) {
  const cutoff = now - WEEK_IN_MS;
  return entries
    .filter((entry) => new Date(entry.created_at).getTime() >= cutoff)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export function countQuickMoods(entries) {
  return QUICK_MOOD_OPTIONS.map((mood) => ({
    ...mood,
    count: entries.filter((entry) => entry.mood_key === mood.key).length,
  }));
}

function readLocalQuickMoods() {
  const raw = localStorage.getItem(QUICK_MOODS_KEY);
  if (!raw) return [];
  const entries = JSON.parse(raw);
  if (!Array.isArray(entries)) {
    throw new Error('بيانات المود المحفوظة غير صالحة');
  }
  return entries;
}

export async function loadQuickMoods(now = Date.now()) {
  const since = new Date(now - WEEK_IN_MS).toISOString();
  if (isCloudConfigured) {
    return fetchCloudQuickMoods(since);
  }
  return filterQuickMoodsLastSevenDays(readLocalQuickMoods(), now);
}

export async function sendQuickMood(moodKey) {
  const mood = QUICK_MOOD_OPTIONS.find((option) => option.key === moodKey);
  if (!mood) throw new Error('اختيار المود غير معروف');

  if (isCloudConfigured) {
    return insertCloudQuickMood(mood.key, mood.label);
  }

  const entry = {
    id: globalThis.crypto?.randomUUID?.() || `local-${Date.now()}`,
    mood_key: mood.key,
    mood_label: mood.label,
    created_at: new Date().toISOString(),
  };
  localStorage.setItem(
    QUICK_MOODS_KEY,
    JSON.stringify([entry, ...readLocalQuickMoods()])
  );
  return entry;
}
