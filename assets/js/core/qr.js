/* QR-код как SVG (библиотека qrcode-generator, MIT). */
(function () {
  "use strict";
  function svg(text, { dark = "#1E1A17", light = "#F3E7CF", margin = 2 } = {}) {
    const qr = window.qrcode(0, "M");
    qr.addData(text);
    qr.make();
    const n = qr.getModuleCount();
    const size = n + margin * 2;
    let path = "";
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (qr.isDark(r, c)) path += `M${c + margin} ${r + margin}h1v1h-1z`;
      }
    }
    return `<svg viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" role="img" aria-label="QR-код со ссылкой на грамоты"><rect width="${size}" height="${size}" fill="${light}"/><path d="${path}" fill="${dark}"/></svg>`;
  }
  /** Ссылка на страницу грамот (с ключом, если победители засекречены) */
  function gramotyUrl(meta, key) {
    let base;
    if (meta.siteUrl) base = new URL("gramoty.html", meta.siteUrl.replace(/\/?$/, "/"));
    else base = new URL("gramoty.html", location.href);
    base.hash = key ? "k=" + encodeURIComponent(key) : "";
    return base.toString();
  }
  window.OG.qr = { svg, gramotyUrl };
})();
