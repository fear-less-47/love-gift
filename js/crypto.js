/* Locks the secret part of a gift with the passkey.
   AES-256-GCM, key made from the passkey with PBKDF2-SHA256.
   Nobody (not even the site owner) can open it without the passkey. */
(function () {
"use strict";
const ITER = 600000;
const te = new TextEncoder(), td = new TextDecoder();
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function deriveKey(pass, salt, iter) {
  const base = await crypto.subtle.importKey('raw', te.encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function encryptBytes(key, bytes) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes));
  const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); return out;
}
async function decryptBytes(key, data) {
  data = new Uint8Array(data);
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.subarray(0, 12) }, key, data.subarray(12)));
}
/* Make a new key from a passkey (used once, when the gift is created) */
async function newKey(pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { key: await deriveKey(pass, salt, ITER), salt: b64(salt), iter: ITER };
}
async function sealJSON(k, obj) {
  const ct = await encryptBytes(k.key, te.encode(JSON.stringify(obj)));
  return { v: 1, salt: k.salt, iter: k.iter, ct: b64(ct) };
}
/* Throws if the passkey is wrong */
async function openJSON(pass, env) {
  const key = await deriveKey(pass, unb64(env.salt), env.iter);
  const obj = JSON.parse(td.decode(await decryptBytes(key, unb64(env.ct))));
  return { obj, key };
}
window.GiftCrypto = { newKey, sealJSON, openJSON, encryptBytes, decryptBytes };
})();
