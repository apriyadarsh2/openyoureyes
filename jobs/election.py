"""Election pauses: what the daily job must not publish near polling day.
  python3 election.py list
  python3 election.py add STATE --end "2027-02-14 18:00" [--phase 1] [--seats a,b,c] [--hours 48] [--stop counts,results,lists]
  python3 election.py remove NUMBER
  python3 election.py pause "WHY"      stop all publishing at once, everywhere
  python3 election.py resume

--end is when voting ends, India time. The pause runs for the 48 hours before it (section 126, Representation of the People Act, 1951).
STATE is the site's short name, such as uttar-pradesh. For a state that votes in phases, add one pause for each phase with its seats.
What can be paused: counts (new case counts), results (court results from the news), lists (who has filed). All three unless --stop says otherwise.
Nothing is lost: whatever is held goes out on the first run after the pause. Pages that are already public do not change.
This file is a tool, not legal advice. Kept in election.json beside jobs/ on the GX10; every change is added to evidence.jsonl."""
import json,os,re,sys,datetime
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import approve
H=os.path.dirname(os.path.abspath(__file__)); F=os.environ.get('OYE_ELECTION',H+'/../election.json'); IST=datetime.timezone(datetime.timedelta(hours=5,minutes=30)); KINDS=('counts','results','lists')
def load(): return {'windows':[],'pause':None}|(json.load(open(F,encoding='utf8')) if os.path.exists(F) else {})
def keep(o): json.dump(o,open(F+'.t','w',encoding='utf8'),ensure_ascii=False,indent=1); os.replace(F+'.t',F)
when=lambda s:datetime.datetime.fromisoformat(s).replace(tzinfo=IST)
def blocked(state,seat,what,at=None):
    """-> why this may not be published now, or ''. If we do not know the seat, a pause anywhere in the state counts"""
    o=load(); at=at or datetime.datetime.now(IST)
    if o['pause']: return 'all publishing is paused: '+o['pause']['why']
    for w in o['windows']:
        if w['state']==state and what in w['stop'] and when(w['start'])<=at<=when(w['end']) and (w['seats']=='all' or not seat or seat in w['seats']): return f"election pause, {state}{', phase '+str(w['phase']) if w.get('phase') else ''}, until {w['end']}"
    return ''
def person(p,what,at=None):
    """the same for one person, as news.person() describes them"""
    k=p['key'].split('|'); return blocked(approve.slug(p['st']),k[2] if k[0] in('mla','f') and len(k)>2 else None,what,at)
def site(): return next((d for d in (os.environ.get('OYE_SITE',''),H+'/../repo/india-political-map',H+'/../india-political-map') if d and os.path.isdir(d+'/public/data/m')),None)
def known(state):
    p=f'{site()}/public/data/m/{state}.json'
    if not re.fullmatch('[a-z-]+',state) or not os.path.exists(p): return None
    d=json.load(open(p,encoding='utf8')); return {x[0] for x in d['seats']}|{x[0] for x in d['vac']}
if __name__=='__main__':
    A=sys.argv[1:]; c=A[0] if A else ''; o=load(); g=lambda k,d=None:A[A.index(k)+1] if k in A and A.index(k)+1<len(A) else d
    if c=='list':
        if o['pause']: print(f"ALL PUBLISHING IS PAUSED since {o['pause']['on']}: {o['pause']['why']}")
        n=datetime.datetime.now(IST); print('\n'.join(f"{i}. {w['state']}{', phase '+str(w['phase']) if w.get('phase') else ''}: {w['start']} to {w['end']}, {'all seats' if w['seats']=='all' else str(len(w['seats']))+' seats'}, stops {', '.join(w['stop'])}{'  <- ON NOW' if when(w['start'])<=n<=when(w['end']) else ''}" for i,w in enumerate(o['windows'],1)) or 'No election pause is set.')
    elif c=='add' and len(A)>1 and g('--end'):
        S=known(A[1])
        if S is None: sys.exit(f'No state called {A[1]}. Use the short name in its page address, such as uttar-pradesh. Nothing was saved.')
        try: e=datetime.datetime.fromisoformat(g('--end')); h=float(g('--hours','48')); assert h>0
        except (ValueError,AssertionError): sys.exit('--end must look like "2027-02-14 18:00", and --hours must be a number above zero. Nothing was saved.')
        if len(g('--end'))<16: sys.exit('--end needs the hour too, such as "2027-02-14 18:00". Nothing was saved.')
        q=[x.strip() for x in g('--seats','').split(',') if x.strip()]; un=[x for x in q if x not in S]; st=[x.strip() for x in g('--stop',','.join(KINDS)).split(',')]
        if un: sys.exit(f"Seats not known in {A[1]}: {', '.join(un)}. Nothing was saved.")
        if [x for x in st if x not in KINDS]: sys.exit(f"--stop takes {', '.join(KINDS)}. Nothing was saved.")
        f=lambda d:d.isoformat(sep=' ',timespec='minutes'); w=dict(state=A[1],phase=g('--phase'),seats=q or 'all',start=f(e-datetime.timedelta(hours=h)),end=f(e),stop=st); o['windows'].append(w); keep(o); approve.log('election pause added',**w); print(f"Saved. {A[1]}: from {w['start']} to {w['end']}, India time.")
    elif c=='remove' and len(A)==2 and A[1].isdigit() and 0<int(A[1])<=len(o['windows']): w=o['windows'].pop(int(A[1])-1); keep(o); approve.log('election pause removed',**w); print(f"Removed: {w['state']}, {w['start']} to {w['end']}.")
    elif c=='pause' and len(A)==2 and A[1].strip(): o['pause']=dict(on=approve.now(),why=A[1]); keep(o); approve.log('all publishing paused',why=A[1]); print('All publishing is paused. To start again: election.py resume')
    elif c=='resume': o['pause']=None; keep(o); approve.log('publishing resumed'); print('Publishing is on again.')
    else: print(__doc__)
