"""Fills the gaps in the lists of village and town members. Runs by itself on the GX10, at night or for days: python3 gaps.py run    (python3 gaps.py show: how far it is)
1. asks eGramSwaraj, for every state without a village list, whether it holds one, and for which year
2. looks at the State Election Commissions' sites for states without a town list, and notes where their results are. Only the layout: titles, links, form fields and column headings, never a person's row
3. collects the village lists that exist, smallest state first, with villages.py. It can be stopped and started again
It publishes nothing. The daily job takes a state once it is complete and has passed its checks (build_wards.py). Only the current year's lists are collected: an older one names people who may have left office.
gaps/status.json holds the result. With keys/desk it also goes to the private mailbox as gaps.json, so that Claude can write the missing collectors without a person in between."""
import json,os,re,sys,time,html,socket,subprocess,datetime,fcntl,urllib.parse as Q,urllib.request
H=os.path.dirname(os.path.abspath(__file__)); B=os.environ.get('OYE_BASE',H+'/..'); G=B+'/gaps'; V=os.environ.get('OYE_VILLAGES',B+'/villages'); F=G+'/status.json'; E=os.environ.get('OYE_EGRAM','https://egramswaraj.gov.in/')
UA='OpenYourEyesBot/1.0 (public election records; checks once a day)'; NAP=float(os.environ.get('OYE_NAP','20')); PAGES=int(os.environ.get('OYE_PAGES','40')); SEARX=os.environ.get('OYE_SEARX','http://localhost:8080')
T=time.localtime(); YEAR=T.tm_year-(T.tm_mon<4)
VILLAGE={31:'lakshadweep',34:'puducherry',35:'andaman-and-nicobar-islands',37:'ladakh',38:'dadra-and-nagar-haveli-and-daman-and-diu',1:'jammu-and-kashmir',2:'himachal-pradesh',3:'punjab',5:'uttarakhand',6:'haryana',8:'rajasthan',9:'uttar-pradesh',10:'bihar',14:'manipur',22:'chhattisgarh',23:'madhya-pradesh',27:'maharashtra',28:'andhra-pradesh',29:'karnataka',33:'tamil-nadu'}
# Addresses we believe are right. A wrong one only gives "no answer", and the search below finds the others
TOWN={'madhya-pradesh':['https://mplocalelection.mp.gov.in/'],'karnataka':['https://karsec.karnataka.gov.in/'],'rajasthan':['https://sec.rajasthan.gov.in/'],'chhattisgarh':['https://cgsec.gov.in/'],'west-bengal':['https://wbsec.gov.in/','https://wbsec.org/'],'jharkhand':['https://sec.jharkhand.gov.in/'],
 'jammu-and-kashmir':['https://ceojk.nic.in/'],'arunachal-pradesh':['https://sec.arunachal.gov.in/'],'manipur':['https://sec.manipur.gov.in/'],'meghalaya':['https://sec.meghalaya.gov.in/'],'puducherry':['https://sec.py.gov.in/'],'chandigarh':['https://sec.chd.gov.in/','https://mcchandigarh.gov.in/'],
 'dadra-and-nagar-haveli-and-daman-and-diu':['https://sec.daman.nic.in/'],'andaman-and-nicobar-islands':['https://sec.andaman.gov.in/'],'mizoram':['https://sec.mizoram.gov.in/'],'gujarat':['https://sec.gujarat.gov.in/'],'assam':['https://sec.assam.gov.in/'],'ladakh':[]}
WORD=re.compile(r'elected|winner|winning|result|returned candidate|councillor|corporator|gazette|notification|municipal|nagar|urban|ulb|panchayat|निर्वाचित|विजेता|विजयी|परिणाम|पार्षद|नगर|निकाय|पंचायत|ಫಲಿತಾಂಶ|ಚುನಾಯಿತ|ಆಯ್ಕೆ|પરિણામ|ফলাফল|নির্বাচিত',re.I)
OFFICIAL=re.compile(r'\.(gov|nic)\.in$|^(www\.)?wbsec\.org$')
now=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')
def load():
    try: return json.load(open(F,encoding='utf8'))
    except Exception: return dict(villages={},towns={},collected={})
def save(s):
    os.makedirs(G,exist_ok=True); s['at']=now(); json.dump(s,open(F+'.t','w',encoding='utf8'),ensure_ascii=False,indent=1); os.replace(F+'.t',F)
def get(u,wait=60,most=3_000_000):
    """-> (status, address it ended at, text). Certificates are checked. A refusal is an answer, and is not tried another way"""
    r=subprocess.run(['curl','-sSL','--compressed','-A',UA,'-m',str(wait),'--max-filesize',str(most),'--proto','=http,https','--proto-redir','=http,https','-w','\n%{http_code} %{url_effective}',u],capture_output=True); t=r.stdout.decode('utf8','ignore'); b,_,l=t.rpartition('\n'); c,_,e=l.partition(' ')
    return int(c) if c.isdigit() else 0,e or u,b if r.returncode==0 else (r.stderr.decode('utf8','ignore').strip()[-160:])
def size_of(x): y=x.get('years',{}).get(str(YEAR)); return y['with_members'] if isinstance(y,dict) else 0
# ---------- 1. what eGramSwaraj holds ----------
def ask(s):
    for c,k in VILLAGE.items():
        old=s['villages'].get(k,{})
        if old.get('done') and old.get('year')==YEAR and (size_of(old) or (datetime.datetime.now(datetime.timezone.utc)-datetime.datetime.fromisoformat(old['at'])).days<6): continue      # a state without a list is asked again every week: after an election the portal fills up
        o=dict(at=now(),year=YEAR,years={},done=True)
        for y in (YEAR,YEAR-1,YEAR-2):
            z=None
            for i in range(3):
                n,_,t=get(f'{E}ElectedStatePanReportGp.do?stateCode={c}&year={y}',150)
                try: z=json.loads(t)
                except Exception: z=None
                if isinstance(z,list): break
                time.sleep(NAP*(i+1))
            if not isinstance(z,list): o['years'][str(y)]=f'no answer ({n})'; o['done']=False; continue
            m=lambda key:sum(int(d.get(key) or 0) for d in z if str(d.get(key) or 0).isdigit()); o['years'][str(y)]=dict(districts=len(z),with_members=m('gperCount'),numbers={q:m(q) for q in sorted({q for d in z for q,v in d.items() if 'count' in q.lower()})}); time.sleep(1)
        s['villages'][k]=o; save(s); print(k,json.dumps(o['years']),flush=True)
# ---------- 2. where the town results are ----------
_ROB={}
def allowed(u):
    import urllib.robotparser as R
    p=Q.urlsplit(u); h=f'{p.scheme}://{p.netloc}'
    if h not in _ROB:
        r=R.RobotFileParser(); n,_,t=get(h+'/robots.txt',20,300_000); r.parse(t.splitlines() if n==200 and '<html' not in t[:500].lower() else [] if n in (200,404,410) else ['User-agent: *','Disallow: /'] if n else []); _ROB[h]=r
    return _ROB[h].can_fetch(UA,u)
tx=lambda t:re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',t))).strip()
CLEAN=lambda t:re.sub(r'[\w.+-]+@[\w-]+\.\w+|(?<!\d)(?:\+?91[- ]?)?[6-9]\d{9}(?!\d)','…',t)      # no phone number or address of anybody leaves this machine
def layout(u,t):
    """what a collector has to know about a page, and nothing about the people on it"""
    f=[]
    for m in re.findall(r'(?is)<select[^>]*>.*?</select>',t)[:12]:
        n=re.search(r'(?i)\bname="([^"]*)"',m); q=[tx(x) for x in re.findall(r'(?is)<option[^>]*>(.*?)</option>',m)]; f.append(dict(select=n[1] if n else '',options=len(q),first=[] if n and re.search('(?i)cand|person|member',n[1]) else [CLEAN(x)[:50] for x in q[:6]]))
    tab=[]
    for m in re.findall(r'(?is)<table[^>]*>.*?</table>',t)[:15]:
        r=re.findall(r'(?is)<tr[^>]*>(.*?)</tr>',m); h=[tx(c)[:40] for c in re.findall(r'(?is)<th[^>]*>(.*?)</th>',r[0] if r else '')]
        if len(r)>2: tab.append(dict(rows=len(r),columns=[CLEAN(c) for c in h][:15]))      # a table without marked headings could begin with a person, so only its size is kept
    L=[]
    for a,b in re.findall(r'(?is)<a[^>]+href\s*=\s*["\']([^"\'#][^"\']*)["\'][^>]*>(.*?)</a>',t):
        a=html.unescape(a).strip(); w=tx(b)[:140]
        if a.lower().startswith(('javascript','mailto','tel')): continue
        try: a=Q.urljoin(u,a)
        except ValueError: continue
        if WORD.search(w+' '+Q.unquote(a)) and [a,CLEAN(w)] not in L: L.append([a,CLEAN(w)])
    return dict(title=CLEAN(tx((re.search(r'(?is)<title[^>]*>(.*?)</title>',t) or ['',''])[1]))[:120],forms=f,tables=tab,scripts=[x[:160] for x in re.findall(r'(?i)<script[^>]+src=["\']([^"\']+)',t)][:12],size=len(t),links=L[:80],more=max(0,len(L)-80))
def find(k):
    """official addresses from the machine's own search engine. Only government sites count"""
    n=k.replace('-',' '); o=[]
    for q in (f'{n} State Election Commission urban local body election results elected councillors',f'{n} municipal corporation elected councillors list ward wise gazette notification'):
        try: r=json.load(urllib.request.urlopen(urllib.request.Request(f'{SEARX}/search?'+Q.urlencode(dict(q=q,format='json')),headers={'User-Agent':UA}),timeout=40))['results']
        except Exception as e: print('search',k,type(e).__name__,flush=True); continue
        for x in r[:25]:
            u=x.get('url',''); h=Q.urlsplit(u).hostname or ''
            if OFFICIAL.search(h) and u not in o: o.append(u)
    return o[:12]
def look(s,only=()):
    for k,U in TOWN.items():
        if only and k not in only or s['towns'].get(k,{}).get('done'): continue
        W=[(u,0) for u in U]+[(u,1) for u in find(k)]; seen=set(); P=[]; own={Q.urlsplit(u).hostname for u,_ in W}
        while W and len(P)<PAGES:
            u,d=W.pop(0); u=u.split('#')[0]
            if u in seen: continue
            seen.add(u)
            if re.search(r'(?i)\.(pdf|xlsx?|docx?|zip|jpe?g|png)(\?|$)',u): continue      # noted as a link on its page
            if not allowed(u): P.append(dict(u=u,answer='robots.txt says no')); continue
            n,e,t=get(u); time.sleep(min(NAP,1)); h=Q.urlsplit(e).hostname or ''
            if n!=200 or '<' not in t: P.append(dict(u=u,answer=n,why=t[:160] if not n else '')); continue
            if not (OFFICIAL.search(h) or h in own): P.append(dict(u=u,answer='left the official site')); continue
            x=layout(e,t); P.append(dict(u=e,answer=n,**x))
            if d<2: W+=[(a,d+1) for a,_ in x['links'] if Q.urlsplit(a).hostname==h and a not in seen]
        s['towns'][k]=dict(at=now(),done=any(p['answer']==200 for p in P),pages=P); save(s); print(k,'pages',len(P),'opened',sum(p['answer']==200 for p in P),flush=True)
# ---------- 3. collect ----------
def size(k):
    o=s_['villages'].get(k,{}).get('years',{}).get(str(YEAR)); return o['with_members'] if isinstance(o,dict) else 0
def progress(k):
    f=f'{V}/raw/{k}.jsonl'; t=f'{V}/tree/{k}.json'; g=set()
    if os.path.exists(f):
        for l in open(f,encoding='utf8'):
            try: g.add(json.loads(l)['g'])
            except Exception: pass
    w={x[3] for x in json.load(open(t))} if os.path.exists(t) else None
    return dict(read=len(g&w) if w is not None else len(g),of=len(w) if w is not None else None,complete=bool(w) and len(g&w)>=.97*len(w))
def busy(): return subprocess.run(['pgrep','-f','[v]illages.py '],capture_output=True).returncode==0
def online():
    try: return bool(socket.getaddrinfo(Q.urlsplit(E).hostname,443))
    except OSError: return False
def wait():
    """waits while this machine has no connection, up to a week. -> seconds waited. On 31 December 2026 the line went at night, and the run gave up after a few hours of no answers"""
    t=time.time()
    if online(): return 0
    print(now(),'no connection, waiting',flush=True)
    while not online() and time.time()-t<7*86400: time.sleep(NAP*15)
    print(now(),'connection is back' if online() else 'no connection for a week',flush=True); return time.time()-t
def desk(s):
    K=B+'/keys/desk'; D=os.environ.get('OYE_DESK','git@github.com:apriyadarsh2/openyoureyes-desk.git')
    if not os.path.exists(K): return False
    env=dict(os.environ,GIT_SSH_COMMAND=f'ssh -i {K} -o IdentitiesOnly=yes -o UserKnownHostsFile={B}/keys/known_hosts -o StrictHostKeyChecking=yes'); d=G+'/desk'
    for i in range(3):
        subprocess.run(['rm','-rf',d]); r=lambda *a:subprocess.run(['git',*a],env=env,capture_output=True,timeout=150).returncode
        try:
            if r('clone','-q','--depth','1',D,d): raise OSError('clone')
            json.dump(s,open(d+'/gaps.json','w',encoding='utf8'),ensure_ascii=False,indent=1); r('-C',d,'add','gaps.json')
            if not r('-C',d,'diff','--cached','--quiet'): return True
            if r('-C',d,'-c','user.name=OpenYourEyes daily','-c','user.email=daily@openyoureyes.in','commit','-qm','Gaps, '+now()[:16]) or r('-C',d,'push','-q','origin','HEAD'): raise OSError('push')
            return True
        except (OSError,subprocess.TimeoutExpired): time.sleep(NAP*(i+1))
        finally: subprocess.run(['rm','-rf',d])
    print('the desk could not be reached',flush=True); return False
def say(t):
    print('TELEGRAM:',t,flush=True)
    if os.environ.get('QUIET')!='1':
        try: subprocess.run([os.path.expanduser('~/.local/bin/hermes'),'send','-t','telegram',t],timeout=120,capture_output=True)
        except Exception: print('telegram failed',flush=True)
def tell(s):
    n=lambda k:k.replace('-',' ').title(); a=[k for k in VILLAGE.values() if size(k)]; z=[k for k in VILLAGE.values() if k not in a and s['villages'].get(k,{}).get('done')]; q=[k for k in VILLAGE.values() if not s['villages'].get(k,{}).get('done')]; w=[k for k,x in s['towns'].items() if x['done']]
    return 'OpenYourEyes, filling gaps.\n'+(f"eGramSwaraj has lists for {', '.join(f'{n(k)} ({size(k):,} members)' for k in a)}. Collecting them now.\n" if a else 'eGramSwaraj has no new village list for this year.\n')+(f"It has none for {', '.join(map(n,z))}.\n" if z else '')+(f"No answer for {', '.join(map(n,q))}. I will ask again.\n" if q else '')+f"Election commission sites that opened: {len(w)} of {len(TOWN)} states."
def run():
    global s_
    os.makedirs(G,exist_ok=True); lock=open(G+'/.lock','w')
    try: fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
    except OSError: print('already running'); return 0
    wait(); s=s_=load(); end=time.time()+float(os.environ.get('OYE_HOURS','72'))*3600; ask(s); desk(s); look(s); desk(s); say(tell(s)); told=set(k for k,x in s['collected'].items() if x.get('complete')); fails=again=0
    while time.time()<end:
        w=wait()
        if w: end+=w; fails=0; desk(s)
        todo=sorted((k for k in VILLAGE.values() if size(k) and not progress(k)['complete']),key=size)
        if not todo:
            if again>=int(os.environ.get('OYE_AGAIN','12')) or all(s['villages'].get(k,{}).get('done') for k in VILLAGE.values()): break
            again+=1; time.sleep(NAP*90); ask(s); look(s); desk(s); continue      # some state gave no answer: ask again in half an hour, for six hours
        if busy(): print('another collection is running, waiting',flush=True); time.sleep(NAP*30); continue
        k=todo[fails%len(todo)]; b=progress(k); print(now(),'collecting',k,b,flush=True)
        try: r=subprocess.run([sys.executable,H+'/villages.py',V,k],env=dict(os.environ,OYE_YEAR=str(YEAR)),timeout=max(60,min(3*3600,end-time.time()))).returncode
        except subprocess.TimeoutExpired: r=0
        p=progress(k); s['collected'][k]=dict(at=now(),**p); save(s); desk(s)
        if p['complete'] and k not in told: told.add(k); say(f"OpenYourEyes: the village list of {k.replace('-',' ').title()} is complete ({p['read']:,} panchayats). The daily job checks it and publishes it on the next publishing day.")
        if p['read']<=b['read'] and p['of']==b['of']: fails+=1; time.sleep(NAP*min(90,5*fails))      # nothing came: the site is down or slow. Another state next, then a longer wait
        else: fails=0
        if fails>=4*len(todo): break
    left=[k for k in VILLAGE.values() if size(k) and not progress(k)['complete']]+[k for k in VILLAGE.values() if not s['villages'].get(k,{}).get('done')]
    s['left']=left; save(s); desk(s); say('OpenYourEyes: gap run ended. '+(f"Not complete: {', '.join(left)}. Start it again to go on." if left else 'Every village list that eGramSwaraj has for this year is in.')); return 0
s_={}
if __name__=='__main__':
    a=sys.argv[1:]
    if a==['run']: sys.exit(run())
    elif a==['show']: s_=load(); print(tell(s_)); [print(k,progress(k)) for k in VILLAGE.values() if size(k)]
    else: sys.exit(__doc__)
