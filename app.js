(() => {
'use strict';
/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = {
  get(k, d) { try { const v = localStorage.getItem('rw_' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('rw_' + k, JSON.stringify(v)); } catch {} }
};
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

/* ---------- i18n ---------- */
const T = {
  ar: {
    gate_h: 'ماذا تحب الآن؟', gate_p: 'استمع إلى الراديو أو شاهد التلفزيون المباشر، مجانًا ومن مصادرها الأصلية.', gate_radio: 'الراديو', gate_radio_p: 'محطات من مصر والسعودية والعالم', gate_tv: 'التلفزيون المباشر', gate_tv_p: 'قنوات مفتوحة من مصادرها الأصلية',
    logoAr: 'يوسف لايف', nav_app: '📲 حمّل التطبيق', nav_home: 'الرئيسية', nav_arab: 'الإذاعات العربية', nav_world: 'الإذاعات العالمية', nav_cats: 'التصنيفات', nav_favs: 'المفضلة', nav_search: 'البحث', nav_about: 'حول الموقع', nav_privacy: 'سياسة الخصوصية', nav_disclaimer: 'إخلاء المسؤولية',
    nav_eg: 'إذاعات مصر', nav_sa: 'إذاعات السعودية', nav_tv: 'التلفزيون المباشر', nav_pod: '🎙 بودكاست عربي',
    tv_h: 'التلفزيون المباشر | Live TV', tv_sub: 'شاهد القنوات التلفزيونية المجانية المفتوحة من مصر والسعودية والعالم العربي والعالم، مباشرة من مصادرها الأصلية.',
    tv_pick: 'اختر قناة من القائمة لبدء المشاهدة.', tv_watch: 'مشاهدة', tv_close: 'إيقاف', tv_full: 'ملء الشاشة',
    tv_fail: 'تعذر تشغيل هذه القناة الآن. جرّب إعادة المحاولة أو اختر قناة أخرى.', tv_search_ph: 'ابحث عن قناة بالعربية أو الإنجليزية…',
    tv_pop: 'الأشهر', tv_favs_only: 'المفضلة فقط', tv_mag: 'المغرب العربي', tv_allarab: 'كل الدول العربية', tv_world: 'قنوات عالمية', tv_pick_country: 'اختر الدولة',
    tv_none: 'لا توجد قنوات مطابقة هنا.', tv_src: 'مصدر القنوات: قوائم iptv.org العامة المفتوحة. تُشغَّل روابط البث الأصلية مباشرة من ناشريها، ولا يُعاد بثها أو تخزينها على هذا الموقع. لا يضمن الموقع عمل كل قناة.',
    cat_general: 'عامة', cat_kids: 'أطفال', cat_culture: 'ثقافية', cat_education: 'تعليمية', cat_movies: 'أفلام', cat_documentary: 'وثائقية', cat_series: 'مسلسلات', cat_family: 'عائلية', cat_lifestyle: 'نمط حياة', cat_animation: 'رسوم متحركة', cat_comedy: 'كوميديا', cat_business: 'أعمال', cat_travel: 'سفر', cat_weather: 'طقس', cat_science: 'علوم', cat_shop: 'تسوق', cat_classic: 'كلاسيك', cat_outdoor: 'خارجية', cat_relax: 'استرخاء', cat_legislative: 'برلمانية', cat_cooking: 'طبخ', cat_auto: 'سيارات', cat_faith: 'دينية',
    search_ph: 'ابحث عن إذاعة أو دولة أو لغة أو تصنيف…', hero_h: 'استمع إلى الإذاعات العربية مباشرة – Yusuf Live', hero_p: 'استمع إلى محطاتك المفضلة من مصر والسعودية والعالم، مباشرة عبر الإنترنت.',
    footer_src: 'بيانات المحطات من دليل محطات مجتمعي مفتوح (مجتمعية ومفتوحة). لا يضمن الموقع عمل كل بث.',
    app_h: 'حمّل تطبيق يوسف لايف', app_p: 'استمع إلى إذاعاتك المفضلة من شاشة هاتفك الرئيسية، بنقرة واحدة.', app_and: 'تحميل لأندرويد (APK)', app_and_n: 'الإصدار 2.1 · ملف APK · يتطلب أندرويد 5.0 فأعلى · تشغيل مستمر في الخلفية. لو عندك نسخة قديمة احذفها أولاً ثم ثبّت هذه. بعد التحميل افتح الملف واسمح بالتثبيت من هذا المصدر.', app_ios: 'على آيفون', app_ios1: 'افتح الموقع من متصفح Safari.', app_ios2: 'اضغط زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية».', app_ios3: 'اضغط «إضافة» وستجد أيقونة يوسف لايف على شاشتك.',
    follow: 'تابع يوسف:', play: 'تشغيل', pause: 'إيقاف مؤقت', retry: 'إعادة المحاولة', station_page: 'صفحة الإذاعة', fav_add: 'أضف للمفضلة', fav_rm: 'احذف من المفضلة',
    sec_eg: 'الإذاعات المصرية', sec_sa: 'الإذاعات السعودية', sec_recent: 'استمعت مؤخرًا', sec_fav: 'مفضلتك', sec_cats: 'تصفح حسب التصنيف', sec_top: 'الأكثر تصويتًا عالميًا', view_all: 'عرض الكل ←',
    api_err: 'تعذر تحميل الإذاعات حاليًا. يرجى المحاولة مرة أخرى.', none: 'لا توجد محطات مطابقة.', load_more: 'تحميل المزيد', loading: 'جاري التحميل…',
    insecure: 'غير متاح هنا (بث HTTP)', connecting: 'جاري الاتصال…', buffering: 'جاري التخزين المؤقت…', live: 'يعمل · بث مباشر', stopped: 'متوقف', fail: 'تعذر تشغيل هذه المحطة. جرّب إعادة المحاولة أو اختر محطة أخرى.', fail_mixed: 'تعذر التشغيل: البث يستخدم HTTP غير آمن وتحظره الصفحة الآمنة.', fallback: 'الرابط الأول فشل، جاري تجربة الرابط البديل…',
    country: 'الدولة', language: 'اللغة', type: 'المحتوى', codec: 'الترميز', bitrate: 'معدل البت', votes: 'الأصوات', homepage: 'الموقع الرسمي', status: 'حالة البث', last_check: 'آخر فحص', city: 'المنطقة', open_stream: 'رابط البث المباشر',
    st_ok: 'يعمل (آخر فحص)', st_bad: 'لم يعمل في آخر فحص', st_unk: 'غير مفحوص',
    all_gen: 'عامة', f_all: 'الكل', f_country: 'كل الدول', f_lang: 'اللغة', f_tag: 'التصنيف', f_codec: 'الترميز', f_br: 'أقل معدل بت', f_order: 'الترتيب', o_votes: 'الأكثر تصويتًا', o_name: 'الاسم', o_clicks: 'الأكثر استماعًا', o_bitrate: 'معدل البت', go: 'بحث',
    cat_news: 'أخبار', cat_talk: 'برامج حوارية', cat_music: 'موسيقى', cat_pop: 'بوب', cat_rock: 'روك', cat_classical: 'كلاسيك', cat_jazz: 'جاز', cat_sports: 'رياضة', cat_religious: 'دينية', cat_quran: 'القرآن الكريم', cat_arabic: 'عربية', cat_english: 'إنجليزية', cat_international: 'دولية', cat_youth: 'شبابية', cat_variety: 'منوعات', cat_entertainment: 'ترفيه',
    cities: 'المناطق والمدن', city_note: 'مطابقة بالاسم',
    arab_h: 'الإذاعات العربية', world_h: 'الإذاعات العالمية', cats_h: 'التصنيفات', cats_sub: 'التصنيفات التالية مأخوذة من دليل محطات مجتمعي مفتوح مع عدد المحطات المسجلة في كل منها.', cats_other: 'تصنيفات أخرى شائعة',
    favs_h: 'المفضلة', favs_empty: 'لم تضف أي إذاعة بعد. اضغط ♡ على أي محطة.', recent_h: 'آخر ما استمعت إليه', resume: 'استكمال الاستماع', stations: 'محطة',
    search_h: 'البحث', search_res: 'نتيجة', search_hint: 'اكتب اسم إذاعة أو دولة أو لغة أو نوع موسيقى.', not_found: 'الإذاعة غير موجودة.',
    src_name: 'المصدر: ', sugg_st: 'إذاعة', sugg_tag: 'تصنيف', sugg_c: 'دولة'
  },
  en: {
    gate_h: 'What are you in the mood for?', gate_p: 'Listen to the radio or watch live TV, free, from their original sources.', gate_radio: 'Radio', gate_radio_p: 'Stations from Egypt, Saudi Arabia and the world', gate_tv: 'Live TV', gate_tv_p: 'Open channels from their original sources',
    logoAr: '', nav_app: '📲 Get the app', nav_home: 'Home', nav_arab: 'Arab Radio', nav_world: 'World Radio', nav_cats: 'Categories', nav_favs: 'Favorites', nav_search: 'Search', nav_about: 'About', nav_privacy: 'Privacy Policy', nav_disclaimer: 'Disclaimer',
    nav_eg: 'Egypt Radio', nav_sa: 'Saudi Radio', nav_tv: 'Live TV', nav_pod: '🎙 Podcasts',
    tv_h: 'Live TV', tv_sub: 'Watch free, publicly available TV channels from Egypt, Saudi Arabia, the Arab world and beyond, direct from their original sources.',
    tv_pick: 'Pick a channel from the list to start watching.', tv_watch: 'Watch', tv_close: 'Stop', tv_full: 'Fullscreen',
    tv_fail: 'This channel could not be played right now. Try again or pick another channel.', tv_search_ph: 'Search channels in Arabic or English…',
    tv_pop: 'Popular', tv_favs_only: 'Favorites only', tv_mag: 'Maghreb', tv_allarab: 'All Arab countries', tv_world: 'World channels', tv_pick_country: 'Pick a country',
    tv_none: 'No matching channels here.', tv_src: 'Channel source: iptv-org open public playlists. Streams play directly from their original publishers; nothing is restreamed or stored by this site. Availability of each channel is not guaranteed.',
    cat_general: 'General', cat_kids: 'Kids', cat_culture: 'Culture', cat_education: 'Education', cat_movies: 'Movies', cat_documentary: 'Documentary', cat_series: 'Series', cat_family: 'Family', cat_lifestyle: 'Lifestyle', cat_animation: 'Animation', cat_comedy: 'Comedy', cat_business: 'Business', cat_travel: 'Travel', cat_weather: 'Weather', cat_science: 'Science', cat_shop: 'Shopping', cat_classic: 'Classic', cat_outdoor: 'Outdoor', cat_relax: 'Relax', cat_legislative: 'Legislative', cat_cooking: 'Cooking', cat_auto: 'Auto', cat_faith: 'Faith',
    search_ph: 'Search station, country, language or genre…', hero_h: 'All the world\u2019s radio... in one place', hero_p: 'Listen live to your favorite stations from Egypt, Saudi Arabia and around the world.',
    footer_src: 'Station data from an open community station directory (open, community-maintained). Streams are not guaranteed to work.',
    app_h: 'Get the Yusuf Live app', app_p: 'Listen to your favorite stations from your home screen, one tap away.', app_and: 'Download for Android (APK)', app_and_n: 'Version 2.1 · APK file · Android 5.0 or later · keeps playing in the background. If you have the old version, uninstall it first, then install this one. After downloading, open the file and allow installing from this source.', app_ios: 'On iPhone', app_ios1: 'Open this site in Safari.', app_ios2: 'Tap the Share button, then "Add to Home Screen".', app_ios3: 'Tap "Add" and the Yusuf Live icon appears on your home screen.',
    follow: 'Follow Yusuf:', play: 'Play', pause: 'Pause', retry: 'Retry', station_page: 'Station page', fav_add: 'Add to favorites', fav_rm: 'Remove from favorites',
    sec_eg: 'Egyptian Radio', sec_sa: 'Saudi Radio', sec_recent: 'Recently played', sec_fav: 'Your favorites', sec_cats: 'Browse by category', sec_top: 'Top voted worldwide', view_all: 'View all →',
    api_err: 'Could not load stations right now. Please try again.', none: 'No matching stations.', load_more: 'Load more', loading: 'Loading…',
    insecure: 'Unavailable here (HTTP stream)', connecting: 'Connecting…', buffering: 'Buffering…', live: 'Playing · live', stopped: 'Stopped', fail: 'This station could not be played. Try Retry or pick another one.', fail_mixed: 'Cannot play: the stream is insecure HTTP and blocked by this secure page.', fallback: 'First link failed, trying the fallback link…',
    country: 'Country', language: 'Language', type: 'Content', codec: 'Codec', bitrate: 'Bitrate', votes: 'Votes', homepage: 'Website', status: 'Stream status', last_check: 'Last check', city: 'Region', open_stream: 'Direct stream URL',
    st_ok: 'Working (last check)', st_bad: 'Failed last check', st_unk: 'Not checked',
    all_gen: 'General', f_all: 'All', f_country: 'All countries', f_lang: 'Language', f_tag: 'Genre', f_codec: 'Codec', f_br: 'Min bitrate', f_order: 'Order', o_votes: 'Most voted', o_name: 'Name', o_clicks: 'Most listened', o_bitrate: 'Bitrate', go: 'Search',
    cat_news: 'News', cat_talk: 'Talk', cat_music: 'Music', cat_pop: 'Pop', cat_rock: 'Rock', cat_classical: 'Classical', cat_jazz: 'Jazz', cat_sports: 'Sports', cat_religious: 'Religious', cat_quran: 'Quran', cat_arabic: 'Arabic', cat_english: 'English', cat_international: 'International', cat_youth: 'Youth', cat_variety: 'Variety', cat_entertainment: 'Entertainment',
    cities: 'Regions & cities', city_note: 'name match',
    arab_h: 'Arab Radio', world_h: 'World Radio', cats_h: 'Categories', cats_sub: 'These tags come from an open community station directory with the number of registered stations.', cats_other: 'Other popular tags',
    favs_h: 'Favorites', favs_empty: 'No favorites yet. Tap ♡ on any station.', recent_h: 'Recently played', resume: 'Resume listening', stations: 'stations',
    search_h: 'Search', search_res: 'results', search_hint: 'Type a station name, country, language or genre.', not_found: 'Station not found.',
    src_name: 'Source: ', sugg_st: 'station', sugg_tag: 'tag', sugg_c: 'country'
  }
};
let lang = LS.get('lang', 'ar');
const t = k => (window.YLC && YLC.msg(lang, k)) || ((T[lang] && T[lang][k]) ?? T.ar[k] ?? k);
function applyLang() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach(e => e.textContent = t(e.dataset.i18n));
  document.querySelectorAll('[data-i18n-ph]').forEach(e => e.placeholder = t(e.dataset.i18nPh));
  $('#langbtn').textContent = lang === 'ar' ? 'EN' : 'عربي';
  document.title = lang === 'ar' ? ((window.YLC && YLC.defaultTitle) || 'Yusuf Live | استمع إلى الإذاعات العربية مباشرة') : 'Yusuf Live | Listen to Arabic Radio Live';
}

/* ---------- content filters: secure (HTTPS) streams only, no non-Islamic religious content ---------- */
const REL_BLOCK = new RegExp(String.raw`\b(christian\w*|gospel|bible|biblical|church(es)?|catholic\w*|orthodox church|jesus|christ(?!mas)\w*|coptic|copts?|evangelic\w*|pentecost\w*|baptist|methodist|lutheran|adventist\w*|ministr(y|ies)|missionar\w*|vatican|rosary|hindu(ism)?|bhajan\w*|kirtan|vedic|iskcon|sikh\w*|gurbani|gurdwara|buddh\w*|jewish|judaism|torah|synagogue|aghapy|agape|elbeshara|beshara|alkarma|karma tv|al-?hayat tv|sat-?7|logos tv|miracle channel|loveworld|abn ?sat|almagd|al-?fady|atv ?sat|koogi|atfal|mawaheb|nour al (koddass|sharq)|noursat|llbn|brightstar|mission asia|3abn|it is written|hope channel|god tv|daystar|tbn|cbn|ewtn|trinity|kerygma|shalom|saint|radio maria|maria vision|lumi[eè]re|cristian\w*|crist[aãoó]\w*|igreja|iglesia|ev[aá]ngel\w*|cat[oó]lic\w*|adventista|chr[eé]tien\w*|[eé]glise|christlich\w*|kirche|evangelisch\w*|chiesa|cattolic\w*|bibel|b[ií]blia|hillsong|worship|praise|prayer line)\b|مسيحي|المسيح|كنيس|قبطي|قبطية|الأقباط|الاقباط|إنجيل|انجيل|الإنجيل|الكتاب المقدس|بشارة|البشارة|الكرمة|الفادي|الأغابي|اغابي|نور القدس|نور الشرق|سات ?7|لوجوس|يهود|توراة|هندوس|بوذ`, 'i');
const REL_URL_BLOCK = /alkarmatv\.com|almagd\.tv|alfadytv|aghapy|koogi\.tv|atfal1\.com|elbesharagtv|icopts|atvsat|alhayat-live|sat7|miracleonline|abnvideos|nour\dsat|logoschannel|lwarabic|brightstar|elfaro|3abn|itiswritten|missionasia|christian|gospel|church|catholic|coptic/i;
const ISLAMIC_OK = new RegExp(String.raw`islam|muslim|qur'?an|koran|kuran|quraan|tilawa|tilawat|tajwe|nasheed|anasheed|sunn?a|hadith|azan|adhan|iqra|makk?ah|mecca|madin(ah|a)\b|medina|haram|ruqya|khutba|fatwa|dakwah|dawah|pengajian|kajian|ngaji|ilahi|zikir|dzikir|dhikr|shalawat|sholawat|murottal|mawlid|salawat|naat|tarteel|sufi|resalah|risala|manar|kawthar|maaref|imam|hussain|hussein|ahl ?al ?bayt|ahlulbayt|karbala|najaf|alghadeer|mahdaw|jawadain|alabbas|beitolabbas|marjae|huda tv|aimma|al-?iman|istiqama|sahat|amozhgary|nour ?tv|peace ?tv|sharjah|ktv|\bdua\b|\bdeen\b|\bummah\b|قرآن|القرآن|قران|إسلام|اسلام|الإسلام|تلاوة|أذان|اذان|السنة|حديث|الحرم|دعاء|رقية|نشيد|خطبة|فتوى|شيخ|إقرأ|اقرأ|تجويد|مسلم|مكة|المدينة|الرسالة|المنار`, 'i');
const REL_GENERIC = /(^|[\s,;|\/])(religio\w*|spiritual\w*|faith|worship|sermon\w*|devotion\w*|prayers?|diniyya|ديني\w*|دينية)(?=$|[\s,;|\/])/i;
const nonIslamicReligious = (...parts) => {
  const txt = parts.filter(Boolean).join(' ');
  if (REL_BLOCK.test(txt)) return true;
  return REL_GENERIC.test(txt) && !ISLAMIC_OK.test(txt);
};
const isHttps = u => /^https:\/\//i.test(u || '');

/* ---------- Radio Browser client: dynamic server discovery + failover + cache ---------- */
const FALLBACK_HOSTS = ['de1.api.radio-browser.info', 'de2.api.radio-browser.info', 'fi1.api.radio-browser.info', 'nl1.api.radio-browser.info'];
let hosts = null;
async function discover() {
  if (hosts) return hosts;
  const cached = LS.get('hosts', null);
  if (cached && Date.now() - cached.t < 6 * 3600e3) return (hosts = cached.h);
  let list = [];
  try {
    const r = await fetchTO('https://all.api.radio-browser.info/json/servers', 6000);
    const j = await r.json();
    list = [...new Set(j.map(s => s.name).filter(Boolean))];
  } catch {}
  if (!list.length) list = FALLBACK_HOSTS.slice();
  list.sort(() => Math.random() - .5);
  LS.set('hosts', { t: Date.now(), h: list });
  return (hosts = list);
}
function fetchTO(url, ms = 10000) {
  const c = new AbortController(); const id = setTimeout(() => c.abort(), ms);
  return fetch(url, { signal: c.signal, headers: { Accept: 'application/json' } }).finally(() => clearTimeout(id));
}
const memCache = new Map();
async function api(path, params = {}, { ttl = ((window.YLC && YLC.cfg.settings && YLC.cfg.settings.cacheTtlMin * 60e3) || 600e3) } = {}) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== '' && v != null && v !== false) qs.set(k, v);
  const key = path + '?' + qs;
  const m = memCache.get(key);
  if (m && Date.now() - m.t < ttl) return m.d;
  try { const s = sessionStorage.getItem('rwc_' + key); if (s) { const o = JSON.parse(s); if (Date.now() - o.t < ttl) { memCache.set(key, o); return o.d; } } } catch {}
  let order = (await discover()).slice();
  // try each server, retry the list once (Retry + Failover)
  for (let round = 0; round < 2; round++) {
    for (const h of order) {
      try {
        const r = await fetchTO(`https://${h}${path}${qs.toString() ? '?' + qs : ''}`, 9000);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const d = await r.json();
        const o = { t: Date.now(), d }; memCache.set(key, o);
        try { sessionStorage.setItem('rwc_' + key, JSON.stringify(o)); } catch {}
        hosts = [h, ...order.filter(x => x !== h)];
        return d;
      } catch { /* next server */ }
    }
  }
  throw new Error('api');
}
const secure = s => location.protocol !== 'https:' || isHttps(s.url_resolved) || isHttps(s.url);
const DEAD_URL = /alifalifjobs\.com/i; // confirmed dead (HTTP 404, 2026-12-01)
const okStation = s => !(window.YLC && YLC.isHidden(s)) && secure(s) && !DEAD_URL.test((s.url_resolved || '') + ' ' + (s.url || '')) && !nonIslamicReligious(s.name, s.tags, s.homepage, s.url_resolved, s.url) && !REL_URL_BLOCK.test((s.url_resolved || '') + ' ' + (s.url || ''));
const playBtn = (s, id) => `<button class="btn" data-play="${esc(id)}">▶ ${t('play')}</button>`;
/* Server-side search cannot filter by https or religion, so scan raw pages in order, keep only allowed stations, and serve offset/limit over the kept list. */
const ssCache = new Map();
/* Official / state stations always sort first; the Quran Karim radio is pinned at the very top. */
/* ---------- verified official registry ----------
 A station is "official" ONLY if its homepage (or stream host) belongs to the national broadcaster's own domain.
 Names are never used to decide official status. Sources checked 2026-12-01:
 SA: sba.sa/en/our-radio-channels, aloula.sba.sa/en/live/quranradio | BH: mia.gov.bh | JO: jrtv.gov.jo | DZ: radioalgerie.dz
 LB: radioliban.gov.lb | AE: admn.ae | QA: qatarradio.qa | OM: ayn.om (Ministry of Information platform) | SY: damasradio.fm | link-only (no https stream in Radio Browser): KW media.gov.kw, IQ imn.iq, PS pbc.ps, SD sudanradio.net, TN radiotunisienne.tn, MA snrtlive.ma, MR radiomauritanie.mr, DJ rtd.dj, KM ortc.km | EG (ERTU): maspero.eg/stream/7, misrquran.gov.eg (their streams are not in Radio Browser) */
const OFFICIAL_DOMAINS = /(^|\.)(sba\.sa|aloula\.sa|mia\.gov\.bh|jrtv\.gov\.jo|radioalgerie\.dz|radioliban\.gov\.lb|admn\.ae|qatarradio\.qa|ayn\.om|damasradio\.fm|maspero\.eg|misrquran\.gov\.eg|ertu\.org)$/i;
const OFFICIAL_STREAM_HOSTS = /^jrtv-live\.ercdn\.net$/i;
const OFFICIAL_UUIDS = ['2eb104a6-a4a7-427e-a171-40836325624a', '87837d17-7314-459a-adb4-3a0b9bf76bbf','2cc238bc-2466-4e27-a5ad-af7e02991220','a4cc08fb-cfad-41a4-9672-9a710542f612', '807f5b26-6035-4803-812e-3199fc97b7e9', '7fcb9e0d-803e-4c4a-8c50-a7679084546d', '255e6ef4-a862-4aaa-82e3-16a8ee1da265', '7e3de353-191f-4604-be62-bd9e890345b2', 'da6b5bfa-64c3-47bf-89df-4a7e18082302', '7f20b1bf-091a-4f2e-a1fc-4a1f87227ee3', '48976256-27d8-4364-81fe-68757078dce2', '24718db6-7ced-4a28-a7de-e0c09eeb0095', '7bcabdad-dc4e-4a92-a935-30289f8ce368', '0b300680-fb8d-4a73-a05b-76f669cd8881', '3e1a2014-d426-4f74-b237-8c109054911e', '96498d97-63cc-472d-b1b2-16af81082d8b', '74bf8976-5e4b-4f55-8483-f94161c48fca', '06e1ce15-a839-4bd6-9d77-6c4c32eb75cc', 'eec68cdb-9fde-4a44-81d1-4e752f05fdf5', '22f064ab-be27-4e6e-8f34-8d6509c97007', '3a2be197-6831-4db2-9e4e-0208b714e738', '29e75334-77df-4a21-bce3-258197bfbb18', 'f07420b2-244c-45fd-aa5a-321f4dbf8df6', '05fb8b90-3826-4719-b309-0ea5112a4921', 'ed186ea7-ac3e-47f5-bf33-99fbb15ffc86'];
const host_ = u => { try { return new URL(u).hostname; } catch { return ''; } };
const ARAB_CC = () => ['EG', 'SA', ...ARAB.map(c => c[0])];
function isVerifiedOfficial(s) {
  if (!s) return false;
  return OFFICIAL_DOMAINS.test(host_(s.homepage)) || OFFICIAL_STREAM_HOSTS.test(host_(s.url_resolved || s.url));
}
const isQuranStation = s => /(^|,)\s*(quran|holy quran|quran radio)\s*(,|$)/i.test(s.tags || '') || /القرآن|القران|quran|coran|koran/i.test(s.name || '');
const REGIONAL_RE = /riyadh|jeddah|khuzama|الرياض|جدة|خزامى/i;
function stationTier(s) {
  const cc = (s.countrycode || '').toUpperCase(), v = isVerifiedOfficial(s), q = isQuranStation(s), arab = ARAB_CC().includes(cc);
  if (v && q && (cc === 'EG' || cc === 'SA')) return 1;
  if (v && (cc === 'EG' || cc === 'SA')) return REGIONAL_RE.test(s.name || '') ? 3 : 2;
  if (v) return 4;
  if (arab && q) return 5;
  if (arab) return 6;
  return 7;
}
/* sort key: verified tiers first. Only the user's own request keeps two Egyptian Quran stations at the very top of the Egypt list */
function officialRank(s) {
  const n = (s && s.name) || '';
  if (/^EG$/i.test(s.countrycode || '') && stationTier(s) > 4) {
    if (/^\s*radio\s+quran\s*$/i.test(n)) return -2;
    if (/^\s*إذاعة\s+القرآن\s+الكريم\s*$/.test(n)) return -1;
  }
  return stationTier(s);
}
function badgesHTML(s) {
  const tier = stationTier(s), cc = (s.countrycode || '').toUpperCase();
  if (tier <= 4) return (s.lastcheckok === 0 ? `<span class="bdg bad">${lang === 'ar' ? 'غير متاحة حاليًا' : 'Currently unavailable'}</span>` : '') + `<span class="bdg off">${lang === 'ar' ? 'إذاعة رسمية' : 'Official radio'}</span>` + (isQuranStation(s) ? `<span class="bdg qr">${lang === 'ar' ? 'إذاعة القرآن الكريم' : 'Quran radio'}</span>` : '');
  if (false) return '';
  return ARAB_CC().includes(cc) ? `<span class="bdg unv">${lang === 'ar' ? 'الحالة الرسمية غير مؤكدة' : 'Official status not verified'}</span>` : '';
}
async function seedPins(st, rest, o) {
  const cc = rest.countrycode;
  if (!cc || rest.name || (rest.tag && !/^(quran|religious)$/.test(rest.tag))) return;
  const add = x => { if (!st.seen.has(x.stationuuid) && okStation(x)) { st.seen.add(x.stationuuid); st.items.push(x); } };
  const reqs = [];
  const ids = OFFICIAL_UUIDS;
  reqs.push(api('/json/stations/byuuid', { uuids: ids.join(',') }, o).then(l => l.filter(x => (x.countrycode || '').toUpperCase() === cc && isVerifiedOfficial(x) && (!rest.tag || isQuranStation(x)))).catch(() => []));
  if (cc === 'EG') ['Radio Quran', 'القرآن الكريم'].forEach(name => reqs.push(api('/json/stations/search', { hidebroken: true, order: 'votes', reverse: true, countrycode: 'EG', name, limit: 40 }, o).then(l => l.filter(x => officialRank(x) < 0)).catch(() => [])));
  const seen = new Set();
  (await Promise.all(reqs)).flat().filter(x => !seen.has(x.stationuuid) && seen.add(x.stationuuid))
    .sort((a, b) => officialRank(a) - officialRank(b) || b.votes - a.votes).forEach(add);
}
function stationsSearch(p, o) {
  const { limit = 24, offset = 0, ...rest } = p;
  const key = JSON.stringify(rest);
  let st = ssCache.get(key);
  if (!st) { st = { items: [], seen: new Set(), raw: 0, done: false, lock: Promise.resolve() }; ssCache.set(key, st); if (ssCache.size > 200) ssCache.delete(ssCache.keys().next().value); }
  const run = st.lock.then(async () => {
    if (!st.pinned) { st.pinned = true; try { await seedPins(st, rest, o); } catch (e) {} }
    const CH = limit <= 12 ? 60 : 120;
    let rounds = 0;
    while (!st.done && st.items.length < offset + limit && rounds++ < 12) {
      const chunk = await api('/json/stations/search', { hidebroken: true, order: 'votes', reverse: true, ...rest, limit: CH, offset: st.raw }, o);
      chunk.sort((x, y) => officialRank(x) - officialRank(y));
      st.raw += chunk.length;
      if (chunk.length < CH) st.done = true;
      chunk.forEach(x => { if (!st.seen.has(x.stationuuid) && okStation(x)) { st.seen.add(x.stationuuid); st.items.push(x); } });
    }
    return st.items.slice(offset, offset + limit);
  });
  st.lock = run.catch(() => {});
  return run;
}
if (window.YLC) stationsSearch = YLC.wrapSearch(stationsSearch); // admin overrides: hidden / edited / custom / featured stations

/* ---------- constants ---------- */
const ARAB = [['AE', 'الإمارات', 'UAE'], ['KW', 'الكويت', 'Kuwait'], ['QA', 'قطر', 'Qatar'], ['BH', 'البحرين', 'Bahrain'], ['OM', 'عمان', 'Oman'], ['JO', 'الأردن', 'Jordan'], ['LB', 'لبنان', 'Lebanon'], ['SY', 'سوريا', 'Syria'], ['IQ', 'العراق', 'Iraq'], ['PS', 'فلسطين', 'Palestine'], ['MA', 'المغرب', 'Morocco'], ['DZ', 'الجزائر', 'Algeria'], ['TN', 'تونس', 'Tunisia'], ['SD', 'السودان', 'Sudan'], ['YE', 'اليمن', 'Yemen'], ['LY', 'ليبيا', 'Libya'], ['MR', 'موريتانيا', 'Mauritania'], ['DJ', 'جيبوتي', 'Djibouti'], ['KM', 'جزر القمر', 'Comoros'], ['SO', 'الصومال', 'Somalia']];
const GULF = ['AE', 'KW', 'QA', 'BH', 'OM'];
const WORLD = [['US', 'الولايات المتحدة', 'United States'], ['GB', 'المملكة المتحدة', 'United Kingdom'], ['FR', 'فرنسا', 'France'], ['DE', 'ألمانيا', 'Germany'], ['IT', 'إيطاليا', 'Italy'], ['TR', 'تركيا', 'Turkey'], ['IN', 'الهند', 'India'], ['JP', 'اليابان', 'Japan'], ['CA', 'كندا', 'Canada'], ['AU', 'أستراليا', 'Australia']];
const CAT_TAGS = ['news', 'talk', 'music', 'pop', 'rock', 'classical', 'jazz', 'sports', 'religious', 'quran', 'arabic', 'english', 'international'];
const COUNTRY_CATS = [['', 'all_gen'], ['news', 'cat_news'], ['music', 'cat_music'], ['quran', 'cat_quran'], ['sports', 'cat_sports'], ['talk', 'cat_talk'], ['pop', 'cat_pop'], ['youth', 'cat_youth'], ['variety', 'cat_variety']];
const SA_CITIES = [['Riyadh', 'الرياض'], ['Jeddah', 'جدة'], ['Makkah', 'مكة'], ['Madinah', 'المدينة'], ['Dammam', 'الدمام'], ['Abha', 'أبها'], ['Tabuk', 'تبوك'], ['Qassim', 'القصيم']];
const countryName = (cc, name) => { const a = [...ARAB, ...WORLD, ['EG', 'مصر', 'Egypt'], ['SA', 'السعودية', 'Saudi Arabia']].find(x => x[0] === cc); return a ? (lang === 'ar' ? a[1] : a[2]) : (name || cc); };
let countriesCache = null;
async function countryCounts() {
  if (countriesCache) return countriesCache;
  const d = await api('/json/countries', { hidebroken: true }, { ttl: 6 * 3600e3 });
  countriesCache = Object.fromEntries(d.map(c => [c.iso_3166_1, c.stationcount]));
  return countriesCache;
}

/* ---------- state: favorites / recents ---------- */
let favs = LS.get('favs', []); // [{uuid,...station snapshot}]
let recents = LS.get('recents', []);
{ const f2 = favs.filter(okStation), r2 = recents.filter(okStation); if (f2.length !== favs.length) { favs = f2; LS.set('favs', favs); } if (r2.length !== recents.length) { recents = r2; LS.set('recents', recents); } }
const isFav = u => favs.some(s => s.stationuuid === u);
const snap = s => ({ stationuuid: s.stationuuid, name: s.name, url: s.url, url_resolved: s.url_resolved, favicon: s.favicon, country: s.country, countrycode: s.countrycode, language: s.language, tags: s.tags, codec: s.codec, bitrate: s.bitrate, homepage: s.homepage, lastcheckok: s.lastcheckok, lastchecktime_iso8601: s.lastchecktime_iso8601, state: s.state, votes: s.votes });
function toggleFav(s) {
  if (isFav(s.stationuuid)) favs = favs.filter(x => x.stationuuid !== s.stationuuid);
  else favs.unshift(snap(s));
  LS.set('favs', favs); syncFavUI();
  if (location.hash.startsWith('#/favorites')) pageFavorites();
  toast(isFav(s.stationuuid) ? t('fav_add') + ' ✓' : t('fav_rm') + ' ✓');
}
let pst = 'idle'; // idle | loading | playing | paused | failed
function syncPlayUI() {
  document.querySelectorAll('[data-play]').forEach(b => {
    const mine = cur && b.dataset.play === cur.stationuuid;
    const lab = mine && pst === 'playing' ? '⏸ ' + t('pause') : mine && pst === 'loading' ? '⏳ ' + t('connecting') : mine && pst === 'failed' ? '↻ ' + t('retry') : '▶ ' + t('play');
    const small = b.classList.contains('btn') && b.textContent.trim().length <= 2;
    b.textContent = small ? (mine && pst === 'playing' ? '⏸' : mine && pst === 'loading' ? '⏳' : '▶') : lab;
    b.setAttribute('aria-pressed', mine && pst === 'playing');
  });
  document.querySelectorAll('[data-card]').forEach(c => c.classList.toggle('now', !!cur && c.dataset.card === cur.stationuuid));
}
function setPst(v) { pst = v; syncPlayUI(); }
function syncFavUI() {
  syncPlayUI();
  document.querySelectorAll('[data-fav]').forEach(b => { const on = isFav(b.dataset.fav); b.classList.toggle('on', on); b.textContent = on ? '♥' : '♡'; b.title = on ? t('fav_rm') : t('fav_add'); b.setAttribute('aria-pressed', on); });
  const pf = $('#pFav');
  if (cur) { const on = isFav(cur.stationuuid); pf.textContent = on ? '♥' : '♡'; pf.classList.toggle('on', on); }
}
function toast(m) { const e = $('#toast'); e.textContent = m; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => e.hidden = true, 1800); }

/* ---------- station registry for click handlers ---------- */
const reg = new Map();
const keep = list => { list.forEach(s => reg.set(s.stationuuid, s)); return list; };

/* ---------- UI pieces ---------- */
function logoHTML(s, size) {
  const ch = esc((s.name || '?').trim().charAt(0).toUpperCase());
  const fav = s.favicon && /^https?:/.test(s.favicon) ? s.favicon : '';
  return `<div class="logo-s" ${size ? `style="width:${size}px;height:${size}px"` : ''}>${fav ? `<img loading="lazy" src="${esc(fav)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<span>${ch}</span></div>`;
}
function statusTag(s) {
  if (s.lastcheckok === 1) return `<span class="tag ok">● ${t('st_ok')}</span>`;
  if (s.lastcheckok === 0) return `<span class="tag bad">● ${t('st_bad')}</span>`;
  return `<span class="tag unk">${t('st_unk')}</span>`;
}
const tagList = s => (s.tags || '').split(',').map(x => x.trim()).filter(Boolean);
function cardHTML(s) {
  const tags = tagList(s).slice(0, 3).map(x => `<span class="tag">${esc(x)}</span>`).join('');
  const now = cur && cur.stationuuid === s.stationuuid;
  return `<article class="card${now ? ' now' : ''}" data-card="${esc(s.stationuuid)}">
    <div class="c-top">${logoHTML(s)}<div style="min-width:0"><a class="c-name" href="#/station/${esc(s.stationuuid)}">${esc((s.name || '').trim() || '—')}</a>
    <div class="meta" style="margin-top:4px"><span class="tag">${esc(countryName(s.countrycode, s.country))}</span>${s.language ? `<span class="tag">${esc(s.language)}</span>` : ''}</div></div></div>
    <div class="meta">${tags}${statusTag(s)}</div>
    <div class="meta">${badgesHTML(s)}</div>
    <div class="c-act">${playBtn(s, s.stationuuid)}<button class="ib" data-fav="${esc(s.stationuuid)}" aria-label="favorite">♡</button></div></article>`;
}
const skeleton = n => `<div class="grid">${'<div class="skel"></div>'.repeat(n)}</div>`;
const errBox = () => `<div class="msg err">${t('api_err')}<div style="margin-top:12px"><button class="btn" onclick="location.reload()">${t('retry')}</button></div></div>`;

/* paged station list bound to a container */
function pagedList(host, params, { pageSize = 24, fetcher } = {}) {
  let offset = 0, done = false, busy = false;
  host.innerHTML = skeleton(8);
  const load = async first => {
    if (busy || done) return; busy = true;
    try {
      const list = keep(await (fetcher ? fetcher(offset, pageSize) : stationsSearch({ ...params, limit: pageSize, offset })));
      if (first) host.innerHTML = list.length ? '<div class="grid"></div><div class="more"></div>' : `<div class="msg">${t('none')}</div>`;
      const g = $('.grid', host); if (!g) return;
      g.insertAdjacentHTML('beforeend', list.map(cardHTML).join(''));
      offset += list.length;
      if (list.length < pageSize) done = true;
      const more = $('.more', host);
      if (more) more.innerHTML = done ? '' : `<button class="btn ghost">${t('load_more')}</button>`;
      if (more && !done) $('button', more).onclick = () => load(false);
      syncFavUI();
    } catch { if (first) host.innerHTML = errBox(); else toast(t('api_err')); }
    busy = false;
  };
  load(true);
}
function hideEmptyChips(chips, build) { // remove chips with zero stations
  chips.forEach(async c => { try { const r = await build(c); if (!r.length) { const e = document.querySelector(`[data-chip="${CSS.escape(c.key)}"]`); if (e && !e.classList.contains('on')) e.remove(); } } catch {} });
}

/* ---------- pages ---------- */
const app = $('#app');
const pageHead = (title, sub) => `<h1 class="pt">${title}</h1>${sub ? `<p class="sub">${sub}</p>` : ''}`;

function heroCard() {
  const last = recents[0];
  if (!last) return '';
  return `<div class="hero-card">${logoHTML(last)}<div class="grow"><span>${t('resume')}</span><b>${esc(last.name)}</b></div>${playBtn(last, last.stationuuid)}</div>`;
}
function appPromo() {
  return `<section class="sec app-promo" id="app-dl" aria-labelledby="appH"><div class="app-in"><div class="app-txt"><h2 id="appH">${t('app_h')}</h2><p>${t('app_p')}</p><a class="btn" href="yusuf-live.apk">${t('app_and')}</a><small>${t('app_and_n')}</small><span class="stat" id="dlStat" hidden></span></div><div class="app-ios"><h3>${t('app_ios')}</h3><ol><li>${t('app_ios1')}</li><li>${t('app_ios2')}</li><li>${t('app_ios3')}</li></ol></div></div></section>`;
}
/* ---------- smart location (city only, nothing stored but a city name) ---------- */
const GEO_CITIES = [
['Cairo','القاهرة','EG',30.04,31.24],['Alexandria','الإسكندرية','EG',31.2,29.92],['Giza','الجيزة','EG',30.01,31.21],['Mansoura','المنصورة','EG',31.04,31.38],['Tanta','طنطا','EG',30.79,31.0],['Luxor','الأقصر','EG',25.7,32.64],['Aswan','أسوان','EG',24.09,32.9],['Port Said','بورسعيد','EG',31.27,32.3],['Suez','السويس','EG',29.97,32.55],['Hurghada','الغردقة','EG',27.26,33.81],
['Riyadh','الرياض','SA',24.71,46.68],['Jeddah','جدة','SA',21.54,39.17],['Makkah','مكة','SA',21.42,39.83],['Madinah','المدينة','SA',24.47,39.61],['Dammam','الدمام','SA',26.43,50.1],['Abha','أبها','SA',18.22,42.5],['Tabuk','تبوك','SA',28.38,36.57],['Qassim','القصيم','SA',26.33,43.97],
['Dubai','دبي','AE',25.2,55.27],['Abu Dhabi','أبوظبي','AE',24.45,54.38],['Kuwait City','مدينة الكويت','KW',29.38,47.99],['Doha','الدوحة','QA',25.29,51.53],['Manama','المنامة','BH',26.22,50.59],['Muscat','مسقط','OM',23.59,58.41],['Amman','عمّان','JO',31.95,35.93],['Beirut','بيروت','LB',33.89,35.5],['Baghdad','بغداد','IQ',33.31,44.37],['Damascus','دمشق','SY',33.51,36.28],['Sanaa','صنعاء','YE',15.37,44.19],['Khartoum','الخرطوم','SD',15.5,32.56],['Tripoli','طرابلس','LY',32.89,13.19],['Tunis','تونس','TN',36.81,10.18],['Algiers','الجزائر','DZ',36.75,3.06],['Casablanca','الدار البيضاء','MA',33.57,-7.59],['Rabat','الرباط','MA',34.02,-6.84],['Jerusalem','القدس','PS',31.77,35.21]
];
const geoName = c => lang === 'ar' ? c[1] : c[0];
const geoLabel = c => `${geoName(c)} (${countryName(c[2])})`;
const GT = {
  ar: { h: 'اكتشف المحتوى القريب منك', p: 'شارك موقعك لنعرض لك إذاعات بلدك ومدينتك أسرع. اختياري تمامًا، وتقدر تختار مدينتك يدويًا.', btn: 'تحديد موقعي', man: 'اختيار المدينة يدويًا', how: 'كيف نستخدم موقعك؟', howT: 'نستخدم موقعك مرة واحدة فقط وعلى جهازك أنت، لنحدد أقرب مدينة. لا نرسل الإحداثيات لأي خادم ولا نحفظها، ونحفظ اسم المدينة فقط على جهازك لتخصيص الإذاعات. لا نستخدمه للإعلانات أو التتبع، وتقدر تغيّره أو تمسحه في أي وقت.', pre: 'سيطلب المتصفح الإذن الآن. نستخدم موقعك لمرة واحدة فقط لتحديد المدينة.', ing: 'جارٍ تحديد موقعك...', your: 'مدينتك', chg: 'تغيير الموقع', clr: 'مسح', go: 'إذاعات مدينتك', den: 'يمكنك اختيار مدينتك يدويًا للاستفادة من المحتوى المحلي دون مشاركة موقعك الجغرافي.', err: 'تعذر تحديد موقعك حاليًا، يمكنك اختيار مدينتك يدويًا.', ph: 'ابحث عن مدينة', ok: 'تأكيد', close: 'إغلاق' },
  en: { h: 'Discover content near you', p: 'Share your location to find radio for your country and city faster. Fully optional, and you can pick a city manually.', btn: 'Find my location', man: 'Choose a city manually', how: 'How do we use your location?', howT: 'We use your location once, on your own device, to find the nearest city. Coordinates are never sent to any server and never saved. Only the city name is kept on your device to tailor stations. Not used for ads or tracking, and you can change or clear it any time.', pre: 'Your browser will ask for permission now. We use your location once, only to find your city.', ing: 'Finding your location...', your: 'Your city', chg: 'Change location', clr: 'Clear', go: 'Radio for your city', den: 'You can choose your city manually to get local content without sharing your location.', err: 'We could not find your location right now. You can choose your city manually.', ph: 'Search for a city', ok: 'Confirm', close: 'Close' }
};
const gt = k => GT[lang][k];
function geoNearest(lat, lon) {
  const R = Math.PI / 180; let best = null, bd = 1e9;
  for (const c of GEO_CITIES) {
    const dl = (c[3] - lat) * R, dn = (c[4] - lon) * R;
    const a = Math.sin(dl / 2) ** 2 + Math.cos(lat * R) * Math.cos(c[3] * R) * Math.sin(dn / 2) ** 2;
    const d = 12742 * Math.asin(Math.sqrt(a));
    if (d < bd) { bd = d; best = c; }
  }
  return bd <= 400 ? best : null;
}
function geoSaved() { const s = LS.get('city', null); return s && GEO_CITIES.find(c => c[0] === s) || null; }
function geoHref(c) { return '#/country/' + c[2] + (c[2] === 'SA' && SA_CITIES.some(x => x[0] === c[0]) ? '?city=' + encodeURIComponent(c[0]) : ''); }
function locCard() {
  if (!geoSaved() && LS.get('locHide', false)) return '<div id="locCard" class="loc" hidden></div>';
  return '<section id="locCard" class="loc sec" aria-labelledby="locH"></section>';
}
function locInit() {
  const box = $('#locCard'); if (!box || box.hidden) return;
  let busy = false;
  const view = (state, extra) => {
    const c = geoSaved();
    const manual = `<div class="loc-man"><input id="locQ" type="search" list="locList" placeholder="${esc(gt('ph'))}" aria-label="${esc(gt('ph'))}" autocomplete="off"><datalist id="locList">${GEO_CITIES.map(x => `<option value="${esc(geoLabel(x))}"></option>`).join('')}</datalist><button class="btn" id="locSet" type="button">${gt('ok')}</button></div>`;
    let body;
    if (state === 'busy') body = `<p role="status">⏳ ${gt('ing')}</p>`;
    else if (state === 'pre') body = `<p>${gt('pre')}</p>`;
    else if (c && state !== 'manual') body = `<p role="status">📍 ${gt('your')}: <b>${esc(geoLabel(c))}</b></p><div class="loc-act"><a class="btn" href="${geoHref(c)}">${gt('go')}</a><button class="btn ghost" id="locChg" type="button">${gt('chg')}</button><button class="btn ghost" id="locClr" type="button">${gt('clr')}</button></div>`;
    else if (state === 'denied') body = `<p role="status">${gt('den')}</p>${manual}`;
    else if (state === 'error') body = `<p role="status">${gt('err')}</p>${manual}`;
    else if (state === 'manual') body = manual;
    else body = `<p>${gt('p')}</p><div class="loc-act"><button class="btn" id="locBtn" type="button">📍 ${gt('btn')}</button><button class="btn ghost" id="locMan" type="button">${gt('man')}</button></div>`;
    box.innerHTML = `<div class="loc-in"><div class="loc-t"><h2 id="locH">📍 ${gt('h')}</h2><button class="loc-x" id="locX" type="button" aria-label="${esc(gt('close'))}">×</button></div>${body}<details class="loc-how"><summary>${gt('how')}</summary><p>${gt('howT')}</p></details></div>`;
    const on = (id, fn) => { const e = $(id, box); if (e) e.onclick = fn; };
    on('#locX', () => { LS.set('locHide', true); box.hidden = true; box.innerHTML = ''; });
    on('#locMan', () => view('manual'));
    on('#locChg', () => view('manual'));
    on('#locClr', () => { LS.set('city', null); view('idle'); });
    on('#locBtn', () => { view('pre'); setTimeout(ask, 0); });
    on('#locSet', () => { const q = ($('#locQ', box).value || '').trim().toLowerCase(); const m = GEO_CITIES.find(x => geoLabel(x).toLowerCase() === q) || GEO_CITIES.find(x => x[0].toLowerCase() === q || x[1] === q); if (m) { LS.set('city', m[0]); view('done'); } else $('#locQ', box).focus(); });
  };
  const ask = () => {
    if (busy) return; busy = true;
    if (!navigator.geolocation) { busy = false; view('error'); return; }
    view('busy');
    navigator.geolocation.getCurrentPosition(p => {
      busy = false;
      const c = geoNearest(p.coords.latitude, p.coords.longitude);
      if (c) { LS.set('city', c[0]); view('done'); } else view('error');
    }, e => { busy = false; view(e && e.code === 1 ? 'denied' : 'error'); }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
  };
  view('idle');
}
/* ---------- website sharing ---------- */
const SHARE_URL = 'https://yusuflive.github.io/';
const ST = {
  ar: { h: 'انشر الموقع وساعدنا نوصل لناس أكتر', p: 'لو الموقع عجبك، شاركه مع أصحابك وساعدنا نوصل لكل الناس.', btn: 'شارك YusufLive مع أصحابك', copy: 'نسخ رابط الموقع', copied: 'تم نسخ الرابط بنجاح', manual: 'انسخ الرابط يدويًا', title: 'YusufLive – عالمك من مكان واحد', text: 'اكتشف موقع YusufLive، واستمتع بإذاعات عربية وعالمية مباشرة في مكان واحد. شارك الموقع مع أصدقائك.', wa: 'واتساب', fb: 'فيسبوك', x: 'X', tg: 'تيليجرام', nav: '📤 شارك الموقع' },
  en: { h: 'Spread the word and help us reach more people', p: 'If you like the site, share it with your friends and help us reach everyone.', btn: 'Share YusufLive with friends', copy: 'Copy site link', copied: 'Link copied', manual: 'Copy the link manually', title: 'YusufLive - Your world in one place', text: 'Discover YusufLive: live Arab and world radio in one place. Share it with your friends.', wa: 'WhatsApp', fb: 'Facebook', x: 'X', tg: 'Telegram', nav: '📤 Share the site' }
};
const stt = k => ST[lang][k];
function shareCount(name) { try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: name, title: name, event: true }); } catch {} }
function shareLinks() {
  const u = encodeURIComponent(SHARE_URL), tx = encodeURIComponent(stt('text'));
  return [['wa', `https://wa.me/?text=${tx}%20${u}`], ['fb', `https://www.facebook.com/sharer/sharer.php?u=${u}`], ['x', `https://twitter.com/intent/tweet?text=${tx}&url=${u}`], ['tg', `https://t.me/share/url?url=${u}&text=${tx}`]];
}
function shareCard() {
  return `<section class="sec share" id="shareCard" aria-labelledby="shH"><div class="share-in"><h2 id="shH">📤 ${stt('h')}</h2><p>${stt('p')}</p><div class="share-act"><button class="btn" id="shBtn" type="button">${stt('btn')}</button><button class="btn ghost" id="shCopy" type="button">🔗 ${stt('copy')}</button></div><div class="share-alt" id="shAlt" hidden>${shareLinks().map(([k, h]) => `<a class="btn ghost" data-sh="${k}" href="${h}" target="_blank" rel="noopener noreferrer">${stt(k)}</a>`).join('')}</div><div class="share-man" id="shMan" hidden><input id="shInp" type="text" readonly value="${SHARE_URL}" aria-label="${esc(stt('manual'))}"></div></div></section>`;
}
function copyLinkText(text) {
  return new Promise(res => {
    let ok = false;
    try {
      const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(ta); ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
      ok = !!document.execCommand('copy'); ta.remove();
    } catch { ok = false; }
    if (ok) { res(true); return; }
    if (!(navigator.clipboard && navigator.clipboard.writeText)) { res(false); return; }
    const to = setTimeout(() => res(false), 1500);
    navigator.clipboard.writeText(text).then(() => { clearTimeout(to); res(true); }, () => { clearTimeout(to); res(false); });
  });
}
function closeShareSheet() { const s = $('#shSheet'); if (s) { s.remove(); document.removeEventListener('keydown', closeShareSheet.k); } }
function openShareSheet() {
  closeShareSheet();
  const d = document.createElement('div'); d.id = 'shSheet'; d.className = 'shsheet';
  d.innerHTML = `<div class="shsheet-bg" data-x="1"></div><div class="shsheet-box" role="dialog" aria-modal="true" aria-labelledby="shsH"><div class="shsheet-t"><h2 id="shsH">📤 ${stt('btn')}</h2><button type="button" class="loc-x" data-x="1" aria-label="${esc(gt('close'))}">×</button></div><div class="shsheet-grid">${shareLinks().map(([k, h]) => `<a class="btn ghost" data-sh="${k}" href="${h}" target="_blank" rel="noopener noreferrer">${stt(k)}</a>`).join('')}<button type="button" class="btn" id="shsCopy">🔗 ${stt('copy')}</button></div><p id="shsMsg" class="shsheet-msg" role="status" aria-live="polite"></p><input id="shsInp" class="shsheet-inp" type="text" readonly value="${SHARE_URL}" aria-label="${esc(stt('manual'))}" hidden></div>`;
  document.body.appendChild(d);
  d.onclick = e => {
    if (e.target.closest('[data-x]')) { closeShareSheet(); return; }
    const a = e.target.closest('a[data-sh]'); if (a) shareCount('share-' + a.dataset.sh);
  };
  $('#shsCopy', d).onclick = async () => {
    shareCount('share-copy');
    const ok = await copyLinkText(SHARE_URL), m = $('#shsMsg', d), i = $('#shsInp', d);
    if (ok) { m.textContent = '✓ ' + stt('copied'); m.className = 'shsheet-msg ok'; toast(stt('copied') + ' ✓'); }
    else { m.textContent = stt('manual'); m.className = 'shsheet-msg'; i.hidden = false; i.focus(); i.select(); }
  };
  closeShareSheet.k = e => { if (e.key === 'Escape') closeShareSheet(); };
  document.addEventListener('keydown', closeShareSheet.k);
  const f = $('a[data-sh]', d); if (f) f.focus();
}
async function shareSite() {
  shareCount('share-click');
  const data = { title: stt('title'), text: stt('text'), url: SHARE_URL };
  if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
    try { await navigator.share(data); shareCount('share-native'); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  openShareSheet();
}
async function shareCopy() {
  shareCount('share-copy');
  const ok = await copyLinkText(SHARE_URL);
  if (ok) toast(stt('copied') + ' ✓');
  else { const m = $('#shMan'); if (m) { m.hidden = false; const i = $('#shInp'); i.focus(); i.select(); } else openShareSheet(); }
}
function shareInit() {
  const b = $('#shBtn'); if (!b) return;
  b.onclick = shareSite; $('#shCopy').onclick = shareCopy;
  $('#shAlt').onclick = e => { const a = e.target.closest('a[data-sh]'); if (a) shareCount('share-' + a.dataset.sh); };
}
function navShareInit() {
  const nav = $('#nav'); if (!nav || $('#navShare')) return;
  const b = document.createElement('a'); b.id = 'navShare'; b.href = '#/'; b.textContent = stt('nav');
  b.onclick = e => { e.preventDefault(); shareSite(); };
  nav.appendChild(b);
}
async function pageHome() {
  app.innerHTML = `<section class="hero"><h1>${t('hero_h')}</h1><p>${t('hero_p')}</p><div id="heroSlot">${heroCard()}</div></section>
  ${locCard()}
  ${appPromo()}
  ${recents.length ? `<section class="sec"><div class="sec-h"><h2>${t('sec_recent')}</h2></div><div class="grid" id="rec"></div></section>` : ''}
  <section class="sec"><div class="sec-h"><h2><span class="ccb">EG</span> ${t('sec_eg')}</h2><a href="#/country/EG">${t('view_all')}</a></div><div id="egH"></div></section>
  <section class="sec"><div class="sec-h"><h2><span class="ccb">SA</span> ${t('sec_sa')}</h2><a href="#/country/SA">${t('view_all')}</a></div><div id="saH"></div></section>
  <section class="sec"><div class="sec-h"><h2>${t('sec_cats')}</h2><a href="#/categories">${t('view_all')}</a></div><div class="chips" id="catH"></div></section>
  <section class="sec"><div class="sec-h"><h2>${lang === 'ar' ? 'إذاعات الدول العربية' : 'Arab countries radio'}</h2><a href="#/arab">${t('view_all')}</a></div><div class="chips">${[['EG','مصر','Egypt'],['SA','السعودية','Saudi Arabia'],...ARAB].map(c=>`<a class="chip" href="#/country/${c[0]}">${lang==='ar'?c[1]:c[2]}</a>`).join('')}</div></section>
  ${shareCard()}`;
  if (recents.length) { const r = $('#rec'); r.innerHTML = recents.slice(0, 6).map(s => { reg.set(s.stationuuid, s); return cardHTML(s); }).join(''); }
  const mini = (id, p) => { const h = $(id); h.innerHTML = skeleton(8); stationsSearch({ ...p, limit: 8 }).then(l => { keep(l); if (id === '#egH' && !recents.length && l[0]) { const hs = $('#heroSlot'); const hp = l.find(secure) || l[0]; if (hs) hs.innerHTML = `<div class="hero-card">${logoHTML(hp)}<div class="grow"><span>${t('sec_eg')}</span><b>${esc((hp.name||'').trim())}</b></div>${playBtn(hp, hp.stationuuid)}</div>`; } h.innerHTML = l.length ? `<div class="grid">${l.map(cardHTML).join('')}</div>` : `<div class="msg">${t('none')}</div>`; syncFavUI(); }).catch(() => h.innerHTML = errBox()); };
  locInit();
  shareInit();
  navShareInit(); { const nb = $('#navShare'); if (nb) nb.textContent = stt('nav'); }
  mini('#egH', { countrycode: 'EG' }); mini('#saH', { countrycode: 'SA' });
  renderCatChips($('#catH'), 10);
  syncFavUI();
}
async function renderCatChips(host, max) {
  try {
    const tags = await api('/json/tags', { order: 'stationcount', reverse: true, hidebroken: true, limit: 400 }, { ttl: 6 * 3600e3 });
    const m = Object.fromEntries(tags.map(x => [x.name.toLowerCase(), x.stationcount]));
    const list = (window.YLC ? YLC.catList(CAT_TAGS) : CAT_TAGS).filter(k => m[k] > 0).slice(0, max || 99);
    host.innerHTML = list.map(k => `<a class="chip" href="#/tag/${k}">${(window.YLC && YLC.catLabel(k, lang)) || t('cat_' + k)}<small>${m[k].toLocaleString()}</small></a>`).join('');
    return tags;
  } catch { host.innerHTML = errBox(); return []; }
}

async function pageCountry(cc) {
  const params = new URLSearchParams((location.hash.split('?')[1]) || '');
  const tag = params.get('tag') || '', city = params.get('city') || '';
  const gulf = cc === 'GULF';
  const title = gulf ? (lang === 'ar' ? 'إذاعات الخليج العربي' : 'Gulf Arab Radio') : countryName(cc);
  app.innerHTML = `<a href="#/${cc === 'EG' || cc === 'SA' ? '' : 'arab'}" class="sub">${lang === 'ar' ? '→' : '←'} ${t('nav_home')}</a>` + pageHead(title + ' ' + (cc.length === 2 ? `<span class="ccb">${cc}</span>` : ''), '') + '<div class="chips" id="chips"></div>' + (cc === 'SA' ? `<div class="sec-h"><h2 style="font-size:1.05rem">${t('cities')} <small style="color:var(--mut)">(${t('city_note')})</small></h2></div><div class="chips" id="cityChips"></div>` : '') + '<div id="list"></div>';
  const base = gulf ? '#/gulf' : '#/country/' + cc;
  const chips = COUNTRY_CATS.map(([k, lab]) => ({ key: 'c' + k, k, lab }));
  $('#chips').innerHTML = chips.map(c => `<a class="chip${tag === c.k && !city ? ' on' : ''}" data-chip="${c.key}" href="${base}${c.k ? '?tag=' + c.k : ''}">${t(c.lab)}</a>`).join('');
  const cparam = gulf ? undefined : cc;
  hideEmptyChips(chips.filter(c => c.k), c => stationsSearch({ countrycode: cparam, tag: c.k, tagExact: true, limit: 1 }).then(r => r));
  if (cc === 'SA') {
    const cs = SA_CITIES.map(([en, ar]) => ({ key: 'x' + en, en, ar }));
    $('#cityChips').innerHTML = cs.map(c => `<a class="chip${city === c.en ? ' on' : ''}" data-chip="x${c.en}" href="${base}?city=${c.en}">${lang === 'ar' ? c.ar : c.en}</a>`).join('');
    hideEmptyChips(cs, c => stationsSearch({ countrycode: 'SA', name: c.en, limit: 1 }));
  }
  if (gulf) {
    pagedList($('#list'), {}, { fetcher: async (off, n) => {
      const per = await Promise.all(GULF.map(c => stationsSearch({ countrycode: c, tag, tagExact: tag ? true : undefined, limit: 12, offset: Math.floor(off / GULF.length) }).catch(() => [])));
      return per.flat().sort((a, b) => officialRank(a) - officialRank(b) || b.votes - a.votes);
    }, pageSize: 60 });
    return;
  }
  pagedList($('#list'), { countrycode: cc, ...(tag ? { tag, tagExact: true } : {}), ...(city ? { name: city } : {}) });
}


const OFFICIAL_LINKS = {
  qr: [['القرآن الكريم من القاهرة', 'Quran Kareem from Cairo', 'https://www.maspero.eg/stream/7'], ['القرآن الكريم من الرياض', 'Quran Kareem from Riyadh', 'https://aloula.sba.sa/en/live/quranradio']],
  eg: [['البرنامج العام', 'General Programme', 'https://www.maspero.eg/stream/10'], ['الشرق الأوسط', 'Middle East Radio', 'https://www.maspero.eg/stream/16'], ['صوت العرب', 'Voice of the Arabs', 'https://www.maspero.eg/stream/9'], ['راديو مصر', 'Radio Masr', 'https://www.maspero.eg/stream/8']],
  ar: [['إذاعة الكويت (الكويت)', 'Kuwait Radio (Kuwait)', 'https://media.gov.kw/LiveRadio.aspx'], ['إذاعة جمهورية العراق (العراق)', 'Radio of the Republic of Iraq (Iraq)', 'https://imn.iq/radio-iraq'], ['صوت فلسطين (فلسطين)', 'Voice of Palestine (Palestine)', 'https://www.pbc.ps/voiceofpalestine/'], ['إذاعة جمهورية السودان (السودان)', 'Sudan Republic Radio (Sudan)', 'https://sudanradio.net/'], ['الإذاعة التونسية (تونس)', 'Radio Tunisienne (Tunisia)', 'https://www.radiotunisienne.tn/'], ['الإذاعة الوطنية (المغرب)', 'Al Idaa Al Watania (Morocco)', 'https://snrtlive.ma/fr/alidaa-alwatania'], ['إذاعة موريتانيا (موريتانيا)', 'Radio Mauritanie (Mauritania)', 'https://www.radiomauritanie.mr/fr'], ['راديو جيبوتي (جيبوتي)', 'Radio Djibouti (Djibouti)', 'https://rtd.dj/'], ['إذاعة جزر القمر (جزر القمر)', 'ORTC Comoros (Comoros)', 'https://ortc.km/']],
  sa: [['البرنامج العام', 'General Programme', 'https://www.sba.sa/en/our-radio-channels'], ['نداء الإسلام', 'Nida Al-Islam', 'https://www.sba.sa/en/our-radio-channels']]
};
const linkCards = arr => arr.map(x => `<article class="card"><div class="c-top"><div style="min-width:0"><span class="c-name">${esc(lang === 'ar' ? x[0] : x[1])}</span></div></div><div class="meta"><span class="bdg off">${lang === 'ar' ? 'إذاعة رسمية' : 'Official radio'}</span><span class="bdg bad">${lang === 'ar' ? 'غير متاحة هنا' : 'Not available here'}</span></div><div class="c-act"><a class="btn" href="${x[2]}" target="_blank" rel="noopener">${lang === 'ar' ? 'افتح من الموقع الرسمي' : 'Open on official site'}</a></div></article>`).join('');
async function renderArabDirectory(host) {
  const secs = [
    ['إذاعة القرآن الكريم – مصر والسعودية', 'Quran Radio – Egypt & Saudi Arabia', 1], ['الإذاعات الرسمية المصرية', 'Official Egyptian radio', 2], ['الإذاعات الرسمية السعودية', 'Official Saudi radio', 3],
    ['الإذاعات الرسمية العربية', 'Official Arab radio', 4], ['إذاعات القرآن الكريم من الدول العربية', 'Quran radio from Arab countries', 5], ['الإذاعات العربية الخاصة', 'Private Arab radio', 6]];
  host.innerHTML = secs.map(s => `<section class="sec" id="dsec${s[2]}"><div class="sec-h"><h2>${s[2]}. ${lang === 'ar' ? s[0] : s[1]}</h2></div><div class="grid">${'<div class="skel"></div>'.repeat(2)}</div></section>`).join('');
  const put = (i, list, extra = '') => { const sn = new Set(); list = list.filter(x => { const k = (x.name || '').trim().toLowerCase(); return !sn.has(k) && sn.add(k); }); if (!list.length) { const e = $('#dsec' + i); if (e) e.remove(); return; } const g = $('#dsec' + i + ' .grid'); keep(list); g.innerHTML = extra + list.map(cardHTML).join('') || `<div class="msg">${t('none')}</div>`; syncFavUI(); };
  let ver = [];
  try { ver = (await api('/json/stations/byuuid', { uuids: OFFICIAL_UUIDS.join(',') })).filter(x => isVerifiedOfficial(x) && okStation(x)); } catch {}
  const bt = (a, b) => officialRank(a) - officialRank(b) || b.votes - a.votes;
  const tier = n => ver.filter(x => stationTier(x) === n).sort(bt);
  const q1 = [...tier(1)];
  try { const eg = await stationsSearch({ countrycode: 'EG', tag: 'quran', tagExact: true, limit: 4 }); q1.push(...eg.filter(x => officialRank(x) < 0)); } catch {}
  put(1, q1);
  put(2, tier(2).filter(x => (x.countrycode || '') === 'EG'));
  put(3, [...tier(2), ...tier(3)].filter(x => (x.countrycode || '') === 'SA').sort(bt));
  put(4, tier(4));
  try {
    const rows = (await api('/json/stations/search', { hidebroken: true, order: 'votes', reverse: true, tag: 'quran', tagExact: true, limit: 300 })).filter(x => ARAB.some(c => c[0] === (x.countrycode || '').toUpperCase()) && okStation(x) && stationTier(x) === 5);
    put(5, rows.slice(0, 12));
  } catch { $('#dsec5 .grid').innerHTML = errBox(); }
  $('#dsec6 .grid').outerHTML = '<div id="cc">' + skeleton(2) + '</div>';
}

async function pageGroup(kind) {
  const list = kind === 'arab' ? ARAB : WORLD;
  app.innerHTML = pageHead(t(kind === 'arab' ? 'arab_h' : 'world_h'), '') + (kind === 'arab' ? `<div class="chips"><a class="chip on" href="#/gulf">${lang === 'ar' ? 'إذاعات الخليج العربي' : 'Gulf Arab Radio'}</a>${[['EG','مصر','Egypt'],['SA','السعودية','Saudi Arabia'],...ARAB].map(c=>`<a class="chip" href="#/country/${c[0]}">${lang==='ar'?c[1]:c[2]}</a>`).join('')}</div>` : '') + (kind === 'arab' ? '<div id="dir"></div>' : `<div id="cc">${skeleton(6)}</div>`);
  if (kind === 'arab') { try { await renderArabDirectory($('#dir')); } catch (e) {} }
  try {
    const counts = await countryCounts();
    const avail = list.filter(c => counts[c[0]] > 0);
    $('#cc').innerHTML = `<div class="chips">${avail.map(c => `<a class="chip" href="#/country/${c[0]}">${lang === 'ar' ? c[1] : c[2]}<small>${counts[c[0]].toLocaleString()}</small></a>`).join('')}</div>`;
    // preview top stations for each available country
    const wrap = $('#cc'); 
    for (const c of avail.slice(0, 8)) {
      const sec = document.createElement('section'); sec.className = 'sec';
      sec.innerHTML = `<div class="sec-h"><h2>${lang === 'ar' ? c[1] : c[2]}</h2><a href="#/country/${c[0]}">${t('view_all')}</a></div><div class="grid">${'<div class="skel"></div>'.repeat(4)}</div>`;
      wrap.appendChild(sec);
      stationsSearch({ countrycode: c[0], limit: kind === 'arab' ? 12 : 4 }).then(l => { if (kind === 'arab') l = l.filter(x => stationTier(x) === 6).slice(0, 4); keep(l); $('.grid', sec).innerHTML = l.map(cardHTML).join(''); syncFavUI(); }).catch(() => $('.grid', sec).innerHTML = errBox());
    }
  } catch { $('#cc').innerHTML = errBox(); }
}

async function pageCategories() {
  app.innerHTML = pageHead(t('cats_h'), t('cats_sub')) + '<div class="chips" id="cc1">' + skeleton(1) + '</div><h2 style="font-size:1.1rem;margin-top:30px">' + t('cats_other') + '</h2><div class="chips" id="cc2"></div>';
  const tags = await renderCatChips($('#cc1'));
  const used = new Set(CAT_TAGS);
  $('#cc2').innerHTML = tags.filter(x => !used.has(x.name.toLowerCase()) && x.name.length > 2 && x.name.length < 24 && !/^[\d\W]+$/.test(x.name)).slice(0, 40).map(x => `<a class="chip" href="#/tag/${encodeURIComponent(x.name)}">${esc(x.name)}<small>${x.stationcount.toLocaleString()}</small></a>`).join('');
}
function pageTag(tag) {
  const label = CAT_TAGS.includes(tag) ? t('cat_' + tag) : tag;
  app.innerHTML = `<a href="#/categories" class="sub">${lang === 'ar' ? '→' : '←'} ${t('nav_cats')}</a>` + pageHead(label) + '<div id="list"></div>';
  pagedList($('#list'), { tag, tagExact: true });
}

async function pageSearch() {
  const hp = new URLSearchParams(location.hash.split('?')[1] || '');
  const v = Object.fromEntries(['q', 'cc', 'lang', 'tag', 'codec', 'br', 'order'].map(k => [k, hp.get(k) || '']));
  app.innerHTML = pageHead(t('search_h')) + `<form class="filters" id="sf">
    <input class="field" name="q" value="${esc(v.q)}" placeholder="${t('search_ph')}" style="grid-column:1/-1">
    <select class="field" name="cc"><option value="">${t('f_country')}</option></select>
    <input class="field" name="lang" placeholder="${t('f_lang')}" value="${esc(v.lang)}">
    <input class="field" name="tag" placeholder="${t('f_tag')}" value="${esc(v.tag)}">
    <select class="field" name="codec"><option value="">${t('f_codec')}</option>${['MP3', 'AAC', 'AAC+', 'OGG', 'HLS'].map(c => `<option ${v.codec === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
    <select class="field" name="br"><option value="">${t('f_br')}</option>${[64, 96, 128, 192].map(b => `<option ${v.br == b ? 'selected' : ''}>${b}</option>`).join('')}</select>
    <select class="field" name="order">${[['votes', 'o_votes'], ['name', 'o_name'], ['clickcount', 'o_clicks'], ['bitrate', 'o_bitrate']].map(([k, l]) => `<option value="${k}" ${v.order === k ? 'selected' : ''}>${t(l)}</option>`).join('')}</select>
    <button class="btn">${t('go')}</button></form><div id="list"></div>`;
  const sel = $('select[name=cc]');
  countryCounts().then(c => {
    const ccs = Object.keys(c).filter(k => c[k] > 0 && ARAB_CC().includes(k));
    const names = (() => { try { return new Intl.DisplayNames([lang], { type: 'region' }); } catch { return null; } })();
    const opts = ccs.map(k => [k, (names && names.of(k)) || k]).sort((a, b) => a[1].localeCompare(b[1], lang));
    sel.insertAdjacentHTML('beforeend', opts.map(([k, n]) => `<option value="${k}" ${v.cc === k ? 'selected' : ''}>${esc(n)} (${c[k]})</option>`).join(''));
  }).catch(() => {});
  $('#sf').onsubmit = e => { e.preventDefault(); const f = new FormData(e.target); const p = new URLSearchParams(); for (const [k, val] of f) if (val) p.set(k, val); location.hash = '#/search' + (p.toString() ? '?' + p : ''); };
  const any = Object.values(v).some(Boolean);
  if (!any) { $('#list').innerHTML = `<div class="msg">${t('search_hint')}</div>`; return; }
  const order = v.order || 'votes';
  const common = { countrycode: v.cc, language: v.lang, codec: v.codec, bitrateMin: v.br, order, reverse: order !== 'name' };
  let fetcher;
  const words = v.q.toLowerCase().split(/\s+/).filter(Boolean);
  if (v.q && words.length > 1) {
    // multi-word: fetch by the longest word (name, then tag), keep rows that match every word in any field
    const key = [...words].sort((a, b) => b.length - a.length)[0];
    fetcher = async () => {
      const rs = await Promise.allSettled([stationsSearch({ ...common, name: key, tag: v.tag, limit: 200 }), stationsSearch({ ...common, tag: key, limit: 200 }), stationsSearch({ ...common, country: key, limit: 200 })]);
      if (rs.every(r => r.status === 'rejected')) throw new Error('api');
      const seen = new Set(), out = [];
      rs.forEach(r => r.status === 'fulfilled' && r.value.forEach(x => { if (seen.has(x.stationuuid)) return; seen.add(x.stationuuid); const hay = [x.name, x.tags, x.country, x.state, x.language, x.countrycode].join(' ').toLowerCase(); if (words.every(w => hay.includes(w))) out.push(x); }));
      return out.sort((a, b) => officialRank(a) - officialRank(b) || b.votes - a.votes);
    };
  } else if (v.q) {
    // name + tag + language + country-name searches merged and de-duplicated
    fetcher = async (off, n) => {
      const reqs = [stationsSearch({ ...common, name: v.q, tag: v.tag, limit: n, offset: off }), stationsSearch({ ...common, tag: v.q, language: v.lang, limit: n, offset: off }), stationsSearch({ ...common, countrycode: v.cc, country: v.q, limit: n, offset: off }), stationsSearch({ ...common, language: v.q, limit: n, offset: off })];
      const rs = await Promise.allSettled(reqs);
      if (rs.every(r => r.status === 'rejected')) throw new Error('api');
      const seen = new Set(), out = [];
      rs.forEach(r => r.status === 'fulfilled' && r.value.forEach(s => { if (!seen.has(s.stationuuid)) { seen.add(s.stationuuid); out.push(s); } }));
      return out.sort((a, b) => officialRank(a) - officialRank(b) || (order === 'name' ? a.name.localeCompare(b.name) : b.votes - a.votes));
    };
  } else fetcher = (off, n) => stationsSearch({ ...common, tag: v.tag, limit: n, offset: off });
  pagedList($('#list'), {}, { fetcher, pageSize: words.length > 1 ? 1000 : 24 });
}

function pageFavorites() {
  app.innerHTML = `<span id="favHead"></span>` + pageHead(t('favs_h')) + (favs.length ? `<div class="grid">${favs.map(s => { reg.set(s.stationuuid, s); return cardHTML(s); }).join('')}</div>` : `<div class="msg">${t('favs_empty')}</div>`)
    + (recents.length ? `<section class="sec"><div class="sec-h"><h2>${t('recent_h')}</h2></div><div class="grid">${recents.map(s => { reg.set(s.stationuuid, s); return cardHTML(s); }).join('')}</div></section>` : '');
  syncFavUI();
}

async function pageStation(uuid) {
  app.innerHTML = `<div class="detail"><div class="skel" style="height:200px"></div><div class="skel" style="height:200px"></div></div>`;
  let s = reg.get(uuid) || (window.YLC && YLC.customById(uuid));
  try { if (!(s && s.__custom)) { const r = await api('/json/stations/byuuid/' + encodeURIComponent(uuid), {}, { ttl: 300e3 }); if (r[0]) s = window.YLC ? YLC.patch(r[0]) : r[0]; } } catch { if (!s) { app.innerHTML = errBox(); return; } }
  if (!s || !okStation(s)) { app.innerHTML = `<div class="msg">${t('not_found')}</div>`; return; }
  reg.set(uuid, s);
  const tags = tagList(s).map(x => `<a class="tag" href="#/tag/${encodeURIComponent(x)}">${esc(x)}</a>`).join(' ');
  const row = (k, v) => v ? `<dt>${t(k)}</dt><dd>${v}</dd>` : '';
  const safeHome = /^https?:\/\//.test(s.homepage || '') ? `<a href="${esc(s.homepage)}" target="_blank" rel="noopener noreferrer">${esc(s.homepage)}</a>` : '';
  const stream = s.url_resolved || s.url;
  app.innerHTML = `<div class="detail">${logoHTML(s)}<div><h1>${esc((s.name || '').trim())}</h1><div class="meta">${statusTag(s)}</div>
    <dl class="dl">${row('country', esc(countryName(s.countrycode, s.country)))}${row('city', esc(s.state))}${row('language', esc(s.language))}${row('type', tags)}${row('codec', esc(s.codec) + (s.bitrate ? ' · ' + s.bitrate + ' kbps' : ''))}${row('votes', s.votes)}${row('homepage', safeHome)}${row('last_check', s.lastchecktime_iso8601 ? esc(new Date(s.lastchecktime_iso8601).toLocaleString(lang)) : '')}${row('open_stream', `<a href="${esc(stream)}" target="_blank" rel="noopener noreferrer">${esc(stream)}</a>`)}</dl>
    <div class="c-act" style="max-width:340px">${playBtn(s, uuid)}<button class="ib" data-fav="${esc(uuid)}" aria-label="favorite">♡</button></div></div></div>
    <div class="ad-slot" data-ad="station-detail"></div>
    <section class="sec"><div class="sec-h"><h2>${lang === 'ar' ? 'إذاعات مشابهة' : 'Similar stations'}</h2></div><div id="sim">${skeleton(4)}</div></section>`;
  syncFavUI();
  const tg = tagList(s)[0];
  stationsSearch({ countrycode: s.countrycode, tag: tg, tagExact: tg ? true : undefined, limit: 9 }).then(l => { l = keep(l.filter(x => x.stationuuid !== uuid).slice(0, 8)); $('#sim').innerHTML = l.length ? `<div class="grid">${l.map(cardHTML).join('')}</div>` : ''; syncFavUI(); }).catch(() => { const e = $('#sim'); if (e) e.innerHTML = ''; });
}

const STATIC = {
  about: () => lang === 'ar' ? `<h1>حول الموقع</h1><p>يوسف لايف موقع مجاني للاستماع إلى محطات الراديو ومشاهدة القنوات التلفزيونية المباشرة المتاحة علناً، مع تركيز على مصر والسعودية.</p><h2>حالة البث</h2><p>الوسم «يعمل (آخر فحص)» يعني أن دليل المحطات فحص الرابط ونجح في وقت سابق، ولا يضمن نجاحه الآن أو على جهازك. بعض الروابط لا تعمل على بعض المتصفحات أو الشبكات.</p><h2>الصيغ المدعومة</h2><p>MP3 وAAC وAAC+ وOGG حسب دعم المتصفح، وHLS عبر المتصفح أو مكتبة hls.js.</p>`
    : `<h1>About</h1><p>يوسف لايف (Yusuf Live) is a free web player for internet radio and publicly available live TV channels, focused on Egypt and Saudi Arabia.</p><h2>Stream status</h2><p>"Working (last check)" means the station directory tested the link successfully at some earlier time. It does not guarantee playback now or on your device.</p><h2>Formats</h2><p>MP3, AAC, AAC+, OGG depending on browser support, and HLS natively or through hls.js.</p>`,
  disclaimer: () => `<h1>إخلاء المسؤولية – YusufLive</h1><p>YusufLive هو دليل ومشغل مستقل للإذاعات عبر الإنترنت، يهدف إلى تسهيل الوصول إلى المحطات الإذاعية المتاحة للجمهور.</p><p>لا يمتلك الموقع المحطات الإذاعية المدرجة أو المحتوى الصوتي الذي تبثه، ولا يدعي تمثيل أي محطة أو جهة إعلامية رسمية.</p><p>يتم تشغيل البث من خلال روابط خارجية مقدمة من مصادر المحطات أو قواعد بيانات الإذاعات المتاحة. وتظل حقوق البث والمحتوى والشعارات والأسماء التجارية محفوظة لأصحابها.</p><p>لا يقوم الموقع بقصد تسجيل أو إعادة توزيع المحتوى الإذاعي أو الادعاء بملكيته.</p><p>إذا كنت ممثلًا لمحطة إذاعية وترغب في تعديل أو إزالة رابط أو شعار أو بيانات خاصة بمحطتك، يرجى التواصل معنا لاتخاذ الإجراء المناسب.</p><p>للتواصل: <a href="https://www.instagram.com/Yusuffezzat.g" target="_blank" rel="noopener noreferrer me">Instagram</a> · <a href="https://www.threads.com/@yusuffezzat.g" target="_blank" rel="noopener noreferrer me">Threads</a> · <a href="https://www.facebook.com/yusuffezzat.g" target="_blank" rel="noopener noreferrer me">Facebook</a> · <a href="https://www.youtube.com/@yusuffezzat.g" target="_blank" rel="noopener noreferrer me">YouTube</a> · <a href="https://www.tiktok.com/@yusuffezzat.g" target="_blank" rel="noopener noreferrer me">TikTok</a> · <a href="https://x.com/yusuffezzat_g" target="_blank" rel="noopener noreferrer me">X</a> · <a href="https://www.snapchat.com/@yusufezzat.g" target="_blank" rel="noopener noreferrer me">Snapchat</a> · <a href="https://linktr.ee/yusufezzat" target="_blank" rel="noopener noreferrer me">Linktree</a></p>`,
  privacy: () => lang === 'ar' ? `<h1>سياسة الخصوصية</h1><p>لا يتطلب الموقع حسابًا ولا يجمع بيانات شخصية على خادم خاص به.</p><h2>ما يُخزَّن على جهازك</h2><ul><li>المفضلة وآخر المحطات ومستوى الصوت واللغة واسم المدينة التي تختارها (بدون إحداثيات)، في التخزين المحلي للمتصفح (LocalStorage). يمكنك حذفها من إعدادات المتصفح.</li><li>نسخة مؤقتة من ردود API في الجلسة لتقليل الطلبات.</li></ul><h2>الأطراف الخارجية</h2><ul><li>طلبات المتصفح إلى خوادم دليل محطات مجتمعي مفتوح لجلب بيانات المحطات (تصلها عنوان IP الخاص بك كأي طلب ويب).</li><li>عند التشغيل يتصل متصفحك مباشرة بخادم بث المحطة، ولها سياسة خصوصيتها.</li><li>شعارات المحطات تُحمَّل من مواقعها.</li></ul><p>لا توجد إعلانات. نستخدم GoatCounter، أداة إحصاءات بسيطة تحترم الخصوصية، لعدّ الزوار وعدد تحميلات التطبيق ومعرفة الدولة فقط. لا تستخدم ملفات تعريف الارتباط ولا تتتبعك بين المواقع ولا تحفظ عنوان IP كاملًا. المزوّد: goatcounter.com.</p>`
    : `<h1>Privacy Policy</h1><p>The site needs no account and collects no personal data on a server of its own.</p><h2>Stored on your device</h2><ul><li>Favorites, recent stations, volume, language and the city name you choose (never coordinates), in browser LocalStorage. You can clear them in browser settings.</li><li>A temporary session copy of API responses to reduce requests.</li></ul><h2>Third parties</h2><ul><li>Your browser calls the servers of an open community station directory to fetch station data (they see your IP address as any web request does).</li><li>When you play, your browser connects directly to the station's stream server, which has its own privacy policy.</li><li>Station logos load from their own sites.</li></ul><p>There are no ads. We use GoatCounter, a simple privacy-friendly analytics service, only to count visitors and app downloads and to see the country. It uses no cookies, does not track you across sites and does not store your full IP address. Provider: goatcounter.com.</p>`
};

/* ---------- Live TV: iptv-org public playlists, direct original streams only ---------- */
const TV_CAT_MAP = { general: 'cat_general', news: 'cat_news', sports: 'cat_sports', kids: 'cat_kids', culture: 'cat_culture', education: 'cat_education', religious: 'cat_religious', faith: 'cat_faith', movies: 'cat_movies', documentary: 'cat_documentary', music: 'cat_music', entertainment: 'cat_entertainment', series: 'cat_series', family: 'cat_family', lifestyle: 'cat_lifestyle', animation: 'cat_animation', comedy: 'cat_comedy', business: 'cat_business', travel: 'cat_travel', weather: 'cat_weather', science: 'cat_science', shop: 'cat_shop', classic: 'cat_classic', outdoor: 'cat_outdoor', relax: 'cat_relax', legislative: 'cat_legislative', cooking: 'cat_cooking', auto: 'cat_auto' };
const tvCatLabel = x => { const k = TV_CAT_MAP[x]; return (k && t(k) !== k) ? t(k) : x; };
const TV_BLOCK = /mekameleen|mekamelin|مكملين|watantv\.eg|watantv_source|^EG:Watan TV$/i;
const tvBlocked = c => TV_BLOCK.test(c.name || '') || TV_BLOCK.test(c.id || '') || (c.urls || []).some(u => TV_BLOCK.test(u))
  || REL_URL_BLOCK.test((c.urls || []).join(' ')) || nonIslamicReligious(c.name, c.id)
  || ((c.cats || []).some(x => /^(religious|religion|faith)$/.test(x)) && !ISLAMIC_OK.test((c.name || '') + ' ' + (c.id || '')));
const TV_FEATURED = [
  { id: 'feat:aja', name: 'الجزيرة | Al Jazeera Arabic', cats: ['news'], urls: ['https://live-hls-apps-aja-fa.getaj.net/AJA/index.m3u8'], country: 'QA' },
  { id: 'feat:ajm', name: 'الجزيرة مباشر | Al Jazeera Mubasher', cats: ['news'], urls: ['https://live-hls-apps-ajm-fa.getaj.net/AJM/index.m3u8'], country: 'QA' },
  { id: 'feat:aje', name: 'Al Jazeera English', cats: ['news'], urls: ['https://live-hls-apps-aje-fa.getaj.net/AJE/index.m3u8'], country: 'QA' },
  { id: 'feat:arabiya', name: 'العربية | Al Arabiya', cats: ['news'], urls: ['https://live.alarabiya.net/alarabiapublish/alarabiya.smil/playlist.m3u8'], country: 'SA' },
  { id: 'feat:sky', name: 'سكاي نيوز عربية | Sky News Arabia', cats: ['news'], urls: ['https://stream.skynewsarabia.com/hls/sna.m3u8'], country: 'AE' },
  { id: 'AsharqNews.sa@SD', name: 'الشرق | Asharq News', cats: ['business', 'news'], urls: ['https://live-news.asharq.com/asharq.m3u8'], country: 'SA' },
  { id: 'feat:dw', name: 'DW عربية | DW Arabic', cats: ['news'], urls: ['https://dwamdstream103.akamaized.net/hls/live/2015526/dwstream103/index.m3u8'], country: 'DE' },
  { id: 'feat:f24', name: 'فرانس 24 بالعربية | France 24 Arabic', cats: ['news'], urls: ['https://live.france24.com/hls/live/2037222-b/F24_AR_HI_HLS/master_500.m3u8'], country: 'FR' },
  { id: 'feat:saudi', name: 'السعودية | Al Saudiya', cats: ['general'], urls: ['https://cdn-globecast.akamaized.net/live/eds/saudi_tv/hls_roku/index.m3u8'], country: 'SA' },
  { id: 'feat:ekhbariya', name: 'الإخبارية | Al Ekhbariya', cats: ['news'], urls: ['https://cdn-globecast.akamaized.net/live/eds/al_ekhbariya/hls_roku/index.m3u8'], country: 'SA' },
  { id: 'feat:saudiquran', name: 'القرآن الكريم | Saudi Quran TV', cats: ['religious'], urls: ['https://cdn-globecast.akamaized.net/live/eds/saudi_quran/hls_roku/index.m3u8'], country: 'SA' },
  { id: 'feat:saudisunnah', name: 'السنة النبوية | Saudi Sunnah TV', cats: ['religious'], urls: ['https://cdn-globecast.akamaized.net/live/eds/saudi_sunnah/hls_roku/index.m3u8'], country: 'SA' },
  { id: 'feat:hadath', name: 'الحدث | Al Hadath', cats: ['news'], urls: ['https://live.alarabiya.net/alarabiapublish/alhadath.smil/playlist.m3u8'], country: 'SA' },
  { id: 'feat:mbcmasr', name: 'MBC مصر | MBC Masr', cats: ['general'], urls: ['https://r.eu.cdn-redge.media/livehls/oeu/mt/live/mbc_masr/live.livx/playlist.m3u8'], country: 'EG' },
  { id: 'AlGhadTV.eg@SD', name: 'الغد | Al Ghad TV', cats: ['news'], urls: ['https://eazyvwqssi.erbvr.com/alghadtv/alghadtv.m3u8'], country: 'EG' },
  { id: 'feat:iqraa', name: 'اقرأ | Iqraa Quran', cats: ['religious'], urls: ['https://playlist.fasttvcdn.com/pl/dlkqw1ftuvuuzkcb4pxdcg/Iqraafasttv2/playlist.m3u8'], country: 'SA' },
  { id: 'CNBCArabiya.ae@SD', name: 'CNBC عربية | CNBC Arabiya', cats: ['business', 'news'], urls: ['https://cnbc-live.akamaized.net/cnbc/master.m3u8'], country: 'AE' },
];
const TV_EXTRA = [ // verified HTTPS HLS streams (playlist and media segments reachable with CORS); merged into the country lists, verified URLs tried first
  { id: "AlSaudiya.sa", name: "السعودية | Al Saudiya", cats: ["general"], urls: ["https://cdn-globecast.akamaized.net/live/eds/saudi_tv/hls_roku/index.m3u8"], country: "SA" },
  { id: "AlEkhbariya.sa", name: "الإخبارية | Al Ekhbariya", cats: ["news"], urls: ["https://cdn-globecast.akamaized.net/live/eds/al_ekhbariya/hls_roku/index.m3u8"], country: "SA" },
  { id: "AlQuranAlKareemTV.sa", name: "القرآن الكريم | Saudi Quran TV", cats: ["religious"], urls: ["https://cdn-globecast.akamaized.net/live/eds/saudi_quran/hls_roku/index.m3u8"], country: "SA" },
  { id: "AlSunnahAlNabawiyahTV.sa", name: "السنة النبوية | Saudi Sunnah TV", cats: ["religious"], urls: ["https://cdn-globecast.akamaized.net/live/eds/saudi_sunnah/hls_roku/index.m3u8"], country: "SA" },
  { id: "AlHadath.sa", name: "الحدث | Al Hadath", cats: ["news"], urls: ["https://av.alarabiya.net/alarabiapublish/alhadath.smil/playlist.m3u8", "https://live.alarabiya.net/alarabiapublish/alhadath.smil/playlist.m3u8"], country: "SA" },
  { id: "AsharqNews.sa", name: "الشرق | Asharq News", cats: ["business", "news"], urls: ["https://live-news.asharq.com/asharq.m3u8", "https://svs.itworkscdn.net/bloomberarlive/bloomberg.smil/playlist_dvr.m3u8"], country: "SA" },
  { id: "LBC.sa", name: "LBC", cats: ["general"], urls: ["https://r.eu.cdn-redge.media/livehls/oeu/mt/live/lbc_sat/live.livx/playlist.m3u8"], country: "SA" },
  { id: "MBCMasr.eg", name: "MBC مصر | MBC Masr", cats: ["general"], urls: ["https://r.eu.cdn-redge.media/livehls/oeu/mt/live/mbc_masr/live.livx/playlist.m3u8"], country: "EG" },
  { id: "Alarabiya.ae", name: "العربية | Al Arabiya", cats: ["news"], urls: ["https://live.alarabiya.net/alarabiapublish/alarabiya.smil/playlist.m3u8"], country: "SA" },
  { id: "AlArabiyaBusiness.ae", name: "العربية Business | Al Arabiya Business", cats: ["business", "news"], urls: ["https://live.alarabiya.net/alarabiapublish/aswaaq.smil/playlist.m3u8"], country: "SA" },
  { id: "AlArabiyaPrograms.ae", name: "برامج العربية | Al Arabiya Programs", cats: ["general"], urls: ["https://live.alarabiya.net/alarabiapublish/aaprograms.smil/playlist.m3u8"], country: "SA" },
  { id: "AlJazeera.qa", name: "الجزيرة | Al Jazeera", cats: ["news"], urls: ["https://live-hls-apps-aja-fa.getaj.net/AJA/01.m3u8"], country: "QA" },
  { id: "AlJazeera2.qa", name: "الجزيرة 2 | Al Jazeera 2", cats: ["news"], urls: ["https://live-hls-web-aja2-gcp.thehlive.com/AJA2/index.m3u8"], country: "QA" },
  { id: "AlJazeeraMubasher.qa", name: "الجزيرة مباشر | Al Jazeera Mubasher", cats: ["news"], urls: ["https://live-hls-apps-ajm-fa.getaj.net/AJM/index.m3u8"], country: "QA" },
  { id: "AlJazeeraMubasher24.qa", name: "الجزيرة مباشر 24 | Al Jazeera Mubasher 24", cats: ["news"], urls: ["https://live-hls-apps-ajm24-fa.getaj.net/AJM24/index.m3u8"], country: "QA" },
  { id: "AlArabyTV.qa", name: "العربي | Al Araby TV", cats: ["news"], urls: ["https://live.kwikmotion.com/alaraby1live/alaraby_abr/playlist.m3u8"], country: "QA" },
  { id: "AlArabyTV2.qa", name: "العربي 2 | Al Araby TV 2", cats: ["news"], urls: ["https://live.kwikmotion.com/alaraby2live/alaraby2.smil/playlist.m3u8"], country: "QA" },
  { id: "SkyNewsArabia.ae", name: "سكاي نيوز عربية | Sky News Arabia", cats: ["news"], urls: ["https://live-stream.skynewsarabia.com/c-horizontal-channel/horizontal-stream/index.m3u8", "https://stream.skynewsarabia.com/ott/ott.m3u8"], country: "AE" },
  { id: "BahrainInternational.bh", name: "البحرين الدولية | Bahrain International", cats: ["general"], urls: ["https://5c7b683162943.streamlock.net/live/ngrp:bahraininternational_all/playlist.m3u8"], country: "BH" },
  { id: "ElyssaTV.tn", name: "إليسا | Elyssa TV", cats: ["general"], urls: ["https://tv.elyssatv.com/live/master.m3u8"], country: "TN" },
];
const TV_MAGHREB = ['MA', 'DZ', 'TN', 'LY', 'MR'];
const tvReg = new Map();
let tvFavs = LS.get('tvfavs', []);
{ const cleanFavs = tvFavs.map(c => ({ ...c, urls: (c.urls || []).filter(isHttps) })).filter(c => c.urls.length && !tvBlocked(c)); { const changed = JSON.stringify(cleanFavs) !== JSON.stringify(tvFavs); tvFavs = cleanFavs; if (changed) LS.set('tvfavs', tvFavs); } }
const isTvFav = id => tvFavs.some(c => c.id === id);
function toggleTvFav(c) {
  if (isTvFav(c.id)) tvFavs = tvFavs.filter(x => x.id !== c.id);
  else tvFavs.unshift({ id: c.id, name: c.name, logo: c.logo, cats: c.cats, urls: c.urls, country: c.country });
  LS.set('tvfavs', tvFavs);
  toast(isTvFav(c.id) ? t('fav_add') + ' ✓' : t('fav_rm') + ' ✓');
  renderTvGrid();
}
async function tvFetch(cc) {
  try { const s = sessionStorage.getItem('rwtv_' + cc); if (s) { const o = JSON.parse(s); if (Date.now() - o.t < 3600e3) return o.d; } } catch {}
  const r = await fetchTO('https://iptv-org.github.io/iptv/countries/' + cc.toLowerCase() + '.m3u', 12000);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const d = await r.text();
  try { sessionStorage.setItem('rwtv_' + cc, JSON.stringify({ t: Date.now(), d })); } catch {}
  return d;
}
function tvParse(text, cc) {
  const lines = text.split(/\r?\n/), chans = new Map();
  const attr = (L, n) => { const m = L.match(new RegExp(n + '="([^"]*)"')); return m ? m[1] : ''; };
  for (let i = 0; i < lines.length; i++) {
    const L = lines[i];
    if (!L.startsWith('#EXTINF')) continue;
    const url = (lines[i + 1] || '').trim();
    if (!/^https?:\/\//.test(url)) continue;
    if (TV_BLOCK.test(L) || TV_BLOCK.test(url)) continue;
    const name = (L.slice(L.lastIndexOf(',') + 1) || '').replace(/\s*\(\d+p\)/g, '').replace(/\s*\[[^\]]*\]\s*/g, ' ').replace(/\s+/g, ' ').trim() || '—';
    const id = attr(L, 'tvg-id') || (cc + ':' + name);
    const e = chans.get(id) || { id, name, logo: attr(L, 'tvg-logo'), cats: [], urls: [], country: cc };
    if (!e.urls.includes(url)) e.urls.push(url);
    attr(L, 'group-title').split(';').map(x => x.trim().toLowerCase()).filter(Boolean).forEach(x => { if (!e.cats.includes(x)) e.cats.push(x); });
    chans.set(id, e);
  }
  return [...chans.values()];
}
const tvRank = c => { const k = ((c && c.country) || String(c.id || '').split('@')[1] || '').toUpperCase(); return k === 'EG' ? 0 : k === 'SA' ? 1 : ARAB.some(x => x[0] === k) ? 2 : 3; };
const tvSortFn = lg => (a, b) => tvRank(a) - tvRank(b) || a.name.localeCompare(b.name, lg === 'ar' ? 'ar' : 'en');
async function tvLoad(codes) {
  const parts = await Promise.allSettled(codes.map(cc => tvFetch(cc)));
  if (parts.every(p => p.status === 'rejected')) throw new Error('api');
  const m = new Map();
  parts.forEach((p, i) => {
    if (p.status !== 'fulfilled') return;
    tvParse(p.value, codes[i]).forEach(c => {
      const e = m.get(c.id);
      if (e) { c.urls.forEach(u => { if (!e.urls.includes(u)) e.urls.push(u); }); c.cats.forEach(x => { if (!e.cats.includes(x)) e.cats.push(x); }); }
      else m.set(c.id, c);
    });
  });
  const base = new Map(); m.forEach(c => base.set(String(c.id).split('@')[0], c));
  const allUrls = new Set(); m.forEach(c => c.urls.forEach(u => allUrls.add(u)));
  TV_EXTRA.forEach(x => {
    if (!codes.includes(x.country)) return;
    const e = base.get(x.id);
    if (e) { e.urls = [...x.urls, ...e.urls.filter(u => !x.urls.includes(u))]; x.cats.forEach(k => { if (!e.cats.includes(k)) e.cats.push(k); }); }
    else if (!x.urls.some(u => allUrls.has(u))) { const c = { id: x.id, name: x.name, logo: '', cats: x.cats.slice(), urls: x.urls.slice(), country: x.country }; m.set(c.id, c); base.set(x.id, c); }
  });
  // secure streams only: drop plain-HTTP URLs, then drop channels left with none, and blocked (non-Islamic religious etc.) channels
  return [...m.values()].map(c => ({ ...c, urls: c.urls.filter(isHttps) })).filter(c => c.urls.length && !tvBlocked(c)).sort(tvSortFn(lang));
}
let tvChans = [], tvCat = '', tvQ = '', tvFavOnly = false, tvShown = 40;
const tvNorm = s => String(s || '').toLowerCase().replace(/[\u064B-\u065F\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
const TV_CAT_ORD = ['news', 'general', 'sports', 'religious', 'faith', 'movies', 'series', 'entertainment', 'kids', 'family', 'documentary', 'culture', 'education', 'music', 'lifestyle', 'animation'];
const tvCatOrd = (a, b) => { const i = TV_CAT_ORD.indexOf(a), j = TV_CAT_ORD.indexOf(b); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j) || a.localeCompare(b); };
function tvFiltered() {
  let l = tvChans.filter(c => !tvBlocked(c));
  if (tvFavOnly) l = l.filter(c => isTvFav(c.id));
  if (tvCat) l = l.filter(c => c.cats.includes(tvCat));
  if (tvQ) { const v = tvNorm(tvQ); l = l.filter(c => tvNorm(c.name).includes(v)); }
  return l;
}
function tvCardHTML(c) {
  tvReg.set(c.id, c);
  const logo = c.logo && /^https?:/.test(c.logo) ? c.logo : '';
  const ch = esc((c.name || '?').trim().charAt(0).toUpperCase());
  const fav = isTvFav(c.id);
  const now = !!(tvCur && tvCur.id === c.id);
  const regionNote = c.urls.every(u => /edgenextcdn\.net/.test(u)) ? `<em>${lang === 'ar' ? 'قد يتعذر حسب المنطقة' : 'May be region-limited'}</em>` : '';
  const sub = [countryName(c.country, c.country), ...c.cats.slice(0, 2).map(tvCatLabel)].filter(Boolean).map(esc).join(' · ');
  return `<article class="tvr${now ? ' now' : ''}" data-tvcard="${esc(c.id)}" data-tvplay="${esc(c.id)}" role="button" tabindex="0" aria-label="${esc(c.name)}">
    <div class="tvr-logo">${logo ? `<img loading="lazy" src="${esc(logo)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<span>${ch}</span></div>
    <div class="tvr-info"><b>${esc(c.name)}</b><small>${sub}${regionNote}</small></div>
    <button class="tvr-fav${fav ? ' on' : ''}" data-tvfav="${esc(c.id)}" aria-label="favorite">${fav ? '♥' : '♡'}</button></article>`;
}
function renderTvGrid() {
  const host = $('#tvList'); if (!host) return;
  const l = tvFiltered();
  const slice = l.slice(0, tvShown);
  const sc = host.closest('.tvx-panel'), y = sc ? sc.scrollTop : 0;
  const cnt = $('#tvCount'); if (cnt) cnt.textContent = l.length ? String(l.length) : '';
  const empty = (tvFavOnly && !tvQ && !tvCat) ? (lang === 'ar' ? 'لا توجد قنوات مفضلة بعد. اضغط ♡ بجانب أي قناة لإضافتها.' : 'No favorite channels yet. Tap ♡ next to a channel to add it.') : t('tv_none');
  host.innerHTML = (l.length ? '<div class="tvlist">' + slice.map(tvCardHTML).join('') + '</div>' : `<div class="msg">${empty}</div>`)
    + (l.length > tvShown ? `<div class="more"><button class="btn ghost" id="tvMore">${t('load_more')}</button></div>` : '');
  const mb = $('#tvMore'); if (mb) mb.onclick = () => { tvShown += 40; renderTvGrid(); };
  if (sc && y) sc.scrollTop = y;
}
/* TV player (separate from the radio's sticky audio player) */
let tvCur = null, tvHls = null, tvTry = 0, tvUrls = [], tvStall = null, tvUserPaused = false;
function tvSetStatus(txt, cls) { const e = $('#tvStatus'); if (e) { e.textContent = txt; e.className = 'p-status ' + (cls || ''); } const sc = $('#tvScreen'); if (sc) sc.dataset.st = cls === 'ok' ? 'live' : cls === 'err' ? 'err' : cls === 'load' ? 'load' : 'idle'; }
function tvCleanup() { clearTimeout(tvStall); if (tvHls) { tvHls.destroy(); tvHls = null; } }
function tvStop() {
  tvCleanup(); const v = $('#tvVideo'); if (v) { v.removeAttribute('src'); v.load(); }
  tvCur = null; try { if (window.YLAndroid) YLAndroid.state(2, ''); } catch {}
  const idle = $('#tvIdle'), bar = $('#tvBar'), ld = $('#tvLoad');
  if (idle) idle.hidden = false; if (bar) bar.hidden = true; if (ld) ld.hidden = true;
  { const er = $('#tvErr'); if (er) er.hidden = true; const sc = $('#tvScreen'); if (sc) sc.dataset.st = 'idle'; document.querySelectorAll('.tvr.now').forEach(x => x.classList.remove('now')); }
}
function tvPlay(c) {
  tvCur = c; tvReg.set(c.id, c); tvTry = 0; tvUserPaused = false;
  tvUrls = location.protocol === 'https:' ? [...c.urls.filter(u => u.startsWith('https:')), ...c.urls.filter(u => !u.startsWith('https:'))] : c.urls.slice();
  if (cur && !audio.paused) { userPaused = true; audio.pause(); }
  $('#tvIdle').hidden = true; $('#tvBar').hidden = false;
  $('#tvName').textContent = c.name;
  const lg = $('#tvLogo'); lg.style.visibility = 'hidden';
  if (c.logo && /^https?:/.test(c.logo)) { lg.referrerPolicy = 'no-referrer'; lg.onerror = () => { lg.style.visibility = 'hidden'; }; lg.src = c.logo; lg.style.visibility = 'visible'; }
  tvPI('load');
  setMediaSession(c, 'tv');
  document.querySelectorAll('[data-tvcard]').forEach(x => x.classList.toggle('now', x.dataset.tvcard === c.id));
  { const r = $('#tvScreen').getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) scrollTo({ top: 0, behavior: 'smooth' }); }
  tvAttempt();
}
function tvAttempt() {
  tvCleanup(); const v = $('#tvVideo'), rt = $('#tvRetry'); if (rt) rt.hidden = true;
  const u = tvUrls[tvTry];
  if (!u || !v) return tvFail();
  if (location.protocol === 'https:' && u.startsWith('http:')) {
    if (tvTry < tvUrls.length - 1) { tvTry++; return tvAttempt(); }
    return tvFail('fail_mixed');
  }
  { const er = $('#tvErr'); if (er) er.hidden = true; }
  $('#tvLoad').hidden = false; tvSetStatus(tvTry ? t('fallback') : t('connecting'), 'load');
  const isHls = /\.m3u8(\?|$)/i.test(u);
  v.removeAttribute('src');
  const doPlay = () => { const p = v.play(); if (p && p.catch) p.catch(e => { if (e && e.name === 'NotAllowedError') { clearTimeout(tvStall); $('#tvLoad').hidden = true; tvSetStatus(t('stopped'), ''); tvUserPaused = true; tvPI('play'); } }); };
  if (isHls) {
    const mine = tvCur, myTry = tvTry;
    loadHls().then(() => {
      if (tvCur !== mine || tvTry !== myTry) return;
      if (!window.Hls || !Hls.isSupported()) {
        if (v.canPlayType('application/vnd.apple.mpegurl')) { v.src = u; doPlay(); }
        else tvNext();
        return;
      }
      tvHls = new Hls({ lowLatencyMode: false, capLevelToPlayerSize: true });
      tvHls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) tvNext(); });
      tvHls.on(Hls.Events.MANIFEST_PARSED, doPlay);
      tvHls.loadSource(u); tvHls.attachMedia(v);
    }).catch(() => {
      if (v.canPlayType('application/vnd.apple.mpegurl')) { v.src = u; doPlay(); }
      else tvNext();
    });
  } else v.src = u;
  tvStall = setTimeout(() => { if (v.readyState < 3 && !tvUserPaused) tvNext(); }, 25000);
  if (!isHls) doPlay();
}
function tvNext() { tvCleanup(); if (tvTry < tvUrls.length - 1) { tvTry++; tvAttempt(); } else tvFail(); }
function tvFail(k) { tvCleanup(); const v = $('#tvVideo'); if (v) { v.removeAttribute('src'); v.load(); } const ld = $('#tvLoad'); if (ld) ld.hidden = true; tvSetStatus(t(k || 'tv_fail'), 'err'); const rt = $('#tvRetry'); if (rt) rt.hidden = false; tvPI('play'); tvShowErr(); }
function tvShowErr() {
  const e = $('#tvErr'); if (!e) return; const off = navigator.onLine === false, ar = lang === 'ar';
  $('#tvErrT').textContent = off ? (ar ? 'لا يوجد اتصال بالإنترنت' : 'No internet connection') : (ar ? 'هذه القناة غير متاحة الآن' : 'This channel is unavailable right now');
  $('#tvErrS').textContent = off ? (ar ? 'تأكد من الشبكة ثم أعد المحاولة.' : 'Check your connection and try again.') : (ar ? 'جرّب إعادة المحاولة أو اختر قناة أخرى.' : 'Try again or pick another channel.');
  e.hidden = false;
}
const TVI = {
  play: '<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" stroke="none"/>',
  load: '<path d="M12 3a9 9 0 1 0 9 9" class="tvspinic"/>',
  vol: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
  vol0: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  exitfull: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
  theater: '<rect x="2.5" y="6.5" width="19" height="11" rx="1.5"/>',
  fit: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 10V8h2M16 10V8h-2M8 14v2h2M16 14v2h-2"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
  prev: '<path d="M18 5v14L8 12z" fill="currentColor"/><path d="M6 5v14"/>',
  next: '<path d="M6 5v14l10-7z" fill="currentColor"/><path d="M18 5v14"/>',
  side: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M15 4.5v15"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor"/>',
  back: '<path d="M15 5l-7 7 7 7"/>'
};
const tvSvg = n => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TVI[n]}</svg>`;
const tvIc = (id, n) => { const b = typeof id === 'string' ? $(id) : id; if (b) { b.innerHTML = tvSvg(n); b.dataset.ic = n; } };
const tvPI = s => tvIc('#tvPlay', s === 'pause' ? 'pause' : s === 'load' ? 'load' : 'play');
function tvMuteUi() { const v = $('#tvVideo'); if (!v) return; const off = v.muted || v.volume === 0; tvIc('#tvMute', off ? 'vol0' : 'vol'); const m = $('#tvMute'); if (m) m.setAttribute('aria-pressed', off ? 'true' : 'false'); }
const TV_FITS = ['contain', 'cover', 'fill'];
function tvFitUi() { const v = $('#tvVideo'); if (!v) return; const f = LS.get('tvfit', 'contain'); v.style.objectFit = f; const b = $('#tvFit'); if (b) b.title = (lang === 'ar' ? 'حجم الفيديو: ' : 'Video fit: ') + ({ contain: lang === 'ar' ? 'ملائم' : 'Fit', cover: lang === 'ar' ? 'ملء' : 'Fill', fill: lang === 'ar' ? 'تمديد' : 'Stretch' })[f]; }
function tvIsFull() { return document.fullscreenElement || document.webkitFullscreenElement; }
function tvToggleFull() {
  const sc = $('#tvScreen'), v = $('#tvVideo'); if (!sc) return;
  if (tvIsFull()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
  if (sc.requestFullscreen) sc.requestFullscreen().catch(() => {});
  else if (sc.webkitRequestFullscreen) sc.webkitRequestFullscreen();
  else if (v && v.webkitEnterFullscreen) v.webkitEnterFullscreen();
  else toast(lang === 'ar' ? 'ملء الشاشة غير مدعوم هنا' : 'Fullscreen is not supported here');
}
function tvSetTheater(on) {
  document.body.classList.toggle('tv-theater', !!on); document.body.classList.remove('tv-side-open');
  tvIc('#tvTheater', 'theater'); const b = $('#tvTheater'); if (b) b.setAttribute('aria-pressed', on ? 'true' : 'false');
  const bk = $('#tvTheaterBack'); if (bk) bk.hidden = !on;
  if (on) { const r = $('#tvScreen'); if (r) r.scrollIntoView({ block: 'start' }); }
}
function tvSideUi() { const b = document.body; const open = b.classList.contains('tv-theater') ? b.classList.contains('tv-side-open') : !b.classList.contains('tv-side-hidden'); const sb = $('#tvSide'); if (sb) sb.setAttribute('aria-pressed', open ? 'true' : 'false'); }
function tvToggleSide() {
  const b = document.body;
  if (b.classList.contains('tv-theater')) b.classList.toggle('tv-side-open');
  else { const h = b.classList.toggle('tv-side-hidden'); LS.set('tvside', h ? 1 : 0); }
  tvSideUi();
}
function tvStep(d) {
  const l = tvFiltered(); if (!l.length) return;
  let i = tvCur ? l.findIndex(c => c.id === tvCur.id) : -1;
  i = i < 0 ? (d > 0 ? 0 : l.length - 1) : (i + d + l.length) % l.length;
  if (i >= tvShown) { tvShown = i + 20; renderTvGrid(); }
  tvPlay(l[i]);
  const row = document.querySelector('.tvr.now'); if (row && row.scrollIntoView) row.scrollIntoView({ block: 'nearest' });
}
function tvTogglePlay() {
  const v = $('#tvVideo'); if (!v || !tvCur) return;
  const rt = $('#tvRetry'); if (rt && !rt.hidden) return tvAttempt();
  if (v.paused) { tvUserPaused = false; tvPI('pause'); if (!v.src && !tvHls) tvAttempt(); else v.play().catch(() => {}); }
  else { tvUserPaused = true; v.pause(); tvPI('play'); tvSetStatus(t('stopped'), ''); }
}
function tvWake() {
  const sc = $('#tvScreen'); if (!sc) return;
  sc.classList.add('ctl-on'); clearTimeout(tvWake.t);
  tvWake.t = setTimeout(() => { const v = $('#tvVideo'); if (sc.matches(':hover') && !tvIsFull() && !('ontouchstart' in window)) { /* keep while hovering controls */ if (sc.querySelector('.tv-bar:hover')) return; } if (v && !v.paused && !sc.contains(document.activeElement && document.activeElement.matches(':focus-visible') ? document.activeElement : null)) sc.classList.remove('ctl-on'); }, 3000);
}
function bindTv() {
  const v = $('#tvVideo'); if (!v) return; const fresh = !v.__tvb; v.__tvb = 1;
  const sc = $('#tvScreen');
  if (fresh) {
    v.addEventListener('playing', () => { msState('playing'); ylNotify(true, tvCur && tvCur.name); clearTimeout(tvStall); $('#tvLoad').hidden = true; tvSetStatus(t('live'), 'ok'); tvPI('pause'); tvWake(); });
    v.addEventListener('pause', () => { if (!tvCur) return; msState('paused'); if (tvUserPaused) ylNotify(false, tvCur.name); sc.classList.add('ctl-on'); });
    v.addEventListener('waiting', () => { if (tvCur && !tvUserPaused) $('#tvLoad').hidden = false; });
    v.addEventListener('timeupdate', () => { if (!v.paused && v.readyState >= 3) $('#tvLoad').hidden = true; });
    v.addEventListener('error', () => { if (tvCur && v.getAttribute('src')) tvNext(); });
    v.addEventListener('volumechange', tvMuteUi);
    let wasOn = false;
    v.addEventListener('pointerdown', () => { wasOn = sc.classList.contains('ctl-on'); }, true);
    v.addEventListener('click', () => { if (document.body.classList.contains('tv-side-open')) { document.body.classList.remove('tv-side-open'); tvSideUi(); return; } if (matchMedia('(pointer:coarse)').matches) { if (wasOn) sc.classList.remove('ctl-on'); else tvWake(); } else tvTogglePlay(); });
    v.addEventListener('dblclick', tvToggleFull);
    ['mousemove', 'keydown', 'focusin'].forEach(ev => sc.addEventListener(ev, tvWake, { passive: true })); sc.addEventListener('touchstart', e => { if (e.target !== v) tvWake(); }, { passive: true });
    sc.addEventListener('mouseleave', () => { if (!v.paused) sc.classList.remove('ctl-on'); });
  }
  if (!window.__tvGlobal) {
    window.__tvGlobal = 1;
    ['fullscreenchange', 'webkitfullscreenchange'].forEach(ev => document.addEventListener(ev, () => { const f = !!tvIsFull(); tvIc('#tvFull', f ? 'exitfull' : 'full'); document.body.classList.toggle('tv-fs', f); tvWake(); }));
    document.addEventListener('keydown', e => {
      if (!document.body.classList.contains('tv-page') || e.ctrlKey || e.metaKey || e.altKey) return;
      const tg = e.target, tag = tg && tg.tagName, inField = /^(INPUT|TEXTAREA|SELECT)$/.test(tag) && tg.type !== 'range';
      if (inField) { if (e.key === 'Escape' && tg.blur) tg.blur(); return; }
      const k = e.key, inCtl = tg && tg.closest && tg.closest('button,a,input,[role=button],select');
      if (k === 'Escape') { if (!tvIsFull()) { if (document.body.classList.contains('tv-side-open')) { document.body.classList.remove('tv-side-open'); tvSideUi(); } else if (document.body.classList.contains('tv-theater')) tvSetTheater(false); } return; }
      if (k === 'f' || k === 'F' || k === 'ب') { e.preventDefault(); tvToggleFull(); }
      else if (k === 'm' || k === 'M' || k === 'ئ') { e.preventDefault(); const vv = $('#tvVideo'); vv.muted = !vv.muted; }
      else if (k === 't' || k === 'T' || k === 'ف') { e.preventDefault(); tvSetTheater(!document.body.classList.contains('tv-theater')); }
      else if ((k === ' ' || k === 'k') && !inCtl) { e.preventDefault(); tvTogglePlay(); }
      else if (!inCtl && (k === 'ArrowUp' || k === 'ArrowDown' || k === 'ArrowLeft' || k === 'ArrowRight')) { e.preventDefault(); tvStep(k === 'ArrowUp' || k === 'ArrowLeft' ? -1 : 1); }
      else if (!inCtl && (k === 'PageUp' || k === 'PageDown')) { e.preventDefault(); tvStep(k === 'PageUp' ? -1 : 1); }
    });
  }
  $('#tvPlay').onclick = tvTogglePlay;
  $('#tvRetry').onclick = () => { tvTry = 0; tvAttempt(); };
  { const er = $('#tvErrRetry'); if (er) er.onclick = () => { tvTry = 0; tvAttempt(); }; }
  $('#tvStop').onclick = () => tvStop();
  $('#tvRefresh').onclick = () => { if (tvCur) { tvTry = 0; tvUserPaused = false; tvAttempt(); } };
  $('#tvPrev').onclick = () => tvStep(-1); $('#tvNext').onclick = () => tvStep(1);
  const vol2 = $('#tvVol'); vol2.value = LS.get('vol', 0.8); v.volume = +vol2.value;
  vol2.oninput = () => { v.volume = +vol2.value; v.muted = false; LS.set('vol', +vol2.value); tvMuteUi(); };
  $('#tvMute').onclick = () => { v.muted = !v.muted; };
  $('#tvFull').onclick = tvToggleFull;
  $('#tvTheater').onclick = () => tvSetTheater(!document.body.classList.contains('tv-theater'));
  $('#tvTheaterBack').onclick = () => tvSetTheater(false);
  $('#tvSide').onclick = tvToggleSide; $('#tvDrawerX').onclick = () => { document.body.classList.remove('tv-side-open'); tvSideUi(); };
  $('#tvFit').onclick = () => { const f = LS.get('tvfit', 'contain'); LS.set('tvfit', TV_FITS[(TV_FITS.indexOf(f) + 1) % 3]); tvFitUi(); toast($('#tvFit').title); };
  ['#tvPlay', '#tvPrev', '#tvNext', '#tvRefresh', '#tvFit', '#tvTheater', '#tvFull', '#tvSide', '#tvStop'].forEach(s => { const b = $(s); if (b && !b.dataset.ic) tvIc(b, { '#tvPlay': 'play', '#tvPrev': 'prev', '#tvNext': 'next', '#tvRefresh': 'refresh', '#tvFit': 'fit', '#tvTheater': 'theater', '#tvFull': 'full', '#tvSide': 'side', '#tvStop': 'stop' }[s]); });
  { const bk = $('#tvTheaterBack'); if (bk && !bk.querySelector('svg')) bk.innerHTML = tvSvg('back') + '<span>' + bk.textContent + '</span>'; } tvMuteUi(); tvFitUi();
  { const open = !document.body.classList.contains('tv-side-hidden'); const sb = $('#tvSide'); if (sb) sb.setAttribute('aria-pressed', open ? 'true' : 'false'); }
  const si = $('#tvSearch'); if (si) { const clr = $('#tvClr'); const go = debounce(() => { tvQ = si.value.trim(); tvShown = 40; renderTvGrid(); }, 120); si.addEventListener('input', () => { if (clr) clr.hidden = !si.value; go(); }); if (clr) clr.onclick = () => { si.value = ''; clr.hidden = true; tvQ = ''; tvShown = 40; renderTvGrid(); si.focus(); }; }
  const lh = $('#tvList'); if (lh) lh.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-tvplay]')) { e.preventDefault(); e.target.click(); } });
  const fb = $('#tvFavBtn'); if (fb) fb.onclick = () => { tvFavOnly = !tvFavOnly; fb.classList.toggle('on', tvFavOnly); fb.textContent = (tvFavOnly ? '♥ ' : '♡ ') + t('tv_favs_only'); tvShown = 40; renderTvGrid(); };
}
function tvChrome() {
  const L = lang === 'ar';
  if (!document.getElementById('tvBN')) {
    const n = document.createElement('nav'); n.id = 'tvBN'; n.className = 'tvbn'; n.setAttribute('aria-label', 'main');
    const it = [['#/home', '🏠', L ? 'الرئيسية' : 'Home'], ['#/tv', '📺', L ? 'التلفزيون' : 'TV'], ['#/arab', '📻', L ? 'الراديو' : 'Radio'], ['#/podcasts', '🎙', L ? 'بودكاست' : 'Podcasts'], ['#/favorites', '♥', L ? 'المفضلة' : 'Favorites']];
    n.innerHTML = it.map(x => `<a href="${x[0]}"${x[0] === '#/tv' ? ' class="on"' : ''}><i>${x[1]}</i><span>${x[2]}</span></a>`).join('');
    document.body.appendChild(n);
  }
  if (!document.getElementById('tvRailBtn')) {
    const hi = document.querySelector('.hdr-in');
    if (hi) { const b = document.createElement('button'); b.id = 'tvRailBtn'; b.type = 'button'; b.className = 'railbtn'; b.setAttribute('aria-label', L ? 'طي أو فتح القائمة' : 'Collapse or expand menu'); b.textContent = '⇆'; b.onclick = () => { const m = document.body.classList.toggle('tv-rail-min'); LS.set('tvrail', m ? 1 : 0); }; hi.appendChild(b); }
  }
  const pref = LS.get('tvrail', null); document.body.classList.toggle('tv-rail-min', pref === null ? innerWidth < 1280 : !!pref);
}
async function pageTv() {
  const params = new URLSearchParams(location.hash.split('?')[1] || '');
  const cc = (params.get('c') || 'POP').toUpperCase();
  const keep = (window.__wasTv && tvCur && $('#tvScreen')) ? $('.tv-player') : null; if (keep) keep.remove(); // same page, other tab: keep the video playing
  tvCat = ''; tvQ = ''; tvFavOnly = false; tvShown = 40; tvChans = [];
  const chips = ['EG', 'SA', 'AE', 'KW', 'QA', 'BH', 'OM', 'JO', 'PS', 'LB', 'SY', 'IQ'];
  if (/^[A-Z]{2}$/.test(cc) && ARAB_CC().includes(cc) && !chips.includes(cc)) chips.push(cc); // selected Arab country (e.g. from the country list) gets its own active chip
  document.body.classList.add('tv-page'); document.body.classList.remove('tv-theater', 'tv-side-open'); document.body.classList.toggle('tv-side-hidden', !!LS.get('tvside', 0)); tvChrome();
  const ar = lang === 'ar';
  app.innerHTML = `<div class="tvx"><div class="tvx-head"><div class="tvx-top"><h1 class="tvx-title">${ar ? 'التلفزيون المباشر' : 'Live TV'}</h1><div class="tvx-search"><input class="field" id="tvSearch" type="search" placeholder="${t('tv_search_ph')}" aria-label="search" autocomplete="off"><button class="tvx-clr" id="tvClr" type="button" aria-label="clear" hidden>✕</button></div><button class="chip tvx-fav" id="tvFavBtn" type="button">♡ ${t('tv_favs_only')}</button></div>`
    + `<div class="chips tvx-tabs" id="tvCC"><a class="chip${cc === 'POP' ? ' on' : ''}" href="#/tv?c=POP">★ ${t('tv_pop')}</a>${chips.map(c => `<a class="chip${cc === c ? ' on' : ''}" href="#/tv?c=${c}">${esc(countryName(c, c))}</a>`).join('')}<a class="chip${cc === 'MAG' ? ' on' : ''}" href="#/tv?c=MAG">${t('tv_mag')}</a><a class="chip${cc === 'AR' ? ' on' : ''}" href="#/tv?c=AR">${t('tv_allarab')}</a><a class="chip${cc === 'W' ? ' on' : ''}" href="#/tv?c=W">${t('tv_world')}</a></div>`
    + `<div class="chips tvx-tabs" id="tvCats"></div></div>`
    + `<div class="tvx-main"><section class="tv-player" id="tvSlot"><div class="tv-screen" id="tvScreen" data-st="idle"><video id="tvVideo" playsinline webkit-playsinline preload="none"></video><div class="tv-live" aria-hidden="true">LIVE</div><div class="tv-idle" id="tvIdle">📺<span>${t('tv_pick')}</span></div><div class="tv-loading" id="tvLoad" hidden><span class="spin"></span><span>${t('connecting')}</span></div><div class="tv-error" id="tvErr" hidden role="alert"><div class="te-ic">📡</div><b id="tvErrT"></b><span id="tvErrS"></span><button class="btn" id="tvErrRetry" type="button">${t('retry')}</button></div>
    <button id="tvTheaterBack" class="tv-tback" type="button" hidden>${ar ? 'العودة للعرض العادي' : 'Exit theater'}</button>
    <div class="tv-bar" id="tvBar" hidden><div class="tv-top"><img id="tvLogo" alt="" width="36" height="36"><div class="tv-meta"><b id="tvName"></b><span id="tvStatus" class="p-status" role="status"></span></div></div>
    <div class="tv-ctl"><button id="tvPrev" class="pbtn ic-dir" type="button" aria-label="${ar ? 'القناة السابقة' : 'Previous channel'}" title="${ar ? 'القناة السابقة ↑' : 'Previous channel ↑'}"></button><button id="tvPlay" class="pbtn big" type="button" aria-label="${ar ? 'تشغيل/إيقاف مؤقت' : 'Play/Pause'}"></button><button id="tvNext" class="pbtn ic-dir" type="button" aria-label="${ar ? 'القناة التالية' : 'Next channel'}" title="${ar ? 'القناة التالية ↓' : 'Next channel ↓'}"></button>
    <button id="tvMute" class="pbtn" type="button" aria-label="${ar ? 'كتم (M)' : 'Mute (M)'}" title="${ar ? 'كتم (M)' : 'Mute (M)'}"></button><input id="tvVol" type="range" min="0" max="1" step="0.01" aria-label="${ar ? 'مستوى الصوت' : 'Volume'}"><span class="tv-sp"></span>
    <button id="tvRetry" class="pbtn txt" hidden type="button">${t('retry')}</button><button id="tvRefresh" class="pbtn" type="button" aria-label="${ar ? 'تحديث البث' : 'Refresh stream'}" title="${ar ? 'تحديث البث' : 'Refresh stream'}"></button><button id="tvFit" class="pbtn" type="button" aria-label="${ar ? 'حجم الفيديو' : 'Video size'}"></button><button id="tvSide" class="pbtn" type="button" aria-label="${ar ? 'قائمة القنوات' : 'Channel list'}" title="${ar ? 'إظهار/إخفاء القنوات' : 'Show/hide channels'}"></button><button id="tvTheater" class="pbtn" type="button" aria-label="${ar ? 'وضع المسرح (T)' : 'Theater mode (T)'}" title="${ar ? 'وضع المسرح (T)' : 'Theater mode (T)'}"></button><button id="tvFull" class="pbtn" type="button" aria-label="${t('tv_full')} (F)" title="${t('tv_full')} (F)"></button><button id="tvStop" class="pbtn" type="button" aria-label="${t('tv_close')}" title="${t('tv_close')}"></button></div></div></div></section>`
    + `<aside class="tvx-panel"><div class="tvx-ph"><b>${ar ? 'القنوات' : 'Channels'}</b><span id="tvCount"></span><button class="tvx-x" id="tvDrawerX" type="button" aria-label="${ar ? 'إغلاق' : 'Close'}">✕</button></div><div id="tvList"></div></aside></div>`
    + `<p class="sub tvx-src">${t('tv_src')}</p></div>`;
  if (keep) { const slot = $('#tvSlot'); if (slot) slot.replaceWith(keep); }
  bindTv();
  const listHost = $('#tvList');
  let codes = null;
  if (cc === 'W') {
    $('#tvCats').innerHTML = `<select class="field" id="tvWorldSel" style="max-width:280px"><option value="">${t('tv_pick_country')}</option>${WORLD.map(c => `<option value="${c[0]}">${esc(lang === 'ar' ? c[1] : c[2])}</option>`).join('')}</select>`;
    $('#tvWorldSel').onchange = e => { if (e.target.value) location.hash = '#/tv?c=' + e.target.value; };
    listHost.innerHTML = '';
    return;
  }
  if (cc === 'MAG') codes = TV_MAGHREB;
  else if (cc === 'AR') codes = ['EG', 'SA', ...ARAB.map(c => c[0])];
  else if (/^[A-Z]{2}$/.test(cc)) codes = [cc];
  else codes = ['EG'];
  listHost.innerHTML = skeleton(8);
  try {
    tvChans = cc === 'POP' ? TV_FEATURED.map((c, i) => ({ ...c, _i: i, cats: c.cats.slice(), urls: c.urls.slice() })).sort((a, b) => tvRank(a) - tvRank(b) || a._i - b._i) : await tvLoad(codes);
    const cats = [...new Set(tvChans.flatMap(c => c.cats))].sort(tvCatOrd);
    $('#tvCats').innerHTML = `<a class="chip on" data-tvcat="">${t('f_all')}</a>` + cats.map(x => `<a class="chip" data-tvcat="${esc(x)}">${esc(tvCatLabel(x))}</a>`).join('');
    renderTvGrid();
  } catch {
    listHost.innerHTML = `<div class="msg err">${t('api_err')}<div style="margin-top:12px"><button class="btn" id="tvRetryLoad">${t('retry')}</button></div></div>`;
    const rb = $('#tvRetryLoad'); if (rb) rb.onclick = () => pageTv();
  }
}

/* ---------- router ---------- */
let podLoading = null;
function loadPodcasts(seg) {
  app.innerHTML = '<div class="wrap" style="padding:60px 0;text-align:center;color:var(--mut)">…</div>';
  if (!podLoading) podLoading = new Promise((ok, no) => {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'podcasts.css?v=20261201b'; document.head.appendChild(l);
    const s = document.createElement('script'); s.src = 'podcasts.js?v=20261201d'; s.onload = ok; s.onerror = () => { podLoading = null; no(); }; document.head.appendChild(s);
  });
  podLoading.then(() => { if ((location.hash || '').replace(/^#\/?/, '').startsWith('podcasts')) window.YLPod.render(seg); })
    .catch(() => { app.innerHTML = '<div class="wrap" style="padding:60px 0;text-align:center;color:var(--mut)">تعذر تحميل قسم البودكاست الآن. حاول مرة أخرى.</div>'; });
}
function route() {
  window.__wasTv = document.body.classList.contains('tv-page'); document.body.classList.remove('tv-page'); ['tvBN', 'tvRailBtn'].forEach(i => { const x = document.getElementById(i); if (x) x.remove(); });
  const h = location.hash || '#/';
  const path = h.slice(1).split('?')[0];
  const seg = path.split('/').filter(Boolean);
  document.querySelectorAll('.nav a').forEach(a => a.classList.toggle('on', a.dataset.r === seg[0] || (a.dataset.r === 'arab' && seg[0] === 'gulf')));
  $('#nav').classList.remove('open'); $('#burger').setAttribute('aria-expanded', 'false');
  scrollTo(0, 0);
  const r = seg[0] || 'home';
  if (r === 'home') pageHome();
  else if (r === 'country') { const cc = (seg[1] || '').toUpperCase(); (cc === 'EG' || cc === 'SA' || /^[A-Z]{2}$/.test(cc)) ? pageCountry(cc) : pageHome(); }
  else if (r === 'gulf') pageCountry('GULF');
  else if (r === 'arab') pageGroup('arab');
  else if (r === 'world') pageGroup('world');
  else if (r === 'categories') pageCategories();
  else if (r === 'tag') pageTag(decodeURIComponent(seg[1] || ''));
  else if (r === 'search') pageSearch();
  else if (r === 'favorites') pageFavorites();
  else if (r === 'station') pageStation(seg[1]);
  else if (r === 'app') app.innerHTML = pageHead(t('app_h'), '') + appPromo();
  else if (r === 'tv') pageTv();
  else if (r === 'podcasts') loadPodcasts(seg);
  else if (r === 'about' || r === 'privacy' || r === 'disclaimer') app.innerHTML = `<div class="prose">${STATIC[r]()}</div>`;
  else pageHome();
}
addEventListener('hashchange', route);

/* ---------- player ---------- */
const audio = $('#audio'), player = $('#player');
let cur = null, hls = null, tryIdx = 0, urls = [], stallT = null, userPaused = false;
const setStatus = (k, cls, raw) => { const e = $('#pStatus'); e.textContent = raw || t(k); e.className = 'p-status ' + (cls || ''); e.dataset.k = k; };
function cleanup() { clearTimeout(stallT); if (hls) { hls.destroy(); hls = null; } }
function playStation(s) {
  try { if (window.YLPod && window.YLPod.close) window.YLPod.close(); } catch (e) {}
  tvStop();
  cur = s; reg.set(s.stationuuid, s); userPaused = false;
  player.hidden = false;
  $('#pName').textContent = (s.name || '').trim(); $('#pName').href = '#/station/' + s.stationuuid; $('#pPage').href = '#/station/' + s.stationuuid;
  const lg = $('#pLogo'); const ch = ((s.name || '?').trim().charAt(0) || '?').toUpperCase(); const ph = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44"><defs><linearGradient id="g"><stop offset="0" stop-color="#8b5cf6"/><stop offset="1" stop-color="#3b82f6"/></linearGradient></defs><rect width="44" height="44" rx="10" fill="url(#g)"/><text x="22" y="30" font-size="22" font-family="sans-serif" font-weight="700" fill="#fff" text-anchor="middle">${ch.replace(/[<>&]/g,'')}</text></svg>`); lg.src = ph; lg.style.visibility = 'visible';
  if (s.favicon && /^https?:/.test(s.favicon)) { lg.referrerPolicy = 'no-referrer'; lg.onerror = () => { lg.onerror = null; lg.src = ph; }; lg.src = s.favicon; }
  recents = [snap(s), ...recents.filter(x => x.stationuuid !== s.stationuuid)].slice(0, 12); LS.set('recents', recents);
  urls = [...new Set([...(s.__sources || []), s.url_resolved, s.url].filter(Boolean))]; tryIdx = 0;
  fetch(`https://${(hosts || FALLBACK_HOSTS)[0]}/json/url/${encodeURIComponent(s.stationuuid)}`, { mode: 'no-cors' }).catch(() => {}); // polite click count
  attempt();
  document.querySelectorAll('[data-card]').forEach(c => c.classList.toggle('now', c.dataset.card === s.stationuuid));
  syncFavUI();
  setMediaSession(s, 'radio');
}
// Browser blocked play() (no user gesture): wait for a tap instead of reporting a network failure.
function needTap() { if (ylInt.active) { ylInt.blocked(); return; } clearTimeout(stallT); userPaused = true; setStatus('stopped', ''); player.classList.remove('playing'); $('#pPlay').textContent = '▶'; $('#pPlay').setAttribute('aria-label', t('play')); setPst('paused'); }
function attempt() {
  cleanup(); $('#pRetry').hidden = true;
  const u = urls[tryIdx];
  if (!u) return fail();
  if (location.protocol === 'https:' && u.startsWith('http:')) { // blocked mixed content: skip to next url if any
    if (tryIdx < urls.length - 1) { tryIdx++; return attempt(); }
    return fail('fail_mixed');
  }
  setStatus(tryIdx ? 'fallback' : 'connecting', 'load'); player.classList.remove('playing'); $('#pPlay').textContent = '⏳'; setPst('loading');
  const isHls = /\.m3u8(\?|$)/i.test(u) || (cur.codec || '').toUpperCase() === 'HLS' || cur.hls === 1;
  audio.removeAttribute('src');
  if (isHls && !audio.canPlayType('application/vnd.apple.mpegurl')) {
    const mine = cur; const myTry = tryIdx;
    loadHls().then(() => {
      if (cur !== mine || tryIdx !== myTry) return;
      if (!window.Hls || !Hls.isSupported()) return next();
      hls = new Hls({ lowLatencyMode: false });
      let hn = 0; hls.on(Hls.Events.ERROR, (_, d) => { if (!d.fatal) return; if (d.type === Hls.ErrorTypes.NETWORK_ERROR && hn++ < 6) { setTimeout(() => { if (hls) hls.startLoad(); }, 1500); } else if (d.type === Hls.ErrorTypes.MEDIA_ERROR && hn++ < 6) hls.recoverMediaError(); else next(); });
      hls.loadSource(u); hls.attachMedia(audio);
      const p2 = audio.play(); if (p2 && p2.catch) p2.catch(e => { if (e && e.name === 'NotAllowedError') needTap(); });
    }).catch(() => next());
  } else audio.src = u;
  stallT = setTimeout(() => { if (audio.readyState < 3 && !userPaused) next(); }, 25000);
  const p = audio.play(); if (p && p.catch) p.catch(e => { if (e && e.name === 'NotAllowedError') needTap(); });
}
let hlsP = null;
function loadHls() { // hls.js is loaded only when an HLS stream needs it
  if (window.Hls) return Promise.resolve();
  return hlsP || (hlsP = new Promise((res, rej) => { const e = document.createElement('script'); e.src = 'https://cdn.jsdelivr.net/npm/hls.js@1/dist/hls.min.js'; e.onload = res; e.onerror = () => { hlsP = null; rej(new Error('hls')); }; document.head.appendChild(e); }));
}
function next() { cleanup(); if (tryIdx < urls.length - 1) { tryIdx++; attempt(); } else fail(); }
function fail(k) { cleanup(); audio.removeAttribute('src'); audio.load(); setStatus('fail', 'err', t(k || 'fail')); player.classList.remove('playing'); $('#pPlay').textContent = '▶'; $('#pRetry').hidden = false; setPst('failed'); }
audio.addEventListener('playing', () => { clearTimeout(stallT); setStatus('live', 'ok'); player.classList.add('playing'); $('#pPlay').textContent = '⏸'; $('#pPlay').setAttribute('aria-label', t('pause')); setPst('playing'); });
audio.addEventListener('waiting', () => { if (cur && !userPaused) { setStatus('buffering', 'load'); player.classList.remove('playing'); setPst('loading'); } });
audio.addEventListener('pause', () => { if (!audio.src && !hls) return; if (userPaused) { setStatus('stopped', ''); player.classList.remove('playing'); $('#pPlay').textContent = '▶'; $('#pPlay').setAttribute('aria-label', t('play')); setPst('paused'); } });
audio.addEventListener('error', () => { if (cur && audio.getAttribute('src')) next(); });
// Keep radio playing in the background: reconnect on stalls, resume after the OS pauses us.
let waitT = null, recon = 0;
const clearWatch = () => { clearTimeout(waitT); waitT = null; };
const startWatch = () => { if (waitT || !cur || userPaused) return; waitT = setTimeout(() => { waitT = null; if (!cur || userPaused) return; if (audio.readyState >= 3 && !audio.paused) return; if (recon < ((window.YLC && YLC.cfg.player && YLC.cfg.player.reconnectMax) ?? 8)) { recon++; attempt(); } else { recon = 0; if (window.YLC && YLC.cfg.player && YLC.cfg.player.autoFallback === false) fail(); else next(); } }, 12000); };
const msState = st => { try { if ('mediaSession' in navigator) navigator.mediaSession.playbackState = st; } catch {} };
let msKind = 'radio';
function msResume() {
  if (msKind === 'tv') { const v = $('#tvVideo'); if (!v || !tvCur) return; tvUserPaused = false; $('#tvPlay').textContent = '⏸'; if (!v.src && !tvHls) tvAttempt(); else v.play().catch(() => tvAttempt()); }
  else { userPaused = false; if (!audio.src && !hls) attempt(); else audio.play().catch(() => attempt()); }
}
function msHalt() {
  if (msKind === 'tv') { const v = $('#tvVideo'); tvUserPaused = true; if (v) v.pause(); const b = $('#tvPlay'); if (b) b.textContent = '▶'; }
  else { userPaused = true; clearWatch(); audio.pause(); }
}
window.ylPlay = msResume; window.ylPause = msHalt; // called by the Android app notification buttons
function setMediaSession(s, kind) {
  msKind = kind || 'radio';
  if (!('mediaSession' in navigator)) return;
  const ms = navigator.mediaSession, icon = new URL('icon-512.png', location.href).href;
  try { ms.metadata = new MediaMetadata({ title: (s.name || '').trim(), artist: 'يوسف لايف', album: 'Yusuf Live', artwork: [{ src: icon, sizes: '512x512', type: 'image/png' }] }); } catch {}
  [['play', msResume], ['pause', msHalt], ['stop', msHalt]].forEach(([a, f]) => { try { ms.setActionHandler(a, f); } catch {} });
}
const ylNotify = (on, ttl) => { try { if (window.YLAndroid) YLAndroid.state(on ? 1 : 0, ttl || (cur && cur.name) || ''); } catch {} }; // Android app: keep a foreground service while playing
audio.addEventListener('playing', () => { clearWatch(); recon = 0; msState('playing'); ylNotify(true); });
audio.addEventListener('waiting', startWatch);
audio.addEventListener('stalled', startWatch);
audio.addEventListener('ended', () => { if (cur && !userPaused) { recon = 0; attempt(); } });
audio.addEventListener('pause', () => {
  msState('paused');
  if (cur && userPaused) ylNotify(false);
  if (!cur || userPaused || (!audio.src && !hls)) return;
  setTimeout(() => { if (cur && !userPaused && audio.paused && !ylInt.active) audio.play().catch(() => startWatch()); }, 400); // paused by the system, not by the user
});
window.ylPausePlayers = () => { try { if (cur && !audio.paused) { userPaused = true; clearWatch(); audio.pause(); } } catch (e) {} try { const v = document.getElementById('tvVideo'); if (v && !v.paused) { if (typeof tvUserPaused !== 'undefined') tvUserPaused = true; v.pause(); } } catch (e) {} };
const wake = () => { if (!cur || userPaused || ylInt.active) return; if (audio.paused) audio.play().catch(() => attempt()); else if (audio.readyState < 3) startWatch(); };
document.addEventListener('visibilitychange', wake);
window.addEventListener('online', () => { if (cur && !userPaused) { recon = 0; attempt(); } });
window.addEventListener('pageshow', wake);
/* ---- Audio interruption (phone calls, system pauses) and automatic recovery ---- */
const ylInt = (() => {
  const S = { active: false, hold: false, blockedUi: false, why: '', station: null, url: '', at: 0, resuming: false, timer: null, tries: 0, btn: null, hid: null };
  const ui = () => {
    if (S.btn) return S.btn;
    const b = document.createElement('button'); b.id = 'ylResume'; b.type = 'button'; b.hidden = true; b.textContent = 'اضغط لاستئناف الاستماع';
    b.setAttribute('style', 'position:fixed;left:50%;transform:translateX(-50%);bottom:92px;z-index:70;padding:10px 18px;border-radius:999px;border:1px solid #a78bfa88;background:#1b1740f2;color:#fff;font-weight:600;font-size:.95rem;cursor:pointer;box-shadow:0 6px 20px #0008');
    b.onclick = () => { if (!cur) return clear(); userPaused = false; S.blockedUi = false; hide(); resumeNow(true); };
    document.body.appendChild(b); return S.btn = b;
  };
  const show = () => { ui().hidden = false; };
  const hide = () => { if (S.btn) S.btn.hidden = true; };
  const stopT = () => { clearTimeout(S.timer); S.timer = null; };
  function clear() { S.active = false; S.hold = false; S.blockedUi = false; S.resuming = false; S.tries = 0; stopT(); hide(); try { sessionStorage.removeItem('yl_int'); } catch (e) {} }
  function begin(why) {
    if (S.active || !cur || userPaused) return false;
    if (!audio.src && !hls) return false;
    S.active = true; S.why = why; S.station = cur.stationuuid; S.url = audio.currentSrc || urls[tryIdx] || ''; S.at = Date.now(); S.tries = 0;
    try { sessionStorage.setItem('yl_int', JSON.stringify({ s: S.station, u: S.url, at: S.at, why })); } catch (e) {}
    clearWatch(); clearTimeout(stallT);
    if (!audio.paused) { try { audio.pause(); } catch (e) {} }
    return true;
  }
  function blocked() { // autoplay policy refused the resume: ask for one tap
    if (!S.active) return; S.resuming = false; S.blockedUi = true; stopT();
    setStatus('stopped', ''); player.classList.remove('playing'); $('#pPlay').textContent = '▶'; $('#pPlay').setAttribute('aria-label', t('play')); setPst('paused');
    show();
  }
  function resumeNow(manual) {
    if (S.resuming || !cur) return;
    if (!manual && (userPaused || cur.stationuuid !== S.station)) return clear();
    if (!audio.paused && audio.readyState >= 2) return clear();
    S.resuming = true; setTimeout(() => { S.resuming = false; }, 8000);
    const gap = Date.now() - S.at;
    if (gap > 20000 || (!audio.src && !hls)) { userPaused = false; attempt(); return; } // live stream: reconnect the same stream instead of playing a stale buffer
    userPaused = false;
    const p = audio.play();
    if (p && p.catch) p.catch(e => { S.resuming = false; if (e && e.name === 'NotAllowedError') blocked(); });
  }
  function schedule(ms) {
    stopT(); if (!S.active || S.hold || S.blockedUi) return;
    S.timer = setTimeout(() => {
      S.timer = null;
      if (!S.active) return;
      if (userPaused || !cur || cur.stationuuid !== S.station) return clear();
      if (!audio.paused && audio.readyState >= 2) return clear();
      if (S.hold) return;
      if (S.tries++ >= 7) return blocked(); // about 4 minutes of quiet retries, then ask for a tap
      resumeNow(false); schedule(Math.min(30000, 3000 * Math.pow(2, S.tries - 1)));
    }, ms);
  }
  function end(why) { // interruption is over: resume once
    if (!S.active) return;
    S.hold = false; if (S.blockedUi) return;
    resumeNow(false); schedule(4000);
  }
  // 1) Audio Session API (feature-detected, experimental)
  try {
    const as = navigator.audioSession;
    if (as && as.addEventListener) as.addEventListener('statechange', () => {
      const st = as.state;
      if (st === 'interrupted') { if (!S.active) begin('audiosession'); S.hold = true; stopT(); }
      else if (st === 'active') end('audiosession');
    });
  } catch (e) {}
  // 2) A pause the user did not ask for (call banner, other app took audio focus)
  audio.addEventListener('pause', () => {
    if (S.active || userPaused || !cur || audio.ended || audio.readyState < 2 || (!audio.src && !hls)) return;
    if (begin('pause')) schedule(3000);
  });
  audio.addEventListener('playing', () => { if (S.active) clear(); });
  // 3) Visibility fallback: remember what was playing; never pause just because the app is backgrounded (radio keeps playing in the background)
  const hidden = () => { if (cur && !userPaused && !audio.paused) S.hid = { s: cur.stationuuid, at: Date.now() }; };
  const shown = () => { S.hid = null; if (S.active && !S.hold && !S.blockedUi) { resumeNow(false); schedule(4000); } };
  document.addEventListener('visibilitychange', () => { document.visibilityState === 'hidden' ? hidden() : shown(); });
  window.addEventListener('pagehide', hidden);
  window.addEventListener('pageshow', shown);
  window.addEventListener('focus', shown);
  return { begin, end, blocked, clear, get active() { return S.active; }, get hold() { return S.hold; }, get state() { return { active: S.active, hold: S.hold, blockedUi: S.blockedUi, why: S.why, station: S.station, tries: S.tries }; } };
})();
$('#pPlay').onclick = () => {
  if (!cur) return;
  if (!$('#pRetry').hidden) return attempt();
  if (audio.paused) { userPaused = false; if (!audio.src && !hls) attempt(); else audio.play().catch(() => attempt()); } else { userPaused = true; audio.pause(); }
};
$('#pRetry').onclick = () => { tryIdx = 0; attempt(); };
const vol = $('#pVol'); vol.value = LS.get('vol', 0.8); audio.volume = +vol.value;
let muted = false;
const volIcon = () => $('#pMute').textContent = (muted || audio.volume === 0) ? '🔇' : audio.volume < .5 ? '🔉' : '🔊';
vol.oninput = () => { audio.volume = +vol.value; muted = false; audio.muted = false; LS.set('vol', +vol.value); volIcon(); };
$('#pMute').onclick = () => { muted = !muted; audio.muted = muted; volIcon(); };
$('#pFav').onclick = () => cur && toggleFav(cur);
volIcon();

/* ---------- global events ---------- */
document.addEventListener('click', e => {
  const p = e.target.closest('[data-play]'); if (p) { const s = reg.get(p.dataset.play); if (s) { if (cur && cur.stationuuid === s.stationuuid && !audio.paused) { userPaused = true; audio.pause(); } else playStation(s); } return; }
  const f = e.target.closest('[data-fav]'); if (f) { const s = reg.get(f.dataset.fav); if (s) toggleFav(s); return; }
  const tf = e.target.closest('[data-tvfav]'); if (tf) { const c = tvReg.get(tf.dataset.tvfav); if (c) toggleTvFav(c); return; }
  const tp = e.target.closest('[data-tvplay]'); if (tp) { const c = tvReg.get(tp.dataset.tvplay); if (c) tvPlay(c); return; }
  const tc = e.target.closest('[data-tvcat]'); if (tc) { tvCat = tc.dataset.tvcat; tvShown = 40; document.querySelectorAll('[data-tvcat]').forEach(x => x.classList.toggle('on', x === tc)); renderTvGrid(); }
});
$('#burger').onclick = () => { const o = $('#nav').classList.toggle('open'); $('#burger').setAttribute('aria-expanded', o); };
$('#langbtn').onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; LS.set('lang', lang); applyLang(); if (cur) { $('#pPage').textContent = t('station_page'); if ($('#pStatus').dataset.k) setStatus($('#pStatus').dataset.k, $('#pStatus').className.replace('p-status', '').trim()); } route(); syncFavUI(); };

/* search box with suggestions */
const q = $('#q'), sg = $('#sugg');
let tagNames = null;
const suggest = debounce(async () => {
  const v = q.value.trim(); if (v.length < 2) { sg.hidden = true; return; }
  const items = [];
  try {
    const [st, tags] = await Promise.all([stationsSearch({ name: v, limit: 5 }), tagNames ? tagNames : (tagNames = api('/json/tags', { order: 'stationcount', reverse: true, hidebroken: true, limit: 500 }, { ttl: 6 * 3600e3 }))]);
    st.forEach(s => { keep([s]); items.push({ l: (s.name || '').trim(), s: `${t('sugg_st')} · ${countryName(s.countrycode, s.country)}`, h: '#/station/' + s.stationuuid }); });
    tags.filter(x => x.name.toLowerCase().includes(v.toLowerCase())).slice(0, 3).forEach(x => items.push({ l: x.name, s: `${t('sugg_tag')} · ${x.stationcount}`, h: '#/tag/' + encodeURIComponent(x.name) }));
    const counts = await countryCounts().catch(() => ({}));
    [...ARAB, ...WORLD, ['EG', 'مصر', 'Egypt'], ['SA', 'السعودية', 'Saudi Arabia']].filter(c => (c[1].includes(v) || c[2].toLowerCase().includes(v.toLowerCase())) && counts[c[0]] > 0).slice(0, 2).forEach(c => items.push({ l: lang === 'ar' ? c[1] : c[2], s: t('sugg_c'), h: '#/country/' + c[0] }));
  } catch {}
  if (q.value.trim() !== v) return;
  sg.innerHTML = items.map((i, n) => `<li data-h="${esc(i.h)}" data-n="${n}"><span>${esc(i.l)}</span><small>${esc(i.s)}</small></li>`).join('');
  sg.hidden = !items.length;
}, 300);
q.addEventListener('input', suggest);
q.addEventListener('keydown', e => {
  const lis = [...sg.children]; let i = lis.findIndex(x => x.classList.contains('act'));
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!lis.length) return; lis[i]?.classList.remove('act'); i = e.key === 'ArrowDown' ? (i + 1) % lis.length : (i <= 0 ? lis.length - 1 : i - 1); lis[i].classList.add('act'); }
  else if (e.key === 'Escape') sg.hidden = true;
  else if (e.key === 'Enter' && i >= 0) { e.preventDefault(); location.hash = lis[i].dataset.h; sg.hidden = true; }
});
sg.addEventListener('mousedown', e => { const li = e.target.closest('li'); if (li) { e.preventDefault(); location.hash = li.dataset.h; sg.hidden = true; q.blur(); } });
document.addEventListener('click', e => { if (!e.target.closest('#hsearch')) sg.hidden = true; });
$('#hsearch').onsubmit = e => { e.preventDefault(); const v = q.value.trim(); if (v) { sg.hidden = true; location.hash = '#/search?q=' + encodeURIComponent(v); } };

/* init */
try { localStorage.removeItem('rw_entry'); } catch {}
applyLang();
route();
})();

/* ---------- visitor + download counters (GoatCounter, with display base) ---------- */
(() => {
  const GC = 'https://yusuflive.goatcounter.com/counter/';
  const BASE = { vis: 2030, dl: 777 };
  const val = {};
  const num = j => parseInt(String((j && (j.count_unique || j.count)) || '0').replace(/\D/g, ''), 10) || 0;
  const L = () => (document.documentElement.lang || 'ar').slice(0, 2);
  const fmt = n => n.toLocaleString(L() === 'ar' ? 'ar-EG' : 'en-US');
  function paint() {
    const v = document.getElementById('visStat'), d = document.getElementById('dlStat');
    if (v && val.vis != null) { const s = (L() === 'ar' ? 'الزوار: ' : 'Visitors: ') + fmt(BASE.vis + val.vis); if (v.textContent !== s) v.textContent = s; v.hidden = false; }
    if (d && val.dl != null) { const s = (L() === 'ar' ? 'التحميلات: ' : 'Downloads: ') + fmt(BASE.dl + val.dl); if (d.textContent !== s) d.textContent = s; d.hidden = false; }
  }
  function load(key, path) {
    fetch(GC + path + '.json').then(r => r.ok ? r.json() : { count: '0' }).then(j => { val[key] = num(j); paint(); }).catch(() => {});
  }
  load('vis', 'TOTAL');
  load('dl', 'download-apk');
  new MutationObserver(paint).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href$="yusuf-live.apk"]');
    if (!a) return;
    if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: 'download-apk', title: 'APK download', event: true });
    if (val.dl != null) { val.dl++; paint(); }
  });
})();
