"""Daily check. It publishes by itself, through gx10/run.sh, only what passes every check.
  python3 daily.py [--site DIR] [--state FILE] [--out DIR] [--skip-live]
Figures come from official sources only: the ECI affidavit portal, Parliament's member lists and state governments. ADR's list of reports is read only with OYE_ADR=1: its terms ask for written consent first.
Every new case count is checked against the latest news (news.py) before it goes live, and older counts are checked again in turn.
A person approves every new count above zero (approve.py). Nothing goes out for a seat that is in its election pause (election.py).
Writes: data/filed/*.json, data/here/*.json, the state file and the report.
It never writes an amount of money, and news never changes a number. Counts come from affidavits, through affidavit.py, mlc.py or pipeline/."""
import hashlib,json,re,os,sys,html,time,difflib,datetime,urllib.request as U,urllib.error
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import eci,affidavit,news,approve,election,twice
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
            quiet=[s for s in set(out)|set(old['rows']) if election.blocked(slug,s,'lists')]      # these seats keep yesterday's list until voting ends
            for s_ in quiet:
                if s_ in old['rows']: out[s_]=old['rows'][s_]
                else: out.pop(s_,None)
            if quiet: info.append(f'{name}: the lists of {len(quiet)} seats are held, {election.blocked(slug,quiet[0],"lists")}.')
            a={(s,x[0],x[1]) for s,L in old['rows'].items() for x in L}; b={(s,x[0],x[1]) for s,L in out.items() for x in L}
            if out!=old['rows']: act.append(f'**{name}:** {len(b)} people have filed for {len(out)} seats ({len(b-a)} new, {len(a-b)} gone, statuses updated).'); save(D+f'filed/{slug}.json',dict(asof=TODAY,rows=out))
    seats_twice()
LINK={}
def seats_twice():
    """who has filed for two seats. Tells the owner once about each, and about a name that appears in more than two"""
    F={s:J(D+f'filed/{s}.json')['rows'] for s in ST if os.path.exists(D+f'filed/{s}.json')}; seen=state.setdefault('twice',[]); say=lambda v:' and '.join(f"{i.replace('-',' ').title()} ({ST[s][0]})" for s,i,_ in v)
    for (k,p),v in twice.pairs(F).items():
        t='|'.join(sorted(f'{s}/{i}' for s,i,_ in v))+'|'+k
        if t not in seen: seen.append(t); act.append(f'**Filed for two seats:** {v[0][2][0]} ({p}), {say(v)}.')
    for (k,p),v in twice.many(F).items():
        t=f'many|{len(v)}|{k}|{p}'
        if t not in seen: seen.append(t); act.append(f'**Look at this:** {v[0][2][0]} ({p}) appears in {len(v)} seats: {say(v)}. The law allows two, so they cannot all be one person. They are not linked.')
# ---------- News: the last check before a count goes live ----------
NEWS=D+'here/news.json'; DOWN=[]
def shown(p,L):
    for n in tell(p['key'],L): act.append(f"**{p['n']}, {p['seat']}:** {news.WORD[n['e']]} on {n['d']}, reported by {' and '.join(s[0] for s in n['src'])}. Shown beside the sworn count.")
def told():
    if not os.path.exists(NEWS): return dict(asof=TODAY,p={})
    return J(NEWS)
def tell(key,notes):
    """puts reported results beside a person's count. The number itself is never touched"""
    o=told(); L=o['p'].get(key,[]); had={(x['e'],x['d']) for x in L}
    more=[]
    for n in notes:
        if n['d'] and not any(n['e']==e and abs((news.day(n['d'])-news.day(d)).days)<=2 for e,d in had): more.append(n); had.add((n['e'],n['d']))
    for n in more: approve.log('court result shown',key=key,e=n['e'],d=n['d'],src=n['src'],by=n.get('by','two newsrooms'))
    if more: o['p'][key]=sorted(L+more,key=lambda x:x['d'],reverse=True); o['asof']=TODAY; save(NEWS,o)
    return more
def cleared(p,live=False,fig=None,paper=None,was=None,note='',ver=''):
    """-> True if this person's count may go live. False: it waits, for tomorrow or for a person's decision. fig: the new count. It gets the day of approval as "ok" """
    why=election.person(p,'results' if live else 'counts')
    if why: HELD[why]=HELD.get(why,0)+1; return False
    if fig is not None and approve.refused(p,fig,ver): return False
    S=state.setdefault('news',{}); A=S.setdefault('ask',{})
    if DOWN: return False
    a=A.get(p['key'],{}); did=news.said().get(a.get('id')); kept=a.get('kept',[])+([news.fixed(a['n'],a['id'])] if did=='note' else [])      # results the owner chose to show stay chosen, even if the search misses them today
    if did=='drop' and not live: return False
    p=p|{'known':[(x['e'],x['d']) for x in told()['p'].get(p['key'],[])]}
    try: r,x=news.check(p)
    except news.Wait as e: DOWN.append(str(e)); err.append(f'News check: {e}. New case counts wait until it works again.'); return False
    S.setdefault('seen',{})[p['key']]=TODAY; A.pop(p['key'],None); yes=approve.ask(state,p,fig,paper,was,note,ver) if fig is not None else ''      # asked now, so that both questions can be answered on the same day
    if r=='ask':
        if live: shown(p,kept+x['notes'])       # what two newsrooms agree on does not wait for the doubtful one
        if not x['drop']:
            A[p['key']]=dict(id=x['id'],quote=x['quote'],line=news.line(p,x),n={k:x[k] for k in ('e','d','src','on')}|{'by':'person'},kept=kept,live=live,who=p['n'],seat=p['seat'],sworn=p['sworn'])
            if x['id'] not in S.setdefault('told',[]): S['told'].append(x['id']); act.append(('**Needs a check.** ' if live else '**Needs your decision.** ')+news.line(p,x)[2:].replace(':**',':',1))
        return False
    if yes is None: return False
    shown(p,kept+(x if r=='note' else []))
    if fig is not None:
        if yes: fig['ok']=yes
        approve.log('published',key=p['key'],n=p['n'],seat=p['seat'],st=p['st'],c=fig.get('c'),v=fig.get('v'),was=was,paper=paper,ver=ver,approved=yes or 'zero, no approval needed')
    return True
HELD={}
def sworn():
    """Reads the affidavits of people who have filed, with the GX10's model. Saves a figure only if affidavit.py is sure. Big parties first. Stops after OYE_MINUTES."""
    end=time.time()+60*int(os.environ.get('OYE_MINUTES','300')); tried=state.setdefault('tried',{}); held=state.setdefault('held',{}); good=no=0; port=eci.Portal(); T={}
    big={k:i for i,k in enumerate(('BJP','INC','SP','BSP','AAP','SAD','TMC','NPP','UKD','RLD'))}
    for key in sorted((k for k,u in LINK.items() if u),key=lambda k:(big.get(k[3],50),k)):
        slug,i,n,pa=key; f=T.setdefault(slug,J(D+f'filed/{slug}.json')); x=next((x for x in f['rows'].get(i,[]) if x[0]==n and x[1]==pa),None); tag='|'.join(key)
        if not x or len(x)>3 or x[2].lower() in('rejected','withdrawn') or (tried.get(tag,0)>=2 and tag not in held): continue
        if time.time()>end: info.append('Affidavits: stopped at the time limit, the rest continue tomorrow.'); break
        who=news.person('f|'+tag,n,next((s[1] for s in J(D+f'm/{slug}.json')['seats'] if s[0]==i),i.replace('-',' ')),ST[slug][0],sworn=(datetime.date.today()-datetime.timedelta(days=60)).isoformat())
        def live_(fig):
            nonlocal good; new={k:v for k,v in fig.items() if k!='h'};      # h, the fingerprint of the paper, stays on this machine
            T.update({s:J(D+f'filed/{s}.json') for s in ST if s not in T and os.path.exists(D+f'filed/{s}.json')}); o=twice.clash({s:z['rows'] for s,z in T.items()},held,slug,i,n,pa,fig)
            if cleared(who,fig=new,paper=str(LINK[key]),note=f"the paper for {o[1].replace('-',' ').title()}, {ST[o[0]][0]}, says {o[2]['c']} cases" if o else '',ver=fig.get('h','')): x.append(new|{'nc':TODAY}); held.pop(tag,None); good+=1; save(D+f'filed/{slug}.json',f)
            else: held[tag]=fig
        if tag in held: live_(held[tag]); continue             # already read off the paper, waiting on the news check
        pdf=OUT+'/a.pdf'; os.makedirs(OUT,exist_ok=True)
        try:
            if not port.affidavit(LINK[key],pdf): continue
            h=hashlib.sha256(open(pdf,'rb').read()).hexdigest()[:16] if os.path.exists(pdf) else ''; r=affidavit.read(pdf); tried[tag]=tried.get(tag,0)+1
        except Exception as e: err.append(f'Affidavit of {n}: {type(e).__name__}: {str(e)[:120]}'); 
        else:
            if r['ok'] and strong(r.get('name') or '',n): live_({k:v for k,v in dict(c=r['cases'],v=r['convicted'],h=h or None).items() if v is not None})   # not wealth: in trials the machine's totals did not match ADR's
            else: no+=1
        if len(err)>12: break
    if good or no: act.append(f'**Affidavits read:** {good} added to the site after the news check, {no} not clear enough to use.')
    if held: info.append(f'{len(held)} case counts are read but not live: they wait for the news check, for approval or for an election pause, or were refused.')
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
def councils(old,n):
    """a council member's count that is new or different goes live only after the news check"""
    for s,d in n['st'].items():
        was={m['n']:m for m in old['st'].get(s,{}).get('mlc',[])}; name=next((x['st'] for x in J(SITE+'/data/mlastates.json') if x['slug']==s),s)
        for m in d.get('mlc',[]):
            w=was.get(m['n'],{})
            if 'c' not in m: continue
            if (w.get('c'),w.get('v'))==(m['c'],m.get('v')): m.update({k:w[k] for k in ('nc','ok') if k in w}); continue
            fig={k:m[k] for k in ('c','v') if k in m}
            if cleared(news.person(f"mlc|{s}|{m['n']}",m['n'],m.get('a') or name,name,y=m.get('y') or 2020),fig=fig,paper=m.get('u'),was=w.get('c'),ver=m.get('u') or ''): m.update(fig,nc=TODAY)
            else: [m.pop(k,None) for k in ('c','v','w','y')]; m['np']='We have read the sworn paper and are still checking it.'      # the same words whatever the count is
def states():
    import subprocess
    p=D+'here/states.json'; old=J(p) if os.path.exists(p) else None
    r=subprocess.run([sys.executable,H+'/states.py','--site',SITE,'--cache',os.environ.get('OYE_CACHE',H+'/cache/states')],capture_output=True,text=True,timeout=900)
    if r.returncode: raise RuntimeError('states.py stopped: '+(r.stderr.strip().split('\n') or [''])[-1])
    n=J(p); ch=[]
    if old: councils(old,n); n=old if n['st']==old['st'] else n; save(p,n)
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
    held=dict(l[5:].split('|',1) for l in r.stdout.split('\n') if l.startswith('HELD ')); was=state.get('villages_held',{})
    for s,w in held.items():
        if was.get(s)!=w: act.append(f'**Village list held back, {s}:** {w}. Look at it before it goes live: jobs/README.md, "Village lists".')
    state['villages_held']=held
    n=J(p); new=[s for s in n if n[s].get('v') and not old.get(s,{}).get('v')]
    nt=[s for s in n if n[s].get('n') and not old.get(s,{}).get('n')]
    if nt: act.append('**Town members added:** '+', '.join(f"{s} ({n[s]['n']:,})" for s in nt))
    if new: act.append('**Village members added:** '+', '.join(f"{s} ({n[s]['v']:,})" for s in new))
    info.append(f"Wards: {sum(x.get('n',0) for x in n.values()):,} town members in {sum('n' in x for x in n.values())} states, {sum(x.get('v',0) for x in n.values()):,} village members in {sum('v' in x for x in n.values())} states.")
# ---------- 2d. The news about everyone whose count is already live ----------
def everyone():
    """key, name, seat, state, cases, and when it was sworn"""
    N=J(D+'here/national.json'); o=[]; SN_={re.sub('[^a-z]','',z['st'].lower()):z['st'] for z in J(SITE+'/data/mlastates.json')}; q=SITE+'/data/court.json'; court=J(q) if os.path.exists(q) else {}
    for x in N['mp'].values():
        if x.get('id') and x.get('c') is not None: o.append((x['c'],news.person('mp|'+x['id'],x['n'],x['seat'],x['st'],sworn=news.LS)|({'skip':('set_aside','stayed')} if x['id'] in court else {})))      # court.json already shows that ruling, from the court itself
    for s,L in N['rs'].items():
        for x in L:
            if x.get('c') is not None: o.append((x['c'],news.person('rs|'+x['n'],x['n'],SN_.get(s,s.title()),SN_.get(s,s.title()),y=x.get('y') or datetime.date.today().year-1)))
    for fn in sorted(os.listdir(D+'m')):
        f=J(D+'m/'+fn); [o.append((r[9],news.person(f'mla|{fn[:-5]}|{r[0]}|{r[3]}',r[3],r[1],f['st'],y=r[17]))) for r in f['seats']]
    q=SITE+'/data/mla-papers.json'      # MLAs who are not in ADR's report: their papers were read by hand. None: the number is not known
    for k,w in (J(q)['ac'] if os.path.exists(q) else {}).items():
        s,i=k.split('/'); m=D+f'm/{s}.json'; o.append((1 if w['c'] is None else w['c'],news.person(f"mla|{s}|{i}|{w['n']}",w['n'],re.sub(r'-(sc|st)$','',i).replace('-',' ').title(),J(m)['st'] if os.path.exists(m) else s.replace('-',' ').title(),y=w['y'])))
    for s,d in (J(D+'here/states.json') if os.path.exists(D+'here/states.json') else {'st':{}})['st'].items():
        for m in d.get('mlc',[]):
            if 'c' in m: o.append((m['c'],news.person(f"mlc|{s}|{m['n']}",m['n'],m.get('a') or s.replace('-',' ').title(),s.replace('-',' ').title(),y=m.get('y') or 2020)))
    for slug,(name,_) in ST.items():
        p=D+f'filed/{slug}.json'; seat={r[0]:r[1] for r in J(D+f'm/{slug}.json')['seats']}
        for i,L in (J(p)['rows'] if os.path.exists(p) else {}).items():
            for x in L:
                if len(x)>3: o.append((x[3]['c'],news.person(f'f|{slug}|{i}|{x[0]}|{x[1]}',x[0],seat.get(i,i.replace('-',' ')),name,sworn=x[3].get('nc') or TODAY)))
    return o
def newsround():
    """as many people as fit in OYE_NEWS_MINUTES: those with cases first, longest unchecked first"""
    end=time.time()+60*int(os.environ.get('OYE_NEWS_MINUTES','60')); seen=state.setdefault('news',{}).setdefault('seen',{}); P=everyone(); keys={p['key'] for _,p in P}; k=0
    o=told(); gone=[x for x in o['p'] if x not in keys and not x.startswith('mp|')]
    if gone and len(gone)<=max(5,len(o['p'])//5): [o['p'].pop(x) for x in gone]; o['asof']=TODAY; save(NEWS,o)      # the seat has a new member: the old one's notes go with them
    A=state['news'].setdefault('ask',{}); say=news.said()
    quiet={p['key'] for _,p in P if election.person(p,'results')}; P=[x for x in P if x[1]['key'] not in quiet]
    if quiet: info.append(f'News: {len(quiet)} people are in an election pause and were left as they are.')
    for _,p in P:                       # the owner's decisions about counts already live come first, and need no new search
        a=A.get(p['key']); did=say.get(a['id']) if a else None
        if did: shown(p,a.get('kept',[])+([news.fixed(a['n'],a['id'])] if did=='note' else [])); A.pop(p['key'])
    for c,p in sorted(P,key=lambda x:(seen.get(x[1]['key'],'')>'' and x[0]==0,seen.get(x[1]['key'],''),-x[0])):
        if time.time()>end or DOWN: break
        cleared(p,True); k+=1
    info.append(f"News: {k} people checked today, {sum(x in seen for x in keys)} of {len(keys)} at least once, {len(told()['p'])} carry a note, {len(state['news'].get('ask',{}))} wait for a decision.")
def dates():
    """the day each MP's record was last checked against the news, and last read by a person, for the report cards. Weekly, or when a person has reviewed one"""
    p=D+'here/checked.json'; old=J(p) if os.path.exists(p) else dict(asof='2000-01-01',p={}); seen=state.get('news',{}).get('seen',{}); R=approve.said()['reviewed']; n={}
    for k,d in seen.items():
        if k.startswith('mp|'): n.setdefault(k,{})['news']=d
    for k,d in R.items():
        if k.startswith('mp|'): n.setdefault(k,{})['person']=d
    fresh={k:x['person'] for k,x in n.items() if 'person' in x}!={k:x['person'] for k,x in old['p'].items() if 'person' in x}
    if n and n!=old['p'] and (fresh or (datetime.date.today()-datetime.date.fromisoformat(old['asof'])).days>=7 or not old['p']): save(p,dict(asof=TODAY,p=n))
def approvals():
    approve.tidy(state); W=state.get('approve',{}); d=approve.said()['ids']; L=[x for x in W.values() if x['id'] not in d]; v=sum(bool(x['v']) for x in L)
    if L: act.append(f"**Needs your approval:** {len(L)} new case {'count' if len(L)==1 else 'counts'}{f', {v} with a conviction' if v else ''}. See: approve.py list")
    for w,k in HELD.items(): info.append(f'{k} held, {w}.')
# ---------- 3. New ADR reports ----------
def reports():
    if os.environ.get('OYE_ADR')!='1': info.append('ADR: not read. Its terms ask for written consent before automatic collection. With consent, set OYE_ADR=1.'); return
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
    run('ECI portal',filings); run('Affidavits',sworn); run('Members',members); run('States',states); run('Villages',villages); run('News',newsround); run('Dates',dates); run('Approvals',approvals); run('ADR reports',reports)
    if '--skip-live' not in A: run('Live site',live)
    json.dump(state,open(STATE,'w'),ensure_ascii=False,indent=0); os.makedirs(OUT,exist_ok=True)
    R=[f'# Daily check, {TODAY}','']+(['## New today','']+[f'- {x}' for x in act]+[''] if act else ['Nothing new today.',''])+(['## Problems','']+[f'- {x}' for x in err]+[''] if err else [])+['## Checked','']+[f'- {x}' for x in info]
    open(OUT+'/report.md','w').write('\n'.join(R)+'\n'); print('\n'.join(R))
    json.dump(dict(date=TODAY,act=act,problems=err,info=info),open(OUT+'/result.json','w'),ensure_ascii=False)
