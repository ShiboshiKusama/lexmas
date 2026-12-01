const DAY = 86400000;

export function shiftKey(iso, delta) {
  const [year, month, day] = iso.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day) + delta * DAY);
  const y = next.getUTCFullYear();
  const m = String(next.getUTCMonth() + 1).padStart(2, "0");
  const d = String(next.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Consecutive opened days ending today, or yesterday if today is still shut. */
export function doorStreak(opened, todayKey) {
  const have = new Set(opened || []);
  let cursor = have.has(todayKey) ? todayKey : shiftKey(todayKey, -1);
  if (!have.has(cursor)) return 0;
  let count = 0;
  while (have.has(cursor)) {
    count += 1;
    cursor = shiftKey(cursor, -1);
  }
  return count;
}

export function daysLeft(todayKey) {
  if (todayKey < "2026-12-01") return 31;
  if (todayKey > "2026-12-31") return 0;
  return 31 - Number(todayKey.slice(-2)) + 1;
}

export function paceLine(total, todayKey) {
  if (todayKey > "2026-12-31") return "Lexmas is closed. This number is your last estimate.";
  const left = daysLeft(todayKey);
  if (todayKey < "2026-12-01") return "Doors open December 1.";
  const day = Number(todayKey.slice(-2));
  const projected = Math.round((total / day) * 31);
  const noun = left === 1 ? "day" : "days";
  return `On this pace, about ${projected} LP by the 31st. ${left} ${noun} left.`;
}

export const ESTIMATE_TIERS = [
  { lp: 25, name: "Warming up" },
  { lp: 50, name: "On the list" },
  { lp: 100, name: "Serious elf" },
  { lp: 150, name: "Podium watch" },
];

export const SUB_MARKS = [25, 50, 75, 100, 125, 150];
