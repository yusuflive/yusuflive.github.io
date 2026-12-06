/* Yusuf Live runtime config layer (YLC). Reads window.YL_CFG (generated from the admin panel, no secrets).
   Every field is optional: with an empty config the site behaves exactly as before. */
(function () {
  'use strict';
  var C = window.YL_CFG || {};
  var PREVIEW = /[?&]yl_preview=1/.test(location.search);   // admin preview: same-origin draft config handed over via localStorage
  if (PREVIEW) { try { C = JSON.parse(localStorage.getItem('yl_preview_cfg')) || C; } catch (e) {} window.YL_CFG = C; }
  var F = C.features || {}, P = C.player || {}, H = C.home || {}, S = C.settings || {}, ST = C.stations || {};
  var on = function (k) { return F[k] !== false; };           // feature flags default to ON
  var hidden = ST.hidden || {}, patches = ST.patches || {}, custom = (ST.custom || []).filter(function (x) { return x && x.enabled !== false; });
  var basePath = (document.currentScript && document.currentScript.src || '').replace(/yl-runtime\.js.*$/, '');

  /* ---------- station layer ---------- */
  function patch(s) {
    if (!s) return s;
    var p = patches[s.stationuuid];
    if (!p) return s;
    var o = {}; for (var k in s) o[k] = s[k];
    ['name', 'favicon', 'countrycode', 'country', 'tags', 'language'].forEach(function (k) { if (p[k]) o[k] = p[k]; });
    if (p.url_resolved) { o.url_resolved = p.url_resolved; o.url = p.url_resolved; }
    if (p.sources && p.sources.length) o.__sources = p.sources;
    return o;
  }
  function isHidden(s) { return !!(s && hidden[s.stationuuid]); }
  function customStation(c) {
    var src = (c.sources || []).filter(function (x) { return x && x.url; });
    var prim = src.filter(function (x) { return x.role !== 'backup'; }), back = src.filter(function (x) { return x.role === 'backup'; });
    var ordered = prim.concat(back);
    return { stationuuid: c.id, name: c.name, favicon: c.favicon || '', countrycode: (c.countrycode || '').toUpperCase(), country: c.country || '',
      tags: c.tags || '', language: c.language || '', url: ordered[0] ? ordered[0].url : '', url_resolved: ordered[0] ? ordered[0].url : '',
      __sources: ordered.map(function (x) { return x.url; }), lastcheckok: c.lastTest && c.lastTest.ok === true ? 1 : (c.lastTest && c.lastTest.ok === false ? 0 : undefined),
      votes: 0, homepage: c.homepage || '', codec: c.codec || '', hls: /\.m3u8(\?|$)/i.test(ordered[0] ? ordered[0].url : '') ? 1 : 0, __custom: true, __featured: !!c.featured, __sort: +c.sort || 0 };
  }
  var customList = custom.filter(function (c) { return c.sources && c.sources.length; }).map(customStation);
  var customById = {}; customList.forEach(function (s) { customById[s.stationuuid] = s; });
  function matches(s, p) {
    if (p.countrycode && s.countrycode !== String(p.countrycode).toUpperCase()) return false;
    if (p.tag) { var t = ',' + (s.tags || '').toLowerCase().replace(/\s*,\s*/g, ',') + ','; if (t.indexOf(',' + String(p.tag).toLowerCase() + ',') < 0) return false; }
    if (p.name && (s.name || '').toLowerCase().indexOf(String(p.name).toLowerCase()) < 0) return false;
    if (p.language && (s.language || '').toLowerCase() !== String(p.language).toLowerCase()) return false;
    return true;
  }
  var orderIdx = {}; (ST.order || []).forEach(function (u, i) { orderIdx[u] = i; });
  function wrapSearch(fn) {
    return function (p, o) {
      return fn(p, o).then(function (list) {
        list = list.filter(function (s) { return !isHidden(s); }).map(patch);
        if (!(p.offset > 0) && on('featuredStations') !== false) {
          var extra = customList.filter(function (s) { return matches(s, p); }).filter(function (s) { return !list.some(function (x) { return x.stationuuid === s.stationuuid; }); });
          var feat = extra.concat(list).filter(function (s) { return s.__featured || patches[s.stationuuid] && patches[s.stationuuid].featured; });
          var rest = extra.concat(list).filter(function (s) { return feat.indexOf(s) < 0; });
          var byOrder = function (a, b) { var x = orderIdx[a.stationuuid], y = orderIdx[b.stationuuid]; return (x == null ? 1e6 : x) - (y == null ? 1e6 : y); };
          feat.sort(byOrder); rest.sort(function (a, b) { return byOrder(a, b); }); // stable: unlisted keep their order
          list = feat.concat(rest);
        }
        return list;
      });
    };
  }

  /* ---------- categories ---------- */
  var cats = (C.categories || []).filter(function (c) { return c && c.tag; });
  var catMap = {}; cats.forEach(function (c) { catMap[c.tag] = c; });
  function catList(base) {
    var seen = {}, out = [];
    cats.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); }).forEach(function (c) { if (!seen[c.tag]) { seen[c.tag] = 1; if (!c.hidden) out.push(c.tag); } });
    base.forEach(function (k) { if (!seen[k]) out.push(k); });
    return out;
  }
  function catLabel(tag, lang) { var c = catMap[tag]; return c && (lang === 'ar' ? c.ar : c.en) || null; }

  /* ---------- text overrides ---------- */
  function msg(lang, k) { var m = P.errorMessages || {}; return m[lang + '.' + k] || (S.messages && S.messages[lang + '.' + k]) || null; }

  /* ---------- Egypt shows overlay (egypt-tv/data.json) ---------- */
  function egypt(d) {
    var o = C.shows || {}; if (!d || !d.shows) return d;
    d.shows = d.shows.filter(function (s) { return !(o[s.id] && o[s.id].hidden); }).map(function (s) {
      var p = o[s.id]; if (!p) return s;
      if (p.name) s.name = p.name; if (p.image) s.image = p.image; if (p.host) s.host = p.host; if (p.category) s.category = p.category;
      if (p.description) s.hostNote = p.description; s.__featured = !!p.featured; s.__sort = p.sort; return s;
    });
    var idx = function (s) { var p = o[s.id]; return p && p.sort != null && p.sort !== '' ? +p.sort : 1e6; };
    var feat = function (s) { return s.__featured ? 0 : 1; };
    var orig = d.shows.map(function (s, i) { return [s, i]; });
    orig.sort(function (a, b) { return feat(a[0]) - feat(b[0]) || idx(a[0]) - idx(b[0]) || a[1] - b[1]; });
    d.shows = orig.map(function (x) { return x[0]; });
    return d;
  }

  /* ---------- feature flags + DOM/CSS wiring ---------- */
  var css = [];
  function hide(sel) { css.push(sel + '{display:none!important}'); }
  if (!on('player')) hide('#player');
  if (!on('favorites')) { hide('#pFav'); hide('.ib[data-fav]'); hide('.nav a[data-r="favorites"]'); hide('[data-tvfav]'); }
  if (!on('search')) { hide('#hsearch'); hide('.nav a[data-r="search"]'); }
  if (!on('categories')) hide('.nav a[data-r="categories"]');
  if (!on('tv')) hide('.nav a[data-r="tv"]');
  if (!on('podcasts')) hide('.nav a[data-r="podcasts"]');
  if (!on('arabRadio')) hide('.nav a[data-r="arab"]');
  if (!on('worldRadio')) hide('.nav a[data-r="world"]');
  if (!on('appPromo')) { hide('.nav a[data-r="app"]'); hide('#app-dl'); }
  if (!on('langSwitch')) hide('#langbtn');
  if (!on('egyptShows')) hide('.nav a[href$="egypt-tv/"], .egnav a[href$="egypt-tv/"], .aynav a[href$="egypt-tv/"]');
  if (!on('arabYoutube')) hide('.nav a[href$="arab-youtube/"], .egnav a[href$="arab-youtube/"]');
  if (P.showStationInfo === false) hide('#pName'), hide('#pStatus');
  if (P.showControls && P.showControls.volume === false) hide('.p-vol input');
  var col = H.colors || {};
  var vars = []; [['p', '--p'], ['b', '--b'], ['neon', '--neon'], ['bg', '--bg']].forEach(function (x) { if (/^#[0-9a-f]{3,8}$/i.test(col[x[0]] || '')) vars.push(x[1] + ':' + col[x[0]]); });
  if (vars.length) css.push(':root{' + vars.join(';') + '}');
  if (css.length) { var st = document.createElement('style'); st.id = 'yl-cfg-css'; st.textContent = css.join(''); document.head.appendChild(st); }

  // defaults that only apply until the visitor chooses their own
  try {
    if (P.defaultVolume != null && localStorage.getItem('rw_vol') == null) localStorage.setItem('rw_vol', JSON.stringify(Math.min(1, Math.max(0, +P.defaultVolume))));
    if (P.autoplayDefault != null && localStorage.getItem('ylv:autoplay') == null && localStorage.getItem('egtv:autoplay') == null) localStorage.setItem('ylv:autoplay', P.autoplayDefault ? '1' : '0');
    if (S.defaultLang && localStorage.getItem('rw_lang') == null) localStorage.setItem('rw_lang', JSON.stringify(S.defaultLang));
    if (Array.isArray(S.languages) && S.languages.length === 1) { localStorage.setItem('rw_lang', JSON.stringify(S.languages[0])); css.length || 0; var s2 = document.createElement('style'); s2.textContent = '#langbtn{display:none!important}'; document.head.appendChild(s2); }
  } catch (e) {}

  function dom() {
    var seo = S.seo || {};
    if (seo.description) { var m = document.querySelector('meta[name="description"]'); if (m) m.setAttribute('content', seo.description); var og = document.querySelector('meta[property="og:description"]'); if (og) og.setAttribute('content', seo.description); }
    if (seo.ogImage) { var oi = document.querySelector('meta[property="og:image"]'); if (oi) oi.setAttribute('content', seo.ogImage); }
    if (seo.favicon) { var fi = document.querySelector('link[rel="icon"]'); if (fi) fi.setAttribute('href', seo.favicon); }
    var name = H.logoText || S.siteName;
    if (name) { var lg = document.querySelector('.logo span:last-child'); if (lg && !lg.classList.contains('logo-mark')) lg.textContent = name; }
    if (S.privacyUrl) { var pl = document.querySelector('.ftr a[href="#/privacy"]'); if (pl) pl.setAttribute('href', S.privacyUrl); }
    if (S.contactUrl && /^(https:\/\/|\/|#\/)/.test(S.contactUrl)) { var ft = document.querySelector('.ftr > span:last-of-type'); if (ft && !document.getElementById('yl-contact')) { var ca = document.createElement('a'); ca.id = 'yl-contact'; ca.href = S.contactUrl; ca.textContent = ' · اتصل بنا'; ft.appendChild(ca); } }
    var soc = H.social;
    if (Array.isArray(soc) && soc.length) {
      var box = document.querySelector('.social'); if (box) {
        var lab = box.querySelector('span'); box.innerHTML = ''; if (lab) box.appendChild(lab);
        soc.forEach(function (x) { if (!/^https:\/\//.test(x.url || '')) return; var a = document.createElement('a'); a.href = x.url; a.target = '_blank'; a.rel = 'noopener noreferrer me'; a.textContent = x.name || x.url; box.appendChild(a); });
      }
    }
    if (S.maintenance && S.maintenance.enabled && !PREVIEW) {
      var d = document.createElement('div'); d.id = 'yl-maint'; d.setAttribute('role', 'alert');
      d.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#0b0b1a;color:#fff;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;font:18px/1.7 system-ui';
      d.textContent = S.maintenance.message || 'الموقع تحت الصيانة، نعود قريبًا.'; document.body.appendChild(d);
    }
    if (PREVIEW) { var pb = document.createElement('div'); pb.style.cssText = 'position:fixed;bottom:0;inset-inline:0;z-index:9998;background:#b45309;color:#fff;text-align:center;padding:4px;font:13px system-ui'; pb.textContent = 'معاينة المسودة / Draft preview, not live'; document.body.appendChild(pb); }
    var an = H.announcement;
    if (an && an.enabled && an.text) {
      var b = document.createElement('div'); b.id = 'yl-announce'; b.setAttribute('role', 'status');
      b.style.cssText = 'background:' + (an.level === 'warn' ? '#92400e' : '#4c1d95') + ';color:#fff;text-align:center;padding:8px 14px;font-size:.95rem';
      if (/^https?:\/\//.test(an.link || '')) { var a = document.createElement('a'); a.href = an.link; a.textContent = an.text; a.style.textDecoration = 'underline'; b.appendChild(a); } else b.textContent = an.text;
      document.body.insertBefore(b, document.body.firstChild);
    }
  }
  function homeSections() {
    var app = document.getElementById('app'); if (!app) return;
    var map = { hero: '.hero', location: '#locCard', appPromo: '#app-dl', recent: '#rec', eg: '#egH', sa: '#saH', cats: '#catH', top: '#topH', share: '#shareCard' };
    var sec = H.sections || {}, nodes = {};
    Object.keys(map).forEach(function (k) {
      var el = app.querySelector(map[k]); if (!el) return;
      if (k !== 'hero' && k !== 'location' && k !== 'appPromo' && k !== 'share') el = el.closest('section') || el;
      nodes[k] = el; el.style.display = (sec[k] === false || (k === 'appPromo' && !on('appPromo')) || (k === 'location' && !on('locationCard'))) ? 'none' : '';
    });
    var order = H.order; if (Array.isArray(order) && nodes.hero) {
      var parent = nodes.hero.parentNode, anchor = null;
      order.slice().reverse().forEach(function (k) { var n = nodes[k]; if (n && n.parentNode === parent) { parent.insertBefore(n, anchor || parent.firstChild); anchor = n; } });
    }
    var h1 = app.querySelector('.hero h1'); if (h1 && H.heroTitle && h1.textContent !== H.heroTitle) h1.textContent = H.heroTitle;
    var hp = app.querySelector('.hero > p'); if (hp && H.heroText && hp.textContent !== H.heroText) hp.textContent = H.heroText;
  }
  function boot() {
    if (S.seo && S.seo.title) document.title = S.seo.title; else if (S.siteName && !/^Yusuf Live/.test(S.siteName)) document.title = S.siteName;
    dom();
    var app = document.getElementById('app');
    if (app && typeof MutationObserver !== 'undefined') { var busy = false; new MutationObserver(function () { if (busy) return; busy = true; setTimeout(function () { try { homeSections(); } catch (e) {} busy = false; }, 0); }).observe(app, { childList: true }); homeSections(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  window.YLC = { cfg: C, patch: patch, isHidden: isHidden, wrapSearch: wrapSearch, customById: function (id) { return customById[id] || null; },
    catList: catList, catLabel: catLabel, msg: msg, egypt: egypt, on: on, version: C.version || 0,
    defaultTitle: S.seo && S.seo.title || null };
})();
