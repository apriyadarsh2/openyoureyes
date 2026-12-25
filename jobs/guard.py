"""Last check before publishing: every changed data file must parse, keep its shape and not lose people. Exit 1 stops the release."""
import json,re,subprocess,sys
R=sys.argv[1]; g=lambda *a:subprocess.run(['git','-C',R,*a],capture_output=True,text=True); bad=[]
def shape(p,o):
    if '/here/national' in p:
        assert len(o['mp'])==543 and 200<=sum(map(len,o['rs'].values()))<=250 and o['pm']['n']; [x.get('vac') or x['n'] for x in o['mp'].values()]
        for x in o['mp'].values(): assert ('c' in x)==('id' in x),x['seat']          # figures only with a linked record
        return sum('n' in x for x in o['mp'].values())
    if '/here/telangana' in p: assert len(o['ac'])==119 and len({a[0] for a in o['ac']})==119; return 119+len(o['mlc'])
    if '/here/states' in p:
        assert len(o['st'])==31 and all(v['cm']['n'] and v['cm']['u'].startswith('https://') for v in o['st'].values()),'Chief Minister missing'
        assert not any('c' in m or 't' in m for v in o['st'].values() for m in v.get('mlc',[])); return 31+sum(len(v.get('mlc',[])) for v in o['st'].values())
    if '/here/pc' in p: assert len(o)==543; return 543
    if '/w/index' in p: assert all(isinstance(v,dict) for v in o.values()); return sum(v.get('n',0)+v.get('v',0) for v in o.values())
    if '/data/w/' in p and 'map' not in p: assert o['u'].startswith('http') and all(len(r)==3 for _,T in o['t'] for _,L in T for r in L); return sum(len(L) for _,T in o['t'] for _,L in T)
    if '/data/v/' in p and p.endswith('/index.json'): return sum(r[2] for r in o)
    if '/data/v/' in p: assert not re.search(r'[6-9]\d{9}',json.dumps(o)),'a phone number'; return sum(len(m) for _,G in o['b'] for _,m in G)
    if '/filed/' in p: assert all(len(r)==3 or (len(r)==4 and set(r[3])<={'c','v'} and all(isinstance(z,int) and z>=0 for z in r[3].values()) and r[3]['c']<400) for L in o['rows'].values() for r in L); return sum(map(len,o['rows'].values()))
    if '/m/' in p: return len(o['seats'])
    return None
for p in g('diff','--cached','--name-only').stdout.split():
    try:
        n=shape(p,json.load(open(f'{R}/{p}',encoding='utf8'))); q=g('show','HEAD:'+p)
        if n is not None and q.returncode==0:
            m=shape(p,json.loads(q.stdout))
            if n<m*.9: bad.append(f'{p}: {m} people before, {n} now')
    except Exception as e: bad.append(f'{p}: {type(e).__name__} {e}')
print('guard:',bad or 'ok'); sys.exit(bool(bad))
