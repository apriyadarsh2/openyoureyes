"""Elected members of every gram panchayat, from eGramSwaraj (Ministry of Panchayati Raj). Run: python3 villages.py DIR
Slow on purpose: three requests at a time. It can be stopped and started again; finished panchayats are not asked for twice.
Keeps only name, post and ward. Phone numbers are never stored. DIR/raw/<state>.jsonl holds one panchayat a line."""
import json,os,sys,time,subprocess,re,threading
from concurrent.futures import ThreadPoolExecutor as Pool
D=sys.argv[1]; os.makedirs(D+'/raw',exist_ok=True); os.makedirs(D+'/tree',exist_ok=True); E='https://egramswaraj.gov.in/'; UA='OpenYourEyesBot/1.0 (public election records; checks once a day)'; Y=time.strftime('%Y'); L=threading.Lock(); bad=[0]
ST={36:'telangana',27:'maharashtra',3:'punjab',6:'haryana',5:'uttarakhand',2:'himachal-pradesh',23:'madhya-pradesh',22:'chhattisgarh',24:'gujarat',20:'jharkhand',21:'odisha',19:'west-bengal',32:'kerala',18:'assam',16:'tripura',12:'arunachal-pradesh',11:'sikkim',30:'goa',14:'manipur',9:'uttar-pradesh',10:'bihar',8:'rajasthan',28:'andhra-pradesh',29:'karnataka',33:'tamil-nadu',1:'jammu-and-kashmir'}
def J(p,tries=4):
    for i in range(tries):
        r=subprocess.run(['curl','-s','-A',UA,'-m','150',E+p],capture_output=True).stdout
        try:
            x=json.loads(r)
            if isinstance(x,list): bad[0]=0; time.sleep(.15); return x
        except Exception: pass
        bad[0]+=1
        if bad[0]>60: print('the site has stopped answering',flush=True); os._exit(3)   # systemd starts it again later
        time.sleep(5*(i+1)**2)
    return None
def tree(c,s):
    f=f'{D}/tree/{s}.json'
    if os.path.exists(f) and time.time()-os.path.getmtime(f)<30*86400: return json.load(open(f))
    z=J(f'ElectedStatePanReportGp.do?stateCode={c}&year={Y}'); o=[]
    if z is None: return []
    def dist(d):
        b=J(f'findBpNameAndGPCountByZpCode.do?stateCode={c}&year={Y}&zpCode={d["zpCode"]}'); out=[]
        if b is None: return None
        for x in (b or [dict(bpCode=d['zpCode'],bpName=d['zpName'])]):
            q=J(f'findGpNameAndERCountByBpCode.do?stateCode={c}&year={Y}&bpCode={x["bpCode"]}')
            if q is None: return None
            out+=[(d['zpCode'],d['zpName'],x['bpName'],g['gpCode'],g['gpName']) for g in q if g.get('gperCount')]
        return out
    with Pool(3) as e: R=list(e.map(dist,[d for d in z if d.get('gperCount')]))
    for r in R: o+=r or []
    if None not in R: json.dump(o,open(f,'w'),ensure_ascii=False)
    return o
def state(c,s):
    t=tree(c,s); f=f'{D}/raw/{s}.jsonl'; have=set()
    if os.path.exists(f):
        for l in open(f,encoding='utf8'):
            try: have.add(json.loads(l)['g'])
            except Exception: pass
    todo=[g for g in t if g[3] not in have]; print(time.strftime('%F %T'),s,'panchayats',len(t),'left',len(todo),flush=True)
    with open(f,'a',encoding='utf8') as w:
        def one(g):
            m=J(f'ElectedMemberRepresent.do?code={g[3]}&stateCode={c}&level=V')
            if m is None: return
            k=[[re.sub(r'\s+',' ',(x.get('electedname') or '')).strip(),(x.get('designationname') or '').strip(),re.sub(r'\s+',' ',(x.get('wardName') or '')).strip()] for x in m]; k=[x for x in k if len(x[0])>1 and not re.search(r'yet to be|vacant|not elected|^test|\d{4}|^na$|^nil$',x[0],re.I)]
            with L: w.write(json.dumps(dict(d=g[0],dn=g[1],b=g[2],g=g[3],n=g[4],m=k),ensure_ascii=False)+'\n'); w.flush()
        with Pool(3) as e: list(e.map(one,todo))
only=sys.argv[2:]
for c,s in ST.items():
    if not only or s in only: state(c,s)
print(time.strftime('%F %T'),'all done',flush=True)
