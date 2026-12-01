#!/usr/bin/env python3
"""Builds data/*.json for the Arabic podcast section of Yusuf Live.
Sources: Apple Podcasts charts + iTunes Search API (no key), episode data from each show's own RSS feed.
Optional: Podcast Index (set env PODCASTINDEX_KEY and PODCASTINDEX_SECRET) adds more Arabic shows.
Only Arabic-language shows (checked from the RSS <language>), https audio only. Never invents data."""
import json, os, re, sys, time, hashlib, urllib.request, urllib.parse, html
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
UA = 'YusufLivePodcastBot/1.0 (+https://yusuflive.github.io/)'
STORES = {'eg':'EG','sa':'SA','ae':'AE','kw':'KW','qa':'QA','bh':'BH','om':'OM','jo':'JO','lb':'LB','iq':'IQ','ma':'MA','dz':'DZ','tn':'TN','ye':'YE'}
TOPIC_TERMS = {
 'news': ['اخبار','نشرة اخبار','تحليل سياسي'], 'tech': ['تقنية','ذكاء اصطناعي','برمجة'],
 'business': ['ريادة اعمال','استثمار','مشاريع'], 'leadership': ['القيادة','الادارة','تطوير الذات'],
 'culture': ['ثقافة','مجتمع','فلسفة'], 'education': ['تعليم','تعلم','لغة'],
 'history': ['تاريخ','حضارات'], 'science': ['علوم','فضاء','فيزياء'], 'health': ['صحة','طب','تغذية'],
 'sports': ['رياضة','كرة القدم'], 'stories': ['قصص','حكايات','جريمة'], 'fun': ['كوميدي','ترفيه','مقابلات'],
 'islamic': ['قرآن كريم','محاضرات اسلامية','تفسير'],
}
CAT_MAP = [  # RSS/iTunes category keyword -> topic
 (r'news|politic', 'news'), (r'technolog', 'tech'), (r'entrepreneur|investing|marketing|careers|business', 'business'),
 (r'management|leadership|self-improvement|mental', 'leadership'), (r'society|culture|philosoph|relationship', 'culture'),
 (r'education|language|courses|how to|learning', 'education'), (r'history', 'history'), (r'science|nature|astronom|physics|math', 'science'),
 (r'health|fitness|medicine|nutrition', 'health'), (r'sport|football|soccer', 'sports'),
 (r'fiction|true crime|kids|stories', 'stories'), (r'comedy|tv|film|music|leisure|arts', 'fun'), (r'islam', 'islamic'),
]
REL_BLOCK = re.compile(r'\b(christian\w*|gospel|bible|biblical|church(es)?|catholic\w*|jesus|coptic|evangelic\w*|pentecost\w*|baptist|sermon)\b|مسيحي|كنيس|الكتاب المقدس|إنجيل|انجيل|يسوع|قداس', re.I)

def get(url, timeout=20, tries=3, maxb=3_000_000):
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': '*/*'})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read(maxb)
        except Exception as e:
            last = e; time.sleep(1 + i)
    raise last

def jget(url, **kw):
    return json.loads(get(url, **kw).decode('utf-8', 'replace'))

def strip(s, n):
    s = re.sub(r'<[^>]+>', ' ', html.unescape(s or '')); s = re.sub(r'\s+', ' ', s).strip()
    return s[:n]

def dur(s):
    s = (s or '').strip()
    if not s: return 0
    try:
        p = [float(x) for x in s.split(':')]
        t = 0
        for x in p: t = t * 60 + x
        return int(t)
    except Exception: return 0

DENY = {'1768661838'}  # removed upstream (audio 404)
EXTRA = [('1852573379', 'https://media.podeo.co/rss/MjI3NTY'), ('1854738274', 'https://media.podeo.co/rss/MjI3NDY'), ('1852589062', 'https://media.podeo.co/rss/MjI3NTI')]  # Yasser Al-Huzaimi official podcasts
cands = {}  # collectionId -> info
def add(cid, name, artist, art, feed, link, country=None, rank=None, topic=None):
    c = cands.setdefault(str(cid), {'id': str(cid), 'title': name, 'publisher': artist, 'image': art, 'feed': feed, 'link': link, 'charts': {}, 'topics': set()})
    if feed and not c.get('feed'): c['feed'] = feed
    if art and not c.get('image'): c['image'] = art
    if country and rank: c['charts'][country] = min(rank, c['charts'].get(country, 999))
    if topic: c['topics'].add(topic)

def _chart(item):
    cc, code = item
    try:
        d = jget(f'https://rss.marketingtools.apple.com/api/v2/{cc}/podcasts/top/50/podcasts.json', timeout=12, tries=2)
        return code, d['feed']['results']
    except Exception as e:
        print('chart fail', cc, type(e).__name__); return code, []

def charts():
    with ThreadPoolExecutor(8) as ex: out = list(ex.map(_chart, STORES.items()))
    for code, res in out:
        for i, r in enumerate(res):
            add(r['id'], r.get('name'), r.get('artistName'), r.get('artworkUrl100'), None, r.get('url'), code, i + 1)
        print('chart', code, len(res))

def _search(job):
    topic, term, cc = job
    try:
        q = urllib.parse.urlencode({'term': term, 'media': 'podcast', 'entity': 'podcast', 'limit': 25, 'country': cc})
        return topic, jget('https://itunes.apple.com/search?' + q, timeout=12, tries=2).get('results', [])
    except Exception as e:
        print('search fail', term, cc, type(e).__name__); return topic, []

def searches():
    quick = os.environ.get('QUICK')
    jobs = [(tp, t, cc) for tp, ts in TOPIC_TERMS.items() for t in (ts[:1] if quick else ts) for cc in (('eg',) if quick else ('eg', 'sa'))]
    with ThreadPoolExecutor(6) as ex: out = list(ex.map(_search, jobs))
    for topic, res in out:
        for r in res:
            add(r['collectionId'], r.get('collectionName'), r.get('artistName'), r.get('artworkUrl600') or r.get('artworkUrl100'), r.get('feedUrl'), r.get('collectionViewUrl'), topic=topic)

def lookups():
    ids = [c['id'] for c in cands.values() if not c.get('feed')]
    for i in range(0, len(ids), 100):
        try:
            d = jget('https://itunes.apple.com/lookup?entity=podcast&id=' + ','.join(ids[i:i + 100]), timeout=30)
            for r in d.get('results', []):
                c = cands.get(str(r.get('collectionId')))
                if c:
                    c['feed'] = r.get('feedUrl'); c['image'] = r.get('artworkUrl600') or c['image']; c['link'] = r.get('collectionViewUrl') or c['link']
        except Exception as e:
            print('lookup fail', type(e).__name__)

def podcastindex():
    k, s = os.environ.get('PODCASTINDEX_KEY'), os.environ.get('PODCASTINDEX_SECRET')
    if not (k and s): print('podcastindex: no key, skipped'); return
    n = 0
    for topic, terms in TOPIC_TERMS.items():
        for term in terms[:2]:
            try:
                ts = str(int(time.time()))
                h = {'User-Agent': UA, 'X-Auth-Key': k, 'X-Auth-Date': ts, 'Authorization': hashlib.sha1((k + s + ts).encode()).hexdigest()}
                u = 'https://api.podcastindex.org/api/1.0/search/byterm?max=30&q=' + urllib.parse.quote(term)
                with urllib.request.urlopen(urllib.request.Request(u, headers=h), timeout=20) as r:
                    d = json.loads(r.read())
                for f in d.get('feeds', []):
                    if str(f.get('language', '')).lower().startswith('ar') and f.get('url'):
                        add('pi' + str(f['id']), f.get('title'), f.get('author'), f.get('image') or f.get('artwork'), f.get('url'), f.get('link'), topic=topic); n += 1
            except Exception as e:
                print('pi fail', type(e).__name__)
    print('podcastindex added', n)

def txt(el, tag):
    x = el.find(tag)
    return (x.text or '').strip() if x is not None and x.text else ''

NS_IT = '{http://www.itunes.com/dtds/podcast-1.0.dtd}'
def parse_feed(c):
    try:
        raw = get(c['feed'], timeout=15, tries=2, maxb=2_500_000)
        root = ET.fromstring(raw)
    except Exception:
        return None
    ch = root.find('channel')
    if ch is None: return None
    lang = (txt(ch, 'language') or '').lower()
    if not lang.startswith('ar'): return None
    title = c['title'] or txt(ch, 'title')
    desc = strip(txt(ch, 'description') or txt(ch, NS_IT + 'summary'), 400)
    cats = [e.get('text', '') for e in ch.iter(NS_IT + 'category')]
    blob = ' '.join([title or '', desc, ' '.join(cats)])
    if REL_BLOCK.search(blob): return None
    topics = set(c['topics'])
    for cat in cats:
        for rx, tp in CAT_MAP:
            if re.search(rx, cat, re.I): topics.add(tp)
    img = ch.find(NS_IT + 'image')
    image = (img.get('href') if img is not None else '') or c.get('image') or ''
    if not image.startswith('https://'): image = (c.get('image') or '') if (c.get('image') or '').startswith('https://') else ''
    eps = []
    for it in ch.findall('item'):
        enc = it.find('enclosure')
        url = enc.get('url', '') if enc is not None else ''
        if not url.startswith('https://'): continue
        d = txt(it, 'pubDate'); ts = 0
        try: ts = int(parsedate_to_datetime(d).timestamp())
        except Exception: pass
        ei = it.find(NS_IT + 'image')
        eimg = ei.get('href') if ei is not None else ''
        eps.append({'t': strip(txt(it, 'title'), 160), 'd': strip(txt(it, 'description') or txt(it, NS_IT + 'summary'), 260), 'ts': ts,
                    'dur': dur(txt(it, NS_IT + 'duration')), 'u': url, 'type': enc.get('type', ''), 'img': eimg if (eimg or '').startswith('https://') else '',
                    'l': txt(it, 'link') if txt(it, 'link').startswith('http') else ''})
        if len(eps) >= 40: break
    if not eps: return None
    seen = set(); out = []
    for e in eps:
        k = (e['u'], e['t'])
        if k in seen: continue
        seen.add(k); out.append(e)
    out.sort(key=lambda e: -e['ts'])
    out = out[:30]
    return {'id': c['id'], 'title': strip(title, 120), 'publisher': strip(c.get('publisher') or txt(ch, NS_IT + 'author'), 80), 'desc': desc,
            'image': image, 'lang': lang, 'link': c.get('link') or txt(ch, 'link'), 'feed': c['feed'], 'charts': c['charts'], 'topics': sorted(topics),
            'latest': out[0]['ts'], 'n': len(out)}, out

def audio_ok(r):
    """Return (ok, status). Only definite failures (404/410/403/401) exclude a show; timeouts keep it."""
    if not r or not r[1]: return False, 'no-episodes'
    u = r[1][0]['u']
    rq = urllib.request.Request(u, headers={'Range': 'bytes=0-1023', 'User-Agent': 'Mozilla/5.0'})
    for i in range(2):
        try:
            with urllib.request.urlopen(rq, timeout=15) as x:
                return (x.status in (200, 206)), x.status
        except urllib.error.HTTPError as e:
            if e.code in (404, 410, 403, 401): return False, e.code
            if i: return True, e.code
        except Exception:
            if i: return True, 'unreachable-kept'
    return True, 'unknown'

def main():
    os.makedirs(OUT, exist_ok=True)
    prev = {}
    try: prev = json.load(open(os.path.join(OUT, 'shows.json'), encoding='utf-8'))
    except Exception: pass
    for fn in (charts, searches, podcastindex, lookups):
        try: fn()
        except Exception as ex: print('source failed', fn.__name__, repr(ex)[:120])
    for _d in DENY: cands.pop(_d, None)
    for _id, _feed in EXTRA:
        add(_id, None, 'ياسر الحزيمي', None, _feed, 'https://podcasts.apple.com/podcast/id' + _id, topic='education')
    todo = [c for c in cands.values() if c.get('feed') and str(c['feed']).startswith('http')]
    print('candidates', len(cands), 'with feed', len(todo))
    with ThreadPoolExecutor(10) as ex: res = list(ex.map(parse_feed, todo))
    with ThreadPoolExecutor(16) as ex: chk = list(ex.map(audio_ok, res))
    excluded = []
    for r, (ok, st) in zip(res, chk):
        if r and not ok: excluded.append({'id': r[0]['id'], 'title': r[0]['title'], 'status': st})
    res = [r if (r is None or ok) else None for r, (ok, st) in zip(res, chk)]
    print('excluded (audio unreachable):', len(excluded))
    shows, eps = [], {}
    now = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    for r in res:
        if r: r[0]['seen'] = now; shows.append(r[0]); eps[r[0]['id']] = r[1]
    # carry over shows whose source failed this run (keep last good data for up to 14 days)
    have = {s_['id'] for s_ in shows} | {e['id'] for e in excluded}
    cutoff = (datetime.now(timezone.utc) - timedelta(days=14)).strftime('%Y-%m-%dT%H:%M:%SZ')
    for ps in prev.get('shows', []):
        if ps['id'] in have or ps['id'] in DENY: continue
        if ps.get('seen', prev.get('updated', '')) < cutoff: continue
        try: pe = json.load(open(os.path.join(OUT, f"ep-{ps['id']}.json"), encoding='utf-8'))
        except Exception: continue
        ps.setdefault('seen', prev.get('updated', now)); shows.append(ps); eps[ps['id']] = pe
    if prev.get('shows') and len(shows) < 0.6 * len(prev['shows']):
        print('result much smaller than previous, keeping previous data'); return 0
    if len(shows) < 20 and prev.get('shows'):
        print('too few results, keeping previous data'); return 0
    shows.sort(key=lambda s: (min(s['charts'].values()) if s['charts'] else 999, -s['latest']))
    for f in os.listdir(OUT):
        if f.startswith('ep-') and f[3:-5] not in eps: os.remove(os.path.join(OUT, f))
    for sid, e in eps.items():
        json.dump(e, open(os.path.join(OUT, f'ep-{sid}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    json.dump({'updated': now, 'items': excluded}, open(os.path.join(OUT, 'excluded.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump({'updated': now, 'shows': shows}, open(os.path.join(OUT, 'shows.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    latest = sorted(({'s': sid, 'i': i, **{k: e[k] for k in ('t', 'ts', 'dur')}} for sid, es in eps.items() for i, e in enumerate(es[:3])), key=lambda x: -x['ts'])[:80]
    json.dump({'updated': now, 'items': latest}, open(os.path.join(OUT, 'latest.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    idx = [[sid, i, e['t']] for sid, es in eps.items() for i, e in enumerate(es)]
    json.dump({'updated': now, 'eps': idx}, open(os.path.join(OUT, 'index.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('shows', len(shows), 'episodes', sum(len(v) for v in eps.values()))
    return 0

if __name__ == '__main__':
    sys.exit(main())
