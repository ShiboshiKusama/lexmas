const TZ = "America/New_York";

export function nyParts(date) {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
    weekday: "short",
  });
  const bag = {};
  for (const part of fmt.formatToParts(date)) bag[part.type] = part.value;
  return {
    year: Number(bag.year),
    month: Number(bag.month),
    day: Number(bag.day),
    hour: Number(bag.hour),
    minute: Number(bag.minute),
    second: Number(bag.second),
    weekday: bag.weekday,
    key: `${bag.year}-${bag.month}-${bag.day}`,
  };
}

/** UTC instant for a clock time in America/New_York. */
export function zonedTime(isoDate, hour, minute, second = 0) {
  const [year, month, day] = isoDate.split("-").map(Number);
  let utc = Date.UTC(year, month - 1, day, hour + 5, minute, second);
  for (let i = 0; i < 4; i += 1) {
    const got = nyParts(new Date(utc));
    const deltaMs =
      (((year - got.year) * 8760 +
        (month - got.month) * 744 +
        (day - got.day) * 24 +
        (hour - got.hour)) *
        60 +
        (minute - got.minute)) *
        60 *
        1000 +
      (second - got.second) * 1000;
    if (deltaMs === 0) break;
    utc += deltaMs;
  }
  return new Date(utc);
}

export function doorState(day, now) {
  const key = nyParts(now).key;
  const doorKey = `2026-12-${String(day).padStart(2, "0")}`;
  if (key < "2026-12-01" || key < doorKey) return "future";
  if (key === doorKey) return "today";
  return "past";
}

export function compStatus(comp, now) {
  const openAt = zonedTime(comp.start, 0, 0, 0);
  const closeAt = zonedTime(comp.end, 23, 59, 59);
  const winnerStart = zonedTime(comp.winnerDay, 0, 0, 0);
  const winnerEnd = zonedTime(comp.winnerDay, 23, 59, 59);
  if (now < openAt) return "upcoming";
  if (now <= closeAt) return "open";
  if (now < winnerStart) return "judging";
  if (now <= winnerEnd) return "winner";
  return "closed";
}

export function nextBeat(beats, now) {
  return beats.find((beat) => zonedTime(beat.date, beat.hour, beat.minute, beat.second) > now) || null;
}

export function formatRemaining(ms) {
  if (ms < 0) ms = 0;
  const total = Math.floor(ms / 1000);
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const pad = (n) => String(n).padStart(2, "0");
  if (days > 0) return `${days}d ${pad(hours)}h ${pad(minutes)}m`;
  return `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
}

export const STATUS_LABEL = {
  upcoming: "Soon",
  open: "Open now",
  judging: "Closed, judging",
  winner: "Winner day",
  closed: "Wrapped",
};
