"""What eGramSwaraj prints is typed in by each panchayat, so its lists also hold filler ("abcd", "ward member", "khali jagya"),
members marked as dead, and officials. clean() keeps the people. A name is judged as a whole: Khali Pradhan and Panch Deo Saw are real people."""
import re,collections
NUM='one two three four five six seven sevan eight nine ten eleven twelve i ii iii iv v vi vii viii ix x xi xii xiii xiv xv'.split()
VOC=set('ward word wordno wardno vord warad no number seat sit bethak empty blank vacant vacent vacancy vacancies khali khaali jagya chhe hai rikt rikta reserve reserved name none null nil nill unknown test testing dummy shri shree smt mr mrs ms and is this in er group panch panchayat gram upa up vice deputy talati vahivatdar pradhan mukhiya upsarpanch death died expired resign resigned non elected not available candidate election contest segment vancy gp president wardmember surpanch sc st obc sst'.split()+NUM)
LIKE=re.compile(r'(m+[ae]?m[ae]?n?m?b[ae]r+i*|memb[ae]?|sh?[ae]?bh[ay]*[aey]|sarpa?n?ch|sarpanche?|(one|two|three|four|five|six|seven|eight|nine|ten)[a-z]?|theree|fopur|ward(one|two|three|four|five|six|seven|eight|nine|ten)|x+y+[xz]+|abc[a-f]{0,3}|name+|blan?k)$')
REAL={'pradhan','mukhiya','panch','panchayat','jagya','khali','president','st','i','v','x','up','er','is','in'}      # these alone can also be a person's name, so another filler word must stand beside them
PHRASE=re.compile(r"\b(no|not|non)\b.*\b(ward|wards|m[ae]mb[ea]r|elect\w*|av\w*bl\w*|avel\w*|abil\w*|aviai\w*|applic\w*|candidates?|sarpanch|win|filling)\b|\b(khali|empty|vacent|vacant)\b.*\b(jagya|bethak|seat|sit|vord|ward)\b|\b(jagya|bethak|seat|ward)\b.*\b(khali|empty|vacent|vacant)\b|^as per election|^election nahi|^candidate death|^nill? death|^khali hai|^no contest|^there is ")
OFFICE=re.compile(r'\b(tdo|bdo|b\.d\.o|t\.d\.o|taluka panchayat|panchayat sa+chiw|panchayat sachiv)\b'); DEAD=re.compile(r'^late\s+\S|\S\s+(death|expired|late|died)$')
ROWS=('qwertyuiop','asdfghjkl','zxcvbnm'); RUN='|'.join({t[i:i+4] for r in ROWS for t in (r,r[::-1]) for i in range(len(t)-3)})       # four neighbouring keys in a row
KEYS=re.compile(r'^(nsjsj|gdfg|heyeye|lklsk|xyx$|asd$)|(.)\2{3,}|^(.)\3{2,}$')
MASH=re.compile(RUN+'|[bcdfghjklmnpqrstvxz]{6,}|^[^aeiouyw]{3,}$'); KIN=re.compile('(bh?ai|ben|sinh|singh|kumar|devi|bh)$')     # w counts as a vowel: Bodo names use it so
def filler(n,gp=''):
    """-> why this is not a sitting member's name, or ''"""
    x=re.sub(r'\s+',' ',re.sub(r'[^\w\s]|_',' ',n.lower())).strip(); W=x.split()
    if not W or not re.search(r'[^\W\d]',x): return 'filler'
    if OFFICE.search(n.lower()): return 'official'
    if DEAD.search(x) and not all(w in VOC for w in W): return 'dead'
    if PHRASE.search(x) or any(KEYS.search(w) for w in W): return 'filler'
    ok=lambda w:w in VOC or w.isdigit() or bool(LIKE.match(w)); hard=[w for w in W if ok(w) and w not in REAL and w not in NUM[-15:]]; G=set(re.findall(r'\w+',gp.lower()))
    if hard and all(ok(w) or len(w)==1 for w in W): return 'filler'
    if len(W)==1 and (W[0] in ('khali','panch','panchayat','president') or W[0] in NUM[:14]): return 'filler'
    if any(re.match(r'(sarpa?nch|talati)$',w) for w in W) and all(ok(w) or w in G for w in W): return 'filler'      # "Sarpanch Dawapura" in Dawapura
    L=[w for w in W if len(w)>2]
    if x.isascii() and L and len(L)>=len(W)/2 and all(MASH.search(w) and not KIN.search(w) for w in L): return 'filler'      # keys pressed at random. One good word saves the name: slips like Vallbhbhai are real people
    return ''
OFFICIAL=re.compile(r'talati|vahivatdar|administrator|secretary|sachiv|director|special officer|gram ?sevak|clerk|development officer',re.I)
ELECTED=re.compile(r'member|sarpanch|panch|pradhan|president|chair|charman|mukhiya|adhyaksh|sadasya|gaon ?bura|councillor|shilpa o|nari o|krishi o|sikha o|artha o',re.I)
def clean(M,gp='',tally=None):
    """rows [name,post,ward] of one panchayat -> the rows to show. tally counts what was left out and why"""
    t=tally if tally is not None else collections.Counter(); t['all']+=len(M); o=[]
    for n,p,w in M:
        y=filler(n,gp)
        if y: t[y]+=1
        else: o.append([n,p,w])
    low=lambda n:re.sub(r'\W+',' ',n.lower()).strip(); c=collections.Counter(low(n) for n,_,w in o if w)
    if any(v>3 for v in c.values()): k=len(o); o=[r for r in o if c[low(r[0])]<4 or not r[2]]; t['one name in many wards']+=k-len(o)     # nobody holds four wards
    # an official's title on a person with one ward of their own is a slip in the portal: the ward is shown, not the title
    F=[r for r in o if OFFICIAL.search(r[1])]; f=collections.Counter(low(r[0]) for r in F); r_=[]
    for r in o:
        if not OFFICIAL.search(r[1]): r_.append(r)
        elif r[2] and f[low(r[0])]==1 and len(f)>1: r_.append([r[0],'',r[2]]); t['title removed']+=1
        else: t['official']+=1
    return r_
def doubt(posts,tally):
    """-> why a new state should wait for a person, or ''"""
    n=sum(posts.values()) or 1; odd=[(p,k) for p,k in posts.most_common() if not ELECTED.search(p) or OFFICIAL.search(p)]; k=sum(v for _,v in odd)
    if k>.2*n: return f"{100*k//n}% of the posts do not look elected ({', '.join(p for p,_ in odd[:3])})"
    j=tally['filler']+tally['one name in many wards']
    if j>.1*n: return f'{100*j//n}% of the names are filler'
    return ''
