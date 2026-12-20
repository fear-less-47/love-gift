/* Talks to Supabase (or, in demo mode, to this browser's own storage). */
(function () {
"use strict";
const S = window.SITE;
const DEMO = !S.SUPABASE_URL;
const URL0 = (S.SUPABASE_URL || '').replace(/\/$/, '');

/* ---------------- Supabase (REST) ---------------- */
function headers(token, extra) {
  const h = { apikey: S.SUPABASE_ANON_KEY };
  // new "sb_publishable_" keys go only in apikey; old JWT anon keys / user tokens also go in Authorization
  const bearer = token || (S.SUPABASE_ANON_KEY.startsWith('eyJ') ? S.SUPABASE_ANON_KEY : '');
  if (bearer) h.Authorization = 'Bearer ' + bearer;
  return Object.assign(h, extra || {});
}
async function check(res) {
  if (res.ok) { const t = await res.text(); return t ? JSON.parse(t) : null; }
  let msg = res.status + '';
  try { const j = await res.json(); msg = j.message || j.error_description || j.error || j.msg || msg; } catch (e) {}
  const err = new Error(msg); err.status = res.status; throw err;
}
const rpc = (fn, args, token) => fetch(`${URL0}/rest/v1/rpc/${fn}`, {
  method: 'POST', headers: headers(token, { 'Content-Type': 'application/json' }), body: JSON.stringify(args || {})
}).then(check);

const SB = {
  checkCode: code => rpc('check_code', { p_code: code }),
  startGift: code => rpc('start_gift', { p_code: code }),
  async upload(path, blob, type) {
    const res = await fetch(`${URL0}/storage/v1/object/${S.BUCKET}/${path}`, {
      method: 'POST', headers: headers(null, { 'Content-Type': type || blob.type || 'application/octet-stream', 'x-upsert': 'false' }), body: blob
    });
    await check(res); return path;
  },
  finishGift: (code, id, pub, secret) => rpc('finish_gift', { p_code: code, p_id: id, p_public: pub, p_secret: secret }),
  getGift: id => rpc('get_gift', { p_id: id }),
  publicUrl: async path => `${URL0}/storage/v1/object/public/${S.BUCKET}/${path}`,
  async fetchFile(path) {
    const res = await fetch(`${URL0}/storage/v1/object/public/${S.BUCKET}/${path}`);
    if (!res.ok) throw new Error('file ' + res.status);
    return res.arrayBuffer();
  },

  /* ---- admin (owner only) ---- */
  async signIn(email, password) {
    const res = await fetch(`${URL0}/auth/v1/token?grant_type=password`, {
      method: 'POST', headers: headers(null, { 'Content-Type': 'application/json' }), body: JSON.stringify({ email, password })
    });
    const j = await check(res); return j.access_token;
  },
  listCodes: token => fetch(`${URL0}/rest/v1/access_codes?select=*&order=created_at.desc`, { headers: headers(token) }).then(check),
  addCodes: (token, rows) => fetch(`${URL0}/rest/v1/access_codes`, {
    method: 'POST', headers: headers(token, { 'Content-Type': 'application/json', Prefer: 'return=representation' }), body: JSON.stringify(rows)
  }).then(check),
  updateCode: (token, code, patch) => fetch(`${URL0}/rest/v1/access_codes?code=eq.${encodeURIComponent(code)}`, {
    method: 'PATCH', headers: headers(token, { 'Content-Type': 'application/json' }), body: JSON.stringify(patch)
  }).then(check),
  deleteCode: (token, code) => fetch(`${URL0}/rest/v1/access_codes?code=eq.${encodeURIComponent(code)}`, { method: 'DELETE', headers: headers(token) }).then(check),
  async deleteGift(token, id) {
    const names = [];
    for (const sub of ['pub', 'sec']) {
      const list = await fetch(`${URL0}/storage/v1/object/list/${S.BUCKET}`, {
        method: 'POST', headers: headers(token, { 'Content-Type': 'application/json' }), body: JSON.stringify({ prefix: `${id}/${sub}`, limit: 1000 })
      }).then(check);
      (list || []).forEach(f => names.push(`${id}/${sub}/${f.name}`));
    }
    if (names.length) await fetch(`${URL0}/storage/v1/object/${S.BUCKET}`, {
      method: 'DELETE', headers: headers(token, { 'Content-Type': 'application/json' }), body: JSON.stringify({ prefixes: names })
    }).then(check);
    await fetch(`${URL0}/rest/v1/gifts?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', headers: headers(token) }).then(check);
  }
};

/* ---------------- Demo mode (IndexedDB in this browser) ---------------- */
let dbp = null;
function db() {
  if (dbp) return dbp;
  dbp = new Promise((ok, bad) => {
    const r = indexedDB.open('love-gift-demo', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('files'); r.result.createObjectStore('gifts'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error);
  });
  return dbp;
}
async function idb(store, mode, fn) {
  const d = await db();
  return new Promise((ok, bad) => {
    const tx = d.transaction(store, mode), req = fn(tx.objectStore(store));
    tx.oncomplete = () => ok(req && req.result); tx.onerror = () => bad(tx.error);
  });
}
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');
const DEMO_API = {
  checkCode: async () => 'ok',
  startGift: async () => rid(),
  upload: async (path, blob) => { await idb('files', 'readwrite', s => s.put(blob, path)); return path; },
  finishGift: async (code, id, pub, secret) => { await idb('gifts', 'readwrite', s => s.put({ public: pub, secret }, id)); return id; },
  getGift: id => idb('gifts', 'readonly', s => s.get(id)),
  publicUrl: async path => { const b = await idb('files', 'readonly', s => s.get(path)); return b ? URL.createObjectURL(b) : ''; },
  fetchFile: async path => { const b = await idb('files', 'readonly', s => s.get(path)); if (!b) throw new Error('missing'); return b.arrayBuffer(); },
  signIn: async () => 'demo', listCodes: async () => [], updateCode: async () => {}, addCodes: async (t, rows) => rows, deleteCode: async () => {}, deleteGift: async () => {}
};

window.API = Object.assign({ DEMO }, DEMO ? DEMO_API : SB);
})();
