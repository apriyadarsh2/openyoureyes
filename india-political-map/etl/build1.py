import json,re,glob,collections,sys
import pandas as pd
from rapidfuzz import fuzz,process
import parse_ge as g
from mps import money,I
OUT='/home/claude/oye/'; 
# ---------- states
ST={'delhi (nct)':'Delhi','a and n islands':'Andaman and Nicobar Islands','andaman & nicob':'Andaman and Nicobar Islands','arunachal prade':'Arunachal Pradesh','d and n haveli':'Dadra and Nagar Haveli and Daman and Diu','dadra & nagar h':'Dadra and Nagar Haveli and Daman and Diu','dadra nagar haveli and daman diu':'Dadra and Nagar Haveli and Daman and Diu','gujrat':'Gujarat','kerla':'Kerala','himachal prades':'Himachal Pradesh','national capital':'Delhi','goa daman & diu':'Goa, Daman and Diu','goa, daman and diu':'Goa, Daman and Diu','laccadive, minicoy and amindivi islands':'Lakshadweep','patiala and east punjab states union':'PEPSU','orissa':'Odisha','orrisa':'Odisha','pondicherry':'Puducherry','uttaranchal':'Uttarakhand','national capital territory of delhi':'Delhi','nct of delhi':'Delhi','nct delhi':'Delhi','nct_of_delhi':'Delhi','jammu & kashmir':'Jammu and Kashmir','jammu and kashmir':'Jammu and Kashmir','andaman & nicobar islands':'Andaman and Nicobar Islands','andaman and nicobar':'Andaman and Nicobar Islands','a & n islands':'Andaman and Nicobar Islands','andaman and nicobar islands':'Andaman and Nicobar Islands','dadra & nagar haveli':'Dadra and Nagar Haveli and Daman and Diu','daman & diu':'Dadra and Nagar Haveli and Daman and Diu','dadra and nagar haveli':'Dadra and Nagar Haveli and Daman and Diu','daman and diu':'Dadra and Nagar Haveli and Daman and Diu','d & n haveli':'Dadra and Nagar Haveli and Daman and Diu','dadra & nagar haveli and daman & diu':'Dadra and Nagar Haveli and Daman and Diu','dadra and nagar haveli and daman and diu':'Dadra and Nagar Haveli and Daman and Diu','delhi ut':'Delhi','chattisgarh':'Chhattisgarh','l m and a islands':'Lakshadweep','laccadive minicoy and amindivi islands':'Lakshadweep','lakshwadeep':'Lakshadweep','maharas htra':'Maharashtra'}
CAN=['Andaman and Nicobar Islands','Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chandigarh','Chhattisgarh','Dadra and Nagar Haveli and Daman and Diu','Delhi','Goa','Gujarat','Haryana','Himachal Pradesh','Jammu and Kashmir','Jharkhand','Karnataka','Kerala','Ladakh','Lakshadweep','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Puducherry','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal']
SQ={re.sub(r'[^a-z]','',x.lower()):x for x in CAN}
def st(s):
    s=re.sub(r'\s+',' ',s.replace('_',' ')).strip(); k=s.lower()
    if k in ST: return ST[k]
    q=re.sub(r'[^a-z]','',k)
    if q in SQ: return SQ[q]
    return ' '.join(w if w in('and',) else w.capitalize() for w in k.split())
# ---------- parties: abbreviation -> canonical key
P={'INC(I)':'INC','CPM':'CPI(M)','CPI (M)':'CPI(M)','CPI(M)':'CPI(M)','JS':'BJS','ADK':'AIADMK','ADMK':'AIADMK','BLD':'JP','JNP':'JP','JNP (JP)':'JP','JNP(S)':'JP(S)','SHS':'SHS','AITC':'AITC','TMC':'AITC','TMC(M)':'TMC(M)','LKD':'LKD','AD':'SAD','SHIVSENA':'SHS','SHIV SENA':'SHS','ShivSena (Uddhav Balasaheb Thackeray)':'SHS(UBT)','ShivSena (Uddhav Balasaheb Thackery)':'SHS(UBT)','SHS (UBT)':'SHS(UBT)','NCP (Sharadchandra Pawar)':'NCP(SP)','Nationalist Congress Party – Sharadchandra Pawar':'NCP(SP)','Nationalist Congress Party - Sharadchandra Pawar':'NCP(SP)','Nationalist Congress Party (Sharadchandra Pawar)':'NCP(SP)','TDP':'TDP','JKN':'JKNC','J&K National Conference':'JKNC','AAP':'AAP','IND':'IND','Independent':'IND','SOC':'SOC','YUVAJANA SRAMIKA RYTHU CONGRESS PARTY':'YSRCP'}
LONG={'janatadalsecular':'JD(S)','rashtriyalokdal':'RLD','revolutionarysocialistparty':'RSP','viduthalaichiruthaigalkatchi':'VCK','marumalarchidravidamunnetrakazhagam':'MDMK','asomganaparishad':'AGP','indianunionmuslimleague':'IUML','jammukashmirnationalconference':'JKNC','allindiamajliseittehadulmuslimeen':'AIMIM','pattalimakkalkatchi':'PMK','lokjanshaktipartyramvilas':'LJP(RV)','janasenaparty':'JSP','keralacongress':'KEC','keralacongressm':'KC(M)','ajsuparty':'AJSU','apnadalsoneylal':'AD(S)','apnadal':'Apna Dal','unitedpeoplespartyliberal':'UPPL','zorampeoplesmovement':'ZPM','voiceofthepeopleparty':'VOTPP','sikkimkrantikarimorcha':'SKM','bharatadivasiparty':'BAP','rashtriyaloktantrikparty':'RLTP','aazadsamajpartykanshiram':'ASP(KR)','hindustaniawammorchasecular':'HAM(S)','rashtriyaloksamtaparty':'RLSP','allindianrcongress':'AINRC','swabhimanipaksha':'SWP','nationalistdemocraticprogressiveparty':'NDPP'}
MERGE={'FBL':'AIFB','MIM':'AIMIM','LJNSP':'LJP','AUDF':'AIUDF','KCM':'KC(M)','KEC(M)':'KC(M)'}
def pk(p):
    p=pk0(p); q=LONG.get(re.sub(r'[^a-z]','',p.lower()),p) if len(p)>8 else p
    return MERGE.get(q,q)
def pk0(p):
    p=re.sub(r'\s+',' ',p).strip()
    return P.get(p,P.get(p.upper(),p))
nrm=lambda s:re.sub(r'[^a-z]','',re.sub(r'\((sc|st|gen)\)','',s.lower()))
# ---------- election results 1951-2004
ALL=json.load(open('ge_hist.json')); Y=collections.defaultdict(list)
SUC={}
for y,f in((1951,'1st'),(1957,'2nd')):
    d=collections.defaultdict(list)
    for s,no,n,p in g.success(open(glob.glob(f+'_GE*.txt')[0]).read()): d[(st(s),no)].append((n,p))
    SUC[y]=d
mism=0
for c in ALL:
    y=c['year']; s=st(c['state']); cs=c['cands']; 
    if y==1989 and not cs: cs=[dict(n='MOHAMMAD SHAFI BHAT',p='JKN',v=0,unc=1)]
    srt=sorted(cs,key=lambda k:(-k.get('unc',0),-k['v']))
    win=srt[:c['seats']]
    if y in SUC:
        w=SUC[y].get((s,c['no']))
        if w and len(w)==c['seats']:
            alt=[]
            for n,p in w:
                m=max(cs,key=lambda k:fuzz.token_sort_ratio(k['n'],n)); 
                alt.append(m if fuzz.token_sort_ratio(m['n'],n)>70 else dict(n=n,p=p,v=0))
            if {id(a) for a in alt}!={id(a) for a in win}: mism+=1
            win=alt
    lose=[k for k in srt if not any(k is w for w in win)]
    marg=None
    if c['seats']==1 and win and not win[0].get('unc'): marg=c.get('margin') or (win[0]['v']-lose[0]['v'] if lose else None)
    for w in win: Y[y].append(dict(s=s,no=c['no'],pc=re.sub(r'\s+',' ',c['pc']),n=w['n'],p=pk(w['p']),p0=w['p'],v=w['v'],m=marg,ru=(lose[0]['n'],pk(lose[0]['p']),lose[0]['v']) if lose and c['seats']==1 else None,el=c['electors'],vo=c['voters'],va=c['valid'],unc=w.get('unc',0),k=len(cs) if y not in g.SUM else c.get('contested')))
print('official-list corrections in two-member seats',mism)
# ---------- 2009-2024 winners
aff=pd.read_parquet('data/clean/affidavits.parquet'); adr=pd.read_parquet('data/clean/adr_candidates.parquet')
A=json.load(open('txt/assets.json')); K=json.load(open('txt/crim.json'))
geo=json.load(open('/home/claude/apriyadarsh2/openyoureyes/maps/parliamentary-constituencies/india_pc_2019_simplified.geojson'))
PC=[dict(id=f['properties']['pc_id'],s=st(f['properties']['st_name']),no=f['properties']['pc_no'],n=f['properties']['pc_name'],hi=f['properties']['pc_name_hi'],r=f['properties']['pc_category']) for f in geo['features']]
bys=collections.defaultdict(list); [bys[p['s']].append(p) for p in PC]
print('map states',{k:len(v) for k,v in bys.items()} if 0 else len(bys))
ALIAS={('Karnataka','belgaum'):'Belagavi',('Telangana','bhongir'):'Bhuvanagiri',('Andhra Pradesh','bhongir'):'Bhuvanagiri',('Puducherry','pondicherry'):'Puducherry',('Chhattisgarh','janjgirchampa'):'Janjgir',('Assam','diphu'):'Autonomous District',('Assam','sonitpur'):'Tezpur',('Assam','nagaon'):'Nowgong',('Assam','darrangudalguri'):'Mangaldoi',('Assam','kaziranga'):'Kaliabor',('Jammu and Kashmir','anantnagrajouri'):'Anantnag'}
def match(s,pc,yr,warn=True):
    s=st(s); c=bys.get(s) or []
    if s=='Andhra Pradesh' and yr<=2014: c=c+bys['Telangana']
    if s=='Jammu and Kashmir': c=c+bys.get('Ladakh',[])
    if s=='Telangana': c=bys['Telangana']+bys['Andhra Pradesh']
    k=nrm(pc); 
    e=[p for p in c if nrm(p['n'])==k]
    if e: return e[0]
    if (s,k) in ALIAS: return next(p for p in c if p['n']==ALIAS[(s,k)])
    r=sorted(((fuzz.ratio(nrm(p['n']),k),p) for p in c),key=lambda t:-t[0])
    if r and r[0][0]>=78: return r[0][1]
    if warn: print('   no match',yr,s,pc,[(round(a),p['n']) for a,p in r[:2]])
    return None
