import glob,pandas as pd
F=lambda p:open(glob.glob(p)[0]).read()
# ===== finance
fin={}
def tab(t,names):
    o={}
    for L in t.split('\n'):
        m=re.match(r'\s*(BJP|INC|CPM|CPI\(M\)|BSP|NCP|AITC|CPI|AAP|NPEP)\s{2,}(?:Rs )?([\d,]+(?:\.\d+)?)(?: cr)?\s{2,}(?:Rs )?([\d,]+(?:\.\d+)?)(?: cr)?(?:\s|$)',L)
        if m:
            k={'CPM':'CPI(M)'}.get(m[1],m[1])
            if k not in o: o[k]=[float(m[2].replace(',','')),float(m[3].replace(',',''))]
    return o
for fy,pt in {'2015-16':'txt/fin_*BJP_and_INC_FY_2015_16*','2016-17':'txt/fin_*National_Parties_FY_2016_17*','2017-18':'txt/fin_*2017_-_18_updated*','2018-19':'txt/fin_*2018_19_Updated*','2019-20':'txt/fin_*National_Parties_FY_2019-20*','2020-21':'txt/fin_*Fy_2020-21*','2021-22':'txt/fin_*National_Parties_FY_2021_22*','2022-23':'txt/fin_*National_Parties_FY_2022-23*','2023-24':'txt/fin_*National_Parties_FY_2023-24*','2024-25':'txt/fin_*National_Parties_FY_2024-25*'}.items():
    t=F(pt); i=re.search(r'Total income and expenditure declared by',t); fin[fy]=tab(t[i.start():i.start()+5000] if i else t,None)
fin['2016-17'].update({'BJP':[1034.27,710.057],'INC':[225.36,321.66]})
TOT={'2015-16':(1033.18,754.45),'2016-17':(1559.17,1228.26),'2017-18':(1397.90,1065.87),'2018-19':(3749.37,1642.56),'2019-20':(4758.206,3072.917),'2020-21':(1373.783,1094.793),'2021-22':(3289.34,1725.61),'2022-23':(3076.882,2062.293),'2023-24':(5820.912,3442.654),'2024-25':(7960.099,None)}
for fy,d in fin.items():
    a=sum(v[0] for v in d.values()); b=sum(v[1] for v in d.values()); print('fin',fy,len(d),'income',round(a,2),'vs',TOT[fy][0],'| spend',round(b,2),'vs',TOT[fy][1])
# ===== bonds
BP=[('BJP',8633,6060.5111),('AITC',3305,1609.5314),('INC',3146,1421.8655),('BRS',1806,1214.7099),('BJD',861,775.5),('DMK',648,639),('YSRCP',472,337),('TDP',279,218.88),('SHS',355,159.3814),('RJD',150,73.5),('AAP',245,65.45),('JD(S)',75,43.5),('SKM',50,36.5),('NCP',121,31.0),('JSP',39,21),('SP',46,14.05),('JD(U)',14,14),('JMM',45,13.5),('SAD',33,7.26),('AIADMK',38,6.05),('SDF',10,5.5),('MGP',28,.55),('JKNC',5,.5),('GFP',17,.35)]
print('bonds',sum(b[1] for b in BP),round(sum(b[2] for b in BP),4),'expected 20421 12769.0893')
BD=[('Future Gaming and Hotel Services Private Limited',1368,1368.0),('Megha Engineering and Infrastructures Limited',966,966.0),('Qwik Supply Chain Private Limited',410,410.0),('Vedanta Limited',429,400.65),('Haldia Energy Limited',395,377.0),('Essel Mining and Industries Ltd',238,224.5),('Western UP Power Transmission Company Limited',220,220.0),('Bharti Airtel Limited',216,198.0),('Keventer Foodpark Infra Limited',204,195.0),('MKJ Enterprises Limited',324,192.42),('Madanlal Ltd.',199,185.5),('Yashoda Super Speciality Hospital',162,162.0),('Utkal Alumina International Limited',148,145.3),('DLF Commercial Developers Limited',130,130.0),('Jindal Steel and Power Limited',123,123.0),('B G Shirke Construction Technology Private Limited',117,117.0),('Dhariwal Infrastructure Limited',115,115.0),('Avees Trading and Finance Private Limited',117,112.5),('Torrent Power Limited',210,106.5),('Birla Carbon India Private Limited',105,105.0),('Chennai Green Woods Private Limited',105,105.0),('Rungta Sons Private Limited',100,100.0),('IFB Agro Industries Limited',95,92.3),('Dr. Reddy’s Laboratories Limited',84,84.0),('Prarambh Securities Private Limited',78,78.0)]
print('donors',sum(b[1] for b in BD),round(sum(b[2] for b in BD),2),'expected 6658 6312.67')
w(OUT+'money.json',dict(finance=fin,bondsParty=BP,bondsDonor=BD,bondsTotal=[20421,12769.0893],purchTotal=[18871,12155.5132]))
# ===== RBI + SDP + NCRB + PMAYG per state
def rbi(f,ncol):
    o={}
    for L in open(f'txt/rbi{f}.txt').read().split('\n'):
        m=re.match(r'\s*(?:\d+\.\s+)?([A-Z][A-Za-z &]+?(?: #)?)\s{2,}((?:[–\-\d,.]+\s*)+)$',L)
        if not m: continue
        v=m[2].split(); nm=m[1].replace(' #','').strip()
        v=[None if x in('–','-') else float(x.replace(',','')) for x in v]
        if nm in('NCT Delhi',): nm='Delhi'
        if nm=='Telangana' and len(v)==ncol-1: v=v+[None]
        if len(v)==ncol and nm not in o: o[nm]=v
    return o
R={k:rbi(k,n) for k,n in(('19',19),('20',19),('26',18),('27',18))}
for k in R: print('RBI',k,len(R[k]),sorted(set(CAN)-set(R[k]))[:8])
def sdp(f):
    x=pd.read_excel(f'data/all_data 20/gdp/State_wise_SDP-15042026_{f}.xlsx',header=None); o={}
    for r in x.itertuples(index=False):
        if str(r[0]).strip().isdigit(): 
            n=re.sub(r'[*$]|-UT','',str(r[1])).strip(); o[st(n)]=[None if v!=v or not isinstance(v,(int,float)) else round(v) for v in list(r[2:17])]
    return o
PCC,PCK,GS=sdp('PCNSDP_Current'),sdp('PCNSDP_Constant'),sdp('GSDP_Current'); print('SDP',len(PCC),sorted(set(PCC)-set(CAN)))
cr=pd.read_csv('data/all_data 15/ncrb_reports/crime_details/dstrIPC_1.csv'); cr.columns=[c.strip() for c in cr.columns]
ct=cr[cr.DISTRICT.isin(['TOTAL','DELHI UT TOTAL'])]; H=['MURDER','RAPE','KIDNAPPING & ABDUCTION','RIOTS','THEFT','DOWRY DEATHS','CRUELTY BY HUSBAND OR HIS RELATIVES','CHEATING','TOTAL IPC CRIMES']
CR=collections.defaultdict(lambda:{h:[0]*12 for h in H}); NA={h:[0]*12 for h in H}
for r in ct.to_dict('records'):
    for h in H: CR[st(r['STATE/UT'])][h][r['YEAR']-2001]+=int(r[h]); NA[h][r['YEAR']-2001]+=int(r[h])
print('crime states',len(CR),NA['TOTAL IPC CRIMES'][-1])
# PMAYG via tables
from tb import tables
PM={}
for i,rows in tables(glob.glob('data/all_data 20/housing schema data/*ALLPMAYG*')[0]):
    for r in rows:
        if re.fullmatch(r'\d+',(r[0] or '').strip()): _k=st(r[1].replace(' ','') if len(r[1])<22 and ' ' in r[1] and st(r[1]) not in CAN else r[1]); _v=[int(x.replace(',','')) for x in r[2:] if re.fullmatch(r'[\d,]+',x)]; PM[_k]=[a+b for a,b in zip(PM[_k],_v)] if _k in PM else _v
print('PMAYG',len(PM),sorted(set(PM)-set(CAN)), sum(v[0] for v in PM.values()),'target printed 41453959', sum(v[-1] for v in PM.values()),'completed printed 29182229')
CAG=json.load(open('cag.json')) if os.path.exists('cag.json') else {}
states=[]
for s in CAN:
    en=[e for e in E if pcs[e['pid']]['s']==s]
    d=dict(n=s,slug=sl(s),pcs=sum(p['s']==s for p in PC),debt=R['19'].get(s),debtp=R['20'].get(s),edu=R['26'].get(s),hlth=R['27'].get(s),pc=PCC.get(s),pck=PCK.get(s),gsdp=GS.get(s),crime=CR.get(s),pmay=PM.get(s))
    d['ls']={y:collections.Counter(e['p'] for e in en if e['y']==y).most_common() for y in(2009,2014,2019,2024)}
    z=[e for e in en if e['y']==2024]; d['mp']=dict(n=len(z),cases=sum(1 for e in z if e['cases']),ser=sum(1 for e in z if e['ser']),avg=round(sum(e['tot'] for e in z)/len(z)) if z else None)
    states.append(d)
w(OUT+'states.json',states); w(OUT+'india.json',dict(debt=R['19'].get('All States and UTs'),debtp=R['20'].get('All States and UTs'),edu=R['26'].get('All States and UTs'),hlth=R['27'].get('All States and UTs'),crime=NA,rti=[[2006,171398,15388],[2007,263261,18966],[2008,329728,23954],[2009,529274,34057],[2010,417955,21413],[2011,629960,52313],[2012,811350,62231],[2013,834183,60127],[2014,755247,63351],[2015,976679,64666],[2016,915749,60428],[2017,1233207,63206],[2018,1370129,64344],[2019,1374315,58634],[2020,1333802,51390],[2021,1421226,53733],[2022,1638784,52662],[2023,1750863,67615]],lok=[[2023,4268,2813,3026,4055],[2024,4055,2597,2327,4325]]))
# ===== people
EK=('y','p','age','edu','sex','cases','ser','tot','mov','imm','li','src','pg','cpg','perf','mpl','na')
people=[]
for k,v in G.items():
    it=[]
    for e in v:
        d={q:e[q] for q in EK if e.get(q) not in(None,'')}; d['pc']=e['pid']; it.append(d)
    people.append(dict(id=slug[k],n=max((e['n'] for e in v if e['y']==v[0]['y']),key=len),e=it))
people.sort(key=lambda p:p['n']); w(OUT+'people.json',people)
# ===== constituencies with history
H2=collections.defaultdict(list)
for y in Y:
    for x in Y[y]: H2[nrm(x['pc'])].append((y,x))
old={'Uttarakhand':['Uttar Pradesh'],'Jharkhand':['Bihar'],'Chhattisgarh':['Madhya Pradesh'],'Telangana':['Andhra Pradesh','Hyderabad'],'Tamil Nadu':['Madras'],'Karnataka':['Mysore','Bombay','Madras','Hyderabad','Coorg'],'Gujarat':['Bombay','Saurashtra','Kutch'],'Maharashtra':['Bombay','Madhya Pradesh','Hyderabad'],'Kerala':['Travancore Cochin','Madras'],'Andhra Pradesh':['Madras'],'Haryana':['Punjab','PEPSU'],'Punjab':['PEPSU'],'Himachal Pradesh':['Punjab','Bilaspur'],'Madhya Pradesh':['Madhya Bharat','Vindhya Pradesh','Bhopal'],'Rajasthan':['Ajmer'],'Goa':['Goa, Daman and Diu'],'Odisha':[],'Meghalaya':['Assam'],'Mizoram':['Assam']}
cons=[]
for p in PC:
    hs=[]
    for y,x in H2.get(nrm(p['n']),[]):
        if x['s'] in [p['s']]+old.get(p['s'],[]): hs.append([1991 if y==1992 else y,x['n'].title(),pf(y,x['p']),x['v'],x['m'],x['ru'][0].title() if x['ru'] else None,pf(y,x['ru'][1]) if x['ru'] else None,round(100*x['vo']/x['el'],1) if x['vo'] and x['el'] and y>1957 else None])
    now=[[e['y'],s_of[id(e)]] for e in E if e['pid']==p['id']]
    cons.append(dict(id=p['id'],n=p['n'],hi=p['hi'],s=p['s'],r=p['r'],no=p['no'],slug=sl(p['n']),hist=sorted(hs),mp=sorted(now)))
c=collections.Counter((x['s'],x['slug']) for x in cons); print('dup slugs',[k for k,n in c.items() if n>1]); print('PCs with older history',sum(1 for c in cons if c['hist']),'median elections',sorted(len(c['hist']) for c in cons)[271])
w(OUT+'constituencies.json',cons)
# ===== Rajya Sabha
RS=[]
for p,rows in pickle.load(open('txt/rs2026.pkl','rb')):
    if not 37<=p+1<=49: continue
    for r in rows:
        if re.fullmatch(r'\d+\.?',r[0]) and len(r)>=10: RS.append(dict(n=cap(r[1]) if 'cap' in globals() else r[1],s=st(r[2]),term=r[3].strip('()'),p=pk(r[4]),age=int(r[5]) if r[5].isdigit() else None,tot=money(r[8]),pg=p+1,cases=0,ser=0))
RC=[];t=''
for p,rows in pickle.load(open('txt/rs2026.pkl','rb')):
    if p+1>=50:
        for r in rows:
            for c in r:
                if c and 'charges related' not in c[:120]: t+=f' \x01{p+1}\x02 '+c
ms=list(re.finditer(r'Name\s*:',t))
for i,m in enumerate(ms):
    q=re.sub('\x01\\d+\x02','',t[m.start():ms[i+1].start() if i+1<len(ms) else None]); q=re.sub(r'\s+',' ',q)
    g=re.search(r'Name : (.*?) State/UT : (.*?) Term.*?Party : (.*?) Total Cases : (\d+) Serious IPC : (\d+) Serious BNS : (\d+)',q)
    if g: RC.append((g[1],g[2],int(g[4]),int(g[5])+int(g[6])))
RC+=[('Dr. Radha Mohan Das Agarwal','UTTAR PRADESH',3,7),('Mamata Thakur','WEST BENGAL',4,4),('Renuka Chowdhury','TELANGANA',9,2)]
RC=list({(a,b):(a,b,c,d) for a,b,c,d in RC}.values()); _nx=[re.sub(r'\s+',' ',re.sub('\x01\\d+\x02','',t[m.start():m.start()+260])) for m in ms]; print([x for x in _nx if not re.search(r'Name : (.*?) State/UT : (.*?) Term.*?Party : (.*?) Total Cases : (\d+) Serious IPC : (\d+) Serious BNS : (\d+)',x)]); print('RS',len(RS),'cases',len(RC),'expected 229 / 73, serious',sum(x[3]>0 for x in RC),'exp 36')
from rapidfuzz import fuzz
for a,b,c,d in RC:
    m=max((x for x in RS),key=lambda x:fuzz.token_sort_ratio(x['n'].lower(),a.lower())+(20 if x['s']==st(b) else 0)); 
    if fuzz.token_sort_ratio(m['n'].lower(),a.lower())<75: print('  rs?',a,m['n'])
    m['cases']=c;m['ser']=d
w(OUT+'rajyasabha.json',RS)
allp=collections.Counter(e['p'] for e in E)
w(OUT+'parties.json',[dict(k=p,n=N.get(p,p),c=C.get(p),slug=sl(p)) for p in part])
w(PUB+'lookup.json',dict(parties=[[p,N.get(p,p),C.get(p)] for p in part],states=STL))
# ===== client indexes
pm={}
for p in PC: pm[p['id']]=[p['n'],p['s'],sl(p['s'])+'/'+sl(p['n']),{}]
for e in E:
    if e['pid'] in pm: pm[e['pid']][3][e['y']]=[pi(e['p']),e.get('cases'),e.get('ser'),e.get('tot'),e['n'],s_of.get(id(e)) or '']
w(PUB+'pcs.json',pm)
ix=[]
for q in people:
    e=q['e'][0]; c=pcs[e['pc']]; ix.append([q['id'],q['n'],pi(e['p']),c['n'],c['s'],[x['y'] for x in q['e']],e.get('cases'),e.get('ser'),e.get('tot')])
w(PUB+'people.json',ix)
w(OUT+'constituencies.json',cons)
json.dump(json.loads(open('cag_in.json').read()) if os.path.exists('cag_in.json') else {},open(OUT+'cag.json','w'))
