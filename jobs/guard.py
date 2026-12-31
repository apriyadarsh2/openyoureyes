"""Last check before publishing: every changed data file must parse, keep its shape and not lose people. Exit 1 stops the release.
  python3 guard.py REPO [DIR]   DIR: what publish.py keeps on this machine"""
import datetime,json,os,re,subprocess,sys,urllib.parse
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import village_clean as VC,election
R=sys.argv[1] if len(sys.argv)>1 else '.'; KEPT=sys.argv[2] if len(sys.argv)>2 else ''; g=lambda *a:subprocess.run(['git','-C',R,*a],capture_output=True,text=True); bad=[]
def fresh(p,new,old):
    """a case count that was not live before must carry the day its news check was done and, if it is above zero, the day a person approved it"""
    if '/filed/' in p:
        was={(s,r[0],r[1]):r[3] for s,L in old['rows'].items() for r in L if len(r)>3}
        for s,L in new['rows'].items():
            for r in L:
                if len(r)>3 and {k:v for k,v in was.get((s,r[0],r[1]),{}).items() if k not in('nc','ok')}!={k:v for k,v in r[3].items() if k not in('nc','ok')}: 
                    assert r[3].get('nc'),r[0]+': a new count without a news check'
                    assert r[3].get('ok') or not (r[3]['c'] or r[3].get('v')),r[0]+': a new count that no person approved'
        k=f'{KEPT}/new/{p}'; kept=json.load(open(k,encoding='utf8'))['rows'] if KEPT and os.path.exists(k) else {}      # read before the pause and not released since: publish.py holds it
        for s in set(new['rows'])|set(old['rows']): assert new['rows'].get(s)==old['rows'].get(s) or (s in kept and new['rows'].get(s)==kept[s]) or not election.blocked(p.split('/')[-1][:-5],s,'lists'),s+': in its election pause'
    if '/here/states' in p:
        for s,d in new['st'].items():
            was={m['n']:(m.get('c'),m.get('v')) for m in old['st'].get(s,{}).get('mlc',[])}
            for m in d.get('mlc',[]):
                if 'c' in m and was.get(m['n'])!=(m['c'],m.get('v')): assert m.get('nc'),m['n']+': a new count without a news check'; assert m.get('ok') or not (m['c'] or m.get('v')),m['n']+': a new count that no person approved'
PRIVATE=re.compile(r'(?<!\d)(?:\+?91[- ]?)?[6-9]\d{9}(?!\d)|(?<!\d)\d{4}[ -]\d{4}[ -]\d{4}(?!\d)|[\w.+-]+@[\w-]+\.\w+')      # a mobile number, an Aadhaar number or an email address
def shape(p,o):
    if '/here/news' in p:
        for k,L in o['p'].items():
            assert L and k.split('|')[0] in ('mp','rs','mla','mlc','f'),k
            for n in L:
                assert set(n)<={'e','d','src','on','by'} and datetime.date(2004,1,1)<=datetime.date.fromisoformat(n['d'])<=datetime.date.today(),k+': a bad date'
                assert all(len(s)==2 and s[1].startswith('http') for s in n['src']) and n['src'],k+': a result without a source'
                assert n.get('by') in (None,'person','claude'),k
                if n.get('by')=='claude': assert n['e'] in ('acquitted','discharged','quashed','withdrawn','set_aside','stayed','convicted') and len({s[0] for s in n['src']})>1,k+': needs two newsrooms'
                elif n.get('by')!='person': assert n['e'] in ('acquitted','discharged','quashed','withdrawn') and len({s[0] for s in n['src']})>1,k+': needs two newsrooms, or a person'
                else: assert n['e'] in ('acquitted','discharged','quashed','withdrawn','set_aside','stayed','convicted'),k
        return None
    if '/here/checked' in p:
        for k,x in o['p'].items(): assert k.startswith('mp|') and x and set(x)<={'news','person'} and all(datetime.date.fromisoformat(d)<=datetime.date.today() for d in x.values()),k
        return len(o['p'])
    if '/here/disputed' in p:
        for k,x in o['p'].items(): assert set(x)=={'on','t'} and datetime.date.fromisoformat(x['on'])<=datetime.date.today() and 0<len(x['t'])<300,k
        return None
    if '/here/national' in p:
        assert len(o['mp'])==543 and 200<=sum(map(len,o['rs'].values()))<=250 and o['pm']['n']; [x.get('vac') or x['n'] for x in o['mp'].values()]
        for x in o['mp'].values(): assert ('c' in x)==('id' in x),x['seat']          # figures only with a linked record
        return sum('n' in x for x in o['mp'].values())
    if '/here/telangana' in p: assert len(o['ac'])==119 and len({a[0] for a in o['ac']})==119; return 119+len(o['mlc'])
    if '/here/states' in p:
        assert len(o['st'])==31 and all(v['cm']['n'] and v['cm']['u'].startswith('https://') for v in o['st'].values()),'Chief Minister missing'
        for v in o['st'].values():
            for m in v.get('mlc',[]):
                assert 't' not in m and ('c' in m)!=('np' in m),m['n']+': a count or a reason, never both or neither'
                assert isinstance(m.get('w',''),str) and len(m.get('w',''))<300 and ('w' not in m or m.get('v')),m['n']+': a note belongs to a conviction'
                if 'c' in m: assert isinstance(m['c'],int) and 0<=m['c']<400 and m.get('u','').startswith('http'),m['n']+': a count needs its sworn paper'
        return 31+sum(len(v.get('mlc',[])) for v in o['st'].values())
    if '/here/pc' in p: assert len(o)==543; return 543
    if '/w/index' in p: assert all(isinstance(v,dict) for v in o.values()); return sum(v.get('n',0)+v.get('v',0) for v in o.values())
    if '/data/w/' in p and 'map' not in p: assert o['u'].startswith('http') and all(len(r)==3 for _,T in o['t'] for _,L in T for r in L); assert not PRIVATE.search(json.dumps(o['t'],ensure_ascii=False)),'a phone number, an ID number or an email address'; return sum(len(L) for _,T in o['t'] for _,L in T)
    if '/data/v/' in p and p.endswith('/index.json'): return sum(r[2] for r in o)
    if '/data/v/' in p: assert not PRIVATE.search(json.dumps(o,ensure_ascii=False)),'a phone number, an ID number or an email address'; assert not any(VC.OFFICIAL.search(m[1]) or VC.filler(m[0],g) for _,G in o['b'] for g,M in G for m in M),'an official or a filler name'; return sum(len(m) for _,G in o['b'] for _,m in G)
    if '/filed/' in p: assert all(len(r)==3 or (len(r)==4 and set(r[3])<={'c','v','nc','ok'} and all(isinstance(z,int) and z>=0 for k,z in r[3].items() if k not in('nc','ok')) and r[3]['c']<400) for L in o['rows'].values() for r in L); return sum(map(len,o['rows'].values()))
    if '/m/' in p: return len(o['seats'])
    return None
if __name__=='__main__':
  for p in g('diff','--cached','--name-only').stdout.split():
      try:
          o=json.load(open(f'{R}/{p}',encoding='utf8')); n=shape(p,o); q=g('show','HEAD:'+p)
          fresh(p,o,json.loads(q.stdout) if q.returncode==0 else {'rows':{},'st':{}})
          if n is not None and q.returncode==0:
              m=shape(p,json.loads(q.stdout))
              if n<m*.9: bad.append(f'{p}: {m} people before, {n} now')
      except Exception as e: bad.append(f'{p}: {type(e).__name__} {e}')
  print('guard:',bad or 'ok'); sys.exit(bool(bad))
