"""Rehearses gaps.py with a pretend portal, election sites, search engine and mailbox. python3 test_gaps.py"""
import http.server,json,os,re,shutil,subprocess,sys,tempfile,threading,urllib.parse as Q
H=os.path.dirname(os.path.abspath(__file__)); T=tempfile.mkdtemp(); BAD=[]; HIT=[]
def ok(n,c): print('ok  ' if c else 'FAIL',n); c or BAD.append(n)
class S(http.server.BaseHTTPRequestHandler):
    def log_message(s,*a): pass
    def do_GET(s):
        p=Q.urlsplit(s.path); q=dict(Q.parse_qsl(p.query)); HIT.append(s.path); f=p.path.strip('/').split('/')[-1]; c=q.get('stateCode'); y=q.get('year'); o=None; code=200
        if f=='ElectedStatePanReportGp.do':
            n={('31','now'):2,('37','now'):1,('9','old'):50}.get((c,'now' if y==YEAR else 'old'),0)
            if c=='23': code=503; o='busy'
            else: o=[dict(zpCode=int(c)*10,zpName='D',gperCount=n,gpCount=9)]
        elif f=='findBpNameAndGPCountByZpCode.do': o=[dict(bpCode=1,bpName='B')]
        elif f=='findGpNameAndERCountByBpCode.do': o=[dict(gpCode=int(c)*100+i,gpName=f'G{i}',gperCount=1) for i in range(2 if c=='31' else 1)]
        elif f=='ElectedMemberRepresent.do': o=[dict(electedname='Asha Devi',designationname='Sarpanch',wardName='')]
        elif f=='search': o=dict(results=[dict(url='https://en.wikipedia.org/wiki/X'),dict(url='https://news.example.com/x')])
        elif f=='robots.txt': o='User-agent: *\nDisallow: /secret'
        elif f=='page2': o='<title>Winners</title><select name="ddlDistrict"><option>All</option><option>Bhopal</option></select><select name="ddlCandidate"><option>Ravi Kumar</option></select><table><tr><th>Ward</th><th>Name</th></tr><tr><td>1</td><td>Sunita Bai 9812345678</td></tr><tr><td>2</td><td>Mohan Lal</td></tr></table>'
        elif f=='town': o='<title>SEC call 9812345678 a@b.in</title><a href="/page2">Elected councillors 2026</a><a href="/secret/x">Result list</a><a href="/list.pdf">Winner list PDF</a><a href="/about">About us</a>'
        else: code=404; o='no'
        b=(json.dumps(o) if not isinstance(o,str) else o).encode(); s.send_response(code); s.send_header('Content-Length',str(len(b))); s.end_headers(); s.wfile.write(b)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),S); threading.Thread(target=srv.serve_forever,daemon=True).start(); U=f'http://127.0.0.1:{srv.server_port}/'
sys.path.insert(0,H); os.environ.update(OYE_BASE=T,OYE_EGRAM=U,OYE_SEARX=U.rstrip('/'),OYE_NAP='0.01',QUIET='1'); import gaps
YEAR=str(gaps.YEAR); D=T+'/desk.git'; W=T+'/w'
sh=lambda *a:subprocess.run(a,check=True,capture_output=True); sh('git','init','-q','--bare','-b','main',D); sh('git','clone','-q',D,W); open(W+'/answers.json','w').write('{}'); sh('git','-C',W,'add','-A'); sh('git','-C',W,'-c','user.name=a','-c','user.email=a@b','commit','-qm','a'); sh('git','-C',W,'push','-q','origin','HEAD:main')
os.makedirs(T+'/keys'); open(T+'/keys/desk','w').write('x'); os.environ['OYE_DESK']=D; os.environ.update(OYE_HOURS='0.02',OYE_AGAIN='1')
gaps.TOWN={'madhya-pradesh':[U+'town'],'ladakh':[]}; gaps.busy=lambda:False
try: gaps.run()
finally: srv_=None
s=json.load(open(T+'/gaps/status.json')); v=s['villages']; P=s['towns']['madhya-pradesh']['pages']; raw=json.dumps(s,ensure_ascii=False); W2=next(p for p in P if p['u'].endswith('page2'))
ok('it asks for the year that began in April',YEAR in v['punjab']['years'] and gaps.YEAR==int(YEAR))
ok('a state with lists is collected to the end',gaps.progress('lakshadweep')==dict(read=2,of=2,complete=True) and gaps.progress('ladakh')['complete'])
ok('an older list is noted and never collected',v['uttar-pradesh']['years'][str(int(YEAR)-1)]['with_members']==50 and not os.path.exists(T+'/villages/raw/uttar-pradesh.jsonl'))
ok('a state that gave no answer is asked again',sum('stateCode=23&year='+YEAR in h for h in HIT)==6)
ok('no answer is not taken for an empty list',v['madhya-pradesh']['done'] is False and 'madhya-pradesh' in s['left'])
ok('pages that lead to results are followed, others and forbidden ones are not',[p['u'].split('/')[-1] for p in P if p['answer']==200]==['town','page2'] and not any('about' in h or h.startswith('/secret') for h in HIT) and any(a.endswith('list.pdf') for a,_ in P[0]['links']))
ok('only government sites are taken from the search','wikipedia' not in raw and 'example.com' not in raw)
ok('no person, phone number or address leaves the machine',not re.search('Sunita|Mohan|Ravi|Asha|98123|a@b',raw) and W2['tables']==[dict(rows=3,columns=['Ward','Name'])] and dict(select='ddlDistrict',options=2,first=['All','Bhopal']) in W2['forms'])
sh('git','-C',W,'pull','-q','origin','main'); ok('the mailbox gets the result, and the answers in it stay',json.load(open(W+'/gaps.json'))['collected']['lakshadweep']['complete'] and os.path.exists(W+'/answers.json'))
n=len(HIT); gaps.run(); ok('a second start goes on, and does not ask twice for what it has',sum('ElectedMember' in h for h in HIT[n:])==0 and not any('stateCode=31&year' in h and 'Pan' in h for h in HIT[n:]))
real=gaps.online; ask=iter([False]*3); gaps.online=lambda:next(ask,True); ok('without a connection it waits, and goes on when it is back',gaps.wait()>0 and next(ask,None) is None and gaps.wait()==0); gaps.online=real
n=len(HIT); gaps.online=iter([True]+[False]*3+[True]*99).__next__; os.remove(T+'/villages/tree/ladakh.json'); os.remove(T+'/villages/raw/ladakh.jsonl'); gaps.run(); ok('a line that drops during the run does not end it',gaps.progress('ladakh')['complete']); gaps.online=real
srv.shutdown(); shutil.rmtree(T); print(f'\n{len(BAD)} failed'); sys.exit(bool(BAD))
