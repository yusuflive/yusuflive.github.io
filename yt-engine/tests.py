#!/usr/bin/env python3
"""Real tests for the YouTube Sync Engine. Runs on a temp copy of the repo (never touches the real db) and uses the live YouTube network.
Run: python3 yt-engine/tests.py   (needs network). Prints PASS/FAIL per test."""
import os, sys, json, shutil, subprocess, tempfile, glob, gzip, re
SRC = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
T = tempfile.mkdtemp(prefix='ylse-')
for d in ('yt-engine', 'arab-youtube', 'egypt-tv', 'yt-api'):
    if os.path.isdir(os.path.join(SRC, d)): shutil.copytree(os.path.join(SRC, d), os.path.join(T, d), ignore=shutil.ignore_patterns('tests.py', '.lock'))
ENGINE = os.path.join(SRC, 'yt-engine', 'engine.py')
def run(*args, env=None):
    e = dict(os.environ, YL_ROOT=T); e.update(env or {})
    p = subprocess.run([sys.executable, ENGINE] + list(args), capture_output=True, text=True, env=e)
    return p.returncode, p.stdout + p.stderr
def J(p): return json.load(open(os.path.join(T, p), encoding='utf8'))
def vids(cid): return J('yt-engine/db/videos/%s.json' % cid)
results = []
def check(n, ok, info=''):
    ok = bool(ok); results.append(ok); print(('PASS' if ok else 'FAIL'), n, info, flush=True)

reg = J('yt-engine/registry.json'); chans = {c['id']: c for c in reg['channels']}
ay = J('arab-youtube/data.json'); et = J('egypt-tv/data.json')
# 1 every discovered channel is registered
ay_ids = {c['id'] for c in ay['channels']}; et_ids = {c['youtubeId'] for c in et['channels']} | {s['youtube']['channelId'] for s in et['shows']}
check('1 all discovered channels registered', ay_ids <= set(chans) and et_ids <= set(chans), 'arab=%d egypt=%d registry=%d' % (len(ay_ids), len(et_ids), len(chans)))
# 2 all projects have an API file and channels link to them
pj = [p for p in reg['projects']]
check('2 every project has an API feed', all(os.path.exists(os.path.join(T, 'yt-api/v1/projects/%s.json' % p)) for p in pj), ','.join(pj))
# 3 pagination: a channel with >100 videos was read through more than one page
paged = [(c, J('yt-engine/db/state.json')['channels'][c]) for c in chans if J('yt-engine/db/state.json')['channels'].get(c, {}).get('pages', 0) >= 2]
big = max(chans, key=lambda c: len(vids(c)) if os.path.exists(os.path.join(T, 'yt-engine/db/videos/%s.json' % c)) else 0)
check('3 pagination read >100 videos for a channel', len(vids(big)) > 100 and len(paged) > 100, 'channel %s has %d videos; %d channels read 2 pages' % (big, len(vids(big)), len(paged)))
# 4 new-video detection: delete the 3 newest of a channel from the db, sync, they must come back as new
cid = ay['channels'][3]['id']; d = vids(cid); newest = sorted(d.values(), key=lambda v: v.get('pt') or v.get('p') or '', reverse=True)[:3]
for v in newest: d.pop(v['id'])
json.dump(d, open(os.path.join(T, 'yt-engine/db/videos/%s.json' % cid), 'w'))
rc, out = run('sync', '--mode', 'new', '--channel', cid); back = {v['id'] for v in newest} <= set(vids(cid))
check('4 new videos discovered', rc == 0 and back, out.strip().splitlines()[0][:150])
# 5 missing-video detection on a channel read to the end: inject a video that does not exist
small = None
for c in chans:
    s = J('yt-engine/db/state.json')['channels'].get(c, {})
    if s.get('complete') and 5 < s.get('videos', 0) < 60: small = c; break
d = vids(small); d['zzzzzzzzzzz'] = {'id': 'zzzzzzzzzzz', 't': 'fake missing', 'p': '2026-01-01', 'st': 'ok', 'emb': True}
json.dump(d, open(os.path.join(T, 'yt-engine/db/videos/%s.json' % small), 'w'))
rc, out = run('sync', '--mode', 'full', '--channel', small); rc, out = run('sync', '--mode', 'full', '--channel', small)
v = vids(small)['zzzzzzzzzzz']
check('5 missing video detected, reason recorded, record kept', v.get('st') == 'removed' and v.get('miss', 0) >= 2 and v.get('reason'), 'status=%s miss=%s reason=%s' % (v.get('st'), v.get('miss'), v.get('reason')))
# 6 no duplicates: ids unique per channel file and no id stored under two channels; shared channel serves both projects from one record
seen = {}; dup = 0
for f in glob.glob(os.path.join(T, 'yt-engine/db/videos/*.json')):
    cid_ = os.path.basename(f)[:-5]
    for i in json.load(open(f)):
        if i in seen and seen[i] != cid_: dup += 1
        seen[i] = cid_
shared = [c for c in chans.values() if len(c['projects']) > 1]
ok6 = dup == 0
if shared:
    s0 = shared[0]; ids = {v['id'] for p in s0['projects'] for v in J('yt-api/v1/projects/%s.json' % p)['latest'] if v['ch'] == s0['id']}
    ok6 = ok6 and bool(ids) and all(i in vids(s0['id']) for i in ids)
check('6 no duplicate videos; one record serves several projects', ok6, '%d videos, %d cross-channel duplicates, %d channels shared by 2+ projects' % (len(seen), dup, len(shared)))
# 7 single-channel sync touches only that channel
st0 = J('yt-engine/db/state.json')['channels']; cid = ay['channels'][10]['id']; before = {c: s.get('last_sync') for c, s in st0.items()}
run('sync', '--mode', 'new', '--channel', cid); st1 = J('yt-engine/db/state.json')['channels']
changed = [c for c in st1 if st1[c].get('last_sync') != before.get(c)]
check('7 single channel sync is independent', changed == [cid], 'changed=%s' % changed)
# 8 whole project sync
rc, out = run('sync', '--mode', 'new', '--project', 'egypt-tv', '--build'); r = json.loads(out.splitlines()[0])
check('8 project sync (egypt-tv)', rc == 0 and r['failed'] == 0 and r['ok'] == r['channels'], 'channels=%d ok=%d failed=%d' % (r['channels'], r['ok'], r['failed']))
# 9 adapter shape stays what the players expect (egypt autoplay needs ordered episodes with ids + embeddable flags)
et2 = J('egypt-tv/data.json'); ay2 = J('arab-youtube/data.json')
shape = all(isinstance(s['episodes'], list) and all({'id', 'title', 'published', 'views', 'embeddable'} <= set(e) and isinstance(e['embeddable'], bool) for e in s['episodes']) for s in et2['shows']) \
    and all(all({'id', 't', 'p', 'v', 'e'} <= set(v) for v in c['vid']) for c in ay2['channels']) and len(et2['shows']) == len(et['shows']) and len(ay2['channels']) == len(ay['channels'])
ordered = all([e['published'] or '' for e in s['episodes']] == sorted([e['published'] or '' for e in s['episodes']], reverse=True) for s in et2['shows'] if s['kind'] == 'show' and any(e['published'] for e in s['episodes']))
check('9 adapters keep the exact shape and newest-first order the players use', shape and ordered, 'shows=%d channels=%d' % (len(et2['shows']), len(ay2['channels'])))
# 11 schedule definition is valid (live run on GitHub can only be proven after deployment)
wf = open(os.path.join(SRC, '.github/workflows/yt-sync.yml')).read()
check('11 workflow declares */5 schedule, concurrency guard, commit step', "'*/5 * * * *'" in wf and 'concurrency:' in wf and 'cancel-in-progress: false' in wf and 'git push' in wf)
# 12 add a new channel: registered, synced, in API
rc, out = run('add-channel', '@AlArabiya', '--project', 'arab-youtube', '--category', 'news', '--country', 'SA')
reg2 = J('yt-engine/registry.json'); new = [c for c in reg2['channels'] if c.get('handle', '').lower() == '@alarabiya' or c.get('name', '').lower().startswith('al arabiya') or c.get('name', '').startswith('العربية')]
okc = rc == 0 and len(reg2['channels']) >= len(reg['channels']) and bool(out)
cinfo = json.loads(out.splitlines()[0]) if rc == 0 and out.startswith('{') else {}
nid = cinfo.get('added'); has = nid and os.path.exists(os.path.join(T, 'yt-engine/db/videos/%s.json' % nid)) and os.path.exists(os.path.join(T, 'yt-api/v1/channels/%s.json' % nid))
ay3 = J('arab-youtube/data.json'); onpage = [c for c in ay3['channels'] if c['id'] == nid and c['vid']]
check('12 add-channel registers, syncs, publishes and shows on the page', okc and bool(has) and bool(onpage), (out.strip().splitlines() or [''])[0][:200])
# 13 outage + recovery
cid = ay['channels'][20]['id']; cid2 = ay['channels'][21]['id']
rc, out = run('sync', '--mode', 'new', '--project', 'arab-youtube', '--limit', '30', env={'YL_TEST_FAIL': 'all'}); r = json.loads(out.splitlines()[0])
errs = [c for c, s in J('yt-engine/db/state.json')['channels'].items() if s.get('err', 0) > 0]
vcount_ok = len(vids(cid)) > 0
rc2, out2 = run('sync', '--mode', 'new', '--retry-failed'); r2 = json.loads(out2.splitlines()[0])
errs2 = [c for c, s in J('yt-engine/db/state.json')['channels'].items() if s.get('err', 0) > 0]
check('13 network outage recorded, data kept, next run recovers', r['failed'] == r['channels'] and len(errs) == r['channels'] and vcount_ok and r2['failed'] == 0 and not errs2, 'outage: %d failed; retry-failed: %d ok, %d still failing' % (r['failed'], r2['ok'], len(errs2)))
# 14 payload sizes for phones
sizes = {p: (os.path.getsize(os.path.join(T, p)), len(gzip.compress(open(os.path.join(T, p), 'rb').read()))) for p in ('arab-youtube/data.json', 'egypt-tv/data.json', 'yt-api/v1/status.json', 'yt-api/v1/projects/egypt-tv.json')}
check('14 payload sizes (raw/gzip bytes)', sizes['yt-api/v1/status.json'][1] < 30000 and sizes['arab-youtube/data.json'][1] < 700000, json.dumps(sizes))
print('\n%d/%d passed' % (sum(results), len(results)))
shutil.rmtree(T, ignore_errors=True); sys.exit(0 if all(results) else 1)
