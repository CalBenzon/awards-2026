/* Движок эфира: обложка → сцены по программе → финал.
   Управление: Пробел/→/Enter/PageDown — дальше, ←/PageUp — назад,
   F — полный экран, M — звук, H — подсказка и список сцен. */
(function () {
  "use strict";
  const OG = window.OG;
  const { el, starSVG, reducedMotion } = OG.util;
  const SAVE_KEY = "og-ceremony-pos";

  const BG_CLASSES = ["bg-poster", "bg-night", "bg-paper", "bg-tv", "bg-gold"];

  class Engine {
    constructor(root, data) {
      this.root = root;
      this.data = data;
      this.idx = -1;
      this.step = 0;
      this.scene = null;
      this.timers = [];
      this.key = "";
      this.mic = null;
      this.busy = false;

      this.stage = el("main.stage", { "aria-live": "polite" });
      this.bg = el("div.backdrop", [el("div.rays"), el("div.backdrop__glow")]);
      this.fxCanvas = el("canvas.fx", { "aria-hidden": "true" });
      this.staticCanvas = el("canvas.static", { "aria-hidden": "true" });
      this.hud = this.buildHud();
      this.progress = el("div.progress", { "aria-hidden": "true" }, el("i"));
      this.help = this.buildHelp();
      root.append(this.bg, this.stage, this.fxCanvas, el("div.crt", { "aria-hidden": "true" }),
        el("div.grain", { "aria-hidden": "true" }), this.staticCanvas, this.hud, this.progress, this.help);
      this.fx = new OG.FX(this.fxCanvas);
      this.ctx = this.makeCtx();
      this.bindInput();
      this.buildCover();
    }

    /* ── контекст для сцен ─────────────────────────────────────── */
    makeCtx() {
      const self = this;
      return {
        data: this.data, fx: this.fx, sfx: OG.audio.sfx, engine: this,
        get key() { return self.key; },
        get mic() { return self.mic; },
        next: () => this.next(),
        later: (fn, ms) => { const t = setTimeout(fn, ms); this.timers.push(t); return t; },
        every: (fn, ms) => { const t = setInterval(fn, ms); this.timers.push(-t); return t; },
      };
    }
    clearTimers() {
      for (const t of this.timers) t < 0 ? clearInterval(-t) : clearTimeout(t);
      this.timers = [];
    }

    /* ── обложка ──────────────────────────────────────────────── */
    buildCover() {
      const { meta, errors, sealed } = this.data;
      const saved = this.loadPos();
      const pass = sealed
        ? el("label.cover__pass", [
            el("span", "Пароль ведущего (победители засекречены)"),
            el("input", { type: "password", autocomplete: "current-password", id: "og-pass", placeholder: "••••••" }),
          ])
        : null;
      const err = el("p.cover__err", { role: "alert" });
      const startBtn = el("button.btn.btn--big", { type: "button" }, [el("span.btn__dot"), "Включить эфир"]);
      const resumeBtn = saved && saved.idx > 0 && saved.idx < this.data.program.length
        ? el("button.btn.btn--ghost", { type: "button" }, "Продолжить: " + this.sceneLabel(saved.idx))
        : null;

      const tv = el("div.cover__tv", [
        el("div.cover__screen", [
          el("div.cover__star", { html: starSVG() }),
          el("p.cover__script", "С Новым годом!"),
          el("h1.cover__title", [el("span.cover__kicker", meta.kicker), el("span.cover__name", "«" + meta.title + "»")]),
          meta.subtitle ? el("p.cover__sub", meta.subtitle) : null,
          el("p.cover__cd"),
        ]),
        el("div.cover__knobs", { "aria-hidden": "true" }, [el("i"), el("i"), el("span", "ЭФИР")]),
      ]);

      this.cover = el("section.cover", { "aria-label": "Обложка эфира" }, [
        tv,
        el("div.cover__panel", [
          meta.demo ? el("p.cover__demo", "Демо-данные · замените в data/awards.js") : null,
          errors.length ? el("details.cover__errors", { open: true }, [
            el("summary", `В данных ${errors.length} ${OG.util.plural(errors.length, ["замечание", "замечания", "замечаний"])}`),
            el("ul", errors.map((e) => el("li", e))),
          ]) : null,
          pass, err,
          el("div.cover__lock", { hidden: true }, [
            el("p.cover__lock-title", "Эфир откроется в 00:00 по Москве"),
            el("p.cover__lock-time", "--:--:--"),
          ]),
          el("div.cover__btns", [startBtn, resumeBtn]),
          el("p.cover__hint", [
            el("kbd", "Пробел"), " дальше  ", el("kbd", "←"), " назад  ", el("kbd", "F"), " экран  ",
            el("kbd", "M"), " звук  ", el("kbd", "H"), " подсказка",
          ]),
          meta.showQr === false ? null : el("a.cover__link", { href: "gramoty.html" }, "Страница грамот для гостей →"),
        ]),
      ]);
      this.root.appendChild(this.cover);
      {
        const cd = this.cover.querySelector(".cover__cd");
        const target = OG.util.mskMidnight(Number(meta.nextYear));
        const f = () => {
          const left = target - Date.now();
          cd.textContent = meta.showCountdown !== false && left > 0 && left < 36 * 3600e3 ? "до 00:00 по Москве — " + OG.util.hms(left) : "";
        };
        f(); this.coverTimer = setInterval(f, 1000);
      }
      // Замок до полуночи: кнопки закрыты, идёт отсчёт; в 00:00 МСК открываются сами.
      // Для репетиции — клавиша R (К) на обложке.
      {
        const lock = this.cover.querySelector(".cover__lock");
        const lockTime = lock.querySelector(".cover__lock-time");
        const btns = [startBtn, resumeBtn].filter(Boolean);
        const target = OG.util.mskMidnight(Number(meta.nextYear));
        let locked = !!meta.lockUntilMidnight && target - Date.now() > 0;
        const unlock = (why) => {
          if (!locked) return;
          locked = false;
          clearInterval(this.lockTimer);
          btns.forEach((b) => { b.disabled = false; });
          lock.classList.add("is-open");
          lock.querySelector(".cover__lock-title").textContent = why === "rehearsal" ? "Репетиция: эфир открыт до полуночи" : "С Новым годом! Эфир открыт";
          lockTime.textContent = why === "rehearsal" ? "" : "00:00:00";
          if (why !== "rehearsal") { try { this.fx.salute(6, 2400); this.fx.confetti(160); } catch (e) {} }
          startBtn.focus();
        };
        if (locked) {
          lock.hidden = false;
          btns.forEach((b) => { b.disabled = true; });
          const tickLock = () => {
            const left = target - Date.now();
            if (left <= 0) return unlock("midnight");
            lockTime.textContent = OG.util.hms(left);
          };
          tickLock(); this.lockTimer = setInterval(tickLock, 250);
          this.coverKey = (e) => {
            if (!this.cover || e.target.closest("input, textarea")) return;
            if (/^[rRкК]$/.test(e.key)) unlock("rehearsal");
          };
          document.addEventListener("keydown", this.coverKey);
        }
      }
      this.setBg("bg-night");
      this.fx.snow(true, 0.8);
      document.body.classList.add("is-cover");

      const go = async (resume) => {
        err.textContent = "";
        if (sealed) {
          const input = this.cover.querySelector("#og-pass");
          const val = input.value.trim();
          const ok = val && (await OG.data.unlock(this.data, val));
          if (!ok) {
            err.textContent = val ? "Неверный пароль — победители не расшифровались." : "Введите пароль ведущего.";
            input.focus();
            return;
          }
          this.key = val;
        }
        OG.audio.init();
        this.requestFullscreen();
        if (this.data.program.some((p) => p.type === "likometr")) this.requestMic();
        this.closeCover(resume ? saved : null);
      };
      startBtn.addEventListener("click", () => go(false));
      if (resumeBtn) resumeBtn.addEventListener("click", () => go(true));
      if (pass) pass.querySelector("input").addEventListener("keydown", (e) => { if (e.key === "Enter") go(false); });
      setTimeout(() => (pass ? pass.querySelector("input") : startBtn).focus(), 50);
    }

    async closeCover(resume) {
      document.body.classList.remove("is-cover");
      clearInterval(this.coverTimer);
      clearInterval(this.lockTimer);
      if (this.coverKey) document.removeEventListener("keydown", this.coverKey);
      this.cover.classList.add("is-off");
      OG.audio.sfx.powerOn();
      await OG.util.sleep(reducedMotion() ? 0 : 650);
      this.cover.remove();
      this.cover = null;
      this.goScene(resume ? resume.idx : 0, resume ? resume.step : 0, 1, true);
    }

    async requestMic() {
      if (this.mic || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
        const ac = OG.audio.init();
        const src = ac.createMediaStreamSource(stream);
        const an = ac.createAnalyser();
        an.fftSize = 1024;
        src.connect(an);
        const buf = new Float32Array(an.fftSize);
        this.mic = {
          level() {
            an.getFloatTimeDomainData(buf);
            let s = 0;
            for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
            return Math.sqrt(s / buf.length);
          },
        };
      } catch (e) {
        this.mic = null; // ликометр перейдёт на ручной режим
      }
    }

    requestFullscreen() {
      const d = document.documentElement;
      if (document.fullscreenElement || !d.requestFullscreen) return;
      d.requestFullscreen().catch(() => {});
    }
    toggleFullscreen() {
      if (document.fullscreenElement) document.exitFullscreen();
      else this.requestFullscreen();
    }

    /* ── HUD и подсказка ──────────────────────────────────────── */
    buildHud() {
      const clock = el("span.hud__clock");
      const countdown = el("span.hud__count");
      const hud = el("header.hud", { "aria-hidden": "true" }, [
        el("div.hud__logo", [el("span.hud__star", { html: starSVG({ stroke: "#F3E7CF", sw: 4 }) }), el("span.hud__name", this.data.meta.title)]),
        el("div.hud__live", [el("i"), "ЭФИР"]),
        el("div.hud__time", [clock, countdown]),
      ]);
      const { mskMidnight, mskTime, hms, pad2 } = OG.util;
      const target = mskMidnight(Number(this.data.meta.nextYear));
      const tick = () => {
        const now = Date.now(), t = mskTime(now);
        clock.textContent = pad2(t.h) + ":" + pad2(t.m) + " МСК";
        const diff = target - now;
        hud.classList.toggle("hud--soon", this.data.meta.showCountdown !== false && diff > 0 && diff < 5 * 60e3);
        if (diff <= 0 && diff > -6 * 3600e3) countdown.textContent = "С Новым годом!";
        else if (diff > 0 && diff < 36 * 3600e3 && this.data.meta.showCountdown !== false) countdown.textContent = "до Нового года " + hms(diff);
        else countdown.textContent = "";
      };
      tick();
      setInterval(tick, 1000);
      return hud;
    }
    buildHelp() {
      const list = el("ol.help__scenes");
      const box = el("div.help", { hidden: true, role: "dialog", "aria-label": "Подсказка ведущему" }, [
        el("div.help__card", [
          el("h2", "Пульт ведущего"),
          el("ul.help__keys", [
            ["Пробел, →, Enter, кликер", "дальше"], ["←, PageUp", "назад"], ["N / P", "следующая / предыдущая сцена"],
            ["F", "полный экран"], ["M", "звук вкл/выкл"], ["C", "эффект кинескопа"], ["H, Esc", "закрыть подсказку"],
          ].map(([k, v]) => el("li", [el("kbd", k), " — ", v]))),
          el("h3", "Перейти к сцене"),
          list,
        ]),
      ]);
      box.addEventListener("click", (e) => { if (e.target === box) this.toggleHelp(false); });
      this.helpList = list;
      return box;
    }
    toggleHelp(force) {
      const show = force ?? this.help.hidden;
      this.help.hidden = !show;
      if (show) {
        this.helpList.innerHTML = "";
        this.data.program.forEach((_, i) => {
          const b = el("button", { type: "button", "aria-current": i === this.idx ? "true" : null }, this.sceneLabel(i));
          b.addEventListener("click", () => { this.toggleHelp(false); this.goScene(i, 0, 1); });
          this.helpList.appendChild(el("li", b));
        });
        const cur = this.helpList.querySelector("[aria-current]");
        (cur || this.helpList.querySelector("button"))?.focus();
      }
    }
    sceneLabel(i) {
      const p = this.data.program[i];
      if (!p) return "";
      const names = { intro: "Вступление", chronicle: "Кинохроника года", stats: "Итоги в цифрах", likometr: "Всенародное ликование", countdown: "Отсчёт до 00:00 МСК", finale: "Куранты и «С Новым годом!»", ads: "Рекламная пауза" };
      return p.type === "nomination" ? "«" + p.nomination.title + "»" : names[p.type] || p.type;
    }

    /* ── ввод ─────────────────────────────────────────────────── */
    bindInput() {
      document.addEventListener("keydown", (e) => {
        if (this.cover) return;
        if (e.target.closest && e.target.closest("input, textarea")) return;
        const k = e.key;
        if (!this.help.hidden) {
          if (k === "Escape" || k === "h" || k === "H" || k === "р" || k === "Р") { this.toggleHelp(false); e.preventDefault(); }
          return;
        }
        if ([" ", "ArrowRight", "ArrowDown", "Enter", "PageDown"].includes(k)) { e.preventDefault(); this.next(); }
        else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(k)) { e.preventDefault(); this.prev(); }
        else if (/^[fFаА]$/.test(k)) this.toggleFullscreen();
        else if (/^[mMьЬ]$/.test(k)) { OG.audio.setMuted(!OG.audio.muted); this.flash(OG.audio.muted ? "Звук выключен" : "Звук включён"); }
        else if (/^[hHрР?]$/.test(k)) this.toggleHelp();
        else if (/^[nNтТ]$/.test(k)) this.goScene(this.idx + 1, 0, 1);
        else if (/^[pPзЗ]$/.test(k)) this.goScene(this.idx - 1, 0, -1);
        else if (/^[cCсС]$/.test(k)) document.body.classList.toggle("no-crt");
      });
      this.stage.addEventListener("click", (e) => {
        if (this.cover || e.target.closest("button, a, input")) return;
        if (e.clientX < window.innerWidth * 0.25) this.prev(); else this.next();
      });
    }
    flash(text) {
      const n = el("div.toast", text);
      this.root.appendChild(n);
      setTimeout(() => n.remove(), 1600);
    }

    /* ── навигация ────────────────────────────────────────────── */
    next() {
      if (!this.scene || this.busy) return;
      if (this.scene.canNext && !this.scene.canNext(this.step)) return;
      if (this.step < this.scene.steps - 1) this.setStep(this.step + 1, 1);
      else if (this.idx < this.data.program.length - 1) this.goScene(this.idx + 1, 0, 1);
    }
    prev() {
      if (!this.scene || this.busy) return;
      if (this.step > 0) this.setStep(this.step - 1, -1);
      else if (this.idx > 0) this.goScene(this.idx - 1, -1, -1);
    }

    setBg(cls) {
      for (const c of BG_CLASSES) this.bg.classList.toggle(c, c === cls);
    }

    async goScene(i, step = 0, dir = 1, first = false) {
      if (i < 0 || i >= this.data.program.length || this.busy) return;
      this.busy = true;
      this.clearTimers();
      if (this.scene && this.scene.onLeave) this.scene.onLeave();
      this.fx.clear();
      if (!first) {
        OG.audio.sfx.static(0.32);
        await OG.staticBurst(this.staticCanvas, 300);
      }
      if (this.scene) this.scene.el.remove();

      const item = this.data.program[i];
      const factory = OG.scenes[item.type];
      let scene;
      try {
        scene = factory(this.ctx, item, i);
      } catch (err) {
        console.error(err);
        scene = OG.scenes.error(this.ctx, err);
      }
      this.scene = scene;
      this.idx = i;
      scene.el.classList.add("scene");
      this.setBg(scene.bg || "bg-night");
      this.fx.snow(!!scene.snow, scene.snow === true ? 1 : scene.snow || 0);
      document.body.dataset.scene = item.type;
      this.stage.appendChild(scene.el);
      const s = step < 0 ? scene.steps - 1 : Math.min(step, scene.steps - 1);
      // назад — без повторной анимации появления
      if (dir < 0 || step > 0) scene.el.classList.add("no-anim");
      void scene.el.offsetWidth;
      this.step = -1;
      this.busy = false;
      this.setStep(s, dir < 0 || step > 0 ? 0 : 1);
      if (dir < 0 || step > 0) requestAnimationFrame(() => requestAnimationFrame(() => scene.el.classList.remove("no-anim")));
    }

    setStep(s, dir) {
      this.clearTimers();
      const prevStep = this.step;
      this.step = s;
      const root = this.scene.el;
      root.dataset.step = s;
      root.querySelectorAll("[data-s]").forEach((n) => n.classList.toggle("on", s >= +n.dataset.s));
      root.querySelectorAll("[data-only]").forEach((n) => n.classList.toggle("on", n.dataset.only.split(",").map(Number).includes(s)));
      if (this.scene.onStep) this.scene.onStep(s, dir, prevStep);
      const total = this.data.program.length;
      this.progress.firstChild.style.transform = `scaleX(${(this.idx + (s + 1) / this.scene.steps) / total})`;
      this.savePos();
    }

    savePos() {
      try { localStorage.setItem(SAVE_KEY, JSON.stringify({ idx: this.idx, step: this.step, t: Date.now() })); } catch (e) {}
    }
    loadPos() {
      try {
        const v = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
        if (v && Date.now() - v.t < 8 * 3600e3) return v;
      } catch (e) {}
      return null;
    }
  }

  OG.Engine = Engine;
  OG.scenes = OG.scenes || {};
})();
