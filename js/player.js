/* The gift experience itself. Used by gift.html (real links + preview).
   GiftPlayer.start(data)
   data = { giftCaption, giftHint, flowers:[spec], deco:spec, heroTitle, heroSubtitle, heroImage,
            moments:[{type:'quote',text,reveal}|{type:'photo',src,caption,reveal}],
            lockHint, passLen, music,
            unlock: async passkey => ({ meta:{galleryTitle,gallerySubtitle,letter,footerTitle,footerSignature},
                                        photos: Promise<[{src,caption}]> })   // throws if wrong }  */
(function () {
"use strict";
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const wait = ms => new Promise(r => setTimeout(r, ms));

function giftSVG(){
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const j = v => (v + (rnd() - .5) * 3).toFixed(1);
  const wob = pts => 'M' + pts.map(p => j(p[0]) + ',' + j(p[1])).join(' L') + ' Z';
  const hatch = (id, x1, y1, x2, y2, gap, col, w) => {
    let s = `<g clip-path="url(#${id})" stroke="${col}" stroke-width="${w}" stroke-linecap="round" opacity=".85">`;
    for (let k = x1 - (y2 - y1); k < x2; k += gap) s += `<line x1="${j(k)}" y1="${j(y2)}" x2="${j(k + (y2 - y1) * .9)}" y2="${j(y1)}"/>`;
    return s + '</g>';
  };
  const box = [[42,122],[198,122],[198,250],[42,250]], lid = [[30,96],[210,96],[210,126],[30,126]];
  const rib = [[110,122],[130,122],[130,250],[110,250]], ribL = [[108,96],[132,96],[132,126],[108,126]];
  const loopL = 'M120,94 C96,56 62,58 70,82 C76,98 104,98 120,94 Z', loopR = 'M120,94 C144,56 178,58 170,82 C164,98 136,98 120,94 Z';
  const tails = 'M116,96 L96,130 L106,126 L110,136 L122,98 Z M124,96 L144,130 L134,126 L130,136 L118,98 Z';
  return `<svg viewBox="0 0 240 262" xmlns="http://www.w3.org/2000/svg"><defs>
     <clipPath id="cBox"><path d="${wob(box)}"/></clipPath><clipPath id="cLid"><path d="${wob(lid)}"/></clipPath>
     <clipPath id="cRib"><path d="${wob(rib)}"/><path d="${wob(ribL)}"/></clipPath>
     <clipPath id="cBow"><path d="${loopL}"/><path d="${loopR}"/><path d="${tails}"/></clipPath></defs>
   <path d="${wob(box)}" fill="#fbe3ea"/><path d="${wob(lid)}" fill="#fbdbe4"/>
   ${hatch('cBox',42,122,198,250,6,'#e6557c',1.5)}${hatch('cLid',30,96,210,126,5,'#df4a73',1.5)}
   <path d="${wob(rib)}" fill="#f4b9c9"/><path d="${wob(ribL)}" fill="#f4b9c9"/>${hatch('cRib',100,90,140,250,3.5,'#d93d66',1.3)}
   <path d="${loopL}" fill="#f6c2d0"/><path d="${loopR}" fill="#f6c2d0"/><path d="${tails}" fill="#f6c2d0"/>${hatch('cBow',60,50,180,140,3.5,'#d93d66',1.3)}
   <g fill="none" stroke="#2b1717" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
     <path d="${wob(box)}"/><path d="${wob(lid)}"/><path d="${wob(box)}" opacity=".45"/><path d="${wob(lid)}" opacity=".45"/>
     <path d="M${j(110)},126 L${j(110)},248 M${j(130)},126 L${j(130)},248"/><path d="${loopL}"/><path d="${loopR}"/><path d="${tails}"/>
     <path d="M88,74 C98,80 108,86 116,92 M152,74 C142,80 132,86 124,92" stroke-width="1.6"/></g>
   <ellipse cx="120" cy="94" rx="10" ry="9" fill="#ee6f92" stroke="#2b1717" stroke-width="2.4"/></svg>`;
}
function lockSVG(){
  return `<svg viewBox="0 0 100 112" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8bf86"/><stop offset="1" stop-color="#dd8648"/></linearGradient></defs>
   <path d="M31,52 V34 a19,19 0 0 1 38,0 V52" fill="none" stroke="#e7a467" stroke-width="9" stroke-linecap="round"/>
   <path d="M31,52 V34 a19,19 0 0 1 38,0 V52" fill="none" stroke="#fbd5ac" stroke-width="3" stroke-linecap="round" opacity=".7"/>
   <path d="M50,106 C22,88 8,72 10,56 C12,42 28,37 39,44 C45,48 48,52 50,55 C52,52 55,48 61,44 C72,37 88,42 90,56 C92,72 78,88 50,106Z" fill="url(#lg)" stroke="#c46f35" stroke-width="2"/>
   <ellipse cx="30" cy="57" rx="7" ry="4.5" fill="#fff" opacity=".55" transform="rotate(-30 30 57)"/>
   <path d="M50,64 v18 M41,73 h18" stroke="#a83a3a" stroke-width="6" stroke-linecap="round"/></svg>`;
}

const TEMPLATE = `
<div id="landing"><div class="gift-stage"><button id="giftBtn" aria-label="Open your gift"></button>
  <p class="gift-caption" id="giftCaption"></p><p class="gift-hint" id="giftHint"></p></div><div id="bloomField"></div></div>
<div id="page2" class="page bg"><div class="tint"></div><div id="floaties"></div><div class="content">
  <section class="hero"><h1 id="heroTitle"></h1><p class="sub" id="heroSub"></p><div class="hero-img" id="heroImgWrap"></div>
    <div class="flourish">✦ ♡ ✦</div><p class="scroll-cue">scroll down ↓</p></section>
  <div id="moments"></div>
  <section class="lock-gate" data-reveal="zoom"><button class="lock-btn" id="lockBtn" aria-label="Tap to unlock"></button>
    <p class="lock-hint" id="lockHint"></p><p class="unlocked-msg" id="unlockedMsg">✓ Unlocked</p></section></div></div>
<div id="roseDeco"></div>
<div id="page3" class="page bg"><div class="tint"></div>
  <button class="back-btn" id="backBtn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>Back</button>
  <div class="content wide"><div class="gallery-head" id="galleryHead"></div><div class="photo-grid" id="photoGrid"></div></div>
  <div class="content"><section class="letter-section" id="letterSection"><div class="letter-card" data-reveal="up" id="letterCard"></div></section>
    <div class="heart-div">♡</div><section class="footer"><h2 data-reveal="up" id="footerTitle"></h2><p data-reveal="up" id="footerSig" style="transition-delay:.4s"></p></section></div></div>
<div id="pk"><div class="pk-orb"></div><div id="pkParticles"></div><button class="pk-close" id="pkClose" aria-label="Close">✕</button>
  <div class="pk-inner"><div class="pk-lock"><div class="ring"></div><div class="ring r2"></div><span id="pkLockIcon"></span></div>
  <p class="pk-title" id="pkTitle">Enter Passkey</p><div class="pk-dots" id="pkDots"></div>
  <p class="pk-err" id="pkErr">wrong passkey, try again</p><div class="pk-keypad" id="pkKeypad"></div></div></div>
<div id="loading"><div class="wreath" id="wreath"></div><p class="loading-text">LOADING</p></div>
<button id="musicBtn" aria-label="Music">🎵</button>`;

function start(D) {
  document.body.insertAdjacentHTML('beforeend', TEMPLATE);
  const $ = id => document.getElementById(id);
  const FLOWERS = (D.flowers && D.flowers.length ? D.flowers : ['d:rose:pink', 'd:rose:peach', 'd:rose:cream']).map(Flowers.bloom);
  FLOWERS.forEach(src => { const i = new Image(); i.src = src; });

  $('giftBtn').innerHTML = giftSVG();
  $('giftCaption').textContent = D.giftCaption || '';
  $('giftHint').textContent = D.giftHint || '(tap to open)';
  $('heroTitle').textContent = D.heroTitle || '';
  $('heroSub').textContent = D.heroSubtitle || '';
  if (D.heroImage) $('heroImgWrap').innerHTML = `<img src="${esc(D.heroImage)}" alt="">`;
  else $('heroImgWrap').style.display = 'none';
  $('lockBtn').innerHTML = lockSVG(); $('pkLockIcon').innerHTML = lockSVG();
  $('lockHint').textContent = D.lockHint || 'tap to open';
  const decoSrc = Flowers.deco(D.deco || 'd:roses:red');
  if (decoSrc) $('roseDeco').innerHTML = `<img src="${esc(decoSrc)}" alt="">`;

  const polaroid = (src, cap) => `<div class="polaroid${src ? '' : ' missing'}">${src ? `<img src="${esc(src)}" alt="" loading="lazy" onerror="this.parentNode.classList.add('missing')">` : ''}<div class="ph">♡</div>${cap ? `<div class="pcap">${esc(cap)}</div>` : ''}</div>`;

  $('moments').innerHTML = (D.moments || []).map(m => {
    const rv = m.reveal || 'up';
    if (m.type === 'photo') return `<section class="moment"><div class="moment-photo" data-reveal="${rv}">${polaroid(m.src)}<p class="cap">${esc(m.caption)}</p></div></section>`;
    let k = 0;
    const html = esc(m.text).replace(/\[([^\]]+)\]/g, (_, w) => `<span class="hl hl${k++ % 4}">${w}</span>`).replace(/\n/g, '<br>');
    return `<section class="moment"><div class="quote-card" data-reveal="${rv}"><span class="deco d1">♥</span><span class="deco d2">❀</span><span class="deco d3">♥</span><span class="deco d4">✧</span><p>${html}</p></div></section>`;
  }).join('');

  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .25 });
  const watch = root => root.querySelectorAll('[data-reveal]:not(.in)').forEach(el => io.observe(el));

  /* music: the chosen part loops seamlessly (Web Audio), plain <audio> as fallback */
  const mBtn = $('musicBtn');
  let music = null, loopBuf = null, loadP = null, fallback = null;
  if (D.music) {
    if (window.AudioLoop) loadP = AudioLoop.load(D.music).then(b => { loopBuf = AudioLoop.makeLoop(b, D.musicStart, D.musicEnd); }).catch(() => null);
    else { fallback = new Audio(D.music); fallback.loop = true; }
  }
  const playMusic = async () => {
    if (fallback) { fallback.play().then(() => { mBtn.style.display = 'block'; mBtn.classList.add('on'); }).catch(() => {}); return; }
    if (!loadP) return;
    try { AudioLoop.unlock(); } catch (e) {}                 // unlock audio inside the tap (iPhone: also ignores silent switch)
    await loadP; if (!loopBuf) return;
    if (!music) music = AudioLoop.play(loopBuf, 1.5); else music.resume();
    mBtn.style.display = 'block'; mBtn.classList.add('on');
  };
  mBtn.onclick = () => {
    if (fallback) { if (fallback.paused) playMusic(); else { fallback.pause(); mBtn.classList.remove('on'); } return; }
    if (!music) return;
    if (music.paused) { music.resume(); mBtn.classList.add('on'); } else { music.pause(); mBtn.classList.remove('on'); }
  };

  /* flower rain + curtain */
  const landing = $('landing'), field = $('bloomField'), page2 = $('page2'), page3 = $('page3');
  let fl = [];
  function openGift() {
    if (landing.classList.contains('bloom')) return;
    landing.classList.add('bloom'); playMusic();
    const w = innerWidth, h = innerHeight, mob = Math.min(w, h) < 640;
    const want = mob ? 170 : 320, cap = mob ? 220 : 420, win = mob ? 2.1 : 2.6;
    const sp = Math.max(20, Math.min(72, Math.sqrt(w * h / want)));
    let cells = [];
    for (let y = -sp; y < h + sp; y += sp) for (let x = -sp; x < w + sp; x += sp)
      cells.push({ x: x + (Math.random() - .5) * sp * .85, y: y + (Math.random() - .5) * sp * .85 });
    if (cells.length > cap) { const st = Math.ceil(cells.length / cap); cells = cells.filter((_, i) => i % st === 0); }
    cells.sort(() => Math.random() - .5);
    let maxEnd = 0; const frag = document.createDocumentFragment();
    cells.forEach((c, i) => {
      const size = (mob ? 84 : 120) + Math.random() * (mob ? 44 : 64), fx = c.x - size / 2, fy = c.y - size / 2;
      const fall = c.y + size + 90 + Math.random() * 260, dur = fall / ((mob ? 220 : 250) + Math.random() * 110), ld = Math.random() * win;
      const re = Math.random() * 32 - 16, rs = (Math.random() < .5 ? -1 : 1) * (28 + Math.random() * 35), s1 = (Math.random() < .5 ? -1 : 1) * (18 + Math.random() * 30);
      maxEnd = Math.max(maxEnd, ld + dur);
      const img = document.createElement('img');
      img.src = FLOWERS[i % FLOWERS.length]; img.className = 'bf in'; img.alt = ''; img.draggable = false;
      img.style.cssText = `width:${size}px;height:${size}px;object-fit:contain;--fx:${fx}px;--fy:${fy}px;--fall:${fall}px;--rdur:${dur}s;--ld:${ld}s;--re:${re}deg;--rs:${rs}deg;--s1:${s1}px;--s2:${-s1 * .6}px`;
      frag.appendChild(img); fl.push({ el: img, x: c.x, fx, fy, re });
    });
    field.appendChild(frag);
    setTimeout(curtain, maxEnd * 1000 + 500);
  }
  function curtain() {
    landing.classList.remove('bloom'); landing.classList.add('curtain'); showPage2();
    const w = innerWidth, cx = w / 2, shift = w / 2 + 280, maxD = cx + 200;
    fl.forEach(f => { f.el.classList.remove('in'); f.el.style.animation = 'none'; f.el.style.opacity = 1; f.el.style.transform = `translate(${f.fx}px,${f.fy}px) rotate(${f.re}deg)`; });
    void field.offsetWidth;
    fl.forEach(f => {
      const dir = f.x < cx ? -1 : 1, d = (1 - Math.min(1, Math.abs(f.x - cx) / maxD)) * .18;
      f.el.style.transition = `transform 1.5s cubic-bezier(.65,0,.3,1) ${d}s, opacity .9s ease ${d + .6}s`;
      f.el.style.transform = `translate(${f.fx + dir * shift}px,${f.fy + Math.random() * 50 - 25}px) rotate(${f.re + dir * 30}deg)`;
      f.el.style.opacity = 0;
    });
    setTimeout(() => { landing.style.display = 'none'; field.innerHTML = ''; fl = []; }, 1900);
  }
  $('giftBtn').onclick = openGift;

  let floatTimer = null;
  function showPage2() {
    page2.classList.add('shown');
    setTimeout(() => $('roseDeco').classList.add('spring'), 500);
    watch(page2);
    if (!floatTimer) floatTimer = setInterval(() => {
      if (!page2.classList.contains('shown')) return;
      const f = document.createElement('span'); f.className = 'floaty'; f.textContent = Math.random() < .7 ? '♥' : '❀';
      f.style.cssText = `left:${Math.random() * 100}vw;font-size:${10 + Math.random() * 12}px;--dx:${Math.random() * 80 - 40}px;--r:${Math.random() * 90 - 45}deg;animation-duration:${9 + Math.random() * 7}s`;
      f.addEventListener('animationend', () => f.remove()); $('floaties').appendChild(f);
    }, 1400);
  }

  /* passkey */
  const LEN = D.passLen || 4, pk = $('pk'), dotsEl = $('pkDots');
  let entry = '', busy = false;
  dotsEl.innerHTML = Array.from({ length: LEN }, (_, i) => (i ? '<span class="pk-line"></span>' : '') + '<span class="pk-dot"></span>').join('');
  $('pkKeypad').innerHTML = ['1','2','3','4','5','6','7','8','9','','0','del'].map(k => k === '' ? '<div class="pk-key pk-empty"></div>'
    : `<button type="button" class="pk-key${k === 'del' ? ' small' : ''}" data-k="${k}">${k === 'del' ? 'Clear' : k}</button>`).join('');
  const renderDots = () => {
    dotsEl.querySelectorAll('.pk-dot').forEach((d, i) => d.classList.toggle('filled', i < entry.length));
    dotsEl.querySelectorAll('.pk-line').forEach((l, i) => l.classList.toggle('on', i + 1 < entry.length));
  };
  function openPk() {
    entry = ''; busy = false; pk.classList.remove('error', 'success'); $('pkTitle').textContent = 'Enter Passkey';
    $('pkErr').classList.remove('show'); renderDots();
    $('pkParticles').innerHTML = Array.from({ length: 24 }, () => { const s = 1.5 + Math.random() * 3;
      return `<div class="pk-p" style="left:${Math.random() * 100}%;top:${Math.random() * 100}%;width:${s}px;height:${s}px;opacity:${.12 + Math.random() * .3};animation-duration:${5 + Math.random() * 7}s;animation-delay:${-Math.random() * 10}s"></div>`; }).join('');
    pk.classList.add('shown');
  }
  const closePk = () => pk.classList.remove('shown');
  async function press(k) {
    if (busy) return;
    if (k === 'del') { entry = ''; renderDots(); return; }
    if (entry.length >= LEN) return;
    entry += k; renderDots();
    if (entry.length < LEN) return;
    busy = true; dotsEl.classList.add('checking'); $('pkTitle').textContent = 'Checking…';
    let res = null;
    try { res = await D.unlock(entry); } catch (e) { res = null; }
    dotsEl.classList.remove('checking');
    if (res) {
      pk.classList.add('success'); $('pkTitle').textContent = 'Unlocked';
      setTimeout(() => { closePk(); startLoading(res); }, 750);
    } else {
      $('pkTitle').textContent = 'Enter Passkey';
      pk.classList.add('error'); dotsEl.classList.add('shake', 'error'); $('pkErr').classList.add('show');
      if (navigator.vibrate) navigator.vibrate(180);
      setTimeout(() => { dotsEl.classList.remove('shake', 'error'); pk.classList.remove('error'); $('pkErr').classList.remove('show'); entry = ''; renderDots(); busy = false; }, 750);
    }
  }
  $('pkKeypad').onclick = e => { const b = e.target.closest('[data-k]'); if (b) press(b.dataset.k); };
  document.addEventListener('keydown', e => {
    if (!pk.classList.contains('shown')) return;
    if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('del'); else if (e.key === 'Escape') closePk();
  });
  $('lockBtn').onclick = openPk; $('pkClose').onclick = closePk;

  /* loading wreath → gallery */
  $('wreath').innerHTML = Array.from({ length: 8 }, (_, i) => `<img src="${esc(FLOWERS[i % FLOWERS.length])}" style="--a:${i * 45}deg;object-fit:contain" alt="">`).join('');
  let savedScroll = 0, built = false;
  async function startLoading(res) {
    $('loading').classList.add('shown');
    let photos = [];
    try { [photos] = await Promise.all([res.photos, wait(3000)]); } catch (e) { await wait(1000); }
    if (!built) buildGallery(res.meta, photos || []);
    $('loading').classList.remove('shown');
    $('lockBtn').style.display = 'none'; $('lockHint').style.display = 'none'; $('unlockedMsg').style.display = 'block';
    setTimeout(showPage3, 500);
  }
  function showPage3() {
    savedScroll = page2.scrollTop; page2.classList.remove('shown'); $('roseDeco').style.display = 'none';
    page3.scrollTop = 0; page3.classList.add('shown'); setTimeout(() => watch(page3), 300);
  }
  $('backBtn').onclick = () => {
    page3.classList.remove('shown'); page2.classList.add('shown'); $('roseDeco').style.display = ''; page2.scrollTop = savedScroll;
    $('lockBtn').style.display = ''; $('lockHint').style.display = ''; $('unlockedMsg').style.display = 'none';
  };
  function buildGallery(meta, photos) {
    built = true; meta = meta || {};
    $('galleryHead').innerHTML = `<h2 data-reveal="up">${esc(meta.galleryTitle)}</h2><p data-reveal="up" style="transition-delay:.3s">${esc(meta.gallerySubtitle)}</p>`;
    const tilts = [-5, 4, -3, 6, -6, 3, -4, 5, -3, 4], sizes = ['lg', 'sm', 'md', 'lg', 'sm', 'md', 'lg', 'sm', 'md', 'lg'];
    $('photoGrid').innerHTML = photos.map((p, n) => `<div class="photo-card ${sizes[n % 10]}" style="--rot:${tilts[n % 10]}deg">${polaroid(p.src, p.caption)}</div>`).join('');
    const pio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); pio.unobserve(e.target); } }), { threshold: .15 });
    document.querySelectorAll('.photo-card').forEach(c => pio.observe(c));
    const letter = (meta.letter || '').trim();
    if (letter) {
      $('letterCard').innerHTML = letter.split(/\n\s*\n/).map(par => '<p>' + par.trim().split(/\s+/).map(w => `<span class="word">${esc(w)}</span>`).join(' ') + '</p>').join('');
      const lio = new IntersectionObserver(es => {
        if (!es[0].isIntersecting) return; lio.disconnect();
        const words = document.querySelectorAll('.word'); let i = 0;
        (function next() { if (i < words.length) { words[i++].classList.add('in'); setTimeout(next, 85); } })();
      }, { threshold: .2 });
      lio.observe($('letterSection'));
    } else $('letterSection').style.display = 'none';
    $('footerTitle').textContent = meta.footerTitle || '';
    $('footerSig').textContent = meta.footerSignature || '';
  }
}
window.GiftPlayer = { start };
})();
