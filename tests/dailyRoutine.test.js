import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getCurrentRoutineStreak,
  getLastSevenRoutineDays,
  isRoutineComplete,
  loadDailyRoutineRows,
  saveDailyRoutineRow,
} from '../src/services/dailyRoutine.js';

function routineRow(date, complete = true) {
  return {
    date,
    fajr: complete,
    wird: complete,
    arrived_safe: complete,
  };
}

test('a completed today extends the consecutive daily routine streak', () => {
  const rows = [
    routineRow('2026-12-24'),
    routineRow('2026-12-25'),
    routineRow('2026-12-26'),
    routineRow('2026-12-27'),
  ];

  assert.equal(getCurrentRoutineStreak(rows, '2026-12-27'), 4);
});

test('an unfinished today keeps yesterday’s streak without showing a missed-day warning', () => {
  const rows = [
    routineRow('2026-12-25'),
    routineRow('2026-12-26'),
    routineRow('2026-12-27', false),
  ];

  assert.equal(getCurrentRoutineStreak(rows, '2026-12-27'), 2);
  assert.equal(isRoutineComplete(rows[2]), false);
});

test('a missed day breaks the streak and last-seven dates include today', () => {
  const rows = [
    routineRow('2026-12-24'),
    routineRow('2026-12-25', false),
    routineRow('2026-12-26'),
    routineRow('2026-12-27'),
  ];

  assert.equal(getCurrentRoutineStreak(rows, '2026-12-27'), 2);
  assert.deepEqual(getLastSevenRoutineDays('2026-12-27'), [
    '2026-12-21',
    '2026-12-22',
    '2026-12-23',
    '2026-12-24',
    '2026-12-25',
    '2026-12-26',
    '2026-12-27',
  ]);
});

test('daily routine updates persist and reload in local-only mode', async () => {
  const storage = new Map();
  globalThis.localStorage = {
    getItem(key) {
      return storage.get(key) || null;
    },
    setItem(key, value) {
      storage.set(key, String(value));
    },
  };

  await saveDailyRoutineRow(routineRow('2026-12-27'));
  const rows = await loadDailyRoutineRows('2026-12-27');

  assert.equal(rows.length, 1);
  assert.equal(isRoutineComplete(rows[0]), true);
  assert.equal(rows[0].date, '2026-12-27');
  assert.equal(typeof rows[0].updated_at, 'string');
});

test('a submitted routine stays marked as sent after reload', async () => {
  const storage = new Map();
  globalThis.localStorage = {
    getItem(key) {
      return storage.get(key) || null;
    },
    setItem(key, value) {
      storage.set(key, String(value));
    },
  };

  await saveDailyRoutineRow({
    ...routineRow('2026-12-27'),
    submitted_at: '2026-12-27T12:00:00.000Z',
  });
  const [savedRow] = await loadDailyRoutineRows('2026-12-27');

  assert.equal(savedRow.submitted_at, '2026-12-27T12:00:00.000Z');
});
