"""Daily check. It proposes, a person approves.
  python3 jobs/daily.py [--site DIR] [--skip-live]
Reads: ECI affidavit portal, Wikipedia (names parties have announced), ADR's list of reports, and the live site.
Writes: data/filed/*.json and the "ann" part of data/m/*.json, jobs/state.json, jobs/out/report.md.
It never writes a criminal case, a conviction or an amount of money. Those come only from pipeline/, with checks against ADR's totals."""
import json,re,os,sys,html,difflib,datetime,urllib.request as U
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import eci
H=os.path.dirname(os.path.abspath(__file__)); A=sys.argv; SITE=A[A.index('--site')+1] if '--site' in A else os.path.join(H,'..','india-political-map'); D=SITE+'/public/data/'
ST={'punjab':('Punjab','S19'),'uttar-pradesh':('Uttar Pradesh','S24'),'uttarakhand':('Uttarakhand','S28'),'goa':('Goa','S05'),'manipur':('Manipur','S14')}
LIVE='https://openyoureyes.in'; TODAY=datetime.date.today().isoformat(); J=lambda p:json.load(open(p,encoding='utf8'))
def save(p,o): os.makedirs(os.path.dirname(p),exist_ok=True); t=json.dumps(o,ensure_ascii=False,separators=(',',':')); open(p,'w',encoding='utf8').write(t)
def get(u): return U.urlopen(U.Request(u,headers={'User-Agent':eci.UA}),timeout=40).read().decode('utf8','ignore')
state=J(H+'/state.json') if os.path.exists(H+'/state.json') else {}; act=[]; info=[]; err=[]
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
                if r not in out[i]: out[i].append(r)
            if un: err.append(f'{name}: {len(un)} seat names not recognised: {", ".join(sorted(un)[:12])}. Add them to seat_alias.json.')
            old=J(D+f'filed/{slug}.json') if os.path.exists(D+f'filed/{slug}.json') else {'rows':{}}
            a={(s,x[0],x[1]) for s,L in old['rows'].items() for x in L}; b={(s,x[0],x[1]) for s,L in out.items() for x in L}
            if out!=old['rows']: act.append(f'**{name}:** {len(b)} people have filed for {len(out)} seats ({len(b-a)} new, {len(a-b)} gone, statuses updated).'); save(D+f'filed/{slug}.json',dict(asof=TODAY,rows=out))
# ---------- 2. Who parties have announced ----------
def clean(c): 
    c=re.sub(r'<ref[^>]*/>|<ref.*?</ref>|<!--.*?-->|<br\s*/?>',' ',c,flags=re.S); c=re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]',r'\1',c); c=re.sub(r"\{\{[^{}]*\}\}|<[^>]+>|'''?",' ',c); c=re.sub(r'^\s*(?:(?:style|rowspan|colspan|class|align|bgcolor)\s*=\s*"[^"]*"\s*)+\|','',c.strip()); return re.sub(r'\s+',' ',html.unescape(c)).strip(' |')
def announced(w):
    out=[]; seat=pa=None
    i=w.find('==Candidates'); w=w[i:]; j=re.search(r'\n==[^=]',w[5:]); w=re.sub(r'<ref[^>]*/>|<ref.*?</ref>','',w[:j.start()+5] if j else w,flags=re.S).replace('||','\n|')
    for l in w.split('\n'):
        l=l.strip()
        if l.startswith('|-') or l.startswith('{|') or l.startswith('|}'): pa=None; continue
        m=re.search(r'\[\[[^\]|]*Assembly constituency[^\]|]*\|([^\]]+)\]\]',l)
        if m: seat=m.group(1); pa=None; continue
        m=re.search(r'\{\{\s*(?:Party name with colou?r|Full party name with colou?r|Party color cell)[^|}]*\|\s*([^|}]+)',l,re.I)
        if m: pa=m.group(1); continue
        if l.startswith('|') and pa and seat:
            n=clean(l[1:]); 
            if n and re.search('[A-Za-z]{3}',n) and n.upper() not in('TBD','TBA','N/A') and len(n)<60: out.append((seat,party(pa),n))
            pa=None
    return out
def parties():
    for slug,(name,_) in ST.items():
        j=json.loads(get(f"https://en.wikipedia.org/w/api.php?action=parse&page=2027_{name.replace(' ','_')}_Legislative_Assembly_election&prop=wikitext|revid&format=json&formatversion=2")); w=j['parse']['wikitext']; L=announced(w)
        poll=re.search(r'Date of Poll[^\n]*\n\|?\s*([^\n]+)',w); poll=clean(poll.group(1)) if poll else ''
        if poll and poll.upper()!='TBD' and state.get('poll',{}).get(slug)!=poll: act.append(f'**{name} voting date:** Wikipedia now says “{poll}”. Confirm it on eci.gov.in, then update `lib/mla.ts`.')
        state.setdefault('poll',{})[slug]=poll
        f,find=seats(slug); old={(s,a[0],a[1]) for s,X in f['ann'].items() for a in X}; keep={s:[a for a in X if a[2]=='uk'] for s,X in f['ann'].items()}   # names not from Wikipedia stay
        if not L:
            info.append(f'{name}: no announced names on Wikipedia.'); continue
        was={(s,a[1]):a for s,X in f['ann'].items() for a in X}; new={s:X for s,X in keep.items() if X}; by={s[0]:s for s in f['seats']}; un=[]; same=[]
        fromwiki={(find(a),b) for a,b,_ in L}; new={s:Y for s,X in new.items() if (Y:=[a for a in X if (s,a[1]) not in fromwiki])}   # Wikipedia now covers this one
        for seat,pa,n in L:
            i=find(seat)
            if not i: un.append(seat); continue
            o=was.get((i,pa)); r=by.get(i)
            if o and nm(o[0])==nm(n): new.setdefault(i,[]).append(o); continue
            hit=int(bool(r and r[4]==pa and strong(r[3],n)))
            if hit: same.append(f'{n} = sitting MLA {r[3]} ({r[1]})')
            new.setdefault(i,[]).append([n,pa,{'punjab':'pb','uttar-pradesh':'up'}.get(slug,'wk'),hit,None])
        if un: err.append(f'{name}: seats not recognised: {", ".join(sorted(set(un)))[:300]}')
        now={(s,a[0],a[1]) for s,X in new.items() for a in X}; plus,minus=now-old,old-now
        if len(minus)>max(8,.2*len(old)): err.append(f'{name}: {len(minus)} announced names vanished at once. That looks like a broken page, so nothing was changed.'); continue
        q=SITE+'/data/mlastates.json'; z=J(q)
        if any(r['slug']==slug and r['ann']!=len(now) for r in z): [r.update(ann=len(now)) for r in z if r['slug']==slug]; open(q,'w',encoding='utf8').write(json.dumps(z,ensure_ascii=False,indent=0))
        if plus or minus:
            sn={s[0]:s[1] for s in f['seats']}|{v[0]:v[1] for v in f['vac']}; t=lambda X:'; '.join(f'{sn[s]}: {n} ({p})' for s,n,p in sorted(X)[:40])+(' …' if len(X)>40 else '')
            act.append(f'**{name}, announced candidates:** {len(plus)} added, {len(minus)} removed.'+(f'\n  - Added: {t(plus)}' if plus else '')+(f'\n  - Removed: {t(minus)}' if minus else ''))
            if same: act.append('**Check these matches by hand.** Approving shows the MLA’s cases beside the name:\n  - '+'\n  - '.join(same))
            f['ann']={k:new[k] for k in sorted(new)}; f['src'].setdefault('wk',[f'Wikipedia, 2027 {name} election',f"https://en.wikipedia.org/wiki/2027_{name.replace(' ','_')}_Legislative_Assembly_election"]); save(D+f'm/{slug}.json',f)
        else: info.append(f'{name}: {len(now)} announced names, no change.')
# ---------- 3. New ADR reports ----------
def reports():
    seen=set(state.get('adr',[])); now={}
    for p in ('combined-reports','punjab','uttar-pradesh','uttarakhand','goa','manipur'):
        t=get('https://adrindia.org/'+p); L=re.findall(r'href="(/content/[^"#?]+)"[^>]*>\s*([^<]{12,300})<',t)
        if not L: err.append(f'ADR page /{p} lists no reports. The page may have changed.')
        for a,b in L: now[a]=re.sub(r'\s+',' ',html.unescape(b)).strip()
    if seen:
        for a in sorted(set(now)-seen): act.append(f'**New ADR report:** [{now[a]}](https://adrindia.org{a}). It needs a person to load it through `pipeline/`.')
    state['adr']=sorted(seen|set(now)); info.append(f'ADR: {len(now)} reports listed.')
# ---------- 4. Is the live site well ----------
def live():
    t=get(LIVE+'/'); assert 'We voted blind' in t,'home page text is missing'; m=json.loads(get(LIVE+'/data/m/punjab.json')); assert len(m['seats'])==117,'Punjab file is wrong'
    for p in ('/next/','/compare/','/accused/','/mlas/','/promises/'): get(LIVE+p)
    info.append('Live site: home, five pages and data load.')
def run(n,f):
    try: f()
    except Exception as e: err.append(f'{n} failed: {type(e).__name__}: {str(e)[:300]}')
if __name__=='__main__':
    run('ECI portal',filings); run('Announced candidates',parties); run('ADR reports',reports)
    if '--skip-live' not in A: run('Live site',live)
    json.dump(state,open(H+'/state.json','w'),ensure_ascii=False,indent=0); os.makedirs(H+'/out',exist_ok=True)
    R=[f'# Daily check, {TODAY}','']+(['## Needs your decision','']+[f'- {x}' for x in act]+[''] if act else ['Nothing new today.',''])+(['## Problems','']+[f'- {x}' for x in err]+[''] if err else [])+['## Checked','']+[f'- {x}' for x in info]
    open(H+'/out/report.md','w').write('\n'.join(R)+'\n'); print('\n'.join(R))
    g=os.environ.get('GITHUB_OUTPUT')
    if g: open(g,'a').write(f'changed={"yes" if act else "no"}\nproblems={"yes" if err else "no"}\n')
