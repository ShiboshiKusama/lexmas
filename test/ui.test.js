import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LINKS } from "../src/data.js";
import { PLATFORM_ICONS, platformFor } from "../src/icons.js";
import { canonicalRedirect } from "../server.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

test("platform links keep an official mark", () => {
  for (const href of Object.values(LINKS)) {
    const name = platformFor(href);
    assert.ok(name, href);
    assert.ok(PLATFORM_ICONS[name]?.d, name);
  }
  assert.equal(platformFor("https://www.twitch.tv/subs/unfilteredalexis"), "twitch");
  assert.equal(platformFor("https://kick.com/unfilteredalexis"), "kick");
  assert.equal(platformFor(LINKS.discord), "discord");
});

test("the page ships the mobile, SEO, and font cuts", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.match(html, /rel="canonical" href="https:\/\/www\.lexmas\.fun\/"/);
  assert.match(html, /fetchpriority="high"/);
  assert.match(html, /og:image:width" content="1200"/);
  assert.match(html, /twitter:title/);
  assert.match(html, /apple-touch-icon/);
  assert.match(html, /site\.webmanifest/);
  assert.equal(html.includes("fonts.googleapis.com"), false);
  assert.equal(html.includes("portrait.jpg"), false);
  assert.match(html, /data-platform="twitch"/);
  assert.match(html, /data-platform="kick"/);
  assert.match(html, /data-platform="discord" href="https:\/\/discord\.gg\/H2jEBWBVUg">Join the Discord/);
  assert.match(html, /class="fine">The Discord invite is in Lex’s Twitch chat\. Type !discord\./);
  assert.match(html, /Join Lexmas/);
  assert.match(html, /See all 31 days/);
  assert.match(html, /Registration is free/);
  assert.match(html, /Type !discord/);
  assert.match(html, /Twitch username:/);
  assert.match(html, /Fan site for Unfiltered Alexis/);
  assert.equal(fs.existsSync(path.join(root, "public/portrait.jpg")), false);
  assert.equal(fs.existsSync(path.join(root, "public/cover-800.avif")), true);
  assert.equal(fs.existsSync(path.join(root, "public/cover-800.webp")), true);
  assert.equal(fs.existsSync(path.join(root, "public/og.jpg")), true);
  const sound = fs.readFileSync(path.join(root, "src/sound.js"), "utf8");
  assert.equal(sound.includes('preload = "auto"'), false);
  assert.match(sound, /preload = "none"/);
});

test("apex host redirects to www and other hosts do not", () => {
  assert.equal(canonicalRedirect("lexmas.fun", "/"), "https://www.lexmas.fun/");
  assert.equal(canonicalRedirect("lexmas.fun", "/rules?x=1"), "https://www.lexmas.fun/rules?x=1");
  assert.equal(canonicalRedirect("www.lexmas.fun", "/"), null);
  assert.equal(canonicalRedirect("localhost:8080", "/"), null);
});
