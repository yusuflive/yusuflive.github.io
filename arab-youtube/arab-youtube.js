/* YouTube العربي | ARAB YOUTUBE: مكتبة قنوات يوتيوب العربية.
   ملف بيانات مركزي واحد (data.json) يمكن لأي موقع آخر قراءته. لا مفاتيح ولا أسرار هنا. */
(function () {
  'use strict';
  var root = document.getElementById('ayt');
  if (!root) return;
  var SRC = root.getAttribute('data-src') || 'data.json';
  var FIXED = root.getAttribute('data-channel') || '';
  var CACHE_KEY = 'ayt:data:v1', FAV_KEY = 'ayt:fav', PAGE = 48;
  var S = { d: null, cc: 'all', cat: 'all', q: '', sort: 'subs', shown: PAGE, by: {} };
  var modal = null, lastFocus = null;

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === 'text') n.textContent = v;
      else if (k === 'class') n.className = v;
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    }
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function norm(s) {
    return (s || '').toString().normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').toLowerCase().trim();
  }
  var nf = (function () { try { return new Intl.NumberFormat('ar-EG', { notation: 'compact', maximumFractionDigits: 1 }); } catch (e) { return { format: String }; } })();
  function subsText(c) { return c.subs ? nf.format(c.subs) + ' مشترك' : 'عدد المشتركين غير معلن'; }
  function ago(iso) {
    var d = (Date.now() - new Date(iso).getTime()) / 864e5;
    if (d < 1) return 'اليوم'; if (d < 2) return 'أمس';
    if (d < 30) return 'منذ ' + Math.floor(d) + ' يوم';
    if (d < 365) return 'منذ ' + Math.floor(d / 30) + ' شهر';
    return 'منذ ' + Math.floor(d / 365) + ' سنة';
  }
  function avatar(u) { return u ? u.replace(/=s\d+-c/, '=s176-c') : ''; }
  function thumb(id) { return 'https://i.ytimg.com/vi/' + encodeURIComponent(id) + '/mqdefault.jpg'; }
  function ytWatch(id) { return 'https://www.youtube.com/watch?v=' + encodeURIComponent(id); }
  function fl(cn) { return cn ? el('img', { class: 'ay-fl', src: 'https://flagcdn.com/w40/' + cn.id.toLowerCase() + '.png', alt: '', width: 20, height: 15, loading: 'lazy' }) : null; }
  function chUrl(c) { return 'https://www.youtube.com/channel/' + c.id; }

  /* المفضلة */
  function favs() { try { return JSON.parse(localStorage.getItem(FAV_KEY) || '[]'); } catch (e) { return []; } }
  function isFav(id) { return favs().indexOf(id) !== -1; }
  function toggleFav(id) {
    var f = favs(), i = f.indexOf(id);
    if (i === -1) f.push(id); else f.splice(i, 1);
    try { localStorage.setItem(FAV_KEY, JSON.stringify(f)); } catch (e) {}
    return i === -1;
  }

  /* التوجيه عبر الهاش */
  function route() {
    destroyCtl();
    var h = location.hash.replace(/^#\/?/, '');
    var p = h.split('/');
    if (FIXED && !p[0]) { p = ['ch', FIXED]; }
    if (p[0] === 'ch' && S.by[p[1]]) return channelPage(S.by[p[1]]);
    if (p[0] === 'fav') { S.view = 'fav'; }
    else if (p[0] === 'c' && p[1]) { S.view = 'list'; S.cc = p[1]; S.cat = 'all'; S.q = ''; }
    else if (p[0] === 'k' && p[1]) { S.view = 'list'; S.cat = p[1]; S.cc = 'all'; S.q = ''; }
    else { S.view = 'home'; }
    S.shown = PAGE;
    home();
    window.scrollTo(0, 0);
  }
  function go(h) { if (location.hash === h) route(); else location.hash = h; }

  function load() {
    root.replaceChildren(el('div', { class: 'ay-msg', text: 'جارٍ تحميل المكتبة…' }));
    fetch(SRC, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { try { localStorage.setItem(CACHE_KEY, JSON.stringify(d)); } catch (e) {} start(d, false); })
      .catch(function () {
        var c = null; try { c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); } catch (e) {}
        if (c) start(c, true);
        else root.replaceChildren(el('div', { class: 'ay-msg' }, [el('p', { text: 'تعذّر تحميل بيانات المكتبة الآن. جرّب مرة أخرى بعد قليل.' }), el('button', { class: 'ay-btn', onclick: load, text: 'إعادة المحاولة' })]));
      });
  }
  function start(d, stale) {
    S.d = d; S.stale = stale; S.by = {}; S.cn = {}; S.ck = {};
    d.channels.forEach(function (c) { S.by[c.id] = c; c._h = norm([c.n, c.h, c.d].join(' ')); });
    d.countries.forEach(function (c) { S.cn[c.id] = c; });
    d.categories.forEach(function (c) { S.ck[c.id] = c; });
    window.addEventListener('hashchange', route);
    route();
  }

  /* ---------- الصفحة الرئيسية والقوائم ---------- */
  function match(c) {
    if (S.view === 'fav') return isFav(c.id);
    if (S.cc !== 'all' && c.cc !== S.cc) return false;
    if (S.cat !== 'all' && c.cat !== S.cat) return false;
    if (!S.q) return true;
    return S.q.split(/\s+/).every(function (w) { return c._h.indexOf(w) !== -1; });
  }
  function sorted(list) {
    var a = list.slice();
    if (S.sort === 'recent') a.sort(function (x, y) { return x.last < y.last ? 1 : -1; });
    else if (S.sort === 'trend') a.sort(function (x, y) { return y.rv - x.rv; });
    else a.sort(function (x, y) { return y.subs - x.subs; });
    return a;
  }
  function card(c) {
    var cn = S.cn[c.cc], k = S.ck[c.cat];
    var av = c.av ? el('img', { class: 'ay-av', src: avatar(c.av), alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }) : el('div', { class: 'ay-av', text: c.n.charAt(0) });
    var fav = el('button', { class: 'ay-fav', 'aria-pressed': String(isFav(c.id)), 'aria-label': 'إضافة ' + c.n + ' إلى المفضلة', title: 'المفضلة', text: isFav(c.id) ? '★' : '☆',
      onclick: function (e) { e.stopPropagation(); var on = toggleFav(c.id); fav.setAttribute('aria-pressed', String(on)); fav.textContent = on ? '★' : '☆'; if (S.view === 'fav' && !on) home(); } });
    return el('article', { class: 'ay-card' }, [fav,
      el('a', { class: 'ay-cardlink', href: '#/ch/' + c.id, 'aria-label': c.n }, [av,
        el('b', { text: c.n }),
        el('span', { class: 'ay-meta' }, [fl(cn), cn ? ' ' + cn.ar : '']),
        el('span', { class: 'ay-tag', text: k ? k.label : '' }),
        el('span', { class: 'ay-subs', text: subsText(c) })]),
      el('div', { class: 'ay-cardbtns' }, [
        el('a', { class: 'ay-btn sm', href: chUrl(c), target: '_blank', rel: 'noopener', text: 'زيارة القناة' }),
        el('a', { class: 'ay-btn sm', href: '#/ch/' + c.id, text: 'أحدث الفيديوهات' })])]);
  }
  function strip(title, list, sub) {
    if (!list.length) return null;
    var s = el('div', { class: 'ay-strip' });
    list.forEach(function (c) {
      var av = c.av ? el('img', { src: avatar(c.av), alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }) : el('i', { text: c.n.charAt(0) });
      s.appendChild(el('a', { class: 'ay-mini', href: '#/ch/' + c.id }, [av, el('b', { text: c.n }), el('small', null, [fl(S.cn[c.cc]), ' ' + (sub ? sub(c) : subsText(c))])]));
    });
    return el('section', null, [el('h3', { class: 'ay-h3', text: title }), s]);
  }
  function home() {
    var d = S.d, v = S.view;
    var kids = [];
    var title = 'YouTube العربي | ARAB YOUTUBE', titleFlag = null;
    var sub = 'مكتبة لأشهر قنوات يوتيوب العربية، مرتبة حسب الدولة والمجال. القنوات الموثقة بعلامة يوتيوب والنشطة مؤخرا فقط.';
    if (v === 'fav') { title = 'قنواتي المفضلة'; sub = 'تُحفظ المفضلة على هذا الجهاز فقط.'; }
    else if (S.cc !== 'all' && S.cn[S.cc]) { title = 'قنوات ' + S.cn[S.cc].ar; titleFlag = fl(S.cn[S.cc]); sub = S.cn[S.cc].count + ' قناة في المكتبة حاليا.'; }
    else if (S.cat !== 'all' && S.ck[S.cat]) { title = S.ck[S.cat].label; sub = 'أشهر القنوات في هذا المجال عبر الدول العربية.'; }
    kids.push(el('div', { class: 'ay-head' }, [el('div', null, [el('h2', null, [titleFlag, titleFlag ? ' ' + title : title]), el('p', { class: 'ay-sub', text: sub })]),
      el('div', { class: 'ay-nav' }, [
        el('a', { class: 'ay-btn sm', href: '#/', text: 'الرئيسية' }),
        el('a', { class: 'ay-btn sm', href: '#/fav', text: '★ المفضلة (' + favs().length + ')' })])]));

    var input = el('input', { class: 'ay-search', type: 'search', placeholder: 'ابحث عن قناة أو صانع محتوى', 'aria-label': 'بحث', value: S.q });
    input.addEventListener('input', function () { S.q = norm(input.value); S.shown = PAGE; drawGrid(); });
    var sel = el('select', { class: 'ay-sel', 'aria-label': 'الترتيب', onchange: function () { S.sort = sel.value; S.shown = PAGE; drawGrid(); } },
      [['subs', 'الأكثر متابعة'], ['trend', 'الأكثر مشاهدة مؤخرا'], ['recent', 'الأحدث نشرا']].map(function (o) { var op = el('option', { value: o[0], text: o[1] }); if (S.sort === o[0]) op.selected = true; return op; }));
    kids.push(el('div', { class: 'ay-tools' }, [input, sel]));

    /* الدول */
    var flags = el('div', { class: 'ay-flags', role: 'group', 'aria-label': 'الدول' }, [chip('الكل', S.cc === 'all' && v !== 'fav', function () { go('#/'); })]
      .concat(d.countries.map(function (c) { return chip(c.ar + ' (' + c.count + ')', S.cc === c.id, function () { go('#/c/' + c.id); }, fl(c)); })));
    kids.push(el('h3', { class: 'ay-h3', text: 'الدول' }), flags);
    var cats = el('div', { class: 'ay-flags', role: 'group', 'aria-label': 'المجالات' }, [chip('كل المجالات', S.cat === 'all', function () { S.cat = 'all'; S.shown = PAGE; if (S.cc !== 'all') go('#/c/' + S.cc); else go('#/'); })]
      .concat(d.categories.filter(function (k) { return d.channels.some(function (c) { return c.cat === k.id; }); }).map(function (k) {
        return chip(k.label, S.cat === k.id, function () { S.cat = k.id; S.shown = PAGE; drawChips(); drawGrid(); history.replaceState(null, '', S.cc === 'all' ? '#/k/' + k.id : '#/c/' + S.cc); });
      })));
    kids.push(el('h3', { class: 'ay-h3', text: 'المجالات' }), cats);

    if (v === 'home' && !S.q) {
      var all = d.channels;
      kids.push(strip('الأكثر متابعة', all.slice(0, 14)));
      kids.push(strip('قنوات رائجة هذا الأسبوع', all.filter(function (c) { return c.rv > 0; }).sort(function (a, b) { return b.rv - a.rv; }).slice(0, 14), function (c) { return nf.format(c.rv) + ' مشاهدة في 3 أسابيع'; }));
      kids.push(strip('قنوات جديدة ومميزة', all.filter(function (c) { return c.j && +c.j >= 2021 && c.subs >= 300000; }).slice(0, 14), function (c) { return 'منذ ' + c.j + ' · ' + subsText(c); }));
      var seed = Math.floor(Date.now() / 864e5), pick = [];
      all.filter(function (c) { return c.subs >= 200000; }).forEach(function (c, i) { if ((i * 7 + seed) % 13 === 0) pick.push(c); });
      kids.push(strip('قنوات مقترحة اليوم', pick.slice(0, 14)));
    }
    kids.push(el('h3', { class: 'ay-h3', id: 'ay-count', 'aria-live': 'polite' }));
    kids.push(el('div', { class: 'ay-grid', id: 'ay-grid' }));
    kids.push(el('div', { class: 'ay-more', id: 'ay-more' }));
    var when = d.generatedAt ? new Date(d.generatedAt).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' }) : '';
    kids.push(el('p', { class: 'ay-note', text: 'الدولة هي الدولة المعلنة على صفحة القناة في يوتيوب، وحين لا تكون معلنة نعتمد اسم القناة ووصفها وننبه إلى ذلك في صفحة القناة. أعداد المشتركين تقريبية كما تعرضها يوتيوب. المقاطع مضمنة من يوتيوب وحقوقها لأصحابها. آخر تحديث للبيانات: ' + when + (S.stale ? ' (نسخة محفوظة، تعذّر الاتصال)' : '') + '.' }));
    root.replaceChildren.apply(root, kids.filter(Boolean));
    drawGrid();
  }
  function chip(t, on, fn, flag) { return el('button', { class: 'ay-chip', 'aria-pressed': String(!!on), onclick: fn }, [flag || null, (flag ? ' ' : '') + t]); }
  function drawChips() {
    var groups = root.querySelectorAll('.ay-flags');
    if (groups[1]) Array.prototype.forEach.call(groups[1].children, function (b, i) {
      var k = i === 0 ? 'all' : S.d.categories.filter(function (k) { return S.d.channels.some(function (c) { return c.cat === k.id; }); })[i - 1].id;
      b.setAttribute('aria-pressed', String(S.cat === k));
    });
  }
  function drawGrid() {
    var grid = document.getElementById('ay-grid'); if (!grid) return;
    var list = sorted(S.d.channels.filter(match));
    grid.replaceChildren();
    document.getElementById('ay-count').textContent = list.length + ' قناة';
    var more = document.getElementById('ay-more'); more.replaceChildren();
    if (!list.length) { grid.appendChild(el('div', { class: 'ay-empty', text: S.view === 'fav' ? 'لم تضف قنوات إلى المفضلة بعد. اضغط ☆ على أي بطاقة.' : (S.view === 'list' && S.cc !== 'all' && S.cn[S.cc] && !S.cn[S.cc].count && !S.q ? 'لم نوثق بعد قنوات لهذا البلد. نضيف فقط ما نتحقق منه من يوتيوب.' : 'لا توجد قنوات مطابقة. جرّب كلمة أخرى أو دولة أو مجالا آخر.') })); return; }
    list.slice(0, S.shown).forEach(function (c) { grid.appendChild(card(c)); });
    if (list.length > S.shown) more.appendChild(el('button', { class: 'ay-btn', text: 'عرض المزيد (' + (list.length - S.shown) + ')', onclick: function () { S.shown += PAGE; drawGrid(); } }));
  }

  /* ---------- صفحة القناة ---------- */
  function channelPage(c) {
    destroyCtl();
    var P = makeCtl(c); ctl = P;
    var cn = S.cn[c.cc], k = S.ck[c.cat];
    document.title = c.n + ' | YouTube العربي | يوسف لايف';
    var player = el('div', { class: 'ay-player', id: 'ay-player', hidden: true });
    var apBar = el('div', { class: 'ay-ap', id: 'ay-ap', hidden: true, 'aria-live': 'polite' });
    var nowp = el('p', { class: 'ay-now', id: 'ay-now', 'aria-live': 'polite' });
    var fav = el('button', { class: 'ay-btn', 'aria-pressed': String(isFav(c.id)), text: isFav(c.id) ? '★ في المفضلة' : '☆ إضافة للمفضلة',
      onclick: function () { var on = toggleFav(c.id); fav.setAttribute('aria-pressed', String(on)); fav.textContent = on ? '★ في المفضلة' : '☆ إضافة للمفضلة'; } });
    var av = c.av ? el('img', { class: 'ay-av big', src: avatar(c.av), alt: '', referrerpolicy: 'no-referrer' }) : el('div', { class: 'ay-av big', text: c.n.charAt(0) });
    var vids = el('div', { class: 'ay-vids' });
    c.vid.forEach(function (v) {
      vids.appendChild(el('button', { class: 'ay-vid', 'data-id': v.id, 'aria-current': 'false', onclick: function () { P.pick(v); } }, [
        el('img', { src: thumb(v.id), alt: '', loading: 'lazy' }),
        el('span', null, [v.t, el('small', { text: ago(v.p) + (v.v ? ' · ' + nf.format(v.v) + ' مشاهدة' : '') + (v.e === false ? ' · التضمين غير متاح' : '') })])]));
    });
    var pls = c.pl && c.pl.length ? el('div', null, [el('h3', { class: 'ay-h3', text: 'قوائم التشغيل' }),
      el('div', { class: 'ay-pls' }, c.pl.map(function (p) {
        return el('div', { class: 'ay-pl' }, [el('span', { text: p.title }),
          el('button', { class: 'ay-btn sm', text: 'تشغيل هنا', onclick: function () { P.playPl(p); } }),
          el('a', { class: 'ay-btn sm', href: 'https://www.youtube.com/playlist?list=' + encodeURIComponent(p.id), target: '_blank', rel: 'noopener', text: 'فتح في يوتيوب' })]);
      }))]) : null;
    var basis = c.cb === 'y' ? 'الدولة معلنة على صفحة القناة في يوتيوب.' : 'الدولة غير معلنة على يوتيوب وقد حددناها من اسم القناة ووصفها.';
    var related = S.d.channels.filter(function (x) { return x.id !== c.id && x.cc === c.cc && x.cat === c.cat; }).slice(0, 10);
    var kids = [
      el('div', { class: 'ay-nav' }, [el('a', { class: 'ay-btn sm', href: FIXED ? '../#/' : '#/', text: '← كل القنوات' }), cn ? el('a', { class: 'ay-btn sm', href: (FIXED ? '../' : '') + '#/c/' + c.cc }, [fl(cn), ' ' + cn.ar]) : null]),
      el('div', { class: 'ay-chhead' }, [av, el('div', { class: 'grow' }, [
        el('h2', { text: c.n }),
        el('p', { class: 'ay-sub' }, [fl(cn), (cn ? ' ' + cn.ar + ' · ' : '') + (k ? k.label : '') + ' · ' + subsText(c)]),
        c.ver ? el('p', { class: 'ay-ver', text: '✓ قناة موثقة على يوتيوب' }) : null,
        c.d ? el('p', { class: 'ay-desc', text: c.d }) : null]) ]),
      el('div', { class: 'ay-actions' }, [
        el('a', { class: 'ay-btn yt', href: chUrl(c), target: '_blank', rel: 'noopener', text: 'زيارة القناة' }),
        el('a', { class: 'ay-btn', href: chUrl(c) + '/videos', target: '_blank', rel: 'noopener', text: 'أحدث الفيديوهات على يوتيوب' }), fav,
        el('button', { class: 'ay-btn', text: 'نسخ الرابط', onclick: function (e) { var u = location.href; if (navigator.clipboard) navigator.clipboard.writeText(u); e.target.textContent = 'تم النسخ'; } })]),
      player, apBar, nowp,
      el('h3', { class: 'ay-h3', text: 'أحدث الفيديوهات' }), vids, pls,
      related.length ? strip('قنوات مشابهة في نفس الدولة والمجال', related) : null,
      el('p', { class: 'ay-note', text: basis + ' آخر فيديو منشور: ' + ago(c.last) + '. إن لم يعمل التضمين لفيديو معين فافتحه في يوتيوب بالزر الظاهر تحت المشغّل.' })];
    root.replaceChildren.apply(root, kids.filter(Boolean));
    window.scrollTo(0, 0);
  }
  /* ---------- المشغّل والتشغيل التلقائي (عبر وحدة YLAP المركزية المشتركة) ---------- */
  var ctl = null; /* وحدة مشغّل صفحة القناة الحالية */
  function destroyCtl() { if (ctl) { ctl.destroy(); ctl = null; } }

  function makeCtl(c) {
    var MAXTRY = 3, MAXSKIP = 2;
    var o = { ctx: null /* 'videos' | 'playlist' */, cur: null, frame: null, frameKind: null, sess: null,
      tries: 0, skips: 0, fail: null, msg: '', restart: false, offlineWait: false, plGuard: false, dead: false };
    var list = (c.vid || []).slice();

    function bar() { return document.getElementById('ay-ap'); }
    function playerBox() { return document.getElementById('ay-player'); }
    function idx() { for (var i = 0; i < list.length; i++) if (list[i].id === o.cur) return i; return -1; }
    function nextIdx(i) { var j = i + 1; while (j < list.length && list[j].e === false) j++; return j; }
    function firstIdx() { for (var i = 0; i < list.length; i++) if (list[i].e !== false) return i; return -1; }
    function markCurrent() {
      Array.prototype.forEach.call(document.querySelectorAll('.ay-vid'), function (b) {
        var on = b.getAttribute('data-id') === o.cur;
        b.setAttribute('aria-current', String(on));
        if (on && b.scrollIntoView) try { b.scrollIntoView({ block: 'nearest' }); } catch (e) {}
      });
    }
    function setNow(title, href) {
      var n = document.getElementById('ay-now'); if (!n) return;
      n.replaceChildren(document.createTextNode(title + ' '), el('a', { class: 'ay-btn sm', href: href, target: '_blank', rel: 'noopener', text: 'فتح في تطبيق يوتيوب' }));
    }
    function showPlayer() {
      var p = playerBox(); if (!p) return;
      if (p.hidden) { p.hidden = false; try { p.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {} }
    }
    function renderBar() {
      var b = bar(); if (!b) return;
      if (!o.ctx) { b.hidden = true; b.replaceChildren(); return; }
      b.hidden = false;
      var on = window.YLAP ? YLAP.isOn() : true;
      var kids = [el('button', { class: 'ay-ap-toggle' + (on ? ' on' : ''), role: 'switch', 'aria-checked': String(on),
        title: 'تشغيل الفيديو التالي تلقائيا عند انتهاء الحالي',
        text: 'التشغيل التلقائي: ' + (on ? 'مفعّل' : 'متوقف'),
        onclick: function () {
          if (window.YLAP) YLAP.setOn(!YLAP.isOn());
          if (!YLAP.isOn()) { if (o.sess) o.sess.cancelWatchdog(); o.msg = ''; o.restart = false; o.fail = null; }
          renderBar();
        } })];
      if (o.ctx === 'videos') {
        var i = idx();
        kids.push(el('span', { class: 'ay-ap-now', text: 'الفيديو ' + (i + 1) + ' من ' + list.length + ' في أحدث فيديوهات القناة' + (on && !o.msg ? ' · سيُشغَّل التالي تلقائيا' : '') }));
      } else {
        kids.push(el('span', { class: 'ay-ap-now', text: 'قائمة تشغيل رسمية: ينتقل يوتيوب داخلها بنفسه' + (on ? '' : ' · التشغيل التلقائي متوقف: سنوقف الانتقال داخل القائمة بعد هذا الفيديو') }));
      }
      if (o.msg) kids.push(el('span', { class: 'ay-ap-msg', role: 'status', text: o.msg }));
      if (o.restart) kids.push(el('button', { class: 'ay-btn sm', text: 'إعادة التشغيل من أول القائمة', onclick: function () { var k = firstIdx(); if (k >= 0) playVideo(list[k], false); } }));
      if (o.fail) {
        if (o.tries < MAXTRY) kids.push(el('button', { class: 'ay-btn sm ay-ap-retry', text: 'إعادة المحاولة (' + (MAXTRY - o.tries) + ' متبقية)', onclick: retryFail }));
        var fi = -1; for (var q = 0; q < list.length; q++) if (list[q].id === o.fail.id) fi = q;
        var nj = fi < 0 ? list.length : nextIdx(fi);
        if (nj < list.length) kids.push(el('button', { class: 'ay-btn sm ay-ap-next', text: 'تشغيل التالي الآن', onclick: function () { playVideo(list[nj], false); } }));
      }
      b.replaceChildren.apply(b, kids);
    }
    function failWith(v, msg, offline) {
      if (o.sess) o.sess.cancelWatchdog();
      o.fail = v; o.msg = msg; o.restart = false; o.offlineWait = !!offline; renderBar();
    }
    function retryFail() {
      var v = o.fail; if (!v || o.tries >= MAXTRY) return;
      if (navigator.onLine === false) { failWith(v, 'لا يوجد اتصال بالإنترنت الآن. ستُحاول الصفحة تلقائيا عند عودته.', true); return; }
      o.tries++; o.skips = 0; playVideo(v, true, true);
    }
    function onOnline() { if (!o.dead && o.offlineWait && o.fail && o.tries < MAXTRY) { o.offlineWait = false; retryFail(); } }
    window.addEventListener('online', onOnline);

    function makeFrame(id, autoplay) {
      var f = el('iframe', { src: 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?rel=0&playsinline=1' + (autoplay ? '&autoplay=1' : '') + '&enablejsapi=1',
        title: 'مشغّل يوتيوب', allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin' });
      o.frame = f; o.frameKind = 'video';
      if (o.sess) o.sess.attach(f);
      playerBox().replaceChildren(f);
    }
    /* fromBar: اختيار يدوي أو إعادة من شريط التشغيل التلقائي (يلغي أي انتقال معلّق) */
    function playVideo(v, keepTries, fromRetry) {
      o.ctx = 'videos'; o.cur = v.id; o.plGuard = false;
      if (o.sess) o.sess.cancelWatchdog();
      o.msg = ''; o.restart = false; o.offlineWait = false;
      if (!keepTries && !fromRetry) { o.tries = 0; o.skips = 0; }
      o.fail = null;
      markCurrent(); setNow(v.t, ytWatch(v.id)); renderBar();
      if (v.e === false) {
        o.frame = null; o.frameKind = null;
        playerBox().replaceChildren(el('div', { class: 'ay-fallback' }, [el('p', { text: 'صاحب القناة لا يسمح بتشغيل هذا الفيديو داخل المواقع.' }), el('a', { class: 'ay-btn yt', href: ytWatch(v.id), target: '_blank', rel: 'noopener', text: 'مشاهدته على يوتيوب' })]));
        showPlayer();
        return;
      }
      if (o.frame && o.frameKind === 'video' && o.sess) {
        /* نفس المشغّل: تحميل الفيديو الجديد في الإطار نفسه دون إعادة تحميل أو وميض */
        if (!o.sess.load(v.id, false)) makeFrame(v.id, true);
      } else makeFrame(v.id, true);
      showPlayer();
    }
    function advance() {
      var i = idx(), j = nextIdx(i);
      if (i < 0 || j >= list.length) { o.msg = 'انتهت قائمة أحدث فيديوهات القناة. لن تُعاد تلقائيا.'; o.restart = true; o.fail = null; renderBar(); return; }
      var v = list[j], skipped = j - i - 1;
      o.tries = 0; o.fail = null; o.restart = false;
      if (navigator.onLine === false) { failWith(v, 'انقطع الاتصال بالإنترنت، لم يبدأ الفيديو التالي. ستُحاول الصفحة تلقائيا عند عودته.', true); return; }
      o.cur = v.id;
      o.msg = skipped > 0 ? 'تم تخطي ' + skipped + ' فيديو غير قابل للتضمين (لا يمكن تشغيله داخل الموقع).' : '';
      markCurrent(); setNow(v.t, ytWatch(v.id)); renderBar();
      if (!o.sess || !o.sess.load(v.id, true)) { failWith(v, 'تعذّر تشغيل الفيديو التالي تلقائيا.'); return; }
      o.sess.watchdog(15000, function () { if (o.cur === v.id) failWith(v, 'الفيديو التالي لم يبدأ بعد. قد يكون هناك إعلان قبل الفيديو، أو منع التشغيل التلقائي من المتصفح (اضغط تشغيل على المشغّل)، أو المصدر غير متاح. لم تتم محاولة أخرى تلقائيا.'); });
    }
    function playPl(p) {
      o.ctx = 'playlist'; o.cur = null; o.plGuard = false;
      if (o.sess) o.sess.cancelWatchdog();
      o.msg = ''; o.restart = false; o.offlineWait = false; o.tries = 0; o.skips = 0; o.fail = null;
      markCurrent(); setNow(p.title, 'https://www.youtube.com/playlist?list=' + encodeURIComponent(p.id)); renderBar();
      var f = el('iframe', { src: 'https://www.youtube-nocookie.com/embed/videoseries?list=' + encodeURIComponent(p.id) + '&rel=0&playsinline=1&enablejsapi=1',
        title: 'مشغّل يوتيوب', allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin' });
      o.frame = f; o.frameKind = 'playlist';
      if (o.sess) o.sess.attach(f);
      playerBox().replaceChildren(f);
      showPlayer();
    }

    o.sess = window.YLAP ? YLAP.createSession({
      onPlaying: function () {
        if (o.ctx === 'playlist' && o.plGuard) {
          o.plGuard = false;
          if (!YLAP.isOn()) { o.sess.command('pauseVideo'); o.msg = 'التشغيل التلقائي متوقف: أوقفنا الانتقال التلقائي داخل قائمة التشغيل. اضغط تشغيل للمتابعة يدويا.'; renderBar(); return; }
        }
        o.tries = 0; o.skips = 0; o.fail = null;
        if (o.msg || o.restart) { o.msg = ''; o.restart = false; }
        renderBar();
      },
      onEnded: function () { if (o.ctx === 'videos') advance(); },
      onEndedBlocked: function () { if (o.ctx === 'playlist') o.plGuard = true; },
      shouldAdvance: function () { return o.ctx === 'videos'; },
      onError: function () {
        if (o.ctx !== 'videos') return;
        var v = null; for (var i = 0; i < list.length; i++) if (list[i].id === o.cur) v = list[i];
        if (!v) return;
        /* فيديو محذوف أو غير متاح: تخطَّ تلقائيا للعنصر التالي الصالح ضمن حد أقصى، ثم توقف بأزرار يدوية */
        if (o.skips < MAXSKIP && nextIdx(idx()) < list.length) {
          o.skips++;
          o.msg = 'الفيديو غير متاح (محذوف أو مقيّد)، انتقلنا تلقائيا للتالي.';
          advance();
          return;
        }
        failWith(v, o.tries >= MAXTRY ? 'استُنفدت محاولات الإعادة (' + MAXTRY + '). اختر فيديو آخر يدويا.' : 'تعذّر تشغيل هذا الفيديو (محذوف أو غير متاح للتضمين). لم يتم الانتقال تلقائيا.');
      }
    }) : null;

    return {
      pick: function (v) { playVideo(v, false); },
      playPl: playPl,
      destroy: function () { o.dead = true; window.removeEventListener('online', onOnline); if (o.sess) o.sess.detach(); }
    };
  }

  load();
})();
