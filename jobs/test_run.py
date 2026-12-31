"""python3 jobs/test_run.py   Rehearses gx10/run.sh from end to end, with a pretend GitHub, website and Telegram on this machine. Touches nothing real."""
import datetime,http.server,json,os,shutil,subprocess,sys,tempfile,threading
H=os.path.dirname(os.path.abspath(__file__)); T=tempfile.mkdtemp(); B=T+'/gx'; W=T+'/work'; BARE=T+'/github.git'; DAT='india-political-map/public/data/here/'; BAD=[]
ok=lambda n,c:(print('ok  ' if c else 'FAIL',n),BAD.append(n) if not c else None)
def sh(*a,cwd=None): return subprocess.run(a,cwd=cwd,check=True,capture_output=True,text=True).stdout.strip()
ID=('-c','user.name=t','-c','user.email=t@t')
# ---------- the pretend GitHub: one public repository with a little data ----------
os.makedirs(W+'/'+DAT); os.makedirs(W+'/india-political-map/data'); os.makedirs(W+'/jobs')
J=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':')); wr=lambda f,o:open(f,'w',encoding='utf8').write(J(o)); note=lambda d,e='acquitted':[{'e':e,'d':d,'src':[['a.in','https://a.in/1'],['b.in','https://b.in/1']],'on':d}]
wr(W+'/'+DAT+'news.json',{'asof':'2026-01-01','p':{'mp|a':note('2025-01-01')}}); wr(W+'/'+DAT+'disputed.json',{'asof':'','p':{}}); wr(W+'/'+DAT+'published.json',{'on':'x'}); wr(W+'/jobs/state.json',{})
sh('git','init','-q','-b','master',cwd=W); sh('git','add','-A',cwd=W); sh('git',*ID,'commit','-qm','start',cwd=W); sh('git','clone','-q','--bare',W,BARE); sh('git','remote','add','origin',BARE,cwd=W); sh('git','config','uploadpack.allowFilter','true',cwd=BARE)
master=lambda f='news.json':json.loads(sh('git','show','master:'+DAT+f,cwd=BARE)); head=lambda:sh('git','rev-parse','master',cwd=BARE); branches=lambda:sh('git','branch','--format=%(refname:short)',cwd=BARE).split()
def person(f,fn):      # somebody edits a file on GitHub
    sh('git','fetch','-q','origin',cwd=W); sh('git','reset','-q','--hard','origin/master',cwd=W); o=json.load(open(W+'/'+DAT+f,encoding='utf8')); fn(o); wr(W+'/'+DAT+f,o); sh('git',*ID,'commit','-qam','by hand',cwd=W); sh('git','push','-q','origin','HEAD:master',cwd=W)
# ---------- the pretend website and checks ----------
SAY={'check':'success','site':'follows','vercel':'success'}; HITS=[]; SEEN=[]
class S(http.server.BaseHTTPRequestHandler):
    def log_message(s,*a): pass
    def do_GET(s):
        p=s.path.split('?')[0]; b=b''; c=200
        if '/check-runs' in p: SEEN.append((branches(),head())); b=json.dumps({'check_runs':[{'conclusion':SAY['check']}]}).encode()
        elif p.endswith('/status'): b=json.dumps({'statuses':[{'context':'Vercel','state':SAY['vercel'],'description':'Deployment has completed'}]}).encode()
        elif SAY['site']=='refuses': HITS.append(p); b,c=b'Vercel Security Checkpoint',403
        elif p.startswith('/data/'):
            r=subprocess.run(['git','show','master:india-political-map/public'+p],cwd=BARE,capture_output=True); b,c=(r.stdout,200) if SAY['site']=='follows' and not r.returncode else (b'old',200)
        elif p=='/': b=b'We voted blind' if SAY['site']!='broken' else b'oops'; c=200 if SAY['site']!='broken' else 500
        s.send_response(c); s.end_headers(); s.wfile.write(b)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),S); threading.Thread(target=srv.serve_forever,daemon=True).start(); U=f'http://127.0.0.1:{srv.server_port}'
# ---------- the pretend GX10 ----------
os.makedirs(B+'/jobs'); os.makedirs(B+'/sources/official'); os.makedirs(T+'/home/.local/bin'); shutil.copy(H+'/gx10/run.sh',B); open(B+'/.version','w').write('v1')
for f in ('publish.py','election.py','approve.py','guard.py','village_clean.py','message.py','news.py','affidavit.py','desk.py'): shutil.copy(H+'/'+f,B+'/jobs')
open(B+'/jobs/test_daily.py','w').write(''); open(B+'/jobs/mlc.py','w').write('')
open(B+'/jobs/daily.py','w').write('''import json,os,sys
A=sys.argv; S=A[A.index('--site')+1]; O=A[A.index('--out')+1]; f=S+'/public/data/here/news.json'; o=json.load(open(f,encoding='utf8')); n=json.loads(os.environ['NEW']); o['p'].update(n)
if n: o['asof']='2026-12-27'; open(f,'w',encoding='utf8').write(json.dumps(o,ensure_ascii=False,separators=(',',':')))
os.makedirs(O,exist_ok=True); json.dump({'date':__import__('datetime').date.today().isoformat(),'act':list(n),'problems':[]},open(O+'/result.json','w'))
''')
open(T+'/home/.local/bin/hermes','w').write(f'#!/bin/bash\necho "$4" >>{T}/told\n'); os.chmod(T+'/home/.local/bin/hermes',0o755)
D=datetime.date.today().isoweekday(); OTHER=str(D%7+1)
def run(new,publish,**k):
    open(T+'/told','w').write(''); e=dict(os.environ,HOME=T+'/home',NEW=json.dumps(new),OYE_PUBLISH_DAYS=str(D) if publish else OTHER,OYE_FETCH='file://'+BARE,OYE_PUSH=BARE,OYE_API=U,OYE_LIVE=U,OYE_NAP='0',OYE_DESK=T+'/desk.git',**k); r=subprocess.run(['bash',B+'/run.sh'],env=e,capture_output=True,text=True,timeout=120)
    return r.returncode,open(T+'/told',encoding='utf8').read()
kept=lambda:sorted(os.path.relpath(os.path.join(d,x),B+'/staged/new') for d,_,F in os.walk(B+'/staged/new') for x in F)
h=head(); c,t=run({'mp|b':note('2025-02-02')},False); ok('on a waiting day nothing reaches GitHub',c==0 and head()==h and branches()==['master'] and kept()==[DAT+'news.json']); ok('and Telegram says when it goes out','on the site on' in t)
c,t=run({'mp|c':note('2025-03-03')},False); ok('the next day adds to what waits',c==0 and head()==h and set(json.load(open(B+'/staged/new/'+DAT+'news.json'))['p'])=={'mp|a','mp|b','mp|c'})
c,t=run({},False); ok('a day with nothing new keeps it',c==0 and len(kept())==1 and head()==h)
person('news.json',lambda o:o['p'].update({'mp|z':[dict(note('2025-09-09','convicted')[0],by='person')]})); person('disputed.json',lambda o:o['p'].update({'mp|a':{'on':'2026-01-01','t':'x'}})); h=head()
SAY['check']='failure'; c,t=run({},True); ok('a failed check stops the release and keeps the data',c==1 and head()==h and kept()==[DAT+'news.json'] and 'checks refused' in t and branches()==['master'])
SAY['check']=None; c,t=run({},True); ok('so does a check that never answers',c==1 and head()==h and kept() and 'no answer in time' in t and branches()==['master'])
SAY['check']='success'; SEEN.clear(); c,t=run({'mp|d':note('2025-04-04')},True); ok('a good release holds what waited, what is new and what a person changed on GitHub',c==0 and set(master()['p'])=={'mp|a','mp|b','mp|c','mp|d','mp|z'} and master('disputed.json')['p'])
ok('it waited for the checks on a side branch, which is gone afterwards',SEEN and any(b.startswith('daily/') for b in SEEN[0][0]) and SEEN[0][1]==h and branches()==['master']); ok('nothing is left waiting, and the release is on record',not kept() and not os.path.exists(B+'/staged.out') and json.loads(open(B+'/releases.jsonl').read().split('\n')[0])['release']==head())
h=head(); c,t=run({},True); ok('nothing new, nothing released',c==0 and head()==h)
run({'mp|e':note('2025-05-05')},False); person('news.json',lambda o:o['p'].update({'mp|e':note('2025-06-06')})); c,t=run({},False); ok('if both changed the same record, GitHub wins and the owner is told once',master()['p']['mp|e'][0]['d']=='2025-06-06' and not kept() and 'was kept' in t and 'was kept' not in run({},False)[1]); ok('the message names the record','mp|e' in t)
before=master(); SAY['site']='broken'; c,t=run({'mp|f':note('2025-07-07')},True); ok('a release that breaks the site is undone',c==1 and master()==before and 'I undid it' in t); SAY['site']='follows'
ok('and is put aside, not queued',not kept() and os.path.isdir(B+'/rejected/'+datetime.date.today().isoformat())); c,t=run({},True); ok('so it does not come back',master()==before)
# the site is up but takes the job for a robot
SAY['site']='refuses'; c,t=run({'mp|g':note('2025-08-08')},True); ok('a refusal by the site is not a failure when Vercel says the release is out',c==0 and 'mp|g' in master()['p'] and 'published, but not checked' in t and 'undid' not in t and not kept()); ok('and the site is asked only a few times',len(HITS)<=8)
SAY['site']='follows'; h=head(); c,t=run({},True); ok('it is not sent again the next time',c==0 and head()==h)
SAY.update(site='refuses',vercel='pending'); c,t=run({'mp|h':note('2025-08-09')},True); ok('if Vercel cannot confirm it either, the owner is asked to look',c==1 and 'neither Vercel nor the site' in t); SAY.update(site='follows',vercel='success'); run({},True)
# Claude's desk
report=lambda:json.loads(sh('git','show','master:report.json',cwd=T+'/desk.git'))
c,t=run({'mp|i':note('2025-08-10')},False); ok('without a key for the desk the day goes on as before',c==0 and 'mp|i' in t)
os.makedirs(T+'/dw'); open(T+'/dw/README.md','w').write('x'); sh('git','init','-q','-b','master',cwd=T+'/dw'); sh('git','add','-A',cwd=T+'/dw'); sh('git',*ID,'commit','-qm','start',cwd=T+'/dw'); sh('git','clone','-q','--bare',T+'/dw',T+'/desk.git'); os.makedirs(B+'/keys',exist_ok=True); open(B+'/keys/desk','w').write('x')
Q_=lambda i,e,live=True:dict(id=i,quote='q',line='l',n=dict(e=e,d='2026-01-05',src=[['a.in','https://a.in/1']],on='2026-01-06',by='person'),kept=[],live=live,who='Asha Verma',seat='S',sworn='2024-06-01')
st=json.load(open(B+'/state.json')); st['news']={'ask':{'mp|1':Q_('aaa111','acquitted'),'mp|2':Q_('bbb222','convicted'),'mp|3':Q_('ccc333','acquitted',False),'mp|4':Q_('ddd444','stayed'),'mp|5':Q_('eee555','quashed')}}; st['approve']={'k':dict(id='zzz',n='SECRET NAME',c=3,v=0)}; wr(B+'/state.json',st)
c,t=run({},False); r=report(); ok('the desk gets only questions Claude may settle',c==0 and [q['id'] for q in r['questions']]==['aaa111','bbb222','ddd444','eee555'] and r['owner']=={'news':1,'counts':1} and r['ended']=='well'); ok('and no count that waits for approval','SECRET NAME' not in json.dumps(r))
sh('git','fetch','-q',T+'/desk.git','master',cwd=T+'/dw'); sh('git','reset','-q','--hard','FETCH_HEAD',cwd=T+'/dw'); wr(T+'/dw/answers.json',{'answers':{i:{'say':'drop','why':'another person'} for i in('aaa111','bbb222','ccc333','ddd444','nope')}}); sh('git','add','-A',cwd=T+'/dw'); sh('git',*ID,'commit','-qm','answers',cwd=T+'/dw'); sh('git','push','-q',T+'/desk.git','HEAD:master',cwd=T+'/dw')
c,t=run({},False); ok('an answer is used, and only for a question that is open to Claude',c==0 and json.load(open(B+'/news_ok.json'))=={i:'drop claude' for i in('aaa111','bbb222','ddd444')} and [q['id'] for q in report()['questions']]==['eee555']); ok('it is on record as Claude, not as a person',any(json.loads(l).get('by')=='claude' and json.loads(l)['id']=='aaa111' for l in open(B+'/evidence.jsonl')))
SAY['check']='failure'; c,t=run({},True); ok('a day that goes wrong is reported to the desk too',c==1 and report()['ended']=='with a problem'); SAY['check']='success'; run({},True)
os.rename(T+'/desk.git',T+'/desk.off'); c,t=run({},False); ok('if the desk is away, the day still goes on',c==0); os.rename(T+'/desk.off',T+'/desk.git')
sys.path.insert(0,H); import desk as DK, news as NW
NW.allowed=lambda u:'shut' not in u; NW.article=lambda u:dict(text='A court acquitted Asha Verma, the member for S, on Monday, the judge said in the order. '*2 if 'good' in u else 'A story about somebody else entirely, long enough to be read as an article here.',d=''); g1,g2,w1,s1,s2='https://good.in/a','https://good2.in/a','https://wrong.in/a','https://shut.in/a','https://shut2.in/a'
a=lambda on='2026-01-05',src=(g1,g2),**k:DK.why_not(Q_('x','acquitted'),dict(say='note',on=on,src=list(src),why='w')|k)
ok('a good answer passes, also if one paper does not let machines read it',a()=='' and a(src=(g1,s1))==''); ok('a weak one does not',all((a(src=(g1,w1)),a(src=(s1,s2)),a(src=(g1,)),a(src=(g1,g1+'b')),a(on='2024-05-01'),a(on='2099-01-01'),a(on='x'),a(why=''),a(say='count'),a(src=(g1,'http://good2.in/a b')))))
NW.article=lambda u:dict(text=('A court convicted Asha Verma, the member for S, on Monday and gave a fine. '*2 if 'conv' in u else 'The High Court stayed the conviction of Asha Verma, the member for S, on Monday. '*2 if 'stay' in u else 'Asha Verma, the member for S, came to court on Monday for a hearing in the case. '*2),d=''); v1,v2,y1,h1='https://conv.in/a','https://conv2.in/a','https://stay.in/a','https://hearing.in/a'
b=lambda e,*src:DK.why_not(Q_('x',e),dict(say='note',on='2026-01-05',src=list(src),why='w'))
ok('a conviction needs two reports that this machine can read, and both must say so',b('convicted',v1,v2)=='' and b('convicted',v1,s1) and b('convicted',v1,h1) and b('convicted',h1,s1)); ok('a paused conviction must be in every report that can be read',b('stayed',y1,s1)=='' and b('stayed',y1,h1) and b('stayed',v1,s1))
ok('an MLA elected in May 2026 swore the paper before the count, others keep the end of the year',DK.after('mla|kerala|pala|X',{'sworn':'2026-12-31'})=='2026-05-04' and DK.after('mla|goa|a|X',{'sworn':'2026-12-31'})=='2026-12-31' and DK.after('mla|kerala|a|X',{'sworn':'2021-12-31'})=='2021-12-31')
import guard as GU
gn=lambda **k:GU.shape('/here/news',{'p':{'mp|a':[dict(e='acquitted',d='2026-01-05',src=[['a.in','https://a.in/1'],['b.in','https://b.in/1']],on='2026-01-06',by='claude')|k]}})
def no(**k):
    try: gn(**k); return False
    except AssertionError: return True
gn(); gn(e='convicted'); gn(e='stayed'); ok('the guard holds Claude to two newsrooms, and a conviction that nobody settled still stops',no(e='convicted',by=None) and no(e='stayed',by=None) and no(e='convicted',src=[['a.in','https://a.in/1']]) and no(src=[['a.in','https://a.in/1']]) and no(by='someone'))
os.remove(B+'/keys/desk')
# the connection to GitHub drops while the files are being downloaded
os.makedirs(T+'/shim'); REAL=shutil.which('git'); open(T+'/shim/git','w').write(f'''#!/bin/bash
if [[ " $* " == *" reset -q --hard FETCH_HEAD "* ]] || [[ " $* " == *" clone "* && -e {T}/dropclone ]]; then
  echo "$*" >>{T}/tries; n=$(cat {T}/drops); [ "$n" -gt 0 ] && {{ echo $((n-1)) >{T}/drops; echo "fatal: early EOF" >&2; exit 128; }}
fi
exec {REAL} "$@"
'''); os.chmod(T+'/shim/git',0o755)
def drops(n,**k): open(T+'/drops','w').write(str(n)); open(T+'/tries','w').write(''); r=run({},False,PATH=T+'/shim:'+os.environ['PATH']); return *r,open(T+'/tries').read().strip().split('\n')
c,t,y=drops(2); ok('a download that drops twice is tried again, and the day goes on',c==0 and len(y)==3 and 'could not read' not in t and 'HTTP/1.1' not in y[0] and 'HTTP/1.1' in y[1])
c,t,y=drops(9); ok('after five drops it stops, and says so once',c==1 and len(y)==5 and t.count('after five tries')==1)
shutil.rmtree(B+'/repo'); open(T+'/dropclone','w').write(''); c,t,y=drops(1); ok('the first download of all is tried again too',c==0 and os.path.isdir(B+'/repo/jobs'))
sh('git','fetch','-q','origin',cwd=W); sh('git','reset','-q','--hard','origin/master',cwd=W)
for i in range(130): open(f'{W}/{DAT}x{i}.json','w').write(f'{{"n":{i}}}')
sh('git','add','-A',cwd=W); sh('git',*ID,'commit','-qm','many files',cwd=W); sh('git','push','-q','origin','HEAD:master',cwd=W)
s_=open(T+'/shim/git').read(); open(T+'/shim/git','w').write(s_.replace('exec ',f'''if [[ " $* " == *" --stdin "* ]]; then n=$(cat {T}/cut); echo $((n+1)) >{T}/cut; wc -l </dev/stdin >{T}/asked.$n; [ "$n" = 1 ] && {{ echo "fatal: early EOF" >&2; exit 128; }}; set -- "${{@}}"; fi
exec ''',1).replace('wc -l </dev/stdin','tee '+T+'/list | wc -l').replace('exec '+REAL+' "$@"',f'if [[ " $* " == *" --stdin "* ]]; then exec {REAL} "$@" <{T}/list; fi\nexec {REAL} "$@"'))
open(T+'/cut','w').write('0'); c,t,y=drops(0); A_=[int(open(f'{T}/asked.{i}').read()) for i in range(9) if os.path.exists(f'{T}/asked.{i}')]; ok('files that arrived before the drop are not fetched again',c==0 and A_[:2]==[50,50] and sum(A_[2:])==sum(A_)-100 and sum(A_[2:])>=80 and A_[2]<=50 and os.path.exists(f'{B}/repo/{DAT}x129.json'))
sys.path.insert(0,H); import publish as P
l=[]; ok('two changes to one file are joined',P.merge({'p':{'a':1,'b':2,'c':3}},{'p':{'a':1,'b':5,'c':3,'h':9}},{'p':{'a':7,'b':2,'n':8}},'',l)=={'p':{'a':7,'b':5,'h':9,'n':8}} and not l)
l=[]; ok('a real conflict is reported',P.merge({'a':1},{'a':2},{'a':3},'',l)=={'a':2} and l==['/a'])
# a seat that is in its election pause: data that was kept before the pause may stay kept, new data for it may not appear
F='india-political-map/public/data/filed/punjab.json'; now=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=5,minutes=30))); f=lambda h:(now+datetime.timedelta(hours=h)).strftime('%Y-%m-%d %H:%M')
G=T+'/g'; os.makedirs(os.path.dirname(f'{G}/{F}')); wr(f'{G}/{F}',{'rows':{}}); sh('git','init','-q',cwd=G); sh('git','add','-A',cwd=G); sh('git',*ID,'commit','-qm','a',cwd=G); wr(f'{G}/{F}',{'rows':{'dhuri':[['A B','INC','Applied']]}}); sh('git','add','-A',cwd=G); K=T+'/kept'; P.stage(G,T+'/mem',K)
wr(T+'/el.json',{'pause':None,'windows':[dict(state='punjab',phase=None,seats='all',start=f(-1),end=f(1),stop=['lists'])]}); g=lambda *a:subprocess.run([sys.executable,H+'/guard.py',G,*a],env=dict(os.environ,OYE_ELECTION=T+'/el.json'),capture_output=True).returncode
ok('the guard lets kept data wait through a pause, and stops new data',g(K)==0 and g()==1)
srv.shutdown(); shutil.rmtree(T); print(f'\n{len(BAD)} failed'); sys.exit(bool(BAD))
