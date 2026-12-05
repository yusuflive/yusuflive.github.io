/* YLSync: small client for the Yusuf Live YouTube Sync Engine.
   It never re-renders a page and never touches the player, so a playing video is not interrupted.
   - on page open: compares the data the page loaded with yt-api/v1/status.json
   - while the tab is visible: re-checks every 5 minutes (the real background sync runs in GitHub Actions, not here)
   - when newer data exists it shows a small bar; the user chooses when to reload. */
(function () {
  'use strict';
  var BASE = (document.currentScript && document.currentScript.src ? document.currentScript.src.replace(/yt-engine\/yl-sync\.js.*$/, '') : '/') + 'yt-api/v1/';
  var KEY = 'ylse:seen', seen = null, bar = null, timer = null;
  try { seen = localStorage.getItem(KEY); } catch (e) {}
  function get(p) { return fetch(BASE + p, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function show(msg) {
    if (bar) return;
    bar = document.createElement('div'); bar.setAttribute('role', 'status');
    bar.style.cssText = 'position:fixed;bottom:12px;inset-inline:12px;max-width:440px;margin-inline:auto;z-index:9999;background:#1b1b3a;color:#fff;border:1px solid #ffffff30;border-radius:12px;padding:10px 14px;display:flex;gap:10px;align-items:center;font:14px system-ui';
    var t = document.createElement('span'); t.textContent = msg; t.style.flex = '1';
    var b = document.createElement('button'); b.textContent = 'تحديث الآن'; b.style.cssText = 'background:#e50914;color:#fff;border:0;border-radius:8px;padding:6px 12px;cursor:pointer';
    b.onclick = function () { location.reload(); };
    var x = document.createElement('button'); x.textContent = '×'; x.setAttribute('aria-label', 'إغلاق'); x.style.cssText = 'background:none;color:#fff;border:0;font-size:18px;cursor:pointer';
    x.onclick = function () { bar.remove(); bar = null; };
    bar.append(t, b, x); document.body.appendChild(bar);
  }
  function check(first) {
    return get('status.json').then(function (s) {
      var last = s.lastSync || s.generatedAt; if (!last) return;
      if (first && !seen) { try { localStorage.setItem(KEY, last); } catch (e) {} seen = last; return; }
      if (seen && last > seen && !first) show('تمت إضافة فيديوهات جديدة. يمكنك التحديث متى شئت دون مقاطعة المشغل.');
      if (first && seen && last > seen) { try { localStorage.setItem(KEY, last); } catch (e) {} seen = last; }
    }).catch(function () {});
  }
  function loop() { clearTimeout(timer); timer = setTimeout(function () { if (!document.hidden) check(false); loop(); }, 300000); }
  window.YLSync = { status: function () { return get('status.json'); }, project: function (p) { return get('projects/' + p + '.json'); }, channel: function (id) { return get('channels/' + id + '.json'); } };
  check(true); loop();
})();
