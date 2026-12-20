/* Shows a small on-screen note if something unexpected breaks,
   so a customer (e.g. on iPhone) can screenshot the exact problem. */
(function () {
  var shown = {};
  function note(msg) {
    msg = String(msg || 'unknown error').slice(0, 220);
    if (shown[msg] || /ResizeObserver|Script error\.?$/.test(msg)) return; shown[msg] = 1;
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:10px;right:10px;bottom:10px;z-index:2147483646;background:#3a1a1a;color:#fff;font:13px/1.4 system-ui,sans-serif;padding:10px 34px 10px 12px;border-radius:12px;box-shadow:0 6px 20px rgba(0,0,0,.3)';
    d.textContent = '⚠ Something went wrong: ' + msg + '. Please screenshot this and send it to us.';
    var x = document.createElement('button'); x.textContent = '✕';
    x.style.cssText = 'position:absolute;top:6px;right:8px;background:none;border:none;color:#fff;font-size:16px';
    x.onclick = function () { d.remove(); }; d.appendChild(x);
    (document.body || document.documentElement).appendChild(d);
  }
  window.addEventListener('error', function (e) { if (e.message) note(e.message + (e.lineno ? ' (line ' + e.lineno + ')' : '')); });
  window.addEventListener('unhandledrejection', function (e) { var r = e.reason; note(r && (r.message || r.name) || r); });
})();
