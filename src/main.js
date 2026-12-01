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

const STORAGE = "lexmas-tally-v1";
const HABITS = "lexmas-habits-v1";
const THEME = "lexmas-theme";
const SNOW = "lexmas-snow";
const SUB_SEEN = "lexmas-sub-seen";
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const items = TALLY_GROUPS.flatMap((group) => group.items);

let standings = { subs: 0, entries: [], updated: null, announcement: null };
let whisperAt = 0;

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
  for (let i = 0; i < 8; i += 1) {
    floatBit(host, symbols[i % symbols.length]);
  }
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

function tick() {
  const now = new Date();
  const beat = nextBeat(BEATS, now);
  const el = document.querySelector("#countdown");
  if (!beat) {
    el.textContent = "Grand prizes are out. Thank you for playing.";
    paintSticky();
    return;
  }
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
  paintSticky();
}

function paintSticky() {
  const now = new Date();
  const key = nyParts(now).key;
  const door = DOORS.find((item) => doorState(item.day, now) === "today");
  const opened = loadHabits().opened.includes(key);
  const doorEl = document.querySelector("#sticky-door");
  if (door) doorEl.textContent = opened ? `Door ${door.day} · opened` : `Door ${door.day} · ready`;
  else doorEl.textContent = key < "2026-12-01" ? "Opens Dec 1" : "Doors closed";

  const beat = nextBeat(BEATS, now);
  const when = document.querySelector("#sticky-when");
  if (!beat) {
    when.textContent = "All wrapped";
    when.classList.remove("is-urgent");
  } else {
    const left = zonedTime(beat.date, beat.hour, beat.minute, beat.second) - now;
    const short = beat.label
      .replace(" entries close", " closes")
      .replace("First Nice List update", "Nice List")
      .replace("Nice List update", "Nice List")
      .replace("Final competition winners", "Winners")
      .replace("Grand prize announcement", "Prizes");
    when.textContent = `${formatRemaining(left)} · ${short}`;
    when.classList.toggle("is-urgent", left < 24 * 60 * 60 * 1000);
  }
  document.querySelector("#sticky-lp").textContent = `${displayScore().total} LP`;
}

function doorHint(door, state, now) {
  if (state === "future") return "Locked";
  if (state === "today") {
    const comp = COMPS.find((item) => item.end === nyParts(now).key);
    if (comp) return "Closes tonight";
    return "Open";
  }
  if (door.list) return "Nice List";
  return "Look back";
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

function renderStreak() {
  const key = todayKey();
  const streak = doorStreak(loadHabits().opened, key);
  const el = document.querySelector("#streak");
  if (key < "2026-12-01" || key > "2026-12-31") {
    el.textContent = "";
    return;
  }
  el.textContent = streak
    ? `You’ve opened ${streak} day${streak === 1 ? "" : "s"} in a row.`
    : "Open today’s door to start a streak.";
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
  } else if (key < "2026-12-01") {
    kicker.textContent = "Not yet";
    title.textContent = "Doors open December 1";
    body.textContent = "Registration, the first competition, and the Nice List all start that day.";
    card.append(kicker, title, body);
  } else {
    const door = DOORS.find((item) => doorState(item.day, now) === "today");
    const opened = loadHabits().opened.includes(key);
    card.classList.add("glow");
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
    card.append(launch);
  }
  renderStreak();
  renderMission();
  paintSticky();
}

function renderCalendar() {
  const now = new Date();
  const grid = document.querySelector("#calendar");
  const strip = document.querySelector("#day-strip");
  grid.classList.remove("is-loading");
  grid.removeAttribute("aria-busy");
  grid.replaceChildren();
  strip.replaceChildren();

  for (const label of ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]) {
    const cell = document.createElement("div");
    cell.className = "dow";
    cell.textContent = label;
    grid.append(cell);
  }

  for (let i = 0; i < 2; i += 1) {
    const blank = document.createElement("div");
    blank.className = "cal-blank";
    grid.append(blank);
  }

  for (const door of DOORS) {
    const state = doorState(door.day, now);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `door door-${state}${door.list ? " door-list" : ""}`;
    const num = document.createElement("span");
    num.className = "door-num";
    num.textContent = String(door.day);
    const hint = doorHint(door, state, now);
    btn.dataset.hint = hint;
    btn.append(num);
    btn.setAttribute("aria-label", `December ${door.day}, ${hint}. ${state === "future" ? "Still shut." : door.title}`);
    btn.addEventListener("click", (event) => openDoor(door, state, btn, event));
    grid.append(btn);

    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = `chip chip-${state}`;
    chip.textContent = String(door.day);
    chip.title = hint;
    chip.setAttribute("aria-label", `December ${door.day}, ${hint}`);
    if (state === "today") chip.classList.add("chip-now");
    chip.addEventListener("click", (event) => {
      btn.scrollIntoView({ behavior: reduce ? "auto" : "smooth", inline: "center", block: "nearest" });
      openDoor(door, state, btn, event);
    });
    strip.append(chip);
  }
  const current = strip.querySelector(".chip-now");
  if (current) strip.scrollLeft = Math.max(0, current.offsetLeft - strip.clientWidth / 2);
}

function markOpened(door) {
  const habits = loadHabits();
  const key = `2026-12-${String(door.day).padStart(2, "0")}`;
  if (!habits.opened.includes(key)) {
    habits.opened.push(key);
    saveHabits(habits);
  }
  renderToday();
}

function flash(selector) {
  const el = document.querySelector(selector);
  if (!el) return;
  el.classList.add("flash");
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  window.setTimeout(() => el.classList.remove("flash"), 1400);
}

function openDoor(door, state, host, event) {
  const dialog = document.querySelector("#door-dialog");
  document.querySelector("#door-title").textContent = state === "future" ? `December ${door.day}` : door.title;
  document.querySelector("#door-body").textContent =
    state === "future" ? "This door opens that morning. No peeking." : door.body;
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
  for (const comp of COMPS) {
    const status = compStatus(comp, now);
    const card = document.createElement("article");
    card.className = `comp comp-${status}`;
    const when = document.createElement("p");
    when.className = "comp-when";
    when.textContent = `${comp.emoji} ${comp.when}`;
    const title = document.createElement("h3");
    title.textContent = comp.name;
    const blurb = document.createElement("p");
    blurb.textContent = comp.blurb;
    const badge = document.createElement("p");
    badge.className = `status status-${status}`;
    badge.textContent = STATUS_LABEL[status];
    card.append(when, title, blurb, badge);
    root.append(card);
  }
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
  if (pop && !reduce) {
    score.classList.remove("pop");
    void score.offsetWidth;
    score.classList.add("pop");
  }
  document.querySelector("#lp-parts").textContent = parts.length
    ? parts.map((part) => `${part.label} +${part.pts}`).join(" · ")
    : "Check what you have done. This stays on this phone. Mods verify the real total.";
  document.querySelector("#pace").textContent = paceLine(total, todayKey());
  const fill = document.querySelector("#tier-fill");
  fill.style.width = `${Math.max(0, Math.min(100, (total / 150) * 100))}%`;
  const names = document.querySelector("#tier-names");
  names.replaceChildren();
  for (const tier of ESTIMATE_TIERS) {
    const li = document.createElement("li");
    li.className = total >= tier.lp ? "got" : "";
    li.textContent = `${tier.lp} ${tier.name}`;
    names.append(li);
  }
  const shareTotal = document.querySelector("#share-total");
  shareTotal.textContent = `${total} LP`;
  document.querySelector("#share-line").textContent =
    total > 0 ? "Screenshot this card. The mods still verify the real total." : "Check a few boxes, then this card is worth a screenshot.";
  const pill = document.querySelector("#lp-pill");
  pill.hidden = total === 0;
  pill.querySelector("strong").textContent = `${total} LP`;
  paintCheckin();
  paintSticky();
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
    const field = document.createElement("fieldset");
    const legend = document.createElement("legend");
    legend.textContent = group.title;
    field.append(legend);
    for (const item of group.items) {
      const row = document.createElement("div");
      row.className = "tally-row";
      if (item.kind === "check") {
        const label = document.createElement("label");
        label.className = "check";
        const input = document.createElement("input");
        input.type = "checkbox";
        input.dataset.id = item.id;
        const text = document.createElement("span");
        const strong = document.createElement("strong");
        strong.textContent = item.label;
        const small = document.createElement("small");
        small.textContent = `+${item.points} LP · ${item.hint}`;
        text.append(strong, small);
        label.append(input, text);
        row.append(label);
      } else {
        const step = document.createElement("div");
        step.className = "step";
        const copy = document.createElement("div");
        const strong = document.createElement("strong");
        strong.textContent = item.label;
        const small = document.createElement("small");
        small.textContent = item.id === "gifts" ? item.hint : `+${item.points} LP each · ${item.hint}`;
        if (item.id === "gifts") small.className = "gift-rate";
        copy.append(strong, small);
        const stepper = document.createElement("div");
        stepper.className = "stepper";
        const down = document.createElement("button");
        down.type = "button";
        down.dataset.step = "-1";
        down.dataset.id = item.id;
        down.setAttribute("aria-label", `Fewer for ${item.label}`);
        down.textContent = "−";
        const output = document.createElement("output");
        output.dataset.id = item.id;
        const up = document.createElement("button");
        up.type = "button";
        up.dataset.step = "1";
        up.dataset.id = item.id;
        up.setAttribute("aria-label", `More for ${item.label}`);
        up.textContent = "+";
        stepper.append(down, output, up);
        step.append(copy, stepper);
        row.append(step);
      }
      field.append(row);
    }
    root.append(field);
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
    floatBit(input.closest(".check") || input, "🎁");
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
  if (walker) walker.style.left = `clamp(16px, ${pct}%, calc(100% - 14px))`;
  document.querySelector("#top-subs").classList.remove("is-loading");
  const meter = document.querySelector("#sub-meter");
  meter.setAttribute("aria-valuenow", String(Math.min(subs, 150)));
  const marks = document.querySelector("#meter-marks");
  marks.replaceChildren();
  for (const mark of SUB_MARKS) {
    const tick = document.createElement("span");
    tick.style.left = `${(mark / 150) * 100}%`;
    tick.className = subs >= mark ? "hit" : "";
    tick.textContent = String(mark);
    marks.append(tick);
  }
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
  const list = document.querySelector("#milestones");
  list.replaceChildren();
  for (const milestone of MILESTONES) {
    const li = document.createElement("li");
    li.className = subs >= milestone.subs ? "got" : "locked";
    const at = document.createElement("p");
    at.className = "m-at";
    at.textContent = subs >= milestone.subs ? `${milestone.subs} subs · unlocked` : `${milestone.subs} subs`;
    const title = document.createElement("h3");
    title.textContent = milestone.title;
    const body = document.createElement("p");
    body.textContent = milestone.body;
    li.append(at, title, body);
    list.append(li);
  }
}

function sortedEntries() {
  return (standings.entries || [])
    .slice()
    .sort((a, b) => (Number(b.lp) || 0) - (Number(a.lp) || 0));
}

function renderBoard() {
  const root = document.querySelector("#board");
  const updated = document.querySelector("#board-updated");
  root.classList.remove("skeleton");
  root.replaceChildren();
  const entries = sortedEntries();
  if (standings.updated) updated.textContent = `Updated ${standings.updated}`;
  else updated.textContent = "First update is Sunday, December 6.";

  if (!entries.length) {
    const stockings = document.createElement("div");
    stockings.className = "stockings";
    stockings.setAttribute("aria-hidden", "true");
    for (const place of ["1", "2", "3"]) {
      const sock = document.createElement("div");
      const num = document.createElement("span");
      num.textContent = place;
      sock.append(num);
      stockings.append(sock);
    }
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "The Nice List is empty until the mods post Sunday’s standings. Names show up here after that.";
    root.append(stockings, empty);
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

function renderMission() {
  const key = todayKey();
  const mission = document.querySelector("#mission");
  const banner = document.querySelector("#habit-banner");
  if (key < "2026-12-01" || key > "2026-12-31") {
    mission.hidden = true;
    banner.hidden = true;
    return;
  }
  const habits = loadHabits();
  const opened = habits.opened.includes(key);
  banner.hidden = opened;
  banner.textContent = opened ? "" : "You haven’t opened today’s door yet.";
  const comp = COMPS.find((item) => compStatus(item, new Date()) === "open");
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
  mission.hidden = false;
  mission.replaceChildren();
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
  mission.append(kicker, heading, copy, link);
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
  blip(habits.egg ? "tap" : "tap");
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

  document.querySelector("#tally-groups").addEventListener("click", onTallyClick);
  document.querySelector("#tally-groups").addEventListener("change", onTallyChange);
  document.querySelector("#reset-tally").addEventListener("click", () => {
    if (!window.confirm("Clear your estimate on this phone?")) return;
    localStorage.removeItem(STORAGE);
    syncTally();
    renderMission();
  });
  document.querySelector("#checkin").addEventListener("click", (event) => {
    const habits = loadHabits();
    const key = todayKey();
    if (habits.checkins.includes(key)) return;
    habits.checkins.push(key);
    saveHabits(habits);
    paintTotal(true);
    renderMission();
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
    if (hit.closest(".door, .chip, .stepper, #checkin, #portrait, #snow-toggle")) return;
    blip("tap");
  });
  const lines = ["Fluffing the snow…", "Warming the cocoa…", "Herding reindeer…"];
  let lineAt = 0;
  const lineNode = document.querySelector("#loader-line");
  const lineTimer = window.setInterval(() => {
    if (!lineNode || document.querySelector("#page-loader")?.hidden) {
      window.clearInterval(lineTimer);
      return;
    }
    lineAt = (lineAt + 1) % lines.length;
    lineNode.textContent = lines[lineAt];
  }, 850);
  const footer = document.querySelector("#footer");
  const peek = document.querySelector("#peek");
  if (footer && peek && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.some((entry) => entry.isIntersecting);
      peek.classList.toggle("is-in", visible);
    }, { threshold: 0.45 });
    observer.observe(footer);
  }
  if (!reduce && window.matchMedia("(pointer: fine)").matches) {
    let ticking = false;
    window.addEventListener("scroll", () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        document.documentElement.style.setProperty("--scroll", String(window.scrollY));
        ticking = false;
      });
    }, { passive: true });
  }
  document.querySelector("#find-form").addEventListener("submit", onFind);
  document.querySelector("#portrait").addEventListener("click", onPortrait);
  document.querySelector("#copy-reg").addEventListener("click", async (event) => {
    const button = event.currentTarget;
    try {
      await navigator.clipboard.writeText("Twitch username:\n");
      button.textContent = "Copied";
    } catch {
      button.textContent = "Select the line above";
    }
  });

  loadStandings().catch(() => {
    const board = document.querySelector("#board");
    board.classList.remove("skeleton");
    board.textContent = "The Nice List will show here once it is posted.";
    document.querySelector("#top-subs").classList.remove("is-loading");
  }).finally(hideLoader);
}

const loaderStarted = performance.now();

function hideLoader() {
  const loader = document.querySelector("#page-loader");
  if (!loader || loader.hidden) return;
  const wait = reduce ? 0 : Math.max(0, 2200 - (performance.now() - loaderStarted));
  window.setTimeout(() => {
    loader.hidden = true;
  }, wait);
}

init();
