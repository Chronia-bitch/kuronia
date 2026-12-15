// Run: node --test kuronia/smoke-test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const html = readFileSync(fileURLToPath(new URL("./index.html", import.meta.url)), "utf8");

function core() {
  const m = html.match(/\/\* kuronia-core:start[\s\S]*?\*\/([\s\S]*?)\/\* kuronia-core:end \*\//);
  assert.ok(m, "core block present");
  const window = {};
  vm.runInNewContext(m[1], { window, Date, Math, String, Number, isFinite });
  return window.KuroniaCore;
}

test("six chapters in order, works hidden until there are projects", () => {
  const ids = [...html.matchAll(/<section class="chapter" id="(ch-[a-z]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, ["ch-about", "ch-now", "ch-works", "ch-guestbook", "ch-seals", "ch-contact"]);
  assert.match(html, /id="ch-works"[^>]*hidden/);
});

test("real contact links open safely", () => {
  for (const href of [
    "https://discord.com/users/987815885702041610",
    "https://open.spotify.com/user/31mlgjgb7lw4vjyfwpmm6z2sgqde",
    "https://x.com/Chronia69",
    "https://www.roblox.com/users/502463017",
    "https://steamcommunity.com/profiles/76561199448716750/",
  ]) {
    const re = new RegExp(`<a href="${href.replace(/[.?/]/g, "\\$&")}" target="_blank" rel="noopener noreferrer"`);
    assert.match(html, re, href);
  }
});

test("CSP allows exactly what the page needs", () => {
  const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  assert.match(csp, /default-src 'none'/);
  assert.match(csp, /script-src 'unsafe-inline' https:\/\/cdn\.jsdelivr\.net;/);
  assert.match(csp, /font-src https:\/\/fonts\.gstatic\.com/);
  assert.match(csp, /img-src 'self' data: https:\/\/cdn\.discordapp\.com;/);
  assert.match(html, /<link rel="icon" type="image\/png" sizes="32x32" href="icons\/favicon-32\.png">/);
  for (const host of ["https://api.lanyard.rest", "wss://api.lanyard.rest", "https://kurfmdbdlvnruokmyvmj.supabase.co", "https://itunes.apple.com"]) {
    assert.ok(csp.includes(host), host);
  }
});

test("supabase-js is pinned with SRI and loads before the app script", () => {
  const tag = html.indexOf('src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2');
  assert.ok(tag > 0);
  assert.match(html, /integrity="sha384-7i\/4BYWz4Mn\+lJfg2HWfEPfZQ7tmFKF3CTSKlXBpxWjNlLjcg\+T6smpHG4gLmU1u"/);
  assert.ok(tag < html.indexOf("window.supabase.createClient"), "library before use");
  assert.match(html, /var TABLE = "scroll_entries"/);
});

test("no rejected v1 / Aureal-style structure", () => {
  assert.doesNotMatch(html, /class="tree"|class="tabs"|about\.md|now\.md|class="side"/);
  assert.doesNotMatch(html, /sealToggle/);
});

test("accessibility basics are in place", () => {
  assert.match(html, /class="skip" href="#ch-about"/);
  assert.match(html, /:focus-visible/);
  assert.match(html, /prefers-reduced-motion:reduce/);
  assert.equal((html.match(/aria-live=/g) || []).length, 1, "one polite live region");
  assert.match(html, /ARTWORK SLOT/);
});

test("keeper panel, music player and ink selection are wired", () => {
  assert.match(html, /id="keeper" role="dialog" aria-modal="true"/);
  assert.match(html, /href="#keeper"/);
  assert.match(html, /KEEPER_EMAIL = "mirokubac69@gmail\.com"/);
  assert.match(html, /shouldCreateUser: false/);
  assert.match(html, /update\(\{ status: "approved" \}\)\.eq\("id", r\.id\)\.eq\("status", "pending"\)/);
  assert.match(html, /<audio id="audio" src="audio\/echt-of-sorrow\.mp3" preload="metadata" loop><\/audio>/);
  assert.doesNotMatch(html, /<audio[^>]*autoplay/);
  assert.match(html, /media-src 'self'/);
  assert.match(html, /::selection\{background:var\(--ink\);color:var\(--paper\)\}/);
  assert.equal((html.match(/<filter /g) || []).length, (html.match(/color-interpolation-filters="sRGB"/g) || []).length);
});

test("guestbook insert never sends status, id or created_at", () => {
  const K = core();
  const note = K.makeInsert("note", { username: " mochi ", comment: "hello" });
  assert.deepEqual(Object.keys(note).sort(), ["album", "artist", "comment", "kind", "title", "username"]);
  assert.equal(note.username, "mochi");
  const song = K.makeInsert("song", { artist: "a", title: "b", album: "" });
  assert.ok(!("status" in song) && !("id" in song) && !("created_at" in song));
  assert.equal(K.makeInsert("note", { username: "x".repeat(25), comment: "hi" }), null);
  assert.equal(K.makeInsert("note", { username: "x", comment: "" }), null);
});

test("rows are normalised like the pixel site", () => {
  const K = core();
  assert.equal(K.normalizeRow({ id: "1", kind: "note", status: "approved", username: "a", comment: "" }), null);
  const r = K.normalizeRow({ id: "1", kind: "song", status: "approved", created_at: "2026-12-01T00:00:00Z", artist: "x", title: "y", album: null });
  assert.equal(r.artist, "x");
  assert.equal(r.album, "");
});

test("kanji numerals and Chronia's GMT+1 clock", () => {
  const K = core();
  assert.equal(K.kan(0), "零");
  assert.equal(K.kan(8), "八");
  assert.equal(K.kan(12), "十二");
  assert.equal(K.kan(42), "四十二");
  const t = K.chroniaTime(Date.UTC(2026, 11, 15, 23, 30));
  assert.equal(t.en, "00:30 GMT+1");
  assert.equal(t.ja, "令和八年十二月十六日");
  assert.equal(t.ja2, "水曜 零時三十分");
  assert.equal(K.chroniaTime(Date.UTC(2026, 11, 15, 20, 0)).ja2, "火曜 二十一時");
});

test("seasons and dressed dates", () => {
  const K = core();
  assert.equal(K.seasonOf(new Date(2026, 11, 15)), "winter");
  assert.equal(K.seasonOf(new Date(2026, 3, 1)), "spring");
  assert.equal(K.seasonOf(new Date(2026, 6, 1)), "summer");
  assert.equal(K.seasonOf(new Date(2026, 9, 1)), "autumn");
  assert.equal(K.dressOf(new Date(2026, 0, 2)), "newyear");
  assert.equal(K.dressOf(new Date(2026, 9, 20)), "harvest");
  assert.equal(K.dressOf(new Date(2026, 10, 1)), "harvest");
  assert.equal(K.dressOf(new Date(2026, 11, 20)), "winter");
  assert.equal(K.dressOf(new Date(2026, 11, 10)), null);
});

test("moon phase is sane", () => {
  const K = core();
  const full = K.moonPhase(new Date(Date.UTC(2026, 0, 3, 10, 0)));
  assert.ok(Math.abs(full - 0.5) < 0.04, "Jan 3 2026 is a full moon, got " + full);
  assert.match(K.moonPath(0.25, 32, 32, 27), /^M32,5 A27,27 0 0 1 32,59/);
});

test("now panel: a game beats music, custom status never counts", () => {
  const K = core();
  const both = K.pickNow({
    listening_to_spotify: true, spotify: { song: "Let Go", artist: "Someone" },
    activities: [{ type: 4, name: "Custom Status", state: "zzz" }, { type: 2, name: "Spotify" }, { type: 0, name: "Some Game", details: "in a match" }],
  });
  assert.equal(both.main.name, "Some Game");
  assert.equal(both.music.title, "Let Go");
  assert.equal(both.custom, "zzz");
  const musicOnly = K.pickNow({ listening_to_spotify: true, spotify: { song: "Let Go", artist: "Someone" }, activities: [] });
  assert.equal(musicOnly.main.type, 2);
  assert.equal(musicOnly.music, null);
  const customOnly = K.pickNow({ activities: [{ type: 4, name: "Custom Status", state: "hi" }] });
  assert.equal(customOnly.main, null);
});
