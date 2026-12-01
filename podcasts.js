/* Yusuf Live - Arabic podcasts section. Independent module, loaded only when #/podcasts is opened.
   Data comes from /data/*.json (built by scripts/update_podcasts.py from Apple Podcasts charts + each show's own RSS).
   Audio plays directly from the publisher's own https URL. No API keys are used in the browser. */
(function () {
  'use strict';
  if (window.YLPod) return;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CN = { EG: 'مصر', SA: 'السعودية', AE: 'الإمارات', KW: 'الكويت', QA: 'قطر', BH: 'البحرين', OM: 'عمان', JO: 'الأردن', PS: 'فلسطين', LB: 'لبنان', SY: 'سوريا', IQ: 'العراق', MA: 'المغرب', DZ: 'الجزائر', TN: 'تونس', LY: 'ليبيا', SD: 'السودان', YE: 'اليمن' };
  const TOPICS = { news: 'أخبار', tech: 'تقنية وذكاء اصطناعي', business: 'ريادة الأعمال', leadership: 'الإدارة والقيادة', culture: 'الثقافة والمجتمع', education: 'التعليم والتطوير', history: 'التاريخ', science: 'العلوم', health: 'الصحة العامة', sports: 'الرياضة', stories: 'القصص والحكايات', fun: 'الترفيه', islamic: 'الدين والمحتوى الإسلامي' };
  const PAGE = 12;
  let shows = null, byId = {}, latest = null, idx = null, updated = '', loadErr = false;
  const epCache = {};
  const LS = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };
  const favs = () => LS.get('yl_pod_favs', []);
  const efavs = () => LS.get('yl_pod_efavs', []);
  const hist = () => LS.get('yl_pod_hist', []);
  const poss = () => LS.get('yl_pod_pos', {});
  const norm = s => String(s || '').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').trim();
  const fmtDur = s => { s = Math.round(s || 0); if (!s || !isFinite(s)) return '0:00'; const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
  const fmtMin = s => s ? (s >= 3600 ? Math.floor(s / 3600) + ' س ' + Math.round(s % 3600 / 60) + ' د' : Math.max(1, Math.round(s / 60)) + ' د') : '';
  const fmtDate = ts => { if (!ts) return ''; try { return new Date(ts * 1000).toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' }); } catch { return ''; } };
  const root = () => document.getElementById('app');
  const cover = (src, name) => `<div class="cv"><span aria-hidden="true">${esc((name || '?').trim().charAt(0))}</span>${src ? `<img loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="" src="${esc(src)}" onerror="this.remove()">` : ''}</div>`;

  async function jf(url) {
    let last;
    for (let i = 0; i < 3; i++) {
      try {
        const r = await fetch(url, { cache: i ? 'reload' : 'default' });
        if (r.ok) return await r.json();
        last = new Error('HTTP ' + r.status);
        if (r.status < 500 && r.status !== 429) break;
      } catch (e) { last = e; }
      await new Promise(z => setTimeout(z, 700 * (i + 1)));
    }
    throw last;
  }
  async function loadShows() {
    if (shows) return true;
    try {
      const d = await jf('data/shows.json');
      shows = d.shows || []; updated = d.updated || ''; byId = {};
      shows.forEach(s => { byId[s.id] = s; });
      loadErr = false; return true;
    } catch { loadErr = true; return false; }
  }
  async function loadLatest() { if (latest) return latest; try { latest = (await jf('data/latest.json')).items || []; } catch { latest = []; } return latest; }
  async function loadIdx() { if (idx) return idx; try { idx = (await jf('data/index.json')).eps || []; } catch { idx = []; } return idx; }
  async function loadEps(id) {
    if (epCache[id]) return epCache[id];
    try { epCache[id] = await jf('data/ep-' + encodeURIComponent(id) + '.json'); } catch { epCache[id] = null; }
    return epCache[id];
  }

  /* ---------- player (independent from the radio / TV players) ---------- */
  const au = new Audio(); au.preload = 'none';
  let cur = null, queue = [], qi = -1, bar = null, lastSave = 0, loadTimer = 0, speeds = [1, 1.25, 1.5, 2, 0.75], spi = 0;
  function ensureBar() {
    if (bar) return bar;
    bar = document.createElement('div'); bar.id = 'podBar'; bar.hidden = true; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'مشغل البودكاست');
    bar.innerHTML = `<div class="pb-l"><div class="ph" id="pbImg">🎙</div><div class="pb-t"><b id="pbT"></b><small id="pbS"></small><span id="podErr" role="status" aria-live="polite"></span></div></div>
    <div class="pb-mid"><div class="pb-seek"><span id="pbCur">0:00</span><input id="pbSeek" type="range" min="0" max="0" step="1" value="0" aria-label="شريط التقدم"><span id="pbDur">0:00</span></div></div>
    <div class="pb-c"><button class="pib" id="pbBack" aria-label="رجوع 15 ثانية">⟲15</button><button class="big" id="pbPlay" aria-label="تشغيل">▶</button><button class="pib" id="pbFwd" aria-label="تقديم 15 ثانية">15⟳</button><button class="pib" id="pbNext" aria-label="الحلقة التالية">⏭</button><button class="pib" id="pbSpd" aria-label="سرعة التشغيل">1x</button><button class="pib" id="pbMin" aria-label="تصغير">▾</button><button class="pib" id="pbClose" aria-label="إغلاق">✕</button></div>
    <div class="pb-r"><span aria-hidden="true">🔊</span><input id="pbVol" type="range" min="0" max="1" step="0.05" value="1" aria-label="مستوى الصوت" style="width:90px"><a id="pbSrc" class="pib" target="_blank" rel="noopener noreferrer" style="text-decoration:none">المصدر ↗</a></div>`;
    document.body.appendChild(bar);
    $('#pbPlay').onclick = toggle;
    $('#pbBack').onclick = () => { au.currentTime = Math.max(0, au.currentTime - 15); };
    $('#pbFwd').onclick = () => { au.currentTime = Math.min(au.duration || 1e9, au.currentTime + 15); };
    $('#pbNext').onclick = next;
    $('#pbSpd').onclick = () => { spi = (spi + 1) % speeds.length; au.playbackRate = speeds[spi]; $('#pbSpd').textContent = speeds[spi] + 'x'; };
    $('#pbMin').onclick = () => { bar.classList.toggle('mini'); $('#pbMin').textContent = bar.classList.contains('mini') ? '▴' : '▾'; };
    $('#pbClose').onclick = closeBar;
    $('#pbVol').oninput = e => { au.volume = +e.target.value; };
    const sk = $('#pbSeek'); let drag = false;
    sk.oninput = () => { drag = true; $('#pbCur').textContent = fmtDur(+sk.value); };
    sk.onchange = () => { au.currentTime = +sk.value; drag = false; };
    au.addEventListener('timeupdate', () => {
      if (!drag) { sk.value = au.currentTime; $('#pbCur').textContent = fmtDur(au.currentTime); }
      const now = Date.now(); if (cur && now - lastSave > 5000 && au.currentTime > 3) { lastSave = now; savePos(); }
    });
    au.addEventListener('loadedmetadata', () => { clearTimeout(loadTimer); sk.max = isFinite(au.duration) ? Math.floor(au.duration) : 0; $('#pbDur').textContent = fmtDur(au.duration); $('#podErr').textContent = ''; });
    au.addEventListener('durationchange', () => { if (isFinite(au.duration)) { sk.max = Math.floor(au.duration); $('#pbDur').textContent = fmtDur(au.duration); } });
    au.addEventListener('play', () => { $('#pbPlay').textContent = '⏸'; $('#pbPlay').setAttribute('aria-label', 'إيقاف'); refreshBtns(); });
    au.addEventListener('pause', () => { $('#pbPlay').textContent = '▶'; $('#pbPlay').setAttribute('aria-label', 'تشغيل'); savePos(); refreshBtns(); });
    au.addEventListener('ended', () => { clearPos(); next(true); });
    au.addEventListener('error', () => { clearTimeout(loadTimer); if (cur) fail(); });
    au.addEventListener('waiting', () => { clearTimeout(loadTimer); loadTimer = setTimeout(() => { if (!au.paused && au.readyState < 3) fail(); }, 20000); });
    au.addEventListener('playing', () => { clearTimeout(loadTimer); $('#podErr').textContent = ''; });
    return bar;
  }
  function fail() {
    const e = $('#podErr'); if (!e || !cur) return;
    e.innerHTML = 'تعذر تشغيل هذه الحلقة الآن. جرّب حلقة أخرى أو <a target="_blank" rel="noopener noreferrer" href="' + esc(cur.ep.l || cur.show.link || cur.ep.u) + '">افتحها في مصدرها</a>.';
  }
  function key(c) { return c.show.id + '|' + c.ep.u; }
  function savePos() { if (!cur || !isFinite(au.currentTime)) return; const p = poss(); p[key(cur)] = { t: Math.floor(au.currentTime), d: Math.floor(au.duration || 0), at: Date.now() }; const ks = Object.keys(p); if (ks.length > 200) { ks.sort((a, b) => p[a].at - p[b].at).slice(0, ks.length - 200).forEach(k => delete p[k]); } LS.set('yl_pod_pos', p); }
  function clearPos() { if (!cur) return; const p = poss(); delete p[key(cur)]; LS.set('yl_pod_pos', p); }
  function pauseOthers() {
    try { if (window.ylPausePlayers) window.ylPausePlayers(); } catch {}
    const r = document.getElementById('audio'); if (r && !r.paused) r.pause();
    const v = document.getElementById('tvVideo'); if (v && !v.paused) { try { if (typeof tvUserPaused !== 'undefined') tvUserPaused = true; } catch {} v.pause(); }
  }
  function play(show, ep, list, i) {
    ensureBar(); pauseOthers();
    try { const rp = document.getElementById('player'); if (rp) rp.hidden = true; } catch (e) {}
    if (cur) savePos();
    cur = { show, ep }; queue = list || [{ show, ep }]; qi = i == null ? 0 : i;
    document.body.classList.add('pod-on'); bar.hidden = false; bar.classList.remove('mini');
    $('#pbT').textContent = ep.t || 'حلقة'; $('#pbS').textContent = show.title; $('#podErr').textContent = '';
    const im = ep.img || show.image; $('#pbImg').innerHTML = im ? `<img alt="" referrerpolicy="no-referrer" src="${esc(im)}" onerror="this.parentNode.textContent='🎙'">` : '🎙';
    const src = $('#pbSrc'); src.href = ep.l || show.link || ep.u;
    au.src = ep.u; au.playbackRate = speeds[spi];
    const p = poss()[key(cur)]; const start = p && p.t > 5 && (!p.d || p.t < p.d - 10) ? p.t : 0;
    const go = () => { if (start) { try { au.currentTime = start; } catch {} } };
    au.addEventListener('loadedmetadata', go, { once: true });
    const pr = au.play(); if (pr && pr.catch) pr.catch(() => fail());
    clearTimeout(loadTimer); loadTimer = setTimeout(() => { if (au.readyState < 2 && cur) fail(); }, 20000);
    const h = hist().filter(x => !(x.s === show.id && x.u === ep.u)); h.unshift({ s: show.id, u: ep.u, t: ep.t, ts: Date.now() }); LS.set('yl_pod_hist', h.slice(0, 20));
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({ title: ep.t || '', artist: show.title, artwork: im ? [{ src: im }] : [] });
        navigator.mediaSession.setActionHandler('play', () => au.play()); navigator.mediaSession.setActionHandler('pause', () => au.pause());
        navigator.mediaSession.setActionHandler('seekbackward', () => { au.currentTime = Math.max(0, au.currentTime - 15); });
        navigator.mediaSession.setActionHandler('seekforward', () => { au.currentTime += 15; });
        navigator.mediaSession.setActionHandler('nexttrack', next);
      } catch {}
    }
    refreshBtns();
  }
  function toggle() { if (!cur) return; if (au.paused) { pauseOthers(); au.play().catch(fail); } else au.pause(); }
  function next(auto) { if (qi >= 0 && qi + 1 < queue.length) { const n = queue[qi + 1]; play(n.show, n.ep, queue, qi + 1); } else if (auto) { /* end of list: stay stopped */ } }
  function closeBar() { if (!bar) return; au.pause(); savePos(); au.removeAttribute('src'); au.load(); cur = null; bar.hidden = true; document.body.classList.remove('pod-on'); refreshBtns(); }
  function refreshBtns() {
    document.querySelectorAll('[data-eplay]').forEach(b => {
      const on = cur && b.dataset.eplay === key(cur) && !au.paused; b.textContent = on ? '⏸' : '▶';
    });
  }
  // only one audio at a time: if radio or TV starts, stop the podcast
  document.addEventListener('play', e => { if (e.target !== au && cur && !au.paused && (e.target.id === 'audio' || e.target.id === 'tvVideo')) au.pause(); }, true);

  /* ---------- favourites ---------- */
  function toggleShowFav(id) { let f = favs(); f = f.includes(id) ? f.filter(x => x !== id) : [id, ...f]; LS.set('yl_pod_favs', f); return f.includes(id); }
  function toggleEpFav(sid, ep) { let f = efavs(); const i = f.findIndex(x => x.s === sid && x.u === ep.u); if (i >= 0) f.splice(i, 1); else f.unshift({ s: sid, u: ep.u, t: ep.t, ts: ep.ts }); LS.set('yl_pod_efavs', f.slice(0, 300)); return i < 0; }
  const isShowFav = id => favs().includes(id);
  const isEpFav = (sid, u) => efavs().some(x => x.s === sid && x.u === u);

  /* ---------- views ---------- */
  function getQ() { const h = location.hash || ''; const i = h.indexOf('?'); const q = {}; if (i >= 0) new URLSearchParams(h.slice(i + 1)).forEach((v, k) => { q[k] = v; }); return q; }
  function setQ(q) { const sp = new URLSearchParams(); Object.keys(q).forEach(k => { if (q[k]) sp.set(k, q[k]); }); const s = sp.toString(); const nh = '#/podcasts' + (s ? '?' + s : ''); if (location.hash !== nh) { history.replaceState(null, '', nh); } }
  const showCard = s => `<a class="pcard" href="#/podcasts/show/${encodeURIComponent(s.id)}" data-sid="${esc(s.id)}">${cover(s.image, s.title)}<b>${esc(s.title)}</b><span class="pb">${esc(s.publisher || '')}</span></a>`;
  const msg = (t, btn) => `<div class="pod-msg">${t}${btn || ''}</div>`;

  function shell(inner) {
    return `<div class="pod"><section class="pod-hero"><h1>بودكاست عربي | Arabic Podcasts</h1><p>برامج صوتية عربية من مصادرها الأصلية. الصوت بيشتغل مباشرة من ناشر كل برنامج.</p>
    <form class="pod-search" id="podForm" role="search"><input class="field" id="podQ" type="search" placeholder="ابحث باسم البودكاست أو الحلقة أو الناشر…" aria-label="بحث في البودكاست" autocomplete="off"></form></section>${inner}</div>`;
  }
  function chipsHTML(q) {
    const cs = {}, ts = {};
    shows.forEach(s => { Object.keys(s.charts || {}).forEach(c => { cs[c] = (cs[c] || 0) + 1; }); (s.topics || []).forEach(t => { ts[t] = (ts[t] || 0) + 1; }); });
    const cc = Object.keys(CN).filter(c => cs[c]); const tt = Object.keys(TOPICS).filter(t => ts[t]);
    const ch = (kind, k, lab) => `<a class="chip${q[kind] === k ? ' on' : ''}" role="button" tabindex="0" data-f="${kind}" data-k="${k}">${esc(lab)}</a>`;
    return `<div class="pod-chips" aria-label="الدولة"><a class="chip${!q.c && !q.t ? ' on' : ''}" role="button" tabindex="0" data-f="all">الكل</a>${cc.map(c => ch('c', c, CN[c])).join('')}</div>
    <div class="pod-chips" aria-label="الموضوع">${tt.map(t => ch('t', t, TOPICS[t])).join('')}<a class="chip${q.fav ? ' on' : ''}" role="button" tabindex="0" data-f="fav" data-k="1">♥ المفضلة</a></div>`;
  }
  const rank = s => { const v = Object.values(s.charts || {}); return v.length ? Math.min.apply(null, v) : 999; };

  async function home(q) {
    const el = root();
    el.innerHTML = shell('<div class="pod-row">' + '<div class="pod-skel"></div>'.repeat(6) + '</div>');
    bindForm(q);
    const ok = await loadShows();
    if (!ok) { el.innerHTML = shell(msg('تعذر تحميل البودكاست الآن. تأكد من الاتصال وحاول مرة أخرى.', '<br><button class="pbtn2" id="podRetry">إعادة المحاولة</button>')); bindForm(q); const r = $('#podRetry'); if (r) r.onclick = () => home(q); return; }
    if (!shows.length) { el.innerHTML = shell(msg('لا توجد برامج متاحة حاليًا.')); bindForm(q); return; }
    const body = $('.pod'); const hero = $('.pod-hero');
    let html = chipsHTML(q) + '<div id="podBody"></div>';
    hero.insertAdjacentHTML('afterend', html);
    el.querySelectorAll('.pod-row').forEach(x => x.remove());
    bindChips(q);
    renderBody(q);
    $('#podQ').value = q.q || '';
    if (q.q) runSearch(q.q);
  }
  function bindForm(q) {
    const f = $('#podForm'); if (!f) return;
    const inp = $('#podQ'); let t = 0;
    f.onsubmit = e => { e.preventDefault(); const v = inp.value.trim(); setQ({ q: v }); runSearch(v); };
    inp.oninput = () => { clearTimeout(t); t = setTimeout(() => { const v = inp.value.trim(); setQ({ q: v }); runSearch(v); }, 350); };
  }
  function bindChips(q) {
    root().querySelectorAll('.pod-chips .chip').forEach(c => {
      const act = () => {
        const f = c.dataset.f, k = c.dataset.k; const nq = {};
        if (f === 'c') nq.c = q.c === k ? '' : k; else if (f === 't') nq.t = q.t === k ? '' : k; else if (f === 'fav') nq.fav = q.fav ? '' : '1';
        setQ(nq); renderChips(nq); renderBody(nq);
      };
      c.onclick = act; c.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } };
    });
  }
  function renderChips(q) { const old = root().querySelectorAll('.pod-chips'); const tmp = document.createElement('div'); tmp.innerHTML = chipsHTML(q); old[0].replaceWith(tmp.children[0]); old[1].replaceWith(tmp.children[0]); bindChips(q); }

  function grid(list, n) { const sl = list.slice(0, n); return `<div class="pod-row">${sl.map(showCard).join('')}</div>` + (list.length > n ? `<div class="pod-msg"><button class="pbtn2" data-more="${n + PAGE * 2}">تحميل المزيد</button></div>` : ''); }
  function section(title, sub, inner) { return `<div class="pod-h"><h2>${esc(title)}</h2>${sub ? `<small>${esc(sub)}</small>` : ''}</div>${inner}`; }

  async function renderBody(q) {
    const b = $('#podBody'); if (!b) return;
    if (q.q) return runSearch(q.q);
    if (q.c || q.t || q.fav) {
      let list = shows.slice();
      let title = '';
      if (q.fav) { const f = favs(); list = f.map(id => byId[id]).filter(Boolean); title = 'مفضلتك'; }
      if (q.c) { list = list.filter(s => s.charts && s.charts[q.c]).sort((a, b) => a.charts[q.c] - b.charts[q.c]); title = 'الأكثر رواجًا في ' + (CN[q.c] || q.c); }
      if (q.t) { list = list.filter(s => (s.topics || []).includes(q.t)); title = (title ? title + ' | ' : '') + TOPICS[q.t]; }
      let n = PAGE * 2;
      const draw = () => { b.innerHTML = section(title, q.c ? 'الترتيب حسب Apple Podcasts في ' + CN[q.c] : '', list.length ? grid(list, n) : msg(q.fav ? 'لسه ما أضفتش برامج للمفضلة.' : 'لا توجد برامج مطابقة.')) + (q.fav ? favEpsHTML() : ''); bindMore(b, m => { n = m; draw(); }); bindEpActions(b); };
      draw(); return;
    }
    let html = '';
    const feat = shows.slice().filter(s => rank(s) < 999).sort((a, b) => rank(a) - rank(b)).slice(0, 12);
    if (feat.length) html += section('بودكاست مميز', 'من الأكثر رواجًا في Apple Podcasts', `<div class="pod-row">${feat.map(showCard).join('')}</div>`);
    html += '<div id="podLatest"></div>';
    const hs = hist().map(x => ({ x, s: byId[x.s] })).filter(o => o.s).slice(0, 6);
    if (hs.length) html += section('آخر ما استمعت إليه', '', `<div class="pod-row">${hs.map(o => showCard(o.s)).join('')}</div>`);
    const favl = favs().map(id => byId[id]).filter(Boolean);
    if (favl.length) html += section('مفضلتك', '', `<div class="pod-row">${favl.slice(0, 12).map(showCard).join('')}</div>`);
    const cs = ['EG', 'SA'].concat(Object.keys(CN).filter(c => c !== 'EG' && c !== 'SA'));
    cs.forEach(c => { const l = shows.filter(s => s.charts && s.charts[c]).sort((a, b) => a.charts[c] - b.charts[c]).slice(0, 6); if (l.length >= 3) html += section('بودكاست ' + CN[c], 'الأكثر رواجًا حسب Apple Podcasts', `<div class="pod-row">${l.map(showCard).join('')}</div>`); });
    Object.keys(TOPICS).forEach(t => { const l = shows.filter(s => (s.topics || []).includes(t)).sort((a, b) => b.latest - a.latest).slice(0, 6); if (l.length >= 3) html += section(TOPICS[t], 'بودكاست حسب الموضوع', `<div class="pod-row">${l.map(showCard).join('')}</div>`); });
    html += `<p class="pod-msg"><small>المصادر: Apple Podcasts (الترتيب) وRSS كل برنامج (الحلقات).${updated ? ' آخر تحديث: ' + esc(fmtDate(Date.parse(updated) / 1000)) + '.' : ''} الصوت يشتغل من ناشره الأصلي ويوسف لايف مش مالك المحتوى.</small></p>`;
    b.innerHTML = html;
    latestSection();
  }
  function favEpsHTML() {
    const f = efavs().filter(x => byId[x.s]); if (!f.length) return '';
    return section('حلقات مفضلة', '', f.slice(0, 30).map(x => epRowLite(x)).join(''));
  }
  function epRowLite(x) { const s = byId[x.s]; return `<div class="pep">${cover(s.image, s.title)}<div class="tt"><b>${esc(x.t)}</b><small>${esc(s.title)}${x.ts ? ' • ' + esc(fmtDate(x.ts)) : ''}</small></div><div class="ac"><button class="pbtn2" data-lite="${esc(x.s)}|${esc(x.u)}" aria-label="تشغيل">▶</button></div></div>`; }
  async function latestSection() {
    const box = $('#podLatest'); if (!box) return;
    const items = await loadLatest(); if (!box.isConnected) return;
    const list = items.filter(i => byId[i.s]);
    if (!list.length) return;
    let n = 10;
    const draw = async () => {
      const sl = list.slice(0, n); const rows = [];
      for (const it of sl) { const e = await loadEps(it.s); const ep = e && e[it.i]; if (ep) rows.push({ show: byId[it.s], ep }); }
      if (!box.isConnected) return;
      box.innerHTML = section('أحدث الحلقات', 'من RSS كل برنامج', rows.map((r, i) => epRow(r.show, r.ep, true, 'L' + i)).join('') + (list.length > n ? `<div class="pod-msg"><button class="pbtn2" id="podLM">تحميل المزيد</button></div>` : ''));
      box._rows = rows; bindEpActions(box, rows);
      const m = $('#podLM'); if (m) m.onclick = () => { n += 10; draw(); };
    };
    draw();
  }
  function epRow(show, ep, withShow, tag) {
    const k = show.id + '|' + ep.u; const fav = isEpFav(show.id, ep.u);
    const p = poss()[k]; const resume = p && p.t > 5 ? `<small>تكملة من ${fmtDur(p.t)}</small>` : '';
    return `<div class="pep">${cover(ep.img || show.image, show.title)}<div class="tt"><b>${esc(ep.t)}</b><small>${withShow ? esc(show.title) + ' • ' : ''}${esc(fmtDate(ep.ts))}${ep.dur ? ' • ' + esc(fmtMin(ep.dur)) : ''}</small>${ep.d ? `<p>${esc(ep.d)}</p>` : ''}${resume}</div>
    <div class="ac"><button class="pib${fav ? ' on' : ''}" data-efav="${esc(k)}" aria-label="إضافة الحلقة للمفضلة">${fav ? '♥' : '♡'}</button><button class="pbtn2" data-eplay="${esc(k)}" aria-label="تشغيل">${cur && key(cur) === k && !au.paused ? '⏸' : '▶'}</button></div></div>`;
  }
  function bindMore(b, cb) { b.querySelectorAll('[data-more]').forEach(x => { x.onclick = () => cb(+x.dataset.more); }); }
  function bindEpActions(scope, rows) {
    scope.querySelectorAll('[data-eplay]').forEach(btn => {
      btn.onclick = async () => {
        const k = btn.dataset.eplay;
        if (cur && key(cur) === k) { toggle(); return; }
        const list = (scope._rows || rows || []).slice(); const i = list.findIndex(r => r.show.id + '|' + r.ep.u === k);
        if (i >= 0) play(list[i].show, list[i].ep, list, i);
      };
    });
    scope.querySelectorAll('[data-efav]').forEach(btn => {
      btn.onclick = () => { const [sid, ...r] = btn.dataset.efav.split('|'); const u = r.join('|'); const list = scope._rows || rows || []; const row = list.find(x => x.show.id === sid && x.ep.u === u); if (!row) return; const on = toggleEpFav(sid, row.ep); btn.classList.toggle('on', on); btn.textContent = on ? '♥' : '♡'; };
    });
    scope.querySelectorAll('[data-lite]').forEach(btn => {
      btn.onclick = async () => { const [sid, ...r] = btn.dataset.lite.split('|'); const u = r.join('|'); const e = await loadEps(sid); const i = e ? e.findIndex(x => x.u === u) : -1; if (i >= 0) play(byId[sid], e[i], e.map(x => ({ show: byId[sid], ep: x })), i); else btn.outerHTML = '<small>الحلقة لم تعد متاحة</small>'; };
    });
  }

  let sTok = 0;
  async function runSearch(v) {
    const b = $('#podBody'); if (!b) return;
    const tok = ++sTok; v = (v || '').trim();
    if (!v) { renderBody({}); return; }
    const nv = norm(v);
    if (nv.length < 2) { b.innerHTML = msg('اكتب حرفين على الأقل.'); return; }
    b.innerHTML = '<div class="pod-row">' + '<div class="pod-skel"></div>'.repeat(4) + '</div>';
    const sh = shows.filter(s => norm(s.title).includes(nv) || norm(s.publisher).includes(nv) || norm(s.desc).includes(nv)).sort((a, b) => (norm(b.title).includes(nv) ? 1 : 0) - (norm(a.title).includes(nv) ? 1 : 0) || rank(a) - rank(b));
    const ix = await loadIdx(); if (tok !== sTok) return;
    const hits = ix.filter(r => norm(r[2]).includes(nv)).slice(0, 40);
    const rows = [];
    for (const h of hits.slice(0, 20)) { if (!byId[h[0]]) continue; const e = await loadEps(h[0]); if (tok !== sTok) return; const ep = e && e[h[1]]; if (ep) rows.push({ show: byId[h[0]], ep }); }
    if (tok !== sTok) return;
    let html = '';
    if (sh.length) html += section('برامج', sh.length + ' نتيجة', grid(sh, 12));
    if (rows.length) html += section('حلقات', '', rows.map((r, i) => epRow(r.show, r.ep, true)).join(''));
    if (!html) html = msg('مفيش نتائج لـ "' + esc(v) + '". جرّب كلمة تانية.');
    b.innerHTML = html; b._rows = rows; bindMore(b, n => { const bb = $('#podBody'); const more = bb.querySelector('.pod-row'); more.outerHTML = grid(sh, n).split('<div class="pod-msg">')[0]; }); bindEpActions(b, rows);
    refreshBtns();
  }

  async function showPage(id) {
    const el = root();
    el.innerHTML = `<div class="pod"><p><a href="#/podcasts">← كل البودكاست</a></p><div class="pod-row"><div class="pod-skel"></div></div></div>`;
    const ok = await loadShows();
    const s = ok ? byId[id] : null;
    if (!ok || !s) { el.innerHTML = `<div class="pod"><p><a href="#/podcasts">← كل البودكاست</a></p>${msg(ok ? 'البرنامج ده مش موجود.' : 'تعذر تحميل البيانات الآن.')}</div>`; return; }
    const eps = await loadEps(id);
    if (!eps || !eps.length) { el.innerHTML = `<div class="pod"><p><a href="#/podcasts">← كل البودكاست</a></p>${msg('لا توجد حلقات متاحة لهذا البرنامج حاليًا.')}</div>`; return; }
    const rows = eps.map(ep => ({ show: s, ep }));
    let n = 10;
    const cs = Object.keys(s.charts || {}).filter(c => CN[c]).map(c => CN[c]).join('، ');
    const draw = () => {
      el.innerHTML = `<div class="pod"><p><a href="#/podcasts">← كل البودكاست</a></p>
      <section class="pshow">${cover(s.image, s.title)}<div><h1>${esc(s.title)}</h1><small style="color:var(--mut)">${esc(s.publisher || '')}</small><p>${esc(s.desc || '')}</p>
      <div class="pod-chips">${(s.topics || []).map(t => TOPICS[t] ? `<a class="chip" href="#/podcasts?t=${t}">${esc(TOPICS[t])}</a>` : '').join('')}</div>
      <button class="pbtn2" id="podPlayFirst">▶ شغّل أحدث حلقة</button> <button class="pib${isShowFav(s.id) ? ' on' : ''}" id="podShowFav">${isShowFav(s.id) ? '♥ في المفضلة' : '♡ أضف للمفضلة'}</button>
      ${s.link ? ` <a class="pib" target="_blank" rel="noopener noreferrer" href="${esc(s.link)}" style="text-decoration:none">فتح البرنامج في مصدره ↗</a>` : ''}
      ${cs ? `<p><small>ظاهر في ترتيب: ${esc(cs)}</small></p>` : ''}</div></section>
      <div class="pod-h"><h2>الحلقات</h2><small>${eps.length} حلقة متاحة</small></div>
      <div id="podEps">${rows.slice(0, n).map(r => epRow(s, r.ep, false)).join('')}</div>
      ${rows.length > n ? '<div class="pod-msg"><button class="pbtn2" id="podMore">تحميل المزيد</button></div>' : ''}</div>`;
      const box = $('#podEps'); box._rows = rows; bindEpActions(box, rows);
      $('#podPlayFirst').onclick = () => play(s, rows[0].ep, rows, 0);
      $('#podShowFav').onclick = e => { const on = toggleShowFav(s.id); e.target.classList.toggle('on', on); e.target.textContent = on ? '♥ في المفضلة' : '♡ أضف للمفضلة'; };
      const m = $('#podMore'); if (m) m.onclick = () => { n += 10; draw(); };
      refreshBtns();
    };
    draw();
  }

  function render(seg) {
    document.title = 'بودكاست عربي | Arabic Podcasts - Yusuf Live';
    ensureBar();
    if (seg[1] === 'show' && seg[2]) return showPage(decodeURIComponent(seg[2]));
    return home(getQ());
  }
  window.YLPod = { render, pause() { if (cur && !au.paused) au.pause(); }, close() { if (cur) closeBar(); } };
})();
