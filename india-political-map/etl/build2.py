exec(open('build1.py').read())
import pickle,os
for p in PC:
    if p['s']=='Maharashtra' and p['n']=='Mumbai South' and p['no']==30: p['n']='Mumbai South Central'
    if p['s'].startswith('Andaman'): p['s']='Andaman and Nicobar Islands'
bys=collections.defaultdict(list); [bys[p['s']].append(p) for p in PC]
ALIAS[('Maharashtra','mumbaisouthcentral')]='Mumbai South Central'
for p in PC:
    if p['n']=='Ladakh': p['s']='Ladakh'
bys['Ladakh']=[p for p in PC if p['n']=='Ladakh']
HON=r'\b(shri|smt|dr|adv|advocate|prof|kumari|kum|km|sushri|capt|col|maj|gen|retd|er|alias|urf|sri|mr|mrs|ms|sadhvi|thiru|justice|kunwar|chaudhary|general)\b'
def nm(n):
    n=re.sub(r'\(.*?\)',' ',n.lower()); n=re.split(r'\b(?:alias|urf|@)\b|@',n)[0] if len(re.split(r'\b(?:alias|urf)\b|@',n)[0].split())>1 else n
    n=re.sub(r'[^a-z ]',' ',n); n=re.sub(HON,' ',n); return ' '.join(n.split())
def same(a,b,strict=False):
    x,y=nm(a),nm(b); 
    if not x or not y: return 0
    X,Z=x.replace(' ',''),y.replace(' ','')
    return max(fuzz.token_sort_ratio(x,y),fuzz.ratio(X,Z), 92 if (set(x.split())<=set(y.split()) and len(x.split())>=(3 if strict else 2)) or (set(y.split())<=set(x.split()) and len(y.split())>=(3 if strict else 2)) else 0)
cap=lambda n:' '.join(w if len(w)<=3 and w.isupper() and '.' in w else (w.capitalize() if w.isupper() or w.islower() else w) for w in re.sub(r'\s+',' ',n.replace('*','')).strip().split())
affy=collections.defaultdict(list)
import functools
@functools.lru_cache(None)
def m3(s,pc,y): return match(s,pc,y,False)
for r in aff[aff.election_year>=2009].itertuples():
    m=m3(r.state,r.constituency,r.election_year)
    if m: affy[(r.election_year,m['id'])].append(r)
E=[]  # winner entries
def edu(y,pid,n):
    c=affy.get((y,pid),[]); b=max(c,key=lambda r:same(r.candidate_name,n),default=None)
    return b if b is not None and same(b.candidate_name,n)>=80 else None
nn=lambda v:None if v is None or v is pd.NA or v!=v else int(v)
SRC={2009:'adr2009',2014:'adr2014',2019:'adr2019',2024:'adr2024'}
got=set()
for r in aff[(aff.election_year==2009)&(aff.is_winner==True)].itertuples():
    m=match(r.state,r.constituency,2009); got.add(m['id'])
    E.append(dict(y=2009,pid=m['id'],n=cap(r.candidate_name),p=pk(r.party),age=nn(r.age),edu=r.education,sex='F' if r.is_women else 'M',cases=nn(r.criminal_cases),ser=None,tot=nn(r.total_assets),li=nn(r.total_liabilities),src='aff'))
x=adr[(adr.election_year==2009)&(adr.is_winner==True)].drop_duplicates('candidate_name')
for r in x.itertuples():
    s=re.sub(r'(?<=[A-Z]) (?=[A-Z]{1,3}$)','',r.state)
    if str(r.constituency) in('None','<NA>',''): continue
    m=match(s,re.sub(r' (?=[a-z])','',r.constituency),2009,False)
    if m and m['id'] not in got: got.add(m['id']); E.append(dict(y=2009,pid=m['id'],n=cap(r.candidate_name),p=pk(re.sub(r'\( ','(',r.party)),age=nn(r.age),src='adr2009'))
print('2009 winners',len(got),'missing',[ (p['s'],p['n']) for p in PC if p['id'] not in got][:14])
for k,y in(('w2014',2014),('w2019',2019),('w2024',2024)):
    cr=collections.defaultdict(list)
    for c in K[k]:
        m=match(c['st'],c['pc'],y); cr[m['id']].append(c)
    used=0
    for r in A[k]:
        m=match(r['st'],r['pc'],y); e=dict(y=y,pid=m['id'],n=cap(r['n']),p=pk(r['p']),tot=money(r['tot']),mov=money(r['mov']),imm=money(r['imm']),src=SRC[y],pg=r['pg'],cases=0,ser=0)
        c=max(cr[m['id']],key=lambda c:same(c['n'],r['n']),default=None)
        if c: 
            if same(c['n'],r['n'])<70: print('case name differs',y,c['n'],'|',r['n'],c['pc'],same(c['n'],r['n']))
            e.update(cases=c['cases'],ser=c['ser'],oth=c['oth'],cpg=c['pg']); used+=1
        if r.get('age'): e['age']=int(r['age'])
        a=edu(y,m['id'],r['n'])
        if a is not None: e.update(age=e.get('age') or nn(a.age),edu=a.education,sex='F' if a.is_women else 'M',li=nn(a.total_liabilities))
        E.append(e)
    print(y,'winners',len(A[k]),'case rows used',used,'of',len(K[k]),'edu',sum(1 for e in E if e['y']==y and e.get('edu')),'map PCs',len({e['pid'] for e in E if e['y']==y}))
# performance
pf={2019:json.load(open('txt/perf2019.json')),2014:json.load(open('txt/perf2014.json'))}
Pn={'Bharatiya Janata Party':'BJP'}
hit=collections.Counter(); byk={(e['y'],e['pid']):e for e in E}
for y,rows in pf.items():
    for pg,c in rows:
        if not c[5].isdigit() or (y==2014 and not c[7].isdigit()): hit[(y,'dash')]+=1; continue
        if y==2019: n,s,pc,held,att,q,pos=c[1],c[2],c[3],int(c[5]),c[6],c[8],c[9]
        else: n,pc,s,held,att,q,pos=c[1],c[2],c[3],int(c[7]),c[6],c[5],''
        m=match(s,pc,y,False) or match(pc,s,y,False)
        if not m: hit[(y,'nopc')]+=1; continue
        e=byk.get((y,m['id']))
        if e and same(e['n'],n)>=72 and str(att).isdigit() and str(q).isdigit(): e['perf']=dict(held=held,att=int(att),q=int(q),pos=pos if y==2019 else '',pg=pg); hit[(y,'ok')]+=1
        else: hit[(y,'name')]+=1
print('performance',dict(hit))
# mplads limit
alloc=[];n=0
for L in open('txt/mpl_alloc.txt'):
    m=re.match(r'\s*(\d+)\s{2,}(\S.*?)\s{2,}(\S.*?)\s{2,}(\S.*?)\s{2,}([\d,]+(?:\.\d+)?)\s*$',L)
    if not m: continue
    n+=1; a=float(m[5].replace(',','')); alloc.append(a); pcn=re.sub(r'_[A-Z]{2}\b','',m[4]).replace('NAG.','NAGAR'); q=match(m[2],pcn,2024,False)
    e=q and byk.get((2024,q['id']))
    if e and same(e['n'],m[3])>=62: e['mpl']=round(a); hit['mpl']+=1
print('mplads rows',n,'sum cr',round(sum(alloc)/1e7,2),'(printed 8248.40)','joined',hit['mpl'])
for e in E:
    if e.get('age') is not None and e['age']<25: e['age']=None
# ---- persons: union-find across years
par=list(range(len(E)))
def f(i):
    while par[i]!=i: par[i]=par[par[i]]; i=par[i]
    return i
pcs={p['id']:p for p in PC}
reg=lambda s:'APTG' if s in('Andhra Pradesh','Telangana') else 'JKL' if s in('Jammu and Kashmir','Ladakh') else s
bs=collections.defaultdict(list)
for i,e in enumerate(E): bs[reg(pcs[e['pid']]['s'])].append(i)
rev=[]; ped=0; nol=[]
ix={(e['y'],e['pid']):i for i,e in enumerate(E)}
for k,a,b,y1,y0 in(('w2024',78,109,2024,2019),('w2019',45,74,2019,2014)):
    for p,rows in pickle.load(open(f'txt/{k}.pkl','rb')):
        if not a<=p+1<=b: continue
        for r in rows:
            c=[x for x in r if x]
            if not(c and c[0].rstrip('.').isdigit()): continue
            hit1=None
            for t in range(4,len(r)-2):
                try: q1=match(r[t],r[t+1],y1,False); q0=match(r[t],r[t+2],y0,False)
                except Exception: continue
                if q1 and q0: hit1=(q1,q0); break
            if not hit1: nol.append((k,c[:8])); continue
            i,j=ix.get((y1,hit1[0]['id'])),ix.get((y0,hit1[1]['id']))
            if i is None or j is None or max(same(E[i]['n'],r[1]),same(E[j]['n'],r[1]))<60 or min(same(E[i]['n'],r[1]),same(E[j]['n'],r[1]))<25: nol.append((k,c[:8],i and E[i]['n'],j and E[j]['n'])); continue
            par[f(i)]=f(j); ped+=1
print('ADR re-election pairs linked',ped,'not linked',len(nol)); [print('   ',x) for x in nol[:12]]
for s,ix in bs.items():
    for a in range(len(ix)):
        for b in range(a+1,len(ix)):
            i,j=ix[a],ix[b]; x,z=E[i],E[j]
            if x['y']==z['y']: 
                if x['n']==z['n'] and x['n'] in('Rahul Gandhi',): par[f(i)]=f(j)
                continue
            samepc=x['pid']==z['pid']; q=same(x['n'],z['n'],not samepc)
            ages=x.get('age') and z.get('age'); okage=not ages or abs((z['age']-x['age'])-(z['y']-x['y']))<=6
            if (samepc and (q>=95 or q>=78 and okage)) or (q>=90 and okage and (x['p']==z['p'] or ages)) :
                par[f(i)]=f(j)
            elif q>=84 : rev.append((q,x['y'],x['n'],pcs[x['pid']]['n'],x['p'],x.get('age'),z['y'],z['n'],pcs[z['pid']]['n'],z['p'],z.get('age')))
for i,e in enumerate(E):
    if e['n']=='Rahul Gandhi':
        for j,z in enumerate(E):
            if z['n']=='Rahul Gandhi': par[f(i)]=f(j)
G=collections.defaultdict(list); [G[f(i)].append(e) for i,e in enumerate(E)]
print('entries',len(E),'persons',len(G),collections.Counter(len({e['y'] for e in v}) for v in G.values()))
dup=[v for v in G.values() if len(v)!=len({e['y'] for e in v})]; print('same-year collisions',[[(e['y'],e['n'],pcs[e['pid']]['n']) for e in v] for v in dup][:6])
print('review',len(rev)); [print('  ',r) for r in rev[:25]]
pickle.dump((dict(Y),PC,E,dict(G)),open('stage2.pkl','wb'))
