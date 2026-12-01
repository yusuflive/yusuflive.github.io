/* Yusuf Live: Google Cast (radio). The Cast SDK is loaded only when the user taps the Cast button. */
(() => {
'use strict';
const btn = document.getElementById('castBtn');
if (!btn) return;
const AR = () => (document.documentElement.lang || 'ar').slice(0, 2) !== 'en';
const M = {
  search: ['جاري البحث عن الأجهزة…', 'Looking for devices…'],
  connecting: ['جاري الاتصال…', 'Connecting…'],
  connected: ['متصل بـ ', 'Connected to '],
  idle: ['غير متصل', 'Not connected'],
  noDev: ['لا توجد أجهزة Cast على نفس شبكة الواي فاي. تأكد أن التلفزيون أو Chromecast شغال ثم أعد المحاولة.', 'No Cast devices found on this Wi-Fi network. Check your TV or Chromecast and try again.'],
  failed: ['تعذر الاتصال بالجهاز. أعد المحاولة.', 'Could not connect to the device. Try again.'],
  unsupported: ['الكاست يعمل من متصفح Chrome على الأندرويد والكمبيوتر. افتح الموقع في Chrome.', 'Cast works from Chrome on Android and desktop. Open the site in Chrome.'],
  ios: ['متصفح iPhone لا يدعم Google Cast. افتح الموقع في Chrome على الكمبيوتر أو الأندرويد، أو استخدم AirPlay من الجهاز.', 'iPhone browsers do not support Google Cast. Use Chrome on desktop or Android, or AirPlay.'],
  offline: ['لا يوجد اتصال بالإنترنت.', 'No internet connection.'],
  badStation: ['رابط هذه المحطة لا يعمل على الكاست. جرّب محطة أخرى.', 'This station cannot play on Cast. Try another station.'],
  drop: ['انقطع الاتصال بجهاز الكاست. رجعنا للتشغيل على هذا الجهاز.', 'Cast connection lost. Playback returned to this device.'],
  ended: ['انتهت جلسة الكاست.', 'The Cast session ended.'],
  loadFail: ['تعذر تحميل خدمة الكاست. أعد المحاولة.', 'Could not load the Cast service. Try again.'],
  casting: ['يُبث على ', 'Casting to '],
  pick: ['اختر محطة لتبدأ البث على ', 'Pick a station to cast to '],
  wv: ['الكاست لا يعمل داخل التطبيق أو المتصفح المدمج. افتح الموقع في متصفح Chrome لتستخدمه.', 'Cast does not work inside an app or embedded browser. Open the site in Chrome to use it.'],
  other: ['هذا المتصفح لا يدعم الكاست. استخدم متصفح Chrome على الأندرويد أو الكمبيوتر.', 'This browser does not support Cast. Use Chrome on Android or desktop.'],
  openc: ['فتح في Chrome', 'Open in Chrome'],
  retry: ['إعادة المحاولة', 'Retry'],
  disc: ['قطع الاتصال', 'Disconnect'],
  title: ['بث إلى التلفزيون (Cast)', 'Cast to TV']
};
const tr = k => M[k][AR() ? 0 : 1];
const ICON = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path fill="currentColor" d="M21 3H3c-1.1 0-2 .9-2 2v3h2V5h18v14h-7v2h7c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM1 18v3h3c0-1.66-1.34-3-3-3zm0-4v2c2.76 0 5 2.24 5 5h2c0-3.87-3.13-7-7-7zm0-4v2c4.97 0 9 4.03 9 9h2c0-6.08-4.93-11-11-11z"/></svg>';
const ICON_ON = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path fill="currentColor" d="M1 18v3h3c0-1.66-1.34-3-3-3zm0-4v2c2.76 0 5 2.24 5 5h2c0-3.87-3.13-7-7-7zm18-7H5v1.63c3.96 1.28 7.09 4.41 8.37 8.37H19V7zM1 10v2c4.97 0 9 4.03 9 9h2c0-6.08-4.93-11-11-11zm20-7H3c-1.1 0-2 .9-2 2v3h2V5h18v14h-7v2h7c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z"/></svg>';
const st = document.createElement('style');
st.textContent = `.castbtn{flex:none;display:inline-flex;align-items:center;justify-content:center;width:42px;height:40px;padding:0;background:var(--card);border:1px solid #ffffff1f;border-radius:10px;color:var(--tx);cursor:pointer;transition:transform .12s,background .15s,color .15s,border-color .15s}
.castbtn:hover{border-color:#F59E0B99;color:#F59E0B}.castbtn:active{transform:scale(.92)}
.castbtn:focus-visible{outline:2px solid #F59E0B;outline-offset:2px}
.castbtn[data-st=search],.castbtn[data-st=connecting]{color:#F59E0B;animation:castp 1s ease-in-out infinite}
.castbtn[data-st=connected]{color:#111;background:#F59E0B;border-color:#F59E0B}
.castbtn[data-st=error]{color:#f87171;border-color:#f8717166}
@keyframes castp{50%{opacity:.45}}
body.tv-page .castbtn{display:none}
.cast-toast{position:fixed;inset-inline:12px;bottom:92px;z-index:90;max-width:460px;margin-inline:auto;background:#171736;border:1px solid #F59E0B66;color:#ececff;border-radius:14px;padding:12px 14px;box-shadow:0 8px 28px #0008;display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:.95rem;line-height:1.5}
.cast-toast[hidden]{display:none}.cast-toast span{flex:1 1 200px}
.cast-toast button{min-height:40px;padding:0 14px;border-radius:10px;border:1px solid #F59E0B;background:transparent;color:#F59E0B;font:inherit;font-weight:700;cursor:pointer}
.cast-toast button.pri{background:#F59E0B;color:#111}
@media (min-width:861px){.castbtn,.langbtn{flex:none}.hsearch{flex:1 1 180px;min-width:150px;max-width:320px}}
@media (min-width:861px) and (max-width:1799px){body:not(.tv-page) .hdr-in{flex-wrap:wrap;height:auto;padding-block:8px;row-gap:2px}body:not(.tv-page) .nav{order:9;flex:1 1 100%;margin:0;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;min-width:0}body:not(.tv-page) .nav::-webkit-scrollbar{display:none}.nav a{white-space:nowrap;padding:8px 8px;font-size:.9rem;flex:none}}
@media (max-width:860px){.castbtn{order:3}}
@media (prefers-reduced-motion:reduce){.castbtn{animation:none!important;transition:none}}`;
document.head.appendChild(st);
btn.innerHTML = ICON; btn.classList.add('castbtn');
const toast = document.createElement('div'); toast.className = 'cast-toast'; toast.hidden = true; toast.setAttribute('role', 'status'); toast.setAttribute('aria-live', 'polite');
document.body.appendChild(toast);
let tT = null;
function say(msg, opts) {
  opts = opts || {}; clearTimeout(tT); toast.innerHTML = '';
  const s = document.createElement('span'); s.textContent = msg; toast.appendChild(s);
  if (opts.retry) { const b = document.createElement('button'); b.className = 'pri'; b.type = 'button'; b.textContent = tr('retry'); b.onclick = () => { toast.hidden = true; opts.retry(); }; toast.appendChild(b); }
  if (opts.chrome) { const b = document.createElement('button'); b.className = 'pri'; b.type = 'button'; b.textContent = tr('openc'); b.onclick = () => { location.href = 'intent://' + location.host + location.pathname + location.search + location.hash + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(location.href) + ';end'; }; toast.appendChild(b); }
  if (opts.disc) { const b = document.createElement('button'); b.type = 'button'; b.textContent = tr('disc'); b.onclick = () => { toast.hidden = true; endSession(); }; toast.appendChild(b); }
  const x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', 'close'); x.onclick = () => { toast.hidden = true; }; toast.appendChild(x);
  toast.hidden = false; tT = setTimeout(() => { toast.hidden = true; }, opts.sticky ? 20000 : 6000);
}
let state = 'idle', dev = '';
function setState(s) {
  state = s; btn.dataset.st = s;
  btn.innerHTML = s === 'connected' ? ICON_ON : ICON;
  const lab = s === 'search' ? tr('search') : s === 'connecting' ? tr('connecting') : s === 'connected' ? tr('connected') + dev : tr('title');
  btn.title = lab; btn.setAttribute('aria-label', lab);
}
setState('idle');

let sdkP = null, ctx = null, rp = null, rc = null, active = false, remotePaused = false, loadTok = 0, loadedAt = 0;
function init() {
  ctx = cast.framework.CastContext.getInstance();
  ctx.setOptions({ receiverApplicationId: chrome.cast.media.DEFAULT_MEDIA_RECEIVER_APP_ID, autoJoinPolicy: chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED, resumeSavedSession: false });
  rp = new cast.framework.RemotePlayer(); rc = new cast.framework.RemotePlayerController(rp);
  rc.addEventListener(cast.framework.RemotePlayerEventType.ANY_CHANGE, onRemote);
  ctx.addEventListener(cast.framework.CastContextEventType.SESSION_STATE_CHANGED, onSession);
}
function loadSdk() {
  if (sdkP) return sdkP;
  sdkP = new Promise((res, rej) => {
    let done = false; const fin = (f, v) => { if (!done) { done = true; f(v); } };
    window.__onGCastApiAvailable = ok => { if (!ok) return fin(rej, new Error('unsupported')); try { init(); fin(res); } catch (e) { fin(rej, e); } };
    const s = document.createElement('script'); s.src = 'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1';
    s.onerror = () => fin(rej, new Error('load')); document.head.appendChild(s);
    setTimeout(() => fin(rej, new Error('timeout')), 12000);
  }).catch(e => { sdkP = null; throw e; });
  return sdkP;
}
const H = () => window.YLHost;
const sess = () => { try { return ctx && ctx.getCurrentSession(); } catch { return null; } };
function mimeOf(u, s) {
  const c = ((s && s.codec) || '').toUpperCase();
  if (/\.m3u8(\?|$)/i.test(u) || c === 'HLS' || (s && s.hls === 1)) return 'application/x-mpegURL';
  if (/\.(aac)(\?|$)/i.test(u) || c === 'AAC') return 'audio/aac';
  if (c === 'AAC+') return 'audio/aacp';
  if (/\.ogg(\?|$)/i.test(u) || c === 'OGG') return 'audio/ogg';
  return 'audio/mpeg';
}
let cands = [], ci = 0, cStation = null, goFn = null;
function load(station, urls) {
  const s = sess(); if (!s || !station) return;
  const list = [...(urls || [])].filter(Boolean);
  cands = [...list.filter(u => /^https:/i.test(u)), ...list.filter(u => /^http:/i.test(u))]; ci = 0; cStation = station;
  const my = ++loadTok;
  H().ui('loading', AR() ? 'جاري التشغيل على ' + dev + '…' : 'Starting on ' + dev + '…');
  goFn = () => {
    if (my !== loadTok || !active) return;
    if (ci >= cands.length) { H().ui('failed', tr('badStation')); say(tr('badStation'), { retry: () => load(station, urls) }); return; }
    const u = cands[ci++];
    const mi = new chrome.cast.media.MediaInfo(u, mimeOf(u, station));
    mi.streamType = chrome.cast.media.StreamType.LIVE;
    const md = new chrome.cast.media.MusicTrackMediaMetadata(); md.title = (station.name || '').trim(); md.artist = 'Yusuf Live';
    if (station.favicon && /^https:/i.test(station.favicon)) md.images = [new chrome.cast.Image(station.favicon)];
    mi.metadata = md;
    const req = new chrome.cast.media.LoadRequest(mi); req.autoplay = true;
    loadedAt = Date.now(); remotePaused = false;
    let p; try { p = s.loadMedia(req); } catch (e) { return goFn(); }
    Promise.resolve(p).then(code => { if (code) goFn(); }).catch(() => goFn());
  };
  goFn();
}
function onRemote() {
  if (!active || !rp) return;
  const ps = rp.playerState, s = sess(), name = (H().cur && H().cur.name || '').trim();
  const ms = s && s.getMediaSession && s.getMediaSession();
  if (ps === 'PLAYING') { remotePaused = false; H().ui('playing', tr('casting') + dev); }
  else if (ps === 'PAUSED') { remotePaused = true; H().ui('paused'); }
  else if (ps === 'BUFFERING') H().ui('loading', tr('casting') + dev + '…');
  else if (ps === 'IDLE' && ms && ms.idleReason === 'ERROR' && Date.now() - loadedAt > 300) { loadFailedOne(); }
}
let failing = false;
function loadFailedOne() { if (failing || !goFn) return; failing = true; setTimeout(() => { failing = false; }, 800); goFn(); }
function onSession(e) {
  const S = cast.framework.SessionState;
  if (e.sessionState === S.SESSION_STARTING) setState('connecting');
  else if (e.sessionState === S.SESSION_STARTED || e.sessionState === S.SESSION_RESUMED) {
    active = true; window.YLCast.active = true;
    const s = sess(); dev = (s && s.getCastDevice && s.getCastDevice().friendlyName) || 'Cast';
    toast.hidden = true; setState('connected'); H().pauseLocal();
    if (H().cur) load(H().cur, H().urls()); else say(tr('pick') + dev);
  } else if (e.sessionState === S.SESSION_START_FAILED) { active = false; window.YLCast.active = false; setState('error'); say(tr('failed'), { retry: connect }); setTimeout(() => state === 'error' && setState('idle'), 4000); }
  else if (e.sessionState === S.SESSION_ENDED) {
    const was = active; active = false; window.YLCast.active = false; loadTok++; setState('idle');
    if (was) { const h = H(); if (h.cur && !remotePaused) { h.resumeLocal(); say(tr('drop')); } else say(tr('ended')); }
  }
}
function endSession() { try { ctx.endCurrentSession(true); } catch (e) {} }
function connect() {
  if (!navigator.onLine) { setState('error'); say(tr('offline'), { retry: connect }); setTimeout(() => setState('idle'), 3000); return; }
  setState('search'); say(tr('search'));
  loadSdk().then(() => ctx.requestSession()).then(code => {
    if (!code) return;
    if (code === 'cancel') { if (!active) setState('idle'); toast.hidden = true; return; }
    setState('error'); say(code === 'receiver_unavailable' ? tr('noDev') : tr('failed'), { retry: connect, sticky: true }); setTimeout(() => state === 'error' && setState('idle'), 4000);
  }).catch(e => {
    setState('error');
    const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    const ua = navigator.userAgent, android = /Android/i.test(ua);
    const wv = android && (/; wv\)/.test(ua) || !!window.YLAndroid);
    const notChrome = android && /SamsungBrowser|EdgA|OPR\/|Firefox|UCBrowser|MiuiBrowser|DuckDuckGo/i.test(ua);
    const uns = e && e.message === 'unsupported';
    const m = uns ? (ios ? tr('ios') : wv ? tr('wv') : notChrome ? tr('other') : tr('unsupported')) : tr('loadFail');
    say(m, uns ? { sticky: true, chrome: android && (wv || notChrome) } : { retry: connect, sticky: true });
    setTimeout(() => state === 'error' && setState('idle'), 4000);
  });
}
btn.addEventListener('click', () => {
  if (active) { say(tr('connected') + dev, { disc: true, sticky: true }); return; }
  connect();
});
window.addEventListener('offline', () => { if (active) say(tr('offline')); });
window.YLCast = {
  active: false,
  load,
  toggle() { if (rc && active) rc.playOrPause(); },
  play() { if (rc && active && rp.isPaused) rc.playOrPause(); },
  pause() { if (rc && active && !rp.isPaused) rc.playOrPause(); },
  volume(v) { if (rp && rc && active) { rp.volumeLevel = v; rc.setVolumeLevel(); } },
  mute(m) { if (rp && rc && active && !!rp.isMuted !== !!m) rc.muteOrUnmute(); }
};
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#langbtn')) setTimeout(() => setState(state), 50); });
})();
