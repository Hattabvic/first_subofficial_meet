import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveTimeline } from '../src/services/journeyProgress.js';

const nodes = [
  { id: 'first', title: 'First', startDate: '2027-01-01', endDate: '2027-01-10' },
  { id: 'second', title: 'Second', startDate: '2027-01-11', endDate: '2027-01-20' },
];

test('elapsed dates move progress without confirming the milestone', () => {
  const now = new Date('2027-01-15T12:00:00').getTime();
  const timeline = resolveTimeline(nodes, [], {}, now);

  assert.equal(timeline.nodes[0].status, 'overdue');
  assert.equal(timeline.nodes[0].timeProgress, 100);
  assert.equal(timeline.nodes[1].status, 'active');
  assert.equal(timeline.nodes[1].timeProgress > 0, true);
  assert.equal(timeline.nodes.some((node) => node.status === 'completed'), false);
  assert.equal(timeline.timelineIndex, 1);
});

test('a milestone is completed only when explicitly confirmed', () => {
  const now = new Date('2027-01-15T12:00:00').getTime();
  const timeline = resolveTimeline(
    nodes,
    [],
    { first: { statusOverride: 'completed' } },
    now
  );

  assert.equal(timeline.nodes[0].status, 'completed');
  assert.equal(timeline.nodes[1].status, 'active');
});

test('custom milestones are ordered by their configured start date', () => {
  const now = new Date('2027-01-05T12:00:00').getTime();
  const timeline = resolveTimeline(
    nodes,
    [{ id: 'custom', title: 'Custom', startDate: '2027-01-06', endDate: '2027-01-08' }],
    {},
    now
  );

  assert.deepEqual(timeline.nodes.map((node) => node.id), ['first', 'custom', 'second']);
  assert.equal(timeline.nodes[1].isCustom, true);
});

test('a custom milestone becomes the current map position even inside a longer phase', () => {
  const custom = [{ id: 'custom', title: 'Custom', startDate: '2027-01-06', endDate: '2027-01-08' }];
  const now = new Date('2027-01-09T12:00:00').getTime();
  const timeline = resolveTimeline(nodes, custom, {}, now);

  assert.equal(timeline.timelineIndex, 1);
  assert.equal(timeline.nodes[1].status, 'overdue');
  assert.equal(timeline.nodes[0].status, 'active');
  assert.equal(timeline.nodes.some((node) => node.status === 'completed'), false);
});
