export function clampCount(item, raw) {
  const n = Number(raw) || 0;
  if (item.kind === "check") return n ? 1 : 0;
  return Math.max(0, Math.min(item.max, Math.floor(n)));
}

export function tallyTotal(groups, state) {
  const parts = [];
  let total = 0;
  const items = groups.flatMap((group) => group.items);

  for (const item of items) {
    const n = clampCount(item, state[item.id]);
    const pts = n * item.points;
    if (pts) parts.push({ label: item.short, pts });
    total += pts;
  }

  const compIds = items.filter((item) => item.comp).map((item) => item.id);
  if (compIds.length && compIds.every((id) => clampCount({ kind: "check" }, state[id]))) {
    total += 20;
    parts.push({ label: "All four competitions", pts: 20 });
  }

  return { total, parts };
}
