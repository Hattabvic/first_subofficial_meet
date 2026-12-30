import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countQuickMoods,
  filterQuickMoodsLastSevenDays,
  loadQuickMoods,
  sendQuickMood,
} from '../src/services/quickMoods.js';

function installMemoryStorage() {
  const values = new Map();
  globalThis.localStorage = {
    getItem(key) {
      return values.get(key) || null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
  };
  return values;
}

test('quick mood summary counts each configured mood', () => {
  const counts = countQuickMoods([
    { mood_key: 'happy_today' },
    { mood_key: 'happy_today' },
    { mood_key: 'miss_you' },
  ]);

  assert.deepEqual(
    counts.map(({ key, count }) => [key, count]),
    [
      ['heavy_work_day', 0],
      ['happy_today', 2],
      ['miss_you', 1],
      ['left_work', 0],
      ['want_hit_you', 0],
    ]
  );
});

test('quick mood history filters to seven days and sorts newest first', () => {
  const now = Date.parse('2026-12-27T12:00:00.000Z');
  const entries = filterQuickMoodsLastSevenDays([
    { id: 'old', created_at: '2026-12-20T11:59:59.000Z' },
    { id: 'newest', created_at: '2026-12-27T11:00:00.000Z' },
    { id: 'older', created_at: '2026-12-25T12:00:00.000Z' },
  ], now);

  assert.deepEqual(entries.map((entry) => entry.id), ['newest', 'older']);
});

test('quick mood sends persist locally and reject unknown mood keys', async () => {
  installMemoryStorage();
  const entry = await sendQuickMood('miss_you');
  const entries = await loadQuickMoods(Date.now() + 1000);

  assert.equal(entry.mood_label, ' غيابك طال ياعم');
  assert.equal(entries[0].id, entry.id);
  await assert.rejects(() => sendQuickMood('unknown'), /اختيار المود غير معروف/);
});
