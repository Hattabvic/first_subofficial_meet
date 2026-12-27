import test from 'node:test';
import assert from 'node:assert/strict';
import {
  loadDeletedMessageIds,
  loadReadMessageIds,
  markMessageRead,
  persistMessageRead,
  removeMessage,
  loadLocalMessages,
  saveLocalMessages,
  DEFAULT_JOURNEY_STATE,
  loadLocalState,
  saveLocalState,
} from '../src/services/journeyStore.js';

function installMemoryStorage() {
  const values = new Map();
  globalThis.localStorage = {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    },
  };
  return values;
}

test('read message ids are persisted locally', () => {
  installMemoryStorage();
  assert.equal(loadReadMessageIds().size, 0);
  markMessageRead('message-1');
  assert.equal(loadReadMessageIds().has('message-1'), true);
});

test('read receipts persist on the matching message without changing other messages', async () => {
  installMemoryStorage();
  const messages = [
    { id: 'message-1', sender: 'army', isRead: false },
    { id: 'message-2', sender: 'army', isRead: false },
  ];
  const readAt = '2026-12-27T17:00:00.000Z';

  const updated = await persistMessageRead('message-1', readAt, messages);

  assert.deepEqual(updated, [
    { id: 'message-1', sender: 'army', isRead: true, readAt },
    { id: 'message-2', sender: 'army', isRead: false },
  ]);
  assert.deepEqual(loadLocalMessages(), updated);
});

test('deleted message ids prevent a deleted message returning locally', async () => {
  installMemoryStorage();
  saveLocalMessages([
    { id: 'keep', sender: 'army', title: 'Keep' },
    { id: 'delete', sender: 'army', title: 'Delete' },
  ]);
  await removeMessage('delete', [{ id: 'keep', sender: 'army', title: 'Keep' }]);

  assert.equal(loadDeletedMessageIds().has('delete'), true);
  assert.deepEqual(loadLocalMessages().map((message) => message.id), ['keep']);
});

test('journey state uses local defaults and persists updates', () => {
  installMemoryStorage();
  assert.equal(loadLocalState().supportCount, DEFAULT_JOURNEY_STATE.supportCount);
  const next = { ...DEFAULT_JOURNEY_STATE, supportCount: 3 };
  saveLocalState(next);
  assert.equal(loadLocalState().supportCount, 3);
});
