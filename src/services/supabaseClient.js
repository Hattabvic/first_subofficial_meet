/**
 * supabaseClient.js
 * Lightweight REST wrapper for Supabase (no extra bundle overhead).
 * Automatically falls back to local-only mode if VITE_SUPABASE_URL
 * or VITE_SUPABASE_ANON_KEY are not yet configured.
 */

const SUPABASE_URL = import.meta.env?.VITE_SUPABASE_URL?.replace(/\/$/, '') || '';
const SUPABASE_KEY = import.meta.env?.VITE_SUPABASE_ANON_KEY || '';

export const isCloudConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

function getHeaders(extra = {}) {
  const headers = {
    apikey: SUPABASE_KEY,
    'Content-Type': 'application/json',
    ...extra,
  };
  if (SUPABASE_KEY.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${SUPABASE_KEY}`;
  }
  return headers;
}

export async function fetchCloudState() {
  if (!isCloudConfigured) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/journey_state?id=eq.main&select=*`, {
      headers: getHeaders(),
    });
    if (!res.ok) return null;
    const rows = await res.json();
    return rows?.[0]?.payload || null;
  } catch {
    return null;
  }
}

export async function upsertCloudState(payload) {
  if (!isCloudConfigured) return false;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/journey_state`, {
      method: 'POST',
      headers: getHeaders({ Prefer: 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify({
        id: 'main',
        payload,
        updated_at: new Date().toISOString(),
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchCloudMessages() {
  if (!isCloudConfigured) return null;
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/army_messages?select=*&order=unlock_at.desc`,
      { headers: getHeaders() }
    );
    if (!res.ok) return null;
    const rows = await res.json();
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      body: r.body,
      mood: r.mood || 'من القلب 💌',
      unlockAt: r.unlock_at,
      createdAt: r.created_at,
      isScheduled: Boolean(r.is_scheduled),
      sender: r.sender || 'army',
      replyTo: r.reply_to || null,
      isRead: Boolean(r.is_read),
      readAt: r.read_at || null,
    }));
  } catch {
    return null;
  }
}

export async function upsertCloudMessage(msg) {
  if (!isCloudConfigured) return false;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/army_messages`, {
      method: 'POST',
      headers: getHeaders({ Prefer: 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify({
        id: msg.id,
        title: msg.title,
        body: msg.body,
        mood: msg.mood,
        unlock_at: msg.unlockAt,
        created_at: msg.createdAt,
        is_scheduled: Boolean(msg.isScheduled),
        sender: msg.sender || 'army',
        reply_to: msg.replyTo || null,
        is_read: Boolean(msg.isRead),
        read_at: msg.readAt || null,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function updateCloudMessageRead(id, readAt) {
  if (!isCloudConfigured) return false;
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/army_messages?id=eq.${encodeURIComponent(id)}&is_read=eq.false`,
      {
        method: 'PATCH',
        headers: getHeaders({ Prefer: 'return=minimal' }),
        body: JSON.stringify({ is_read: true, read_at: readAt }),
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}

export async function deleteCloudMessage(id) {
  if (!isCloudConfigured) return false;
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/army_messages?id=eq.${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: getHeaders(),
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchCloudDailyRoutineRows(throughDate) {
  if (!isCloudConfigured) return null;

  const allRows = [];
  const pageSize = 1000;
  let offset = 0;

  while (true) {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/daily_routine?select=date,fajr,wird,arrived_safe,submitted_at,updated_at&date=lte.${encodeURIComponent(throughDate)}&order=date.desc`,
      {
        headers: getHeaders({
          Range: `${offset}-${offset + pageSize - 1}`,
        }),
      }
    );
    if (!res.ok) {
      const details = await res.text();
      throw new Error(`تعذر تحميل الروتين اليومي من Supabase: ${details || res.status}`);
    }

    const rows = await res.json();
    allRows.push(...rows);
    if (rows.length < pageSize) return allRows;
    offset += rows.length;
  }
}

export async function upsertCloudDailyRoutineRow(row) {
  if (!isCloudConfigured) return false;

  const res = await fetch(`${SUPABASE_URL}/rest/v1/daily_routine?on_conflict=date`, {
    method: 'POST',
    headers: getHeaders({ Prefer: 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify({
      ...row,
      updated_at: new Date().toISOString(),
    }),
  });
  if (!res.ok) {
    const details = await res.text();
    throw new Error(`تعذر حفظ الروتين اليومي في Supabase: ${details || res.status}`);
  }
  return true;
}

export async function fetchCloudQuickMoods(since) {
  if (!isCloudConfigured) return null;

  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/quick_moods?select=id,mood_key,mood_label,created_at&created_at=gte.${encodeURIComponent(since)}&order=created_at.desc`,
    { headers: getHeaders() }
  );
  if (!res.ok) {
    const details = await res.text();
    throw new Error(`تعذر تحميل ملخص المود من Supabase: ${details || res.status}`);
  }
  return res.json();
}

export async function insertCloudQuickMood(moodKey, moodLabel) {
  if (!isCloudConfigured) return null;

  const res = await fetch(`${SUPABASE_URL}/rest/v1/quick_moods`, {
    method: 'POST',
    headers: getHeaders({ Prefer: 'return=representation' }),
    body: JSON.stringify({ mood_key: moodKey, mood_label: moodLabel }),
  });
  if (!res.ok) {
    const details = await res.text();
    throw new Error(`تعذر تسجيل المود في Supabase: ${details || res.status}`);
  }
  const rows = await res.json();
  if (!rows[0]) throw new Error('لم يرجع Supabase سجل المود بعد حفظه');
  return rows[0];
}
