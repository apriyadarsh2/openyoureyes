"""When the day's data goes on the live site. Data is saved to GitHub daily and published twice a week.
  python3 publish.py plan REPO MEMORY     -> "now|why", "later|day it will go out" or "none|"
  python3 publish.py mark REPO            writes public/data/here/published.json, so that a release always changes a file and the live site can be checked
  python3 publish.py saved REPO MEMORY    remembers what was saved today without a release
  python3 publish.py done MEMORY [urgent] remembers a release
Published at once, on any day: a court result from the last 10 days, or a conviction that was set aside or paused, because an old record is unfair to that person.
At most OYE_URGENT (5) of those a month. After that they wait for the next publishing day.
Election pauses (election.py): what is saved goes out in the day before a pause begins. If that failed, it stays saved until the pause is over.
FORCE=1 publishes today, but never during a pause. FORCE=correction does, for a correction that cannot wait, and is put on record."""
import json,os,sys,datetime,subprocess,urllib.request as U
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import election
DAYS=[int(x) for x in os.environ.get('OYE_PUBLISH_DAYS','1 4').split()]; MAX=int(os.environ.get('OYE_URGENT','5')); LIVE='https://openyoureyes.in/'; P='india-political-map/public/'; NAME='Monday Tuesday Wednesday Thursday Friday Saturday Sunday'.split()
today=lambda:datetime.date.today()
def git(R,*a): return subprocess.run(['git','-C',R,*a],capture_output=True)
def load(f): return {'last':None,'urgent':[],'files':[]}|(json.load(open(f)) if os.path.exists(f) else {})
def keep(f,o): json.dump(o,open(f+'.t','w')); os.replace(f+'.t',f)
def changed(R): return [x for x in git(R,'diff','--cached','--name-only','--',P+'data').stdout.decode().split() if x]
def get(path):
    try: return U.urlopen(U.Request(LIVE+path+f'?t={os.getpid()}',headers={'User-Agent':'OpenYourEyesBot/1.0'}),timeout=30).read()
    except Exception: return None
def still(R,files):
    """of the files saved earlier, those that the live site does not show yet: a release made by hand may have taken them along"""
    return [f for f in files if (lambda a:a.returncode==0 and get(f[len(P):])!=a.stdout)(git(R,'show','HEAD:'+f))]
def urgent(new,old,day=None):
    """-> the people with a new court result that should not wait"""
    lim=((day or today())-datetime.timedelta(days=10)).isoformat(); had=lambda k:{(n['e'],n['d']) for n in old.get('p',{}).get(k,[])}
    return [k for k,L in new.get('p',{}).items() if any((n['e'],n['d']) not in had(k) and (n['d']>=lim or n['e'] in('set_aside','stayed')) for n in L)]
def pauses(files,since,at=None):
    """-> ('hold', why) if saved data from before a pause would go out during it, ('soon', why) if a pause begins within a day, or None"""
    at=at or datetime.datetime.now(election.IST); W=election.load()['windows']; el=lambda w:any(f.endswith((f"/filed/{w['state']}.json",'/here/news.json','/here/states.json')) for f in files)
    for w in W:
        if election.when(w['start'])<=at<=election.when(w['end']) and since and since<=w['start'][:10] and el(w): return 'hold',w['end']
    return next((('soon',w['start']) for w in W if datetime.timedelta(0)<election.when(w['start'])-at<=datetime.timedelta(days=1)),None)
def following(day): return next(NAME[(day+datetime.timedelta(days=i)).weekday()] for i in range(1,8) if (day+datetime.timedelta(days=i)).isoweekday() in DAYS)
def plan(R,mem,day=None,at=None):
    day=day or today(); o=load(mem); C=changed(R); W=still(R,o['files']) if o['files'] else []
    if W!=o['files']: o['files']=W; o['since']=o.get('since') if W else None; keep(mem,o)
    if not C and not W: return 'none',''
    z=pauses(W,o.get('since'),at); force=os.environ.get('FORCE')
    if z and z[0]=='hold' and force=='correction': election.approve.log('released during an election pause',files=W); return 'now','urgent correction during a pause'
    if z and z[0]=='hold': return ('later' if C else 'none'),'the day after the election pause'
    if force in('1','correction'): return 'now','asked for'
    if z: return 'now','an election pause begins soon'
    if day.isoweekday() in DAYS: return 'now','publishing day'
    if o['last'] and (day-datetime.date.fromisoformat(o['last'])).days>=5: return 'now','a publishing day was missed'
    f=P+'data/here/news.json'
    if f in C:
        a=git(R,'show',':'+f); b=git(R,'show','HEAD:'+f); u=urgent(json.loads(a.stdout),json.loads(b.stdout) if b.returncode==0 else {},day)
        if u and sum(x[:7]==day.isoformat()[:7] for x in o['urgent'])<MAX: return 'now','urgent court result'
    return ('later' if C else 'none'),following(day)
if __name__=='__main__':
    A=sys.argv[1:]; c=A[0] if A else ''
    if c=='plan' and len(A)==3: print('|'.join(plan(A[1],A[2])))
    elif c=='mark' and len(A)==2: json.dump({'on':datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'),'after':git(A[1],'rev-parse','--short','HEAD').stdout.decode().strip()},open(f'{A[1]}/{P}data/here/published.json','w'))
    elif c=='saved' and len(A)==3: o=load(A[2]); o['since']=o.get('since') or today().isoformat(); o['files']=sorted(set(o['files'])|{x for x in git(A[1],'show','--name-only','--format=','--diff-filter=AM','HEAD','--',P+'data').stdout.decode().split()}); keep(A[2],o)
    elif c=='done' and len(A)>1:
        o=load(A[1]); o.update(last=today().isoformat(),files=[],since=None)
        if 'urgent' in A[2:]: o['urgent']=o['urgent'][-20:]+[today().isoformat()]
        keep(A[1],o)
    else: sys.exit(__doc__)
