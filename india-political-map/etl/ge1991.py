"""Adds the 1991 general election from the Election Commission's Statistical Report 1991, volume I (521 seats, May and June 1991).
  pdftotext -layout eci1991.pdf eci1991.txt; python3 etl/ge1991.py eci1991.txt
Punjab voted in February 1992 and is not in this report. Its seven rows that were already here stay as they are. Safe to run again."""
import collections,json,os,re,sys
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); t=open(sys.argv[1]).read(); Y=1991
J=lambda f:json.load(open(f'{R}/{f}',encoding='utf8')); W=lambda f,o:open(f'{R}/{f}','w',encoding='utf8').write(json.dumps(o,ensure_ascii=False,separators=(',',':')))
I=lambda s:int(re.sub(r'\D','',s) or 0); letters=lambda s:re.sub(r'[^A-Z]','',s); nrm=lambda s:re.sub(r'[^a-z]','',re.sub(r'\((sc|st|gen)\)','',s.lower()))
PARTY={'CPM':'CPI(M)','ADK':'AIADMK','FBL':'AIFB','MIM':'AIMIM','KCM':'KC(M)','ADC':'ASDC','MRP':'MPP','SSP':'SSP(SK)'}; pf=lambda p:PARTY.get(p,p)
STATE={'ORISSA':'Odisha','PONDICHERRY':'Puducherry','NATIONAL CAPITAL TERRITORY OF DELHI':'Delhi','DADRA & NAGAR HAVELI':'Dadra and Nagar Haveli and Daman and Diu','DAMAN & DIU':'Dadra and Nagar Haveli and Daman and Diu','ANDAMAN & NICOBAR ISLANDS':'Andaman and Nicobar Islands','JAMMU & KASHMIR':'Jammu and Kashmir'}
sf=lambda s:STATE.get(s,s.title())
a=t.index('LIST OF SUCCESSFUL CANDIDATES',2000); b=t.index('PERFORMANCE OF NATIONAL PARTIES VIA'); won=[]; st=''
for L in t[a:b].split('\n'):
    m=re.match(r'^\s{3,}(\d+)\.\s+(\S.*?)\s{2,}(\S.*?)\s{2,}(\S+)\s*$',L)
    if m: won.append((st,int(m[1]),m[2],m[3],m[4])); continue
    if re.match(r'^[A-Z][A-Z &.]+$',L.rstrip()): st=st+' DELHI' if L.strip()=='DELHI' and st.startswith('NATIONAL') and not st.endswith('DELHI') else L.strip()
D=[]; cur=None; st=''
for L in t[t.index('DETAILED RESULTS',a):].split('\n'):
    m=re.match(r'\s*Constituency\s*:?\s*(\d+)\s*\.?\s+(.+?)\s*$',L)
    if m: cur=dict(st=st,no=int(m[1]),pc=m[2],c=[],el=0,vo=0,va=0); D.append(cur); continue
    m=re.match(r'\s*ELECTORS\s*:\s*(\d*)\s+VOTERS\s*:\s*(\d*)\s+POLL PERCENTAGE\s*:\s*([\d.]*)%?\s+VALID VOTES\s*:?\s*(\d*)',L)
    if m and cur: cur.update(el=I(m[1]),vo=I(m[2]),va=I(m[4])); continue
    m=re.match(r'\s*(\d+)\s*\.\s+(.+?)\s+(?:([MFO])\s+)?(\S+(?: ?\([A-Z .&-]+\))?)\s+(\d+)\s+([\d.]+)%\s*$',L)
    if m and cur: cur['c'].append((m[2].strip(),m[4],int(m[5]))); continue
    s=L.strip()
    if re.match(r'^\s{30,}[A-Z]',L) and re.match(r'^[A-Z&.\s-]+$',s) and not re.search('DETAILED|CANDIDATE|VOTES',s): st=s
# ---- the report must agree with itself before anything is written
assert len(won)==len(D)==521 and sum(len(d['c']) for d in D)==8668 and sum(d['va'] for d in D)==275206990 and all(sum(c[2] for c in d['c'])==d['va'] for d in D)
for (s,no,pc,n,p),d in zip(won,D):
    d['c'].sort(key=lambda c:-c[2]); assert no==d['no'] and letters(pc)[:6]==letters(d['pc'])[:6] and d['c'][0][1]==p and letters(n.replace('(W)',''))[:6]==letters(d['c'][0][0].replace('(W)',''))[:6],(s,pc,d['pc'],n,d['c'][0]); d['st']=sf(s); d['n']=n
name=lambda n:re.sub(r'\s*\(W\)$','',n).title()
for d in D: d['m']=d['c'][0][2]-d['c'][1][2]
totals=collections.Counter(pf(d['c'][0][1]) for d in D).most_common(); known={p['k'] for p in J('data/parties.json')}; assert not {k for k,_ in totals}-known
E=J('data/elections.json'); e=next(x for x in E if x['y']==Y); by=sorted(D,key=lambda d:d['m'])
e.update(seats=521,party=[list(x) for x in totals],electors=sum(d['el'] for d in D),closest=[[d['m'],d['pc'].title(),d['st'],name(d['c'][0][0]),pf(d['c'][0][1]),name(d['c'][1][0]),pf(d['c'][1][1])] for d in by[:5]],widest=[[d['m'],d['pc'].title(),d['st'],name(d['c'][0][0]),pf(d['c'][0][1])] for d in by[:-6:-1]]); W('data/elections.json',E)
# ---- each seat, matched by name inside the state it belonged to then
old={'Uttarakhand':'Uttar Pradesh','Jharkhand':'Bihar','Chhattisgarh':'Madhya Pradesh','Telangana':'Andhra Pradesh'}; H=collections.defaultdict(list)
for d in D: H[(d['st'],nrm(d['pc']))].append(d)
C=J('data/constituencies.json'); exact={}
for c in C:
    x=H.get((old.get(c['s'],c['s']),nrm(c['n'])),[])
    if len(x)!=1 or c['s']=='Punjab': continue
    d=x[0]; exact[c['id']]=pf(d['c'][0][1]); c['hist']=sorted([h for h in c['hist'] if h[0]!=Y]+[[Y,name(d['c'][0][0]),pf(d['c'][0][1]),d['c'][0][2],d['m'],name(d['c'][1][0]),pf(d['c'][1][1]),round(100*d['vo']/d['el'],1)]],key=lambda h:h[0])
W('data/constituencies.json',C)
# ---- the eye: a seat whose name does not match shows the leading party of the state then, in a darker shade, as in every other year
M=J('public/data/eyemap.json'); code={v[0]:int(k) for k,v in M['parties'].items()}; P={p['k']:p for p in J('data/parties.json')}
for k in {k for k in exact.values()}-set(code): code[k]=max(code.values())+1; M['parties'][str(code[k])]=[k,P[k]['n'],P[k]['c'] or '#8a8a8a']
lead={s:collections.Counter(pf(d['c'][0][1]) for d in D if d['st']==s).most_common(1)[0][0] for s in {d['st'] for d in D}}; was=M['years'][str(Y)]; row=[]
for i,s,v in zip(M['ids'],M['st'][str(Y)],was):
    s=M['states'][s]; s={'Goa, Daman and Diu':'Goa'}.get(s,s); row.append(code[exact[i]] if i in exact else v if s=='Punjab' else -code[lead[s]]-1 if s in lead else -999)
M['years'][str(Y)]=row; M['tally'][str(Y)]=[[list(x) for x in totals[:4]],521,e['turnout'],e['electors']]; W('public/data/eyemap.json',M)
print(totals); print('seats matched by name',len(exact),'by state',sum(-999<v<0 for v in row),'dark',[M['names'][k] for k,v in enumerate(row) if v==-999]); print(e['closest'],e['widest'])
