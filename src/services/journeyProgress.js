function parseDateMs(iso, endOfDay = false) {
  if (!iso) return Number.NaN;
  const suffix = iso.includes('T') ? '' : endOfDay ? 'T23:59:59' : 'T00:00:00';
  return new Date(`${iso}${suffix}`).getTime();
}

function getTimeProgress(nowMs, startMs, endMs) {
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) return 0;
  if (nowMs < startMs) return 0;
  if (nowMs >= endMs) return 100;
  return Math.round(((nowMs - startMs) / Math.max(1, endMs - startMs)) * 10000) / 100;
}

export function resolveTimeline(baseNodes, customNodes = [], nodeOverrides = {}, nowMs = Date.now()) {
  const nodes = [...baseNodes, ...customNodes]
    .map((node, sourceIndex) => {
      const override = nodeOverrides[node.id] || {};
      const startDate = override.startDate || node.startDate;
      const endDate = override.endDate || node.endDate;
      const startMs = parseDateMs(startDate);
      const endMs = parseDateMs(endDate, true);

      let status = 'upcoming';
      if (override.statusOverride === 'completed') {
        status = 'completed';
      } else if (override.statusOverride === 'active') {
        status = 'active';
      } else if (override.statusOverride !== 'locked') {
        if (Number.isFinite(startMs) && nowMs >= startMs) {
          status = Number.isFinite(endMs) && nowMs > endMs ? 'overdue' : 'active';
        }
      }

      return {
        ...node,
        title: override.title || node.title,
        dateLabel: override.dateLabel || node.dateLabel,
        startDate,
        endDate,
        outfit: override.outfitOverride || override.outfit || node.outfit,
        type: override.type || node.type,
        stickerKey: override.stickerKey || node.stickerKey,
        characterStickerKey:
          override.characterStickerKey === null
            ? undefined
            : override.characterStickerKey || node.characterStickerKey,
        chapterId: override.chapterId || node.chapterId,
        description: override.description || node.description,
        promiseNote: override.promiseNote || node.promiseNote,
        status,
        isCustom: Boolean(node.isCustom) || sourceIndex >= baseNodes.length,
        sortStartMs: Number.isFinite(startMs) ? startMs : Number.POSITIVE_INFINITY,
        sortEndMs: Number.isFinite(endMs) ? endMs : Number.NaN,
        sourceIndex,
      };
    })
    .sort((a, b) => a.sortStartMs - b.sortStartMs || a.sourceIndex - b.sourceIndex);

  let timelineIndex = -1;
  for (let index = 0; index < nodes.length; index += 1) {
    if (Number.isFinite(nodes[index].sortStartMs) && nodes[index].sortStartMs <= nowMs) {
      timelineIndex = index;
    }
  }
  if (timelineIndex === -1) {
    timelineIndex = Math.max(0, nodes.findIndex((node) => Number.isFinite(node.sortStartMs)));
  }

  const resolvedNodes = nodes.map((node, index) => {
    const nextStartMs = nodes[index + 1]?.sortStartMs;
    const travelEndMs = Number.isFinite(nextStartMs) ? nextStartMs : node.sortEndMs;
    const timeProgress = getTimeProgress(nowMs, node.sortStartMs, travelEndMs);
    return {
      ...node,
      timeProgress,
      nodeProgress: timeProgress,
    };
  });

  const validNodes = resolvedNodes.filter(
    (node) => Number.isFinite(node.sortStartMs) && Number.isFinite(node.sortEndMs)
  );
  const timelineStart = validNodes[0]?.sortStartMs;
  const timelineEnd = validNodes.length
    ? parseDateMs(validNodes[validNodes.length - 1].endDate, true)
    : Number.NaN;
  const timeProgress =
    Number.isFinite(timelineStart) && Number.isFinite(timelineEnd) && timelineEnd > timelineStart
      ? Math.max(0, Math.min(100, Math.round(((nowMs - timelineStart) / (timelineEnd - timelineStart)) * 100)))
      : 0;

  return {
    nodes: resolvedNodes.map(({ sortStartMs, sortEndMs, sourceIndex, ...node }) => node),
    timelineIndex,
    timeProgress,
  };
}
