import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { COMPS, DOORS, TALLY_GROUPS } from "../src/data.js";
import { compStatus, doorState, nyParts, zonedTime } from "../src/calendar.js";
import { tallyTotal } from "../src/tally.js";
import { doorStreak, paceLine } from "../src/habits.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

test("December 1 2026 noon New York is Tuesday and door 1", () => {
  const now = zonedTime("2026-12-01", 12, 0, 0);
  const parts = nyParts(now);
  assert.equal(parts.key, "2026-12-01");
  assert.equal(parts.hour, 12);
  assert.equal(parts.weekday, "Tue");
  assert.equal(doorState(1, now), "today");
  assert.equal(doorState(2, now), "future");
  assert.equal(compStatus(COMPS[0], now), "open");
  assert.equal(compStatus(COMPS[1], now), "upcoming");
});

test("week 1 closes Saturday night and Sunday is winner day", () => {
  const late = zonedTime("2026-12-05", 23, 0, 0);
  assert.equal(compStatus(COMPS[0], late), "open");
  const sunday = zonedTime("2026-12-06", 10, 0, 0);
  assert.equal(compStatus(COMPS[0], sunday), "winner");
  assert.equal(doorState(6, sunday), "today");
  const monday = zonedTime("2026-12-07", 0, 30, 0);
  assert.equal(compStatus(COMPS[0], monday), "closed");
});

test("December 20 has a winner day and a new open competition", () => {
  const now = zonedTime("2026-12-20", 15, 0, 0);
  assert.equal(compStatus(COMPS[2], now), "winner");
  assert.equal(compStatus(COMPS[3], now), "open");
});

test("after close, every door is past and the card comp is wrapped", () => {
  const now = zonedTime("2027-01-02", 12, 0, 0);
  assert.equal(doorState(31, now), "past");
  assert.equal(compStatus(COMPS[3], now), "closed");
});

test("point math matches the public rates", () => {
  const allComps = { comp1: 1, comp2: 1, comp3: 1, comp4: 1 };
  assert.equal(tallyTotal(TALLY_GROUPS, allComps).total, 60);
  assert.equal(tallyTotal(TALLY_GROUPS, { santa: 4 }).total, 20);
  assert.equal(tallyTotal(TALLY_GROUPS, { gifts: 5 }).total, 25);
  const gifts = TALLY_GROUPS.flatMap((group) => group.items).find((item) => item.id === "gifts");
  assert.equal(gifts.points, 5);
  assert.match(gifts.hint, /5 gifted subs → \+25 LP/);
  assert.equal(tallyTotal(TALLY_GROUPS, { register: 1, socials: 1 }).total, 15);
  assert.equal(tallyTotal(TALLY_GROUPS, { chat: 2, attend: 1 }).total, 8);
});

test("door streak counts a live run and breaks when a day is missed", () => {
  assert.equal(doorStreak([], "2026-12-03"), 0);
  assert.equal(doorStreak(["2026-12-01", "2026-12-02", "2026-12-03"], "2026-12-03"), 3);
  assert.equal(doorStreak(["2026-12-01", "2026-12-02"], "2026-12-03"), 2);
  assert.equal(doorStreak(["2026-12-01"], "2026-12-03"), 0);
  assert.equal(paceLine(31, "2026-12-01").includes("31"), true);
});

test("the calendar has all 31 public days and no secret prompts", () => {
  assert.equal(DOORS.length, 31);
  assert.deepEqual(
    DOORS.map((door) => door.day),
    Array.from({ length: 31 }, (_, i) => i + 1),
  );
});

test("built source does not contain mod-only names", () => {
  const banned = [
    "Santa's Rizz",
    "Santa’s Rizz",
    "Search History",
    "Santa's Cinema",
    "Santa’s Cinema",
    "Unfiltered Wrapped",
    "Secret Mod Chaos",
    "Ultimate Mod Takeover",
    "Pajama Party",
    "Lexmas Olympics",
    "Great Lexmas Quiz",
    "CONFIDENTIAL",
    "do not reveal",
  ];
  const files = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "node_modules" || entry.name === "dist" || entry.name === "test") continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(js|html|css|json|txt|svg|toml)$/.test(entry.name)) files.push(full);
    }
  }
  walk(root);
  const blob = files.map((file) => fs.readFileSync(file, "utf8")).join("\n");
  for (const phrase of banned) {
    assert.equal(blob.includes(phrase), false, phrase);
  }
});
