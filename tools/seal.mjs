#!/usr/bin/env node
/*
 * Засекречивание победителей.
 *   node tools/seal.mjs "пароль"            → data/winners.sealed.js
 *   node tools/seal.mjs --open "пароль"     → проверить и показать, что внутри
 *
 * Победители берутся из private/winners.json (эта папка не попадает в git):
 *   { "udarnik": "lena", "geroy": "all", "tamada": { "winner": "yulya", "note": "..." } }
 * Если файла нет — победители (winner/winnerNote) извлекаются из data/awards.js,
 * а потом их нужно оттуда удалить (скрипт напомнит).
 */
import { webcrypto as crypto } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(root, "data", "winners.sealed.js");
const PRIV = path.join(root, "private", "winners.json");
const ITER = 210000;

const args = process.argv.slice(2);
const openMode = args[0] === "--open";
const password = openMode ? args[1] : args[0];
if (!password) {
  console.error('Укажите пароль: node tools/seal.mjs "пароль"');
  process.exit(1);
}

function loadAwards() {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, "data", "awards.js"), "utf8"), ctx);
  return ctx.window.AWARDS;
}

async function deriveKey(salt) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: ITER, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
const b64 = (u8) => Buffer.from(u8).toString("base64");

if (openMode) {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(OUT, "utf8"), ctx);
  const s = ctx.window.AWARDS_SEALED;
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: Buffer.from(s.salt, "base64"), iterations: s.iter, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  try {
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: Buffer.from(s.iv, "base64") }, key, Buffer.from(s.data, "base64"));
    console.log(JSON.stringify(JSON.parse(Buffer.from(plain).toString("utf8")), null, 2));
  } catch {
    console.error("Неверный пароль.");
    process.exit(2);
  }
  process.exit(0);
}

const awards = loadAwards();
let winners;
if (fs.existsSync(PRIV)) {
  winners = JSON.parse(fs.readFileSync(PRIV, "utf8"));
  console.log("Победители взяты из private/winners.json");
} else {
  winners = {};
  for (const n of awards.nominations) {
    if (n.winner) winners[n.id] = n.winnerNote ? { winner: n.winner, note: n.winnerNote } : n.winner;
  }
  console.log("Победители взяты из data/awards.js — не забудьте удалить оттуда поля winner и winnerNote!");
}
const ids = new Set(awards.people.map((p) => p.id));
const noms = new Set(awards.nominations.map((n) => n.id));
for (const [nom, v] of Object.entries(winners)) {
  if (!noms.has(nom)) console.warn(`  ! номинации «${nom}» нет в awards.js`);
  const w = typeof v === "object" && !Array.isArray(v) ? v.winner : v;
  for (const id of [].concat(w)) if (id !== "all" && !ids.has(id)) console.warn(`  ! гостя «${id}» нет в awards.js`);
}
for (const n of awards.nominations) if (!(n.id in winners)) console.warn(`  ! у номинации «${n.id}» нет победителя`);

const salt = crypto.getRandomValues(new Uint8Array(16));
const iv = crypto.getRandomValues(new Uint8Array(12));
const key = await deriveKey(salt);
const data = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(winners))));
const sealed = { v: 1, iter: ITER, salt: b64(salt), iv: b64(iv), data: b64(data) };
fs.writeFileSync(OUT, "/* Засекреченные победители. Создано tools/seal.mjs — не редактировать. */\nwindow.AWARDS_SEALED = " + JSON.stringify(sealed) + ";\n");
console.log(`Готово: ${path.relative(root, OUT)} (${Object.keys(winners).length} номинаций)`);
