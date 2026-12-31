/* Общие утилиты. Классические скрипты (без модулей), чтобы сайт
   открывался и с диска двойным кликом. Пространство имён — window.OG. */
(function () {
  "use strict";
  const OG = (window.OG = window.OG || {});

  const reducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** Создаёт элемент: el("div.card.big", {attr}, [детей или текст]) */
  function el(spec, attrs, children) {
    const [tag, ...classes] = spec.split(".");
    const node = document.createElement(tag || "div");
    if (classes.length) node.className = classes.join(" ");
    if (attrs && (typeof attrs === "string" || Array.isArray(attrs) || attrs instanceof Node)) {
      children = attrs;
      attrs = null;
    }
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v == null || v === false) continue;
        if (k === "style" && typeof v === "object") {
          for (const [sk, sv] of Object.entries(v)) {
            if (sk.startsWith("--")) node.style.setProperty(sk, sv);
            else node.style[sk] = sv;
          }
        }
        else if (k === "dataset") Object.assign(node.dataset, v);
        else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2), v);
        else if (k === "html") node.innerHTML = v;
        else node.setAttribute(k, v === true ? "" : v);
      }
    }
    append(node, children);
    return node;
  }
  function append(node, children) {
    if (children == null || children === false) return node;
    if (!Array.isArray(children)) children = [children];
    for (const c of children) {
      if (c == null || c === false) continue;
      node.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return node;
  }

  /** Детерминированный ГПСЧ (mulberry32) от строки */
  function seeded(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    let a = h >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rnd = Math.random) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  const fmt = new Intl.NumberFormat("ru-RU");
  const formatNumber = (n) => (typeof n === "number" ? fmt.format(n) : String(n));

  /** plural(5, ["грамота","грамоты","грамот"]) */
  function plural(n, forms) {
    const n10 = n % 10, n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return forms[0];
    if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) return forms[1];
    return forms[2];
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  /** Параметры из #hash: #k=...&p=... */
  function hashParams() {
    const h = location.hash.replace(/^#/, "");
    const out = {};
    for (const part of h.split("&")) {
      if (!part) continue;
      const [k, v = ""] = part.split("=");
      try { out[decodeURIComponent(k)] = decodeURIComponent(v); } catch (e) { /* битый хэш */ }
    }
    return out;
  }
  function setHashParams(obj) {
    const s = Object.entries(obj)
      .filter(([, v]) => v != null && v !== "")
      .map(([k, v]) => encodeURIComponent(k) + "=" + encodeURIComponent(v))
      .join("&");
    history.replaceState(null, "", s ? "#" + s : location.pathname + location.search);
  }

  /** Красная звезда со светотенью (SVG-строка) */
  function starSVG(opts = {}) {
    const { fill = "#C8232B", dark = "#8E161C", stroke = "#E7B34E", sw = 3 } = opts;
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 48 : 19;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      pts.push([50 + r * Math.cos(a), 52 + r * Math.sin(a)]);
    }
    let facets = "";
    for (let i = 0; i < 10; i++) {
      const p1 = pts[i], p2 = pts[(i + 1) % 10];
      facets += `<polygon points="50,52 ${p1[0].toFixed(2)},${p1[1].toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}" fill="${i % 2 ? dark : fill}"/>`;
    }
    const outline = pts.map((p) => p.map((n) => n.toFixed(2)).join(",")).join(" ");
    return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${facets}<polygon points="${outline}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/></svg>`;
  }

  /** Лавровая ветвь (SVG) — для наград */
  function laurelSVG(color = "#E7B34E") {
    let leaves = "";
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const a = Math.PI * (0.95 - t * 0.75);
      const x = 50 + Math.cos(a) * 40, y = 58 - Math.sin(a) * 40 + 10;
      const rot = (-a * 180) / Math.PI + 90 + 35;
      leaves += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="3.6" ry="8.5" transform="rotate(${rot.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${color}"/>`;
    }
    return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><path d="M50 98 Q8 76 14 30" stroke="${color}" stroke-width="2" fill="none"/>${leaves}</svg>`;
  }

  /* ── Московское время: полночь считаем по МСК (UTC+3), где бы ни стоял ноутбук ── */
  const MSK = 3 * 3600e3;
  /** Момент 00:00 1 января nextYear по Москве */
  const mskMidnight = (nextYear) => Date.UTC(nextYear, 0, 1) - MSK;
  /** Часы и минуты по Москве */
  const mskTime = (t = Date.now()) => { const d = new Date(t + MSK); return { h: d.getUTCHours(), m: d.getUTCMinutes(), s: d.getUTCSeconds() }; };
  const pad2 = (n) => String(n).padStart(2, "0");
  /** «ЧЧ:ММ:СС» из миллисекунд */
  const hms = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return pad2(Math.floor(s / 3600)) + ":" + pad2(Math.floor((s % 3600) / 60)) + ":" + pad2(s % 60); };

  OG.util = {
    mskMidnight, mskTime, hms, pad2,
    el, append, seeded, shuffle, formatNumber, plural, sleep, clamp, lerp,
    easeOutCubic, easeInOut, hashParams, setHashParams, starSVG, laurelSVG, reducedMotion,
  };
})();
