const KEY = "lexmas-sound";
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const TRACKS = [
  "/music/xmas-jingle-bells.mp3",
  "/music/xmas-deck-the-halls.mp3",
  "/music/xmas-we-wish.mp3",
  "/music/xmas-joy-to-the-world.mp3",
  "/music/xmas-silent-night.mp3",
  "/music/xmas-o-christmas-tree.mp3",
  "/music/xmas-hark-the-herald.mp3",
  "/music/xmas-god-rest-ye.mp3",
  "/music/xmas-up-on-the-housetop.mp3",
  "/music/xmas-waltz-of-the-flowers.mp3",
  "/music/xmas-o-holy-night.mp3",
  "/music/xmas-the-first-noel.mp3",
  "/music/xmas-angels-we-have-heard.mp3",
  "/music/xmas-o-little-town.mp3",
  "/music/xmas-good-king-wenceslas.mp3",
  "/music/xmas-midnight-clear.mp3",
  "/music/xmas-away-in-a-manger.mp3",
  "/music/xmas-auld-lang-syne.mp3",
];

const NOTES = {
  tap: [880],
  plus: [988, 1318],
  minus: [494],
  door: [784, 988, 1318],
  cheer: [880, 1175, 1568, 2093],
};

let audio = null;
let order = [];
let index = 0;
let ctx = null;

export function musicEnabled() {
  return localStorage.getItem(KEY) === "on";
}

export function soundEnabled() {
  if (musicEnabled()) return true;
  return !reduce;
}

function shuffle(list) {
  const next = list.slice();
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

function context() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = ctx || new AC();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

export function blip(kind = "tap") {
  if (!soundEnabled()) return;
  const audioCtx = context();
  if (!audioCtx) return;
  const notes = NOTES[kind] || NOTES.tap;
  const now = audioCtx.currentTime;
  notes.forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = i % 2 ? "triangle" : "sine";
    osc.frequency.value = freq;
    const t = now + i * 0.06;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.05, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + 0.24);
  });
  if (audio && !audio.paused) {
    audio.volume = 0.12;
    window.setTimeout(() => {
      if (audio && musicEnabled() && !audio.paused) audio.volume = 0.32;
    }, 420);
  }
}

function nextTrack() {
  if (!order.length || !musicEnabled()) return;
  index = (index + 1) % order.length;
  audio.src = order[index];
  audio.play().catch(() => {});
}

export function armMusic() {
  if (!musicEnabled()) return;
  if (!audio) {
    order = shuffle(TRACKS);
    index = 0;
    audio = new Audio(order[0]);
    audio.id = "lexmas-music";
    audio.hidden = true;
    audio.preload = "auto";
    audio.volume = 0.32;
    audio.setAttribute("aria-hidden", "true");
    audio.addEventListener("ended", nextTrack);
    document.body.append(audio);
  }
  if (!audio.paused) return;
  audio.play().catch(() => {});
}

export function toggleSound() {
  const next = !musicEnabled();
  localStorage.setItem(KEY, next ? "on" : "off");
  if (!next) {
    audio?.pause();
    return false;
  }
  armMusic();
  return true;
}

export function syncSoundButton(button) {
  if (!button) return;
  const on = musicEnabled();
  button.textContent = on ? "Music on" : "Music";
  button.setAttribute("aria-pressed", on ? "true" : "false");
  button.setAttribute("aria-label", on ? "Turn the Christmas music off" : "Turn the Christmas music on");
}
