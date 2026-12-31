/* Визуальные эффекты на canvas: снег, салют, конфетти-серпантин, помехи. */
(function () {
  "use strict";
  const { reducedMotion } = window.OG.util;

  const SALUTE = ["#FFD36E", "#FF4D4D", "#FFF4D6", "#7FE0A0", "#7FB8FF", "#FF9F43"];
  const CONFETTI = ["#C8232B", "#E7B34E", "#F3E7CF", "#2F5D50", "#1F3A5F", "#F28AA0"];

  class FX {
    constructor(canvas) {
      this.c = canvas;
      this.g = canvas.getContext("2d");
      this.parts = [];
      this.flakes = [];
      this.snowOn = false;
      this.snowDensity = 1;
      this.auto = null;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.resize = this.resize.bind(this);
      window.addEventListener("resize", this.resize);
      this.resize();
      this.last = performance.now();
      this.loop = this.loop.bind(this);
      requestAnimationFrame(this.loop);
    }
    resize() {
      this.w = window.innerWidth; this.h = window.innerHeight;
      this.c.width = Math.round(this.w * this.dpr); this.c.height = Math.round(this.h * this.dpr);
      this.g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    snow(on, density = 1) {
      this.snowOn = on && !reducedMotion();
      this.snowDensity = density;
    }
    /** Один залп салюта в точке (x,y в долях экрана) */
    burst(x = Math.random() * 0.8 + 0.1, y = Math.random() * 0.35 + 0.12, opts = {}) {
      if (reducedMotion()) return;
      const cx = x * this.w, cy = y * this.h;
      const color = opts.color || SALUTE[Math.floor(Math.random() * SALUTE.length)];
      const color2 = SALUTE[Math.floor(Math.random() * SALUTE.length)];
      const n = opts.n || 90;
      const speed = (opts.speed || 1) * Math.min(this.w, this.h) * 0.0065;
      const ring = Math.random() < 0.3;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.1;
        const s = speed * (ring ? 1 : 0.35 + Math.random() * 0.75);
        this.parts.push({
          k: "spark", x: cx, y: cy, px: cx, py: cy,
          vx: Math.cos(a) * s, vy: Math.sin(a) * s,
          life: 1, decay: 0.008 + Math.random() * 0.01,
          col: Math.random() < 0.7 ? color : color2, size: 1.6 + Math.random() * 1.6,
          glitter: Math.random() < 0.35,
        });
      }
      // Вспышка
      this.parts.push({ k: "flash", x: cx, y: cy, life: 1, decay: 0.06, r: speed * 14, col: color });
    }
    /** Ракета, взлетающая снизу и взрывающаяся */
    rocket(x = Math.random() * 0.7 + 0.15, targetY = Math.random() * 0.3 + 0.12) {
      if (reducedMotion()) return;
      const sx = x * this.w, sy = this.h + 10;
      const ty = targetY * this.h;
      const T = 0.9 + Math.random() * 0.3;
      this.parts.push({ k: "rocket", x: sx, y: sy, sy, ty, t: 0, T, tx: x, tY: targetY, px: sx, py: sy });
    }
    salute(count = 6, spread = 2400) {
      for (let i = 0; i < count; i++) {
        setTimeout(() => { this.rocket(); window.OG.audio && window.OG.audio.sfx.firework(0.15); }, (i / count) * spread + Math.random() * 200);
      }
    }
    /** Непрерывный салют (финал) */
    autoSalute(on, every = 900) {
      clearInterval(this.auto);
      this.auto = null;
      if (on && !reducedMotion()) {
        this.auto = setInterval(() => { this.rocket(); if (Math.random() < 0.6) window.OG.audio.sfx.firework(0.15); }, every);
      }
    }
    /** Конфетти и серпантин сверху */
    confetti(n = 160) {
      if (reducedMotion()) return;
      for (let i = 0; i < n; i++) {
        const ribbon = Math.random() < 0.22;
        this.parts.push({
          k: ribbon ? "ribbon" : "conf",
          x: Math.random() * this.w, y: -20 - Math.random() * this.h * 0.6,
          vx: (Math.random() - 0.5) * 1.2, vy: 1.4 + Math.random() * 2.4,
          rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 0.2,
          ph: Math.random() * Math.PI * 2, size: 5 + Math.random() * 7,
          col: CONFETTI[Math.floor(Math.random() * CONFETTI.length)], life: 1,
          len: 40 + Math.random() * 60,
        });
      }
    }
    clear() {
      this.parts.length = 0;
      this.autoSalute(false);
    }
    loop(t) {
      const dt = Math.min(2.5, (t - this.last) / 16.67);
      this.last = t;
      const g = this.g;
      g.clearRect(0, 0, this.w, this.h);

      // Снег
      if (this.snowOn) {
        const want = Math.round((this.w * this.h) / 9000 * this.snowDensity);
        while (this.flakes.length < want) this.flakes.push(this.newFlake(true));
      }
      if (this.flakes.length) {
        g.fillStyle = "rgba(255,250,240,0.85)";
        for (let i = this.flakes.length - 1; i >= 0; i--) {
          const f = this.flakes[i];
          f.y += f.vy * dt; f.ph += 0.01 * dt; f.x += Math.sin(f.ph) * 0.35 * dt + f.vx * dt;
          if (f.y > this.h + 6 || f.x < -10 || f.x > this.w + 10) {
            if (this.snowOn) this.flakes[i] = this.newFlake(false); else this.flakes.splice(i, 1);
            continue;
          }
          g.globalAlpha = f.a;
          g.beginPath(); g.arc(f.x, f.y, f.r, 0, Math.PI * 2); g.fill();
        }
        g.globalAlpha = 1;
      }

      // Частицы
      g.globalCompositeOperation = "lighter";
      for (let i = this.parts.length - 1; i >= 0; i--) {
        const p = this.parts[i];
        if (p.k === "rocket") {
          p.t += dt / 60;
          const k = Math.min(1, p.t / p.T);
          const e = 1 - Math.pow(1 - k, 2);
          p.px = p.x; p.py = p.y;
          p.y = p.sy + (p.ty - p.sy) * e;
          p.x += Math.sin(p.t * 9) * 0.3;
          g.strokeStyle = "rgba(255,220,160,0.9)"; g.lineWidth = 2;
          g.beginPath(); g.moveTo(p.px, p.py + 6); g.lineTo(p.x, p.y); g.stroke();
          if (Math.random() < 0.8) this.parts.push({ k: "spark", x: p.x, y: p.y + 4, px: p.x, py: p.y, vx: (Math.random() - 0.5) * 0.6, vy: 0.8, life: 0.6, decay: 0.04, col: "#FFD9A0", size: 1.2 });
          if (k >= 1) { this.parts.splice(i, 1); this.burst(p.x / this.w, p.y / this.h); }
          continue;
        }
        if (p.k === "flash") {
          p.life -= p.decay * dt;
          if (p.life <= 0) { this.parts.splice(i, 1); continue; }
          const grd = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
          grd.addColorStop(0, `rgba(255,240,210,${0.5 * p.life})`);
          grd.addColorStop(1, "rgba(255,240,210,0)");
          g.fillStyle = grd;
          g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
          continue;
        }
        if (p.k === "spark") {
          p.px = p.x; p.py = p.y;
          p.vx *= Math.pow(0.975, dt); p.vy = p.vy * Math.pow(0.975, dt) + 0.045 * dt;
          p.x += p.vx * dt; p.y += p.vy * dt;
          p.life -= p.decay * dt;
          if (p.life <= 0) { this.parts.splice(i, 1); continue; }
          const a = p.glitter ? p.life * (0.4 + 0.6 * Math.random()) : p.life;
          g.globalAlpha = Math.max(0, a);
          g.strokeStyle = p.col; g.lineWidth = p.size;
          g.lineCap = "round";
          g.beginPath(); g.moveTo(p.px, p.py); g.lineTo(p.x, p.y); g.stroke();
          g.globalAlpha = 1;
          continue;
        }
      }
      g.globalCompositeOperation = "source-over";
      for (let i = this.parts.length - 1; i >= 0; i--) {
        const p = this.parts[i];
        if (p.k !== "conf" && p.k !== "ribbon") continue;
        p.ph += 0.06 * dt; p.rot += p.vr * dt;
        p.x += (p.vx + Math.sin(p.ph) * 0.8) * dt; p.y += p.vy * dt;
        if (p.y > this.h + 80) { this.parts.splice(i, 1); continue; }
        g.fillStyle = p.col; g.strokeStyle = p.col;
        if (p.k === "conf") {
          g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
          g.scale(1, Math.cos(p.ph * 1.7));
          g.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
          g.restore();
        } else {
          // Серпантин — волнистая лента
          g.lineWidth = 3.2; g.lineCap = "round";
          g.beginPath();
          for (let s = 0; s <= 12; s++) {
            const yy = p.y - (s / 12) * p.len;
            const xx = p.x + Math.sin(p.ph + s * 0.9) * 7;
            s ? g.lineTo(xx, yy) : g.moveTo(xx, yy);
          }
          g.stroke();
        }
      }
      requestAnimationFrame(this.loop);
    }
    newFlake(anywhere) {
      const r = Math.random();
      return {
        x: Math.random() * this.w, y: anywhere ? Math.random() * this.h : -8,
        r: 0.8 + r * 2.4, vy: 0.35 + r * 1.1, vx: (Math.random() - 0.5) * 0.15,
        a: 0.35 + r * 0.55, ph: Math.random() * 6,
      };
    }
  }

  /** Короткие телевизионные помехи поверх всего (переключение канала) */
  function staticBurst(canvas, ms = 320) {
    if (reducedMotion()) return Promise.resolve();
    return new Promise((resolve) => {
      const g = canvas.getContext("2d");
      const w = (canvas.width = 320), h = (canvas.height = 180);
      const img = g.createImageData(w, h);
      canvas.classList.add("on");
      const t0 = performance.now();
      (function frame(t) {
        const k = (t - t0) / ms;
        const d = img.data;
        const band = Math.floor(Math.random() * h);
        for (let i = 0; i < d.length; i += 4) {
          const row = (i / 4 / w) | 0;
          let v = Math.random() * 255;
          if (Math.abs(row - band) < 6) v = 255 - v * 0.3;
          d[i] = d[i + 1] = d[i + 2] = v;
          d[i + 3] = 255;
        }
        g.putImageData(img, 0, 0);
        if (k < 1) requestAnimationFrame(frame);
        else { canvas.classList.remove("on"); resolve(); }
      })(t0);
    });
  }

  window.OG.FX = FX;
  window.OG.staticBurst = staticBurst;
})();
