export function roundPercent(value) {
  return Math.round(Number(value) || 0);
}

export function getUnreadArmyCount(messages, readIds, nowMs) {
  return messages.filter(
    (message) =>
      message.sender !== 'her' &&
      new Date(message.unlockAt).getTime() <= nowMs &&
      !readIds.has(message.id)
  ).length;
}
