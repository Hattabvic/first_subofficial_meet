import test from 'node:test';
import assert from 'node:assert/strict';
import { MAP_NODES, OUTFIT_LABELS } from '../src/data/journeyConfig.js';
import { resolveMapLayout } from '../src/services/journeyMapLayout.js';
import { resolveTimeline } from '../src/services/journeyProgress.js';
import {
  DEFAULT_JOURNEY_STATE,
  resolveJourneyMap,
} from '../src/services/journeyStore.js';

const movementNodes = [
  { id: 'first', title: 'الأولى', startDate: '2027-01-01', endDate: '2027-01-10' },
  { id: 'second', title: 'الثانية', startDate: '2027-01-11', endDate: '2027-01-20' },
];

function layoutAt(date) {
  const timeline = resolveTimeline(
    movementNodes,
    [],
    {},
    new Date(`${date}T00:00:00`).getTime()
  );
  return { timeline, layout: resolveMapLayout(timeline) };
}

test('the map character advances as timeline dates and progress change', () => {
  const start = layoutAt('2027-01-01');
  const middle = layoutAt('2027-01-06');
  const nextNode = layoutAt('2027-01-11');

  assert.equal(start.timeline.timelineIndex, 0);
  assert.equal(middle.timeline.timelineIndex, 0);
  assert.equal(nextNode.timeline.timelineIndex, 1);
  assert.equal(middle.timeline.nodes[0].timeProgress, 50);
  assert.ok(middle.layout.heroPosition.y > start.layout.heroPosition.y);
  assert.ok(middle.layout.heroPosition.y < nextNode.layout.heroPosition.y);
});

test('the character stays in the same position when time crosses between map nodes', () => {
  const nextNode = layoutAt('2027-01-11');
  const completedSegment = {
    ...nextNode.timeline,
    activeIndex: 0,
    nodes: nextNode.timeline.nodes.map((node, index) =>
      index === 0 ? { ...node, timeProgress: 100 } : node
    ),
  };
  const previousSegmentEnd = resolveMapLayout(completedSegment).heroPosition;

  assert.deepEqual(previousSegmentEnd, nextNode.layout.heroPosition);
});

test('visible map copy and generated month labels use Arabic', () => {
  const journey = resolveJourneyMap({
    ...DEFAULT_JOURNEY_STATE,
    customNodes: [{
      id: 'custom-arabic-date',
      title: 'محطة تجريبية',
      startDate: '2029-04-01',
      endDate: '2029-04-10',
    }],
  });
  const visibleCopy = [
    ...journey.nodes.flatMap((node) => [
      node.title,
      node.dateLabel,
      node.description,
      node.promiseNote,
    ]),
    ...Object.values(OUTFIT_LABELS),
  ].filter(Boolean).join(' ');

  assert.match(journey.nodes.find((node) => node.id === 'custom-arabic-date').dateLabel, /[\u0600-\u06FF]/);
  assert.doesNotMatch(visibleCopy, /[A-Za-z]/);
});

