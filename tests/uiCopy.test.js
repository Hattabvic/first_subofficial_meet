import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_MESSAGES, CHAPTERS } from '../src/data/journeyConfig.js';

test('scheduled messages include a sixth balanced card', () => {
  const scheduled = DEFAULT_MESSAGES.filter((message) => message.isScheduled);
  assert.equal(scheduled.length >= 6, true);
  assert.equal(
    DEFAULT_MESSAGES.some((message) => message.title.includes('قبل ما تدخل تنام')),
    true
  );
});

test('the army and engagement chapter is highlighted as the current chapter', () => {
  const current = CHAPTERS.find((chapter) => chapter.badge === 'الرحلة الحالية');
  assert.equal(current?.id, 'chapter-2');
  assert.equal(current?.title, 'الجيش والخطوبة');
});
