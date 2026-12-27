"""One search of older news about every MP and Rajya Sabha member, for court results that the daily check missed. It changes nothing on the site.
  python3 sweep.py run          goes through everyone once, most cases first. Can be stopped and started again. Waits while the daily job runs
  python3 sweep.py list         what it found that the site does not show yet
  python3 sweep.py list json    the same, for a program
Every finding is only a pointer to a report. A person reads the report before anything goes on the site. It searches in English and Hindi, so results that only a paper in another language printed can still be missed."""
import json,os,sys,time,datetime,subprocess
H=os.path.dirname(os.path.abspath(__file__)); ARG=sys.argv[1:]; B=os.path.dirname(H); F=os.environ.get('OYE_SWEEP',B+'/sweep.json'); SITE=os.environ.get('OYE_SITE') or B+'/repo/india-political-map'
load=lambda:json.load(open(F,encoding='utf8')) if os.path.exists(F) else {'done':{},'found':[]}
def keep(o): json.dump(o,open(F+'.t','w',encoding='utf8'),ensure_ascii=False,indent=0); os.replace(F+'.t',F)
def busy():
    """the daily job comes first: both use the same model"""
    return subprocess.run(['systemctl','--user','is-active','openyoureyes-daily.service'],capture_output=True,text=True).stdout.strip() in('active','activating')
def fresh(p,L,shown,day):
    """-> one line for each result that the site does not show, with every report of it"""
    o=[]
    for f in L:
        if f['e'] in p.get('skip',()) or any(f['e']==n['e'] and (not f['d'] or abs((day(f['d'])-day(n['d'])).days)<=3) for n in shown): continue
        x=next((x for x in o if x['e']==f['e'] and (not x['d'] or not f['d'] or abs((day(x['d'])-day(f['d'])).days)<=3)),None)
        if not x: x=dict(key=p['key'],n=p['n'],seat=p['seat'],st=p['st'],e=f['e'],d=f['d'],sure=0,src=[],q=f['q']); o.append(x)
        if f['u'] not in x['src']: x['src'].append(f['u']); x['sure']+=bool(f['sure'])
    return o
def main():
    sys.argv=['x','--site',SITE]; sys.path.insert(0,H); import daily as d,news as N
    y=datetime.date.today().year; N.WIDE[:]=[str(z) for z in range(2024,y+1)]; shown=lambda:json.load(open(SITE+'/public/data/here/news.json',encoding='utf8'))['p']
    P=[p for c,p in sorted(d.everyone(),key=lambda x:-x[0]) if p['key'].startswith(('mp|','rs|'))]; o=load(); miss=0; print(len(P),'people,',len(o['done']),'done',flush=True)
    for p in P:
        if p['key'] in o['done']: continue
        while True:
            while busy(): time.sleep(300)
            try: L=N.findings(p); miss=0; break
            except N.Wait as e:
                miss+=1; print('waiting:',e,flush=True)
                if miss>24: tell(o,'stopped: the search or the model has not answered for four hours'); return 1
                time.sleep(600)
            except Exception as e: print('skipped',p['key'],type(e).__name__,e,flush=True); L=None; break
        if L is None: continue
        try: s=shown()
        except Exception: s={}
        x=fresh(p,L,s.get(p['key'],[]),N.day); o['found']+=x; o['done'][p['key']]=datetime.date.today().isoformat(); keep(o); print(p['n'],'|',[(z['e'],z['d'],z['sure'],len(z['src'])) for z in x],flush=True)
    tell(o,'finished'); return 0
def tell(o,how):
    m=f"OpenYourEyes: the search of older news {how}. {len(o['done'])} people read, {len(o['found'])} possible court results that the site does not show. To see them: python3 jobs/sweep.py list"
    print(m); os.environ.get('QUIET')=='1' or subprocess.run([os.path.expanduser('~/.local/bin/hermes'),'send','-t','telegram',m])
if __name__=='__main__':
    c=ARG[0] if ARG else ''
    if c=='run': sys.exit(main())
    elif c=='list':
        o=load(); L=sorted(o['found'],key=lambda x:(-x['sure'],x['e'],x['n']))
        if 'json' in ARG: print(json.dumps(dict(done=len(o['done']),found=L),ensure_ascii=False))
        else: print('\n'.join(f"{x['n']}, {x['seat']}: {x['e']}, {x['d'] or 'date unknown'}{' (sure)' if x['sure'] else ''}\n    "+'\n    '.join(x['src'][:4]) for x in L) or 'Nothing found.'); print(f"\n{len(o['done'])} people read.")
    else: print(__doc__)
