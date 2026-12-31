"""The desk: a small private GitHub repository through which Claude (an AI model by Anthropic, run by the owner's scheduled task) sees how the day went and settles simple questions.
  python3 desk.py send DESK RESULT CODE      writes DESK/report.json: how the run ended and which questions are open
  python3 desk.py take DESK                  reads DESK/answers.json and saves the answers that pass every check below

What Claude may settle: a report of what a court decided, beside a count that is already live. Since 31 December 2026, on the owner's decision, that includes a conviction and a conviction set aside or paused.
  note  needs the day of the order, after the affidavit, and two reports from separate newsrooms. This machine opens them itself: the person's name must be in every one it can read, and it must be able to read at least one.
        A conviction: it must read BOTH, and each must say so. A conviction set aside or paused: every one it reads must say so
  drop  the report is wrong, or about somebody else. The site stays as it is
What it may not: new case counts, anything that is not on the site yet, code, settings. Those wait for the owner, and guard.py checks it once more before a release.
answers.json is data, never commands: {"answers":{"ab12cd":{"say":"note","on":"2026-06-30","src":["https://...","https://..."],"why":"one sentence"}}}
Every answer is written to evidence.jsonl with by=claude, so it is never mistaken for a person's."""
import json,os,re,sys,datetime
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import news,approve
SRC=os.path.join(os.path.dirname(os.path.abspath(news.OKF)),'news_src.json')
def simple(x): return bool(x.get('live')) and x['n']['e'] in news.EV
SAYS={'convicted':re.compile(r'convict|found guilty|holds? .{0,40}guilty|held guilty|दोषी|दोषसिद्ध|सजा|सज़ा',re.I),
    'stayed':re.compile(r'(stay|suspend|paus)\w*.{0,120}(convict|sentence|jail term)|(convict|sentence|jail term)\w*.{0,120}(stay|suspend|paus)|(सजा|सज़ा|दोषसिद्धि).{0,120}(रोक|निलंबित|स्थगित)|(रोक|निलंबित|स्थगित).{0,120}(सजा|सज़ा|दोषसिद्धि)',re.I|re.S),
    'set_aside':re.compile(r'(set|sets|setting) aside|quash|overturn|acquit|रद्द|बरी',re.I)}      # words a report must hold before it can carry that result
# news.person knows only the year of an MLA's oath. In these states every paper of the 2026 election was sworn before the votes were counted
COUNTED=dict.fromkeys(('assam','kerala','tamil-nadu','west-bengal','puducherry'),'2026-05-04')
def after(k,x): p=k.split('|'); return COUNTED.get(p[1],x['sworn']) if p[0]=='mla' and x['sworn']=='2026-12-31' else x['sworn']
def questions():
    done=news.raw(); return {x['id']:x|{'sworn':after(k,x)} for k,x in news.waiting().items() if simple(x) and x['id'] not in done}
def send(D,result,code):
    r=json.load(open(result,encoding='utf8')) if os.path.exists(result) else {}; today=datetime.date.today().isoformat(); new=r.get('date')==today
    o=dict(at=approve.now(),day=today,ended='well' if code=='0' else 'with a problem',news=r.get('act',[]) if new else [],problems=r.get('problems',[]) if new else [],
        questions=[dict(id=i,person=x['who'],seat=x['seat'],after=x['sworn'],e=x['n']['e'],d=x['n']['d'],src=x['n']['src'],quote=x['quote']) for i,x in questions().items()],
        owner=dict(news=sum(x['id'] not in news.raw() for x in news.waiting().values())-len(questions()),counts=len(approve.waiting())))      # only how many: what they say stays on this machine
    o['news']=[a for a in o['news'] if not re.match(r'\**Needs',a)]; json.dump(o,open(D+'/report.json','w',encoding='utf8'),ensure_ascii=False,indent=1); return o
def why_not(x,a):
    """-> '' if this answer may be used"""
    if not isinstance(a,dict) or a.get('say') not in('note','drop'): return 'only note or drop'
    if not isinstance(a.get('why'),str) or not 0<len(a['why'])<=400: return 'no reason given'
    if a['say']=='drop': return ''
    d,S=a.get('on'),a.get('src')
    if not isinstance(d,str) or not re.fullmatch(r'\d{4}-\d\d-\d\d',d): return 'no day'
    try: t=news.day(d)
    except ValueError: return 'no such day'
    if t>news.today() or d<=x['sworn']: return 'the day is not between the affidavit and today'
    if x['n']['d'] and abs((t-news.day(x['n']['d'])).days)>60: return 'the day is too far from the one that was asked about'
    if not isinstance(S,list) or len(S)!=2 or not all(isinstance(u,str) and re.fullmatch(r'https://[^\s"<>]{8,400}',u) for u in S): return 'two links are needed'
    if news.firm(S[0])==news.firm(S[1]): return 'both links are from one newsroom'
    read=0; must=SAYS.get(x['n']['e'])
    for u in S:
        try: t=news.article(u)['text'] if news.allowed(u) else ''
        except Exception: t=''
        if len(t)<60: continue
        try: there=news.named(t,x['who'],12)
        except Exception: there=False
        if not there: return 'the name is not in '+news.host(u)
        if must and not must.search(t): return 'the result is not in '+news.host(u)
        read+=1
    if x['n']['e']=='convicted' and read<2: return 'a conviction needs two reports that can be opened here'
    return '' if read else 'neither report could be opened here'
def take(D):
    f=D+'/answers.json'; A=json.load(open(f,encoding='utf8')).get('answers',{}) if os.path.exists(f) else {}; Q=questions(); o=news.raw(); s=json.load(open(SRC,encoding='utf8')) if os.path.exists(SRC) else {}; L=[]
    for i,a in list(A.items())[:50]:
        if i not in Q: continue      # answered before, or not a question that may be answered here
        w=why_not(Q[i],a)
        if w: L.append(f'not used: {i}, {w}'); continue
        if a['say']=='note': o[i]=f"note {a['on']} claude"; s[i]=[[news.host(u),u] for u in a['src']]
        else: o[i]='drop claude'
        approve.log('news question settled',id=i,by='claude',say=a['say'],on=a.get('on'),src=a.get('src'),why=a['why'],who=Q[i]['who']); L.append(f"used: {i}, {a['say']}")
    for g,v in ((SRC,s),(news.OKF,o)): json.dump(v,open(g+'.t','w',encoding='utf8'),ensure_ascii=False,indent=0); os.replace(g+'.t',g)
    return L
if __name__=='__main__':
    A=sys.argv[1:]
    if A[:1]==['send'] and len(A)==4: print(len(send(*A[1:])['questions']),'questions for Claude')
    elif A[:1]==['take'] and len(A)==2: print('\n'.join(take(A[1])) or 'no new answers')
    else: sys.exit(__doc__)
