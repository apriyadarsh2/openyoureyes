"""Elected town and city ward members, from each State Election Commission's own results. python3 towns.py OUTDIR [state ...]
Writes OUTDIR/<state>.json: {"u":source,"y":year,"w":[[district,town,ward,name,party],...]}. Ward "" = mayor, president or chairperson (post in the party slot's sibling, see POST).
Never stores phone numbers, addresses, ages or relatives' names, though some official pages print them."""
import json,re,sys,os,html,subprocess,urllib.parse as Q,time
from concurrent.futures import ThreadPoolExecutor as Pool
O=sys.argv[1]; os.makedirs(O,exist_ok=True); UA='OpenYourEyesBot/1.0 (public election records; checks once a day)'
tx=lambda t:re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',t))).strip()
rows=lambda t:[[tx(c) for c in re.findall(r'(?is)<t[dh][^>]*>(.*?)</t[dh]>',q)] for q in re.findall(r'(?is)<tr[^>]*>(.*?)</tr>',t)]
hid=lambda t:{html.unescape(n):html.unescape(v) for n,v in re.findall(r'<input type="hidden" name="([^"]+)" id="[^"]*" value="([^"]*)"',t)}
def cu(u,j,d=None,h=(),raw=False):
    for i in range(4):
        time.sleep(.3); r=subprocess.run(['curl','-sL','--compressed','-A',UA,'-m','90','-b',j,'-c',j]+sum([['-H',x] for x in h],[])+(['--data-binary','@-'] if d is not None else [])+[u],input=d.encode() if isinstance(d,str) else Q.urlencode(d).encode() if d is not None else None,capture_output=True).stdout
        if len(r)>200: return r if raw else r.decode('utf8','ignore')
        time.sleep(4*(i+1))
    raise RuntimeError('no answer: '+u)
def punjab():
    x=json.loads(cu('https://lbpams.punjab.gov.in/prodapi/api/ResultDeclarationEndpoint/GetPublicResultReportDetailed1','/dev/null','{"pageSize":9000,"pageNumber":1}',('Content-Type: application/json',))); r=[z for z in x['data'] if z['Status']=='Winner']; assert len(x['data'])==x['totalCount']
    return dict(u='https://lbpams.punjab.gov.in/public-result/',y=2026,w=[[z['DistrictName'],z['LocalBodyName'],re.sub(r'\s*\(.*','',z['WardName']),z['CandidateName'].strip(),(re.search(r'\(([^)]+)\)',z['PartyName']) or ['',z['PartyName']])[1]] for z in r])
def uttar_pradesh():
    u='https://sec.up.nic.in/site/NewWinnerList2023.aspx'; P='ctl00$ContentPlaceHolder1$'; POST={'7':'Mayor','8':'','9':'Chairperson','10':'','11':'Chairperson','12':''}
    t0=cu(u,'/tmp/up_0.jar'); D=[v for v,n in re.findall(r'(?is)<option[^>]*value="(\d+)"[^>]*>(.*?)</option>',(re.search(r'(?is)<select[^>]*ddlDistrict"[^>]*>(.*?)</select>',t0))[1]) if v!='0']; assert len(D)>=74
    def take(t,k):   # by column heading: the mayors' table has no ward column
        o=[]
        for R in [rows(t)]:   # the whole page: a pager table sits inside the results table
            h=next((r for r in R if 'उम्मीदवार' in r),None)
            if not h: continue
            c={n:h.index(n) for n in h}; i=c['उम्मीदवार']; pt=c['पार्टी का नाम']; w=c.get('वार्ड का नाम')
            o+=[[r[0],r[1],POST[k] or r[w],r[i],r[pt]] for r in R if len(r)==len(h) and r!=h and r[i]]
        return o
    def job(a):
        k,d=a; j=f'/tmp/up_{k}_{d}.jar'; t=cu(u,j); f=hid(t); f.update({P+'DropDownList1':k,P+'ddlDistrict':'0','__EVENTTARGET':P+'DropDownList1','__EVENTARGUMENT':''})
        if k!='7': t=cu(u,j,f); f=hid(t)
        f.update({P+'DropDownList1':k,P+'ddlDistrict':d,'__EVENTTARGET':P+'ddlDistrict','__EVENTARGUMENT':''}); t=cu(u,j,f); o=take(t,k); n=1; seen={json.dumps(o)}
        while 'Page$Next' in html.unescape(t) and n<60:
            f=hid(t); f.update({P+'DropDownList1':k,P+'ddlDistrict':d,'__EVENTTARGET':P+'winnerdetail','__EVENTARGUMENT':'Page$Next'}); t=cu(u,j,f); x=take(t,k); n+=1; h=json.dumps(x)
            if not x or h in seen: break
            seen.add(h); o+=x
        return o
    with Pool(5) as e: R=list(e.map(job,[(k,d) for k in POST for d in D]))
    w=[]; seen=set()
    for r in R:
        for x in r:
            if tuple(x) not in seen: seen.add(tuple(x)); w.append(x)
    return dict(u=u,y=2023,w=w)
def tripura():
    x=json.loads(cu('https://sec-results.tripura.gov.in/electionresultscheduler/dashboard/get-data','/dev/null','{"key":"ULB_Results_Summary"}',('Content-Type: application/json',))); d=x['data']; d=json.loads(d) if isinstance(d,str) else d; o=[]
    for D in d['districts']:
        for m in D['municipalities']:
            nm=m.get('municipality_name') or m.get('municipal_name') or m.get('name') or next(v for k,v in m.items() if 'name' in k and isinstance(v,str))
            for w in m['wards']: o+=[[D['district_name'],nm,w['ward_no'],c['candidate_name'],c['party_name']] for c in w['candidates'] if c['is_winner']]
    return dict(u='https://sec-results.tripura.gov.in/sec',y=2026,w=o)
def kerala():
    B='https://sec.kerala.gov.in/public/'; o=[]; D=[]
    for k in ('C','M','G'):
        t=cu(B+'wyrdst/'+k,'/tmp/kl.jar'); D+=[(tx(b),a,k) for a,b in re.findall(r'(?is)href="https?://sec\.kerala\.gov\.in(/public/wyrlb/[^"]+)"[^>]*>(.*?)</a>|',t) if a] or [(tx(b),a,k) for a,b in re.findall(r'(?is)href="(/public/wyrlb/[^"]+)"[^>]*>(.*?)</a>',t)]
    L=[]
    for d,a,k in D: L+=[(d,tx(b),x,k) for x,b in re.findall(r'(?is)href="(?:https?://sec\.kerala\.gov\.in)?(/public/wyrw/[^"]+)"[^>]*>(.*?)</a>',cu('https://sec.kerala.gov.in'+a,'/tmp/kl.jar'))]
    print('KL bodies',len(L),flush=True)
    def one(l): return [[l[0],re.sub(r'^\w+\s*-\s*','',l[1])+(' (GP)' if l[3]=='G' else ''),f'{int(x[0])} {x[1]}',x[2],x[4]] for x in rows(cu('https://sec.kerala.gov.in'+l[2],f'/tmp/kl{hash(l[2])%3}.jar')) if len(x)>4 and x[0].isdigit() and len(x[2])>1]
    with Pool(3) as e: return dict(u=B+'wiyr',y=2025,w=[x for r in e.map(one,L) for x in r])
def uttarakhand():
    B='https://secresult.uk.gov.in/ULB_Result/'; u=B+'ElectionResultDashboard_main3'
    sel=lambda t,n:[(v,tx(x)) for v,x in re.findall(r'(?is)<option[^>]*value="([^"]*)"[^>]*>(.*?)</option>',(re.search(r'(?is)<select[^>]*name="'+n+r'"[^>]*>(.*?)</select>',t) or ['',''])[1]) if v not in('','0')]
    def start(k,j): t=cu(B+'ElectionResultDashboard_main',j); f=hid(t); f.update({'__EVENTTARGET':k,'__EVENTARGUMENT':''}); return cu(B+'ElectionResultDashboard_main',j,f)
    def step(t,j,tgt,**v): f=hid(t); f.update({**{n:'0' for n in ('ddlUlb','ddlWard') if sel(t,n)},**v,'__EVENTTARGET':tgt,'__EVENTARGUMENT':''}); return cu(u,j,f)
    def job(a):
        k,d,dn=a; j=f'/tmp/uk_{k}_{d}.jar'; t0=step(start(k,j),j,'ddlDistrict',ddlDistrict=d); o=[]
        for v,n in sel(t0,'ddlUlb'):
            t=step(t0,j,'ddlUlb',ddlDistrict=d,ddlUlb=v)
            for g in re.findall(r"(GridView1\$ctl\d+\$lbView)",html.unescape(t)):
                r=[x for x in rows(step(t,j,g,ddlDistrict=d,ddlUlb=v)) if len(x)==7 and re.match('जीते|निर्विरोध',x[6])]
                o+=[[dn,n,re.sub(r'\s+',' ',x[1]),x[4],x[3]] for x in r]
        return o
    D=sel(start('lbWM1','/tmp/uk_s.jar'),'ddlDistrict'); 
    with Pool(6) as e: return dict(u='https://secresult.uk.gov.in/ULB_Result/ElectionResultDashboard_main',y=2025,w=[x for r in e.map(job,[(k,d,n) for k in('lbWM1','lbWM2','lbWM3') for d,n in D]) for x in r])
def telangana():
    import fitz,base64
    p='/Uploads/TSEC/pdf/details_of_the_elected_ward_members_in_the_second_ordinary_elections_2026_2535.pdf'; j='/tmp/tg.jar'; cu('https://tsec.gov.in/home.do',j); d=fitz.open(stream=cu('https://tsec.gov.in/download.do?fileName='+Q.quote(base64.b64encode(p.encode()).decode(),safe=''),j,raw=True),filetype='pdf'); o=[]; n=[]
    for pg in d:
        for tb in pg.find_tables().tables:
            for r in tb.extract():
                r=[re.sub(r'\s+',' ',c or '').strip() for c in r]
                if len(r)>8 and r[0].isdigit() and re.search(r'\d',r[3]) and r[6]: n.append(int(r[0])); o.append([r[1],r[2],re.search(r'\d+',r[3])[0],r[6].title() if r[6].isupper() else r[6],r[7]])
    print('TG rows',len(o),'last number',max(n),'missing numbers',sorted(set(range(1,max(n)+1))-set(n))[:20]); return dict(u='https://tsec.gov.in/home.do',y=2026,w=o)
AP_=[('Results - Ward Members Municpal Corporations-2026.pdf',''),('Ward_Members Elected Candidates Municipal Corporations 30-11-2026.pdf',''),('Results - Ward Members, Muncipalities 2026.pdf',''),('Ward Members Elected Candidates Municipalities and NPs 30-11-2026.pdf',''),('Mayors - Results 2026.pdf','Mayor'),('Mayor Elected Candidates 30-11-2026 Final.pdf','Mayor'),('Chairpersons - Results, 2026.pdf','Chairperson'),('Chairperson Elected Candidates 30-11-2026.pdf','Chairperson')]
def ap_one(a):   # one process per file: the PDF library is not safe across threads
    import fitz
    f,post=a; d=fitz.open(stream=cu('https://sec.ap.gov.in/Uploads/Doc26/Rsls/'+Q.quote(f),'/dev/null',raw=True),filetype='pdf'); o=[]; D=T=W=''
    for p in d:
        L=[re.sub(r'\s+',' ',x).strip() for x in p.get_text().split('\n')]; L=[x for x in L if x]
        for i,x in enumerate(L):
            if re.fullmatch(r'\d\d?[./-]\d\d?[./-]2026',x):       # a new ward starts: ... Sl, district, town, ward, reservation, DATE
                j=next((k for k in range(i-1,max(i-6,-1),-1) if re.fullmatch(r'\d{1,3}',L[k])),None) if not post else i-1
                if j is None: continue
                h=next((k for k in range(j-1,max(j-7,-1),-1) if re.fullmatch(r'\d{1,5}',L[k])),None)
                n=L[h+1:j] if h is not None else []
                if len(n)>=2: D,T=n[0],' '.join(n[1:])
                W=L[j] if not post else ''
            elif re.match(r'(?i)(Elected|Unanimous|Un-?animous)',x) and not re.search('/|\\(E\\)',x):
                k=i-1; pt=[]
                while k>=0 and not re.fullmatch(r'\d{1,7}|-+|Unanimous.*',L[k]) and len(pt)<4: pt.insert(0,L[k]); k-=1
                if k<0: continue
                k-=1; nm=[]
                while k>=0 and not re.fullmatch(r'\d{1,7}',L[k]) and len(nm)<5: nm.insert(0,L[k]); k-=1
                nm=' '.join(nm); 
                if T and nm and (W or post): o.append([D.title(),T.title(),post or W,nm.title() if nm.isupper() else nm,' '.join(pt)])
    return o
def ap_tab(a):   # the same files, read as tables
    import fitz
    f,post=a; d=fitz.open(stream=cu('https://sec.ap.gov.in/Uploads/Doc26/Rsls/'+Q.quote(f),'/dev/null',raw=True),filetype='pdf'); o=[]; D=T=W=''
    for p in d:
        for tb in p.find_tables().tables:
            for r in tb.extract():
                v=[re.sub(r'\s+',' ',c or '').strip() for c in r]; k=next((i for i,c in enumerate(v) if re.fullmatch(r'(?i)(Elected|Defeated|Unanim\w*)( Elected)?',c)),None)
                if k is None or k<5: continue
                if v[1] and v[2] and re.search('[A-Za-z]{3}',v[1]): D,T=v[1],v[2]; W=v[3] if re.fullmatch(r'\d+',v[3]) else ''
                if not v[k].lower().startswith('defeated'):
                    nm=next((c for c in reversed(v[:k-1]) if re.search('[A-Za-z]{2}',c)),'')
                    if T and nm and (W or post): o.append([D.title(),T.title(),post or W,nm.title() if nm.isupper() else nm,v[k-1]])
    return o
def ap_name(d,t):
    d={'Ysr Kadapa':'Y.S.R.Kadapa','Spsr Nellore':'Nellore'}.get(d,d)
    t=re.sub(r'(?i)[ -]+(un-? ?reserved|(bc|sc|st|ur|oc)([ -]*(general|women|g|w))?)$','',t).strip()
    for a,b in (('Manyam ','Parvathipuram Manyam'),('Konaseema ','Dr.B.R.Ambedkar Konaseema'),('Godavari ',None),('Sathya Sai ','Sri Sathya Sai'),('Raju ','Alluri Sitharama Raju')):
        if t.startswith(a): t=t[len(a):]; d=b or d+' '+a.strip()
    return d,t
def andhra_pradesh():
    from concurrent.futures import ProcessPoolExecutor as PP
    import collections
    with PP(4) as e: A=[x for r in e.map(ap_tab,AP_) for x in r]; B=[x for r in e.map(ap_one,AP_) for x in r]
    PT={'TDP':'TDP','YSRCP':'YSRCP','JANASENA':'JSP','JSP':'JSP','BJP':'BJP','INC':'INC','CPI':'CPI','CPI(M)':'CPI(M)','CPM':'CPI(M)','INDEPENDENT':'IND','IND':'IND','BSP':'BSP','AIMIM':'AIMIM','SDPI':'SDPI','AAP':'AAP'}; nz=lambda t:re.sub('[^a-z]','',t.lower())
    def clean(X):
        g=collections.defaultdict(dict)
        for d,t,w,n,p in X:
            p=PT.get(re.sub(r'(?i)\s*(un-?animous\w*|elected)$','',p).strip().upper())
            if p and not re.search(r'\d',n+t+d) and 3<len(n)<60 and n.upper()!='NOTA' and 'defeated' not in (d+t).lower(): g[(nz(t),w)][nz(n)]=[d,t,w,n,p]
        return {k:next(iter(v.values())) for k,v in g.items() if len(v)==1}
    a,b=clean(A),clean(B); known={k[0] for k in a}; o=dict(a); same=sum(nz(a[k][3])==nz(b[k][3]) for k in a if k in b); both=sum(k in b for k in a)
    for k,v in b.items():
        if k not in o: o[k]=v
    print('AP tables',len(a),'text',len(b),'in both',both,'same name',same,'together',len(o)); D={}
    for k,v in o.items(): D.setdefault(k[0],collections.Counter())[(v[0],v[1])]+=1
    return dict(u='https://sec.ap.gov.in/SOE-Results-2026',y=2026,w=[[*ap_name(*D[k[0]].most_common(1)[0][0]),*v[2:]] for k,v in o.items()])
def odisha():
    import fitz
    m=json.loads(json.loads(cu('https://sec.odisha.gov.in/CMS/GetCMSTableData?TableId=66','/dev/null'))[0]['tableData'])['rows']; o=[]
    for x in m:
        k=x['Title'].lower(); 
        if not re.search('elected (councillor|corporator|chair|mayor)',k): continue
        d=fitz.open(stream=cu('https://sec.odisha.gov.in'+x['Download'],'/dev/null',raw=True),filetype='pdf'); D=T=''
        for p in d:
            for tb in p.find_tables().tables:
                for r in tb.extract():
                    r=[re.sub(r'\s+',' ',c or '').strip() for c in r]
                    if len(r)<6 or 'Name of' in ' '.join(r): continue
                    D=r[1] or D; T=r[2] or T; ward=r[3] if len(r)>6 else ('Mayor' if 'mayor' in k else 'Chairperson'); nm,pt=r[-2],r[-1]
                    if len(nm)>2 and T: o.append([D.title(),T,ward.title() if len(r)>6 else ward,nm.title() if nm.isupper() else nm,pt])
    w=[]; [w.append(x) for x in o if x not in w]
    return dict(u='https://sec.odisha.gov.in/Landing/ULBGEto2022',y=2022,w=w)
def bihar():
    """Five result sets on the Bihar commission's server: the 2022 general elections in two phases, then by-elections, newest last. The answers also carry phone numbers, addresses and birth dates: only ward, name and post are taken out of them."""
    B='https://sec2021.bihar.gov.in/'; out={}; miss=[]
    for ph in ('SEC_NP_P1_01','SEC_NP_P2_01','SEC_NP_P4_01','SEC_NP_P3_01','SEC_NP_2025_P1'):
        p=cu(B+ph+'/Admin/WinningCandidatesPost_Wise.aspx','/dev/null'); c=cu(B+ph+'/assets/js/'+re.search(r'assets/js/(ControlNP[^"\']+\.js)',p)[1],'/dev/null'); arr=lambda v:json.loads(re.search(r'(?s)var\s+'+v+r'\s*=\s*(\[.*?\])\s*;',c)[1]); N={x['i']:x for x in arr('NagarNikayNames')}
        def ask(a):
            post,x=a
            for k in range(4):
                r=subprocess.run(['curl','-s','-A',UA,'-m','80','-H','Content-Type: application/json; charset=utf-8','-d','{district_id:%s, subdivision_id: -1, post_id:%s, npid:%s}'%(x['d'],post,x['i']),B+ph+'/Admin/WinningCandidatesPost_Wise.aspx/GetWinningCandidtes'],capture_output=True).stdout
                try: return [(q['DistrictNameHn'],re.sub(r'\s+',' ',q['NPNameHn']).strip(),str(q['wardno']) if post==3 else {1:'Chief councillor',2:'Deputy chief councillor'}[post],re.sub(r'\s+',' ',q['name_hn']).strip()) for q in json.loads(json.loads(r)['d'])]
                except Exception: time.sleep(3*(k+1))
            miss.append((ph,post,x['n'])); return []
        with Pool(4) as e: R=[z for r in e.map(ask,[(q,x) for x in N.values() for q in (3,1,2)]) for z in r]
        for d,t,w,n in R: out[d,t,w]=n
        print('bihar',ph,len(N),'towns',len(R),'winners, unanswered',len(miss),flush=True)
    assert len(miss)<4,miss[:5]
    return dict(u='https://sec.bihar.gov.in/WinningCandidates.aspx',y=2022,w=[[d,t,w,n,''] for (d,t,w),n in out.items()])
def rajasthan():
    """The commission's page of winners and runners-up, one town at a time: general election of September 2026. A town goes in only if every ward that the page lists has exactly one winner."""
    u='https://sec.rajasthan.gov.in/Winner_Runner.aspx?code=CEM'; P='ctl00$ContentPlaceHolder1$'
    def sel(t): return {html.unescape(re.search(r'name="([^"]+)"',a)[1]):[((re.search(r'value="([^"]*)"',x) or ['',''])[1],tx(b),'selected' in x) for x,b in re.findall(r'(?is)<option([^>]*)>(.*?)</option>',c)] for a,c in re.findall(r'(?is)<select([^>]*name="[^"]+"[^>]*)>(.*?)</select>',t)}
    def step(t,j,tgt,**kv):
        f={html.unescape(m[1]):html.unescape((re.search(r'\bvalue="([^"]*)"',m[0]) or ['',''])[1]) for m in re.finditer(r'<input[^>]*type="hidden"[^>]*?name="([^"]+)"[^>]*>',t)}; f.update({n:next((v for v,_,k in o if k),o[0][0]) for n,o in sel(t).items() if o}); f.update({P+k:v for k,v in kv.items()}); f.update({'__EVENTTARGET':P+tgt,'__EVENTARGUMENT':''}); return cu(u,j,f)
    def first(j): t=cu(u,j); v=next(v for v,n,_ in sel(t)[P+'Period'] if '2026' in n); return v,step(t,j,'Period',Period=v)
    v,t=first('/tmp/rj_s.jar'); D=[(a,b) for a,b,_ in sel(t)[P+'DistrictDropDownList'] if a not in('','0')]; assert len(D)>=41; bad=[]; towns=[]
    def job(d):
        j=f'/tmp/rj_{d[0]}.jar'; v,t=first(j); t=step(t,j,'DistrictDropDownList',Period=v,DistrictDropDownList=d[0]); o=[]
        for c,n,_ in sel(t)[P+'PanchayatSamitiDropDownList']:
            if c in('','0'): continue
            for i in range(3):
                x=step(t,j,'PanchayatSamitiDropDownList',Period=v,DistrictDropDownList=d[0],PanchayatSamitiDropDownList=c); W={b for a,b,_ in sel(x)[P+'Constituencydrpdwn'] if a not in('','0')}; r=[[y[1],y[2],y[3],y[6],y[10]] for y in rows(x) if len(y)>11 and re.fullmatch(r'(?i)(un-?opposed )?winner',y[5]) and y[2]==n and y[6]]; k=[y[2] for y in r]
                if W and len(k)==len(set(k)) and set(k)==W: break
                time.sleep(5)
            else: bad.append((d[1],n,len(W),len(k))); continue
            towns.append(n); o+=r
        print('rajasthan',d[1],len(o),flush=True); return o
    with Pool(2) as e: R=[x for r in e.map(job,D) for x in r]
    print('RJ towns',len(towns),'left out',len(bad),bad[:40],flush=True); assert len(towns)>=.9*(len(towns)+len(bad)),'too many towns are not complete'
    short=lambda n:re.sub(r'(?i)\s+(nagar|municipal)\s+(nigam|palika|parishad|council|corporation|board)\s*$','',n).strip().title()
    return dict(u=u,y=2026,w=[[a.title(),short(b),c,n,p] for a,b,c,n,p in R])
def chhattisgarh():
    """The commission's own lists of the February 2025 general election: every councillor, and every mayor or chairperson. Both number their rows, so a missing one shows. Needs pymupdf"""
    import deva_pdf as D
    B='https://cgsec.gov.in/Notification2025/election/'; o=[]; bad=0
    def read(f,n):
        R=[r for r in D.rows(cu(B+Q.quote(f),'/dev/null',raw=True)) if len(r)==n and (r[0] or '').isdigit() and not all((c or '').isdigit() for c in r)]; k=sorted(int(r[0]) for r in R); assert k and k==list(range(1,len(k)+1)),f+': rows are missing'; return R
    town=lambda t:re.sub(r'^नगर ?(पंचायत|पालिका परिषद\u094d?|पालिक निगम) *','',t).strip()
    for r in read('Councillor 2025.pdf',7):
        if r[5]: o.append([r[1],town(r[2]),r[3],r[5],r[6] or ''])
        else: bad+=1
    known={x[1] for x in o}
    for r in read('Mayor-president 2025.pdf',5):
        t={'डौण्डालोहारा':'डौण्डीलोहारा'}.get(town(r[2]),town(r[2])); assert t in known,'no councillors for '+t      # one name is misprinted in the second list
        o.append([r[1],t,'Mayor' if 'निगम' in r[2] else 'Chairperson',r[3],r[4]])
    print('CG rows',len(o),'names that could not be read',bad,flush=True); assert bad<10
    return dict(u=B+'Councillor%202025.pdf',y=2025,w=o)
def madhya_pradesh(live=None):
    """Every town, from mp-towns.json: the scanned gazettes, read once by computer and by eye. New by-elections are added there by hand.
    Indore's corporation keeps its own list up to date, so that list decides who sits there. It also prints phone numbers and addresses: only ward and name are taken"""
    M=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/mp-towns.json',encoding='utf8')); I='इन्दौर'; was=M['indore']; gone=set(M['empty'][I+'|'+I])
    if live is None:
        D=json.loads(re.search(r'(?s)__NEXT_DATA__[^>]*>(.*?)</script>',cu('https://imcindore.mp.gov.in/councillors','/dev/null'))[1])['props']['pageProps']['data']['data']['attributes']['details']; N=85; g={}; lost=[]
        for x in D:
            o=x['otherContent'] or {}; n=re.sub(r'(?i)^(mr|mrs|ms|smt|shri)\b\.?\s*','',re.sub(r'\s+',' ',o.get('title') or '').strip()); n=re.sub(r' Husband \w+','',n); w=re.search(r'\d+',o.get('wardNumber') or ''); w=int(w[0]) if w else None
            assert w not in g or w is None,f'ward {w} is there twice'
            if w is None: lost.append(n)
            else: g[w]=n
        left=sorted(set(range(1,N+1))-set(g))
        if len(left)==len(lost)==1: g[left[0]]=lost[0]      # one entry without its ward number, and one number without an entry
        assert set(g)==set(range(1,N+1)),f'wards {left[:9]} are missing'
        live={str(k):n for k,n in g.items() if n and not re.search('(?i)pending|vacant|court',n)}
    assert len(live)>=75; paper={r[2]:r for r in M['w'] if r[:2]==[I,I]}; w=[r for r in M['w'] if r[:2]!=[I,I] or r[2]=='Mayor']
    for k,n in sorted(live.items(),key=lambda x:int(x[0])):
        if was.get(k)==n: w+=[paper[k]] if k in paper else []      # the person the gazette names still sits there. An empty seat stays out
        else: w.append([I,I,k,n,'']); print('MP Indore ward',k,'has a new name:',n)
    print('MP',len(w),'towns',len({(r[0],r[1]) for r in w}),'Indore wards without a name',sorted(set(map(str,range(1,86)))-set(live)|gone,key=int)); assert len(w)>7600
    return dict(u=M['u'],y=M['y'],w=w)
F={'madhya-pradesh':madhya_pradesh,'chhattisgarh':chhattisgarh,'rajasthan':rajasthan,'bihar':bihar,'andhra-pradesh':andhra_pradesh,'telangana':telangana,'uttarakhand':uttarakhand,'tripura':tripura,'punjab':punjab,'uttar-pradesh':uttar_pradesh,'kerala':kerala,'odisha':odisha}
if __name__=='__main__':
    def run(s):
        try: r=F[s](); json.dump(r,open(f'{O}/{s}.json','w',encoding='utf8'),ensure_ascii=False); print(s,len(r['w']),'towns',len({(x[0],x[1]) for x in r['w']}),r['w'][:1],r['w'][-1:],flush=True)
        except Exception as e: print(s,'FAILED',type(e).__name__,str(e)[:200],flush=True)
    with Pool(4) as e: list(e.map(run,sys.argv[2:] or F))
