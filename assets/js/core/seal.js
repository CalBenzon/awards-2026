/* Расшифровка победителей: PBKDF2-SHA256 → AES-GCM (WebCrypto).
   Формат создаёт tools/seal.mjs. */
(function () {
  "use strict";
  const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  async function open(sealed, password) {
    if (!window.crypto || !crypto.subtle) throw new Error("Браузер не поддерживает WebCrypto (нужен https).");
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey(
      { name: "PBKDF2", salt: b64(sealed.salt), iterations: sealed.iter, hash: "SHA-256" },
      base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(sealed.iv) }, key, b64(sealed.data));
    return JSON.parse(new TextDecoder().decode(plain));
  }
  window.OG.seal = { open };
})();
