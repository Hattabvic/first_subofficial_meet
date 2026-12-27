import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getUnreadArmyCount,
  roundPercent,
} from '../src/utils/interactionMessages.js';

test('whole percentages match the UI and never show decimals', () => {
  assert.equal(roundPercent(83.97), 84);
  assert.equal(roundPercent(100), 100);
  assert.equal(roundPercent(null), 0);
});

test('unread army count excludes replies and unread future messages', () => {
  const messages = [
    { id: 'new', sender: 'army', unlockAt: '2027-01-01T00:00:00Z' },
    { id: 'read', sender: 'army', unlockAt: '2027-01-01T00:00:00Z' },
    { id: 'her', sender: 'her', unlockAt: '2027-01-01T00:00:00Z' },
    { id: 'future', sender: 'army', unlockAt: '2027-12-01T00:00:00Z' },
  ];
  const readIds = new Set(['read']);
  const nowMs = new Date('2027-06-01T00:00:00Z').getTime();

  assert.equal(getUnreadArmyCount(messages, readIds, nowMs), 1);
});
