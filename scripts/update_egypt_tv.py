#!/usr/bin/env python3
"""Builds egypt-tv/data.json from egypt-tv/seed.json.
Keyless: reads public YouTube channel pages and official RSS feeds (no API key, nothing secret).
Every channel is resolved from its URL and its title is checked against seed.expectTitle.
Run: python3 scripts/update_egypt_tv.py  (stdlib only)"""
import re, sys, json, time, datetime, urllib.request, urllib.parse
import xml.etree.ElementTree as ET
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36'
NS = {'a': 'http://www.w3.org/2005/Atom', 'y': 'http://www.youtube.com/xml/schemas/2015', 'm': 'http://search.yahoo.com/mrss/'}
MAX_EP = 8

def get(u, status=False):
    r = urllib.request.Request(u, headers={'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9', 'Cookie': 'CONSENT=YES+1; SOCS=CAI'})
    for i in range(2):
        try:
            resp = urllib.request.urlopen(r, timeout=25)
            return (resp.status, resp.read().decode('utf8', 'replace')) if status else resp.read().decode('utf8', 'replace')
        except urllib.error.HTTPError as e:
            if status: return (e.code, '')
            return ''
        except Exception:
            time.sleep(1)
    return (0, '') if status else ''

def idata(h):
    m = re.search(r'var ytInitialData = ', h)
    return json.JSONDecoder().raw_decode(h[m.end():])[0] if m else None

def walk(o, key):
    if isinstance(o, dict):
        if key in o: yield o[key]
        for v in o.values(): yield from walk(v, key)
    elif isinstance(o, list):
        for v in o: yield from walk(v, key)

def chan(url):
    h = get(url)
    m = re.search(r'"channelMetadataRenderer":\{(.*?)"isFamilySafe"', h, re.S)
    if not m: raise RuntimeError('channel page not readable: ' + url)
    s = m.group(1)
    def f(k):
        mm = re.search(r'"%s":"([^"]*)"' % k, s); return mm.group(1) if mm else None
    av = re.search(r'"avatar":\{"thumbnails":\[\{"url":"([^"]*)"', s)
    ds = re.search(r'"description":"((?:[^"\\]|\\.)*)"', s)
    return {'id': f('externalId'), 'title': f('title'), 'avatar': av.group(1) if av else None,
            'description': json.loads('"' + ds.group(1) + '"') if ds else '',
            'badge': 'BADGE_STYLE_TYPE_VERIFIED' in h}

def ext_links(cid):
    d = idata(get('https://www.youtube.com/channel/%s/about' % cid)); out = []
    if d:
        for v in walk(d, 'channelExternalLinkViewModel'):
            try: out.append(v['link']['content'])
            except Exception: pass
    return out

def playlists(cid):
    d = idata(get('https://www.youtube.com/channel/%s/playlists' % cid)); r = []
    for l in walk(d or {}, 'lockupViewModel'):
        try: r.append((l['contentId'], l['metadata']['lockupMetadataViewModel']['title']['content']))
        except Exception: pass
    return r

def feed(kind, id):
    x = get('https://www.youtube.com/feeds/videos.xml?%s=%s' % (kind, id))
    if not x: return []
    out = []
    for e in ET.fromstring(x).findall('a:entry', NS):
        st = e.find('m:group/m:community/m:statistics', NS)
        out.append({'id': e.find('y:videoId', NS).text, 'title': e.find('a:title', NS).text,
                    'published': e.find('a:published', NS).text,
                    'views': int(st.get('views')) if st is not None and st.get('views') else None})
    return out

def search_videos(cid, q):
    d = idata(get('https://www.youtube.com/channel/%s/search?query=%s' % (cid, urllib.parse.quote(q)))); out = []
    for v in walk(d or {}, 'videoRenderer'):
        age = v.get('publishedTimeText', {}).get('simpleText', '')
        if re.search(r'(year|سنة|سنوات)', age): continue
        out.append({'id': v['videoId'], 'title': v['title']['runs'][0]['text'], 'published': None, 'age': age, 'views': None})
    return out[:MAX_EP]

def embeddable(vid):
    code, _ = get('https://www.youtube.com/oembed?format=json&url=' + urllib.parse.quote('https://www.youtube.com/watch?v=' + vid), status=True)
    return code == 200

def live(cid):
    d = idata(get('https://www.youtube.com/channel/%s/live' % cid))
    if not d: return None
    try:
        vid = d['currentVideoEndpoint']['watchEndpoint']['videoId']
        vp = next(walk(d, 'videoPrimaryInfoRenderer'))
        is_live = bool(vp['viewCount']['videoViewCountRenderer'].get('isLive'))
        owner = next(walk(d, 'videoOwnerRenderer'))['title']['runs'][0]['navigationEndpoint']['browseEndpoint']['browseId']
        title = ''.join(r['text'] for r in vp['title']['runs'])
    except Exception:
        return None
    if is_live and owner == cid:
        return {'videoId': vid, 'title': title, 'embeddable': embeddable(vid)}
    return None

def main():
    seed = json.load(open('egypt-tv/seed.json')); errors = []; chans = {}
    cache = {}
    def resolve(url, expect, expectLinks=None):
        if url in cache: return cache[url]
        c = chan(url)
        if expect and expect.lower() not in (c['title'] or '').lower():
            raise RuntimeError('title mismatch for %s: got %r expected %r' % (url, c['title'], expect))
        links = ext_links(c['id'])
        matched = [e for e in (expectLinks or []) if any(e.lower() in l.lower() for l in links)]
        c['links'] = links
        c['level'] = 'badge' if c['badge'] else ('links' if matched else 'name')
        c['matchedLinks'] = matched
        cache[url] = c; return c
    for ch in seed['channels']:
        try:
            c = resolve(ch['url'], ch.get('expectTitle'), ch.get('expectLinks'))
            o = {'id': ch['id'], 'name': ch['name'], 'youtubeId': c['id'], 'ytTitle': c['title'],
                 'url': 'https://www.youtube.com/channel/' + c['id'], 'avatar': c['avatar'], 'level': c['level'],
                 'badge': c['badge'], 'matchedLinks': c['matchedLinks']}
            if ch.get('live'): o['live'] = live(c['id'])
            chans[ch['id']] = o
        except Exception as e:
            errors.append('channel %s: %s' % (ch['id'], e))
    shows = []
    for sh in seed['shows']:
        try:
            tv = chans.get(sh['tv'])
            y = sh['yt']
            if y.get('useTv'):
                if not tv: raise RuntimeError('tv channel missing')
                yc = {'id': tv['youtubeId'], 'title': tv['ytTitle'], 'avatar': tv['avatar'], 'level': tv['level']}
            else:
                c = resolve(y['url'], y.get('expectTitle'), y.get('expectLinks'))
                yc = {'id': c['id'], 'title': c['title'], 'avatar': c['avatar'], 'level': c['level']}
            pl = None
            if y.get('playlistMatch'):
                for pid, t in playlists(yc['id']):
                    if re.search(y['playlistMatch'], t): pl = {'id': pid, 'title': t, 'url': 'https://www.youtube.com/playlist?list=' + pid}; break
                if not pl: errors.append('show %s: no playlist matching %s (fell back to channel feed)' % (sh['id'], y['playlistMatch']))
            if pl: eps = feed('playlist_id', pl['id'])
            elif y.get('searchQuery'): eps = search_videos(yc['id'], y['searchQuery'])
            else: eps = feed('channel_id', yc['id'])
            if y.get('titleMatch'): eps = [e for e in eps if re.search(y['titleMatch'], e['title'] or '')]
            eps = sorted(eps, key=lambda e: e['published'] or '', reverse=True)[:MAX_EP]
            for e in eps: e['embeddable'] = embeddable(e['id'])
            show = {'id': sh['id'], 'name': sh['name'], 'host': sh.get('host'), 'hostNote': sh.get('hostNote'),
                    'category': sh['category'], 'kind': sh.get('kind', 'show'), 'tv': sh['tv'],
                    'youtube': {'channelId': yc['id'], 'title': yc['title'], 'url': 'https://www.youtube.com/channel/' + yc['id'], 'level': yc['level']},
                    'playlist': pl, 'image': yc['avatar'], 'live': (tv or {}).get('live') if sh.get('kind') == 'channel' else None,
                    'episodes': eps, 'sources': sh.get('sources', [])}
            shows.append(show)
        except Exception as e:
            errors.append('show %s: %s' % (sh['id'], e))
    now = datetime.datetime.utcnow().replace(microsecond=0).isoformat() + 'Z'
    # most watched: top views among episodes from the last 21 days
    cut = (datetime.datetime.utcnow() - datetime.timedelta(days=21)).isoformat()
    pool = [(e['views'], s['id'], e['id']) for s in shows if s['kind'] == 'show' for e in s['episodes'] if e.get('views') and (e['published'] or '') >= cut]
    mw = [{'show': a, 'video': b} for _, a, b in sorted(pool, reverse=True)[:10]] if len(pool) >= 6 else []
    out = {'version': 1, 'generatedAt': now, 'method': 'youtube-rss+public-pages, no API key', 'categories': seed['categories'],
           'channels': list(chans.values()), 'shows': shows, 'mostWatched': mw, 'buildErrors': errors}
    json.dump(out, open('egypt-tv/data.json', 'w'), ensure_ascii=False, indent=1)
    print('shows', len(shows), 'channels', len(chans), 'errors', len(errors))
    for e in errors: print('ERR', e)

if __name__ == '__main__': main()
