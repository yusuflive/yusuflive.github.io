/* مكتبة البرامج والقنوات الحوارية المصرية: وحدة مشتركة بين يوسف لايف ويوسف موج.
   الاستخدام: <div id="egtv" data-src="https://.../egypt-tv/data.json"></div> ثم تحميل هذا الملف.
   لا مفاتيح ولا أسرار هنا: البيانات من ملف data.json المولد من خلاصات يوتيوب الرسمية. */
(function () {
  'use strict';
  var root = document.getElementById('egtv');
  if (!root) return;
  root.classList.add('egtv');
  var SRC = root.getAttribute('data-src') || 'data.json';
  var CACHE_KEY = 'egtv:data:v1';
  var state = { data: null, cat: 'all', q: '', byId: {}, chById: {} };
  var lastFocus = null, modal = null;
  var AP_KEY = 'egtv:autoplay';
  function apOn() { try { return localStorage.getItem(AP_KEY) !== '0'; } catch (e) { return true; } }
  function apSave(v) { try { localStorage.setItem(AP_KEY, v ? '1' : '0'); } catch (e) {} }

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'class') n.className = attrs[k];
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined) n.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function norm(s) {
    return (s || '').toString().normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').toLowerCase().trim();
  }
  function ytWatch(id) { return 'https://www.youtube.com/watch?v=' + encodeURIComponent(id); }
  function thumb(id) { return 'https://i.ytimg.com/vi/' + encodeURIComponent(id) + '/mqdefault.jpg'; }
  function avatarUrl(u) { return u ? u.replace(/=s\d+-c/, '=s176-c') : ''; }
  var nf = (function () { try { return new Intl.NumberFormat('ar-EG', { notation: 'compact' }); } catch (e) { return { format: String } } })();
  function ago(iso, fallback) {
    if (!iso) return fallback || '';
    var d = (Date.now() - new Date(iso).getTime()) / 864e5;
    if (d < 1) return 'اليوم';
    if (d < 2) return 'أمس';
    if (d < 30) return 'منذ ' + Math.floor(d) + ' يوم';
    if (d < 365) return 'منذ ' + Math.floor(d / 30) + ' شهر';
    return 'منذ ' + Math.floor(d / 365) + ' سنة';
  }
  var VER = {
    badge: ['قناة يوتيوب موثّقة', false],
    links: ['قناة رسمية: روابطها تطابق حسابات الجهة', false],
    name: ['قناة مطابقة بالاسم والوصف', true]
  };

  function load() {
    root.replaceChildren(el('div', { class: 'eg-msg', text: 'جارٍ تحميل المكتبة…' }));
    fetch(SRC, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { try { localStorage.setItem(CACHE_KEY, JSON.stringify(d)); } catch (e) {} start(d, false); })
      .catch(function () {
        var c = null; try { c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); } catch (e) {}
        if (c) start(c, true);
        else root.replaceChildren(el('div', { class: 'eg-msg' }, [
          el('p', { text: 'تعذّر تحميل بيانات المكتبة الآن. جرّب مرة أخرى بعد قليل.' }),
          el('button', { class: 'eg-btn', onclick: load, text: 'إعادة المحاولة' })]));
      });
  }

  function start(d, stale) {
    state.data = d; state.byId = {}; state.chById = {};
    d.shows.forEach(function (s) { state.byId[s.id] = s; });
    d.channels.forEach(function (c) { state.chById[c.id] = c; });
    state.stale = stale;
    render();
    var m = /[#&]show=([\w-]+)/.exec(location.hash);
    if (m && state.byId[m[1]]) openShow(m[1], true);
  }

  function matches(s) {
    if (state.cat === 'live') { if (!s.live) return false; }
    else if (state.cat !== 'all' && s.category !== state.cat) return false;
    if (!state.q) return true;
    var tv = state.chById[s.tv];
    var hay = norm([s.name, s.host, tv && tv.name, s.youtube && s.youtube.title].join(' '));
    return state.q.split(/\s+/).every(function (w) { return hay.indexOf(w) !== -1; });
  }

  function render() {
    var d = state.data;
    var cats = [{ id: 'all', label: 'الكل' }].concat(d.categories);
    if (d.shows.some(function (s) { return s.live; })) cats.push({ id: 'live', label: 'بث مباشر الآن' });
    var chips = el('div', { class: 'eg-chips', role: 'group', 'aria-label': 'التصنيفات' }, cats.map(function (c) {
      return el('button', { class: 'eg-chip', 'aria-pressed': String(state.cat === c.id), text: c.label, onclick: function () { state.cat = c.id; render(); } });
    }));
    var input = el('input', { class: 'eg-search', type: 'search', placeholder: 'ابحث باسم البرنامج أو المذيع أو القناة', 'aria-label': 'بحث', value: state.q });
    input.addEventListener('input', function () { state.q = norm(input.value); drawGrid(); });
    var grid = el('div', { class: 'eg-grid', id: 'eg-grid' });
    var count = el('p', { class: 'eg-sub', id: 'eg-count', 'aria-live': 'polite' });
    var kids = [
      el('div', { class: 'eg-head' }, [el('div', null, [el('h2', { text: 'البرامج والقنوات الحوارية المصرية' }),
        el('p', { class: 'eg-sub', text: 'مكتبة مشاهدة للبرامج والقنوات المصرية المعروفة عبر قنواتها الرسمية على يوتيوب.' })]), count]),
      el('div', { class: 'eg-tools' }, [input]), chips
    ];
    // most watched (only when data has enough reliable view counts)
    if (d.mostWatched && d.mostWatched.length >= 6) {
      var strip = el('div', { class: 'eg-strip' });
      d.mostWatched.forEach(function (m) {
        var s = state.byId[m.show]; if (!s) return;
        var e = s.episodes.filter(function (x) { return x.id === m.video; })[0]; if (!e) return;
        strip.appendChild(el('button', { class: 'eg-mini', onclick: function () { openShow(s.id, false, e.id); } }, [
          el('img', { src: thumb(e.id), alt: '', loading: 'lazy' }),
          el('div', null, [el('b', { text: e.title }), el('small', { text: s.name + ' · ' + nf.format(e.views) + ' مشاهدة' })])]));
      });
      kids.push(el('h3', { class: 'eg-h3', text: 'الأكثر مشاهدة مؤخرا' }), strip);
    }
    // latest episodes (needs real publish dates)
    var latest = [];
    d.shows.forEach(function (s) { if (s.kind === 'show') s.episodes.forEach(function (e) { if (e.published) latest.push({ s: s, e: e }); }); });
    latest.sort(function (a, b) { return a.e.published < b.e.published ? 1 : -1; });
    latest = latest.slice(0, 12);
    if (latest.length >= 6) {
      var ls = el('div', { class: 'eg-strip' });
      latest.forEach(function (x) {
        ls.appendChild(el('button', { class: 'eg-mini', onclick: function () { openShow(x.s.id, false, x.e.id); } }, [
          el('img', { src: thumb(x.e.id), alt: '', loading: 'lazy' }),
          el('div', null, [el('b', { text: x.e.title }), el('small', { text: x.s.name + ' · ' + ago(x.e.published) })])]));
      });
      kids.push(el('h3', { class: 'eg-h3', text: 'أحدث الحلقات' }), ls);
    }
    kids.push(el('h3', { class: 'eg-h3', text: 'البرامج والقنوات' }), grid);
    var when = d.generatedAt ? new Date(d.generatedAt).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' }) : '';
    kids.push(el('p', { class: 'eg-note', text: 'المقاطع مضمنة من يوتيوب وتخضع لشروطه وحقوق أصحابها، وكل المحتوى يخص القنوات المذكورة. آخر تحديث للبيانات: ' + when + (state.stale ? ' (نسخة محفوظة، تعذّر الاتصال)' : '') + '.' }));
    root.replaceChildren.apply(root, kids);
    drawGrid();
  }

  function drawGrid() {
    var grid = document.getElementById('eg-grid'); if (!grid) return;
    var list = state.data.shows.filter(matches);
    grid.replaceChildren();
    document.getElementById('eg-count').textContent = list.length + ' نتيجة';
    if (!list.length) { grid.appendChild(el('div', { class: 'eg-empty', text: 'لا توجد نتائج مطابقة. جرّب كلمة أخرى أو تصنيفا آخر.' })); return; }
    list.forEach(function (s) {
      var tv = state.chById[s.tv]; var v = VER[s.youtube.level] || VER.name;
      var av = s.image ? el('img', { class: 'eg-av', src: avatarUrl(s.image), alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' })
        : el('div', { class: 'eg-av', text: (s.name || '?').charAt(0) });
      if (s.image) av.addEventListener('error', function () { av.replaceWith(el('div', { class: 'eg-av', text: (s.name || '?').charAt(0) })); });
      var card = el('div', { class: 'eg-card', role: 'button', tabindex: '0', 'aria-label': 'فتح ' + s.name, onclick: function () { openShow(s.id); } }, [
        s.live ? el('span', { class: 'eg-live', text: 'مباشر' }) : null, av,
        el('b', { text: s.name }),
        s.host ? el('span', { class: 'eg-host', text: s.host }) : (s.kind === 'channel' ? null : el('span', { class: 'eg-host', text: 'المذيع: غير مذكور' })),
        tv && s.kind !== 'channel' ? el('span', { class: 'eg-tv', text: tv.name }) : (s.kind === 'channel' ? el('span', { class: 'eg-tv', text: 'قناة تلفزيونية' }) : null),
        el('span', { class: 'eg-ver' + (v[1] ? ' weak' : ''), text: v[0] }),
        el('span', { class: 'eg-open', text: 'شاهد' })]);
      card.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openShow(s.id); } });
      grid.appendChild(card);
    });
  }

  function closeModal(fromPop) {
    if (!modal) return;
    modal.remove(); modal = null; document.body.style.overflow = '';
    if (!fromPop && history.state && history.state.egtv) history.back();
    if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) {}
  }

  function staleNote(s) {
    var d = s.episodes.map(function (e) { return e.published; }).filter(Boolean).sort().pop();
    if (d && (Date.now() - new Date(d).getTime()) / 864e5 > 45) return el('p', { class: 'eg-sub', text: 'تنبيه: آخر مقطع رُفع على القناة الرسمية بتاريخ ' + new Date(d).toLocaleDateString('ar-EG') + '.' });
    return null;
  }

  function openShow(id, noPush, videoId) {
    var s = state.byId[id]; if (!s) return;
    lastFocus = document.activeElement;
    if (modal) { modal.remove(); modal = null; }
    var tv = state.chById[s.tv];
    var cur = { type: null, id: null };
    var player = el('div', { class: 'eg-player' });
    var epsBox = el('div', { class: 'eg-eps' });
    var actions = el('div', { class: 'eg-actions' });
    var live = s.live && s.live.embeddable ? s.live : null;
    var apBar = el('div', { class: 'eg-ap', 'aria-live': 'polite' });
    var ap = { saw: false, timer: null, msg: '', restart: false, retry: null };
    function epIndex() { for (var i = 0; i < s.episodes.length; i++) if (s.episodes[i].id === cur.id) return i; return -1; }
    function nextIndex(i) { var j = i + 1; while (j < s.episodes.length && !s.episodes[j].embeddable) j++; return j; }
    function firstIndex() { for (var i = 0; i < s.episodes.length; i++) if (s.episodes[i].embeddable) return i; return -1; }
    function renderAp() {
      var i = epIndex();
      if (cur.type !== 'video' || i < 0 || s.episodes.length < 2) { apBar.replaceChildren(); apBar.style.display = 'none'; return; }
      apBar.style.display = '';
      var on = apOn();
      var kids = [
        el('button', { class: 'eg-btn eg-ap-toggle' + (on ? ' on' : ''), role: 'switch', 'aria-checked': String(on), title: 'تشغيل الحلقة التالية تلقائيا عند انتهاء الحالية',
          text: 'التشغيل التلقائي: ' + (on ? 'مفعّل' : 'متوقف'),
          onclick: function () { apSave(!apOn()); if (!apOn()) { clearTimeout(ap.timer); ap.msg = ''; ap.restart = false; ap.retry = null; } renderAp(); } }),
        el('span', { class: 'eg-ap-now', text: 'الحلقة ' + (i + 1) + ' من ' + s.episodes.length + (on && !ap.msg ? ' · ستُشغَّل الحلقة التالية تلقائيا' : '') })
      ];
      if (ap.msg) kids.push(el('span', { class: 'eg-ap-msg', role: 'status', text: ap.msg }));
      if (ap.restart) kids.push(el('button', { class: 'eg-btn', text: 'إعادة التشغيل من الحلقة الأولى', onclick: function () { var k = firstIndex(); if (k >= 0) play('video', s.episodes[k].id, true); } }));
      if (ap.retry) kids.push(el('button', { class: 'eg-btn', text: 'تشغيل الحلقة التالية الآن', onclick: function () { var r = ap.retry; ap.retry = null; if (r) play('video', r.id, r.embeddable); } }));
      apBar.replaceChildren.apply(apBar, kids);
    }
    function markCurrent() {
      Array.prototype.forEach.call(epsBox.children, function (c) {
        var on = c.getAttribute('data-id') === cur.id; c.setAttribute('aria-current', String(on));
        if (on && c.scrollIntoView) try { c.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {}
      });
    }
    function advance() {
      var i = epIndex(), j = nextIndex(i);
      if (j >= s.episodes.length) { ap.msg = 'انتهت قائمة التشغيل. لن تُعاد تلقائيا.'; ap.restart = true; renderAp(); return; }
      var e = s.episodes[j], f = player.querySelector('iframe');
      cur = { type: 'video', id: e.id }; ap.saw = false; ap.msg = ''; ap.restart = false; ap.retry = null;
      markCurrent(); renderActions(); renderAp();
      try { f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'loadVideoById', args: [e.id] }), '*'); }
      catch (err) { ap.msg = 'تعذّر تشغيل الحلقة التالية تلقائيا.'; ap.retry = e; renderAp(); return; }
      clearTimeout(ap.timer);
      ap.timer = setTimeout(function () { if (!ap.saw && cur.id === e.id) { ap.msg = 'الحلقة التالية لم تبدأ بعد. لم تتم محاولة أخرى تلقائيا.'; ap.retry = e; renderAp(); } }, 15000);
    }

    function fallback(msg, href) {
      player.replaceChildren(el('div', { class: 'eg-fallback' }, [el('p', { text: msg }),
        href ? el('a', { class: 'eg-btn yt', href: href, target: '_blank', rel: 'noopener noreferrer', text: 'افتح على يوتيوب' }) : null]));
    }
    function play(type, vid, emb) {
      cur = { type: type, id: vid };
      clearTimeout(ap.timer); ap.saw = false; ap.msg = ''; ap.restart = false; ap.retry = null;
      markCurrent();
      renderActions(); renderAp();
      if (emb === false) { fallback('صاحب القناة لا يسمح بتشغيل هذا المقطع داخل المواقع. يمكنك مشاهدته على يوتيوب.', ytWatch(vid)); return; }
      var f = el('iframe', { src: 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(vid) + '?autoplay=1&rel=0&playsinline=1&enablejsapi=1',
        title: s.name, allow: 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen', allowfullscreen: '', referrerpolicy: 'strict-origin-when-cross-origin' });
      f.addEventListener('load', function () { try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1 }), '*'); } catch (e) {} });
      player.replaceChildren(f);
    }
    function onMsg(ev) {
      if (!modal || ev.origin.indexOf('youtube') === -1) return;
      var pf = player.querySelector('iframe'); if (pf && ev.source && ev.source !== pf.contentWindow) return;
      var d = ev.data; try { if (typeof d === 'string') d = JSON.parse(d); } catch (e) { return; }
      if (d && d.event === 'onStateChange' || (d && d.event === 'infoDelivery' && d.info && typeof d.info.playerState === 'number')) {
        var st = d.event === 'onStateChange' ? d.info : d.info.playerState;
        if (st === 1) { ap.saw = true; clearTimeout(ap.timer); if (ap.msg || ap.retry) { ap.msg = ''; ap.retry = null; renderAp(); } }
        else if (st === 0 && ap.saw && cur.type === 'video' && apOn()) { ap.saw = false; advance(); }
        else if (st === 0) ap.saw = false;
        return;
      }
      if (d && d.event === 'onError') { clearTimeout(ap.timer); ap.saw = false; if (ap.msg === '' && epIndex() > 0 && apOn()) { var ni = nextIndex(epIndex()); ap.retry = ni < s.episodes.length ? s.episodes[ni] : null; } renderAp(); }
      if (d && d.event === 'onError') fallback('تعذّر تشغيل هذا المقطع داخل الموقع (محذوف أو غير متاح للتضمين). يمكنك فتحه على يوتيوب.', cur.id ? ytWatch(cur.id) : s.youtube.url);
    }
    window.addEventListener('message', onMsg);
    function renderActions() {
      actions.replaceChildren.apply(actions, [
        el('a', { class: 'eg-btn yt', href: cur.id ? ytWatch(cur.id) : s.youtube.url, target: '_blank', rel: 'noopener noreferrer', text: 'شاهد على يوتيوب' }),
        el('button', { class: 'eg-btn', text: 'ملء الشاشة', onclick: function () { var f = player.querySelector('iframe'); if (f && f.requestFullscreen) f.requestFullscreen(); } }),
        live ? el('button', { class: 'eg-btn', text: 'البث المباشر', onclick: function () { play('live', live.videoId, true); } }) : null,
        s.playlist ? el('a', { class: 'eg-btn', href: s.playlist.url, target: '_blank', rel: 'noopener noreferrer', text: 'قائمة التشغيل' }) : null,
        el('a', { class: 'eg-btn', href: s.youtube.url, target: '_blank', rel: 'noopener noreferrer', text: 'القناة الرسمية' })].filter(Boolean));
    }
    s.episodes.forEach(function (e) {
      epsBox.appendChild(el('button', { class: 'eg-ep', 'data-id': e.id, onclick: function () { play('video', e.id, e.embeddable); } }, [
        el('img', { src: thumb(e.id), alt: '', loading: 'lazy' }),
        el('span', { text: e.title }, [el('small', { text: (e.published ? ago(e.published) : (e.age || '')) + (e.views ? ' · ' + nf.format(e.views) + ' مشاهدة' : '') + (e.embeddable ? '' : ' · غير قابل للتضمين') })])]));
    });
    var box = el('div', { class: 'eg-box', role: 'dialog', 'aria-modal': 'true', 'aria-label': s.name }, [
      el('div', { class: 'eg-mh' }, [el('h3', { text: s.name + (s.host ? ' · ' + s.host : '') + (tv && s.kind !== 'channel' ? ' · ' + tv.name : '') }),
        el('div', null, [el('button', { class: 'eg-btn', onclick: function () { closeModal(); }, text: 'رجوع' })])]),
      player, apBar, actions,
      s.hostNote ? el('p', { class: 'eg-sub', text: s.hostNote }) : null,
      staleNote(s),
      !s.live && s.kind === 'channel' ? el('p', { class: 'eg-sub', text: 'لا يوجد بث مباشر رسمي لهذه القناة على يوتيوب الآن. هذه آخر مقاطعها.' }) : null,
      s.episodes.length ? el('h3', { class: 'eg-h3', text: s.playlist ? 'الحلقات (قائمة التشغيل الرسمية)' : 'أحدث المقاطع من القناة' }) : el('div', { class: 'eg-empty', text: 'لا توجد مقاطع متاحة حاليا. افتح القناة على يوتيوب.' }),
      epsBox]);
    modal = el('div', { class: 'eg-modal' }, [box]);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    var origRemove = modal.remove.bind(modal);
    modal.remove = function () { window.removeEventListener('message', onMsg); origRemove(); };
    root.appendChild(modal); document.body.style.overflow = 'hidden';
    if (!noPush) history.pushState({ egtv: id }, '', '#show=' + id);
    var first = videoId ? s.episodes.filter(function (e) { return e.id === videoId; })[0] : null;
    if (first) play('video', first.id, first.embeddable);
    else if (live) play('live', live.videoId, true);
    else {
      var ok = s.episodes.filter(function (e) { return e.embeddable; })[0];
      if (ok) play('video', ok.id, true);
      else if (s.episodes[0]) play('video', s.episodes[0].id, false);
      else { renderActions(); fallback('لا يوجد مقطع متاح للتشغيل الآن.', s.youtube.url); }
    }
    box.querySelector('button').focus();
  }

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal) closeModal(); });
  window.addEventListener('popstate', function () { if (modal) closeModal(true); });
  load();
})();
