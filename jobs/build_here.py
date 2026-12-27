"""Builds the "Who runs my area" data: public/data/here/*.json. Run: python3 build_here.py
People come only from official lists: sansad.in (MPs, Rajya Sabha) and telangana.gov.in (MLCs, Chief Minister). Their cases and assets come from the sworn affidavits already on the site."""
import json,re,os,sys,html,difflib,datetime,math
A=sys.argv; opt=lambda k,d:A[A.index(k)+1].rstrip('/')+'/' if k in A else d
H=os.path.dirname(os.path.abspath(__file__)); S=opt('--site',H+'/../site/'); O=opt('--src',H+'/sources/official/'); J=lambda p:json.load(open(p,encoding='utf8')); OUT=S+'public/data/here/'; os.makedirs(OUT,exist_ok=True)
nz=lambda s:re.sub('[^a-z]','',re.sub(r'\(.*?\)','',(s or '').lower())); ST={'keralam':'kerala','nctofdelhi':'delhi','nationalcapitalterritoryofdelhi':'delhi'}; st=lambda s:ST.get(nz(s),nz(s))
W={'singh','kumar','alias','dr','shri','smt','sri','devi','prof','adv','reddy','rao'}
SAME={('Hemamalini Dharmendra Deol','Hema Malini'),('Mitesh Patel (Bakabhai)','Miteshbhai Rameshbhai Patel'),('Golla Babu Rao','Shri Golla Baburao'),('Kesharidevsinh Digvijaysinh Zala','Shri Kesridevsinh Jhala'),('Mohd. Imaran Khan','Shri Imran Pratapgarhi'),('Parth Pawar','Shri Parth Ajit Pawar'),('Prafulbhai Manoharbhai Patel','Shri Praful Patel'),('Sri Dr Bandi Partha Saradhi','Shri B. Parthasaradhi Reddy'),('Luxmikant Bajpayi','Dr. Laxmi Kant Bajpai'),('Babu Ram Nishad','Shri Baburam Nishad'),('Sangeeta Yadav','Smt. Sangeeta Yadav'),('Thirumaavalavan Thol','Thirumaavalavan Tholkappiyan')}   # one person, two spellings, checked by hand
def toks(s): return [t for t in re.findall('[a-z]+',s.lower()) if len(t)>2 and t not in W]
def same(a,b):
    if (a,b) in SAME: return True
    A,B=toks(a),toks(b); n=sum(any(difflib.SequenceMatcher(None,x,y).ratio()>=.8 for y in B) for x in A)
    return (bool(A and B) and n>=min(2,len(A),len(B))) or difflib.SequenceMatcher(None,''.join(sorted(nz(a))),''.join(sorted(nz(b)))).ratio()>.9
SW=J(next(f for f in (H+'/sworn.json',H+'/../jobs/sworn.json') if os.path.exists(f)))   # read from the affidavit itself
con=J(S+'data/constituencies.json'); P={p['id']:p for p in J(S+'data/people.json')}; C=J(S+'data/mpcases.json'); CV={t[0]:t[7] for t in J(S+'data/accused.json')['top']}; ls=J(O+'ls.json')['membersDtoList']
ALIAS={'janjgir':'janjgirchampa','anantnag':'anantnagrajouri','gauhati':'guwahati','mangaldoi':'darrangudalguri','tezpur':'sonitpur','nowgong':'nagaon','kaliabor':'kaziranga','autonomousdistrict':'diphu','haasan':'hassan','bhuvanagiri':'bhongir','haridwar':'hardwar','belagavi':'belgaum'}
by={}
for m in ls: by.setdefault(st(m['stateName']),[]).append(m)
mp={}; un=[]; empty=[]; new=[]
for c in con:
    L=by.get(st(c['s']),[]); k=nz(c['n']); k=ALIAS.get(k,k); X=[m for m in L if nz(m['constName'])==k] or [m for m in L if nz(m['constName']) in difflib.get_close_matches(k,[nz(m['constName']) for m in L],1,.8)]
    X.sort(key=lambda m:m['status']!='Sitting'); i=next((i for y,i in c['mp'] if y==2024),None)
    if not X: un.append((c['s'],c['n'])); continue
    m=X[0]
    if m['status']!='Sitting': empty.append(c['n']); mp[c['id']]=dict(seat=c['n'],st=c['s'],slug=c['slug'],vac=f"The last MP, {m['mpFirstLastName'].strip()}, {'died' if m['status']=='Died' else 'resigned'}."); continue
    o=dict(seat=c['n'],st=c['s'],slug=c['slug'],n=re.sub(r'\s+',' ',m['mpFirstLastName']).strip(),p=m['partySname'].strip())
    p=P.get(i) if i else None; e=next((e for e in p['e'] if e['y']==2024),None) if p else None
    gone=[q for q in X if q['status']!='Sitting' and p and same(p['n'],re.sub(r'\s+',' ',q['mpFirstLastName']))]   # the 2024 winner has died or resigned: never hand that record to whoever came next
    if e and not gone and same(p['n'],o['n']): f=C.get(i,{}).get('2024',{}); o.update(id=i,n=p['n'],p=e['p'],c=e['cases'],s=e['ser'],v=CV.get(i,0),t=e['tot'],off=f.get('off',[]))
    else: new.append((c['n'],p and p['n'],o['n']))
    mp[c['id']]=o
print('MPs',len(mp),'| seat not found',un,'\nempty',empty,'\nno sworn record tied',new)
assert not un and len(mp)==543, un
rs={}; miss=[]
ar=J(S+'data/rajyasabha.json')
for r in J(O+'rs_sitting.json'):
    s=st(r['state']); a=[x for x in ar if st(x['s'])==s and same(x['n'],r['mpName'])]; a=[x for x in a if (x['n'],r['mpName']) in SAME] or a; o=dict(n=re.sub(r'\s+',' ',re.sub(r'^(Shri|Smt\.|Ms\.|Km\.)\s+','',r['mpName'])).strip(),p=r['partyCode'].strip())
    if len(a)==1: o.update(c=a[0]['cases'],s=a[0]['ser'],t=a[0]['tot'])
    else: miss.append(o['n'])
    w=SW['rs'].get(o['n'])
    if w: o.update({k:w[k] for k in w})
    rs.setdefault(s,[]).append(o)
print('Rajya Sabha',sum(map(len,rs.values())),'| no sworn record tied',len(miss))
pm=next(x for x in mp.values() if x.get('id')=='narendra-modi-varanasi')
# ---- Telangana, from official lists
D={'Adilabad':'sirpur chennur bellampalli mancherial asifabad khanapur adilabad boath nirmal mudhole','Nizamabad':'armur bodhan jukkal banswada yellareddy kamareddy nizamabadurban nizamabadrural balkonda','Karimnagar':'koratla jagtial dharmapuri ramagundam manthani peddapalle karimnagar choppadandi vemulawada sircilla manakondur huzurabad husnabad','Medak':'siddipet medak narayankhed andole narsapur zahirabad sangareddy patancheru dubbak gajwel','Ranga Reddy':'medchal malkajgiri quthbullapur kukatpalle uppal ibrahimpatnam lalbahadurnagar maheswaram rajendranagar serilingampally chevella pargi vicarabad tandur','Hyderabad':'musheerabad malakpet amberpet khairatabad jubileehills sanathnagar nampally karwan goshamahal charminar chandrayangutta yakutpura bahadurpura secunderabad secunderabadcantt','Mahabubnagar':'kodangal narayanpet mahbubnagar jadcherla devarkadra makthal wanaparthy gadwal alampur nagarkurnool achampet kalwakurthy shadnagar kollapur','Nalgonda':'devarakonda nagarjunasagar miryalaguda huzurnagar kodad suryapet nalgonda munugode bhongir nakrekal thungathurthi alair','Warangal':'jangaon ghanpurstation palakurthi dornakal mahabubabad narsampet parkal warangalwest warangaleast waradhanapet bhupalpalle mulug','Khammam':'pinapaka yellandu khammam palair madhira wyra sathupalle kothagudem aswaraopeta bhadrachalam'}
T=J(S+'public/data/m/telangana.json'); key=lambda n:re.sub('[^a-z]','',re.sub(r'\((sc|st)\)','',n.lower())); seat={key(x[1]):x[0] for x in T['seats']}|{key(v[1]):v[0] for v in T['vac']}
seat.setdefault('jubileehills','jubilee-hills')   # ADR's report has no entry for this MLA, so the page says that
def find(k): 
    if k in seat: return seat[k]
    m=difflib.get_close_matches(k,list(seat),1,.75); return seat[m[0]] if m else None
dist={}
for d,l in D.items():
    for k in l.split():
        s=find(k); assert s and s not in dist,(d,k,s); dist[s]=d
assert len(dist)==119
G=J(O+'telangana_ac.geojson')['features']; GA={'nizamabad':'nizamabadrural' ,'secunderabadcont':'secunderabadcantt','ghanpur':'ghanpurstation'}
names=[nz(f['properties']['assembly_n'].split('.',1)[1]) for f in G]; print('duplicate names in map',[n for n in set(names) if names.count(n)>1])
def simp(r,t):   # Douglas-Peucker without recursion
    if len(r)<5: return r
    keep={0,len(r)-1}; K=math.cos(math.radians(r[0][1])); q=[(0,len(r)-1)]
    if r[0][:2]==r[-1][:2]: m=max(range(len(r)),key=lambda i:(r[i][0]-r[0][0])**2+(r[i][1]-r[0][1])**2); keep.add(m); q=[(0,m),(m,len(r)-1)]
    while q:
        a,b=q.pop(); x1,y1=r[a][0]*K,r[a][1]; dx,dy=r[b][0]*K-x1,r[b][1]-y1; L=math.hypot(dx,dy) or 1e-12; w=0;j=0
        for i in range(a+1,b):
            e=abs((r[i][0]*K-x1)*dy-(r[i][1]-y1)*dx)/L
            if e>w: w,j=e,i
        if w>t: keep.add(j); q+=[(a,j),(j,b)]
    return [r[i] for i in sorted(keep)]
def geo(f,t,nd):
    c=f['geometry']['coordinates']; c=[c] if f['geometry']['type']=='Polygon' else c; o=[]
    for P_ in c:
        for r in P_:
            s=simp(r,t)
            if len(s)>3: o.append([round(v,nd) for q in s for v in q[:2]])
    return o
tpc={nz(c['n']):c['id'] for c in con if c['s']=='Telangana'}; ac=[]
for f,n in zip(G,names):
    pr=f['properties']; full=pr['assembly_n'].upper(); k=GA.get(n,n)
    if n=='nizamabad': k='nizamabadurban' if 'URBAN' in full+str(pr['assembly']).upper()+str(pr['assembly_1']).upper()+str(pr['lg_asbly_n']).upper() else 'nizamabadrural'
    s=find(k); assert s,(n,pr); q=nz(str(pr['pr_asbly_n']).split('.',1)[-1]); w={'bhongir':'bhuvanagiri','mahabubnagar':'mahabubnagar'}.get(q,q); w=w if w in tpc else (difflib.get_close_matches(w,list(tpc),1,.75) or [None])[0]; assert w,(q,pr)
    ac.append([s,tpc[w],dist[s],geo(f,.00022,5)])
x=[a[0] for a in ac]; print('seats on map',len(ac),'missing',sorted(set(seat.values())-set(x)),'twice',[i for i in set(x) if x.count(i)>1])
rows=[[html.unescape(re.sub(r'<[^>]+>|\s+',' ',c)).strip() for c in re.findall(r'<t[dh][^>]*>(.*?)</t[dh]>',r,re.S)] for r in re.findall(r'<tr[^>]*>(.*?)</tr>',open(O+'telangana_mlc.html',errors='ignore').read(),re.S)]
PK={'bharatrashtrasamithi':'BRS','bharatiyajanataparty':'BJP','indiannationalcongress':'INC','independent':'IND'}; DN={'rangareddy':'Ranga Reddy','mahabubnagar':'Mahabubnagar'}; mlc=[]
for r in rows:
    if len(r)<6 or not re.match(r'(Graduates|Teachers|Local)',r[5]): continue
    kind='Graduates' if r[5][0]=='G' else 'Teachers' if r[5][0]=='T' else 'Local bodies'; ds=[d for d in D if nz(d) in nz(r[5].replace('(',' ').replace(')',' '))]; assert ds,r
    mlc.append(dict(n=re.sub(r'^(Sri|Smt\.?)\s+','',r[2]),p=PK.get(nz(r[3]),'AIMIM' if 'ajlis' in r[3] or 'AIMIM' in r[3] else r[3]),of=kind,d=ds))
for m in mlc: m.update(SW['mlc'].get(m['n'],{}))
print('MLCs tied to places',len(mlc),[m['n'] for m in mlc if 'Ranga Reddy' in m['d']])
cm=next(x for x in T['seats'] if x[0]=='kodangal')
body={k:dict(b='Cyberabad Municipal Corporation',t='Kukatpally, Serilingampally and Quthbullapur left the Hyderabad corporation in February 2026. An appointed commissioner, Dr. G. Srijana, IAS, runs the new one. Its website names no elected councillors.',u='https://cmc.telangana.gov.in/') for k in (find('kukatpalle'),find('serilingampally'),find('quthbullapur'))}
w=lambda n,o:(json.dump(o,open(OUT+n,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':')),print(n,os.path.getsize(OUT+n)//1024,'KB'))
today=datetime.date.today().isoformat()
w('national.json',dict(asof=today,pm=pm,mp=mp,rs=rs)); w('telangana.json',dict(asof=today,ac=ac,mlc=mlc,cm=dict(n=cm[3],p=cm[4],seat='kodangal'),body=body))
g=J(O+'../datameet_pc_2019.geojson')['features']; print(g[0]['properties'])
ids={c['id'] for c in con}; L=[]
for f in g:
    if not f['geometry']: continue
    p=f['properties']; i=int(p.get('pc_id') or 0); L.append([i,geo(f,.0015,4)])
print('PC shapes',len(L),'unknown ids',[i for i,_ in L if i not in ids][:9],'without shape',[c['n'] for c in con if c['id'] not in {i for i,_ in L}][:20]); w('pc.json',L)
