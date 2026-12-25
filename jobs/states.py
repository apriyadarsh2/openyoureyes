"""Chief Ministers, state council members and seat notes for every state -> <site>/public/data/here/states.json
Run: python3 states.py --site DIR [--cache DIR] [--offline]. Official sites only.
A Chief Minister is published only if the legislature's own site names them AND no other official site contradicts it (NeVA was months out of date for Karnataka)."""
import sys,re,json,os,html,subprocess,datetime,difflib,time
from concurrent.futures import ThreadPoolExecutor as Pool
A=sys.argv; opt=lambda k,d:A[A.index(k)+1] if k in A else d
H=os.path.dirname(os.path.abspath(__file__)); S=opt('--site',H+'/../site'); C=opt('--cache',H+'/cache/states'); OFF='--offline' in A; os.makedirs(C,exist_ok=True)
UA='OpenYourEyesBot/1.0 (public election records; checks once a day)'; J=lambda p:json.load(open(p,encoding='utf8')); OUT=S+'/public/data/here/states.json'
# state -> (house on neva.gov.in, a second official page that names the Chief Minister)
ST={'andhra-pradesh':('apa',None),'arunachal-pradesh':('arla','https://www.arunachalpradesh.gov.in/'),'assam':('asla','https://cm.assam.gov.in/'),'bihar':('bla','https://cm.bihar.gov.in/'),'chhattisgarh':('chg','https://cgstate.gov.in/'),'delhi':('dla','https://delhi.gov.in/'),'goa':(None,'https://www.goa.gov.in/'),'gujarat':('gujarat','https://cmogujarat.gov.in/'),'haryana':('hrla','https://haryanacmoffice.gov.in/'),'himachal-pradesh':('hpvs','https://himachal.nic.in/'),'jammu-and-kashmir':('jkla',None),'jharkhand':('jhla','https://www.jharkhand.gov.in/'),'karnataka':('kla','https://cm.karnataka.gov.in/'),'kerala':(None,'https://niyamasabha.org/codes/members.htm'),'madhya-pradesh':('mpla','https://mp.gov.in/'),'maharashtra':('mhla','https://www.maharashtra.gov.in/'),'manipur':('manipur','https://manipur.gov.in/'),'meghalaya':('mgla','https://meghalaya.gov.in/'),'mizoram':('mizo','https://mizoramassembly.in/'),'nagaland':('nagaland','https://nagaland.gov.in/'),'odisha':('odisha','https://cm.odisha.gov.in/'),'puducherry':('puddu','https://www.py.gov.in/'),'punjab':('pvs','https://punjab.gov.in/'),'rajasthan':('raj',None),'sikkim':('sikkim','https://sikkim.gov.in/'),'tamil-nadu':('tnla','https://assembly.tn.gov.in/'),'telangana':(None,'https://www.telangana.gov.in/'),'tripura':('tripura','https://tripura.gov.in/'),'uttar-pradesh':('upvs','https://information.up.gov.in/'),'uttarakhand':('utkh','https://uk.gov.in/'),'west-bengal':('wbla','https://wb.gov.in/')}
CO={'andhra-pradesh':('apc',1),'bihar':('blc',1),'uttar-pradesh':('uplc',1)}
NOTE={'maharashtra':dict(t='We show only the members an official paper proves: the 2026 results, the council’s June 2024 list where the term is still running, and its December 2026 agenda. The other seats are missing here.',u='https://ceoelection.maharashtra.gov.in/ceo/ByeBiennialResults.aspx'),'karnataka':dict(t='Members and parties as the council listed them on 12 November 2026. Five nominated seats were vacant.',u='https://kla.kar.nic.in/council/members/memberslist.htm')}
PK={'bharatiyajanataparty':'BJP','indiannationalcongress':'INC','jantadalunited':'JD(U)','janatadalunited':'JD(U)','rashtriyajantadal':'RJD','rashtriyajanatadal':'RJD','independent':'IND','samajwadiparty':'SP','telugudesamparty':'TDP','yuvajanasramikarythucongressparty':'YSRCP','janasenaparty':'JSP','apnadalsparty':'AD(S)','rashtriyalokdal':'RLD','suheldevbharatiyasamajparty':'SBSP','nishadparty':'NISHAD','jansattadalloktantrik':'JDL','lokjanshaktipartyrv':'LJP(RV)','rashtriyalokmorcha':'RLM','rashtriyalokjanshaktiparty':'RLJP','hindustaniawameemorchasecular':'HAM(S)','communistpartyofindiamllib':'CPI(ML)(L)','jansurajpary':'JSP(BR)','nominated':'NOM'}
nz=lambda s:re.sub('[^a-z]','',(s or '').lower()); tx=lambda t:re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',re.sub(r'<script.*?</script>|<style.*?</style>','',t,flags=re.S)))).strip()
def curl(f,*a):
    """live page, kept in the cache; a failed read gives the empty string, never yesterday's page"""
    p=f'{C}/{f}'
    if OFF: return open(p,encoding='utf8',errors='ignore').read() if os.path.exists(p) else ''
    for i in (1,2):
        t=subprocess.run(['curl','-sL','-A',UA,'--max-time','40',*a],capture_output=True).stdout.decode('utf8','ignore')
        if len(t)>1500: open(p,'w',encoding='utf8').write(t); return t
        time.sleep(3*i)
    return ''
def neva(h,council=None):
    b=f'https://{h}.neva.gov.in/'; j=f'{C}/{h}.jar'; k=['-c',j,'-b',j]
    if not council: return curl(h+'.html',*k,b)
    curl(h+'.html',*k,b)
    if not OFF: subprocess.run(['curl','-sL','-A',UA,'--max-time','20',*k,'-o','/dev/null',b+'Home/ChangeInEngCulture?lang=7C4F28F6-02FC-4627-993D-E255037531AD&langCulCode=en-US'])
    return curl(h+'_l.html',*k,'-H','X-Requested-With: XMLHttpRequest',b+f'ContactDirectory/FetchMembersList?MLT=16&MSLT={council}&Assemblyid={council}')
CMW=r"chief minister|मुख्य ?मंत्री|মুখ্যমন্ত্রী|মুখ্যমন্ত্ৰী|মুখ্যমন্ত্রী|મુખ્યમંત્રી|ಮುಖ್ಯಮಂತ್ರಿ|ମୁଖ୍ୟମନ୍ତ୍ରୀ|ਮੁੱਖ ਮੰਤਰੀ"
def leader(t):
    """(English name, name as printed) of the Chief Minister on a NeVA home page"""
    for x in re.findall(r'<a[^>]*href="/Member/\w*Details/\d+"[^>]*>(?:(?!</a>).)*?</a>',t,re.S):
        n=tx(x)
        if re.search(CMW,n,re.I) and not re.search('deputy|उप',n,re.I): return html.unescape((re.search(r'alt="([^"]*)"',x) or ['',''])[1]).strip(),re.sub(r'.*?(?:'+CMW+r')\S*','',n,count=1,flags=re.I).strip()
    return None
STOP={'shri','smt','kumar','singh','prof','thiru','hon','ble','the','श्री','डॉ','शिंह'}
def near(page,names):
    """does the page put one of these names within a few words of the words Chief Minister"""
    x=tx(page)+' '+' '.join(html.unescape(a) for a in re.findall(r'(?:alt|title)="([^"]{4,120})"',page)); w=[x[max(0,m.start()-70):m.end()+90].lower() for m in re.finditer(CMW,x,re.I)]; tk=[t for n in names for t in re.findall(r'[^\W\d_]{4,}|[\u0900-\u0D7F]{3,}',(n or '').lower()) if t not in STOP]
    return len(w),sum(any(t in z for t in tk) for z in w)
def by_mla(page,rows,rowed=False):
    """which of the state's MLAs does this page call Chief Minister"""
    z=nz(re.sub(r'(?i)deputy chief minister|dy\.? ?chief minister|dy\.? ?c\.?m\.?',' ',tx(page))); best=[]
    for r in rows:
        k=nz(re.sub(r'\b(shri|smt|dr|prof|adv|sri)\b\.?','',r[3],flags=re.I))
        if len(k)<8: continue
        n=(0 if rowed else len(re.findall(r'chiefminister(?:of[a-z]{3,12})?(?:shri|smt|dr|sri)*'+k,z)))+len(re.findall(k+r'(?:[a-z]{0,14})chiefminister',z))
        if n: best.append((n,r))
    best.sort(key=lambda b:-b[0]); return best[0][1] if best and (len(best)==1 or best[0][0]>best[1][0]) else None
T=lambda s:[t for t in re.findall('[a-z]+',(s or '').lower()) if len(t)>2 and t not in STOP]
def seat(name,rows):
    g=[]
    for r in rows:
        a,b=T(name),T(r[3]); n=sum(max([difflib.SequenceMatcher(None,x,y).ratio() for y in b] or [0])>.84 for x in a)
        if a and b and n>=min(2,len(a),len(b)): g.append((n/max(len(a),len(b)),difflib.SequenceMatcher(None,''.join(sorted(nz(name))),''.join(sorted(nz(r[3])))).ratio(),r))
    g.sort(key=lambda q:(-q[0],-q[1])); return g[0][2] if g and (len(g)==1 or (g[0][0],g[0][1])>(g[1][0]+.0,g[1][1]+.04)) else None
nice=lambda n:re.sub(r'\s+',' ',re.sub(r'\b([A-Z])\.(?=\S)',r'\1. ',re.sub(r'^Adv\.?\s*','',n.title() if n.isupper() else n))).strip()
def chief(s):
    h,u=ST[s]; rows=J(f'{S}/public/data/m/{s}.json')['seats']; t=neva(h) if h else ''; l=leader(t) if t else None; p=curl(f'cm_{s}.html',u) if u else ''; w=[]
    if p:
        q=by_mla(p,rows,s=='kerala')
        if l:
            k,hit=near(p,l)
            hit=hit or nz(re.sub(r'\b(shri|dr|prof)\b\.?','',l[0],flags=re.I)) in nz(tx(p))
            if hit and not (q and not (set(T(q[3]))&set(T(l[0])))): r=seat(l[0],rows); return s,dict(n=nice(l[0]),p=r[4] if r else None,seat=r[0] if r else None,two=1,u=u),w
            if q and q[3]: w.append(f'{s}: legislature site says {l[0]}, {u} says {q[3]}'); return s,dict(n=nice(q[3]),p=q[4],seat=q[0],two=0,u=u,src='state'),w
            if k: w.append(f'{s}: {u} names a Chief Minister but not {l[0]}')
        elif q: return s,dict(n=nice(q[3]),p=q[4],seat=q[0],two=0,u=u,src='state'),w
    if l and not w: r=seat(l[0],rows); return s,dict(n=nice(l[0]),p=r[4] if r else None,seat=r[0] if r else None,two=0,u=f'https://{h}.neva.gov.in/',src='house'),w
    return s,None,w+[f'{s}: no Chief Minister could be read']
DI=J(H+'/districts.json'); AL={'allahabad':'prayagraj','faizabad':'ayodhya','gayaji':'gaya','badaun':'budaun','kadapa':'ysr','anantapur':'ananthapuramu','nellore':'sripottisriramulunellore','koshi':'','tirhut':'','eastchamparan':'purvichamparan','westchamparan':'pashchimchamparan','kaimur':'kaimurbhabua','lucknow':'lucknow'}
def districts(s,a):
    """districts this council seat names. It may cover more: only the ones it names are certain"""
    if a=='Mumbai': return [c for c,n in DI[s].items() if n.startswith('Mumbai')]
    o=[]
    for t in re.split(r',|&|-| and | And ',a.replace('Pilibhit Shah','Pilibhit, Shah')) if a else []:
        k=nz(t); k=AL.get(k,k)
        if not k: continue
        m=[c for c,n in DI[s].items() if nz(n)==k] or [c for c,n in DI[s].items() if difflib.SequenceMatcher(None,nz(n),k).ratio()>.82 or (len(k)>5 and k in nz(n))][:1]; o+=m
        if not m: UN.append((s,t.strip()))
    return sorted(set(o))
UN=[]; SN=J(H+'/seatnotes.json')
def council(s):
    h,a=CO[s]; o=[]
    for c in re.split(r'(?=<div class="col-md-6 mb-4 col-item)',neva(h,a))[1:]:
        g=lambda r:tx((re.search(r,c,re.S) or ['',''])[1]); kv={tx(x).rstrip(' :'):tx(y) for x,y in re.findall(r'<td[^>]*class="value-lable"[^>]*>(.*?)</td>\s*<td[^>]*>(.*?)</td>',c,re.S)}; k=kv.get('Constituency Name','')
        n=re.sub(r'^((Shri|Sri|Smt|Mrs|Mr|Dr|Prof|Km|Er|\(Dr\.\))\.?\s+)+','',g(r'<h3>(.*?)</h3>')).strip(); pt=g(r'<h6>(.*?)</h6>')
        k=re.sub(r'\s*-?NIL\b','',re.sub(r'\([^()]*(?:Pradesh|Bihar)[^()]*\)$','',k)).strip(' -.'); low=k.lower(); kind='MLAs' if re.search('elected by mla|legislative assembly',low) else 'Nominated' if 'nominated' in low else 'Graduates' if 'grad' in low else 'Teachers' if 'teach' in low else 'Local bodies'
        area='' if kind in('MLAs','Nominated') else re.sub(r'\s+',' ',re.sub(r'(?i)local ?(authorities|authroties|bodies)|graduates?|teachers?|\bL\.?B\b\.?|constituency|disivion|division| -[^-]*$|’|\'','',re.sub(r'\bVSP\b','VISAKHAPATNAM',k if s!='andhra-pradesh' else k.split('-',1)[-1])if s=='andhra-pradesh' else k.split(' -')[0])).strip(' -,.')
        if n and pt.lower()!='vacant': o.append(dict(n=n,p='IND' if nz(pt)=='independent' else PK.get(nz(pt),pt),of=kind,a=area.title() if area.isupper() else area,d=districts(s,area)))
    return s,o
XC=J(H+'/council.json'); AF=os.environ.get('OYE_MLC',H+'/../affidavits'); RD=J(AF+'/mlc_read.json') if os.path.exists(AF+'/mlc_read.json') else J(H+'/mlc_read.json') if os.path.exists(H+'/mlc_read.json') else {}; JB={j['k'] for j in J(H+'/mlc_jobs.json')}
HOLD=set(J(H+'/mlc_hold.json')) if os.path.exists(H+'/mlc_hold.json') else set()   # read by machine, found wrong by eye
WHY={'Nominated':'Nominated members do not have to file a sworn affidavit.'}
def records(s,L):
    """cases read from each member's own sworn paper (mlc.py), or the reason there are none"""
    K={'andhra-pradesh':'AP','bihar':'BR','uttar-pradesh':'UP','karnataka':'KA','maharashtra':'MH'}.get(s)
    for m in L:
        k=f"{K}|{m['n']}"; r=RD.get(k); [m.pop(x,None) for x in ('c','v','y','u','np')]; t=[x for x in (r or {}).get('tries',[]) if x.get('name') and 'name on the paper' not in str(x.get('why'))]
        if r and r.get('ok') and not k in HOLD: m.update(c=r['c'],u=r['u'],**({'v':r['v']} if r.get('v') else {}),**({'w':r['w']} if r.get('w') and r.get('v') else {}),**({'y':r['year']} if r.get('year') and 2017<=r['year']<=datetime.date.today().year else {}))
        elif r and t: m.update(np='The scan is not clear enough for us to read the case count safely.',u=t[-1]['u'])
        elif r: m['np']='We could not match a sworn paper to this member with certainty.'
        elif k in JB: m['np']='We have the sworn paper and are still reading it.'
        else: m['np']=WHY.get(m['of'],'No sworn paper for this member on the state’s Chief Electoral Officer site.')
    return L
if __name__=='__main__':
    old=J(OUT) if os.path.exists(OUT) else dict(st={}); warn=[]; st={}
    with Pool(6) as e:
        a=list(e.map(chief,ST)); b=dict(e.map(council,CO))
    for s,c,w in a:
        warn+=w; prev=old['st'].get(s,{}); d={}
        if c and prev.get('cm') and ST[s][1] and c.get('src')=='house':   # the second site did not answer: keep the confirmed name
            d['cm']=prev['cm']
            if prev['cm']['n']!=c['n']: warn.append(f"{s}: only the legislature site answered, and it says {c['n']}")
        elif c: d['cm']=c
        elif prev.get('cm'): d['cm']=prev['cm']   # a site that is down never blanks the page
        L=b.get(s)
        if s in XC: pass
        elif L and len(L)>=.8*len(prev.get('mlc',L)): d['mlc']=L
        elif prev.get('mlc'): d['mlc']=prev['mlc']; warn.append(f'{s}: council list could not be read ({len(L or [])})')
        if s in XC: d['mlc']=[dict(n=m['n'],p=m['p'],of=m['of'],a=m['a'],d=districts(s,m['a']) if m['a'] and 'arnataka' not in m['a'] else [],**({'b':m['b']} if m.get('b') else {})) for m in XC[s]['m']]
        if d.get('mlc'): d['mlc']=records(s,d['mlc'])
        d.update(SN.get(s,{}))
        if s in NOTE: d['note']=NOTE[s]
        st[s]=d
    n=dict(asof=datetime.date.today().isoformat(),st=st)
    if old['st'] and json.dumps(old['st'],sort_keys=True)==json.dumps(st,sort_keys=True): print('states: no change')
    else: json.dump(n,open(OUT,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':')); print('states: written')
    for s,d in st.items(): c=d.get('cm'); print(f"{s}: {c and (c['n'],c['p'],c['seat'],'two sites' if c['two'] else c.get('src'))} council {len(d.get('mlc',[]))}")
    if UN: print('council places with no district',sorted(set(UN)))
    for w in warn: print('CHECK',w)
