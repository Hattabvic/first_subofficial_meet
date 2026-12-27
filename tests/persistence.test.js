import test from 'node:test';
import assert from 'node:assert/strict';
import {
  loadDeletedMessageIds,
  loadReadMessageIds,
  markMessageRead,
  persistMessageRead,
  resetLocalContentCachesOnce,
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

test('the one-time content reset clears content caches but preserves journey state', () => {
  const storage = installMemoryStorage();
  storage.set('masar_army_messages_v1', 'old messages');
  storage.set('masar_read_message_ids_v1', 'old reads');
  storage.set('masar_deleted_message_ids_v1', 'old deletions');
  storage.set('masar_daily_routine_v1', 'old routine');
  storage.set('masar_quick_moods_v1', 'old moods');
  storage.set('masar_journey_state_v1', 'journey settings');

  resetLocalContentCachesOnce();

  assert.equal(storage.has('masar_army_messages_v1'), false);
  assert.equal(storage.has('masar_read_message_ids_v1'), false);
  assert.equal(storage.has('masar_deleted_message_ids_v1'), false);
  assert.equal(storage.has('masar_daily_routine_v1'), false);
  assert.equal(storage.has('masar_quick_moods_v1'), false);
  assert.equal(storage.get('masar_journey_state_v1'), 'journey settings');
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
