#!/usr/bin/env python3
"""Pull the published admin config and apply it to the repo files (run by the yt-sync workflow, no secrets needed).
Usage: pull_admin_config.py            -> fetch config, write config/yl-config.{json,js}, apply registry ops, print sync request
       pull_admin_config.py --record OUTCOME -> record the real result of the requested sync in config/sync-results.json
Never raises on network trouble: the live site keeps the last good config."""
import json, os, re, subprocess, sys, time, urllib.request, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CFG = os.path.join(ROOT, 'config')
REG = os.path.join(ROOT, 'yt-engine', 'registry.json')
now = lambda: datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat().replace('+00:00', 'Z')

def jl(p, d=None):
    try:
        with open(p, encoding='utf-8') as f: return json.load(f)
    except Exception: return d
def jw(p, o, **kw):
    with open(p, 'w', encoding='utf-8') as f: json.dump(o, f, ensure_ascii=False, **kw)
def out(k, v):
    gh = os.environ.get('GITHUB_OUTPUT')
    line = '%s=%s' % (k, v)
    if gh:
        with open(gh, 'a') as f: f.write(line + '\n')
    print(line)
SAFE_ACT = {'sync-new', 'sync-full', 'retry-failed', 'sync-channel', 'sync-project'}
SAFE_TGT = re.compile(r'^[A-Za-z0-9_@.\-]{2,80}$')

def fetch(api):
    req = urllib.request.Request(api.rstrip('/') + '/public/config.json', headers={'User-Agent': 'yl-config-pull'})
    with urllib.request.urlopen(req, timeout=60) as r: return json.loads(r.read().decode('utf-8'))

def apply_registry(c):
    reg = jl(REG); changed = []
    if not reg: return changed
    yt = (c.get('youtube') or {}).get('channels') or {}
    by = {ch['id']: ch for ch in reg['channels']}
    for cid, p in yt.items():
        ch = by.get(cid)
        if not ch: continue
        if 'active' in p and bool(ch.get('active', True)) != bool(p['active']):
            ch['active'] = bool(p['active']); changed.append('%s active=%s' % (cid, p['active']))
        if p.get('cat'):
            for proj, meta in ch.get('projects', {}).items():
                if proj == 'arab-youtube' and meta.get('cat') != p['cat']:
                    meta['cat'] = p['cat']; changed.append('%s cat=%s' % (cid, p['cat']))
    sh = {s['id']: s for s in reg.get('shows', [])}
    for sid, p in (c.get('shows') or {}).items():
        s = sh.get(sid)
        if not s: continue
        for k in ('channel', 'playlist'):
            if p.get(k) and s.get(k) != p[k]:
                s[k] = p[k]; changed.append('show %s %s=%s' % (sid, k, p[k]))
    if changed:
        jw(REG, reg, indent=1, sort_keys=True)
    return changed

def add_channels(c, applied):
    done = set(applied.get('added', []))
    for a in (c.get('youtube') or {}).get('add') or []:
        if a['id'] in done: continue
        cmd = [sys.executable, '-u', os.path.join(ROOT, 'yt-engine', 'engine.py'), 'add-channel', a['url'], '--project', a['project']]
        if a.get('category'): cmd += ['--category', a['category']]
        r = subprocess.run(cmd, capture_output=True, text=True, cwd=ROOT, timeout=900)
        applied.setdefault('addResults', {})[a['id']] = {'ok': r.returncode == 0, 'at': now(), 'tail': (r.stdout or r.stderr)[-300:]}
        if r.returncode == 0: done.add(a['id'])
        print('add-channel', a['url'], 'rc=%d' % r.returncode)
    applied['added'] = sorted(done)

def main():
    os.makedirs(CFG, exist_ok=True)
    applied = jl(os.path.join(CFG, 'applied.json'), {})
    if len(sys.argv) > 2 and sys.argv[1] == '--record':
        req = applied.get('pending')
        if req:
            res = jl(os.path.join(CFG, 'sync-results.json'), {'results': []})
            res['results'] = ([{'id': req['id'], 'action': req['action'], 'target': req.get('target', ''), 'requestedAt': req['at'], 'by': req.get('by'), 'finishedAt': now(),
                                'outcome': sys.argv[2], 'ok': sys.argv[2] == 'success', 'runUrl': os.environ.get('RUN_URL', '')}] + res['results'])[:30]
            res['updatedAt'] = now(); jw(os.path.join(CFG, 'sync-results.json'), res, indent=1)
            applied['handledSync'] = req['id']; applied.pop('pending', None); jw(os.path.join(CFG, 'applied.json'), applied, indent=1)
        return 0
    api = os.environ.get('ADMIN_API_URL') or open(os.path.join(CFG, 'admin-api.txt')).read().strip()
    try: c = fetch(api)
    except Exception as e:
        print('admin api unreachable, keeping current config:', e); out('req_action', ''); out('req_target', ''); return 0
    cur = jl(os.path.join(CFG, 'yl-config.json'), {'version': 0})
    if c.get('schema') != 1 or not isinstance(c.get('version'), int):
        print('invalid config, ignored'); out('req_action', ''); out('req_target', ''); return 0
    if c['version'] < cur.get('version', 0):
        print('older version, ignored'); out('req_action', ''); out('req_target', ''); return 0
    sr = (c.get('youtube') or {}).pop('syncRequest', None)
    body = json.dumps(c, ensure_ascii=False, sort_keys=True, indent=1)
    new_json = body + '\n'
    old = open(os.path.join(CFG, 'yl-config.json'), encoding='utf-8').read() if os.path.exists(os.path.join(CFG, 'yl-config.json')) else ''
    if new_json != old:
        open(os.path.join(CFG, 'yl-config.json'), 'w', encoding='utf-8').write(new_json)
        open(os.path.join(CFG, 'yl-config.js'), 'w', encoding='utf-8').write('window.YL_CFG=' + json.dumps(c, ensure_ascii=False, sort_keys=True, separators=(',', ':')) + ';\n')
        print('config written, version', c['version'])
    ch = apply_registry(c)
    if ch: print('registry changes:', ch)
    add_channels(c, applied)
    req = None
    if sr and sr.get('id') != applied.get('handledSync') and sr.get('action') in SAFE_ACT and (not sr.get('target') or SAFE_TGT.match(sr['target'])):
        req = sr; applied['pending'] = sr
    jw(os.path.join(CFG, 'applied.json'), applied, indent=1)
    out('req_action', req['action'] if req else ''); out('req_target', req.get('target', '') if req else '')
    return 0
sys.exit(main())
