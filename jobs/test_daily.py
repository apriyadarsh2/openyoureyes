"""python3 jobs/test_daily.py [--site DIR]   Offline checks, including broken pages."""
import sys,os,json,shutil,tempfile,datetime
H=os.path.dirname(os.path.abspath(__file__)); src=sys.argv[sys.argv.index('--site')+1] if '--site' in sys.argv else H+'/../india-political-map'
T=tempfile.mkdtemp(); shutil.copytree(src+'/public/data/m',T+'/public/data/m'); shutil.copytree(src+'/public/data/filed',T+'/public/data/filed'); shutil.copy(src+'/public/data/lookup.json',T+'/public/data/'); os.makedirs(T+'/data'); shutil.copy(src+'/data/mlastates.json',T+'/data/')
os.makedirs(T+'/public/data/here'); os.environ.update(OYE_APPROVALS=T+'/approvals.json',OYE_EVIDENCE=T+'/evidence.jsonl',OYE_ELECTION=T+'/election.json')      # never the real decisions
sys.argv=['x','--site',T]; sys.path.insert(0,H); import daily as d,eci
ok=lambda n,c:(print('ok  ' if c else 'FAIL',n),BAD.append(n) if not c else None); BAD=[]
read=lambda p:json.load(open(T+'/public/data/'+p)); reset=lambda:(d.act.clear(),d.info.clear(),d.err.clear())
# names
ok('same person, extra words',d.strong('Dr. Baljit Kaur','Baljit Kaur')); ok('shared surname is not a match',not d.strong('Virendra Singh Rana','Rakesh Singh Rana')); ok('shared surname is not a match (2)',not d.strong('Dilip Singh Rawat','Kuldeep Singh Rawat')); ok('common words alone never match',not d.strong('Singh Kumar','Kumar Singh'))
# members: the official lists, faked here
import subprocess
SRC=os.environ.get('OYE_SRC') or next(p for p in (H+'/../sources/official',H+'/../pipeline/sources/official') if os.path.isdir(p)); SRC=SRC.rstrip('/'); W=T+'/src/official'; os.makedirs(W); [shutil.copy(SRC+'/'+f,W) for f in ('ls.json','rs_sitting.json','telangana_mlc.html','telangana_ac.geojson')]; shutil.copy(SRC+'/../datameet_pc_2019.geojson',T+'/src/')
os.environ['OYE_SRC']=W; [shutil.copy(src+'/data/'+f,T+'/data/') for f in ('constituencies.json','people.json','mpcases.json','rajyasabha.json','accused.json')]
subprocess.run([sys.executable,H+'/build_here.py','--site',T,'--src',W],check=True,capture_output=True); LS=json.load(open(W+'/ls.json')); RS=open(W+'/rs_sitting.json').read(); TL=open(W+'/telangana_mlc.html',errors='ignore').read(); G0=d.get
def mem(ls):
    reset(); d.get=lambda u:json.dumps(ls) if 'api_ls' in u else RS if 'api_rs' in u else TL
    d.run('Members',d.members)
import copy
ok('a conviction counts even if we do not hold its list of cases',next(v for v in read('here/national.json')['mp'].values() if v['seat']=='Attingal').get('v',3)==3)
mem(LS); ok('same members, nothing to publish',not d.act and not d.err); before=read('here/national.json')
L=copy.deepcopy(LS); m=next(x for x in L['membersDtoList'] if x['constName']=='Malkajgiri' and x['status']=='Sitting'); g=copy.deepcopy(m); g['status']='Resigned'; m.update(firstName='Zedaa',lastName='Quorbb',mpFirstLastName='Zedaa Quorbb'); L['membersDtoList'].append(g)
mem(L); x=next(v for v in read('here/national.json')['mp'].values() if v['seat']=='Malkajgiri'); ok('a new MP is noticed',len(d.act)==1 and 'Quorbb' in d.act[0]); ok('a new MP never inherits the old MP’s cases or wealth',x['n']=='Zedaa Quorbb' and not {'c','s','t','id','off'}&set(x))
L=copy.deepcopy(LS); m=next(x for x in L['membersDtoList'] if x['constName']=='Malkajgiri' and x['status']=='Sitting'); g=copy.deepcopy(m); g['status']='Died'; m.update(firstName='Zedaa',lastName='Rajender',mpFirstLastName='Zedaa Eatala Rajender'); L['membersDtoList'].append(g)
mem(L); x=next(v for v in read('here/national.json')['mp'].values() if v['seat']=='Malkajgiri'); ok('a relative with a similar name does not inherit the record',not {'c','s','t','id'}&set(x))
mem(LS); b4=read('here/national.json'); mem({'membersDtoList':LS['membersDtoList'][:100]}); ok('a short list is refused',d.err and read('here/national.json')==b4)
L=copy.deepcopy(LS); [x.update(mpFirstLastName='Zed Quor',firstName='Zed',lastName='Quor') for x in L['membersDtoList'][:200]]; mem(L); ok('200 changes at once are refused',d.err and read('here/national.json')==b4)
# affidavits: the model is faked, the rule is real
import affidavit as V
V.render=lambda pdf,d_,dpi,a=None,b=None:{i:f'{dpi}-{i}' for i in range(1,7)}
def aff(r1,r2,n):
    V.ask=lambda im,q,k=0:({'cases':im[0].endswith('-2'),'abstract':im[0].endswith('-5')} if q is V.KIND else r1 if q is V.Q1 else r2 if q is V.Q2 else {'cases':[{'fir':f'FIR {i}/2020','sections':'147'} for i in range(n)]}); return V.read('x')
g=dict(pending_text=3,convicted_text=0,movable=[100],immovable=[50])
ok('two equal reads that match the list are accepted',aff(g,g,3)['ok'] and aff(g,g,3)['assets']==150); ok('two reads that differ are refused',not aff(g,g|{'pending_text':'8'},3)['ok']); ok('a total that does not match the list is refused',not aff(g,g,2)['ok']); ok('an unreadable figure is refused',not aff(g|{'pending_text':None},g|{'pending_text':None},3)['ok']); ok('no summary page, no figures',(lambda:(setattr(V,'ask',lambda *a:{}),not V.read('x')['ok'])[1])()); ok('assets are left out when the reads differ',aff(g,g|{'movable':[10]},3)['assets'] is None)
# filings
class PC:
    def __init__(s,rows,total,el): s.r,s.t,s.e=rows,total,el; s.links={}
    def home(s): return s
    def elections(s): return s.e
    def all(s,k,c,n): return s.r,s.t
def file(rows,total,el={'40-AC-GENERAL-3-70':'General Election JAN-MAR-2027'}): reset(); d.state['elections']=['1']; d.eci.Portal=lambda:PC(rows,total,el); d.filings()
R=[('DHURI','BHAGWANT MANN','Aam Aadmi Party','Accepted','Punjab'),('JALANDHAR CANTT','A B C','Independent','Applied','Punjab')]
file(R,3); ok('an incomplete read is not saved',d.err and not read('filed/punjab.json')['rows'])
file(R,2); q=read('filed/punjab.json')['rows']; ok('filings are saved by seat',q.get('dhuri')==[['Bhagwant Mann','AAP','Accepted']] and len(q)==2); ok('a new election is announced',any('New election' in a for a in d.act))
file(R,2,{'1':'x'}); ok('no 2027 election, no action',not d.act)
file(R+[('ATLANTIS','X Y Z','Independent','Applied','Punjab')],3); ok('an unknown seat in a filing is reported',any('ATLANTIS' in e for e in d.err))
p_=T+'/public/data/here/telangana.json'
if os.path.exists(p_):
    z=json.load(open(p_)); z['asof']=z['asof'][:8]+'01'; json.dump(z,open(p_,'w'),ensure_ascii=False,separators=(',',':')); b4=open(p_).read(); mem(LS); ok('a new date alone changes no file',open(p_).read()==b4 or datetime.date.today().isoformat()[:7]!=z['asof'][:7])
else: ok('telangana file is where the test expects it',False)
# Chief Ministers
import states as Z
Z.S=T if os.path.isdir(T+'/public/data/m') else src
def cmp_(house,second,s='karnataka'):
    Z.curl=lambda f,*a:(second if f.startswith('cm_') else house); return Z.chief(s)
N=lambda n:'<a href="/Member/Details/1"><p>Hon\'ble Chief Minister</p><img alt="%s"><h4>%s</h4></a>'%(n,n); W=lambda n:'<p>Chief Minister Shri %s today</p>'%n
_,c,w=cmp_(N('Siddaramaiah'),W('D. K. Shivakumar')); ok('an out of date legislature site loses to the Chief Minister’s own',c['n'].replace('.','').replace(' ','')=='DKShivakumar' and w)
_,c,w=cmp_(N('D K Shivakumar'),W('D. K. Shivakumar')); ok('two sites that agree are marked so',c['two']==1 and c['seat']=='kanakapura')
_,c,w=cmp_(N('Conrad K. Sangma'),'<p>Chief Minister Shri Conrad K. Sangma, Deputy Chief Minister Shri Prestone Tynsong</p>','meghalaya'); ok('a deputy is never taken for the Chief Minister','Conrad' in c['n'] and c['two']==1)
_,c,w=cmp_(N('Zed Quorbb'),W('Somebody Else')); ok('an unknown name that a second site contradicts is not published',c is None)
_,c,w=cmp_('',''); ok('no site, no name',c is None)
# council records: machine readings
Z.RD={'BR|A Good':dict(ok=True,c=2,v=0,year=2022,u='https://x/a.pdf',tries=[]),'BR|B Bad':dict(ok=False,tries=[dict(u='https://x/b.pdf',name='B Bad',why=['the two reads of pending cases differ: 1 and 0'])]),'BR|C Other':dict(ok=False,tries=[dict(u='https://x/c.pdf',name='D Else',why=['the name on the paper is D Else'])])}; Z.JB={'BR|E Wait'}; Z.HOLD=set()
q={m['n']:m for m in Z.records('bihar',[dict(n=n,of='MLAs') for n in ('A Good','B Bad','C Other','E Wait','F None')]+[dict(n='G Nom',of='Nominated')])}
ok('an accepted paper gives cases',q['A Good']['c']==2 and q['A Good']['u']); ok('an unclear paper gives no number',not 'c' in q['B Bad'] and q['B Bad']['u']); ok('a paper in another name is never linked',not {'c','u'}&set(q['C Other'])); ok('an unread paper says so','still reading' in q['E Wait']['np']); ok('nominated members are explained','Nominated' in q['G Nom']['np'])
import guard as GU
def held(**m):
    o=json.load(open(src+'/public/data/here/states.json')); o['st']['bihar']['mlc'][0]={'n':'X','p':'','of':'MLAs','a':'','d':[],**m}
    try: GU.shape('/here/states.json',o); return False
    except AssertionError: return True
ok('the guard accepts a count with its paper',not held(c=2,u='https://x/a.pdf')); ok('the guard stops a count without a paper',held(c=2) and held(c=2,u='')); ok('the guard stops a member with neither',held()); ok('the guard stops wealth',held(c=1,u='https://x',t=5))
def stops(f,*a):
    try: f(*a); return False
    except (AssertionError,ValueError): return True
fr=lambda x:{'rows':{'s':[['N','P','Accepted']+([x] if x else [])]}}; day_=datetime.date.today().isoformat(); nt=lambda **k:{'p':{'mp|x':[dict(e='acquitted',d='2026-12-10',src=[['a.in','https://a.in'],['b.in','https://b.in']],on=day_)|k]}}
ok('the guard stops a new count without a news check',stops(GU.fresh,'/filed/x',fr({'c':1,'v':0}),fr(None)) and not stops(GU.fresh,'/filed/x',fr({'c':1,'v':0,'nc':day_,'ok':day_}),fr(None)) and not stops(GU.fresh,'/filed/x',fr({'c':1,'v':0}),fr({'c':1,'v':0})))
ok('the guard stops a changed count without a news check',stops(GU.fresh,'/filed/x',fr({'c':2,'v':0}),fr({'c':1,'v':0})))
ok('the guard stops a reported conviction no person approved',stops(GU.shape,'/here/news',nt(e='convicted')) and not stops(GU.shape,'/here/news',nt(e='convicted',by='person'))); ok('the guard stops a result from one newsroom',stops(GU.shape,'/here/news',nt(src=[['a.in','https://a.in']])) and not stops(GU.shape,'/here/news',nt())); ok('the guard stops a date in the future',stops(GU.shape,'/here/news',nt(d='2099-01-01')))
# the job may never touch cases, convictions or money
# affidavits of people who filed
d.OUT=T+'/out'; d.eci.Portal=type('A',(),{'affidavit':lambda s,u,p:True}); d.LINK.clear(); d.LINK[('punjab','dhuri','Bhagwant Mann','AAP')]='u'; reset()
file(R,2); d.LINK[('punjab','dhuri','Bhagwant Mann','AAP')]='u'; d.eci.Portal=type('A',(),{'affidavit':lambda s,u,p:True})
ASK=d.approve.ask; d.approve.ask=lambda *a:datetime.date.today().isoformat()      # approved, until the approval tests below
NW=[('clear',[])]; d.news.check=lambda p:NW[0]; day=datetime.date.today().isoformat()       # the search and the model are faked: each case below says what the news holds
d.affidavit.read=lambda p,**k:dict(ok=False,name='Bhagwant Mann'); reset(); d.sworn(); ok('an unclear affidavit adds nothing',len(read('filed/punjab.json')['rows']['dhuri'][0])==3)
d.affidavit.read=lambda p,**k:dict(ok=True,name='Some Body Else',cases=9,convicted=0,assets=1); reset(); d.sworn(); ok('an affidavit in another name adds nothing',len(read('filed/punjab.json')['rows']['dhuri'][0])==3)
d.state['tried']={}; d.affidavit.read=lambda p,**k:dict(ok=True,name='Bhagwant Mann',cases=2,convicted=0,assets=5); reset(); d.sworn(); ok('a clear affidavit is saved, and never its wealth',read('filed/punjab.json')['rows']['dhuri'][0][3]=={'c':2,'v':0,'nc':day,'ok':day})
file(R,2); ok('figures already read are kept the next day',read('filed/punjab.json')['rows']['dhuri'][0][3]=={'c':2,'v':0,'nc':day,'ok':day})
# the news check
import news as N
row=lambda:read('filed/punjab.json')['rows']['dhuri'][0]; note=dict(e='acquitted',d=day,src=[['a.in','https://a.in/1'],['b.in','https://b.in/1']],on=day); KEY='f|punjab|dhuri|Bhagwant Mann|AAP'
def again_(*res):
    """a new affidavit with two cases, and what the news check says on each day"""
    json.dump({'asof':'','rows':{}},open(T+'/public/data/filed/punjab.json','w')); [d.state.pop(k,None) for k in ('tried','held','news')]; o=[]; n=[0]
    def rd(p,**k): n[0]+=1; return dict(ok=True,name='Bhagwant Mann',cases=2,convicted=0)
    d.affidavit.read=rd
    for x in res:
        file(R,2); d.LINK[('punjab','dhuri','Bhagwant Mann','AAP')]='u'; d.eci.Portal=type('A',(),{'affidavit':lambda s,u,p:True}); reset(); d.DOWN.clear(); NW[0]=x; d.news.check=(lambda p:NW[0]) if x!='down' else (lambda p:(_ for _ in ()).throw(N.Wait('no answer'))); d.sworn(); o.append((len(row())>3,list(d.act),list(d.err)))
    return o,n[0]
ask=('ask',dict(id='abc123',why='a reported conviction',quote='q',drop=False,e='convicted',d=day,src=[['a.in','https://a.in/1']],on=day))
o,n=again_(('clear',[])); ok('no news: the count goes live with the day of the check',o[0][0] and row()[3]['nc']==day)
o,n=again_('down',('clear',[])); ok('search or model down: the count waits and the owner is told',not o[0][0] and o[0][2]); ok('it goes live the next day, without reading the paper again',o[1][0] and n==1)
o,n=again_(ask,ask,('clear',[])); ok('a reported conviction holds the count and asks once',not o[0][0] and any('decision' in a for a in o[0][1]) and not any('decision' in a for a in o[1][1])); ok('after the decision it goes live',o[2][0] and n==1)
o,n=again_(('note',[note])); ok('an acquittal goes beside the count, which stays as sworn',o[0][0] and row()[3]['c']==2 and read('here/news.json')['p'][KEY]==[note])
d.tell(KEY,[note|{'d':(datetime.date.today()-datetime.timedelta(days=1)).isoformat()}]); d.news.check=lambda p:('ask',ask_|{'notes':[note|{'d':'2025-01-09'}]}); ask_=dict(id='zz1',why='only one newsroom could be confirmed',quote='q',drop=False,e='acquitted',d=day,src=[['a.in','https://a.in/1']],on=day); d.DOWN.clear(); wh=N.person(KEY,'Bhagwant Mann','Dhuri','Punjab',sworn='2024-06-01'); d.cleared(wh); n0=len(read('here/news.json')['p'][KEY]); d.cleared(wh,True); ok('for a count already live, the agreed result is shown while the doubtful one waits',n0==1 and len(read('here/news.json')['p'][KEY])==2); json.dump({'asof':day,'p':{KEY:[note]}},open(T+'/public/data/here/news.json','w'))
ok('the same result a day apart is not listed twice',len(read('here/news.json')['p'][KEY])==1)
P=N.person('k','Rajesh Ranjan Alias Pappu Yadav','Purnia','Bihar',sworn='2024-06-01'); F=lambda u,**k:dict(e='acquitted',d='2026-12-10',sure=True,u=u,x=u*9,q='q')|k; G=lambda *f,say={}:N.decide(P,list(f),say)
A,B=F('https://www.x.in/1',x='one two three four five six seven eight nine ten'),F('https://y.in/1',x='totally other words are used in this second report by them')
ok('two newsrooms, one result: a note',G(A,B)[0]=='note' and len(G(A,B)[1])==1 and len(G(A,B)[1][0]['src'])==2); ok('one newsroom is not enough',G(A)[0]=='ask' and G(A,F('https://hindi.x.in/2',x='different text on another page of theirs entirely here'))[0]=='ask'); ok('the same agency text twice is one report',G(A,B|{'x':A['x']})[0]=='ask')
ok('an unsure reading never becomes a note',G(A,B|{'sure':False})[0]=='ask'); ok('a conviction always goes to a person',G(A|{'e':'convicted'},B|{'e':'convicted'})[0]=='ask'); ok('a result from before the affidavit is not called new',G(A|{'d':'2024-05-01'},B|{'d':'2024-05-01'})[0]=='ask')
ok('two acquittals a week apart stay two',len(G(A,B,A|{'d':'2026-12-18'},B|{'d':'2026-12-18'})[1])==2); i=G(A)[1]['id']; ok('a person’s decision is followed',G(A,say={i:'count'})[0]=='clear' and G(A,say={i:'note'})[1][0]['by']=='person' and G(A,say={i:'drop'})[1]['drop'])
ok('names match across Hindi and English',N.named('धनबाद सांसद ढुल्लू महतो बरी','Dulu Mahato') and N.named('सांसद पप्पू यादव को राहत','Rajesh Ranjan Alias Pappu Yadav') and N.named('Dhullu Mahto acquitted','Dulu Mahato')); ok('another person’s name does not match',not N.named('Virendra Singh Rana acquitted','Rakesh Singh Rana') and not N.named('आनंद मोहन बरी','Rajesh Ranjan Alias Pappu Yadav'))
ok('the seat must stand near the name',N.placed('Purnia MP Pappu Yadav was acquitted','Pappu Yadav','Purnia') and not N.placed('Pappu Yadav of Ghaziabad was acquitted '+'word '*80+'Purnia','Pappu Yadav','Purnia'))
rep=dict(text='A court in Patna on Thursday acquitted Purnia MP Pappu Yadav in a 1995 case for lack of evidence.',d='2026-12-10',u='https://x.in/1'); yes_=dict(same_person=True,event='acquitted',date='2026-12-10',quote='A court in Patna on Thursday acquitted Purnia MP Pappu Yadav in a 1995 case'); ask0=N.V.ask
def jd(*z): z=list(z); N.V.ask=lambda im,q,n=0:z.pop(0); return N.judge(rep,P)
ok('two equal readings with a copied sentence are sure',jd(yes_,yes_)['sure']); ok('a sentence the report does not contain is not',not jd(yes_,yes_|{'quote':'The court found him guilty on every count today'})['sure']); ok('readings that differ are not',not jd(yes_,yes_|{'event':'convicted'})['sure'] and not jd(yes_,yes_|{'event':'none'})['sure']); ok('bail or a hearing is nothing',jd(yes_|{'event':'none'},yes_|{'event':'none'}) is None)
def dead(*z):
    try: jd(*z); return False
    except N.Wait: return True
ok('a model that answers nothing means wait, not clear',dead({},{})); N.V.ask=ask0
def empty():
    e,N.ENGINES=N.ENGINES,[lambda q:[]]; N._C.clear()
    try: N.awake(); return False
    except N.Wait: return True
    finally: N.ENGINES=e
ok('a search that finds nothing at all means wait, not clear',empty())
arr=dict(text='The High Court on Monday stayed the arrest of Purnia MP Pappu Yadav in three police cases until the next hearing.',d='2026-08-03',u='https://x.in/1'); st=dict(same_person=True,event='stayed',date='2026-08-03',quote=arr['text'])
def jt(t,*z): z=list(z); N.V.ask=lambda im,q,n=0:z.pop(0); return N.judge(t,P)
ok('a stay on an arrest is not a paused conviction',jt(arr,st,st) is None and jt(arr,st,dict(st,event='none')) is None)
con=dict(arr,text='The High Court on Monday stayed the conviction of Purnia MP Pappu Yadav in the 1995 case until the appeal is heard.'); ok('a stay on a conviction still counts',jt(con,st|{'quote':con['text']},st|{'quote':con['text']})['e']=='stayed')
r_=G(A,B,F('https://z.in/1',e='acquitted',d='2025-05-05')); ok('a doubtful result does not hide one that two newsrooms agree on',r_[0]=='ask' and [n['d'] for n in r_[1]['notes']]==['2026-12-10'])
DM=N.person('mp|x','Dulu Mahato','Dhanbad','Jharkhand',sworn='2024-06-01'); hit=dict(t='धनबाद सांसद ढुल्लू महतो रंगदारी केस में बरी',s='',u='https://a.in/1',d='2026-12-17'); hit2=dict(hit,u='https://b.in/2'); asked=[]
def paper(q): asked.append(q); return [hit] if q.startswith('धनबाद सांसद') else [hit2] if q=='ढुल्लू महतो बरी' else [dict(t='Supreme Court',s='',u='https://s.in',d='')] if q=='Supreme Court' else []
e_,N.ENGINES=N.ENGINES,[paper]; N._C.clear(); N.V.ask=lambda im,q,n=0:dict(names=['दुलु महतो'],seat='धनबाद'); ok('a wrong spelling from the model does not hide a result',{r['u'] for r in N.reports(DM)}=={'https://a.in/1','https://b.in/2'} and 'ढुल्लू महतो बरी' in asked)
N.V.ask=lambda im,q,n=0:dict(names=['राहुल गांधी',7,None],seat='मुंबई'); ok('a wrong name or seat from the model is not searched for',N.hindi(DM,'Dulu Mahato')==([],'')); N.V.ask=lambda im,q,n=0:dict(names='x'); ok('a broken answer does no harm',N.hindi(DM,'Dulu Mahato')==([],'')); N.ENGINES=e_; N._C.clear(); N.V.ask=ask0
# council members: new counts only
old_={'st':{'bihar':{'mlc':[dict(n='A Old',c=1,u='u'),dict(n='B New',np='x')]}}}; new_={'st':{'bihar':{'mlc':[dict(n='A Old',c=1,u='u'),dict(n='B New',c=3,u='u')]}}}; d.DOWN.clear(); d.news.check=lambda p:ask; d.councils(old_,new_); m1,m2=new_['st']['bihar']['mlc']
ok('a council count already live stays',m1['c']==1); ok('a new council count is held when the news needs a person','c' not in m2 and 'still checking' in m2['np'])
a=json.load(open(src+'/public/data/m/punjab.json'))['seats']; ok('MLA records are untouched',a==read('m/punjab.json')['seats'])
import importlib; E=importlib.reload(eci)
class Q(E.Portal):
    def get(s,u,data=None): return s.page
def raises(page):
    q=Q(); q.page=page
    try: q.home(); return False
    except RuntimeError: return True
ok('a changed portal page is an error, not silence',raises('<html>under maintenance</html>'))
good='<input name="_token" value="t"><select id="electionType"><option value="40-AC-GENERAL-3-70">Assembly 2027</option></select>'
ok('a normal portal page is read',not raises(good) and (lambda q:(setattr(q,'page',good),q.home().elections())[1])(Q())=={'40-AC-GENERAL-3-70':'Assembly 2027'})
import mlc as M2
ok('only unfinished papers are read again',M2.again({'ok':False,'tries':[{'why':['the two reads of pending cases differ: 1 and 2']}]}) and not M2.again({'ok':False,'tries':[{'s':1,'why':['the two reads of pending cases differ: 1 and 2']}]}) and M2.again({'ok':False,'tries':[{'why':'RuntimeError waiting: the GX10 stayed too hot'}]}) and not M2.again({'ok':True,'tries':[]}) and not M2.again({'ok':False,'tries':[{'why':['the name on the paper is X']}]}))
import affidavit as AV
AV=importlib.reload(AV)
ok('no outside service is used to read papers',not os.path.exists(d.H+'/second.py') and not any('api.groq' in open(d.H+'/'+f,encoding='utf8').read() for f in os.listdir(d.H) if f.endswith('.py') and f!='test_daily.py'))
def paper(first,second,q3):
    n=[0]
    def ask(im,q,k=500):
        if q is AV.KIND: n[0]+=1; return {'cases':True} if n[0]==1 and q3 is not None else {'abstract':n[0]==2}
        return dict(first) if q is AV.Q1 else dict(second) if q is AV.Q2 else (q3 or {})
    AV.ask=ask; AV.render=lambda p,d,dpi,a=None,b=None:{i:str(i) for i in range(a or 1,(b or 2)+1)}
    return AV.read('x',workers=1)
z={'pending_text':'NIL','convicted_text':'शून्य'}; y={'pending_text':'2','convicted_text':'NIL'}
ok('zero needs a page that declares none',not paper(z,z,None)['ok'] and paper(z,z,{'none_declared':True,'cases':[]})['ok'])
ok('a count needs a list of the same length',paper(y,y,{'cases':[{'fir':'1/20'},{'fir':'2/20'}]})['ok'] and not paper(y,y,{'cases':[{'fir':'1/20'}]})['ok'])
ok('words on the paper become the right number',[AV.said(x) for x in ('NIL','एक','1 (One)','4(Four)','Four Cases.','01','शून्य','कोई नहीं','लागू नहीं','3','-','Not Applicable','०','३')]==[0,1,1,4,4,1,0,0,0,3,0,0,0,3])
ok('words not understood are never taken as zero',[AV.said(x) for x in (None,'','see annexure','3 (Four)','12770','शपथ',True)]==[None]*7)
q={'none_declared':True,'cases':[]}
# a person approves every new count above zero
A_=d.approve; A_.ask=ASK; EV=lambda:[json.loads(l) for l in open(A_.LOG,encoding='utf8')] if os.path.exists(A_.LOG) else []; WP=N.person('f|punjab|dhuri|Z Y|AAP','Z Y','Dhuri','Punjab',sworn='2024-06-01'); d.news.check=lambda p:('clear',[]); d.DOWN.clear(); d.state.pop('approve',None); d.state['news']={}
z_=dict(c=0,v=0); ok('a zero goes live without a person',d.cleared(WP,fig=z_) and 'ok' not in z_)
q_=dict(c=2,v=0); ok('a new count above zero waits for a person',d.cleared(WP,fig=q_,paper='https://p/1') is False and d.state['approve'][WP['key']]['paper']=='https://p/1'); ok('a conviction with no pending case waits too',d.cleared(WP,fig=dict(c=0,v=1)) is False); d.cleared(WP,fig=dict(c=2,v=0),paper='https://p/1')
json.dump(d.state,open(T+'/ap.json','w')); acli=lambda *a,say='':subprocess.run([sys.executable,d.H+'/approve.py',*a],capture_output=True,text=True,input=say,env=dict(os.environ,OYE_STATE=T+'/ap.json')); I_=d.state['approve'][WP['key']]['id']
ok('the list names the person, the count and the paper',all(w in acli('list').stdout for w in (I_,'Z Y','2 cases','https://p/1'))); r_=acli('yes','nope'); ok('a wrong approval ID is refused and saves nothing',r_.returncode!=0 and not A_.said()['ids'])
ok('one wrong ID stops the whole command',acli('yes',I_,'nope').returncode!=0 and not A_.said()['ids']); ok('a right ID is saved',acli('yes',I_).returncode==0 and A_.said()['ids'][I_]['d']=='yes' and 'Nothing is waiting' in acli('list').stdout)
q_=dict(c=2,v=0); ok('after approval the count goes live, with the day',d.cleared(WP,fig=q_) and q_['ok']==day); ok('approval holds for that exact count only',d.cleared(WP,fig=dict(c=3,v=0)) is False and d.cleared(WP,fig=dict(c=2,v=1)) is False); ok('and for that paper only: the same count on another paper waits again',d.cleared(WP,fig=dict(c=2,v=0),ver='another paper') is False and A_.ident('k',2,0)==A_.ident('k',2,0,'')!=A_.ident('k',2,0,'a')!=A_.ident('k',2,0,'b')); d.state['approve'].pop(WP['key'],None)
I3=A_.ident(WP['key'],3,0); d.cleared(WP,fig=dict(c=3,v=0)); json.dump(d.state,open(T+'/ap.json','w')); acli('no',I3); ok('a refused count stays off the site',d.cleared(WP,fig=dict(c=3,v=0)) is False and WP['key'] not in [k for k,x in d.state['approve'].items() if x['id']==I3 and x['id'] not in A_.said()['ids']])
note_=dict(e='acquitted',d=day,src=[['a.in','https://a.in/1'],['b.in','https://b.in/1']],on=day); W2=N.person('f|punjab|dhuri|Q R|INC','Q R','Dhuri','Punjab',sworn='2024-06-01'); d.news.check=lambda p:('note',[note_]); d.cleared(W2,fig=dict(c=1,v=0)); ok('no court result is shown for a count nobody has approved',W2['key'] not in (json.load(open(d.NEWS))['p'] if os.path.exists(d.NEWS) else {}))
d.state['approve']={k:dict(id=f'id{k}',n=k,seat='S',st=s,c=1,v=v,was=None,paper='u',since=day,seen=day) for k,s,v in (('p1','Punjab',0),('p2','Punjab',1),('g1','Goa',0))}; json.dump(d.state,open(T+'/ap.json','w')); acli('yes-all','punjab'); ok('going through a state approves nothing without an answer','idp1' not in A_.said()['ids']); acli('yes-all','punjab',say='y\n'); D_=A_.said()['ids']; ok('going through a state leaves out convictions and other states','idp1' in D_ and 'idp2' not in D_ and 'idg1' not in D_)
d.act.clear(); d.approvals(); ok('Telegram gets one line with the number, not the names',any('2 new case counts, 1 with a conviction' in a for a in d.act) and not any('p2' in a for a in d.act)); d.state['approve']['g1']['seen']='2020-01-01'; A_.tidy(d.state); ok('a paper that was withdrawn leaves the list','g1' not in d.state['approve'])
ok('every step is on record',{'waiting','approved','refused','published'}<={e['what'] for e in EV()} and all(e['at'] for e in EV()) and any(e['what']=='published' and e['c']==2 and e['approved']==day for e in EV()))
ok('the guard stops a new count that no person approved',stops(GU.fresh,'/filed/x',fr({'c':1,'v':0,'nc':day_}),fr(None)) and not stops(GU.fresh,'/filed/x',fr({'c':0,'v':0,'nc':day_}),fr(None)) and stops(GU.fresh,'/filed/x',fr({'c':0,'v':1,'nc':day_}),fr(None)))
cl=lambda **m:{'st':{'bihar':{'mlc':[dict(n='X',**m)]}}}; ok('the same for council members',stops(GU.fresh,'/here/states.json',cl(c=1,nc=day_),cl(np='x')) and not stops(GU.fresh,'/here/states.json',cl(c=1,nc=day_,ok=day_),cl(np='x')) and not stops(GU.fresh,'/here/states.json',cl(c=1),cl(c=1)))
ok('a paused or cancelled conviction goes to a person, even with two newsrooms',G(A|{'e':'stayed'},B|{'e':'stayed'})[0]=='ask' and G(A|{'e':'set_aside'},B|{'e':'set_aside'})[0]=='ask' and stops(GU.shape,'/here/news',nt(e='set_aside')) and not stops(GU.shape,'/here/news',nt(e='set_aside',by='person')))
d.news.check=lambda p:('clear',[]); new_={'st':{'bihar':{'mlc':[dict(n='B New',c=3,u='https://p/9')]}}}; old_={'st':{'bihar':{'mlc':[dict(n='B New',np='x')]}}}; d.councils(old_,new_); m2=new_['st']['bihar']['mlc'][0]; ok('a council count waits, and the site does not hint at what it is','c' not in m2 and m2['np']=='We have read the sworn paper and are still checking it.')
# one person, two constituencies
import twice as TW
FL=lambda **k:{st.replace('_','-'):{seat:[list(r) for r in L] for seat,L in v.items()} for st,v in k.items()}
F2=FL(punjab={'dhuri':[('Dr. Bhagwant Mann','AAP','Accepted')],'sangrur':[('BHAGWANT MANN','AAP','Applied')]},goa={'panaji':[('Ravi Naik','INC','Accepted')]},uttar_pradesh={'karhal':[('Ravi Naik','INC','Accepted')]})
ok('one person in two seats is found, titles and capitals aside',len(TW.pairs(F2))==2 and {i for _,i,_ in TW.pairs(F2)[('bhagwant mann','AAP')]}=={'dhuri','sangrur'}); ok('even across two states',{s for s,_,_ in TW.pairs(F2)[('naik ravi','INC')]}=={'goa','uttar-pradesh'})
ok('the same name in another party, or with no party, is not paired',not TW.groups(FL(punjab={'a':[('Ravi Naik','INC','Applied')],'b':[('Ravi Naik','AAP','Applied')],'c':[('Ram Lal','IND','Applied')],'d':[('Ram Lal','IND','Applied')]}))); ok('a rejected paper, or two papers for one seat, is not a second seat',not TW.groups(FL(punjab={'a':[('Ravi Naik','INC','Applied'),('Ravi Naik','INC','Accepted')],'b':[('Ravi Naik','INC','Rejected')]})))
F3=FL(punjab={i:[('Ravi Naik','INC','Applied')] for i in 'abc'}); ok('three seats are never taken as one person',not TW.pairs(F3) and len(TW.many(F3))==1 and TW.other(F3,'punjab','a','Ravi Naik','INC') is None)
F2['punjab']['dhuri'][0].append({'c':3,'v':0}); cz=lambda c,held={}:TW.clash(F2,held,'punjab','sangrur','BHAGWANT MANN','AAP',dict(c=c,v=0)); ok('two papers that differ are noticed, and two that agree are not',cz(0)[1]=='dhuri' and cz(3) is None); F2['punjab']['dhuri'][0].pop(); ok('also when the other count is still waiting',cz(0,{'punjab|dhuri|Dr. Bhagwant Mann|AAP':{'c':3,'v':0}})[2]['c']==3 and cz(0) is None)
for x in ('approve','held','tried','news','twice'): d.state.pop(x,None)
json.dump({'asof':'','rows':{}},open(T+'/public/data/filed/punjab.json','w')); R2=[('DHURI','BHAGWANT MANN','Aam Aadmi Party','Accepted','Punjab'),('AMARGARH','BHAGWANT MANN','Aam Aadmi Party','Accepted','Punjab')]; d.DOWN.clear(); d.news.check=lambda p:('clear',[]); file(R2,2); ok('the owner is told once that someone filed for two seats',sum('Filed for two seats' in a for a in d.act)==1 and (file(R2,2),not any('two seats' in a for a in d.act))[1])
RD_=iter([dict(ok=True,name='Bhagwant Mann',cases=4,convicted=0),dict(ok=True,name='Bhagwant Mann',cases=0,convicted=0)]); d.affidavit.read=lambda p,**k:next(RD_); d.LINK.clear(); d.LINK.update({('punjab',i,'Bhagwant Mann','AAP'):'u' for i in ('amargarh','dhuri')}); d.eci.Portal=type('A',(),{'affidavit':lambda s,u,p:True}); d.sworn(); W_=d.state['approve']; ok('a zero waits for a person when the other paper shows cases',len(W_)==2 and any(x['c']==0 and 'says 4 cases' in x['note'] for x in W_.values()) and all(len(x[0])==3 for x in read('filed/punjab.json')['rows'].values()))
json.dump(d.state,open(T+'/ap.json','w')); ok('the list says why to look, and a bulk approval leaves it out','LOOK: the paper for' in acli('list').stdout and 'still wait' in acli('yes-all','punjab',say='y\ny\n').stdout and sum(x['id'] in A_.said()['ids'] for x in W_.values())==1)
for x in ('approve','held','tried','twice'): d.state.pop(x,None)
json.dump({'asof':'','rows':{}},open(T+'/public/data/filed/punjab.json','w')); d.LINK.clear()
# the dates on the report cards
d.state['news']={'seen':{'mp|a':'2026-12-01','mla|x':'2026-12-01'}}; d.dates(); C1=json.load(open(T+'/public/data/here/checked.json')); acli('reviewed','mp|a'); d.dates(); C2=json.load(open(T+'/public/data/here/checked.json')); ok('report cards get the day of the news check and of a review',C1['p']=={'mp|a':{'news':'2026-12-01'}} and C2['p']['mp|a']['person']==day); d.state['news']['seen']['mp|a']='2026-12-02'; d.dates(); ok('a new date alone is published weekly, not daily',json.load(open(T+'/public/data/here/checked.json'))==C2); ok('a bad review key is refused',acli('reviewed','rahul').returncode!=0)
ok('the guard reads the dates file',not stops(GU.shape,'/here/checked',C2) and stops(GU.shape,'/here/checked',{'p':{'mp|a':{'news':'2099-01-01'}}}))
# election pauses
E_=d.election; ecli=lambda *a:subprocess.run([sys.executable,d.H+'/election.py',*a],capture_output=True,text=True,env=dict(os.environ,OYE_SITE=T)); IST=E_.IST; t_=lambda s:datetime.datetime.fromisoformat(s).replace(tzinfo=IST)
ok('no pause is set by default',E_.blocked('punjab','dhuri','counts')=='' and 'No election pause' in ecli('list').stdout); ok('a pause covers 48 hours before voting ends',ecli('add','punjab','--end','2027-02-14 18:00').returncode==0 and E_.load()['windows'][0]['start']=='2027-02-12 18:00')
ok('it starts and ends on time, in India time',not E_.blocked('punjab','dhuri','counts',t_('2027-02-12T17:59')) and E_.blocked('punjab','dhuri','counts',t_('2027-02-12T18:00')) and not E_.blocked('punjab','dhuri','counts',t_('2027-02-14T18:01')) and E_.blocked('punjab','dhuri','counts',datetime.datetime(2027,2,14,12,0,tzinfo=datetime.timezone.utc))); ok('other states are not touched',not E_.blocked('goa','panaji','counts',t_('2027-02-13T10:00')))
ok('an unknown state, seat or date is refused',all(ecli(*a).returncode!=0 for a in (('add','atlantis','--end','2027-02-14 18:00'),('add','punjab','--end','soon'),('add','punjab','--end','2027-02-14'),('add','punjab','--end','2027-02-14 18:00','--seats','atlantis'),('add','punjab','--end','2027-02-14 18:00','--stop','all'))) and len(E_.load()['windows'])==1)
ecli('remove','1'); n_=datetime.datetime.now(IST); end_=(n_+datetime.timedelta(hours=3)).strftime('%Y-%m-%d %H:%M'); ecli('add','punjab','--end',end_,'--phase','2','--seats','dhuri'); d.HELD.clear()
ok('during a pause nothing about that seat goes out, approved or not',d.cleared(WP,fig=dict(c=2,v=0)) is False and d.cleared(WP,True) is False and sum(d.HELD.values())==2); O2=N.person('f|punjab|amargarh|A B|INC','A B','Amargarh','Punjab',sworn='2024-06-01'); ok('a seat in another phase goes on',d.cleared(O2,fig=dict(c=0,v=0))); ok('if the seat is not known, the pause counts',bool(E_.person(N.person('rs|X','X','Punjab','Punjab',sworn='2024-06-01'),'results')))
json.dump({'asof':'','rows':{'dhuri':[['Old Name','INC','Applied']]}},open(T+'/public/data/filed/punjab.json','w')); file(R,2); f_=read('filed/punjab.json')['rows']; ok('the list of a paused seat stays as it was, others move on',f_['dhuri']==[['Old Name','INC','Applied']] and len(f_)==2); ok('the guard holds a paused seat too',stops(GU.fresh,'/filed/punjab.json',{'rows':{'dhuri':[['N','P','Applied']]}},{'rows':{}}) and not stops(GU.fresh,'/filed/punjab.json',{'rows':{'amargarh':[['N','P','Applied']]}},{'rows':{}}))
ecli('remove','1'); ok('after the pause it goes out',d.cleared(WP,fig=dict(c=2,v=0))); ecli('pause','court order'); ok('the emergency stop holds everything',bool(E_.blocked('goa','x','lists')) and ecli('list').stdout.startswith('ALL PUBLISHING IS PAUSED')); ecli('resume'); ok('and can be lifted',not E_.blocked('goa','x','lists')); ok('each change to a pause is on record',{'election pause added','election pause removed','all publishing paused','publishing resumed'}<={e['what'] for e in EV()})
A_.ask=lambda *a:day; d.HELD.clear(); d.state.pop('approve',None)
# the owner's decisions
OK_=T+'/ok.json'; ST_=T+'/st.json'; N.OKF=OK_; say_=lambda o:json.dump(o,open(OK_,'w')); q1=dict(id='q1',why='only one newsroom could be confirmed',quote='He was acquitted.',drop=False,e='acquitted',d='2025-05-05',src=[['a.in','https://a.in/1']],on=day,notes=[])
nf=lambda k:json.load(open(d.NEWS))['p'].get(k,[]) if os.path.exists(d.NEWS) else []
def owner(did,live,key):
    """one doubtful report about a person, the owner's answer, and a next day on which the search finds nothing"""
    d.state['news']={}; d.DOWN.clear(); say_({}); w=N.person(key,'Ravi Kumar','Dhuri','Punjab',sworn='2024-06-01'); d.news.check=lambda p:('ask',dict(q1)); first=d.cleared(w,live); say_({'q1':did} if did else {}); calls=[]; d.news.check=lambda p:(calls.append(p['key']),('clear',[]))[1]
    if live: ev=d.everyone; d.everyone=lambda:[(9,N.person(f'mla|x|{i}|y','A B','C','D',y=2024)) for i in range(5)]+[(1,w)]; os.environ['OYE_NEWS_MINUTES']='0'; d.newsround(); d.everyone=ev; os.environ.pop('OYE_NEWS_MINUTES'); second=None
    else: second=d.cleared(w)
    return first,second,nf(key),key in d.state['news'].get('ask',{})
f1=owner('note',True,'mla|t|1|Ravi'); ok('a decision on a count already live is acted on the next day, before any search',len(f1[2])==1 and f1[2][0]['by']=='person' and f1[2][0]['d']=='2025-05-05' and not f1[3])
f2=owner('count',True,'mla|t|2|Ravi'); f3=owner('drop',True,'mla|t|3|Ravi'); ok('count and drop add nothing to a live count, and close the question',f2[2]==[] and f3[2]==[] and not f2[3] and not f3[3]); ok('no answer: the question stays open',owner(None,True,'mla|t|4|Ravi')[3])
f4=owner('note',False,'mlc|t|Ravi'); ok('a new count goes live with the chosen result, even if the search misses it that day',f4[0] is False and f4[1] is True and len(f4[2])==1); ok('count: a new count goes live without it',owner('count',False,'mlc|t|Ravi2')[1:3]==(True,[])); ok('drop: a new count stays off the site',owner('drop',False,'mlc|t|Ravi3')[1:3]==(False,[]))
json.dump({'news':{'ask':{'mp|x':dict(id='abc123',quote='q',line='**P, S:** news says acquitted. Decide: x',n=dict(e='acquitted',d='2025-05-05')),'mp|y':dict(id='nod123',quote='q',line='**R, S:** news says acquitted. Decide: x',n=dict(e='acquitted',d=''))}}},open(ST_,'w')); say_({})
cli=lambda *a:subprocess.run([sys.executable,d.H+'/news.py',*a],capture_output=True,text=True,env=dict(os.environ,OYE_STATE=ST_,OYE_NEWS_OK=OK_))
import subprocess
ok('a wrong ID is refused and saves nothing',cli('note','zzz').returncode!=0 and json.load(open(OK_))=={}); ok('a report without a date cannot be shown',cli('note','nod123').returncode!=0 and json.load(open(OK_))=={}); r1=cli('note','abc123'); ok('a right ID is saved, and the answer names the person',r1.returncode==0 and 'P, S' in r1.stdout and json.load(open(OK_))=={'abc123':'note'} and 'Decided: note' in cli('list').stdout)
ok('a date the owner corrects is kept',cli('note','abc123','2025-05-06').returncode==0 and json.load(open(OK_))=={'abc123':'note 2025-05-06'} and N.said()=={'abc123':'note'}); b4=json.load(open(OK_)); ok('a date that cannot be right is refused',all(cli('note','abc123',x).returncode!=0 for x in ('2099-01-01','2024-01-01','yesterday','2025-13-40')) and json.load(open(OK_))==b4 and cli('count','abc123','2025-05-06').stdout.find('Saved')<0); ok('and it gives a report without a day its day',cli('note','nod123','2025-05-07').returncode==0)
f5=owner('note 2025-05-06',True,'mla|t|5|Ravi'); ok('the site shows the corrected day',[n['d'] for n in f5[2]]==['2025-05-06'])
K_=P|{'known':[('acquitted','2026-12-11')]}; ok('a result that is on the site already is not asked about',N.decide(K_,[A],{})[0]=='clear' and N.decide(K_,[A|{'d':'2026-12-20'}],{})[0]=='ask' and N.decide(K_,[A|{'e':'convicted'}],{})[0]=='ask'); json.dump({'asof':day,'p':{'mla|t|6|Ravi':[dict(q1,by='person')]}},open(d.NEWS,'w')); d.state['news']={}; got_=[]; d.news.check=lambda p:(got_.extend(p['known']),('clear',[]))[1]; d.cleared(N.person('mla|t|6|Ravi','Ravi Kumar','Dhuri','Punjab',sworn='2024-06-01'),True); ok('the job tells the check what the site shows',got_==[('acquitted','2025-05-05')])
json.dump({'date':day,'act':['**Needs your decision.** X, Y: news says acquitted.','**Village members added:** goa'],'problems':[]},open(T+'/r.json','w')); m_=subprocess.run([sys.executable,d.H+'/message.py',T+'/r.json',T+'/m.json','1'],capture_output=True,text=True).stdout; tk_=lambda k:subprocess.run([sys.executable,d.H+'/message.py',T+'/r2.json',T+'/m2-'+k+'.json','1',k],capture_output=True,text=True).stdout; json.dump({'date':day,'act':['**Needs a check.** A, B: news says acquitted.','**Village members added:** goa'],'problems':[]},open(T+'/r2.json','w')); ok('what went to the desk is not asked on Telegram, and comes there if the desk was away','news says' not in tk_('1') and 'Needs your decision' in tk_('0')); ok('a question is never listed as published',m_.index('Village members')<m_.index('Waiting for you, not on the site')<m_.index('Needs your decision') and 'now on the site' in m_)
N.OKF=T+'/none.json'; d.state['news']={}
# when data goes live
import publish as PB
GR=T+'/gr'; GF=GR+'/india-political-map/public/data/here/news.json'; MM=T+'/mem.json'; g_=lambda *a:subprocess.run(['git','-C',GR,'-c','user.name=t','-c','user.email=t@t',*a],check=True,capture_output=True); os.makedirs(os.path.dirname(GF)); wr=lambda o,f=GF:json.dump(o,open(f,'w'))
wr({'p':{}}); g_('init','-q'); g_('add','-A'); g_('commit','-qm','a'); DY=datetime.date; MON,TUE,THU=DY(2027,1,4),DY(2027,1,5),DY(2027,1,7); os.environ.pop('FORCE',None); PB.get=lambda p:b'old'
ok('nothing new, nothing to publish',PB.plan(GR,MM,MON)==('none','')); wr({'p':{'mp|a':[dict(e='acquitted',d='2025-01-01')]}}); g_('add','-A')
ok('data goes out on Mondays and Thursdays, and waits on other days',PB.plan(GR,MM,MON)[0]=='now' and PB.plan(GR,MM,THU)[0]=='now' and PB.plan(GR,MM,TUE)==('later','Thursday') and PB.plan(GR,MM,DY(2027,1,8))==('later','Monday'))
wr({'p':{'mp|a':[dict(e='acquitted',d='2027-01-04')]}}); g_('add','-A'); ok('a fresh court result does not wait',PB.plan(GR,MM,TUE)==('now','urgent court result')); PB.keep(MM,dict(urgent=['2027-01-02']*5)); ok('five urgent releases a month, then they wait',PB.plan(GR,MM,TUE)[0]=='later' and PB.plan(GR,MM,DY(2027,2,2))[0]!='x' and PB.urgent({'p':{'k':[dict(e='stayed',d='2024-01-01')]}},{},TUE)==['k']); os.remove(MM)
wr({'p':{'mp|a':[dict(e='acquitted',d='2025-01-01')]}}); g_('add','-A'); g_('commit','-qm','b [skip publish]'); subprocess.run([sys.executable,d.H+'/publish.py','saved',GR,MM],check=True); ok('saved data is remembered, and goes out on the next publishing day even if that day brings nothing new',PB.load(MM)['files'] and PB.plan(GR,MM,TUE)[0]=='none' and PB.plan(GR,MM,THU)[0]=='now')
el_=lambda *w:json.dump({'windows':[dict(state='punjab',phase=None,seats='all',start=a,end=b,stop=['counts','results','lists']) for a,b in w],'pause':None},open(T+'/election.json','w')); at_=lambda s:datetime.datetime.fromisoformat(s).replace(tzinfo=d.election.IST); o_=PB.load(MM); o_['since']='2027-01-04'; PB.keep(MM,o_); el_(('2027-01-05 18:00','2027-01-07 18:00'))
ok('saved data goes out just before an election pause',PB.plan(GR,MM,TUE,at_('2027-01-05T09:00'))==('now','an election pause begins soon')); ok('and never during it, even on a publishing day',PB.plan(GR,MM,THU,at_('2027-01-07T09:00'))[0]=='none' and PB.plan(GR,MM,DY(2027,1,11),at_('2027-01-11T09:00'))[0]=='now')
os.environ['FORCE']='1'; ok('a forced release keeps to the pause too',PB.plan(GR,MM,TUE,at_('2027-01-06T09:00'))[0]=='none' and PB.plan(GR,MM,DY(2027,1,8),at_('2027-01-08T09:00'))==('now','asked for')); os.environ['FORCE']='correction'; ok('an urgent correction can still go out, and is on record',PB.plan(GR,MM,TUE,at_('2027-01-06T09:00'))==('now','urgent correction during a pause') and any(e['what']=='released during an election pause' for e in EV())); os.environ.pop('FORCE'); el_()
PB.get=lambda p:open(GF,'rb').read(); ok('data that a release by hand took along is not published twice',PB.plan(GR,MM,THU)==('none','') and PB.load(MM)['files']==[]); subprocess.run([sys.executable,d.H+'/publish.py','done',MM,'urgent'],check=True); ok('a release is counted',PB.load(MM)['urgent']==[day] and PB.load(MM)['last']==day)
ok('the guard stops personal numbers in town lists',stops(GU.shape,'/data/w/x.json',{'u':'http://a','t':[['D',[['T',[['1','A B 9812345678','INC']]]]]]}) and not stops(GU.shape,'/data/w/x.json',{'u':'http://a/2027012345678','t':[['D',[['T',[['1','A B','INC']]]]]]}))
# the search of older news
import sweep as SW
fd=lambda e,dd,u,sure=True:dict(e=e,d=dd,u=u,sure=sure,q='q',x='')
sw=SW.fresh(dict(key='mp|a',n='A',seat='S',st='T'),[fd('convicted','2026-01-27','https://a.in/1'),fd('convicted','2026-01-28','https://b.in/1',False),fd('acquitted','2025-05-05','https://a.in/2'),fd('convicted',None,'https://c.in/1')],[dict(e='acquitted',d='2025-05-06')],N.day)
ok('older news: one line for one result, and nothing that is already shown',len(sw)==1 and sw[0]['src']==['https://a.in/1','https://b.in/1','https://c.in/1'] and sw[0]['sure']==2); ok('the wide search is off in the daily job',N.WIDE==[])
# village lists
import village_clean as VC, subprocess
real='Khali Pradhan|Jagya Naik|Panch Deo Saw|Election Marandi|Nil Ratan Midya|Sarpanch Pulamma|Talati Suryakala|Sabavath Khali Bai|K S|Shobha|Subha Rani|Swgwmsar Boro|Aarti Cherty|Vinodbhai Vallbhbhai Padmani|Goswami Vashntbhai|Stewert Marak|Abdul Khalil Bepari|Mannnyai Kaildam|Raju|रमेश कुमार'.split('|'); junk='abcd|xyz|Mr and Mrs xyz|aaaaaaaa|ward member|Ward No VII|wordno|Sabhya|Khali Jagya|khali bethak|member k|Name|nill|sdfsdgsdgf|asdfghj vcbnm|no election|list of candidates not available|Ward Memaber|.'.split('|')
ok('real names stay, however they are spelt',[n for n in real if VC.filler(n)]==[]); ok('filler goes',[n for n in junk if not VC.filler(n)]==[]); ok('a member marked as dead is not listed as sitting',VC.filler('Late Dilip Das')=='dead' and VC.filler('Surendra Sahu Death')=='dead'); ok('an office is not a person',VC.filler('TDO Muli Taluka Panchayat Muli')=='official' and VC.filler('Sarpanch Dawapura','Dawapura')=='filler')
gj=[['Asha Ben','SARPANCH',''],['Ravi Patel','TALATI','Ward No.1'],['Mina Shah','VAHIVATDAR','Ward No.2'],['Same Man','TALATI','Ward No.3'],['Same Man','TALATI','Ward No.4']]
ok('a wrong title is dropped and the ward kept; a repeated name goes',VC.clean(gj,'X')==[['Asha Ben','SARPANCH',''],['Ravi Patel','','Ward No.1'],['Mina Shah','','Ward No.2']]); ok('the only name with an official’s title is taken as the official',VC.clean(gj[:2],'X')==gj[:1]); ok('one name in four wards goes, in two it stays',len(VC.clean([['A Das','Member',f'Ward {i}'] for i in range(4)]))==0 and len(VC.clean([['A Das','Member',f'Ward {i}'] for i in range(2)]))==2)
vd=T+'/vil'; os.makedirs(vd+'/raw'); os.makedirs(vd+'/tree')
def vill(s,M): json.dump([[1,'D','B',9,'X']],open(f'{vd}/tree/{s}.json','w')); open(f'{vd}/raw/{s}.jsonl','w').write(json.dumps(dict(d=1,dn='D',b='B',g=9,n='X',m=M)))
vill('nagaland',gj); vill('mizoram',[['Lal Thanga','Member','Ward 1'],['abcd','Member','Ward 2']]+[[f'Person {c}{c}o','Member',f'Ward {c}'] for c in 'bdfgklmnprst']); V_=T+'/vsite'; shutil.copytree(T+'/public',V_+'/public'); out=subprocess.run([sys.executable,d.H+'/build_wards.py','--site',V_,'--villages',vd],capture_output=True,text=True)
ok('a state whose posts look like officials is held back',out.returncode==0 and 'HELD nagaland|' in out.stdout and not os.path.exists(V_+'/public/data/v/nagaland')); mz=json.load(open(V_+'/public/data/v/mizoram/1.json')); ok('a good state goes live without its filler',len(mz['b'][0][1][0][1])==13 and 'abcd' not in json.dumps(mz))
ok('the guard stops officials and filler in village lists',stops(GU.shape,'/data/v/x/1.json',{'b':[['B',[['X',gj]]]]}) and stops(GU.shape,'/data/v/x/1.json',{'b':[['B',[['X',[['xyz','Member','']]]]]]}) and not stops(GU.shape,'/data/v/x/1.json',mz)) if 'stops' in globals() else None
json.dump({'ac':{'goa/b-sc':{'n':'Asha Naik','p':'INC','c':None,'v':0,'y':2025}}},open(T+'/data/mla-papers.json','w')); w_=[(c,p) for c,p in d.everyone() if p['n']=='Asha Naik']; ok('an MLA whose paper was read by hand is in the news round',len(w_)==1 and w_[0][0]==1 and w_[0][1]['key']=='mla|goa|b-sc|Asha Naik' and w_[0][1]['seat']=='B' and w_[0][1]['sworn']=='2025-12-31')
shutil.rmtree(T); print('\n%d failed'%len(BAD)); sys.exit(bool(BAD))
