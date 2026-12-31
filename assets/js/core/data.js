/* Чтение и проверка window.AWARDS. Ошибки в данных показываются
   понятным текстом, а не молчаливой поломкой. */
(function () {
  "use strict";
  const OG = window.OG;
  const { el, seeded, shuffle } = OG.util;

  const DEFAULT_META = {
    title: "Итоги года", kicker: "Торжественная церемония вручения премии",
    subtitle: "", year: new Date().getFullYear(), host: "", chairman: "Оргкомитет премии",
    date: "", siteUrl: "", groupPhoto: "", sportlotoCount: 5, demo: false,
    gramotaLead: "", chronicleKicker: "", chronicleTitle: "",
  };

  function load() {
    const raw = window.AWARDS;
    const texts = window.AWARDS_TEXTS || { predictions: [], honors: [], slogans: [] };
    const errors = [];
    if (!raw) {
      return { errors: ["Не найден файл data/awards.js или в нём ошибка синтаксиса (проверьте запятые и кавычки)."] };
    }
    const meta = Object.assign({}, DEFAULT_META, raw.meta || {});
    if (!meta.nextYear) meta.nextYear = Number(meta.year) + 1;

    const people = (raw.people || []).map((p, i) => {
      if (!p.id) errors.push(`Гость №${i + 1} (${p.name || "без имени"}) — не указан id.`);
      return Object.assign({ photo: "" }, p);
    });
    const byId = new Map();
    for (const p of people) {
      if (byId.has(p.id)) errors.push(`Два гостя с одинаковым id «${p.id}».`);
      byId.set(p.id, p);
    }

    // Личные предсказания и звания: без повторов, стабильно от запуска к запуску
    const rnd = seeded("predictions:" + meta.title + people.map((p) => p.id).join(","));
    const freePred = shuffle((texts.predictions || []).filter((t) => !people.some((p) => p.prediction === t)), rnd);
    const freeHon = shuffle(texts.honors || [], rnd);
    people.forEach((p, i) => {
      if (!p.prediction) p.prediction = freePred.length ? freePred[i % freePred.length] : "Всё будет хорошо!";
      if (!p.honor) p.honor = freeHon.length ? freeHon[i % freeHon.length] : "за то, что ты с нами";
    });

    const nominations = (raw.nominations || []).map((n, i) => {
      const nom = Object.assign({ nominees: [], subtitle: "", reason: "" }, n, { index: i });
      if (!nom.id) errors.push(`Номинация №${i + 1} «${nom.title || "?"}» — нет id.`);
      nom.nominees = (nom.nominees || []).map((x) => {
        const pid = typeof x === "string" ? x : x.person;
        const person = byId.get(pid);
        if (!person) errors.push(`В номинации «${nom.title}» номинант «${pid}» не найден среди гостей (people).`);
        return { person: person || { id: pid, name: pid, photo: "" }, note: (x && x.note) || "" };
      });
      return nom;
    });
    const nomById = new Map(nominations.map((n) => [n.id, n]));

    const program = (raw.program && raw.program.length ? raw.program : autoProgram(nominations, raw.ads || []))
      .map((item) => {
        const [type, arg] = String(item).split(":");
        if (type === "nomination") {
          const nom = nomById.get(arg);
          if (!nom) { errors.push(`В program указана номинация «${arg}», но её нет в списке.`); return null; }
          return { type, nomination: nom };
        }
        if (type === "ads") {
          const list = (arg || "0").split(",").map(Number).map((i) => (raw.ads || [])[i]).filter(Boolean);
          if (!list.length) { errors.push(`В program «${item}» — таких плакатов нет в ads.`); return null; }
          return { type, ads: list };
        }
        if (!["intro", "chronicle", "stats", "likometr", "sportloto", "countdown", "finale"].includes(type)) {
          errors.push(`Неизвестный блок программы «${item}».`);
          return null;
        }
        return { type };
      })
      .filter(Boolean);

    const data = {
      meta, people, byId, nominations, nomById, program, errors, texts,
      ads: raw.ads || [], stats: raw.stats || [], chronicle: raw.chronicle || [],
      sealed: window.AWARDS_SEALED || null,
      winnersReady: false,
    };
    // Если победители не засекречены — берём их прямо из awards.js
    if (!data.sealed) applyWinners(data, Object.fromEntries(nominations.map((n) => [n.id, { winner: n.winner, note: n.winnerNote }])));
    else if (nominations.some((n) => n.winner)) {
      errors.push("Победители засекречены (winners.sealed.js), но в awards.js тоже остались поля winner — уберите их, иначе это спойлер.");
    }
    return data;
  }

  function autoProgram(noms, ads) {
    const out = ["intro", "chronicle"];
    noms.forEach((n, i) => {
      out.push("nomination:" + n.id);
      if (ads.length && i % 3 === 2 && i < noms.length - 1) out.push("ads:" + (Math.floor(i / 3) % ads.length));
    });
    out.push("stats", "sportloto", "finale");
    return out;
  }

  /** winners: { nomId: "personId" | ["id",..] | "all" | {winner, note} } */
  function applyWinners(data, winners) {
    for (const nom of data.nominations) {
      let w = winners[nom.id];
      let note = nom.winnerNote || "";
      if (w && typeof w === "object" && !Array.isArray(w)) { note = w.note || note; w = w.winner; }
      nom.winnerNote = note;
      if (w === "all") { nom.winnerAll = true; nom.winners = data.people.slice(); continue; }
      const ids = w == null || w === "" ? [] : Array.isArray(w) ? w : [w];
      nom.winnerAll = false;
      nom.winners = ids.map((id) => {
        const p = data.byId.get(id);
        if (!p) data.errors.push(`Победитель «${id}» в номинации «${nom.title}» не найден среди гостей.`);
        return p;
      }).filter(Boolean);
    }
    data.winnersReady = true;
  }

  /** Расшифровать победителей паролем. Возвращает true/false */
  async function unlock(data, password) {
    if (!data.sealed) return true;
    try {
      const winners = await OG.seal.open(data.sealed, password);
      applyWinners(data, winners);
      return true;
    } catch (e) {
      return false;
    }
  }

  /** Все грамоты человека: личная + за каждую победу */
  function gramotasFor(data, person) {
    const list = [];
    if (data.winnersReady) {
      for (const nom of data.nominations) {
        if ((nom.winners || []).some((w) => w.id === person.id)) {
          list.push({
            kind: "win", key: "win-" + nom.id, nomination: nom,
            lead: nom.reason ? (data.meta.gramotaLead || "удостаивается почётного звания") : "за победу в номинации",
            title: "«" + nom.title + "»",
            text: nom.reason ? [nom.reason, nom.winnerNote].filter(Boolean).join(" ")
              : nom.winnerAll ? nom.winnerNote : nom.winnerNote || nom.subtitle,
            grand: !!nom.grand,
          });
        }
      }
    }
    list.push({ kind: "honor", key: "honor", lead: "", title: "", text: person.honor });
    return list;
  }

  /* ── Портрет: фото с ретро-обработкой или плакатный силуэт ─────── */
  const PALETTES = [
    ["#C8232B", "#F3E7CF"], ["#1F3A5F", "#F3E7CF"], ["#2F5D50", "#F3E7CF"],
    ["#B5651D", "#F8EEDC"], ["#6B2737", "#F3E7CF"], ["#1E1A17", "#E7B34E"],
  ];
  function initials(name) {
    return String(name || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  }
  function portrait(person, opts = {}) {
    const wrap = el("div.portrait" + (opts.cls ? "." + opts.cls : ""));
    if (person.photo) {
      const img = el("img", { src: person.photo, alt: person.name, loading: opts.lazy ? "lazy" : null, decoding: "async" });
      img.addEventListener("error", () => { img.remove(); wrap.appendChild(silhouette(person)); wrap.classList.add("portrait--ph"); });
      wrap.appendChild(img);
      wrap.appendChild(el("span.portrait__tone"));
    } else {
      wrap.classList.add("portrait--ph");
      wrap.appendChild(silhouette(person));
    }
    return wrap;
  }
  function silhouette(person) {
    const r = seeded("ph:" + person.id);
    const [bg, fg] = PALETTES[Math.floor(r() * PALETTES.length)];
    const hat = Math.floor(r() * 3); // 0 — без шапки, 1 — ушанка, 2 — кепка
    const hats = [
      "",
      // ушанка: верх, меховой отворот, уши и звёздочка
      `<path d="M31 40 Q32 19 50 18 Q68 19 69 40 Z" fill="${fg}"/>
       <path d="M30 40 L29 60 Q30 64 35 61 L36 41 Z M70 40 L71 60 Q70 64 65 61 L64 41 Z" fill="${fg}" stroke="${bg}" stroke-width="1.2"/>
       <rect x="28.5" y="33" width="43" height="10" rx="5" fill="${fg}" stroke="${bg}" stroke-width="1.4"/>
       <polygon points="50,21.5 51.6,25.5 55.9,25.6 52.5,28.2 53.7,32.3 50,29.9 46.3,32.3 47.5,28.2 44.1,25.6 48.4,25.5" fill="${bg}"/>`,
      // кепка
      `<path d="M33 41 Q34 23 50 22 Q65 23 67 38 Z" fill="${fg}" stroke="${bg}" stroke-width="1.2"/>
       <path d="M60 38 Q72 37 83 41 Q72 45 58 42 Z" fill="${fg}" stroke="${bg}" stroke-width="1.2"/>`,
    ];
    const svg = `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><pattern id="ht-${person.id}" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".8" fill="#000" opacity=".16"/></pattern></defs>
      <rect width="100" height="100" fill="${bg}"/>
      <g opacity=".2">${Array.from({ length: 12 }, (_, i) => `<polygon points="50,62 ${50 + 120 * Math.cos((i * 30 * Math.PI) / 180)},${62 + 120 * Math.sin((i * 30 * Math.PI) / 180)} ${50 + 120 * Math.cos(((i * 30 + 15) * Math.PI) / 180)},${62 + 120 * Math.sin(((i * 30 + 15) * Math.PI) / 180)}" fill="${fg}"/>`).join("")}</g>
      <path d="M14 104 Q16 76 37 71 Q50 78 63 71 Q84 76 86 104 Z" fill="${fg}"/>
      <rect x="44" y="60" width="12" height="13" fill="${fg}"/>
      <ellipse cx="50" cy="50" rx="16" ry="19" fill="${fg}"/>
      ${hats[hat]}
      <rect width="100" height="100" fill="url(#ht-${person.id})"/>
    </svg>`;
    const ph = el("div.portrait__ph", { html: svg });
    ph.appendChild(el("span.portrait__ini", initials(person.name)));
    return ph;
  }

  OG.data = { load, unlock, applyWinners, gramotasFor, portrait, initials };
})();
