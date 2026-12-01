/** Inline platform marks. Twitch, Kick, and Discord paths are the Simple Icons shapes. */

const NS = "http://www.w3.org/2000/svg";

function circle(cx, cy, r) {
  return `M ${cx - r} ${cy}a ${r} ${r} 0 1 0 ${r * 2} 0a ${r} ${r} 0 1 0 ${-r * 2} 0`;
}

export const PLATFORM_ICONS = {
  twitch: {
    d: "M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0 1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z",
  },
  kick: {
    evenodd: true,
    d: "M1.333 0h8v5.333H12V2.667h2.667V0h8v8H20v2.667h-2.667v2.666H20V16h2.667v8h-8v-2.667H12v-2.666H9.333V24h-8Z",
  },
  discord: {
    d: "M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.445.865-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.058a.082.082 0 0 0 .031.056 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.042-.106 13.107 13.107 0 0 0-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .078-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.055c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.331c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418Z",
  },
  streamelements: {
    d: "M12 1.4 14.7 7.1h-1.6v5.1h-2.2V7.1H9.3L12 1.4zM8.1 10.4 11 12.2v2.4H6.8L8.1 10.4zm7.8 0L12.9 12.2v2.4h4.2L15.9 10.4zM3.4 15.1c.4 4.1 4.1 7 8.6 7s8.2-2.9 8.6-7c-.7 2.7-4.3 4.6-8.6 4.6s-7.9-1.9-8.6-4.6z",
  },
  throne: {
    d: "M12 1.1 15.6 9.8 12 13.6 8.4 9.8 12 1.1zM5.2 7.2 7.8 13.4 5.2 16.8 2.6 13.4 5.2 7.2zM18.8 7.2 21.4 13.4 18.8 16.8 16.2 13.4 18.8 7.2z",
  },
  beacons: {
    d: [
      circle(8.3, 13.4, 5.15),
      circle(15.1, 8.2, 3.45),
      circle(19.7, 4.15, 1.7),
      circle(21.15, 10.7, 1.45),
      circle(17.35, 16.35, 2.05),
    ].join(""),
  },
};

export function platformFor(href) {
  let host = "";
  try {
    host = new URL(href, "https://www.lexmas.fun").hostname;
  } catch {
    return null;
  }
  if (host === "twitch.tv" || host.endsWith(".twitch.tv")) return "twitch";
  if (host === "kick.com" || host.endsWith(".kick.com")) return "kick";
  if (host.includes("discord")) return "discord";
  if (host === "streamelements.com" || host.endsWith(".streamelements.com")) return "streamelements";
  if (host === "throne.com" || host.endsWith(".throne.com")) return "throne";
  if (host === "beacons.ai" || host.endsWith(".beacons.ai")) return "beacons";
  return null;
}

export function platformIcon(name) {
  const spec = PLATFORM_ICONS[name];
  if (!spec || typeof document === "undefined") return null;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const path = document.createElementNS(NS, "path");
  path.setAttribute("fill", "currentColor");
  path.setAttribute("d", spec.d);
  if (spec.evenodd) path.setAttribute("fill-rule", "evenodd");
  svg.append(path);
  return svg;
}

export function mountPlatformIcons(root = document) {
  const nodes = [];
  if (root?.matches?.("[data-platform]")) nodes.push(root);
  if (root?.querySelectorAll) nodes.push(...root.querySelectorAll("[data-platform]"));
  for (const el of nodes) {
    if (el.querySelector("svg")) continue;
    const svg = platformIcon(el.dataset.platform);
    if (svg) el.prepend(svg);
  }
}
