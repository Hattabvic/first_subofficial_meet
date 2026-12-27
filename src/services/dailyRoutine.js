import {
  fetchCloudDailyRoutineRows,
  isCloudConfigured,
  upsertCloudDailyRoutineRow,
} from './supabaseClient.js';

const DAILY_ROUTINE_KEY = 'masar_daily_routine_v1';
export const DAILY_ROUTINE_FIELDS = ['fajr', 'wird', 'arrived_safe'];

export function getLocalDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftDate(date, offset) {
  const shifted = new Date(`${date}T12:00:00`);
  shifted.setDate(shifted.getDate() + offset);
  return getLocalDate(shifted);
}

export function isRoutineComplete(row) {
  return Boolean(row && DAILY_ROUTINE_FIELDS.every((field) => row[field]));
}

export function getCurrentRoutineStreak(rows, today = getLocalDate()) {
  const rowsByDate = new Map(rows.map((row) => [row.date, row]));
  let date = isRoutineComplete(rowsByDate.get(today)) ? today : shiftDate(today, -1);
  let streak = 0;

  while (isRoutineComplete(rowsByDate.get(date))) {
    streak += 1;
    date = shiftDate(date, -1);
  }

  return streak;
}

export function getLastSevenRoutineDays(today = getLocalDate()) {
  return Array.from({ length: 7 }, (_, index) => shiftDate(today, index - 6));
}

function readLocalRoutineRows() {
  const raw = localStorage.getItem(DAILY_ROUTINE_KEY);
  if (!raw) return [];
  const rows = JSON.parse(raw);
  if (!Array.isArray(rows)) {
    throw new Error('بيانات الروتين اليومية المحفوظة غير صالحة');
  }
  return rows;
}

export async function loadDailyRoutineRows(throughDate = getLocalDate()) {
  if (isCloudConfigured) {
    return fetchCloudDailyRoutineRows(throughDate);
  }
  return readLocalRoutineRows().filter((row) => row.date <= throughDate);
}

export async function saveDailyRoutineRow(row) {
  const cleanRow = {
    date: row.date,
    fajr: Boolean(row.fajr),
    wird: Boolean(row.wird),
    arrived_safe: Boolean(row.arrived_safe),
    submitted_at: row.submitted_at || null,
  };

  if (isCloudConfigured) {
    await upsertCloudDailyRoutineRow(cleanRow);
    return cleanRow;
  }

  const rows = readLocalRoutineRows().filter((savedRow) => savedRow.date !== row.date);
  rows.push({ ...cleanRow, updated_at: new Date().toISOString() });
  localStorage.setItem(DAILY_ROUTINE_KEY, JSON.stringify(rows));
  return cleanRow;
}
