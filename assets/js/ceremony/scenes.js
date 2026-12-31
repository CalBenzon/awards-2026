/* Сцены эфира. Каждая сцена: { el, steps, bg, snow, onStep(i, dir), onLeave() }.
   Элементы с data-s="N" появляются на шаге N и остаются,
   с data-only="N" — видны только на шаге N. */
(function () {
  "use strict";
  const OG = window.OG;
  const { el, starSVG, laurelSVG, shuffle, seeded, formatNumber, reducedMotion, easeOutCubic } = OG.util;
  const S = (OG.scenes = OG.scenes || {});

  const stars = (n = 3) => el("span.stars", { "aria-hidden": "true" }, Array.from({ length: n }, () => el("i", { html: starSVG() })));
  const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

  /* ═════════ Вступление ═════════ */
  S.intro = (ctx) => {
    const { meta, texts } = ctx.data;
    const slogans = (texts.slogans || []).concat(["С Новым " + meta.nextYear + " годом!"]);
    const ticker = el("div.ticker", { "data-s": 1, "aria-hidden": "true" },
      el("div.ticker__run", [...slogans, ...slogans].map((t) => el("span", [t, el("i", { html: starSVG() })]))));
    const hasHost = !!meta.host;
    const node = el("section.intro", [
      el("div.intro__star", { "data-s": 0, html: starSVG() }),
      el("p.intro__script", { "data-s": 0 }, "Добрый вечер,"),
      el("h1.intro__title", { "data-s": 0 }, "товарищи!"),
      el("div.intro__award", { "data-s": 1 }, [
        el("p.intro__kicker", meta.kicker),
        el("p.intro__name", [stars(1), "«" + meta.title + "»", stars(1)]),
      ]),
      hasHost ? el("p.intro__host", { "data-s": 2 }, [el("span", "В эфире"), " " + meta.host]) : null,
      ticker,
    ]);
    return {
      el: node, steps: hasHost ? 3 : 2, bg: "bg-poster", snow: 0.5,
      onStep(i, dir) {
        if (dir <= 0) return;
        if (i === 0) { ctx.sfx.fanfare(true); ctx.later(() => ctx.fx.confetti(90), 1800); }
        if (i === 1) ctx.sfx.whoosh();
        if (i === 2) ctx.sfx.stamp();
      },
    };
  };

  /* ═════════ Кинохроника ═════════ */
  S.chronicle = (ctx) => {
    const { meta, chronicle } = ctx.data;
    const frames = chronicle.length ? chronicle : [{ caption: "Здесь будет хроника вашего года" }];
    const leader = el("div.leader", { "data-only": 0 }, [
      el("div.leader__sweep"), el("div.leader__cross"),
      el("div.leader__num", "3"),
    ]);
    const frameEls = frames.map((f, i) => {
      const month = (f.caption || "").split(/[.,—]/)[0].trim();
      const pic = f.photo
        ? el("img", { src: f.photo, alt: f.caption || "Кадр хроники", decoding: "async" })
        : el("div.film__ph", [el("span.film__ph-title", month || "Кадр " + (i + 1)), el("span.film__ph-note", "здесь будет ваше фото")]);
      return el("figure.film", { "data-only": i + 1 }, [
        el("div.film__frame", [pic, el("div.film__scratches"), el("div.film__burn")]),
        el("figcaption.film__cap", f.caption || ""),
      ]);
    });
    const node = el("section.chron", [
      el("header.chron__head", [el("span", meta.chronicleKicker || "Кинохроника"), el("strong", meta.chronicleTitle || "«Новости года»"), el("span", meta.year + "")]),
      el("div.chron__perf.chron__perf--l", { "aria-hidden": "true" }),
      el("div.chron__perf.chron__perf--r", { "aria-hidden": "true" }),
      leader, ...frameEls,
      el("div.chron__count", { "aria-hidden": "true" }),
    ]);
    const count = node.querySelector(".chron__count");
    const FRAME_MS = 4600;
    return {
      el: node, steps: frames.length + 1, bg: "bg-tv",
      onStep(i, dir) {
        ctx.sfx.projector(true);
        count.textContent = i ? `кадр ${i} из ${frames.length}` : "";
        if (i === 0) {
          const num = leader.querySelector(".leader__num");
          let n = 3;
          num.textContent = n;
          ctx.sfx.tick();
          ctx.every(() => {
            n--;
            if (n > 0) { num.textContent = n; ctx.sfx.tick(); }
          }, 1000);
          ctx.later(() => ctx.next(), 3000);
        } else if (i < frames.length) {
          ctx.later(() => ctx.next(), FRAME_MS);
        }
        // Последний кадр стоит, пока ведущий не нажмёт «дальше»
      },
      onLeave() { ctx.sfx.projector(false); },
    };
  };

  /* ═════════ Номинация ═════════ */
  S.nomination = (ctx, item, progIdx) => {
    const nom = item.nomination;
    const { meta, people } = ctx.data;
    const order = ctx.data.program.filter((p) => p.type === "nomination").indexOf(item) + 1;
    const nominees = nom.nominees;
    const n = nominees.length;
    // Без номинантов, но с формулировкой: зал сначала слушает «за что», потом конверт
    const R = !n && nom.reason ? 1 : 0;
    const L = n || R;
    const ENV = L + 1, WIN = L + 2;
    const winners = nom.winners || [];
    const night = order % 2 === 0;

    const head = el("header.nom__head", [
      el("p.nom__num", [stars(1), nom.grand ? "Гран-при" : "Номинация № " + order, stars(1)]),
      el("h1.nom__title", nom.title),
      nom.subtitle ? el("p.nom__sub", nom.subtitle) : null,
    ]);

    const cards = n ? el("div.nom__cards", { style: { "--n": n } },
      nominees.map((x, k) => el("article.ncard", { "data-s": k + 1, "data-id": x.person.id }, [
        OG.data.portrait(x.person, { cls: "ncard__photo" }),
        el("h2.ncard__name", x.person.name),
        x.note ? el("p.ncard__note", x.note) : null,
      ]))) : null;

    const reason = R ? el("div.decree", { "data-only": 1 }, [
      el("p.decree__kicker", "Присуждается"),
      el("p.decree__text", nom.reason),
      el("p.decree__ask", "Кто же это, товарищи?"),
    ]) : null;

    const envelope = el("div.envelope", { "data-only": ENV }, [
      el("div.envelope__body", [
        el("div.envelope__flap"),
        el("div.envelope__card", [el("span", "Победитель")]),
        el("div.envelope__front", [el("span.envelope__to", "Совершенно секретно"), el("span.envelope__what", "«" + nom.title + "»")]),
        el("div.envelope__seal", { html: starSVG({ fill: "#A31B22", dark: "#6E0F14", stroke: "#E7B34E" }) }),
      ]),
      el("p.envelope__say", "Конверт, пожалуйста!"),
    ]);

    let winnerBlock;
    if (nom.winnerAll) {
      const group = meta.groupPhoto
        ? el("div.winner__group-photo", el("img", { src: meta.groupPhoto, alt: "Все мы" }))
        : el("div.winner__mosaic", { style: { "--count": people.length } },
            people.map((p, k) => { const pt = OG.data.portrait(p, { cls: "winner__tile" }); pt.style.setProperty("--k", k); return pt; }));
      winnerBlock = el("div.winner.winner--all", { "data-s": WIN }, [
        el("div.winner__rays", { "aria-hidden": "true" }),
        el("p.winner__label", "Побеждают"),
        el("h2.winner__all", "все мы!"),
        group,
        nom.winnerNote ? el("p.winner__note", nom.winnerNote) : null,
      ]);
    } else if (winners.length === 1 && winners[0].poster) {
      const w = winners[0];
      winnerBlock = el("div.winner.winner--poster", { "data-s": WIN }, [
        el("div.winner__rays", { "aria-hidden": "true" }),
        el("figure.winner__poster", [
          el("div.winner__flip", [
            el("div.winner__face.winner__face--real", [el("img", { src: w.real || w.photo || w.poster, alt: "", decoding: "async" })]),
            el("div.winner__face.winner__face--card", [el("img", { src: w.poster, alt: w.name, decoding: "async" })]),
          ]),
        ]),
        el("div.winner__side", [
          el("p.winner__ribbon", [el("span", "Звание присуждается")]),
          el("h2.winner__name", w.name),
          el("p.winner__title", "«" + nom.title + "»"),
          nom.winnerNote ? el("p.winner__note", nom.winnerNote) : null,
        ]),
      ]);
    } else if (winners.length) {
      winnerBlock = el("div.winner", { "data-s": WIN }, [
        el("div.winner__rays", { "aria-hidden": "true" }),
        el("div.winner__people", winners.map((w) => el("div.winner__one", [
          el("div.winner__medal", [
            el("span.winner__laurel.l", { html: laurelSVG() }),
            el("span.winner__laurel.r", { html: laurelSVG() }),
            OG.data.portrait(w, { cls: "winner__photo" }),
          ]),
          el("h2.winner__name", w.name),
        ]))),
        el("p.winner__ribbon", [el("span", winners.length > 1 ? "Победители" : "Победитель")]),
        nom.winnerNote ? el("p.winner__note", nom.winnerNote) : null,
      ]);
    } else {
      winnerBlock = el("div.winner.winner--secret", { "data-s": WIN }, [
        el("h2.winner__name", "Победитель засекречен"),
        el("p.winner__note", "Введите пароль ведущего на обложке эфира"),
      ]);
    }

    const node = el("section.nom" + (nom.grand ? ".nom--grand" : ""), { "data-n": n }, [head, cards, reason, envelope, winnerBlock]);
    const phase = (i) => (i === 0 ? "title" : i <= L ? (R ? "reason" : "list") : i === ENV ? "envelope" : "winner");
    // Плакат победителя грузим заранее, чтобы он не «проявлялся» на глазах
    if (winners[0] && winners[0].poster) for (const src of [winners[0].poster, winners[0].real]) if (src) { const im = new Image(); im.src = src; }

    return {
      el: node, steps: WIN + 1,
      bg: nom.grand ? "bg-gold" : night ? "bg-night" : "bg-poster",
      snow: night || nom.grand ? 0.7 : 0,
      onStep(i, dir) {
        node.dataset.phase = phase(i);
        if (dir <= 0) { winnerBlock.classList.toggle("flipped", i === WIN); return; }
        if (i === 0) { ctx.sfx.whoosh(); if (nom.grand) ctx.sfx.fanfare(true); }
        else if (i <= L) R ? ctx.sfx.ding() : ctx.sfx.stamp();
        else if (i === ENV) {
          ctx.sfx.drumroll(2.6);
          ctx.later(() => ctx.next(), reducedMotion() ? 600 : 2700);
        } else if (i === WIN && winnerBlock.classList.contains("winner--poster")) {
          // Сначала обычное фото, через мгновение оно переворачивается в плакат
          winnerBlock.classList.remove("flipped");
          ctx.sfx.fanfare(false);
          ctx.fx.confetti(90);
          ctx.later(() => {
            winnerBlock.classList.add("flipped");
            ctx.sfx.whoosh();
            ctx.later(() => { ctx.sfx.ding(); ctx.fx.confetti(200); ctx.fx.salute(6, 2400); }, 450);
          }, reducedMotion() ? 300 : 2200);
        } else if (i === WIN) {
          ctx.sfx.fanfare(!!nom.grand);
          ctx.fx.confetti(nom.grand || nom.winnerAll ? 260 : 160);
          ctx.fx.salute(nom.grand ? 10 : 5, nom.grand ? 3600 : 2200);
          if (nom.grand) ctx.later(() => ctx.fx.salute(8, 3000), 3800);
        }
      },
    };
  };

  /* ═════════ Рекламная пауза ═════════ */
  S.ads = (ctx, item) => {
    const posters = item.ads.map((ad, k) =>
      el("article.ad.ad--" + (ad.theme || ["red", "blue", "cream"][k % 3]), { "data-only": k + 1 }, [
        el("div.ad__shape", { "aria-hidden": "true" }, [el("i"), el("i"), el("i", { html: starSVG({ fill: "currentColor", dark: "rgba(0,0,0,.25)", stroke: "transparent" }) })]),
        ad.image ? el("img.ad__img", { src: ad.image, alt: "" }) : null,
        el("div.ad__text", [
          ad.kicker ? el("p.ad__kicker", ad.kicker) : null,
          el("h2.ad__title", ad.title || ""),
          ad.text ? el("p.ad__body", ad.text) : null,
        ]),
        ad.slogan ? el("p.ad__slogan", ad.slogan) : null,
      ]));
    const bumper = el("div.bumper", { "data-only": 0 }, [
      el("div.testcard", { "aria-hidden": "true" }, [
        el("div.testcard__bars", Array.from({ length: 8 }, () => el("i"))),
        el("div.testcard__circle", [el("div.testcard__grid"), el("span", "реклама")]),
      ]),
      el("p.bumper__title", "Рекламная пауза"),
      el("p.bumper__sub", "Не переключайтесь!"),
    ]);
    const node = el("section.ads", [bumper, ...posters]);
    return {
      el: node, steps: posters.length + 1, bg: "bg-tv",
      onStep(i, dir) { if (dir > 0) i === 0 ? ctx.sfx.ding() : ctx.sfx.whoosh(); },
    };
  };

  /* ═════════ План перевыполнен ═════════ */
  S.stats = (ctx) => {
    const { stats, meta } = ctx.data;
    const items = stats.map((s, k) => {
      const pct = typeof s.value === "number" && s.plan ? Math.round((s.value / s.plan) * 100) : null;
      return el("div.stat", { "data-s": k + 1, "data-k": k }, [
        el("div.stat__value", { "data-value": typeof s.value === "number" ? s.value : "" }, typeof s.value === "number" ? "0" : String(s.value)),
        el("p.stat__label", s.label || ""),
        pct ? el("div.stat__bar", { style: { "--pct": Math.min(pct, 200) } }, [el("i"), el("span", `план ${formatNumber(s.plan)} · выполнен на ${pct}%`)]) : el("div.stat__bar.stat__bar--inf", [el("i"), el("span", "план выполнен досрочно")]),
      ]);
    });
    const node = el("section.stats", { style: { "--count": stats.length } }, [
      el("header.stats__head", [
        el("p.stats__kicker", "Отчёт о выполнении плана · " + meta.year),
        el("h1.stats__title", "Итоги года в цифрах"),
      ]),
      el("div.stats__grid", items),
      el("div.stamp-big", { "data-s": stats.length + 1 }, [el("span", "План"), el("strong", "перевыполнен!")]),
    ]);
    function countUp(box) {
      const v = box.querySelector(".stat__value");
      const target = +v.dataset.value;
      if (!v.dataset.value) return;
      if (reducedMotion()) { v.textContent = formatNumber(target); return; }
      const t0 = performance.now(), dur = 1400;
      (function f(t) {
        const k = Math.min(1, (t - t0) / dur);
        v.textContent = formatNumber(Math.round(target * easeOutCubic(k)));
        if (k < 1) requestAnimationFrame(f);
      })(t0);
    }
    return {
      el: node, steps: stats.length + 2, bg: "bg-paper",
      onStep(i, dir) {
        // При возврате назад — сразу финальные цифры
        node.querySelectorAll(".stat").forEach((b, k) => {
          const v = b.querySelector(".stat__value");
          if (k + 1 < i || (k + 1 === i && dir <= 0)) { if (v.dataset.value) v.textContent = formatNumber(+v.dataset.value); }
        });
        if (dir <= 0) return;
        if (i === 0) ctx.sfx.whoosh();
        else if (i <= stats.length) { ctx.sfx.stamp(); countUp(items[i - 1]); }
        else { ctx.sfx.stamp(); ctx.later(() => ctx.sfx.fanfare(), 200); ctx.fx.confetti(140); }
      },
    };
  };

  /* ═════════ Всенародное ликование (ликометр) ═════════ */
  S.likometr = (ctx) => {
    const { meta } = ctx.data;
    // Шкала 0…150%
    const ticks = [];
    for (let v = 0; v <= 150; v += 5) {
      const a = (-120 + (v / 150) * 240) * (Math.PI / 180);
      const big = v % 25 === 0;
      const r1 = big ? 78 : 83, r2 = 90;
      ticks.push(`<line x1="${100 + r1 * Math.sin(a)}" y1="${105 - r1 * Math.cos(a)}" x2="${100 + r2 * Math.sin(a)}" y2="${105 - r2 * Math.cos(a)}" stroke="${v >= 100 ? "#C8232B" : "#1E1A17"}" stroke-width="${big ? 2.2 : 1}"/>`);
      if (big) ticks.push(`<text x="${100 + 67 * Math.sin(a)}" y="${105 - 67 * Math.cos(a) + 3.5}" text-anchor="middle" font-size="9" font-family="Oswald, sans-serif" fill="${v >= 100 ? "#C8232B" : "#1E1A17"}">${v}</text>`);
    }
    const arc = (from, to, r) => {
      const p = (v) => { const a = (-120 + (v / 150) * 240) * (Math.PI / 180); return [100 + r * Math.sin(a), 105 - r * Math.cos(a)]; };
      const [x1, y1] = p(from), [x2, y2] = p(to);
      return `M${x1} ${y1} A${r} ${r} 0 ${to - from > 75 ? 1 : 0} 1 ${x2} ${y2}`;
    };
    const gauge = el("div.gauge", { html: `<svg viewBox="0 0 200 170" aria-hidden="true">
      <circle cx="100" cy="105" r="99" fill="#1E1A17"/><circle cx="100" cy="105" r="95" fill="#F3E7CF"/>
      <path d="${arc(100, 150, 86)}" stroke="#C8232B" stroke-width="7" fill="none" opacity=".25"/>
      ${ticks.join("")}
      <text x="100" y="70" text-anchor="middle" font-size="8" letter-spacing="1.5" font-family="Oswald, sans-serif" fill="#1E1A17">ЛИКОМЕТР ЛМ-${meta.nextYear}</text>
      <text x="100" y="145" text-anchor="middle" font-size="7" font-family="PT Serif, serif" font-style="italic" fill="#1E1A17">% выполнения плана</text>
      <g class="gauge__needle"><path d="M98 105 L100 28 L102 105 Z" fill="#C8232B"/><circle cx="100" cy="105" r="7" fill="#1E1A17"/><circle cx="100" cy="105" r="2.5" fill="#E7B34E"/></g>
    </svg>` });
    const pct = el("div.liko__pct", "0%");
    const vu = el("div.liko__vu", { "aria-hidden": "true" }, Array.from({ length: 16 }, () => el("i")));
    const hint = el("p.liko__hint");
    const node = el("section.liko", [
      el("header.liko__head", [
        el("p.liko__kicker", "Всенародное ликование"),
        el("h1.liko__title", "План по аплодисментам на " + meta.nextYear + " год"),
        el("p.liko__sub", "Выполняем все вместе! Хлопайте, кричите «Ура!», стучите по столу"),
      ]),
      el("div.liko__body", [gauge, el("div.liko__side", [pct, vu, hint])]),
      el("div.stamp-big.stamp-big--liko", { "data-s": 1 }, [el("span", "План выполнен"), el("strong", "все вместе!")]),
    ]);
    const needle = gauge.querySelector(".gauge__needle");
    let progress = 0, raf = 0, floor = 0.01, calib = [], done = false, auto = null;
    const t0 = performance.now();
    let last = t0;

    function render(level = 0) {
      const v = Math.min(progress, 150);
      needle.style.transform = `rotate(${-120 + (v / 150) * 240}deg)`;
      pct.textContent = Math.round(v) + "%";
      const lit = Math.round(Math.min(1, level) * 16);
      vu.querySelectorAll("i").forEach((b, k) => b.classList.toggle("on", k < lit));
    }
    function finish() {
      if (done) return;
      done = true;
      ctx.engine.setStep(1, 1);
    }
    function loop(t) {
      const dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      let level = 0;
      if (ctx.mic && !auto) {
        const rms = ctx.mic.level();
        if (t - t0 < 900) { calib.push(rms); floor = calib.reduce((a, b) => a + b, 0) / calib.length; }
        else {
          const over = Math.max(0, rms - floor * 1.3 - 0.008);
          level = Math.min(1, over * 9);
          progress += Math.min(over, 0.25) * 70 * dt * (progress >= 100 ? 0.5 : 1);
        }
      }
      if (auto) {
        const k = Math.min(1, (t - auto.t) / 2600);
        progress = auto.from + (auto.to - auto.from) * easeOutCubic(k);
        level = 0.5 + 0.5 * Math.random();
        if (k >= 1) auto = null;
      }
      if (progress >= 100 && !done) finish();
      render(level);
      raf = requestAnimationFrame(loop);
    }

    return {
      el: node, steps: 2, bg: "bg-poster", snow: 0.4,
      canNext(i) {
        // Нажатие «дальше» до выполнения плана — плавно добиваем шкалу
        if (i === 0 && !done) {
          if (!auto) auto = { t: performance.now(), from: progress, to: 118 + Math.random() * 30 };
          return false;
        }
        return true;
      },
      onStep(i, dir) {
        if (!raf) raf = requestAnimationFrame(loop);
        if (i === 0) {
          done = false;
          if (dir < 0) { progress = 0; }
          hint.textContent = ctx.mic ? "Микрофон слушает зал…" : "Ведущий жмёт «дальше» — и зал аплодирует!";
        }
        if (i === 1) {
          done = true;
          if (progress < 100) progress = 124;
          if (dir > 0) { ctx.sfx.stamp(); ctx.sfx.fanfare(true); ctx.fx.salute(8, 3000); ctx.fx.confetti(200); }
          hint.textContent = "Спасибо, товарищи! Так держать весь " + meta.nextYear + "-й!";
        }
      },
      onLeave() { cancelAnimationFrame(raf); raf = 0; },
    };
  };

  /* ═════════ Тираж предсказаний ═════════ */
  S.sportloto = (ctx) => {
    const { people, meta } = ctx.data;
    const order = shuffle(people, seeded("draw:" + meta.title));
    const K = Math.min(Math.max(1, meta.sportlotoCount || 5), order.length);
    const balls = el("div.drum__balls", Array.from({ length: 14 }, (_, k) => el("i", { style: { "--k": k, "--d": (2 + (k % 5) * 0.37).toFixed(2) + "s" } }, String(((k * 7) % 49) + 1))));
    const drum = el("div.drum", { "aria-hidden": "true" }, [el("div.drum__glass", balls), el("div.drum__stand")]);
    const tickets = order.slice(0, K).map((p, k) => {
      const num = String(people.indexOf(p) + 1).padStart(2, "0");
      return el("article.ticket", { "data-only": k + 1 }, [
        el("div.ticket__ball", num),
        el("div.ticket__body", [
          el("p.ticket__head", [el("span", "Билет № " + num), el("span", "Тираж " + meta.nextYear)]),
          el("div.ticket__who", [OG.data.portrait(p, { cls: "ticket__photo" }), el("h2.ticket__name", p.name)]),
          el("p.ticket__text", p.prediction),
        ]),
      ]);
    });
    const outro = el("div.lotto-outro", { "data-only": K + 1 }, [
      el("p.lotto-outro__big", "Остальные билеты уже ждут!"),
      el("p.lotto-outro__sub", "Своё предсказание каждый найдёт в грамотах — QR-код в конце эфира"),
    ]);
    const node = el("section.lotto", [
      el("header.lotto__head", [el("p.lotto__kicker", "Лотерея «Счастливый билет»"), el("h1.lotto__title", "Тираж предсказаний на " + meta.nextYear + " год")]),
      el("div.lotto__stage", [drum, ...tickets, outro]),
    ]);
    return {
      el: node, steps: K + 2, bg: "bg-night", snow: 0.6,
      onStep(i, dir) {
        node.dataset.phase = i === 0 ? "drum" : i <= K ? "ticket" : "outro";
        if (dir <= 0) return;
        if (i === 0) ctx.sfx.whoosh();
        else if (i <= K) {
          node.classList.add("is-spin");
          ctx.sfx.rattle(1.2);
          ctx.later(() => { node.classList.remove("is-spin"); ctx.sfx.ding(); }, reducedMotion() ? 0 : 1200);
        } else ctx.fx.confetti(120);
      },
    };
  };

  /* ═════════ Финал: куранты, поздравление, QR ═════════ */
  /* ═════════ Обратный отсчёт до полуночи по Москве ═════════
     Сам переходит к курантам так, чтобы 12-й удар пришёлся ровно на 00:00 МСК. */
  S.countdown = (ctx) => {
    const { meta } = ctx.data;
    const { mskMidnight, hms } = OG.util;
    const target = mskMidnight(Number(meta.nextYear));
    // Куранты: мелодия 8×0,52 с + пауза 0,6 с, затем 12 ударов через 1,25 с; плюс ~0,4 с на смену сцены
    const LEAD = reducedMotion() ? 8.5e3 : (8 * 520 + 600 + 11 * 1250 + 400);
    const digits = el("div.cd__digits", { "aria-live": "off" });
    const sub = el("p.cd__sub");
    const node = el("section.cd", [
      el("p.cd__kicker", [stars(1), "До Нового года по московскому времени", stars(1)]),
      digits, sub,
    ]);
    let jumped = false, lastSec = -1;
    const draw = () => {
      const left = target - Date.now();
      if (left <= 0) {
        node.dataset.state = "done";
        digits.textContent = "00:00:00";
        sub.textContent = "С Новым годом, товарищи!";
        return;
      }
      const txt = hms(left);
      digits.innerHTML = txt.split("").map((c) => c === ":" ? '<i class="cd__colon">:</i>' : "<b>" + c + "</b>").join("");
      const sec = Math.ceil(left / 1000);
      node.dataset.state = sec <= 60 ? "last" : sec <= 300 ? "soon" : "wait";
      sub.textContent = sec <= 60 ? "Загадывайте желание!" : sec <= 300 ? "Наполняем бокалы!" : "Встречаем вместе — по Москве";
      if (sec !== lastSec && sec <= 10) { ctx.sfx.tick(); }
      lastSec = sec;
      if (!jumped && left <= LEAD && left > LEAD - 4000) { jumped = true; ctx.next(); }
    };
    return {
      el: node, steps: 1, bg: "bg-night", snow: 0.8,
      onStep() { jumped = false; draw(); ctx.every(draw, 250); },
    };
  };

  S.finale = (ctx) => {
    const { meta } = ctx.data;
    const numerals = ROMAN.map((r, k) => {
      const a = ((k + 1) * 30 * Math.PI) / 180;
      return `<text x="${100 + 72 * Math.sin(a)}" y="${100 - 72 * Math.cos(a) + 5}" text-anchor="middle" font-size="15" font-family="PT Serif, serif" font-weight="700" fill="#E7B34E">${r}</text>`;
    }).join("");
    const minuteTicks = Array.from({ length: 60 }, (_, k) => {
      const a = (k * 6 * Math.PI) / 180, r1 = k % 5 ? 86 : 82;
      return `<line x1="${100 + r1 * Math.sin(a)}" y1="${100 - r1 * Math.cos(a)}" x2="${100 + 90 * Math.sin(a)}" y2="${100 - 90 * Math.cos(a)}" stroke="#E7B34E" stroke-width="${k % 5 ? 0.8 : 2}"/>`;
    }).join("");
    const clock = el("div.clock", { html: `<svg viewBox="0 0 200 200" aria-hidden="true">
      <circle cx="100" cy="100" r="99" fill="#E7B34E"/><circle cx="100" cy="100" r="95" fill="#0E1E3A"/>
      <circle cx="100" cy="100" r="95" fill="url(#clk-g)"/>
      <defs><radialGradient id="clk-g"><stop offset="0" stop-color="#1F3A6B"/><stop offset="1" stop-color="#0A1529"/></radialGradient></defs>
      ${minuteTicks}${numerals}
      <g class="clock__h"><path d="M97 100 L100 48 L103 100 Z" fill="#E7B34E"/></g>
      <g class="clock__m"><path d="M98.5 100 L100 22 L101.5 100 Z" fill="#E7B34E"/></g>
      <circle cx="100" cy="100" r="6" fill="#E7B34E"/><circle cx="100" cy="100" r="2" fill="#0E1E3A"/>
    </svg>` });
    const strikes = el("div.strikes", { "aria-live": "off" });
    const qrUrl = OG.qr.gramotyUrl(meta, ctx.key);
    const isLocal = !meta.siteUrl && (location.protocol === "file:" || /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname));
    const node = el("section.finale", [
      el("div.finale__clock", { "data-only": 0 }, [
        el("p.finale__kicker", "Внимание! Бой курантов"),
        clock, strikes,
        el("p.finale__wish", "Загадывайте желание!"),
      ]),
      el("div.finale__ny", { "data-s": 1 }, [
        el("p.finale__script", "С Новым"),
        el("h1.finale__year", String(meta.nextYear)),
        el("p.finale__script.finale__script--2", "годом!"),
      ]),
      meta.showQr === false ? null : el("div.finale__qr", { "data-s": 2 }, [
        el("div.qrcard", [
          el("div.qrcard__code", { html: OG.qr.svg(qrUrl) }),
          el("div.qrcard__text", [
            el("p.qrcard__kicker", "Получите и распишитесь"),
            el("h2.qrcard__title", "Почётные грамоты и предсказания"),
            el("p.qrcard__sub", "Наведите камеру телефона на код, найдите себя — и скачайте свою грамоту"),
            isLocal ? el("p.qrcard__warn", "Эфир открыт локально — укажите meta.siteUrl в awards.js, чтобы QR вёл на сайт") : null,
          ]),
        ]),
      ]),
    ]);
    const hourHand = clock.querySelector(".clock__h"), minHand = clock.querySelector(".clock__m");
    const setTime = (m) => {
      // m — минуты до полуночи (0 = 12:00)
      minHand.style.transform = `rotate(${-m * 6}deg)`;
      hourHand.style.transform = `rotate(${-m * 0.5}deg)`;
    };
    return {
      el: node, steps: meta.showQr === false ? 2 : 3, bg: "bg-night", snow: 1,
      onStep(i, dir) {
        node.dataset.phase = ["clock", "ny", "qr"][i];
        if (i === 0) {
          setTime(1);
          strikes.textContent = "";
          if (dir <= 0) return;
          const chimeMs = ctx.sfx.chimes() || 0;
          const gap = reducedMotion() ? 300 : 1250;
          ctx.later(() => { setTime(0); }, Math.max(0, chimeMs - 400));
          for (let k = 1; k <= 12; k++) {
            ctx.later(() => {
              ctx.sfx.bell(45, 0.55, 3.4);
              strikes.textContent = k;
              strikes.classList.remove("hit"); void strikes.offsetWidth; strikes.classList.add("hit");
              node.classList.toggle("flash", true);
              setTimeout(() => node.classList.remove("flash"), 160);
            }, chimeMs + (k - 1) * gap);
          }
          ctx.later(() => ctx.next(), chimeMs + 11 * gap + 1100);
        }
        if (i === 1) {
          setTime(0);
          if (dir > 0) { ctx.sfx.pop(); ctx.later(() => ctx.sfx.fanfare(true), 300); ctx.fx.confetti(300); ctx.fx.salute(10, 2400); }
          ctx.fx.autoSalute(true, 750);
        }
        if (i === 2) ctx.fx.autoSalute(true, 1500);
      },
      onLeave() { ctx.fx.autoSalute(false); },
    };
  };

  /* ═════════ Ошибка сцены ═════════ */
  S.error = (ctx, err) => ({
    el: el("section.scene-error", [el("h1", "Сцена не загрузилась"), el("p", String(err && err.message || err)), el("p", "Нажмите «дальше», чтобы продолжить эфир")]),
    steps: 1, bg: "bg-tv",
  });
})();
