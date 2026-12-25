"""Daily check. It publishes by itself, through gx10/run.sh, only what passes every check.
  python3 daily.py [--site DIR] [--state FILE] [--out DIR] [--skip-live]
Reads official sources only: the ECI affidavit portal, Parliament's member lists, the Telangana government, plus ADR's list of reports and the live site.
Writes: data/filed/*.json, data/here/*.json, the state file and the report.
It never writes a criminal case, a conviction or an amount of money. Those come from affidavits, through affidavit.py or pipeline/."""
import json,re,os,sys,html,time,difflib,datetime,urllib.request as U,urllib.error
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import eci,affidavit,second
H=os.path.dirname(os.path.abspath(__file__)); A=sys.argv; SITE=A[A.index('--site')+1] if '--site' in A else os.path.join(H,'..','india-political-map'); D=SITE+'/public/data/'; STATE=A[A.index('--state')+1] if '--state' in A else H+'/state.json'; OUT=A[A.index('--out')+1] if '--out' in A else H+'/out'
ST={'punjab':('Punjab','S19'),'uttar-pradesh':('Uttar Pradesh','S24'),'uttarakhand':('Uttarakhand','S28'),'goa':('Goa','S05'),'manipur':('Manipur','S14')}
LIVE='https://openyoureyes.in'; TODAY=datetime.date.today().isoformat(); J=lambda p:json.load(open(p,encoding='utf8'))
def save(p,o): os.makedirs(os.path.dirname(p),exist_ok=True); t=json.dumps(o,ensure_ascii=False,separators=(',',':')); open(p,'w',encoding='utf8').write(t)
def get(u):
    """One polite read: a pause before each, and up to four tries that wait as long as the site asks."""
    for i in range(4):
        time.sleep(1.5)
        try: return U.urlopen(U.Request(u,headers={'User-Agent':eci.UA}),timeout=40).read().decode('utf8','ignore')
        except urllib.error.HTTPError as e:
            if i==3 or e.code not in (429,500,502,503,504): raise
            w=e.headers.get('Retry-After',''); time.sleep(min(int(w) if w.isdigit() else 20*(i+1),180))
        except (urllib.error.URLError,TimeoutError):
            if i==3: raise
            time.sleep(15*(i+1))
state=J(STATE) if os.path.exists(STATE) else {}; act=[]; info=[]; err=[]
nm=lambda s:re.sub('[^a-z]','',re.sub(r'\((sc|st)\)','',s.lower()))
WEAK={'singh','kumar','alias','devi','kaur','mohammad','prasad','ahmed','ahmad','khan','ali','dr','prof','smt','shri','adv'}
def strong(a,b):   # same person only if every distinctive word agrees
    f=lambda x:[t for t in re.findall('[a-z]+',x.lower()) if len(t)>1 and t not in WEAK]; P,Q=f(a),f(b)
    if not P or not Q: return False
    return sum(any(difflib.SequenceMatcher(None,u,v).ratio()>=.8 for v in Q) for u in P)>=min(len(P),len(Q)) or difflib.SequenceMatcher(None,nm(a),nm(b)).ratio()>.88
KEYS={nm(p[1]):p[0] for p in J(D+'lookup.json')['parties']}|{nm(p[0]):p[0] for p in J(D+'lookup.json')['parties']}|{'uttarakhandkrantidal':'UKD','bahujansamajparty':'BSP'}
party=lambda p:KEYS.get(nm(p),p.strip())
ALIAS=J(H+'/seat_alias.json')
def seats(slug):
    f=J(D+f'm/{slug}.json'); m={nm(s[1]):s[0] for s in f['seats']}|{nm(v[1]):v[0] for v in f['vac']}
    def find(x):
        k=ALIAS.get(slug,{}).get(nm(x),nm(x)); 
        if k in m: return m[k]
        c=difflib.get_close_matches(k,list(m),2,.88); return m[c[0]] if len(c)==1 else None
    return f,find
# ---------- 1. Who has filed ----------
def filings():
    p=eci.Portal().home(); E=p.elections(); known=state.get('elections')
    if known is not None:
        for k in E:
            if k not in known: act.append(f'**New election on the ECI portal:** {E[k]} (`{k}`).')
    state['elections']=sorted(E)
    live=[k for k,v in E.items() if '2027' in v and '-AC-GENERAL-' in k]
    if not live: info.append(f'ECI portal: {len(E)} elections listed. Nominations for 2027 have not opened.'); return
    for k in live:
        for slug,(name,code) in ST.items():
            rows,total=p.all(k,code,name)
            if not rows: continue
            if len(rows)!=total: err.append(f'{name}: read {len(rows)} filings but the portal says {total}. Not saved.'); continue
            f,find=seats(slug); out={}; un=set()
            for seat,n,pa,stt,_ in rows:
                i=find(seat); 
                if not i: un.add(seat); continue
                out.setdefault(i,[]); r=[n.title(),party(pa),stt]
                if r not in out[i]: out[i].append(r); LINK[(slug,i,r[0],r[1])]=p.links.get((seat,n,pa))
            if un: err.append(f'{name}: {len(un)} seat names not recognised: {", ".join(sorted(un)[:12])}. Add them to seat_alias.json.')
            old=J(D+f'filed/{slug}.json') if os.path.exists(D+f'filed/{slug}.json') else {'rows':{}}
            had={(s,x[0],x[1]):x[3] for s,L in old['rows'].items() for x in L if len(x)>3}     # figures already read stay with the same seat, name and party
            for s_,L in out.items():
                for x in L:
                    if (s_,x[0],x[1]) in had: x.append(had[(s_,x[0],x[1])])
            a={(s,x[0],x[1]) for s,L in old['rows'].items() for x in L}; b={(s,x[0],x[1]) for s,L in out.items() for x in L}
            if out!=old['rows']: act.append(f'**{name}:** {len(b)} people have filed for {len(out)} seats ({len(b-a)} new, {len(a-b)} gone, statuses updated).'); save(D+f'filed/{slug}.json',dict(asof=TODAY,rows=out))
LINK={}
def sworn():
    """Reads the affidavits of people who have filed, with the GX10's model. Saves a figure only if affidavit.py is sure. Big parties first. Stops after OYE_MINUTES."""
    end=time.time()+60*int(os.environ.get('OYE_MINUTES','300')); tried=state.setdefault('tried',{}); good=no=0; port=eci.Portal(); T={}
    big={k:i for i,k in enumerate(('BJP','INC','SP','BSP','AAP','SAD','TMC','NPP','UKD','RLD'))}
    for key in sorted((k for k,u in LINK.items() if u),key=lambda k:(big.get(k[3],50),k)):
        slug,i,n,pa=key; f=T.setdefault(slug,J(D+f'filed/{slug}.json')); x=next((x for x in f['rows'].get(i,[]) if x[0]==n and x[1]==pa),None); tag='|'.join(key)
        if not x or len(x)>3 or x[2].lower() in('rejected','withdrawn') or tried.get(tag,0)>=2: continue
        if time.time()>end: info.append('Affidavits: stopped at the time limit, the rest continue tomorrow.'); break
        pdf=OUT+'/a.pdf'; os.makedirs(OUT,exist_ok=True)
        try:
            if not port.affidavit(LINK[key],pdf): continue
            try: r=affidavit.read(pdf,second=second.read)          # both models must agree
            except second.Wait: break                              # the second model has no allowance left today: go on tomorrow
            tried[tag]=tried.get(tag,0)+1
        except Exception as e: err.append(f'Affidavit of {n}: {type(e).__name__}: {str(e)[:120]}'); 
        else:
            if r['ok'] and strong(r.get('name') or '',n): x.append({k:v for k,v in dict(c=r['cases'],v=r['convicted']).items()   # not wealth: in trials the machine's totals did not match ADR's
                    if v is not None}); good+=1; save(D+f'filed/{slug}.json',f)
            else: no+=1
        if len(err)>12: break
    if good or no: act.append(f'**Affidavits read:** {good} added to the site, {no} not clear enough to use.')
# ---------- 2. Who sits in Parliament and in Telangana's council today ----------
def members():
    """Fetches the official lists, rebuilds the "my area" data and says who changed. build_here.py refuses to write if a seat does not match."""
    import subprocess
    O=os.environ.get('OYE_SRC',H+'/sources/official/'); O=O if O.endswith('/') else O+'/'; new={}
    a=get('https://sansad.in/api_ls/member?loksabha=18&page=1&size=600&locale=en'); assert len(json.loads(a)['membersDtoList'])>=520,'the Lok Sabha list is too short'; new['ls.json']=a
    a=get('https://sansad.in/api_rs/member/member-list?mpFlag=1&page=1&size=300&locale=en'); assert len(json.loads(a))>=200,'the Rajya Sabha list is too short'; new['rs_sitting.json']=a
    a=get('https://www.telangana.gov.in/legislature/members-of-legislative-council/'); assert a.count('Local Authorities')>=8,'the Telangana council list has changed shape'; new['telangana_mlc.html']=a
    for k,v in new.items(): open(O+k,'w',encoding='utf8').write(v)
    p=D+'here/national.json'; old=J(p) if os.path.exists(p) else None; q=D+'here/telangana.json'; oldt=J(q) if os.path.exists(q) else None
    r=subprocess.run([sys.executable,H+'/build_here.py','--site',SITE,'--src',O],capture_output=True,text=True,timeout=300)
    if r.returncode: raise RuntimeError('build_here.py stopped: '+(r.stderr.strip().split('\n') or [''])[-1])
    n=J(p); ch=[]
    if old:
        for i,x in n['mp'].items():
            y=old['mp'].get(i,{})
            if (x.get('n'),x.get('vac'))!=(y.get('n'),y.get('vac')): ch.append(f"{x['seat']}: {y.get('n') or 'empty'} is now {x.get('n') or 'empty'}")
        f=lambda z:{(s,m['n']) for s,L in z['rs'].items() for m in L}
        ch+=[f'Rajya Sabha, joined: {m}' for _,m in sorted(f(n)-f(old))]+[f'Rajya Sabha, left: {m}' for _,m in sorted(f(old)-f(n))]
        if len(ch)>60:
            json.dump(old,open(p,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':')); raise RuntimeError(f'{len(ch)} members changed at once. That looks like a broken list, so nothing was changed.')
        if not ch and {k:v for k,v in n.items() if k!='asof'}=={k:v for k,v in old.items() if k!='asof'} and old['asof'][:7]==n['asof'][:7]: json.dump(old,open(p,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))   # only the date moved: refresh it monthly, not daily
    t=J(q); same=lambda x,y:{k:v for k,v in x.items() if k!='asof'}=={k:v for k,v in y.items() if k!='asof'}
    if oldt and same(oldt,t) and oldt['asof'][:7]==t['asof'][:7]: json.dump(oldt,open(q,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))   # as above
    if ch: act.append('**Members changed:**\n  - '+'\n  - '.join(ch[:40]))
    info.append(f"Members: {len(n['mp'])} Lok Sabha seats, {sum(map(len,n['rs'].values()))} Rajya Sabha members, from official lists.")
# ---------- 2b. Chief Ministers and state councils ----------
def states():
    import subprocess
    p=D+'here/states.json'; old=J(p) if os.path.exists(p) else None
    r=subprocess.run([sys.executable,H+'/states.py','--site',SITE,'--cache',os.environ.get('OYE_CACHE',H+'/cache/states')],capture_output=True,text=True,timeout=900)
    if r.returncode: raise RuntimeError('states.py stopped: '+(r.stderr.strip().split('\n') or [''])[-1])
    n=J(p); ch=[]
    for s,d in n['st'].items():
        o=(old or {'st':{}})['st'].get(s,{}); a,b=(o.get('cm') or {}).get('n'),(d.get('cm') or {}).get('n')
        if old and a!=b: ch.append(f"{s}: the Chief Minister was {a}, now {b}")
        f=lambda z:{m['n'] for m in z.get('mlc',[])}
        if old and f(o)!=f(d): ch.append(f"{s} council: joined {', '.join(sorted(f(d)-f(o))) or 'nobody'}; left {', '.join(sorted(f(o)-f(d))) or 'nobody'}")
    rd=lambda z:sum('c' in m for d in (z or {'st':{}})['st'].values() for m in d.get('mlc',[]))
    if old and rd(n)>rd(old): act.append(f"**Council members' sworn papers read:** {rd(n)-rd(old)} more, {rd(n)} in all.")
    if sum('Chief Minister' in c for c in ch)>4:
        json.dump(old,open(p,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':')); raise RuntimeError('more than four Chief Ministers changed at once. That looks like a broken page, so nothing was changed.')
    if ch: act.append('**States changed:**\n  - '+'\n  - '.join(ch[:30]))
    for l in r.stdout.split('\n'):
        if l.startswith('CHECK') and not l.startswith('CHECK karnataka: legislature site says SIDDARAMAIAH'): info.append(l[6:])
    info.append(f"States: {sum(bool(d.get('cm')) for d in n['st'].values())} Chief Ministers, {sum(len(d.get('mlc',[])) for d in n['st'].values())} council members, from official sites.")
# ---------- 2c. Village members: each state goes live once every panchayat in it has been read ----------
def villages():
    import subprocess
    V=os.environ.get('OYE_VILLAGES',H+'/../villages'); p=D+'w/index.json'
    TW=H+'/../towns'
    if not os.path.isdir(V+'/raw') or not os.path.exists(p): return
    old=J(p); r=subprocess.run([sys.executable,H+'/build_wards.py','--site',SITE,'--villages',V]+(['--towns',TW] if os.path.isdir(TW) else []),capture_output=True,text=True,timeout=1500)
    if r.returncode: raise RuntimeError('build_wards.py stopped: '+(r.stderr.strip().split('\n') or [''])[-1])
    n=J(p); new=[s for s in n if n[s].get('v') and not old.get(s,{}).get('v')]
    nt=[s for s in n if n[s].get('n') and not old.get(s,{}).get('n')]
    if nt: act.append('**Town members added:** '+', '.join(f"{s} ({n[s]['n']:,})" for s in nt))
    if new: act.append('**Village members added:** '+', '.join(f"{s} ({n[s]['v']:,})" for s in new))
    info.append(f"Wards: {sum(x.get('n',0) for x in n.values()):,} town members in {sum('n' in x for x in n.values())} states, {sum(x.get('v',0) for x in n.values()):,} village members in {sum('v' in x for x in n.values())} states.")
# ---------- 3. New ADR reports ----------
def reports():
    seen=set(state.get('adr',[])); now={}
    for p in ('combined-reports','punjab','uttar-pradesh','uttarakhand','goa','manipur'):
        t=get('https://adrindia.org/'+p); L=re.findall(r'href="(/content/[^"#?]+)"[^>]*>\s*([^<]{12,300})<',t)
        if not L: err.append(f'ADR page /{p} lists no reports. The page may have changed.')
        for a,b in L: now[a]=re.sub(r'\s+',' ',html.unescape(b)).strip()
    if seen:
        for a in sorted(set(now)-seen): act.append(f'**New ADR report:** [{now[a]}](https://adrindia.org{a}). It is not loaded yet.')
    state['adr']=sorted(seen|set(now)); info.append(f'ADR: {len(now)} reports listed.')
# ---------- 4. Is the live site well ----------
def live():
    t=get(LIVE+'/'); assert 'We voted blind' in t,'home page text is missing'; m=json.loads(get(LIVE+'/data/m/punjab.json')); assert len(m['seats'])==117,'Punjab file is wrong'
    for p in ('/here/','/next/','/compare/','/accused/','/mlas/','/promises/'): get(LIVE+p)
    info.append('Live site: home, six pages and data load.')
def run(n,f):
    try: f()
    except Exception as e: err.append(f'{n} failed: {type(e).__name__}: {str(e)[:300]}')
if __name__=='__main__':
    run('ECI portal',filings); run('Affidavits',sworn); run('Members',members); run('States',states); run('Villages',villages); run('ADR reports',reports)
    if '--skip-live' not in A: run('Live site',live)
    json.dump(state,open(STATE,'w'),ensure_ascii=False,indent=0); os.makedirs(OUT,exist_ok=True)
    R=[f'# Daily check, {TODAY}','']+(['## New today','']+[f'- {x}' for x in act]+[''] if act else ['Nothing new today.',''])+(['## Problems','']+[f'- {x}' for x in err]+[''] if err else [])+['## Checked','']+[f'- {x}' for x in info]
    open(OUT+'/report.md','w').write('\n'.join(R)+'\n'); print('\n'.join(R))
    json.dump(dict(date=TODAY,act=act,problems=err,info=info),open(OUT+'/result.json','w'),ensure_ascii=False)
