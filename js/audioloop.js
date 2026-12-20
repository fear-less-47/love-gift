/* Plays one chosen part of a song on a seamless loop.
   The end of the part is crossfaded into its start, so the loop has no gap and no click. */
(function () {
"use strict";
let ctx = null, silentEl = null;
const SILENT = 'data:audio/wav;base64,UklGRvQHAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YdAHAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
/* iPhone: make sound play even when the silent switch is on, and unlock audio.
   Must be called directly inside a tap. */
function unlock() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  try {
    if (!silentEl) { silentEl = new Audio(SILENT); silentEl.loop = true; silentEl.setAttribute('playsinline', ''); }
    const p = silentEl.play(); if (p && p.catch) p.catch(() => {});
  } catch (e) {}
  try { const c = getCtx(); if (c.state !== 'running') c.resume();
    // play one silent sample: old iOS needs this to fully unlock Web Audio
    const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0);
  } catch (e) {}
}
const getCtx = () => ctx || (ctx = new (window.AudioContext || window.webkitAudioContext)());

async function load(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('audio ' + res.status);
  const data = await res.arrayBuffer();
  return new Promise((ok, bad) => getCtx().decodeAudioData(data, ok, bad));
}

/* Build a buffer holding [start, end] whose tail is blended into its head (equal-power crossfade). */
function makeLoop(buf, start, end, fadeSec) {
  const sr = buf.sampleRate;
  const s = Math.max(0, Math.floor((start || 0) * sr));
  const e = Math.min(buf.length, Math.floor((end || buf.duration) * sr));
  const len = Math.max(1, e - s);
  const xf = Math.min(Math.floor((fadeSec == null ? 0.4 : fadeSec) * sr), Math.floor(len / 4));
  const outLen = len - xf;
  const out = getCtx().createBuffer(buf.numberOfChannels, outLen, sr);
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const src = buf.getChannelData(c), dst = out.getChannelData(c);
    dst.set(src.subarray(s, s + outLen));
    for (let i = 0; i < xf; i++) {
      const t = i / xf;
      dst[i] = src[s + i] * Math.sin(t * Math.PI / 2) + src[e - xf + i] * Math.cos(t * Math.PI / 2);
    }
  }
  return out;
}

/* Start looping. Returns { stop(), pause(), resume() } */
function play(loopBuf, fadeIn) {
  const c = getCtx();
  const gain = c.createGain(); gain.connect(c.destination);
  const src = c.createBufferSource(); src.buffer = loopBuf; src.loop = true; src.connect(gain);
  const now = c.currentTime;
  gain.gain.setValueAtTime(fadeIn ? 0 : 1, now);
  if (fadeIn) gain.gain.linearRampToValueAtTime(1, now + fadeIn);
  src.start();
  return {
    stop() { try { src.stop(); } catch (e) {} gain.disconnect(); },
    pause: () => c.suspend(), resume: () => c.resume(),
    get paused() { return c.state !== 'running'; }
  };
}

/* Small waveform picture of the whole song for the trimmer */
function peaks(buf, n) {
  const d = buf.getChannelData(0), step = Math.max(1, Math.floor(d.length / n)), out = [];
  for (let i = 0; i < n; i++) { let m = 0; for (let j = i * step, k = Math.min(d.length, j + step); j < k; j += 16) { const v = Math.abs(d[j]); if (v > m) m = v; } out.push(m); }
  const top = Math.max(...out, 0.01); return out.map(v => v / top);
}

window.AudioLoop = { ctx: getCtx, unlock, load, makeLoop, play, peaks };
})();
