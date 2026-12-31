/* Страница грамот: выбрать себя → путёвка-предсказание → скачать грамоты.
   Своё фото подставляется только в браузере — никуда не загружается. */
(function () {
  "use strict";
  const OG = window.OG;
  const { el, starSVG, hashParams, setHashParams, plural } = OG.util;
  const ME_KEY = "og-gramoty-me";

  const app = document.getElementById("app");
  const data = OG.data.load();
  const meta = data.meta;
  let key = hashParams().k || "";
  let fx = null;
  const customPhotos = new Map(); // personId → dataURL (только в памяти)
  const objectUrls = [];

  /* ── шапка ────────────────────────────────────────────────── */
  function header(compact) {
    return el("header.gr-head" + (compact ? ".gr-head--compact" : ""), [
      el("div.gr-head__rays", { "aria-hidden": "true" }),
      el("div.gr-head__inner", [
        el("div.gr-head__star", { html: starSVG() }),
        el("p.gr-head__kicker", "Премия «" + meta.title + "»"),
        el("h1.gr-head__title", [el("span", "Почётные"), " ", el("span", "грамоты")]),
        compact ? null : el("p.gr-head__sub", "Найдите себя — и заберите свою грамоту и предсказание на " + meta.nextYear + " год"),
      ]),
    ]);
  }

  /* ── список гостей ────────────────────────────────────────── */
  function renderList() {
    revokeUrls();
    app.innerHTML = "";
    document.title = "Почётные грамоты — премия «" + meta.title + "»";
    const me = localStorage.getItem(ME_KEY);
    const search = data.people.length > 9
      ? el("label.gr-search", [
          el("span.visually-hidden", "Поиск по имени"),
          el("input", { type: "search", placeholder: "Найти себя по имени…", autocomplete: "off", enterkeyhint: "search" }),
        ])
      : null;
    const grid = el("ul.gr-people", { role: "list" }, data.people.map((p) =>
      el("li", { "data-name": p.name.toLowerCase() }, el("button.gr-person" + (p.id === me ? ".is-me" : ""), { type: "button", onclick: () => openPerson(p.id) }, [
        OG.data.portrait(p, { cls: "gr-person__photo", lazy: true }),
        el("span.gr-person__name", p.name),
        p.id === me ? el("span.gr-person__me", "это вы") : null,
      ]))));
    if (search) {
      search.querySelector("input").addEventListener("input", (e) => {
        const q = e.target.value.trim().toLowerCase();
        grid.querySelectorAll("li").forEach((li) => { li.hidden = q && !li.dataset.name.includes(q); });
      });
    }
    const lockNote = data.sealed && !data.winnersReady ? lockBox() : null;
    app.append(
      header(false),
      el("main.gr-main", [
        meta.demo ? el("p.gr-demo", "Сейчас здесь демо-данные") : null,
        lockNote,
        errorsBox(),
        search,
        grid,
      ]),
      footer(),
    );
  }

  function lockBox() {
    const input = el("input", { type: "password", placeholder: "Код с экрана", autocomplete: "off" });
    const err = el("p.gr-lock__err", { role: "alert" });
    const form = el("form.gr-lock", [
      el("p.gr-lock__title", [el("strong", "Победители пока засекречены."), " Грамоты за победы откроются после церемонии — по QR-коду с экрана."]),
      el("div.gr-lock__row", [input, el("button.btn", { type: "submit" }, "Открыть")]),
      err,
    ]);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const ok = await OG.data.unlock(data, input.value.trim());
      if (ok) { key = input.value.trim(); setHashParams({ k: key }); renderList(); }
      else err.textContent = "Код не подошёл";
    });
    return form;
  }

  function errorsBox() {
    if (!data.errors.length) return null;
    return el("details.gr-errors", [el("summary", "Замечания к данным (для организатора)"), el("ul", data.errors.map((e) => el("li", e)))]);
  }

  /* ── страница гостя ───────────────────────────────────────── */
  async function openPerson(id, { push = true } = {}) {
    const person = data.byId.get(id);
    if (!person) return renderList();
    if (push) history.pushState({ p: id }, "", "#" + (key ? "k=" + encodeURIComponent(key) + "&" : "") + "p=" + encodeURIComponent(id));
    revokeUrls();
    app.innerHTML = "";
    window.scrollTo(0, 0);
    document.title = person.name + " — почётные грамоты";

    const list = OG.data.gramotasFor(data, person);
    const pi = data.people.indexOf(person);
    const isMe = localStorage.getItem(ME_KEY) === id;

    const meBtn = el("button.gr-chip" + (isMe ? ".is-on" : ""), { type: "button", "aria-pressed": String(isMe) }, isMe ? "Это я ✓" : "Это я");
    meBtn.addEventListener("click", () => {
      const on = meBtn.getAttribute("aria-pressed") !== "true";
      if (on) localStorage.setItem(ME_KEY, id); else localStorage.removeItem(ME_KEY);
      meBtn.setAttribute("aria-pressed", String(on));
      meBtn.classList.toggle("is-on", on);
      meBtn.textContent = on ? "Это я ✓" : "Это я";
    });

    const fileInput = el("input.visually-hidden", { type: "file", accept: "image/*", id: "gr-photo" });
    const photoLabel = el("label.btn.btn--light.gr-photo-btn", { for: "gr-photo" }, [
      el("span", { html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h3l2-3h8l2 3h3v13H3z"/><circle cx="12" cy="13" r="4"/></svg>' }),
      customPhotos.has(id) ? "Сменить фото" : person.photo ? "Поставить другое фото" : "Добавить своё фото",
    ]);
    fileInput.addEventListener("change", async () => {
      const f = fileInput.files && fileInput.files[0];
      if (!f) return;
      customPhotos.set(id, await downscale(f));
      openPerson(id, { push: false });
    });

    const cards = el("div.gr-cards");
    const ticket = predictionTicket(person);

    app.append(
      header(true),
      el("main.gr-main.gr-main--person", [
        el("nav.gr-nav", [
          el("button.gr-back", { type: "button", onclick: () => { setHashParams({ k: key }); renderList(); } }, "← Все гости"),
          meBtn,
        ]),
        el("section.gr-hero", [
          OG.data.portrait(person, { cls: "gr-hero__photo" }),
          el("div", [
            el("p.gr-hero__kicker", "Товарищ"),
            el("h2.gr-hero__name", person.name),
            el("p.gr-hero__count", list.length + " " + plural(list.length, ["грамота", "грамоты", "грамот"])),
          ]),
        ]),
        ticket,
        posterCard(person),
        el("h3.gr-h3", "Ваши грамоты"),
        data.sealed && !data.winnersReady ? el("p.gr-note", "Грамоты за победы появятся после церемонии.") : null,
        cards,
        el("div.gr-photo", [
          photoLabel, fileInput,
          el("p.gr-photo__note", "Фото подставится в грамоту прямо на телефоне — никуда не загружается."),
        ]),
      ]),
      footer(),
    );

    // Рисуем грамоты по очереди (на телефоне так плавнее)
    // Своё фото, если загрузили, иначе — плакат-карточка, иначе — обычное фото
    const custom = customPhotos.get(id);
    const posterImg = custom ? null : await OG.gramota.loadImage(person.poster || "");
    const photo = posterImg ? null : await OG.gramota.loadImage(custom || person.photo || "");
    for (let k = 0; k < list.length; k++) {
      const g = list[k];
      const card = el("article.gr-card", { "aria-busy": "true" }, [
        el("div.gr-card__img", el("div.gr-card__loading", [el("span.gr-spin", { "aria-hidden": "true" }), "Печатаем грамоту…"])),
        el("div.gr-card__meta", [
          el("p.gr-card__title", g.kind === "win" ? (g.grand ? "Гран-при: " : "За победу: ") + g.title : "Личная грамота"),
          el("div.gr-card__btns"),
        ]),
      ]);
      cards.appendChild(card);
      const canvas = document.createElement("canvas");
      await OG.gramota.render(canvas, {
        name: person.name, lead: g.lead, title: g.title, text: g.text, photo, card: posterImg, meta, grand: g.grand,
        serial: String(pi + 1).padStart(3, "0") + (list.length > 1 ? "/" + (k + 1) : ""),
      });
      const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
      const url = URL.createObjectURL(blob);
      objectUrls.push(url);
      const fname = safeName(`Грамота — ${person.name}${g.kind === "win" ? " — " + g.nomination.title : ""}.png`);
      const img = el("img", { src: url, alt: `Почётная грамота: ${person.name}${g.kind === "win" ? ", " + g.title : ""}`, width: OG.gramota.W, height: OG.gramota.H });
      const box = card.querySelector(".gr-card__img");
      box.innerHTML = "";
      box.appendChild(img);
      card.removeAttribute("aria-busy");
      const btns = card.querySelector(".gr-card__btns");
      btns.appendChild(el("a.btn", { href: url, download: fname }, [el("span", { html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m0 0l-5-5m5 5l5-5M4 21h16"/></svg>' }), "Скачать"]));
      const file = new File([blob], fname, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        btns.appendChild(el("button.btn.btn--ghost.gr-share", {
          type: "button",
          onclick: () => navigator.share({ files: [file], title: "Почётная грамота", text: "Моя грамота премии «" + meta.title + "»" }).catch(() => {}),
        }, "Поделиться"));
      }
    }
  }

  /** Карточка-плакат: обычное фото переворачивается в плакат, можно скачать */
  function posterCard(person) {
    if (!person.poster) return null;
    const front = person.real || person.photo;
    const flip = el("button.gr-flip", { type: "button", "aria-label": "Перевернуть карточку" }, [
      el("span.gr-flip__inner", [
        front ? el("span.gr-flip__face.gr-flip__face--real", [el("img", { src: front, alt: "" })]) : null,
        el("span.gr-flip__face.gr-flip__face--card", [el("img", { src: person.poster, alt: "Плакат: " + person.name })]),
      ]),
    ]);
    if (!front) flip.classList.add("is-flipped");
    flip.addEventListener("click", () => flip.classList.toggle("is-flipped"));
    // Сама переворачивается, как только картинка загрузилась
    const im = new Image();
    im.onload = () => setTimeout(() => flip.classList.add("is-flipped"), 900);
    im.src = person.poster;
    const ext = (person.poster.split(".").pop() || "jpg").split("?")[0];
    return el("section.gr-poster", [
      el("h3.gr-h3", "Ваша карточка передовика"),
      flip,
      el("div.gr-poster__btns", [
        el("a.btn", { href: person.poster, download: safeName(`Карточка — ${person.name}.${ext}`) }, [el("span", { html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m0 0l-5-5m5 5l5-5M4 21h16"/></svg>' }), "Скачать карточку"]),
        front ? el("p.gr-photo__note", "Нажмите на карточку, чтобы перевернуть") : null,
      ]),
    ]);
  }

  function predictionTicket(person) {
    const opened = sessionStorage.getItem("og-ticket-" + person.id) === "1";
    const t = el("button.gr-ticket" + (opened ? ".is-open" : ""), { type: "button", "aria-expanded": String(opened) }, [
      el("span.gr-ticket__stub", [el("span", "Путёвка"), el("strong", "в " + meta.nextYear)]),
      el("span.gr-ticket__body", [
        el("span.gr-ticket__closed", [el("strong", "Ваше предсказание на " + meta.nextYear + " год"), el("span", "Нажмите, чтобы оторвать корешок")]),
        el("span.gr-ticket__open", [el("span.gr-ticket__label", "Предсказание сбудется!"), el("span.gr-ticket__text", person.prediction)]),
      ]),
    ]);
    t.addEventListener("click", () => {
      if (t.classList.contains("is-open")) return;
      t.classList.add("is-open");
      t.setAttribute("aria-expanded", "true");
      sessionStorage.setItem("og-ticket-" + person.id, "1");
      confetti();
    });
    return t;
  }

  function confetti() {
    if (!OG.FX) return;
    if (!fx) {
      const c = el("canvas.gr-fx", { "aria-hidden": "true" });
      document.body.appendChild(c);
      fx = new OG.FX(c);
    }
    fx.confetti(120);
  }

  function footer() {
    return el("footer.gr-foot", [
      el("p.gr-foot__wish", "С Новым " + meta.nextYear + " годом!"),
      el("p", [meta.chairman, " · ", meta.date]),
    ]);
  }

  /* ── помощники ────────────────────────────────────────────── */
  function safeName(s) { return s.replace(/[\\/:*?"<>|«»]+/g, "").replace(/\s+/g, " ").trim(); }
  function revokeUrls() { while (objectUrls.length) URL.revokeObjectURL(objectUrls.pop()); }
  /** Уменьшаем фото до 900px — быстрее рисуется и не ест память */
  function downscale(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const s = Math.min(1, 900 / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL("image/jpeg", 0.9));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Не удалось открыть фото")); };
      img.src = url;
    });
  }

  /* ── старт ────────────────────────────────────────────────── */
  async function start() {
    if (data.errors.length && !data.people) {
      app.append(header(false), el("main.gr-main", errorsBox()));
      return;
    }
    if (data.sealed && key) {
      const ok = await OG.data.unlock(data, key);
      if (!ok) key = "";
    }
    const p = hashParams().p;
    if (p && data.byId.has(p)) openPerson(p, { push: false });
    else renderList();
  }
  // Кнопка «назад» телефона возвращает к списку
  window.addEventListener("popstate", () => {
    const p = hashParams().p;
    if (p && data.byId && data.byId.has(p)) openPerson(p, { push: false });
    else renderList();
  });
  start();
})();
