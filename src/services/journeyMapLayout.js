const X_PATTERN = [26, 74, 26, 74, 26, 74, 26, 74, 26, 74, 50];
const DOT_T_VALUES = [0.34, 0.5, 0.66];

function cubicPoint(p0, p3, t) {
  const ym = (p0.y + p3.y) / 2;
  const p1 = { x: p0.x, y: ym };
  const p2 = { x: p3.x, y: ym };
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  };
}

function heroAnchor(coord) {
  const direction = coord.x < 50 ? 1 : -1;
  return {
    x: Math.max(12, Math.min(88, coord.x + direction * 15)),
    y: coord.y + 1,
  };
}

export function resolveMapLayout(journey) {
  const nodes = journey.nodes || [];
  if (nodes.length === 0) {
    return { nodeCoords: [], segments: [], heroPosition: { x: 50, y: 50 } };
  }

  const nodeCoords = nodes.map((_, index) => ({
    x: X_PATTERN[index % X_PATTERN.length],
    y: 6 + (index / Math.max(1, nodes.length - 1)) * 86,
  }));
  const segments = nodeCoords.slice(0, -1).map((start, index) => {
    const end = nodeCoords[index + 1];
    const middleY = (start.y + end.y) / 2;
    const segmentNode = nodes[index];
    const nextNode = nodes[index + 1];
    const isActive = ['active', 'overdue'].includes(segmentNode.status);
    const dots = DOT_T_VALUES.map((t, dotIndex) => {
      const point = cubicPoint(start, end, t);
      const threshold = ((dotIndex + 1) / (DOT_T_VALUES.length + 1)) * 100;
      return {
        id: `dot-${index}-${dotIndex + 1}`,
        x: point.x,
        y: point.y,
        t,
        isCompleted:
          nextNode.status === 'completed' ||
          (isActive && segmentNode.timeProgress >= threshold),
      };
    });

    return {
      id: `seg-${index}`,
      d: `M ${start.x} ${start.y} C ${start.x} ${middleY}, ${end.x} ${middleY}, ${end.x} ${end.y}`,
      isCompleted: nextNode.status === 'completed',
      dots,
    };
  });

  const activeIndex = Math.max(
    0,
    Math.min(nodes.length - 1, Number.isInteger(journey.activeIndex) ? journey.activeIndex : 0)
  );
  const activeNode = nodes[activeIndex];
  let heroPosition = heroAnchor(nodeCoords[activeIndex]);

  if (activeIndex < nodes.length - 1) {
    const numericProgress = Number(activeNode.timeProgress);
    const progress = Number.isFinite(numericProgress)
      ? Math.max(0, Math.min(1, numericProgress / 100))
      : 0;
    heroPosition = cubicPoint(
      heroAnchor(nodeCoords[activeIndex]),
      heroAnchor(nodeCoords[activeIndex + 1]),
      progress
    );
  }

  return { nodeCoords, segments, heroPosition };
}
