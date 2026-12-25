import pickle,json,re,collections,os,datetime
exec(open('build1.py').read().split('# ---------- election results')[0])
from slug import sl
Y,PC,E,G=pickle.load(open('stage2.pkl','rb'))
pcs={p['id']:p for p in PC}
from build_extra import add
add(E,G,PC)
OUT='/home/claude/oye/data/'; PUB='/home/claude/oye/public/data/'
os.makedirs(OUT,exist_ok=True); os.makedirs(PUB+'seats',exist_ok=True)
def w(path,o,**k): 
    json.dump(o,open(path,'w'),ensure_ascii=False,separators=(',',':')); print(os.path.relpath(path,'/home/claude/oye'),os.path.getsize(path)//1024,'KB')
# ===== parties
N={'INC':'Indian National Congress','BJP':'Bharatiya Janata Party','CPI':'Communist Party of India','CPI(M)':'Communist Party of India (Marxist)','BJS':'Bharatiya Jana Sangh','SWA':'Swatantra Party','PSP':'Praja Socialist Party','SSP':'Samyukta Socialist Party','SP':'Samajwadi Party','JP':'Janata Party','JP(S)':'Janata Party (Secular)','JD':'Janata Dal','DMK':'Dravida Munnetra Kazhagam','AIADMK':'All India Anna Dravida Munnetra Kazhagam','TDP':'Telugu Desam Party','AITC':'All India Trinamool Congress','BSP':'Bahujan Samaj Party','SHS':'Shiv Sena','SHS(UBT)':'Shiv Sena (Uddhav Balasaheb Thackeray)','NCP':'Nationalist Congress Party','NCP(SP)':'Nationalist Congress Party (Sharadchandra Pawar)','RJD':'Rashtriya Janata Dal','JD(U)':'Janata Dal (United)','JD(S)':'Janata Dal (Secular)','BJD':'Biju Janata Dal','YSRCP':'YSR Congress Party','TRS':'Telangana Rashtra Samithi','AAP':'Aam Aadmi Party','SAD':'Shiromani Akali Dal','IND':'Independent','JMM':'Jharkhand Mukti Morcha','JKNC':'Jammu & Kashmir National Conference','RSP':'Revolutionary Socialist Party','AIFB':'All India Forward Bloc','FBL':'All India Forward Bloc','LJP':'Lok Jan Shakti Party','RLD':'Rashtriya Lok Dal','AIMIM':'All India Majlis-e-Ittehadul Muslimeen','AGP':'Asom Gana Parishad','PMK':'Pattali Makkal Katchi','MDMK':'Marumalarchi Dravida Munnetra Kazhagam','TMC(M)':'Tamil Maanila Congress (Moopanar)','SAP':'Samata Party','INLD':'Indian National Lok Dal','KMPP':'Kisan Mazdoor Praja Party','NCO':'Indian National Congress (Organisation)','INC(U)':'Indian National Congress (U)','AIUDF':'All India United Democratic Front','IUML':'Indian Union Muslim League','VCK':'Viduthalai Chiruthaigal Katchi','PDF':'Peoples Democratic Front','GP':'Ganatantra Parishad','JHP':'Jharkhand Party','SCF':'Scheduled Castes Federation','ICS':'Indian Congress (Socialist)','LKD':'Lok Dal','MUL':'Muslim League (Kerala State Committee)','HMS':'Akhil Bharatiya Hindu Mahasabha','RRP':'Akhil Bharatiya Ram Rajya Parishad','PWP':'Peasants and Workers Party','SOC':'Socialist Party','TPS':'Telangana Praja Samithi','NPEP':'National People’s Party','OTH':'Party not recorded in source files'}
C={'INC':'#1E9BD7','BJP':'#F0801A','BJS':'#D9661F','CPI':'#B3202A','CPI(M)':'#DE2F36','SWA':'#7A6BB5','PSP':'#C79A2B','SSP':'#A9791C','SP':'#D2323F','JP':'#2F7D4F','JP(S)':'#4E9A6B','JD':'#1F8A5B','DMK':'#8C1D2F','AIADMK':'#3E8E3A','TDP':'#E8C21A','AITC':'#2BB673','BSP':'#2B4AA0','SHS':'#C9541E','SHS(UBT)':'#E2703A','NCP':'#2C7FA8','NCP(SP)':'#3F93BD','RJD':'#1E6B3C','JD(U)':'#3B7A57','JD(S)':'#5B9A3E','BJD':'#0E7C66','YSRCP':'#2D5FB8','TRS':'#D94C93','AAP':'#1261A6','SAD':'#1B4F8F','IND':'#8E8E8E','JMM':'#2E7A2E','JKNC':'#A8324A','NCO':'#6FB4DA','INC(U)':'#5DA9D1','TMC(M)':'#5AB1DD','KMPP':'#B88A3C','SOC':'#C0392B','AIFB':'#A11D2B','FBL':'#A11D2B','RSP':'#C6414A','LKD':'#5E8F4C','OTH':'#6B6B6B'}
N.update({'TNT':'Tamil Nad Toilers Party','CWL':'Common Weal Party','LSS':'Lok Sewak Sangh','CNSPJP':'Chota Nagpur Santhal Parganas Janta Party','FBL(MG)':'Forward Bloc (Marxist Group)','ML':'Muslim League (Madras)','KLP':'Krishikar Lok Party','TTC':'Travancore Tamil Nad Congress Party','FBM':'Forward Bloc (Marxist)','REP':'Republican Party','FB':'Forward Bloc','NJP':'Nutan Maha Gujarat Janta Parishad','HLS':'Haryana Lok Samiti','BAC':'Bangla Congress','ADS':'Akali Dal (Sant Fateh Singh Group)','AHL':'All Party Hill Leaders Conference','HLC':'All Party Hill Leaders Conference','JKD':'Jana Kranti Dal','RPI':'Republican Party of India','UGS':'United Goans (Sequeira Group)','KEC':'Kerala Congress','JKP':'All India Jharkhand Party','VHP':'Vishal Haryana Party','RPG':'Republican Party of India (Gavai)','UFN':'United Front of Nagaland','UTC':'Utkal Congress','BKD':'Bharatiya Kranti Dal','RPK':'Republican Party of India (Khobragade)','MAG':'Maharashtrawadi Gomantak Party','UDF':'United Democratic Front','SJP':'Sikkim Janata Parishad','KCJ':'Kerala Congress (J)','ICJ':'Indian Congress (J)','SAD(M)':'Shiromani Akali Dal (Simranjit Singh Mann)','IPF':'Indian Peoples Front','M-COR':'Marxist Co-ordination','ICS(SCS)':'Indian Congress (Socialist, Sarat Chandra Sinha)','GNLF':'Gorkha National Liberation Front','JD(G)':'Janata Dal (Gujarat)','KC(M)':'Kerala Congress (M)','HVP':'Haryana Vikas Party','NPC':'Nagaland Peoples Council','MPP':'Manipur Peoples Party','ASDC':'Autonomous State Demand Committee','SSP(SK)':'Sikkim Sangram Parishad','AIIC(T)':'All India Indira Congress (Tiwari)','UGDP':'United Goans Democratic Party','KCP':'Karnataka Congress Party','MPVC':'Madhya Pradesh Vikas Congress','SDF':'Sikkim Democratic Front','WBTC':'West Bengal Trinamool Congress','HLD(R)':'Haryana Lok Dal (Rashtriya)','LS':'Lok Shakti','AC':'Arunachal Congress','UMFA':'United Minorities Front, Assam','AIRJP':'All India Rashtriya Janata Party','PWPI':'Peasants and Workers Party of India','MSCP':'Manipur State Congress Party','AIIC(S)':'All India Indira Congress (Secular)','SJP(R)':'Samajwadi Janata Party (Rashtriya)','ABLTC':'Akhil Bharatiya Lok Tantrik Congress','CPI(ML)(L)':'Communist Party of India (Marxist-Leninist) (Liberation)','HVC':'Himachal Vikas Congress','BBM':'Bharipa Bahujan Mahasangha','MADMK':'MGR Anna Dravida Munnetra Kazhagam','JKPDP':'Jammu & Kashmir Peoples Democratic Party','IFDP':'Indian Federal Democratic Party','RPI(A)':'Republican Party of India (Athawale)','MNF':'Mizo National Front','NPF':'Nagaland Peoples Front','NLP':'National Loktantrik Party','BNP':'Bharatiya Navshakti Party','BPF':'Bodoland Peoples Front','HJC(BL)':'Haryana Janhit Congress (BL)','JVM(P)':'Jharkhand Vikas Morcha (Prajatantrik)','SWP':'Swabhimani Paksha','BVA':'Bahujan Vikas Aaghadi','RLSP':'Rashtriya Lok Samta Party','NPP':'National People’s Party','AINRC':'All India N.R. Congress','AD(S)':'Apna Dal (Soneylal)','NDPP':'Nationalist Democratic Progressive Party','AJSU':'AJSU Party','RLTP':'Rashtriya Loktantrik Party','SKM':'Sikkim Krantikari Morcha','LJP(RV)':'Lok Janshakti Party (Ram Vilas)','JSP':'Janasena Party','UPPL':'United Peoples Party, Liberal','ZPM':'Zoram Peoples Movement','VOTPP':'Voice of the People Party','BAP':'Bharat Adivasi Party','ASP(KR)':'Aazad Samaj Party (Kanshi Ram)','HAM(S)':'Hindustani Awam Morcha (Secular)','TRS':'Telangana Rashtra Samithi (now Bharat Rashtra Samithi)'})
# context: in 1951 'SP' is Socialist Party
def pf(y,p): 
    if y<=1957 and p=='SP': return 'SOC'
    p={'HLC':'AHL','FBL':'AIFB'}.get(p,p)
    if y==1962 and p=='JP': return 'JHP'
    if y==1989 and p=='SSP': return 'SSP(SK)'
    if y==1980 and p=='JKD': return 'JHP'
    if y==1984 and p=='SP': return 'SP'
    return p
part=collections.OrderedDict()
def pi(p):
    if p not in part: part[p]=len(part)
    return part[p]
for p in ['INC','BJP','CPI(M)','CPI','JP','JD','SP','BSP','DMK','AIADMK','TDP','AITC','IND','OTH']: pi(p)
STL=[]
def si(s):
    if s not in STL: STL.append(s)
    return STL.index(s)
LS={1951:1,1957:2,1962:3,1967:4,1971:5,1977:6,1980:7,1984:8,1989:9,1991:10,1996:11,1998:12,1999:13,2004:14,2009:15,2014:16,2019:17,2024:18}
TURN={1951:45.67,1957:47.74,1962:55.42,1967:61.04,1971:55.27,1977:60.49,1980:56.92,1984:64.01,1989:61.95,1991:55.88,1996:57.94,1998:61.97,1999:59.99,2004:58.07,2009:58.21,2014:66.44,2019:67.40,2024:66.10}
S91={'INC':232,'BJP':120,'JD':59,'CPI(M)':35,'CPI':14,'TDP':13,'AIADMK':11,'JMM':6,'JP':5,'SHS':4,'RSP':4,'AIFB':3,'BSP':2,'IUML':2,'AGP':1,'JD(G)':1,'ICS':1,'AIMIM':1,'KC(M)':1,'HVP':1,'NPC':1,'MPP':1,'ASDC':1,'SSP(SK)':1,'IND':1}
ell=[];eye={};seatsY={}
byp={}
for (k,v) in G.items(): byp[k]=v
# persons slugs
slug={}; used=set()
for k,v in G.items():
    v.sort(key=lambda e:-e['y']); base=sl(v[0]['n']); pcn=sl(pcs[v[0]['pid']]['n']); c=base+'-'+pcn
    n=2
    while c in used: c=f'{base}-{pcn}-{n}'; n+=1
    used.add(c); slug[k]=c
s_of={id(e):slug[k] for k,v in G.items() for e in v}
for y in LS:
    rows=[]
    if y==1991:
        for p,n in S91.items(): rows+=[(p,None,None,None,None)]*n
        for x in Y[1992]: rows.append((x['p'],x['s'],x['pc'],x['n'],x['m']))
    elif y<=2004:
        for x in Y[y]: rows.append((pf(y,x['p']),x['s'],x['pc'],x['n'],x['m']))
    else:
        got=set()
        for e in E:
            if e['y']==y: rows.append((e['p'],pcs[e['pid']]['s'],pcs[e['pid']]['n'],e['n'],None,s_of[id(e)])); got.add(e['pid'])
        for p in PC:
            if p['id'] not in got: rows.append(('OTH',p['s'],p['n'],None,None)); print('  unknown winner',y,p['n'])
    cnt=collections.Counter(r[0] for r in rows); order={p:i for i,(p,_) in enumerate(cnt.most_common())}
    rows.sort(key=lambda r:(order[r[0]],r[1] or '',r[2] or ''))
    eye[y]=[[pi(p),n] for p,n in cnt.most_common()]
    seatsY[y]=rows
    w(PUB+f'seats/{y}.json',[[pi(r[0]),si(r[1]) if r[1] else -1,r[2] and re.sub(r'\s+',' ',r[2]).title() if r[2] and r[2].isupper() else r[2],r[3] and (r[3].title() if r[3].isupper() else r[3]),*( [r[4]] if len(r)==5 else [None,r[5]])] for r in rows]) if 1 else 0
    X=Y.get(y,[]); un={(x['s'],x['no']):x for x in X}.values()
    ell.append(dict(y=y,ls=LS[y],seats=len(rows),turnout=TURN[y],party=[[p,n] for p,n in cnt.most_common()],electors=sum(x['el'] or 0 for x in un) or None if y not in(1951,1957) else None,closest=sorted([[x['m'],x['pc'].title(),x['s'],x['n'].title(),pf(y,x['p']),x['ru'] and x['ru'][0].title(),x['ru'] and pf(y,x['ru'][1])] for x in un if x['m']],key=lambda t:t[0])[:5],widest=sorted([[x['m'],x['pc'].title(),x['s'],x['n'].title(),pf(y,x['p'])] for x in un if x['m']],key=lambda t:-t[0])[:5]))
w(OUT+'elections.json',ell)
w(PUB+'eye.json',dict(years=list(LS),rings=[eye[y] for y in LS]))
pickle.dump((ell,seatsY,slug,s_of and {},part,STL),open('stage3.pkl','wb'))
exec(open('build4.py').read())
