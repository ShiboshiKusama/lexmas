import {
  BEATS,
  COMPS,
  DOORS,
  MILESTONES,
  PRIZES,
  RULES,
  TALLY_GROUPS,
  WHISPERS,
} from "./data.js";
import {
  STATUS_LABEL,
  compStatus,
  doorState,
  formatRemaining,
  nextBeat,
  nyParts,
  zonedTime,
} from "./calendar.js";
import { clampCount, tallyTotal } from "./tally.js";
import { ESTIMATE_TIERS, SUB_MARKS, doorStreak, paceLine } from "./habits.js";
import { armMusic, blip, musicEnabled, syncSoundButton, toggleSound } from "./sound.js";
import { mountPlatformIcons } from "./icons.js";

const STORAGE = "lexmas-tally-v1";
const HABITS = "lexmas-habits-v1";
const THEME = "lexmas-theme";
const SNOW = "lexmas-snow";
const SUB_SEEN = "lexmas-sub-seen";
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const items = TALLY_GROUPS.flatMap((group) => group.items);

let standings = { subs: 0, entries: [], updated: null, announcement: null };
let whisperAt = 0;
let calOpen = false;

function loadState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE, JSON.stringify(state));
}

function loadHabits() {
  try {
    const parsed = JSON.parse(localStorage.getItem(HABITS) || "{}");
    return {
      opened: Array.isArray(parsed.opened) ? parsed.opened : [],
      checkins: Array.isArray(parsed.checkins) ? parsed.checkins : [],
      egg: Boolean(parsed.egg),
    };
  } catch {
    return { opened: [], checkins: [], egg: false };
  }
}

function saveHabits(habits) {
  localStorage.setItem(HABITS, JSON.stringify(habits));
}

function todayKey() {
  return nyParts(new Date()).key;
}

function displayScore() {
  const base = tallyTotal(TALLY_GROUPS, loadState());
  const habits = loadHabits();
  const checkinPts = habits.checkins.length * 2;
  const eggPts = habits.egg ? 5 : 0;
  const parts = base.parts.slice();
  if (checkinPts) parts.push({ label: "Site check-in", pts: checkinPts });
  if (eggPts) parts.push({ label: "Portrait blink", pts: eggPts });
  return { total: base.total + checkinPts + eggPts, parts, habits };
}

function groupPoints(group, state) {
  let pts = 0;
  for (const item of group.items) pts += clampCount(item, state[item.id]) * item.points;
  const comps = group.items.filter((item) => item.comp);
  if (comps.length && comps.every((item) => clampCount(item, state[item.id]))) pts += 20;
  return pts;
}

function floatBit(host, symbol) {
  if (reduce || !host?.getBoundingClientRect) return;
  const box = host.getBoundingClientRect();
  const bit = document.createElement("span");
  bit.className = "floater";
  bit.setAttribute("aria-hidden", "true");
  bit.textContent = symbol;
  bit.style.left = `${box.left + box.width * (0.18 + Math.random() * 0.64)}px`;
  bit.style.top = `${box.top + box.height * (0.28 + Math.random() * 0.36)}px`;
  document.body.append(bit);
  bit.addEventListener("animationend", () => bit.remove());
}

function burst(host, symbols = ["♥", "✦"]) {
  if (reduce || !host) return;
  for (let i = 0; i < 8; i += 1) floatBit(host, symbols[i % symbols.length]);
}

function popAt(x, y, symbols = ["✦", "❄", "🎁"]) {
  if (reduce || !Number.isFinite(x)) return;
  for (let i = 0; i < 10; i += 1) {
    const bit = document.createElement("span");
    bit.className = "pop-bit";
    bit.setAttribute("aria-hidden", "true");
    bit.textContent = symbols[i % symbols.length];
    bit.style.left = `${x}px`;
    bit.style.top = `${y}px`;
    bit.style.fontSize = `${0.8 + Math.random() * 0.75}rem`;
    bit.style.setProperty("--dx", `${(Math.random() - 0.5) * 110}px`);
    bit.style.setProperty("--dy", `${-24 - Math.random() * 86}px`);
    document.body.append(bit);
    bit.addEventListener("animationend", () => bit.remove());
  }
}

function popFrom(event, symbols) {
  const node = event?.currentTarget || event?.target;
  if (event?.clientX) {
    popAt(event.clientX, event.clientY, symbols);
    return;
  }
  if (!node?.getBoundingClientRect) return;
  const box = node.getBoundingClientRect();
  popAt(box.left + box.width / 2, box.top + box.height / 2, symbols);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
}

function monthDay(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

function tick() {
  const now = new Date();
  const beat = nextBeat(BEATS, now);
  const el = document.querySelector("#countdown");
  if (!beat) {
    el.textContent = "Grand prizes are out. Thank you for playing.";
  } else {
    const at = zonedTime(beat.date, beat.hour, beat.minute, beat.second);
    const left = at - now;
    el.classList.toggle("count-hot", left < 24 * 60 * 60 * 1000);
    el.classList.toggle("count-urgent", left < 6 * 60 * 60 * 1000);
    el.replaceChildren();
    const num = document.createElement("span");
    num.className = "count-num";
    num.textContent = formatRemaining(left);
    const label = document.createElement("span");
    label.className = "count-label";
    label.textContent = beat.label;
    el.append(num, label);
  }
  paintCompClocks(now);
}

function paintCompClocks(now = new Date()) {
  for (const el of document.querySelectorAll("[data-close]")) {
    const left = Number(el.dataset.close) - now.getTime();
    el.textContent = left > 0 ? `Closes in ${formatRemaining(left)}` : "Closed";
  }
}

function lockIcon() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("lock");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("fill", "currentColor");
  path.setAttribute("d", "M8 10V7a4 4 0 1 1 8 0v3h1.2A1.8 1.8 0 0 1 19 11.8v7.4a1.8 1.8 0 0 1-1.8 1.8H6.8A1.8 1.8 0 0 1 5 19.2v-7.4A1.8 1.8 0 0 1 6.8 10H8zm2 0h4V7a2 2 0 1 0-4 0v3z");
  svg.append(path);
  return svg;
}

function doorButton(door, state) {
  const openedToday = state === "today" && loadHabits().opened.includes(todayKey());
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `door door-${state}${door.list ? " door-list" : ""}`;
  const num = document.createElement("span");
  num.className = "door-num";
  num.textContent = String(door.day);
  btn.append(num);
  const extra = document.createElement("span");
  extra.className = "sr-only";
  if (state === "future") {
    btn.append(lockIcon());
    extra.textContent = `December ${door.day}, locked`;
  } else if (state === "today") {
    const labelText = openedToday ? "Opened" : "Open today";
    const label = document.createElement("span");
    label.className = "door-label";
    label.textContent = labelText;
    btn.append(label);
    extra.textContent = door.title;
  } else {
    const label = document.createElement("span");
    label.className = "door-label";
    label.textContent = door.title;
    btn.append(label);
    extra.textContent = `December ${door.day}, opened`;
  }
  btn.append(extra);
  btn.addEventListener("click", (event) => openDoor(door, state, btn, event));
  return btn;
}

function weekDays(now) {
  const parts = nyParts(now);
  let day = 1;
  if (parts.key > "2026-12-31") day = 31;
  else if (parts.key >= "2026-12-01") day = parts.day;
  const weekday = new Date(Date.UTC(2026, 11, day)).getUTCDay();
  const start = day - weekday;
  const days = [];
  for (let i = 0; i < 7; i += 1) {
    const n = start + i;
    if (n >= 1 && n <= 31) days.push(n);
  }
  return days;
}

function renderStreak() {
  const el = document.querySelector("#streak");
  if (!el) return;
  const key = todayKey();
  const streak = doorStreak(loadHabits().opened, key);
  if (key < "2026-12-01" || key > "2026-12-31") {
    el.textContent = "";
    return;
  }
  el.textContent = streak
    ? `You’ve opened ${streak} day${streak === 1 ? "" : "s"} in a row.`
    : "Open today’s door to start a streak.";
}

function missionBlock(now, habits, opened) {
  const key = todayKey();
  const mission = document.createElement("div");
  mission.className = "mission";
  mission.id = "mission";
  const comp = COMPS.find((item) => compStatus(item, now) === "open");
  let title = "Be in chat today";
  let body = "Active chat is 3 LP once a mod counts the day.";
  let href = "https://www.twitch.tv/unfilteredalexis";
  if (!opened) {
    title = "Open today’s door";
    body = "One tap. That’s how the streak starts.";
    href = "#today";
  } else if (!habits.checkins.includes(key)) {
    title = "Claim the phone check-in";
    body = "+2 on this phone’s estimate. Mods do not add it.";
    href = "#tally";
  } else if (comp) {
    title = `${comp.name} is open`;
    body = "Get the entry in before Saturday at 11:59 PM EST.";
    href = "#competitions";
  }
  const kicker = document.createElement("p");
  kicker.className = "today-kicker";
  kicker.textContent = "Today’s mission";
  const heading = document.createElement("h3");
  heading.textContent = title;
  const copy = document.createElement("p");
  copy.textContent = body;
  const link = document.createElement("a");
  link.className = "btn btn-berry";
  link.href = href;
  link.textContent = href.startsWith("#") ? "Take me there" : "Watch";
  if (!href.startsWith("#")) link.dataset.platform = "twitch";
  mission.append(kicker, heading, copy, link);
  mountPlatformIcons(mission);
  return mission;
}

function renderToday() {
  const now = new Date();
  const card = document.querySelector("#today-card");
  const key = nyParts(now).key;
  card.replaceChildren();
  card.classList.remove("glow");

  const kicker = document.createElement("p");
  kicker.className = "today-kicker";
  const title = document.createElement("h3");
  const body = document.createElement("p");

  if (key > "2026-12-31") {
    kicker.textContent = "Closed";
    title.textContent = "Lexmas 2026 is over";
    body.textContent = "Points locked on December 31. Grand prizes were announced January 1.";
    card.append(kicker, title, body);
    return;
  }
  if (key < "2026-12-01") {
    kicker.textContent = "Not yet";
    title.textContent = "Doors open December 1";
    body.textContent = "Registration, the first competition, and the Nice List all start that day.";
    card.append(kicker, title, body);
    return;
  }

  const door = DOORS.find((item) => doorState(item.day, now) === "today");
  const habits = loadHabits();
  const opened = habits.opened.includes(key);
  card.classList.add("glow");
  if (!opened) {
    const banner = document.createElement("p");
    banner.className = "habit-banner";
    banner.id = "habit-banner";
    banner.textContent = "You haven’t opened today’s door yet.";
    card.append(banner);
  }
  const launch = document.createElement("button");
  launch.type = "button";
  launch.className = "today-launch";
  launch.id = "today-launch";
  const num = document.createElement("span");
  num.className = "today-num";
  num.textContent = String(door.day);
  const copy = document.createElement("span");
  kicker.textContent = opened ? `Door ${door.day} · opened` : `Door ${door.day} · December ${door.day}`;
  title.textContent = door.title;
  body.textContent = door.body;
  copy.append(kicker, title, body);
  launch.append(num, copy);
  launch.addEventListener("click", (event) => openDoor(door, "today", launch, event));
  const streak = document.createElement("p");
  streak.className = "streak";
  streak.id = "streak";
  card.append(launch, streak, missionBlock(now, habits, opened));
  renderStreak();
}

function syncCalToggle() {
  const btn = document.querySelector("#show-all-days");
  const panel = document.querySelector("#cal-full");
  if (!btn || !panel) return;
  panel.classList.toggle("is-open", calOpen);
  btn.setAttribute("aria-expanded", calOpen ? "true" : "false");
  btn.textContent = calOpen ? "Hide the other days" : "See all 31 days";
}

function renderCalendar() {
  const now = new Date();
  const grid = document.querySelector("#calendar");
  const week = document.querySelector("#week-row");
  grid.classList.remove("is-loading");
  grid.removeAttribute("aria-busy");
  grid.replaceChildren();
  week.replaceChildren();

  for (const label of ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]) {
    const cell = document.createElement("div");
    cell.className = "dow";
    cell.textContent = label;
    grid.append(cell);
  }

  const lead = new Date(Date.UTC(2026, 11, 1)).getUTCDay();
  for (let i = 0; i < lead; i += 1) {
    const blank = document.createElement("div");
    blank.className = "cal-blank";
    grid.append(blank);
  }

  const inWeek = new Set(weekDays(now));
  for (const door of DOORS) {
    const state = doorState(door.day, now);
    grid.append(doorButton(door, state));
    if (inWeek.has(door.day)) week.append(doorButton(door, state));
  }
  syncCalToggle();
}

function markOpened(door) {
  const habits = loadHabits();
  const key = `2026-12-${String(door.day).padStart(2, "0")}`;
  if (!habits.opened.includes(key)) {
    habits.opened.push(key);
    saveHabits(habits);
  }
  renderToday();
  for (const label of document.querySelectorAll(".door-today .door-label")) label.textContent = "Opened";
}

function flash(selector) {
  const el = document.querySelector(selector);
  if (!el) return;
  el.classList.add("flash");
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  window.setTimeout(() => el.classList.remove("flash"), 1400);
}

function doorScrollTarget(door) {
  const text = `${door.title} ${door.body}`.toLowerCase();
  if (text.includes("regist")) return "#join";
  if (text.includes("nice list") || text.includes("winner")) return "#nice";
  if (text.includes("sub")) return "#subs";
  if (
    text.includes("competition") ||
    text.includes("tree") ||
    text.includes("goji") ||
    text.includes("gingerbread") ||
    text.includes("card") ||
    text.includes("entries")
  ) {
    return "#competitions";
  }
  return "#today";
}

function openDoor(door, state, host, event) {
  const dialog = document.querySelector("#door-dialog");
  document.querySelector("#door-title").textContent = state === "future" ? `December ${door.day}` : door.title;
  document.querySelector("#door-body").textContent = state === "future"
    ? "This door opens that morning. No peeking."
    : door.body;
  if (state !== "future") {
    markOpened(door);
    const card = document.querySelector("#today-card");
    const launch = document.querySelector("#today-launch");
    const popHost = host?.isConnected ? host : launch;
    popHost?.classList.add("door-pop");
    window.setTimeout(() => popHost?.classList.remove("door-pop"), 500);
    burst(card, ["✦", "❄", "♥"]);
    popFrom(event, ["✦", "❄", "🎁"]);
    blip("door");
    dialog.addEventListener("close", () => flash(doorScrollTarget(door)), { once: true });
  } else {
    blip("tap");
  }
  if (!dialog.open) dialog.showModal();
}

function renderComps() {
  const now = new Date();
  const root = document.querySelector("#comp-list");
  root.replaceChildren();
  const ordered = [
    ...COMPS.filter((comp) => compStatus(comp, now) === "open"),
    ...COMPS.filter((comp) => compStatus(comp, now) !== "open"),
  ];
  for (const comp of ordered) {
    const status = compStatus(comp, now);
    const card = document.createElement("article");
    card.className = `comp comp-${status}`;
    const when = document.createElement("p");
    when.className = "comp-when";
    when.textContent = `${comp.emoji} ${comp.when}`;
    const title = document.createElement("h3");
    title.textContent = comp.name;
    const dates = document.createElement("p");
    dates.className = "comp-dates";
    dates.textContent = `Opens ${monthDay(comp.start)} · closes ${monthDay(comp.end)} at 11:59 PM EST`;
    const blurb = document.createElement("p");
    blurb.textContent = comp.blurb;
    card.append(when, title, dates, blurb);
    if (status === "open") {
      const clock = document.createElement("p");
      clock.className = "comp-clock";
      clock.dataset.close = String(zonedTime(comp.end, 23, 59, 59).getTime());
      card.append(clock);
    }
    const badge = document.createElement("p");
    badge.className = `status status-${status}`;
    badge.textContent = STATUS_LABEL[status];
    const enter = document.createElement("a");
    enter.className = "text-link";
    enter.href = "#join";
    enter.textContent = "How to enter";
    card.append(badge, enter);
    root.append(card);
  }
  paintCompClocks(now);
}

function renderPrizes() {
  const root = document.querySelector("#podium");
  root.replaceChildren();
  for (const prize of PRIZES) {
    const card = document.createElement("article");
    card.className = `prize prize-${prize.place}`;
    const place = document.createElement("p");
    place.className = "place-flag";
    place.textContent = prize.place;
    const title = document.createElement("h3");
    title.textContent = prize.name;
    const list = document.createElement("ul");
    for (const line of prize.lines) {
      const li = document.createElement("li");
      li.textContent = line;
      list.append(li);
    }
    card.append(place, title, list);
    root.append(card);
  }
}

function renderRules() {
  const list = document.querySelector("#rules-list");
  list.replaceChildren();
  for (const rule of RULES) {
    const li = document.createElement("li");
    li.textContent = rule;
    list.append(li);
  }
}

function paintTotal(pop) {
  const { total, parts } = displayScore();
  const score = document.querySelector("#lp-total");
  score.textContent = String(total);
  const mini = document.querySelector("#lp-mini");
  if (mini) mini.textContent = String(total);
  if (pop && !reduce) {
    score.classList.remove("pop");
    void score.offsetWidth;
    score.classList.add("pop");
  }
  document.querySelector("#lp-parts").textContent = parts.length
    ? parts.map((part) => `${part.label} +${part.pts}`).join(" · ")
    : "Check what you have done. This stays on this phone. Mods verify the real total.";
  document.querySelector("#pace").textContent = paceLine(total, todayKey());
  document.querySelector("#tier-fill").style.width = `${Math.max(0, Math.min(100, (total / 150) * 100))}%`;
  const names = document.querySelector("#tier-names");
  names.replaceChildren();
  for (const tier of ESTIMATE_TIERS) {
    const li = document.createElement("li");
    li.className = total >= tier.lp ? "got" : "";
    li.textContent = `${tier.lp} ${tier.name}`;
    names.append(li);
  }
  const state = loadState();
  for (const group of TALLY_GROUPS) {
    const el = document.querySelector(`[data-group-pts="${group.id}"]`);
    if (el) el.textContent = `${groupPoints(group, state)} LP`;
  }
  paintCheckin();
}

function paintCheckin() {
  const button = document.querySelector("#checkin");
  const claimed = loadHabits().checkins.includes(todayKey());
  button.disabled = claimed;
  button.textContent = claimed ? "Checked in" : "Claim today’s +2";
}

function syncTally() {
  const state = loadState();
  for (const input of document.querySelectorAll("#tally-groups input[data-id]")) {
    input.checked = Boolean(clampCount({ kind: "check" }, state[input.dataset.id]));
  }
  for (const output of document.querySelectorAll("#tally-groups output[data-id]")) {
    const item = items.find((entry) => entry.id === output.dataset.id);
    output.textContent = String(clampCount(item, state[output.dataset.id]));
  }
  paintTotal();
}

function renderTally() {
  const root = document.querySelector("#tally-groups");
  root.classList.remove("skel-rows");
  root.removeAttribute("aria-busy");
  root.replaceChildren();
  for (const group of TALLY_GROUPS) {
    const details = document.createElement("details");
    details.className = "tally-group";
    if (group.id === "daily") details.open = true;
    const summary = document.createElement("summary");
    const name = document.createElement("span");
    name.textContent = group.title;
    const pts = document.createElement("span");
    pts.className = "group-pts";
    pts.dataset.groupPts = group.id;
    pts.textContent = "0 LP";
    summary.append(name, pts);
    const rows = document.createElement("div");
    rows.className = "tally-rows";
    for (const item of group.items) {
      const row = document.createElement("div");
      row.className = "tally-row";
      const copy = document.createElement(item.kind === "check" ? "label" : "div");
      copy.className = "tally-copy";
      if (item.kind === "check") copy.htmlFor = `tally-${item.id}`;
      const strong = document.createElement("strong");
      strong.textContent = item.label;
      const small = document.createElement("small");
      small.textContent = item.id === "gifts" ? item.hint : `+${item.points} LP${item.kind === "check" ? "" : " each"} · ${item.hint}`;
      if (item.id === "gifts") small.className = "gift-rate";
      if (item.kind === "check") small.textContent = `+${item.points} LP · ${item.hint}`;
      copy.append(strong, small);
      const control = document.createElement("div");
      control.className = "tally-control";
      if (item.kind === "check") {
        const input = document.createElement("input");
        input.type = "checkbox";
        input.id = `tally-${item.id}`;
        input.dataset.id = item.id;
        control.append(input);
      } else {
        const stepper = document.createElement("div");
        stepper.className = "stepper";
        stepper.setAttribute("role", "group");
        stepper.setAttribute("aria-label", item.label);
        const down = document.createElement("button");
        down.type = "button";
        down.dataset.step = "-1";
        down.dataset.id = item.id;
        down.setAttribute("aria-label", `Fewer for ${item.label}`);
        down.textContent = "−";
        const output = document.createElement("output");
        output.dataset.id = item.id;
        output.setAttribute("aria-label", item.label);
        const up = document.createElement("button");
        up.type = "button";
        up.dataset.step = "1";
        up.dataset.id = item.id;
        up.setAttribute("aria-label", `More for ${item.label}`);
        up.textContent = "+";
        stepper.append(down, output, up);
        control.append(stepper);
      }
      row.append(copy, control);
      rows.append(row);
    }
    details.append(summary, rows);
    root.append(details);
  }
  syncTally();
}

function onTallyClick(event) {
  const btn = event.target.closest("[data-step]");
  if (!btn) return;
  const item = items.find((entry) => entry.id === btn.dataset.id);
  const state = loadState();
  state[item.id] = clampCount(item, (Number(state[item.id]) || 0) + Number(btn.dataset.step));
  saveState(state);
  const output = btn.parentElement.querySelector("output");
  if (output) {
    output.classList.remove("pop");
    void output.offsetWidth;
    output.classList.add("pop");
  }
  floatBit(btn.parentElement, Number(btn.dataset.step) > 0 ? "🎁" : "❄");
  popFrom(event, Number(btn.dataset.step) > 0 ? ["🎁", "✦"] : ["❄"]);
  blip(Number(btn.dataset.step) > 0 ? "plus" : "minus");
  syncTally();
  paintTotal(true);
}

function onTallyChange(event) {
  const input = event.target;
  if (!input.dataset?.id) return;
  const state = loadState();
  state[input.dataset.id] = input.checked ? 1 : 0;
  saveState(state);
  if (input.checked) {
    floatBit(input.closest(".tally-row") || input, "🎁");
    blip("plus");
  } else {
    blip("minus");
  }
  paintTotal(true);
}

function renderSubs() {
  const subs = Math.max(0, Number(standings.subs) || 0);
  const count = document.querySelector("#sub-count");
  count.textContent = String(subs);
  count.classList.remove("pop");
  if (!reduce) {
    void count.offsetWidth;
    count.classList.add("pop");
  }
  const pct = Math.max(0, Math.min(100, (subs / 150) * 100));
  document.querySelector("#sub-fill").style.width = `${pct}%`;
  document.querySelector("#top-sub-count").textContent = String(subs);
  document.querySelector("#top-sub-fill").style.width = `${pct}%`;
  const walker = document.querySelector("#thermo-walker");
  if (walker) walker.style.left = `clamp(12px, ${pct}%, calc(100% - 12px))`;
  document.querySelector("#top-subs").classList.remove("is-loading");
  const meter = document.querySelector("#sub-meter");
  meter.setAttribute("aria-valuenow", String(Math.min(subs, 150)));
  const seen = Number(localStorage.getItem(SUB_SEEN) || 0);
  const reached = SUB_MARKS.filter((mark) => subs >= mark);
  const top = reached.length ? reached[reached.length - 1] : 0;
  const cheer = document.querySelector("#sub-cheer");
  if (top > seen) {
    localStorage.setItem(SUB_SEEN, String(top));
    cheer.hidden = false;
    cheer.textContent = top === 150 ? "150 subs. The pile is full." : `${top} subs. That milestone just lit up.`;
    burst(meter, ["🎁", "✦", "❄"]);
    const box = meter.getBoundingClientRect();
    popAt(box.left + box.width * (pct / 100), box.top, ["🎁", "✦", "❄"]);
    blip("cheer");
  } else if (top >= 150) {
    cheer.hidden = false;
    cheer.textContent = "150 subs. The pile is full.";
  } else if (top > 0) {
    cheer.hidden = false;
    cheer.textContent = `${top} subs reached. The next mark is still ahead.`;
  }
  const marks = document.querySelector("#mile-marks");
  marks.replaceChildren();
  for (const milestone of MILESTONES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `mile${subs >= milestone.subs ? " got" : ""}`;
    btn.style.left = `${(milestone.subs / 150) * 100}%`;
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", "mile-detail");
    btn.setAttribute("aria-label", `${milestone.subs} subs. ${milestone.title}`);
    const dot = document.createElement("span");
    dot.className = "mile-dot";
    dot.setAttribute("aria-hidden", "true");
    const at = document.createElement("span");
    at.className = "mile-at";
    at.textContent = String(milestone.subs);
    btn.append(dot, at);
    btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") === "true";
      for (const other of marks.querySelectorAll(".mile")) other.setAttribute("aria-expanded", "false");
      const detail = document.querySelector("#mile-detail");
      if (open) {
        detail.hidden = true;
        detail.replaceChildren();
        return;
      }
      btn.setAttribute("aria-expanded", "true");
      detail.hidden = false;
      detail.replaceChildren();
      const heading = document.createElement("strong");
      heading.textContent = subs >= milestone.subs
        ? `${milestone.subs} subs · unlocked`
        : `${milestone.subs} subs`;
      const name = document.createElement("strong");
      name.textContent = milestone.title;
      const body = document.createElement("p");
      body.textContent = milestone.body;
      detail.append(heading, name, body);
    });
    marks.append(btn);
  }
}

function sortedEntries() {
  return (standings.entries || [])
    .slice()
    .sort((a, b) => (Number(b.lp) || 0) - (Number(a.lp) || 0));
}

function setFindEnabled(on) {
  document.querySelector("#find-name").disabled = !on;
  document.querySelector("#find-submit").disabled = !on;
  document.querySelector("#find-hint").hidden = on;
}

function renderBoard() {
  const root = document.querySelector("#board");
  const updated = document.querySelector("#board-updated");
  root.classList.remove("skeleton");
  root.replaceChildren();
  const entries = sortedEntries();
  updated.textContent = standings.updated ? `Updated ${standings.updated}` : "";
  setFindEnabled(entries.length > 0);
  if (!entries.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    const mark = document.createElement("div");
    mark.className = "empty-mark";
    mark.setAttribute("aria-hidden", "true");
    mark.textContent = "🎁";
    const title = document.createElement("p");
    title.className = "empty-title";
    title.textContent = "First standings Sunday, Dec 6.";
    const note = document.createElement("p");
    note.className = "empty";
    note.textContent = "The Nice List is empty until the mods post Sunday’s standings. Names show up here after that.";
    empty.append(mark, title, note);
    root.append(empty);
    return;
  }
  const list = document.createElement("ol");
  list.className = "board-list";
  entries.forEach((entry, index) => {
    const li = document.createElement("li");
    li.innerHTML = `<span class="place">${index + 1}</span><span class="who">${escapeHtml(entry.name || "???")}</span><span class="lp">${Number(entry.lp) || 0} LP</span>`;
    list.append(li);
  });
  root.append(list);
}

async function loadStandings() {
  const response = await fetch("/standings.json", { cache: "no-store" });
  if (!response.ok) throw new Error("standings");
  standings = await response.json();
  const banner = document.querySelector("#announce");
  if (standings.announcement) {
    banner.hidden = false;
    banner.textContent = standings.announcement;
  }
  renderSubs();
  renderBoard();
}

function onFind(event) {
  event.preventDefault();
  const name = String(new FormData(event.target).get("name") || "").trim().toLowerCase();
  const out = document.querySelector("#find-result");
  if (!name) {
    out.textContent = "Type a Twitch name.";
    return;
  }
  const entries = sortedEntries();
  if (!entries.length) {
    out.textContent = "Nothing posted yet. First update is Sunday, December 6.";
    return;
  }
  const index = entries.findIndex((entry) => String(entry.name || "").toLowerCase() === name);
  if (index === -1) {
    out.textContent = "Not on the list yet. Points show up after a mod checks them.";
    return;
  }
  out.textContent = `${index + 1}. ${entries[index].name} · ${Number(entries[index].lp) || 0} LP`;
}

function registrationLine() {
  const name = document.querySelector("#reg-name").value.trim().replace(/\s+/g, " ");
  return name ? `Twitch username: ${name}` : "Twitch username:";
}

function applyTheme(mode) {
  const dark = mode === "dark";
  document.body.classList.toggle("theme-dark", dark);
  const button = document.querySelector("#theme-toggle");
  button.textContent = dark ? "Day" : "Night";
  button.setAttribute("aria-pressed", dark ? "true" : "false");
  document.querySelector('meta[name="theme-color"]').setAttribute("content", dark ? "#140c10" : "#fff6ee");
}

function applySnow(on) {
  document.body.classList.toggle("snow-off", !on);
  const button = document.querySelector("#snow-toggle");
  button.textContent = on ? "Snow on" : "Snow off";
  button.setAttribute("aria-pressed", on ? "true" : "false");
}

function snow() {
  if (reduce) return;
  const layer = document.querySelector("#snow");
  for (let i = 0; i < 16; i += 1) {
    const flake = document.createElement("span");
    flake.className = "flake";
    flake.textContent = "✦";
    flake.style.left = `${Math.random() * 100}%`;
    flake.style.animationDuration = `${9 + Math.random() * 11}s`;
    flake.style.animationDelay = `${-Math.random() * 14}s`;
    flake.style.fontSize = `${8 + Math.random() * 10}px`;
    flake.style.opacity = String(0.28 + Math.random() * 0.45);
    layer.append(flake);
  }
}

const portraitTaps = [];

function onPortrait(event) {
  const nowMs = Date.now();
  portraitTaps.push(nowMs);
  while (portraitTaps.length && nowMs - portraitTaps[0] > 1600) portraitTaps.shift();
  const habits = loadHabits();
  const whisper = document.querySelector("#whisper");
  if (portraitTaps.length >= 5 && !habits.egg) {
    habits.egg = true;
    saveHabits(habits);
    whisper.textContent = "Five taps. Lex blinked. +5 on this phone only.";
    burst(event.currentTarget, ["♥", "✦", "🎁"]);
    popFrom(event, ["♥", "✦", "🎁"]);
    blip("cheer");
    paintTotal(true);
    portraitTaps.length = 0;
    return;
  }
  const key = todayKey();
  const door = DOORS.find((item) => `2026-12-${String(item.day).padStart(2, "0")}` === key);
  whisper.textContent = door && whisperAt % 2 === 0 ? door.title : WHISPERS[whisperAt % WHISPERS.length];
  whisperAt += 1;
  burst(event.currentTarget);
  blip("tap");
}

function watchSections() {
  const sections = [...document.querySelectorAll("main section[id], #calendar")];
  const links = [...document.querySelectorAll(".nav a[href^='#'], .dock a[href^='#']")];
  const tops = new Map();
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      tops.set(entry.target.id, entry.isIntersecting ? entry.boundingClientRect.top : null);
    }
    let current = null;
    let best = Infinity;
    for (const [id, top] of tops) {
      if (top == null || top > window.innerHeight * 0.55) continue;
      const dist = Math.abs(top - 70);
      if (dist < best) {
        best = dist;
        current = id;
      }
    }
    for (const link of links) {
      const id = link.getAttribute("href").slice(1);
      const on = id === current;
      link.classList.toggle("is-active", on);
      if (on) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  }, { rootMargin: "-8% 0px -45% 0px", threshold: [0.1, 0.25, 0.5] });
  for (const section of sections) observer.observe(section);
}

function watchScore() {
  const tally = document.querySelector("#tally");
  const score = document.querySelector("#tally-score");
  const mini = document.querySelector("#tally-mini");
  let shown = false;
  let frame = 0;
  const update = () => {
    frame = 0;
    const headerBottom = document.querySelector(".topbar").getBoundingClientRect().bottom;
    const scoreBox = score.getBoundingClientRect();
    const tallyBox = tally.getBoundingClientRect();
    const tallyVisible = tallyBox.bottom > headerBottom + 32 && tallyBox.top < window.innerHeight - 24;
    if (!tallyVisible) shown = false;
    else if (!shown && scoreBox.bottom < headerBottom - 8) shown = true;
    else if (shown && scoreBox.bottom > headerBottom + 80) shown = false;
    if (mini.hidden === !shown) return;
    mini.hidden = !shown;
  };
  window.addEventListener("scroll", () => {
    if (frame) return;
    frame = window.requestAnimationFrame(update);
  }, { passive: true });
  window.addEventListener("resize", update);
  update();
}

function init() {
  applyTheme(localStorage.getItem(THEME) === "dark" ? "dark" : "light");
  const snowOn = localStorage.getItem(SNOW) !== "off" && !reduce;
  applySnow(snowOn);
  if (snowOn) snow();

  tick();
  setInterval(tick, 1000);
  renderToday();
  renderCalendar();
  renderComps();
  renderPrizes();
  renderRules();
  renderTally();
  mountPlatformIcons(document);

  document.querySelector("#tally-groups").addEventListener("click", onTallyClick);
  document.querySelector("#tally-groups").addEventListener("change", onTallyChange);
  document.querySelector("#reset-tally").addEventListener("click", () => {
    if (!window.confirm("Clear your estimate on this phone?")) return;
    localStorage.removeItem(STORAGE);
    syncTally();
    renderToday();
  });
  document.querySelector("#checkin").addEventListener("click", (event) => {
    const habits = loadHabits();
    const key = todayKey();
    if (habits.checkins.includes(key)) return;
    habits.checkins.push(key);
    saveHabits(habits);
    paintTotal(true);
    renderToday();
    burst(event.currentTarget, ["🎁", "✦"]);
    popFrom(event, ["🎁", "✦", "❄"]);
    blip("cheer");
  });
  document.querySelector("#copy-share").addEventListener("click", async (event) => {
    const button = event.currentTarget;
    const { total } = displayScore();
    const text = `My Lexmas 2026 estimate is ${total} LP. Official points are whatever the mods verify. https://lexmas.fun`;
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = "Copied";
    } catch {
      button.textContent = "Select the card";
    }
  });
  document.querySelector("#theme-toggle").addEventListener("click", () => {
    const next = document.body.classList.contains("theme-dark") ? "light" : "dark";
    localStorage.setItem(THEME, next);
    applyTheme(next);
  });
  document.querySelector("#snow-toggle").addEventListener("click", () => {
    const on = document.body.classList.contains("snow-off");
    localStorage.setItem(SNOW, on ? "on" : "off");
    applySnow(on);
    if (on && !document.querySelector("#snow").childElementCount) snow();
    blip("tap");
  });
  const soundButton = document.querySelector("#sound-toggle");
  syncSoundButton(soundButton);
  soundButton.addEventListener("click", () => {
    toggleSound();
    syncSoundButton(soundButton);
    blip("tap");
  });
  document.addEventListener("pointerdown", (event) => {
    const toggle = event.target.closest?.("#sound-toggle");
    if (!toggle && musicEnabled()) armMusic();
    const hit = event.target.closest?.("a, button");
    if (!hit || toggle) return;
    if (hit.closest(".door, .stepper, #checkin, #portrait, #snow-toggle, .mile")) return;
    blip("tap");
  });
  document.querySelector("#show-all-days").addEventListener("click", () => {
    calOpen = !calOpen;
    syncCalToggle();
  });
  document.querySelector('.dock a[href="#calendar"]')?.addEventListener("click", () => {
    calOpen = true;
    syncCalToggle();
  });
  document.querySelector("#reg-name").addEventListener("input", () => {
    document.querySelector("#reg-preview").textContent = registrationLine();
  });
  document.querySelector("#copy-reg").addEventListener("click", async (event) => {
    const button = event.currentTarget;
    try {
      await navigator.clipboard.writeText(`${registrationLine()}\n`);
      button.textContent = "Copied";
    } catch {
      button.textContent = "Select the line above";
    }
  });
  document.addEventListener("click", (event) => {
    const menu = document.querySelector("#settings");
    if (menu?.open && !menu.contains(event.target)) menu.open = false;
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const menu = document.querySelector("#settings");
    if (menu?.open) menu.open = false;
  });
  const footer = document.querySelector("#footer");
  const peek = document.querySelector("#peek");
  if (footer && peek && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      peek.classList.toggle("is-in", entries.some((entry) => entry.isIntersecting));
    }, { threshold: 0.45 });
    observer.observe(footer);
  }
  watchSections();
  watchScore();
  document.querySelector("#find-form").addEventListener("submit", onFind);
  document.querySelector("#portrait").addEventListener("click", onPortrait);

  loadStandings().catch(() => {
    const board = document.querySelector("#board");
    board.classList.remove("skeleton");
    board.textContent = "The Nice List will show here once it is posted.";
    document.querySelector("#top-subs").classList.remove("is-loading");
    setFindEnabled(false);
  });
}

init();
