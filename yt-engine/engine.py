#!/usr/bin/env python3
"""Yusuf Live YouTube Sync Engine (YLSE). One engine for every project in the Yusuf Live system.

Stdlib only. Keyless by default (YouTube RSS + uploads-playlist browse pages + oEmbed).
If env YT_API_KEY is set, the engine uses YouTube Data API v3 instead (uploads playlist + pagination + videos.list).

Layout (all paths relative to the repo root):
  yt-engine/registry.json       what to sync: projects, channels, playlists, show filters (source of truth, edit this to add channels)
  yt-engine/db/state.json       per-channel sync state, run history, request/quota counters, error log
  yt-engine/db/videos/<UC..>.json   one file per channel: videoId -> record. A video is stored once and carries the projects/playlists that show it.
  yt-api/v1/                    unified read-only API (static JSON) that every project reads
  arab-youtube/data.json, egypt-tv/data.json   adapters: same shape the pages already read, rebuilt from the engine

Commands:
  engine.py bootstrap                      import existing data.json files into registry + db (no data is deleted)
  engine.py sync --mode new|full|views     [--project P] [--channel UC..] [--retry-failed] [--max-pages N] [--limit N]
  engine.py add-channel URL_OR_HANDLE --project P [--category C] [--country CC]
  engine.py build                          regenerate yt-api/v1 and adapter files from the db
  engine.py status | log
"""
import os, sys, re, json, time, argparse, datetime, urllib.request, urllib.parse, urllib.error, threading, hashlib
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor

ROOT = os.environ.get('YL_ROOT') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
ENG = os.path.join(ROOT, 'yt-engine'); DB = os.path.join(ENG, 'db'); VDIR = os.path.join(DB, 'videos')
API = os.path.join(ROOT, 'yt-api', 'v1')
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36'
NS = {'a': 'http://www.w3.org/2005/Atom', 'y': 'http://www.youtube.com/xml/schemas/2015', 'm': 'http://search.yahoo.com/mrss/'}
API_KEY = os.environ.get('YT_API_KEY', '').strip()
FAIL = os.environ.get('YL_TEST_FAIL', '')  # test hook: 'all' or comma list of channel ids whose network calls fail
MAX_FEED = 8  # newest videos per channel exposed to legacy adapters (same as before)
LOCK = threading.Lock()
COUNTERS = {}

def now(): return datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat().replace('+00:00', 'Z')
def count(k, n=1):
    with LOCK: COUNTERS[k] = COUNTERS.get(k, 0) + n

def jload(p, default=None):
    try:
        with open(p, encoding='utf8') as f: return json.load(f)
    except FileNotFoundError: return default
def jsave(p, o, indent=None):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    tmp = p + '.tmp'
    with open(tmp, 'w', encoding='utf8') as f: json.dump(o, f, ensure_ascii=False, indent=indent, separators=(',', ':') if indent is None else None, sort_keys=indent is not None)
    os.replace(tmp, p)

# ---------------------------------------------------------------- network (keyless)
class NetFail(Exception): pass

def http(u, data=None, headers=None, status=False, tries=3, timeout=25, ctx=None):
    if FAIL and (FAIL == 'all' or (ctx and ctx in FAIL.split(','))):
        raise NetFail('simulated network failure')
    h = {'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9', 'Cookie': 'CONSENT=YES+1; SOCS=CAI'}
    if headers: h.update(headers)
    last = None
    for i in range(tries):
        try:
            r = urllib.request.Request(u, data=data, headers=h)
            resp = urllib.request.urlopen(r, timeout=timeout)
            body = resp.read().decode('utf8', 'replace'); count('http')
            return (resp.status, body) if status else body
        except urllib.error.HTTPError as e:
            count('http')
            if status and e.code not in (429, 500, 502, 503): return (e.code, '')
            last = e; time.sleep(1.5 * (i + 1) + (3 if e.code == 429 else 0))
        except Exception as e:
            last = e; time.sleep(1.0 * (i + 1))
    raise NetFail(str(last))

def walk(o, key):
    if isinstance(o, dict):
        if key in o: yield o[key]
        for v in o.values(): yield from walk(v, key)
    elif isinstance(o, list):
        for v in o: yield from walk(v, key)

ICTX = {'client': {'clientName': 'WEB', 'clientVersion': '2.20241201.00.00', 'hl': 'en', 'gl': 'US'}}
def browse(body, ctx=None):
    b = dict(body); b['context'] = ICTX
    return json.loads(http('https://www.youtube.com/youtubei/v1/browse?prettyPrint=false', data=json.dumps(b).encode(), headers={'Content-Type': 'application/json'}, ctx=ctx))

def parse_dur(s):
    if not s or not re.match(r'^\d+(:\d+){1,2}$', s): return None
    t = 0
    for p in s.split(':'): t = t * 60 + int(p)
    return t

UNITS = {'second': 1, 'minute': 60, 'hour': 3600, 'day': 86400, 'week': 604800, 'month': 2592000, 'year': 31536000}
def approx_date(txt, ref=None):
    m = re.search(r'(\d+)\s+(second|minute|hour|day|week|month|year)s?\s+ago', txt or '')
    if not m: return None
    ref = ref or datetime.datetime.now(datetime.timezone.utc)
    return (ref - datetime.timedelta(seconds=int(m.group(1)) * UNITS[m.group(2)])).strftime('%Y-%m-%d')

def parse_views(txt):
    m = re.search(r'([\d,.]+)\s*([KMB]?)\s+views?', txt or '')
    if not m: return None
    try: n = float(m.group(1).replace(',', ''))
    except ValueError: return None
    return int(n * {'': 1, 'K': 1e3, 'M': 1e6, 'B': 1e9}[m.group(2)])

def lockup_to_video(l):
    """new YouTube list item (lockupViewModel) -> partial record"""
    vid = l.get('contentId')
    if not vid or l.get('contentType') not in ('LOCKUP_CONTENT_TYPE_VIDEO', None) and 'VIDEO' not in str(l.get('contentType')): return None
    try: title = l['metadata']['lockupMetadataViewModel']['title']['content']
    except Exception: title = None
    dur = None
    for b in walk(l, 'thumbnailBadgeViewModel'):
        d = parse_dur(b.get('text', ''))
        if d is not None: dur = d; break
    texts = []
    for r in walk(l, 'contentMetadataViewModel'):
        for row in r.get('metadataRows', []):
            for part in row.get('metadataParts', []):
                t = part.get('text', {}).get('content')
                if t: texts.append(t)
    views = next((parse_views(t) for t in texts if 'view' in t), None)
    age = next((t for t in texts if 'ago' in t or 'Streamed' in t or 'Premiere' in t), '')
    live = any(re.search(r'watching|LIVE', t) for t in texts) or any('LIVE' in b.get('text', '').upper() for b in walk(l, 'thumbnailBadgeViewModel'))
    return {'id': vid, 't': title, 'dur': dur, 'v': views, 'p': approx_date(age), 'live': live}

def renderer_to_video(r):
    vid = r.get('videoId')
    if not vid: return None
    try: title = ''.join(x['text'] for x in r['title']['runs'])
    except Exception:
        title = r.get('title', {}).get('simpleText')
    dur = parse_dur(r.get('lengthText', {}).get('simpleText', ''))
    return {'id': vid, 't': title, 'dur': dur, 'v': parse_views(r.get('viewCountText', {}).get('simpleText', '')),
            'p': approx_date(r.get('publishedTimeText', {}).get('simpleText', '')), 'live': False}

def find_token(d):
    for c in walk(d, 'continuationCommand'):
        if isinstance(c, dict) and c.get('token'): return c['token']
    return None

def uploads_pages(cid, max_pages, ctx=None):
    """Keyless pagination of the channel's uploads playlist (UU...). Returns (videos, pages_read, complete)."""
    out, pages, complete = [], 0, False
    d = browse({'browseId': 'VLUU' + cid[2:]}, ctx)
    while True:
        pages += 1
        items = [lockup_to_video(l) for l in walk(d, 'lockupViewModel')] + [renderer_to_video(r) for r in walk(d, 'playlistVideoRenderer')]
        items = [i for i in items if i]
        seen = {o['id'] for o in out}
        out += [i for i in items if i['id'] not in seen]
        tok = find_token(d)
        if not tok: complete = True; break
        if pages >= max_pages: break
        d = browse({'continuation': tok}, ctx)
    return out, pages, complete

def feed(kind, id, ctx=None):
    x = http('https://www.youtube.com/feeds/videos.xml?%s=%s' % (kind, id), ctx=ctx, tries=2)
    out = []
    for e in ET.fromstring(x).findall('a:entry', NS):
        st = e.find('m:group/m:community/m:statistics', NS)
        desc = e.find('m:group/m:description', NS)
        out.append({'id': e.find('y:videoId', NS).text, 't': e.find('a:title', NS).text,
                    'p': (e.find('a:published', NS).text or '')[:10], 'pt': e.find('a:published', NS).text,
                    'v': int(st.get('views')) if st is not None and st.get('views') else None})
    return out

def availability(vid, ctx=None):
    """oEmbed: 200 = public and embeddable, 401 = exists but embedding disabled, 400/404 = removed/private/unavailable."""
    code, _ = http('https://www.youtube.com/oembed?format=json&url=' + urllib.parse.quote('https://www.youtube.com/watch?v=' + vid), status=True, ctx=ctx, tries=2)
    return {200: ('ok', True), 401: ('embed_blocked', False), 403: ('embed_blocked', False), 404: ('unavailable', False), 400: ('unavailable', False)}.get(code, (None, None))

# ---------------------------------------------------------------- optional official API v3
def api_get(path, params):
    params = dict(params, key=API_KEY)
    count('api_units', {'playlistItems': 1, 'videos': 1, 'channels': 1}.get(path, 1))
    return json.loads(http('https://www.googleapis.com/youtube/v3/%s?%s' % (path, urllib.parse.urlencode(params)), tries=2))

def iso_dur(s):
    m = re.match(r'^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$', s or '')
    if not m: return None
    d, h, mi, se = [int(x or 0) for x in m.groups()]
    return d * 86400 + h * 3600 + mi * 60 + se

def api_uploads(cid, max_pages):
    out, tok, pages, complete = [], None, 0, False
    while True:
        r = api_get('playlistItems', {'part': 'snippet,contentDetails', 'playlistId': 'UU' + cid[2:], 'maxResults': 50, **({'pageToken': tok} if tok else {})})
        pages += 1
        ids = [i['contentDetails']['videoId'] for i in r.get('items', [])]
        det = {}
        if ids:
            vr = api_get('videos', {'part': 'contentDetails,status,statistics,liveStreamingDetails', 'id': ','.join(ids), 'maxResults': 50})
            det = {v['id']: v for v in vr.get('items', [])}
        for i in r.get('items', []):
            v = i['contentDetails']['videoId']; dv = det.get(v)
            rec = {'id': v, 't': i['snippet'].get('title'), 'p': (i['contentDetails'].get('videoPublishedAt') or i['snippet'].get('publishedAt') or '')[:10], 'pt': i['contentDetails'].get('videoPublishedAt'), 'live': False}
            if dv:
                rec['dur'] = iso_dur(dv['contentDetails'].get('duration')); rec['v'] = int(dv.get('statistics', {}).get('viewCount', 0) or 0)
                rec['emb'] = bool(dv['status'].get('embeddable')); rec['st'] = 'ok' if dv['status'].get('privacyStatus') == 'public' and rec['emb'] else ('embed_blocked' if dv['status'].get('privacyStatus') == 'public' else 'unavailable')
                rec['live'] = 'liveStreamingDetails' in dv
            else:
                rec['st'] = 'unavailable'; rec['emb'] = False
            out.append(rec)
        tok = r.get('nextPageToken')
        if not tok: complete = True; break
        if pages >= max_pages: break
    return out, pages, complete

def jsave_stable(p, o, indent=None):
    """write only if the content changed, ignoring generatedAt, so quiet runs create no commit noise"""
    old = jload(p)
    if old is not None:
        a = dict(old); b = dict(o); a.pop('generatedAt', None); b.pop('generatedAt', None)
        if a == b: return False
    jsave(p, o, indent); return True

# ---------------------------------------------------------------- db
class DB_:
    def __init__(self):
        self.state = jload(os.path.join(DB, 'state.json'), {'version': 1, 'channels': {}, 'runs': [], 'errors': [], 'quota': {}, 'log': []})
        self.vids = {}
        self.dirty = set()
    def videos(self, cid):
        if cid not in self.vids: self.vids[cid] = jload(os.path.join(VDIR, cid + '.json'), {})
        return self.vids[cid]
    def save(self):
        for cid in self.dirty: jsave(os.path.join(VDIR, cid + '.json'), self.vids[cid])
        self.dirty.clear()
        self.state['errors'] = self.state['errors'][-200:]; self.state['log'] = self.state['log'][-300:]; self.state['runs'] = self.state['runs'][-100:]
        jsave(os.path.join(DB, 'state.json'), self.state)
    def log(self, kind, msg, cid=None):
        self.state['log'].append({'t': now(), 'k': kind, 'm': msg, **({'c': cid} if cid else {})})
        if kind == 'error': self.state['errors'].append({'t': now(), 'm': msg, **({'c': cid} if cid else {})})

def load_registry(): return jload(os.path.join(ENG, 'registry.json'))
def save_registry(r): jsave(os.path.join(ENG, 'registry.json'), r, indent=1)

def channel_projects(reg, ch): return sorted(ch.get('projects', {}).keys())

def merge_video(db, cid, rec, ch, playlist=None):
    """insert-or-update one video. never deletes. returns 'new' | 'upd' | None"""
    vs = db.videos(cid); old = vs.get(rec['id']); t = now()
    if old is None:
        n = {'id': rec['id'], 't': rec.get('t'), 'p': rec.get('p'), 'dur': rec.get('dur'), 'v': rec.get('v'), 'st': rec.get('st'), 'emb': rec.get('emb'), 'seen': t[:16] + 'Z'}
        if not (rec.get('pt') or rec.get('exact')): n['pp'] = 'approx'
        if rec.get('live'): n['vt'] = 'live'
        if 'o' in rec: n['o'] = rec['o']
        if playlist: n['pl'] = [playlist]
        if rec.get('pt'): n['pt'] = rec['pt']
        vs[rec['id']] = n; db.dirty.add(cid); return 'new'
    ch_ = False
    for k in ('t', 'v', 'dur'):
        if rec.get(k) is not None and old.get(k) != rec[k]: old[k] = rec[k]; ch_ = True
    if rec.get('pt') and not old.get('pt'): old['p'] = rec['p']; old['pt'] = rec['pt']; old.pop('pp', None); ch_ = True
    elif rec.get('p') and not old.get('p'): old['p'] = rec['p']; ch_ = True
    for k in ('st', 'emb'):
        if rec.get(k) is not None and old.get(k) != rec[k]: old[k] = rec[k]; ch_ = True
    if playlist and playlist not in old.setdefault('pl', []): old['pl'].append(playlist); ch_ = True
    if old.get('miss'): old.pop('miss'); ch_ = True
    if old.get('st') == 'missing': old['st'] = None; ch_ = True
    if ch_: db.dirty.add(cid)
    return 'upd' if ch_ else None

def classify(v):
    d = v.get('dur')
    if v.get('vt') == 'live': return 'live'
    if d is not None and d <= 60: return 'short'
    return 'video'

def verify(db, cid, vids, budget):
    """oEmbed availability for videos with no known status. Returns number checked."""
    n = 0
    for v in vids:
        if n >= budget: break
        s, e = availability(v['id'], ctx=cid)
        if s is None: continue
        v['st'] = s; v['emb'] = e; n += 1
        db.dirty.add(cid)
    return n

# ---------------------------------------------------------------- sync
def sync_channel(db, reg, ch, mode, max_pages, results):
    cid = ch['id']; st = db.state['channels'].setdefault(cid, {})
    res = {'new': 0, 'upd': 0, 'missing': 0, 'fixed': 0, 'checked': 0}
    try:
        newrecs = []
        if mode == 'full':
            if API_KEY: recs, pages, complete = api_uploads(cid, max_pages)
            else:
                recs, pages, complete = uploads_pages(cid, max_pages, ctx=cid)
                try:  # exact dates/views for the newest ones
                    for r in feed('channel_id', cid, ctx=cid):
                        for x in recs:
                            if x['id'] == r['id']: x.update({'p': r['p'], 'pt': r['pt'], 'v': r['v'] if r['v'] is not None else x.get('v')})
                        if r['id'] not in {x['id'] for x in recs}: recs.append(r)
                except NetFail: pass
            seen_ids = {r['id'] for r in recs}
            for r in recs:
                if merge_video(db, cid, r, ch) == 'new': res['new'] += 1; newrecs.append(r['id'])
                else: res['upd'] += 1
            # missing detection: known videos within the listed window that the uploads list no longer returns
            vs = db.videos(cid)
            oldest = min((r.get('p') or '9999' for r in recs), default='9999') if not complete else ''
            for v in vs.values():
                if v['id'] in seen_ids or v.get('st') in ('removed',) or v.get('pl') and not complete: continue
                if not complete and (v.get('p') or '') < oldest: continue  # beyond the pages we read, cannot judge
                v['miss'] = v.get('miss', 0) + 1; db.dirty.add(cid); res['missing'] += 1
                s, e = availability(v['id'], ctx=cid)
                v['chk'] = now()[:16] + 'Z'
                if s in ('unavailable',): v['st'] = 'removed' if v['miss'] >= 2 else 'unavailable'; v['reason'] = 'not in uploads list and oEmbed 4xx'
                elif s: v['st'] = s; v['emb'] = e; v['reason'] = 'not in uploads list but still reachable (likely unlisted or moved)'
            st['pages'] = pages; st['complete'] = complete
        else:
            if API_KEY:
                recs, _, _ = api_uploads(cid, 1)
            else:
                recs = feed('channel_id', cid, ctx=cid)
            for r in recs:
                k = merge_video(db, cid, r, ch)
                if k == 'new': res['new'] += 1; newrecs.append(r['id'])
                elif k: res['upd'] += 1
            if newrecs and not API_KEY and mode == 'new':  # durations for brand-new ones from page 1 of uploads
                try:
                    pg, _, _ = uploads_pages(cid, 1, ctx=cid)
                    byid = {x['id']: x for x in pg}
                    for i in newrecs:
                        if i in byid and byid[i].get('dur') is not None:
                            db.videos(cid)[i]['dur'] = byid[i]['dur']
                            if byid[i].get('live'): db.videos(cid)[i]['vt'] = 'live'
                except NetFail: pass
        vs = db.videos(cid)
        todo = [vs[i] for i in newrecs] + [v for v in vs.values() if v.get('st') is None and v['id'] not in newrecs]
        res['checked'] = verify(db, cid, sorted(todo, key=vkey, reverse=True), 15 if mode == 'full' else 25)
        for v in vs.values():
            c_ = classify(v)
            if c_ == 'video': v.pop('vt', None)
            else: v['vt'] = c_
        # playlists registered for this channel
        for pl in ch.get('playlists', []):
            try:
                for r in feed('playlist_id', pl['id'], ctx=cid):
                    if merge_video(db, cid, r, ch, pl['id']) == 'new': res['new'] += 1
            except NetFail as e: db.log('error', 'playlist %s: %s' % (pl['id'], e), cid)
        st.update({'last_sync': now(), 'last_mode': mode, 'err': 0, 'last_error': None, 'videos': len(db.videos(cid)), 'last_new': res['new']})
        results[cid] = res
    except Exception as e:
        st['err'] = st.get('err', 0) + 1; st['last_error'] = str(e)[:200]; st['last_attempt'] = now()
        db.log('error', '%s sync failed (%s): %s' % (cid, mode, str(e)[:160]), cid)
        results[cid] = {'error': str(e)[:160]}

def cmd_sync(a):
    reg = load_registry(); db = DB_()
    chans = [c for c in reg['channels'] if c.get('active', True)]
    if a.channel: chans = [c for c in chans if c['id'] == a.channel or c.get('handle', '').lower() == a.channel.lower()]
    if a.project: chans = [c for c in chans if a.project in c.get('projects', {})]
    if a.retry_failed: chans = [c for c in chans if db.state['channels'].get(c['id'], {}).get('err', 0) > 0]
    if a.mode == 'full':  # least recently fully-synced first so a limited run rotates through everything
        chans.sort(key=lambda c: db.state['channels'].get(c['id'], {}).get('last_full', ''))
    elif a.mode == 'new':  # failed first
        chans.sort(key=lambda c: (-db.state['channels'].get(c['id'], {}).get('err', 0), db.state['channels'].get(c['id'], {}).get('last_sync', '')))
    if a.limit: chans = chans[:a.limit]
    if not chans: print('no channels matched'); return 1
    before = sum(len(db.videos(c['id'])) for c in chans)
    results = {}; t0 = time.time()
    def one(c):
        sync_channel(db, reg, c, a.mode, a.max_pages, results)
        if a.mode == 'full' and 'error' not in results.get(c['id'], {}): db.state['channels'][c['id']]['last_full'] = now()
    with ThreadPoolExecutor(max_workers=a.workers) as ex: list(ex.map(one, chans))
    after = sum(len(db.videos(c['id'])) for c in chans)
    ok = [r for r in results.values() if 'error' not in r]; bad = {k: v for k, v in results.items() if 'error' in v}
    run = {'t': now(), 'mode': a.mode, 'scope': a.channel or a.project or 'all', 'channels': len(chans), 'ok': len(ok), 'failed': len(bad),
           'new': sum(r['new'] for r in ok), 'missing_checked': sum(r['missing'] for r in ok), 'videos_before': before, 'videos_after': after,
           'secs': round(time.time() - t0, 1), 'http': COUNTERS.get('http', 0), 'api_units': COUNTERS.get('api_units', 0), 'backend': 'api-v3' if API_KEY else 'keyless'}
    db.state['runs'].append(run)
    q = db.state['quota']; day = now()[:10]
    if q.get('day') != day: q.clear(); q.update({'day': day, 'http': 0, 'api_units': 0, 'api_limit': 10000 if API_KEY else None})
    q['http'] += run['http']; q['api_units'] += run['api_units']
    db.log('info', 'sync %s %s: %d ok, %d failed, +%d new' % (a.mode, run['scope'], len(ok), len(bad), run['new']))
    db.save()
    print(json.dumps(run, ensure_ascii=False))
    for k, v in list(bad.items())[:10]: print('FAIL', k, v['error'])
    if a.build: cmd_build(a)
    return 0

# ---------------------------------------------------------------- bootstrap from existing project data
def cmd_bootstrap(a):
    reg = load_registry() or {'version': 1, 'projects': {}, 'channels': []}
    db = DB_(); by = {c['id']: c for c in reg['channels']}
    reg['projects'].update({
        'arab-youtube': {'name': 'YouTube العربي', 'url': 'https://yusuflive.github.io/arab-youtube/', 'adapter': 'arab-youtube/data.json', 'per_channel': 8},
        'egypt-tv': {'name': 'البرامج المصرية', 'url': 'https://yusuflive.github.io/egypt-tv/', 'adapter': 'egypt-tv/data.json', 'per_show': 8},
        'mawj': {'name': 'Yusuf Mawj', 'url': 'https://yusufmawj.github.io/', 'adapter': None, 'note': 'consumes yt-api/v1/projects/mawj.json'}})
    ay = jload(os.path.join(ROOT, 'arab-youtube', 'data.json')); n_imp = 0
    for c in ay['channels']:
        ch = by.setdefault(c['id'], {'id': c['id'], 'projects': {}, 'active': True})
        ch['handle'] = c.get('h'); ch['name'] = c.get('n')
        ch['projects']['arab-youtube'] = {k: c[k] for k in ('cc', 'cb', 'cat') if k in c}
        for i, x in enumerate(c.get('vid', [])):
            r = {'id': x['id'], 't': x.get('t'), 'p': x.get('p'), 'v': x.get('v'), 'emb': x.get('e'), 'st': 'ok' if x.get('e') else ('embed_blocked' if x.get('e') is False else None), 'exact': True, 'o': i}
            if merge_video(db, c['id'], r, ch) == 'new': n_imp += 1
    et = jload(os.path.join(ROOT, 'egypt-tv', 'data.json')); seed = jload(os.path.join(ROOT, 'egypt-tv', 'seed.json'))
    seedsh = {s['id']: s for s in seed['shows']}
    reg.setdefault('shows', [])
    shows_old = {s['id']: s for s in reg['shows']}
    for ch0 in et['channels']:
        ch = by.setdefault(ch0['youtubeId'], {'id': ch0['youtubeId'], 'projects': {}, 'active': True})
        ch.setdefault('name', ch0['ytTitle']); ch['projects']['egypt-tv'] = {'tvId': ch0['id']}; ch['projects']['mawj'] = {}
    for s in et['shows']:
        yc = s['youtube']['channelId']
        ch = by.setdefault(yc, {'id': yc, 'projects': {}, 'active': True}); ch.setdefault('name', s['youtube']['title'])
        ch['projects'].setdefault('egypt-tv', {}); ch['projects'].setdefault('mawj', {})
        pl = s.get('playlist')
        if pl and not any(p['id'] == pl['id'] for p in ch.setdefault('playlists', [])): ch['playlists'].append({'id': pl['id'], 'title': pl['title'], 'projects': ['egypt-tv']})
        sd = seedsh.get(s['id'], {}); y = sd.get('yt', {})
        shows_old[s['id']] = {'id': s['id'], 'channel': yc, 'playlist': pl['id'] if pl else None, 'titleMatch': y.get('titleMatch'),
                              'searchQuery': y.get('searchQuery'), 'kind': s.get('kind', 'show')}
        for i, e in enumerate(s['episodes']):
            r = {'id': e['id'], 'o': i, 'exact': True, 't': e['title'], 'p': (e.get('published') or '')[:10] or None, 'pt': e.get('published'), 'v': e.get('views'), 'emb': e.get('embeddable'), 'st': 'ok' if e.get('embeddable') else None}
            if merge_video(db, yc, r, ch, pl['id'] if pl else None) == 'new': n_imp += 1
    reg['shows'] = list(shows_old.values()); reg['channels'] = list(by.values())
    save_registry(reg); db.log('info', 'bootstrap imported %d videos, %d channels' % (n_imp, len(by))); db.save()
    print('bootstrap: channels', len(by), 'videos imported', n_imp, 'shows', len(reg['shows']))

# ---------------------------------------------------------------- add channel
def resolve_channel(url):
    if re.match(r'^UC[\w-]{22}$', url): u = 'https://www.youtube.com/channel/' + url
    elif url.startswith('@'): u = 'https://www.youtube.com/' + url
    else: u = url
    h = http(u)
    m = re.search(r'"channelMetadataRenderer":\{(.*?)"isFamilySafe"', h, re.S)
    if not m: raise RuntimeError('channel page not readable: ' + u)
    s = m.group(1)
    f = lambda k: (re.search(r'"%s":"([^"]*)"' % k, s) or [None, None])[1]
    cid = f('externalId')
    if not cid: raise RuntimeError('no channel id found')
    hm = re.search(r'"vanityChannelUrl":"[^"]*?(@[^"/]+)"', s)
    av = re.search(r'"avatar":\{"thumbnails":\[\{"url":"([^"]*)"', s)
    return {'id': cid, 'title': json.loads('"%s"' % f('title')) if f('title') else cid, 'handle': hm.group(1) if hm else None, 'avatar': av.group(1) if av else None}

def cmd_add(a):
    reg = load_registry(); db = DB_()
    c = resolve_channel(a.url)
    ch = next((x for x in reg['channels'] if x['id'] == c['id']), None)
    if not ch:
        ch = {'id': c['id'], 'handle': c['handle'], 'name': c['title'], 'avatar': c.get('avatar'), 'projects': {}, 'active': True, 'added': now()}
        reg['channels'].append(ch)
    meta = {k: v for k, v in (('cc', a.country), ('cat', a.category)) if v}
    ch['projects'].setdefault(a.project, {}).update(meta)
    save_registry(reg)
    res = {}; sync_channel(db, reg, ch, 'full', 3, res)
    db.log('info', 'channel added %s (%s) to %s' % (c['title'], c['id'], a.project), c['id']); db.save()
    print(json.dumps({'added': c['id'], 'name': c['title'], 'project': a.project, 'sync': res.get(c['id'])}, ensure_ascii=False))
    cmd_build(a)

# ---------------------------------------------------------------- build: API + adapters
def vkey(v): return ((v.get('pt') or v.get('p') or '')[:10], v.get('pt') or '', -v.get('o', 0) if 'o' in v else 0, v['id'])
def vlist(db, cid): return sorted(db.videos(cid).values(), key=vkey, reverse=True)

def pub(v, cid):
    o = {'id': v['id'], 'ch': cid, 't': v.get('t'), 'p': v.get('p'), 'pp': v.get('pp') or 'exact', 'dur': v.get('dur'), 'vt': v.get('vt') or classify(v), 'v': v.get('v'),
         'st': v.get('st') or 'unchecked', 'emb': v.get('emb'), 'th': 'https://i.ytimg.com/vi/%s/hqdefault.jpg' % v['id']}
    if v.get('pl'): o['pl'] = v['pl']
    return o

def playable_first(vs, n):
    """newest n that are not known-removed; keeps embeddable flag so players can skip blocked ones"""
    return [v for v in vs if v.get('st') not in ('removed', 'unavailable')][:n]

def cmd_build(a=None):
    reg = load_registry(); db = DB_(); t = now(); chs = {c['id']: c for c in reg['channels']}
    os.makedirs(os.path.join(API, 'channels'), exist_ok=True); os.makedirs(os.path.join(API, 'projects'), exist_ok=True)
    totals = {'channels': len(chs), 'active': sum(1 for c in chs.values() if c.get('active', True)), 'videos': 0, 'removed': 0, 'unchecked': 0, 'embed_blocked': 0}
    proj_vids = {p: [] for p in reg['projects']}
    for cid, ch in chs.items():
        vs = vlist(db, cid); totals['videos'] += len(vs)
        for v in vs:
            if v.get('st') in ('removed', 'unavailable'): totals['removed'] += 1
            elif v.get('st') is None: totals['unchecked'] += 1
            elif v.get('st') == 'embed_blocked': totals['embed_blocked'] += 1
        st = db.state['channels'].get(cid, {})
        jsave_stable(os.path.join(API, 'channels', cid + '.json'), {'version': 1, 'generatedAt': t, 'id': cid, 'name': ch.get('name'), 'handle': ch.get('handle'), 'projects': channel_projects(reg, ch),
              'playlists': ch.get('playlists', []), 'lastSync': st.get('last_sync'), 'videoCount': len(vs), 'videos': [pub(v, cid) for v in vs[:50]]})
        for p in ch.get('projects', {}):
            for v in vs[:MAX_FEED]: v['_c'] = cid
            proj_vids.setdefault(p, []).extend(vs[:MAX_FEED])
    for p, pv in proj_vids.items():
        pv = sorted(pv, key=vkey, reverse=True)
        pc = [c for c in chs.values() if p in c.get('projects', {})]
        jsave_stable(os.path.join(API, 'projects', p + '.json'), {'version': 1, 'generatedAt': t, 'project': p, 'name': reg['projects'][p]['name'], 'channelCount': len(pc),
              'channels': [{'id': c['id'], 'name': c.get('name'), 'handle': c.get('handle'), 'meta': c['projects'][p]} for c in pc], 'latest': [pub(v, v['_c']) for v in pv[:200]]})
    # status (public, read only, no secrets)
    runs = db.state['runs']; last = runs[-1] if runs else None
    stale = []
    for cid, c in chs.items():
        if not c.get('active', True): continue
        s = db.state['channels'].get(cid, {})
        if s.get('err', 0) > 0 or not s.get('last_sync'): stale.append({'id': cid, 'name': c.get('name'), 'err': s.get('err', 0), 'error': s.get('last_error')})
    status = {'version': 1, 'generatedAt': t, 'lastSync': max((s.get('last_sync') or '' for s in db.state['channels'].values()), default=None) or None,
              'lastRun': last, 'backend': 'api-v3' if API_KEY else 'keyless', 'totals': totals, 'newInLast24h': sum(1 for cid in chs for v in db.videos(cid).values() if (v.get('seen') or '') >= (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=1)).isoformat()[:19] and v.get('seen') != (db.state['runs'][0]['t'] if False else None)),
              'projects': [{'id': p, 'name': reg['projects'][p]['name'], 'channels': sum(1 for c in chs.values() if p in c.get('projects', {})), 'url': reg['projects'][p].get('url')} for p in reg['projects']],
              'failedChannels': stale[:50], 'failedCount': len(stale), 'quota': db.state.get('quota', {}), 'recentRuns': runs[-10:], 'recentErrors': db.state['errors'][-15:], 'recentLog': db.state['log'][-30:]}
    jsave_stable(os.path.join(API, 'status.json'), status)
    jsave_stable(os.path.join(API, 'index.json'), {'version': 1, 'engine': 'Yusuf Live YouTube Sync Engine', 'generatedAt': t, 'status': 'status.json', 'projects': {p: 'projects/%s.json' % p for p in reg['projects']}, 'channel': 'channels/{channelId}.json'})
    # adapters keep the exact shape the pages already read
    ay_path = os.path.join(ROOT, 'arab-youtube', 'data.json'); ay = jload(ay_path)
    have = {c['id'] for c in ay['channels']}; cc_ok = {c['id'] for c in ay['countries']}; cat_ok = {c['id'] for c in ay['categories']}
    for ch in reg['channels']:  # a channel added to this project in the registry appears on the page automatically
        pm = ch.get('projects', {}).get('arab-youtube')
        if pm is None or ch['id'] in have or not ch.get('active', True): continue
        if pm.get('cc') not in cc_ok or pm.get('cat') not in cat_ok:
            db.log('error', 'channel %s not shown in arab-youtube: country/category must be one of the existing ids' % ch['id'], ch['id']); continue
        ay['channels'].append({'id': ch['id'], 'h': ch.get('handle') or '', 'n': ch.get('name') or ch['id'], 'cc': pm['cc'], 'cb': 'n', 'cat': pm['cat'], 'subs': 0, 'sl': '', 'av': ch.get('avatar') or '',
                               'j': '', 'last': '', 'ver': False, 'd': '', 'vid': []})
        for k in ay['countries']:
            if k['id'] == pm['cc']: k['count'] += 1
    for c in ay['channels']:
        top = playable_first(vlist(db, c['id']), MAX_FEED)
        if top:
            c['vid'] = [{'id': v['id'], 't': v.get('t'), 'p': v.get('p'), 'v': v.get('v') or 0, 'e': True if v.get('st') == 'ok' else (False if v.get('st') == 'embed_blocked' or v.get('emb') is False else None)} for v in top]
            c['last'] = max(x['p'] for x in c['vid'] if x['p']) if any(x['p'] for x in c['vid']) else c.get('last')
    ay['generatedAt'] = t; jsave_stable(ay_path, ay)
    et_path = os.path.join(ROOT, 'egypt-tv', 'data.json'); et = jload(et_path)
    sh_def = {s['id']: s for s in reg.get('shows', [])}
    for s in et['shows']:
        d = sh_def.get(s['id'])
        if not d: continue
        vs = vlist(db, d['channel'])
        if d.get('playlist'): vs = [v for v in vs if d['playlist'] in v.get('pl', [])]
        if d.get('titleMatch'): vs = [v for v in vs if re.search(d['titleMatch'], v.get('t') or '')]
        if d.get('searchQuery') and not d.get('playlist'):
            pass  # search-sourced shows keep their episodes until a search source is synced
        top = playable_first(vs, MAX_FEED)
        if top and not (d.get('searchQuery') and not d.get('playlist')):
            s['episodes'] = [{'id': v['id'], 'title': v.get('t'), 'published': v.get('pt') or v.get('p'), 'views': v.get('v'), 'embeddable': v.get('st') != 'embed_blocked' and v.get('emb') is not False} for v in top]
    et['generatedAt'] = t; et['method'] = 'Yusuf Live YouTube Sync Engine (youtube-rss+uploads-playlist, ' + ('API v3' if API_KEY else 'no API key') + ')'
    pool = [(e['views'], s['id'], e['id']) for s in et['shows'] if s['kind'] == 'show' for e in s['episodes'] if e.get('views') and (e.get('published') or '') >= (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=21)).isoformat()]
    if len(pool) >= 6: et['mostWatched'] = [{'show': x, 'video': y} for _, x, y in sorted(pool, reverse=True)[:10]]
    jsave_stable(et_path, et, indent=1)
    print('build ok:', json.dumps(totals))

def cmd_status(a):
    db = DB_(); print(json.dumps({'last_run': db.state['runs'][-1] if db.state['runs'] else None, 'quota': db.state['quota'], 'errors': db.state['errors'][-5:]}, ensure_ascii=False, indent=1))

def cmd_log(a):
    db = DB_()
    for l in db.state['log'][-40:]: print(l['t'], l['k'], l['m'])

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest='cmd', required=True)
    s = sp.add_parser('sync'); s.add_argument('--mode', choices=['new', 'full', 'views'], default='new'); s.add_argument('--project'); s.add_argument('--channel')
    s.add_argument('--retry-failed', action='store_true'); s.add_argument('--max-pages', type=int, default=2); s.add_argument('--limit', type=int); s.add_argument('--workers', type=int, default=10); s.add_argument('--build', action='store_true')
    ad = sp.add_parser('add-channel'); ad.add_argument('url'); ad.add_argument('--project', required=True); ad.add_argument('--category'); ad.add_argument('--country')
    for n in ('bootstrap', 'build', 'status', 'log'): sp.add_parser(n)
    a = ap.parse_args()
    lockp = os.path.join(DB, '.lock'); os.makedirs(DB, exist_ok=True)
    import fcntl
    lf = open(lockp, 'w')
    try: fcntl.flock(lf, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError: print('another sync is running; exiting (concurrency guard)'); sys.exit(3)
    sys.exit({'sync': cmd_sync, 'bootstrap': cmd_bootstrap, 'build': cmd_build, 'add-channel': cmd_add, 'status': cmd_status, 'log': cmd_log}[a.cmd](a) or 0)

if __name__ == '__main__': main()
