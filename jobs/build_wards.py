"""Ward members -> <site>/public/data/w (towns) and /v (villages). python3 build_wards.py --site DIR [--towns DIR] [--villages DIR]
w/index.json  {state:{y,u,n,vn}}   w/<state>.json  {y,u,t:[[district,[[town,[[ward,name,party],..]],..]],..]}
v/<state>/index.json [[code,district,members]..]   v/<state>/<code>.json  {b:[[block,[[panchayat,[[name,post,ward],..]],..]],..]}"""
import json,os,re,sys,collections,shutil,datetime
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import village_clean as VC
SEEN={'gujarat','assam'}     # a person has looked at these: the portal's odd titles and filler are dealt with in village_clean.py
A=sys.argv; opt=lambda k:A[A.index(k)+1] if k in A else None; S=opt('--site')+'/public/data/'; J=lambda p:json.load(open(p,encoding='utf8')); W=lambda p,o:(os.makedirs(os.path.dirname(p),exist_ok=True),open(p,'w',encoding='utf8').write(json.dumps(o,ensure_ascii=False,separators=(',',':'))))
IX=S+'w/index.json'; idx=J(IX) if os.path.exists(IX) else {}
P={'aamaadmiparty':'AAP','bharatiyajanataparty':'BJP','indiannationalcongress':'INC','bijujanatadal':'BJD','independent':'IND','communistpartyofindiamarxist':'CPI(M)','cpim':'CPI(M)','भारतीय जनता पार्टी':'BJP','भारतीय राष्ट्रीय कांग्रेस':'INC','इण्डियन नेशनल कांग्रेस':'INC','इंडियन नेशनल कांग्रेस':'INC','निर्दलीय':'IND','समाजवादी पार्टी':'SP','बहुजन समाज पार्टी':'BSP','आम आदमी पार्टी':'AAP','राष्ट्रीय लोक दल':'RLD','bharatiyajantaparty':'BJP'}
pk=lambda p:P.get(p.strip()) or P.get(re.sub('[^a-z]','',p.lower())) or p.strip()
num=lambda w:(0 if not re.search(r'\d',w) else 1,int(re.search(r'\d+',w)[0]) if re.search(r'\d',w) else 0,w)
FIX={'andhra-pradesh':({'Chitttoor':'Chittoor','Dr. B.R. Ambedkar Konaseema':'Dr.B.R.Ambedkar Konaseema','Panladu':'Palnadu','Pvp Manyam':'Parvathipuram Manyam','Sri Satya Sai':'Sri Sathya Sai','Y.S.R.':'Y.S.R.Kadapa','Ntr':'NTR'},{'Chitttoor':'Chittoor','Gvmc':'Greater Visakhapatnam','Proddutur':'Proddatur','Rajampeta':'Rajampet','Kadapa Kadapa Women-General':'Kadapa','Gollaprollu':'Gollaprolu','Narasaraopeta':'Narasaraopet','Pulivendula Women-General':'Pulivendula','Narsapuram':'Narasapur','Gudur (K)':'Gudur (Kurnool)'}),'odisha':({'Kanadhamal':'Kandhamal'},{}),'tamil-nadu':({},{'Nazerath':'Nazareth'})}   # spelling slips in the official files
def towns(d):
    for f in sorted(os.listdir(d)):
        if not f.endswith('.json'): continue
        s=f[:-5]; x=J(f'{d}/{f}')
        if len(x['w'])<15: continue
        x=x; g=collections.OrderedDict(); n=0
        fa,ft=FIX.get(s,({},{})); home=collections.defaultdict(collections.Counter); [home[ft.get(t,t)].update([fa.get(a,a)]) for a,t,*_ in x['w']]
        for a,t,w,nm,p in x['w']:
            t=ft.get(t,t); a=home[t].most_common(1)[0][0] if s=='andhra-pradesh' else fa.get(a,a)
            t=re.sub(r'\s+BY THE COMMISSIONER.*$','',t)      # the printer's line at the foot of a gazette page
            if not nm or re.search(r'(?i)^nota$|vacant',nm): continue
            g.setdefault(a.strip(),{}).setdefault(t.strip(),[]).append([w.strip(),nm.strip(),pk(p)]); n+=1
        if s=='tamil-nadu': g={a:{t:[list(r) for r in dict.fromkeys(map(tuple,L))] for t,L in v.items()} for a,v in g.items()}; n=sum(len(L) for v in g.values() for L in v.values())      # one ward was printed twice under two spellings
        o=dict(y=x['y'],u=x['u'],t=[[a,[[t,sorted(L,key=lambda r:num(r[0]))] for t,L in sorted(v.items())]] for a,v in sorted(g.items())]); W(f'{S}w/{s}.json',o); idx.setdefault(s,{}).update(y=x['y'],u=x['u'],n=n,t=sum(len(v) for v in g.values())); print('towns',s,n,'members',idx[s]['t'],'towns')
def villages(d):
    for f in sorted(os.listdir(d+'/raw')):
        s=f[:-6]; tf=f'{d}/tree/{s}.json'
        if not os.path.exists(tf): continue
        want={g[3] for g in J(tf)}; D={}; got=set(); n=0; T=collections.Counter(); posts=collections.Counter()
        for l in open(f'{d}/raw/{f}',encoding='utf8'):
            try: r=json.loads(l)
            except Exception: continue
            if r['g'] in got: continue
            got.add(r['g']); 
            if not r['m']: continue
            r['m']=[q for q in r['m'] if len(q[0])>2 and not re.search(r'(?i)vacan|not elected|yet to|\d{4}',q[0])]
            M=[[a.title() if a.isupper() else a,b,'' if c.lower() in('nil','na','null') else c] for a,b,c in r['m']]; posts.update(q[1] for q in M); M=VC.clean(M,r['n'],T)
            if not M: continue
            D.setdefault((r['d'],r['dn'].strip()),{}).setdefault(r['b'].strip(),[]).append([r['n'].strip(),M]); n+=len(M)
        if len(got&want)<.97*len(want): print('villages',s,f'{len(got&want)} of {len(want)}, waiting'); continue     # a state goes live only when it is complete
        why=VC.doubt(posts,T)
        if why and s not in SEEN: print(f'HELD {s}|{why}'); continue      # it waits for a person
        if idx.get(s,{}).get('v')==n and os.path.exists(f'{S}v/{s}/index.json'): continue
        shutil.rmtree(f'{S}v/{s}',ignore_errors=True)
        for (c,_),B in D.items(): W(f'{S}v/{s}/{c}.json',dict(b=[[b,sorted(v)] for b,v in sorted(B.items())]))
        W(f'{S}v/{s}/index.json',sorted(([c,dn,sum(len(m) for v in B.values() for _,m in v)] for (c,dn),B in D.items()),key=lambda z:z[1])); idx.setdefault(s,{}).update(v=n,vg=len(got&want),va=datetime.date.today().isoformat()); print('villages',s,n,'members',len(got),'panchayats')
if opt('--towns'): towns(opt('--towns'))
if opt('--villages'): villages(opt('--villages'))
W(IX,idx)
