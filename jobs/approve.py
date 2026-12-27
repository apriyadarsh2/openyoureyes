"""A person approves every new case count above zero before it goes live. Zeros go live by themselves.
  python3 approve.py list [STATE]            what is waiting, with the paper to check
  python3 approve.py yes ID [ID ...]         it matches the paper: publish on the next daily run
  python3 approve.py no ID [ID ...]          it does not: never publish this reading
  python3 approve.py yes-all STATE           go through one state, one paper at a time: yes, no or later for each. Leaves out convictions
  python3 approve.py reviewed KEY [KEY ...]  a person has read this record today, for example "mp|rahul-gandhi-wayanad". The report card shows the day
  python3 approve.py history [WORD]          the record of what was read, decided and published

An approval holds for one person, one exact count and one paper. If a later reading differs, or the paper itself is another one, it asks again.
The paper is known by the fingerprint of the PDF, or by its address where the address never changes. Counts read before 28 December 2026 carry no fingerprint and keep the old kind of ID.
Decisions are kept in approvals.json, and every step in evidence.jsonl, both beside jobs/ on the GX10 and never published."""
import json,os,sys,hashlib,datetime,getpass
H=os.path.dirname(os.path.abspath(__file__)); OKA=os.environ.get('OYE_APPROVALS',H+'/../approvals.json'); LOG=os.environ.get('OYE_EVIDENCE',H+'/../evidence.jsonl')
now=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'); slug=lambda s:'-'.join(s.lower().replace('&',' and ').split())
def said():
    o=json.load(open(OKA,encoding='utf8')) if os.path.exists(OKA) else {}
    return {'ids':{},'reviewed':{}}|o
def keep(o): json.dump(o,open(OKA+'.t','w',encoding='utf8'),ensure_ascii=False,indent=0); os.replace(OKA+'.t',OKA)
def log(what,**k):
    """one line for each step, only ever added to"""
    with open(LOG,'a',encoding='utf8') as f: f.write(json.dumps(dict(at=now(),what=what,**k),ensure_ascii=False)+'\n')
needs=lambda c,v:bool(c or v)
ident=lambda key,c,v,ver='':hashlib.sha1((f'{key}|{c}|{v or 0}'+(f'|{ver}' if ver else '')).encode()).hexdigest()[:8]
def ask(state,p,fig,paper=None,was=None,note='',ver=''):
    """-> the day it was approved, '' if none is needed (a zero), or None: it waits, or was refused. note: a reason to look even at a zero. ver: which paper it was read from"""
    c,v=fig.get('c'),fig.get('v')
    if not needs(c,v) and not note: return ''
    i=ident(p['key'],c,v,ver); W=state.setdefault('approve',{}); d=said()['ids'].get(i); today=datetime.date.today().isoformat()
    if d: W.pop(p['key'],None); return d['on'] if d['d']=='yes' else None
    old=W.get(p['key'],{})
    if old.get('id')!=i: log('waiting',id=i,key=p['key'],n=p['n'],seat=p['seat'],st=p['st'],c=c,v=v,was=was,paper=paper,ver=ver)
    W[p['key']]=dict(id=i,n=p['n'],seat=p['seat'],st=p['st'],c=c,v=v,was=was,paper=paper,ver=ver,note=note,since=old.get('since',today) if old.get('id')==i else today,seen=today); return None
def refused(p,fig,ver=''): d=said()['ids'].get(ident(p['key'],fig.get('c'),fig.get('v'),ver)); return bool(d) and d['d']=='no'
def tidy(state,days=7):
    """a paper nobody has offered for a week was withdrawn or replaced"""
    lim=(datetime.date.today()-datetime.timedelta(days=days)).isoformat(); W=state.get('approve',{}); [W.pop(k) for k in [k for k,x in W.items() if x['seen']<lim]]
def waiting():
    s=os.environ.get('OYE_STATE',H+'/../state.json'); W=json.load(open(s,encoding='utf8')).get('approve',{}) if os.path.exists(s) else {}; d=said()['ids']
    return {x['id']:dict(x,key=k) for k,x in W.items() if x['id'] not in d}
def line(x): return f"{x['id']}  {x['n']}, {x['seat']}, {x['st']}: {x['c']} {'case' if x['c']==1 else 'cases'}{', '+str(x['v'])+' with a CONVICTION' if x['v'] else ''}{' (the site has '+str(x['was'])+')' if x.get('was') is not None else ''}\n          paper: {x['paper'] or 'on the Election Commission portal'}{chr(10)+'          LOOK: '+x['note'] if x.get('note') else ''}"
if __name__=='__main__':
    A=sys.argv[1:]; c=A[0] if A else ''; W=waiting()
    if c=='list':
        L=[x for x in W.values() if len(A)<2 or slug(x['st'])==slug(A[1])]; L.sort(key=lambda x:(not x['v'],x['st'],x['seat'])); print('\n'.join(map(line,L)) or 'Nothing is waiting.'); L and print(f'\n{len(L)} waiting.')
    elif c in('yes','no') and len(A)>1:
        bad=[i for i in A[1:] if i not in W]
        if bad: sys.exit(f"Nothing is waiting with the ID {', '.join(bad)}. Nothing was saved. See: approve.py list")
        o=said(); [o['ids'].__setitem__(i,dict(d=c,on=datetime.date.today().isoformat(),by=getpass.getuser())) for i in A[1:]]; keep(o)
        for i in A[1:]: x=W[i]; log('approved' if c=='yes' else 'refused',by=getpass.getuser(),**{k:x[k] for k in ('id','key','n','seat','st','c','v','was','paper')}); print(('Approved: ' if c=='yes' else 'Refused: ')+line(x).split('\n')[0])
        print('The next daily run acts on it.')
    elif c=='yes-all' and len(A)==2:
        L=[x for x in W.values() if slug(x['st'])==slug(A[1])]; go=[x for x in L if not x['v'] and not x.get('note')]
        if not L: sys.exit(f'Nothing is waiting for {A[1]}. Nothing was saved.')
        n=0      # one question for each paper: the site promises that a person looks at every one (app/ai-policy)
        for k,x in enumerate(go,1):
            print(f'\n{k} of {len(go)}\n{line(x)}')
            try: r=input('Open the paper. Does it say this? y yes, n no, Enter later, q stop: ').strip().lower()
            except EOFError: r='q'
            if r=='q': break
            if r not in('y','n'): continue
            o=said(); o['ids'][x['id']]=dict(d='yes' if r=='y' else 'no',on=datetime.date.today().isoformat(),by=getpass.getuser()); keep(o); n+=1      # saved at once, so stopping loses nothing
            log('approved' if r=='y' else 'refused',by=getpass.getuser(),asked='one by one',**{k_:x[k_] for k_ in ('id','key','n','seat','st','c','v','was','paper')})
        print(f"\nDecided {n} of {len(go)} counts in {L[0]['st']}. {len(L)-len(go)} with a conviction, or whose other paper says something else, still wait: approve them by ID.")
    elif c=='reviewed' and len(A)>1:
        if [k for k in A[1:] if k.split('|')[0] not in('mp','rs','mla','mlc','f') or '|' not in k]: sys.exit('A key looks like "mp|rahul-gandhi-wayanad". Nothing was saved.')
        o=said(); [o['reviewed'].__setitem__(k,datetime.date.today().isoformat()) for k in A[1:]]; keep(o); [log('reviewed',key=k,by=getpass.getuser()) for k in A[1:]]; print(f'Saved: {len(A)-1} reviewed today.')
    elif c=='history':
        L=open(LOG,encoding='utf8').read().splitlines() if os.path.exists(LOG) else []; print('\n'.join(l for l in L if len(A)<2 or A[1].lower() in l.lower()) or 'Nothing on record.')
    else: print(__doc__)
