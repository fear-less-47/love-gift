(function () {
"use strict";
const S = window.SITE, L = window.LIBRARY;
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------------- state ---------------- */
const DEFAULTS = {
  flowers: ['lib:red-hibiscus', 'lib:pink-blossom', 'lib:white-dahlia'], deco: 'lib:blue-blossom',
  giftCaption: 'For you, my love.', giftHint: '(tap to open)',
  heroTitle: 'From me to you.', heroSubtitle: 'This is how much I love you.', hero: null,
  moments: [
    { type: 'quote', reveal: 'up', text: 'With you, every [day] feels like [spring].\nYou are my [favourite] place to [be].' },
    { type: 'quote', reveal: 'right', text: 'Miles apart, but my [heart]\nnever leaves your [side].' }
  ],
  lockHint: 'tap to open',
  galleryTitle: 'Our little world', gallerySubtitle: 'every picture, a memory', photos: [],
  letter: 'My dearest,\n\nWrite your letter here…\n\nAlways yours.',
  footerTitle: 'I will always love you', footerSignature: 'From, your forever', music: '', musicStart: 0, musicEnd: 0
};
const st = JSON.parse(JSON.stringify(DEFAULTS));
const files = {};   // key -> { blob, url, type }
let fileSeq = 0, code = '', trial = false;
const TEXT_KEYS = ['giftCaption', 'giftHint', 'heroTitle', 'heroSubtitle', 'lockHint', 'galleryTitle', 'gallerySubtitle', 'letter', 'footerTitle', 'footerSignature'];

/* ---------------- image helpers ---------------- */
async function processImage(file, max, keepPng) {
  let bmp = null, url = null;
  try { bmp = await createImageBitmap(file); }
  catch (e) {
    url = URL.createObjectURL(file);
    bmp = await new Promise((ok, bad) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => bad(new Error('img')); im.src = url; });
  }
  const w = bmp.width, h = bmp.height, s = Math.min(1, max / Math.max(w, h));
  const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * s)); cv.height = Math.max(1, Math.round(h * s));
  const cx = cv.getContext('2d');
  const png = keepPng && /png|webp|gif/.test(file.type);
  if (!png) { cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); }
  cx.drawImage(bmp, 0, 0, cv.width, cv.height);
  const type = png ? 'image/png' : 'image/jpeg';
  const blob = await new Promise(r => cv.toBlob(r, type, .85));
  // free memory right away (iPhone Safari has a small limit for canvases)
  try { if (bmp.close) bmp.close(); } catch (e) {}
  if (url) URL.revokeObjectURL(url);
  cv.width = cv.height = 0;
  if (!blob) throw new Error('canvas');
  return addFile(blob, type);
}
function addFile(blob, type) {
  const key = 'f' + (++fileSeq);
  files[key] = { blob, type: type || blob.type, url: URL.createObjectURL(blob) };
  return key;
}
const fileUrl = key => key && files[key] ? files[key].url : '';
async function pick(input, fn) {
  const list = [...input.files]; input.value = '';
  for (const f of list) {
    try { await fn(f); } catch (e) { alert('Sorry, this picture could not be read: ' + f.name + '\nTry a JPG or PNG.'); }
  }
}

/* resolve a flower/deco spec to something an <img> can show */
function specSrc(spec, kind) {
  if (!spec) return '';
  if (spec.startsWith('up:')) return fileUrl(spec.slice(3));
  if (spec.startsWith('lib:')) { const it = (L[kind] || []).find(x => x.id === spec.slice(4)); return it ? it.src : ''; }
  return kind === 'branches' ? Flowers.deco(spec) : Flowers.bloom(spec);
}

/* ---------------- 1. flowers ---------------- */
let curType = 'rose', curColor = 'pink', decoColor = 'red';
function renderFlowers() {
  $('selFlowers').innerHTML = st.flowers.map((s, i) => `<div class="chip"><img src="${esc(specSrc(s, 'blooms'))}" alt=""><button class="x" data-rmf="${i}">✕</button></div>`).join('')
    || '<p class="help" style="margin:auto">No flowers chosen, so default roses will be used</p>';
  $('flowerTypes').innerHTML = Flowers.TYPES.map(t => `<button class="type${t.id === curType ? ' on' : ''}" data-type="${t.id}"><img src="${Flowers.bloom(`d:${t.id}:${t.colors ? curColor : 'yellow'}`)}" alt="">${t.name}</button>`).join('');
  const t = Flowers.TYPES.find(x => x.id === curType);
  $('flowerColors').innerHTML = t.colors ? Flowers.COLORS.map(c => `<button class="sw${c === curColor ? ' on' : ''}" data-col="${c}" title="${c}" style="background:${Flowers.PRESETS[c].base}"></button>`).join('') : '';
  $('libBloomsWrap').classList.toggle('hidden', !L.blooms.length);
  $('libBlooms').innerHTML = L.blooms.map(b => `<div class="tile" data-lib="${esc(b.id)}"><img src="${esc(b.src)}" alt="">${esc(b.name)}</div>`).join('');
  const full = st.flowers.length >= S.MAX_FLOWERS;
  $('addDrawn').disabled = full;
}
function addFlower(spec) {
  if (st.flowers.length >= S.MAX_FLOWERS) return alert(`You can choose up to ${S.MAX_FLOWERS} flowers. Remove one first.`);
  st.flowers.push(spec); renderFlowers();
}
$('selFlowers').onclick = e => { const b = e.target.closest('[data-rmf]'); if (b) { st.flowers.splice(+b.dataset.rmf, 1); renderFlowers(); } };
$('flowerTypes').onclick = e => { const b = e.target.closest('[data-type]'); if (b) { curType = b.dataset.type; renderFlowers(); } };
$('flowerColors').onclick = e => { const b = e.target.closest('[data-col]'); if (b) { curColor = b.dataset.col; renderFlowers(); } };
$('addDrawn').onclick = () => { const t = Flowers.TYPES.find(x => x.id === curType); addFlower(`d:${curType}:${t.colors ? curColor : 'yellow'}`); };
$('libBlooms').onclick = e => { const b = e.target.closest('[data-lib]'); if (b) addFlower('lib:' + b.dataset.lib); };
$('upFlower').onchange = e => pick(e.target, async f => addFlower('up:' + await processImage(f, 400, true)));

function renderDeco() {
  const opts = [{ spec: 'none', label: 'None' }]
    .concat(Flowers.BRANCH_TYPES.map(b => ({ spec: `d:${b.id}:${decoColor}`, label: b.name, drawn: b.id })))
    .concat(L.branches.map(b => ({ spec: 'lib:' + b.id, label: b.name })));
  if (st.deco.startsWith('up:')) opts.push({ spec: st.deco, label: 'Yours' });
  const curDrawn = st.deco.startsWith('d:') ? st.deco.split(':')[1] : null;
  $('decoGrid').innerHTML = opts.map(o => {
    const on = o.drawn ? curDrawn === o.drawn : st.deco === o.spec;
    return `<div class="tile${on ? ' on' : ''}" data-deco="${esc(o.spec)}">${o.spec === 'none' ? '<div class="none">∅</div>' : `<img src="${esc(specSrc(o.spec, 'branches'))}" alt="">`}${esc(o.label)}</div>`;
  }).join('');
  $('decoColors').innerHTML = curDrawn ? Flowers.COLORS.map(c => `<button class="sw${c === decoColor ? ' on' : ''}" data-dcol="${c}" style="background:${Flowers.PRESETS[c].base}"></button>`).join('') : '';
}
$('decoGrid').onclick = e => { const b = e.target.closest('[data-deco]'); if (b) { st.deco = b.dataset.deco; renderDeco(); } };
$('decoColors').onclick = e => { const b = e.target.closest('[data-dcol]'); if (b) { decoColor = b.dataset.dcol; st.deco = `d:${st.deco.split(':')[1]}:${decoColor}`; renderDeco(); } };
$('upDeco').onchange = e => pick(e.target, async f => { st.deco = 'up:' + await processImage(f, 600, true); renderDeco(); });

/* ---------------- text fields ---------------- */
document.querySelectorAll('[data-k]').forEach(el => {
  el.value = st[el.dataset.k];
  el.addEventListener('input', () => { st[el.dataset.k] = el.value; saveTexts(); });
});
function saveTexts() {
  try {
    const t = {}; TEXT_KEYS.forEach(k => t[k] = st[k]);
    t.quotes = st.moments.filter(m => m.type === 'quote').map(m => ({ text: m.text, reveal: m.reveal }));
    localStorage.setItem('lg-draft-' + code, JSON.stringify(t));
  } catch (e) {}
}
function loadTexts() {
  try {
    const t = JSON.parse(localStorage.getItem('lg-draft-' + code) || 'null'); if (!t) return;
    TEXT_KEYS.forEach(k => { if (typeof t[k] === 'string') st[k] = t[k]; });
    if (Array.isArray(t.quotes)) st.moments = t.quotes.map(q => ({ type: 'quote', text: q.text, reveal: q.reveal || 'up' }));
    document.querySelectorAll('[data-k]').forEach(el => el.value = st[el.dataset.k]);
  } catch (e) {}
}

/* ---------------- 3. hero ---------------- */
function renderHero() {
  const u = fileUrl(st.hero);
  $('heroThumb').style.backgroundImage = u ? `url("${u}")` : ''; $('heroThumb').textContent = u ? '' : '♡';
  $('rmHero').classList.toggle('hidden', !u);
}
$('upHero').onchange = e => pick(e.target, async f => { st.hero = await processImage(f, 1200, true); renderHero(); });
$('rmHero').onclick = () => { st.hero = null; renderHero(); };

/* ---------------- 4. moments ---------------- */
const REVEALS = [['up', 'Rise up'], ['left', 'Slide from left'], ['right', 'Slide from right'], ['zoom', 'Zoom in']];
function renderMoments() {
  $('momentList').innerHTML = st.moments.map((m, i) => {
    const sel = `<select data-mi="${i}" data-mf="reveal">${REVEALS.map(r => `<option value="${r[0]}"${m.reveal === r[0] ? ' selected' : ''}>${r[1]}</option>`).join('')}</select>`;
    const body = m.type === 'quote'
      ? `<textarea rows="3" data-mi="${i}" data-mf="text" maxlength="220">${esc(m.text)}</textarea>`
      : `<div class="upl"><div class="thumb" style="background-image:${m.file ? `url('${fileUrl(m.file)}')` : 'none'}">${m.file ? '' : '📷'}</div>
         <div style="flex:1"><label class="btn small">⬆ ${m.file ? 'Change' : 'Choose'} photo<input type="file" accept="image/*" data-mup="${i}"></label>
         <input type="text" placeholder="Caption" data-mi="${i}" data-mf="caption" value="${esc(m.caption)}" maxlength="60" style="margin-top:8px"></div></div>`;
    return `<div class="item"><div class="bar">${m.type === 'quote' ? '💬 Message' : '📷 Photo'} ${i + 1}<span class="sp"></span>
      <button class="icon" data-mmv="${i}" data-d="-1">↑</button><button class="icon" data-mmv="${i}" data-d="1">↓</button><button class="icon" data-mrm="${i}">✕</button></div>
      ${body}<div style="margin-top:8px">${sel}</div></div>`;
  }).join('') || '<p class="help">No moments yet.</p>';
  $('addQuote').disabled = $('addMomentPhoto').disabled = st.moments.length >= S.MAX_MOMENTS;
}
$('momentList').addEventListener('input', e => {
  const el = e.target; if (el.dataset.mi == null) return;
  st.moments[+el.dataset.mi][el.dataset.mf] = el.value; saveTexts();
});
$('momentList').addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.mup != null) pick(el, async f => { st.moments[+el.dataset.mup].file = await processImage(f, 1400, false); renderMoments(); });
});
$('momentList').onclick = e => {
  const mv = e.target.closest('[data-mmv]'), rm = e.target.closest('[data-mrm]');
  if (mv) { const i = +mv.dataset.mmv, j = i + +mv.dataset.d; if (j < 0 || j >= st.moments.length) return; [st.moments[i], st.moments[j]] = [st.moments[j], st.moments[i]]; renderMoments(); saveTexts(); }
  if (rm) { st.moments.splice(+rm.dataset.mrm, 1); renderMoments(); saveTexts(); }
};
$('addQuote').onclick = () => { st.moments.push({ type: 'quote', reveal: 'up', text: '' }); renderMoments(); };
$('addMomentPhoto').onclick = () => { st.moments.push({ type: 'photo', reveal: 'left', file: null, caption: '' }); renderMoments(); };

/* ---------------- 6. gallery ---------------- */
function renderPhotos() {
  $('photoCount').textContent = st.photos.length; $('photoMax').textContent = S.MAX_GALLERY_PHOTOS;
  $('photoList').innerHTML = st.photos.map((p, i) => `<div class="ph-item"><div class="img" style="background-image:url('${fileUrl(p.file)}')"></div>
    <input type="text" placeholder="Caption (optional)" data-pi="${i}" value="${esc(p.caption)}" maxlength="40">
    <div class="row"><button class="icon" data-pmv="${i}" data-d="-1">←</button><button class="icon" data-pmv="${i}" data-d="1">→</button><button class="icon" data-prm="${i}">✕</button></div></div>`).join('');
}
$('upPhotos').onchange = e => {
  const room = S.MAX_GALLERY_PHOTOS - st.photos.length;
  if (e.target.files.length > room) alert(`You can add ${room} more photo(s). Only the first ${room} will be added.`);
  const list = [...e.target.files].slice(0, room); e.target.value = '';
  (async () => { for (const f of list) { try { st.photos.push({ file: await processImage(f, 1600, false), caption: '' }); renderPhotos(); } catch (er) { alert('Could not read ' + f.name); } } })();
};
$('photoList').addEventListener('input', e => { const el = e.target; if (el.dataset.pi != null) st.photos[+el.dataset.pi].caption = el.value; });
$('photoList').onclick = e => {
  const mv = e.target.closest('[data-pmv]'), rm = e.target.closest('[data-prm]');
  if (mv) { const i = +mv.dataset.pmv, j = i + +mv.dataset.d; if (j < 0 || j >= st.photos.length) return; [st.photos[i], st.photos[j]] = [st.photos[j], st.photos[i]]; renderPhotos(); }
  if (rm) { st.photos.splice(+rm.dataset.prm, 1); renderPhotos(); }
};

/* ---------------- 8. music ---------------- */
function renderMusic() {
  const opts = [{ v: '', name: 'No music' }].concat(L.music.map(m => ({ v: 'lib:' + m.id, name: m.name })));
  if (st.music.startsWith('up:')) opts.push({ v: st.music, name: '🎵 Your uploaded song' });
  $('musicList').innerHTML = opts.map(o => `<label style="display:flex;gap:10px;align-items:center;padding:6px 0;cursor:pointer"><input type="radio" name="music" value="${esc(o.v)}"${st.music === o.v ? ' checked' : ''}> ${esc(o.name)}</label>`).join('');
}
$('musicList').onchange = e => { st.music = e.target.value; loadTrim(); };
$('upMusic').onchange = e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (f.size > 8 * 1024 * 1024) return alert('This song is bigger than 8 MB. Please choose a smaller file.');
  st.music = 'up:' + addFile(f, f.type || 'audio/mpeg'); $('musicName').textContent = 'Uploaded: ' + f.name; renderMusic(); loadTrim();
};
const musicSrc = () => st.music.startsWith('up:') ? fileUrl(st.music.slice(3)) : st.music.startsWith('lib:') ? ((L.music.find(m => m.id === st.music.slice(4)) || {}).src || '') : '';

/* ---- music trimmer ---- */
let trimBuf = null, trimPeaks = [], trimPlayer = null, trimToken = 0;
const MIN_LOOP = 3;
const mmss = t => { t = Math.max(0, t || 0); return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'); };
function stopTrim() { if (trimPlayer) { trimPlayer.stop(); trimPlayer = null; } $('tPlay').textContent = '▶ Play selection'; }
async function loadTrim() {
  stopTrim(); trimBuf = null; const my = ++trimToken;
  const src = musicSrc();
  $('musicTrim').classList.add('hidden');
  if (!src) return;
  $('musicLoading').classList.remove('hidden');
  try {
    const buf = await AudioLoop.load(src);
    if (my !== trimToken) return;
    trimBuf = buf; trimPeaks = AudioLoop.peaks(buf, 300);
    const d = buf.duration;
    $('tStart').max = $('tEnd').max = d.toFixed(1);
    st.musicStart = 0; st.musicEnd = +d.toFixed(1);
    $('tStart').value = 0; $('tEnd').value = st.musicEnd;
    $('musicTrim').classList.remove('hidden'); drawWave();
  } catch (e) { if (my === trimToken) alert('Sorry, this song could not be read. Try an mp3 file.'); }
  $('musicLoading').classList.add('hidden');
}
function drawWave() {
  if (!trimBuf) return;
  const cv = $('wave'), dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = 80;
  cv.width = w * dpr; cv.height = h * dpr; const x = cv.getContext('2d'); x.scale(dpr, dpr); x.clearRect(0, 0, w, h);
  const d = trimBuf.duration, a = st.musicStart / d * w, b = st.musicEnd / d * w, n = trimPeaks.length, bw = w / n;
  x.fillStyle = 'rgba(214,69,122,.12)'; x.fillRect(a, 0, b - a, h);
  trimPeaks.forEach((p, i) => { const px = i * bw, ph = Math.max(2, p * (h - 16));
    x.fillStyle = (px >= a && px <= b) ? '#d6457a' : '#e6cfc4'; x.fillRect(px, (h - ph) / 2, Math.max(1, bw - 1), ph); });
  x.fillStyle = '#9b2350'; [a, b].forEach(px => { x.fillRect(px - 1.5, 0, 3, h); x.beginPath(); x.arc(px, h / 2, 7, 0, 7); x.fill(); });
  $('tStartL').textContent = mmss(st.musicStart); $('tEndL').textContent = mmss(st.musicEnd); $('tLen').textContent = mmss(st.musicEnd - st.musicStart);
}
function setTrim(which, v) {
  const d = trimBuf ? trimBuf.duration : 0; v = Math.max(0, Math.min(d, +v));
  if (which === 'start') st.musicStart = Math.min(v, st.musicEnd - MIN_LOOP); else st.musicEnd = Math.max(v, st.musicStart + MIN_LOOP);
  st.musicStart = Math.max(0, +st.musicStart.toFixed(1)); st.musicEnd = Math.min(d, +st.musicEnd.toFixed(1));
  $('tStart').value = st.musicStart; $('tEnd').value = st.musicEnd; drawWave();
}
let restartT = null;
const restartIfPlaying = () => { if (!trimPlayer) return; clearTimeout(restartT); restartT = setTimeout(() => { stopTrim(); playTrim(); }, 350); };
function playTrim() {
  if (!trimBuf) return;
  try { AudioLoop.unlock(); } catch (e) {}
  trimPlayer = AudioLoop.play(AudioLoop.makeLoop(trimBuf, st.musicStart, st.musicEnd), 0.3);
  $('tPlay').textContent = '■ Stop';
}
$('tStart').addEventListener('input', e => { setTrim('start', e.target.value); restartIfPlaying(); });
$('tEnd').addEventListener('input', e => { setTrim('end', e.target.value); restartIfPlaying(); });
$('tPlay').onclick = () => trimPlayer ? stopTrim() : playTrim();
$('wave').addEventListener('pointerdown', e => {
  if (!trimBuf) return;
  const r = e.target.getBoundingClientRect(), t = (e.clientX - r.left) / r.width * trimBuf.duration;
  setTrim(Math.abs(t - st.musicStart) < Math.abs(t - st.musicEnd) ? 'start' : 'end', t); restartIfPlaying();
});
addEventListener('resize', drawWave);

/* ---------------- passkey ---------------- */
$('pkRange').textContent = S.PASSKEY_MIN === S.PASSKEY_MAX ? S.PASSKEY_MIN : `${S.PASSKEY_MIN}–${S.PASSKEY_MAX}`;
['pass1', 'pass2'].forEach(id => $(id).addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, S.PASSKEY_MAX); $('passErr').textContent = ''; }));
function passError() {
  const a = $('pass1').value, b = $('pass2').value;
  if (a.length < S.PASSKEY_MIN) return `Passkey must be at least ${S.PASSKEY_MIN} digits.`;
  if (a !== b) return 'The two passkeys don\'t match.';
  return '';
}

/* ---------------- preview ---------------- */
function buildPlain() {
  const pub = {
    giftCaption: st.giftCaption, giftHint: st.giftHint,
    flowers: st.flowers.map(s => specSrc(s, 'blooms')).filter(Boolean), deco: st.deco === 'none' ? 'none' : specSrc(st.deco, 'branches'),
    heroTitle: st.heroTitle, heroSubtitle: st.heroSubtitle, heroImage: fileUrl(st.hero),
    moments: st.moments.filter(m => m.type === 'quote' ? m.text.trim() : m.file).map(m => m.type === 'quote'
      ? { type: 'quote', text: m.text, reveal: m.reveal } : { type: 'photo', src: fileUrl(m.file), caption: m.caption, reveal: m.reveal }),
    lockHint: st.lockHint, music: musicSrc(), musicStart: st.musicStart, musicEnd: st.musicEnd
  };
  const secret = { galleryTitle: st.galleryTitle, gallerySubtitle: st.gallerySubtitle, letter: st.letter,
    footerTitle: st.footerTitle, footerSignature: st.footerSignature, photos: st.photos.map(p => ({ src: fileUrl(p.file), caption: p.caption })) };
  return { pub, secret };
}
let previewPayload = null;
$('previewBtn').onclick = () => {
  stopTrim();
  const { pub, secret } = buildPlain();
  const pass = $('pass1').value.length >= S.PASSKEY_MIN ? $('pass1').value : '1234';
  if (pass === '1234' && $('pass1').value !== '1234') pub.lockHint = (pub.lockHint || '') + ' (preview passkey: 1234)';
  previewPayload = { pub, secret, passkey: pass };
  $('previewFrame').src = 'gift.html?preview=1&t=' + Date.now();
  $('previewOv').classList.add('show'); document.body.style.overflow = 'hidden';
};
addEventListener('message', e => {
  if (e.origin !== location.origin || !e.data || e.data.type !== 'preview-ready' || !previewPayload) return;
  $('previewFrame').contentWindow.postMessage({ type: 'preview', payload: previewPayload }, location.origin);
});
$('closePreview').onclick = () => { $('previewOv').classList.remove('show'); $('previewFrame').src = 'about:blank'; document.body.style.overflow = ''; };

/* ---------------- publish ---------------- */
const FRIENDLY = {
  invalid_code: 'This access code is not valid.', code_used: 'This access code was already used to create a gift.',
  gift_not_draft: 'This gift was already created.', trial_code: 'This is a trial code, so you can preview but not create a link yet.', too_large: 'The gift is too large. Try shorter texts.'
};
function friendly(e) {
  const m = (e && e.message) || ''; for (const k in FRIENDLY) if (m.includes(k)) return FRIENDLY[k];
  if (/Failed to fetch|NetworkError|network/i.test(m)) return 'Internet problem. Check your connection and try again.';
  if (/Payload too large|413|maximum allowed size/i.test(m)) return 'One of the files is too large.';
  return 'Something went wrong (' + (m || (e && (e.name || String(e))) || 'unknown') + '). Please try again.';
}
const ext = t => /png/.test(t) ? 'png' : /jpe?g/.test(t) ? 'jpg' : /mpeg|mp3/.test(t) ? 'mp3' : /mp4|m4a|aac/.test(t) ? 'm4a' : /ogg/.test(t) ? 'ogg' : /wav/.test(t) ? 'wav' : 'bin';
const rnd = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), b => b.toString(16).padStart(2, '0')).join('');

function showPub(which) { ['pubWorking', 'pubError', 'pubDone'].forEach(id => $(id).classList.toggle('hidden', id !== which)); $('pubOv').classList.add('show'); }
function progress(done, total, text) { $('pubBar').style.width = Math.round(done / total * 100) + '%'; $('pubText').textContent = text; }

function showTrialLock() {
  $('pubErrText').innerHTML = '🔒 <b>Preview only.</b> This is a trial code: you can try everything and press <b>Preview</b>, but creating the link is locked.<br><br>Ready to send it to your love? Contact us to unlock this same code, and you keep everything you wrote.'
    + (S.WHATSAPP ? `<br><br><a class="btn main" href="https://wa.me/${esc(S.WHATSAPP)}?text=${encodeURIComponent('Hi! I want to unlock my gift code ' + code)}" target="_blank" rel="noopener">Unlock on WhatsApp</a>` : '');
  $('pubRetry').classList.add('hidden'); showPub('pubError');
}
async function publish() {
  if (trial) return showTrialLock();
  $('pubRetry').classList.remove('hidden');
  const pe = passError(); if (pe) { $('passErr').textContent = pe; $('pass1').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  if (!st.photos.length) { alert('Please add at least one photo to the secret gallery.'); $('upPhotos').parentNode.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  const bad = st.moments.find(m => m.type === 'photo' && !m.file);
  if (bad) { alert('One of your scroll moments has no photo. Add a photo or remove it.'); return; }
  showPub('pubWorking');
  const pass = $('pass1').value;
  try {
    const pubUploads = [...st.flowers.filter(s => s.startsWith('up:')), st.deco.startsWith('up:') ? st.deco : null, st.hero ? 'up:' + st.hero : null,
      ...st.moments.filter(m => m.type === 'photo').map(m => 'up:' + m.file), st.music.startsWith('up:') ? st.music : null].filter(Boolean);
    const total = 3 + pubUploads.length + st.photos.length; let done = 0;
    progress(done, total, 'Checking your code…');
    const id = await API.startGift(code); progress(++done, total, 'Uploading pictures…');

    const up = async spec => {
      const f = files[spec.slice(3)];
      const path = await API.upload(`${id}/pub/${Date.now().toString(36)}-${rnd()}.${ext(f.type)}`, f.blob, f.type);
      progress(++done, total, `Uploading pictures… (${done}/${total})`);
      return 'file:' + path;
    };
    const mapSpec = async (spec, kind) => spec.startsWith('up:') ? up(spec) : spec.startsWith('lib:') ? specSrc(spec, kind) : spec;
    const pub = {
      v: 1, giftCaption: st.giftCaption, giftHint: st.giftHint,
      flowers: [], deco: st.deco === 'none' ? 'none' : await mapSpec(st.deco, 'branches'),
      heroTitle: st.heroTitle, heroSubtitle: st.heroSubtitle, heroImage: st.hero ? await up('up:' + st.hero) : '',
      moments: [], lockHint: st.lockHint, passLen: pass.length,
      music: st.music.startsWith('up:') ? await up(st.music) : musicSrc(),
      musicStart: st.music ? st.musicStart : 0, musicEnd: st.music ? st.musicEnd : 0
    };
    for (const s of st.flowers) pub.flowers.push(await mapSpec(s, 'blooms'));
    for (const m of st.moments) {
      if (m.type === 'quote') { if (m.text.trim()) pub.moments.push({ type: 'quote', text: m.text, reveal: m.reveal }); }
      else pub.moments.push({ type: 'photo', src: await up('up:' + m.file), caption: m.caption, reveal: m.reveal });
    }

    progress(done, total, 'Locking your secret photos…');
    const k = await GiftCrypto.newKey(pass);
    const photos = [];
    for (let i = 0; i < st.photos.length; i++) {
      const f = files[st.photos[i].file];
      const enc = await GiftCrypto.encryptBytes(k.key, new Uint8Array(await f.blob.arrayBuffer()));
      const path = await API.upload(`${id}/sec/${i}-${rnd()}.bin`, new Blob([enc]), 'application/octet-stream');
      photos.push({ path, type: f.type, caption: st.photos[i].caption });
      progress(++done, total, `Locking secret photos… (${i + 1}/${st.photos.length})`);
    }
    const secret = await GiftCrypto.sealJSON(k, { galleryTitle: st.galleryTitle, gallerySubtitle: st.gallerySubtitle, letter: st.letter,
      footerTitle: st.footerTitle, footerSignature: st.footerSignature, photos });
    progress(done, total, 'Finishing…');
    await API.finishGift(code, id, pub, secret);
    progress(total, total, 'Done!');

    const link = new URL('gift.html?id=' + id, location.href).href;
    $('giftLink').value = link; $('openGift').href = link;
    $('waShare').href = 'https://wa.me/?text=' + encodeURIComponent('I made something special for you 💌\n' + link);
    try { localStorage.removeItem('lg-draft-' + code); localStorage.setItem('lg-done-' + code, link); } catch (e) {}
    showPub('pubDone');
  } catch (e) {
    console.error(e); $('pubErrText').textContent = friendly(e); showPub('pubError');
  }
}
$('publishBtn').onclick = publish;
$('pubRetry').onclick = publish;
$('pubClose').onclick = () => $('pubOv').classList.remove('show');
$('copyLink').onclick = async () => {
  try { await navigator.clipboard.writeText($('giftLink').value); } catch (e) { $('giftLink').select(); document.execCommand('copy'); }
  $('copyLink').textContent = 'Copied ✓'; setTimeout(() => $('copyLink').textContent = 'Copy', 1800);
};

/* ---------------- access code gate ---------------- */
document.title = 'Create your gift · ' + S.BRAND; $('brand').textContent = S.BRAND;
if (API.DEMO) $('demoBanner').classList.remove('hidden');
if (S.WHATSAPP) $('buyLine').innerHTML = `Don't have a code? <a href="https://wa.me/${esc(S.WHATSAPP)}" target="_blank" rel="noopener">Message us on WhatsApp</a>`;
const norm = s => s.toUpperCase().replace(/\s+/g, '');
async function enter() {
  const c = norm($('codeInput').value);
  if (!c) { $('codeErr').textContent = 'Please enter your code.'; return; }
  $('codeBtn').disabled = true; $('codeErr').textContent = '';
  try {
    const r = await API.checkCode(c);
    if (r === 'ok' || r === 'trial') {
      code = c; trial = r === 'trial'; loadTexts();
      if (trial) {
        $('trialBanner').classList.remove('hidden');
        $('publishBtn').innerHTML = '🔒 Create link';
        $('publishBtn').classList.remove('main');
      }
      $('gate').classList.add('hidden'); $('builder').classList.remove('hidden'); $('actions').classList.remove('hidden');
      renderAll(); history.replaceState(null, '', '?code=' + encodeURIComponent(c));
    } else if (r === 'used') {
      let prev = ''; try { prev = localStorage.getItem('lg-done-' + c) || ''; } catch (e) {}
      $('codeErr').innerHTML = 'This code was already used to create a gift.' + (prev ? `<br>Your link: <a href="${esc(prev)}">${esc(prev)}</a>` : '');
    } else $('codeErr').textContent = 'This code is not valid. Please check it and try again.';
  } catch (e) { $('codeErr').textContent = friendly(e); }
  $('codeBtn').disabled = false;
}
function renderAll() { renderFlowers(); renderDeco(); renderHero(); renderMoments(); renderPhotos(); renderMusic(); }
$('codeBtn').onclick = enter;
$('codeInput').addEventListener('keydown', e => { if (e.key === 'Enter') enter(); });
const qc = new URLSearchParams(location.search).get('code');
if (qc) { $('codeInput').value = qc; enter(); }
})();
