/* Почётная грамота: рисуется на canvas 1240×1754 (A4, 150 dpi).
   Одна и та же картинка — на экране и в скачиваемом PNG. */
(function () {
  "use strict";
  const W = 1240, H = 1754, CX = W / 2;
  const C = {
    paper: "#F5EBD6", paper2: "#EAD9B8", red: "#B8222A", redDark: "#7E141A",
    gold: "#C9962E", goldLight: "#E9C46A", ink: "#2A1E17", blue: "#2B347A",
  };
  const F = {
    title: "'Ruslan Display', 'PT Serif', serif",
    script: "'Lobster', 'PT Serif', cursive",
    serif: "'PT Serif', Georgia, serif",
    sans: "'Oswald', 'Arial Narrow', sans-serif",
  };

  let fontsReady = null;
  function ensureFonts() {
    if (!fontsReady) {
      const list = [
        `100px ${F.title}`, `100px ${F.script}`, `40px ${F.serif}`, `italic 40px ${F.serif}`,
        `bold 40px ${F.serif}`, `600 40px ${F.sans}`, `400 40px ${F.sans}`,
      ];
      fontsReady = document.fonts
        ? Promise.all(list.map((f) => document.fonts.load(f, "ПОЧЁТНАЯ ГРАМОТА Ёё"))).catch(() => {})
        : Promise.resolve();
    }
    return fontsReady;
  }

  /* ── помощники ──────────────────────────────────────────────── */
  function spaced(g, text, x, y, spacing, align = "center") {
    const chars = [...text];
    const widths = chars.map((ch) => g.measureText(ch).width);
    const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
    let cx = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
    const prev = g.textAlign;
    g.textAlign = "left";
    chars.forEach((ch, i) => { g.fillText(ch, cx, y); cx += widths[i] + spacing; });
    g.textAlign = prev;
    return total;
  }
  function wrap(g, text, maxW) {
    const words = String(text || "").split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    for (const w of words) {
      const test = line ? line + " " + w : w;
      if (g.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }
  function fit(g, text, font, size, maxW, min = 30) {
    let s = size;
    g.font = font(s);
    while (g.measureText(text).width > maxW && s > min) { s -= 2; g.font = font(s); }
    return s;
  }
  function starPath(g, cx, cy, R, r, rot = -Math.PI / 2) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 ? r : R;
      const a = rot + (i * Math.PI) / 5;
      pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
    }
    return pts;
  }
  function star(g, cx, cy, R, { light = C.red, dark = C.redDark, edge = C.gold, lw = 5 } = {}) {
    const pts = starPath(g, cx, cy, R, R * 0.4);
    for (let i = 0; i < 10; i++) {
      const a = pts[i], b = pts[(i + 1) % 10];
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.closePath();
      g.fillStyle = i % 2 ? dark : light; g.fill();
    }
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath();
    g.lineJoin = "round"; g.lineWidth = lw; g.strokeStyle = edge; g.stroke();
  }
  function noiseTile(alpha = 0.07) {
    const t = document.createElement("canvas");
    t.width = t.height = 180;
    const g = t.getContext("2d");
    const img = g.createImageData(180, 180);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() < 0.5 ? 60 : 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = Math.random() * 255 * alpha;
    }
    g.putImageData(img, 0, 0);
    return t;
  }

  /* ── слои ───────────────────────────────────────────────────── */
  function paper(g) {
    const grd = g.createRadialGradient(CX, H * 0.42, 100, CX, H * 0.5, H * 0.75);
    grd.addColorStop(0, C.paper); grd.addColorStop(1, C.paper2);
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    g.fillStyle = g.createPattern(noiseTile(0.09), "repeat");
    g.fillRect(0, 0, W, H);
    // волокна бумаги
    g.strokeStyle = "rgba(120,90,50,0.05)"; g.lineWidth = 1;
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * W, y = Math.random() * H, l = 10 + Math.random() * 40, a = Math.random() * Math.PI;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    // лёгкое потемнение у краёв
    const v = g.createRadialGradient(CX, H / 2, H * 0.35, CX, H / 2, H * 0.8);
    v.addColorStop(0, "rgba(110,70,20,0)"); v.addColorStop(1, "rgba(110,70,20,0.22)");
    g.fillStyle = v; g.fillRect(0, 0, W, H);
  }

  function frame(g) {
    const o = 38, band = 18;
    g.lineWidth = 3; g.strokeStyle = C.gold;
    g.strokeRect(o - 10, o - 10, W - (o - 10) * 2, H - (o - 10) * 2);
    g.fillStyle = C.red;
    // красная лента рамки
    g.fillRect(o, o, W - o * 2, band); g.fillRect(o, H - o - band, W - o * 2, band);
    g.fillRect(o, o, band, H - o * 2); g.fillRect(W - o - band, o, band, H - o * 2);
    // золотые ромбики по ленте
    g.fillStyle = C.goldLight;
    const step = 26, m = o + band / 2;
    const dia = (x, y) => { g.beginPath(); g.moveTo(x, y - 5); g.lineTo(x + 5, y); g.lineTo(x, y + 5); g.lineTo(x - 5, y); g.closePath(); g.fill(); };
    for (let x = o + 40; x < W - o - 30; x += step) { dia(x, m); dia(x, H - m); }
    for (let y = o + 40; y < H - o - 30; y += step) { dia(m, y); dia(W - m, y); }
    // внутренняя двойная линия
    const i1 = o + band + 12;
    g.strokeStyle = C.gold; g.lineWidth = 2.5; g.strokeRect(i1, i1, W - i1 * 2, H - i1 * 2);
    g.lineWidth = 1; g.strokeRect(i1 + 7, i1 + 7, W - (i1 + 7) * 2, H - (i1 + 7) * 2);
    // углы со звёздами
    for (const [x, y] of [[o + band / 2, o + band / 2], [W - o - band / 2, o + band / 2], [o + band / 2, H - o - band / 2], [W - o - band / 2, H - o - band / 2]]) {
      g.fillStyle = C.redDark; g.beginPath(); g.arc(x, y, 30, 0, Math.PI * 2); g.fill();
      g.strokeStyle = C.goldLight; g.lineWidth = 3; g.stroke();
      star(g, x, y + 2, 21, { light: C.goldLight, dark: C.gold, edge: C.goldLight, lw: 1 });
    }
  }

  function laurel(g, cx, cy, R, side) {
    g.save();
    g.translate(cx, cy);
    g.scale(side, 1);
    g.strokeStyle = C.gold; g.lineWidth = 4;
    g.beginPath(); g.arc(0, 0, R, Math.PI * 0.55, Math.PI * 1.22); g.stroke();
    for (let i = 0; i < 11; i++) {
      const a = Math.PI * (0.6 + i * 0.058);
      const x = Math.cos(a) * R, y = Math.sin(a) * R;
      for (const off of [-1, 1]) {
        g.save();
        g.translate(x, y);
        g.rotate(a + Math.PI / 2 + off * 0.55 + 0.25);
        g.beginPath(); g.ellipse(0, -16, 7, 18, 0, 0, Math.PI * 2);
        g.fillStyle = off > 0 ? C.gold : C.goldLight; g.fill();
        g.restore();
      }
    }
    g.restore();
  }

  function emblem(g, cy, ribbonText) {
    // лучи
    g.save();
    g.translate(CX, cy);
    for (let i = 0; i < 36; i++) {
      g.rotate((Math.PI * 2) / 36);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(-14, -300); g.lineTo(14, -300); g.closePath();
      g.fillStyle = i % 2 ? "rgba(201,150,46,0.10)" : "rgba(201,150,46,0.05)"; g.fill();
    }
    g.restore();
    laurel(g, CX, cy + 6, 150, 1);
    laurel(g, CX, cy + 6, 150, -1);
    // тень звезды
    g.save(); g.globalAlpha = 0.18; g.fillStyle = "#000";
    const sp = starPath(g, CX + 6, cy + 8, 104, 42);
    g.beginPath(); sp.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill();
    g.restore();
    star(g, CX, cy, 104, { lw: 6, edge: C.goldLight });
    // лента
    const ry = cy + 150, rw = 330;
    g.fillStyle = C.redDark;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(CX + s * (rw / 2 - 20), ry - 6); g.lineTo(CX + s * (rw / 2 + 50), ry + 4);
      g.lineTo(CX + s * (rw / 2 + 28), ry + 28); g.lineTo(CX + s * (rw / 2 + 50), ry + 52);
      g.lineTo(CX + s * (rw / 2 - 20), ry + 46); g.closePath(); g.fill();
    }
    g.fillStyle = C.red;
    g.beginPath();
    g.moveTo(CX - rw / 2, ry - 14); g.quadraticCurveTo(CX, ry - 34, CX + rw / 2, ry - 14);
    g.lineTo(CX + rw / 2, ry + 40); g.quadraticCurveTo(CX, ry + 20, CX - rw / 2, ry + 40);
    g.closePath(); g.fill();
    g.strokeStyle = C.goldLight; g.lineWidth = 2; g.stroke();
    g.fillStyle = C.goldLight; g.font = `600 34px ${F.sans}`; g.textAlign = "center"; g.textBaseline = "middle";
    spaced(g, ribbonText, CX, ry + 4, 7);
    g.textBaseline = "alphabetic";
  }

  function divider(g, y, w = 520) {
    g.strokeStyle = C.gold; g.lineWidth = 2;
    g.beginPath(); g.moveTo(CX - w / 2, y); g.lineTo(CX - 26, y); g.moveTo(CX + 26, y); g.lineTo(CX + w / 2, y); g.stroke();
    star(g, CX, y + 1, 16, { light: C.red, dark: C.redDark, edge: C.gold, lw: 1.5 });
    for (const s of [-1, 1]) { g.fillStyle = C.gold; g.beginPath(); g.arc(CX + s * (w / 2 + 8), y, 4, 0, Math.PI * 2); g.fill(); }
  }

  /** Плакат-карточка 3:4 в золотой рамке с тенью */
  function cardRect(g, img, cx, top, h) {
    const w = Math.round(h * 0.75), x = cx - w / 2;
    g.save();
    g.shadowColor = "rgba(60,30,10,0.38)"; g.shadowBlur = 26; g.shadowOffsetY = 12;
    g.fillStyle = C.gold; g.fillRect(x - 9, top - 9, w + 18, h + 18);
    g.restore();
    g.save();
    g.beginPath(); g.rect(x, top, w, h); g.clip();
    const s = Math.max(w / img.width, h / img.height);
    const iw = img.width * s, ih = img.height * s;
    g.drawImage(img, cx - iw / 2, top + (h - ih) / 2, iw, ih);
    g.restore();
    g.lineWidth = 2; g.strokeStyle = C.redDark;
    g.strokeRect(x - 16, top - 16, w + 32, h + 32);
  }

  function photoOval(g, img, cx, cy, rx, ry) {
    g.save();
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.clip();
    const s = Math.max((rx * 2) / img.width, (ry * 2) / img.height);
    const w = img.width * s, h = img.height * s;
    try { g.filter = "sepia(0.35) contrast(1.08) saturate(0.85)"; } catch (e) {}
    g.drawImage(img, cx - w / 2, cy - h / 2 - h * 0.04, w, h);
    g.filter = "none";
    // тёплый тон и растр
    g.globalCompositeOperation = "multiply";
    g.fillStyle = "rgba(240,215,170,0.35)"; g.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
    g.globalCompositeOperation = "source-over";
    g.restore();
    g.lineWidth = 10; g.strokeStyle = C.gold;
    g.beginPath(); g.ellipse(cx, cy, rx + 6, ry + 6, 0, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 2; g.strokeStyle = C.redDark;
    g.beginPath(); g.ellipse(cx, cy, rx + 16, ry + 16, 0, 0, Math.PI * 2); g.stroke();
  }

  function stamp(g, cx, cy, text, scale = 1) {
    const S = 300, s = document.createElement("canvas");
    s.width = s.height = S;
    const t = s.getContext("2d");
    t.translate(S / 2, S / 2);
    t.strokeStyle = t.fillStyle = C.blue;
    t.lineWidth = 6; t.beginPath(); t.arc(0, 0, 132, 0, Math.PI * 2); t.stroke();
    t.lineWidth = 2.5; t.beginPath(); t.arc(0, 0, 120, 0, Math.PI * 2); t.stroke();
    t.lineWidth = 2.5; t.beginPath(); t.arc(0, 0, 76, 0, Math.PI * 2); t.stroke();
    // текст по кругу
    t.font = `600 25px ${F.sans}`; t.textAlign = "center"; t.textBaseline = "middle";
    const chars = [...(text + " ★ ")];
    const step = (Math.PI * 2) / chars.length;
    chars.forEach((ch, i) => {
      t.save(); t.rotate(i * step + step / 2); t.translate(0, -98);
      t.fillText(ch, 0, 0);
      t.restore();
    });
    // звезда в центре
    const pts = starPath(t, 0, 0, 52, 21);
    t.beginPath(); pts.forEach((p, i) => (i ? t.lineTo(p[0], p[1]) : t.moveTo(p[0], p[1]))); t.closePath();
    t.lineWidth = 4; t.stroke();
    t.globalAlpha = 0.25; t.fill(); t.globalAlpha = 1;
    // «непропечатка»
    t.setTransform(1, 0, 0, 1, 0, 0);
    t.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 1600; i++) {
      t.globalAlpha = Math.random() * 0.8;
      t.fillRect(Math.random() * S, Math.random() * S, 1 + Math.random() * 3, 1 + Math.random() * 2);
    }
    t.globalAlpha = 0.35;
    t.beginPath(); t.ellipse(S * 0.7, S * 0.3, 70, 40, 0.6, 0, Math.PI * 2); t.fill();
    g.save();
    g.globalAlpha = 0.78;
    g.translate(cx, cy); g.rotate(-0.21); g.scale(scale, scale);
    g.drawImage(s, -S / 2, -S / 2);
    g.restore();
  }

  function signature(g, x, y) {
    g.save();
    g.strokeStyle = C.blue; g.lineWidth = 3.2; g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x + 20, y - 60, x + 40, y - 70, x + 46, y - 20);
    g.bezierCurveTo(x + 50, y + 20, x + 30, y + 10, x + 60, y - 30);
    g.bezierCurveTo(x + 80, y - 50, x + 90, y + 6, x + 110, y - 14);
    g.bezierCurveTo(x + 130, y - 34, x + 140, y - 4, x + 170, y - 18);
    g.bezierCurveTo(x + 200, y - 30, x + 210, y - 10, x + 240, y - 24);
    g.stroke();
    g.beginPath(); g.moveTo(x + 10, y + 12); g.bezierCurveTo(x + 90, y + 2, x + 170, y + 14, x + 250, y + 2); g.stroke();
    g.restore();
  }

  /**
   * opts: { name, lead, title, text, photo (HTMLImageElement|null), meta, grand, serial }
   */
  async function render(canvas, opts) {
    await ensureFonts();
    // scale: 1 — 150 dpi (экран), 2 — 300 dpi (печать)
    const k = opts.scale || 1;
    canvas.width = W * k; canvas.height = H * k;
    const g = canvas.getContext("2d");
    g.setTransform(k, 0, 0, k, 0, 0);
    const meta = opts.meta || {};
    paper(g);
    frame(g);

    g.fillStyle = C.ink; g.font = `400 26px ${F.sans}`; g.textAlign = "right";
    if (opts.serial) spaced(g, "№ " + opts.serial, W - 130, 150, 3, "right");

    // С фото верх грамоты компактнее, чтобы всё поместилось
    // Три раскладки: плакат-карточка, овальное фото или без картинки
    const Cd = !!opts.card;
    const P = !Cd && !!opts.photo;
    const L = Cd
      ? { em: 196, emS: 0.62, t1: [62, 398], t2: [98, 496], prem: 548, award: 0, cardY: 588, cardH: 416, nameY: 1100 }
      : P
      ? { em: 222, emS: 0.7, t1: [70, 452], t2: [112, 562], prem: 616, award: 672, photoY: 804, nameY: 1012 }
      : { em: 285, emS: 1, t1: [92, 600], t2: [150, 742], prem: 806, award: 880, photoY: 0, nameY: 1010 };
    g.save();
    g.translate(CX, L.em); g.scale(L.emS, L.emS); g.translate(-CX, -L.em);
    emblem(g, L.em, (opts.grand ? "ГРАН-ПРИ · " : "") + String(meta.year || ""));
    g.restore();

    g.textAlign = "center";
    // ПОЧЁТНАЯ ГРАМОТА с золотой тенью
    for (const [txt, size, y, sp] of [["ПОЧЁТНАЯ", L.t1[0], L.t1[1], 10], ["ГРАМОТА", L.t2[0], L.t2[1], 6]]) {
      g.font = `${size}px ${F.title}`;
      g.fillStyle = C.gold; spaced(g, txt, CX + 4, y + 4, sp);
      g.fillStyle = C.red; spaced(g, txt, CX, y, sp);
    }
    g.fillStyle = C.ink; g.font = `500 30px ${F.sans}`;
    spaced(g, ("премия «" + (meta.title || "") + "»").toUpperCase(), CX, L.prem, 5);

    g.font = `italic 42px ${F.serif}`; g.fillStyle = C.ink;
    if (!Cd) g.fillText("награждается", CX, L.award);

    let y = L.nameY;
    if (P) photoOval(g, opts.photo, CX, L.photoY, 100, 116);
    if (Cd) cardRect(g, opts.card, CX, L.cardY, L.cardH);
    // Имя
    const ns = fit(g, opts.name, (s) => `${s}px ${F.script}`, Cd ? 108 : P ? 100 : 128, 940, 50);
    g.fillStyle = "rgba(201,150,46,0.55)"; g.fillText(opts.name, CX + 3, y + 3);
    g.fillStyle = C.redDark; g.fillText(opts.name, CX, y);
    y += Math.round(ns * 0.42);
    divider(g, y);
    y += Cd ? 48 : P ? 66 : 92;

    // Основание — блок центрируется между разделителем и подвалом.
    // Длинный текст не обрезается: кегль уменьшается, пока всё не влезет.
    const bodyTop = y, bodyBottom = Cd ? 1480 : 1462;
    const avail = bodyBottom - bodyTop;
    let lines = [], fs = 0, lh = 0, head = 0;
    if (opts.lead) {
      head = 64 + 58;
      for (fs = 36; fs >= 22; fs -= 1) {
        g.font = `italic ${fs}px ${F.serif}`;
        lines = opts.text ? wrap(g, opts.text, 940) : [];
        lh = Math.round(fs * 1.32);
        if (head + lines.length * lh <= avail) break;
      }
    } else {
      for (fs = P ? 42 : 46; fs >= 26; fs -= 1) {
        g.font = `${fs}px ${F.serif}`;
        lines = wrap(g, opts.text, 940);
        lh = Math.round(fs * 1.34);
        if (lines.length * lh <= avail) break;
      }
    }
    const maxL = Math.max(1, Math.floor((avail - head) / lh));
    if (lines.length > maxL) { lines = lines.slice(0, maxL); lines[maxL - 1] += "…"; }
    y = bodyTop + Math.max(0, (avail - head - lines.length * lh) / 2) + (opts.lead ? 30 : fs * 0.8);
    if (opts.lead) {
      g.font = `italic ${Math.min(40, fs + 4)}px ${F.serif}`; g.fillStyle = C.ink;
      g.fillText(opts.lead, CX, y); y += 64;
      const ts = fit(g, opts.title.toUpperCase(), (s) => `600 ${s}px ${F.sans}`, 62, 980, 30);
      g.fillStyle = C.red; spaced(g, opts.title.toUpperCase(), CX, y, Math.round(ts * 0.03));
      y += Math.max(54, Math.round(lh * 1.35));
      g.font = `italic ${fs}px ${F.serif}`; g.fillStyle = C.ink;
    } else {
      g.font = `${fs}px ${F.serif}`; g.fillStyle = C.ink;
    }
    for (const l of lines) { g.fillText(l, CX, y); y += lh; }

    // Подвал
    const fy = 1590;
    g.textAlign = "left"; g.fillStyle = C.ink; g.font = `34px ${F.serif}`;
    g.fillText(meta.date || "", 150, fy);
    g.font = `italic 24px ${F.serif}`; g.fillStyle = "rgba(42,30,23,0.7)";
    g.fillText("Дата вручения", 150, fy + 36);

    g.textAlign = "right"; g.fillStyle = C.ink; g.font = `34px ${F.serif}`;
    g.fillText(meta.chairman || "Оргкомитет", W - 150, fy);
    g.strokeStyle = "rgba(42,30,23,0.5)"; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(W - 470, fy - 52); g.lineTo(W - 150, fy - 52); g.stroke();
    g.font = `italic 24px ${F.serif}`; g.fillStyle = "rgba(42,30,23,0.7)";
    g.fillText("Председатель", W - 150, fy + 36);
    signature(g, W - 440, fy - 62);
    // Печать — между датой и подписью, ниже текста, чтобы ничего не закрывать
    stamp(g, W - 585, fy - 4, ((meta.stampText || meta.chairman || "оргкомитет") + " · премия «" + (meta.title || "") + "»").toUpperCase(), 0.8);
    g.textAlign = "center";
    return canvas;
  }

  function loadImage(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  window.OG.gramota = { render, loadImage, ensureFonts, W, H };
})();
