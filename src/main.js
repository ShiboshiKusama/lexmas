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

const STORAGE = "lexmas-tally-v1";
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
    return;
  }
  const at = zonedTime(beat.date, beat.hour, beat.minute, beat.second);
  el.replaceChildren();
  const num = document.createElement("span");
  num.className = "count-num";
  num.textContent = formatRemaining(at - now);
  const label = document.createElement("span");
  label.className = "count-label";
  label.textContent = beat.label;
  el.append(num, label);
}

function renderToday() {
  const now = new Date();
  const card = document.querySelector("#today-card");
  const key = nyParts(now).key;
  card.replaceChildren();

  const kicker = document.createElement("p");
  kicker.className = "today-kicker";
  const title = document.createElement("h3");
  const body = document.createElement("p");

  if (key > "2026-12-31") {
    kicker.textContent = "Closed";
    title.textContent = "Lexmas 2026 is over";
    body.textContent = "Points locked on December 31. Grand prizes were announced January 1.";
  } else if (key < "2026-12-01") {
    kicker.textContent = "Not yet";
    title.textContent = "Doors open December 1";
    body.textContent = "Registration, the first competition, and the Nice List all start that day.";
  } else {
    const door = DOORS.find((item) => doorState(item.day, now) === "today");
    kicker.textContent = `Door ${door.day} · December ${door.day}`;
    title.textContent = door.title;
    body.textContent = door.body;
  }

  card.append(kicker, title, body);
}

function renderCalendar() {
  const now = new Date();
  const grid = document.querySelector("#cal");
  grid.replaceChildren();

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
    btn.append(num);
    btn.setAttribute(
      "aria-label",
      state === "future" ? `December ${door.day}, still shut` : `December ${door.day}: ${door.title}`,
    );
    btn.addEventListener("click", () => openDoor(door, state));
    grid.append(btn);
  }
}

function openDoor(door, state) {
  document.querySelector("#door-title").textContent = state === "future" ? `December ${door.day}` : door.title;
  document.querySelector("#door-body").textContent =
    state === "future" ? "This door opens that morning. No peeking." : door.body;
  document.querySelector("#door-dialog").showModal();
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

function paintTotal() {
  const { total, parts } = tallyTotal(TALLY_GROUPS, loadState());
  document.querySelector("#lp-total").textContent = String(total);
  document.querySelector("#lp-parts").textContent = parts.length
    ? parts.map((part) => `${part.label} +${part.pts}`).join(" · ")
    : "Check what you have done. This stays on this phone. Mods verify the real total.";
  const pill = document.querySelector("#lp-pill");
  pill.hidden = total === 0;
  pill.querySelector("strong").textContent = `${total} LP`;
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
        small.textContent = `+${item.points} LP each · ${item.hint}`;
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
  syncTally();
}

function onTallyChange(event) {
  const input = event.target;
  if (!input.dataset?.id) return;
  const state = loadState();
  state[input.dataset.id] = input.checked ? 1 : 0;
  saveState(state);
  paintTotal();
}

function renderSubs() {
  const subs = Math.max(0, Number(standings.subs) || 0);
  document.querySelector("#sub-count").textContent = String(subs);
  const pct = Math.max(0, Math.min(100, (subs / 150) * 100));
  document.querySelector("#sub-fill").style.width = `${pct}%`;
  const meter = document.querySelector("#sub-meter");
  meter.setAttribute("aria-valuenow", String(Math.min(subs, 150)));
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

function burst(host) {
  if (reduce) return;
  for (let i = 0; i < 8; i += 1) {
    const bit = document.createElement("span");
    bit.className = "floater";
    bit.textContent = i % 2 ? "♥" : "✦";
    bit.style.left = `${18 + Math.random() * 64}%`;
    bit.style.top = `${28 + Math.random() * 36}%`;
    host.append(bit);
    bit.addEventListener("animationend", () => bit.remove());
  }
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

function init() {
  tick();
  setInterval(tick, 1000);
  renderToday();
  renderCalendar();
  renderComps();
  renderPrizes();
  renderRules();
  renderTally();
  snow();

  document.querySelector("#tally-groups").addEventListener("click", onTallyClick);
  document.querySelector("#tally-groups").addEventListener("change", onTallyChange);
  document.querySelector("#reset-tally").addEventListener("click", () => {
    if (!window.confirm("Clear your estimate on this phone?")) return;
    localStorage.removeItem(STORAGE);
    syncTally();
  });
  document.querySelector("#find-form").addEventListener("submit", onFind);
  document.querySelector("#portrait").addEventListener("click", (event) => {
    document.querySelector("#whisper").textContent = WHISPERS[whisperAt % WHISPERS.length];
    whisperAt += 1;
    burst(event.currentTarget);
  });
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
    document.querySelector("#board").textContent = "The Nice List will show here once it is posted.";
  });
}

init();
