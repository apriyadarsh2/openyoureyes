"""Checks the built site in out/: links, data files, ids, and numbers on the page. python3 scripts/check.py"""
import os,re,json,sys
import urllib.parse as Q
from concurrent.futures import ProcessPoolExecutor as P
O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','out')
def one(f):
    t=open(f,encoding='utf8').read(); bad=[]; ids=set(re.findall(r'\bid="([^"]+)"',t))
    for h in set(re.findall(r'(?:href|src|poster)="(/[^"]*)"',t)):
        p,_,fr=h.replace('&amp;','&').partition('#'); p=p.split('?')[0]; q=O+p+('index.html' if p.endswith('/') else '')
        if not os.path.exists(q): bad.append(('missing',h))
        elif fr and q.endswith('.html') and f'id="{fr}"' not in open(q,encoding='utf8').read(): bad.append(('no anchor',h))
    txt=re.sub(r'<script.*?</script>|<[^>]+>',' ',t,flags=re.S)
    for w in ('undefined','NaN','[object','null '):
        if w in txt: bad.append(('text',w))
    return (os.path.relpath(f,O),bad,t.count('<h1'))
def courts():   # an overturned or paused conviction must never be shown as a live prison term
    D=os.path.join(O,'..','data'); C=json.load(open(D+'/court.json',encoding='utf8')); A=json.load(open(D+'/accused.json',encoding='utf8')); F=json.load(open(D+'/mpcases.json',encoding='utf8')); bad=[k for k,v in A['prison'].items() if not v.strip()]
    for i,c in C.items():
        f=F[i]['2024']; t=re.sub(r'<script.*?</script>','',open(f'{O}/politicians/{i}/index.html',encoding='utf8').read(),flags=re.S); a=re.search(r'Convictions disclosed in the affidavit</dt><dd>([^<]*)',t)
        if c['k'] not in ('cleared','stayed','held','appeal') or not c['out'] or not f['conv'] or not a or a[1]!=c['head']: bad.append(i)
        if c['k'] in ('cleared','stayed') and (not c.get('url','').startswith('https://') or '<dd>Prison term' in t): bad.append(i)
        if bool(c.get('done'))!=bool(c.get('doneOut')) or any(k>=len(f['pend']) for k in c.get('done',[])): bad.append(i)
    print('court updates',len(C),'bad',bad); return bad
def people():
    """one person, one record. Two records that share a name need a decision in data/people-links.json, and nobody may win two seats of one election under two records"""
    D=os.path.join(O,'..','data'); J=lambda f:json.load(open(f'{D}/{f}',encoding='utf8')); L=J('people-links.json'); T=J('twice.json'); X=J('people.json'); bad=[]; G={}; vj=json.load(open(os.path.join(O,'..','vercel.json'),encoding='utf8')); red={r['source']:r['destination'] for r in vj['redirects']}
    nm=lambda s:' '.join(sorted(w for w in re.findall('[a-z]+',re.sub(r'\(.*?\)',' ',s.lower())) if w not in('shri','smt','dr','prof','adv','sri','kumari'))); known={frozenset(x[:2]) for x in L['different']}; ids={p['id'] for p in X}
    for p in X: G.setdefault(nm(p['n']),[]).append(p)
    for V in G.values(): bad+=[('same name, no decision',a['id'],b['id']) for i,a in enumerate(V) for b in V[i+1:] if frozenset((a['id'],b['id'])) not in known]
    bad+=[('joined, but still there',a) for a in L['same'] if a in ids]+[('joined to nobody',a) for a,b in L['same'].items() if b not in ids]+[('no redirect',a) for a in L['same'] if red.get(f'/politicians/{a}/')!=f"/politicians/{L['same'][a]}/"]
    for p in X:
        for y in {e['y'] for e in p['e']}:
            s=[e['pc'] for e in p['e'] if e['y']==y]
            if len(s)>2: bad.append(('more than two seats in one election',p['id'],y))
            if len(s)==2 and any((T['won'].get(f'{y}|{a}') or [0])[0]!=b for a,b in (s,s[::-1])): bad.append(('two seats not linked to each other',p['id'],y))
    print('people',len(X),'joined',len(L['same']),'bad',bad); print('to look at, one person in two seats:',len(T['ask'])); [print('  ',a[0],a[1],f'({a[2]})',', '.join(a[3])+':',a[4]) for a in T['ask']]; return bad
def sitemaps(F):
    """the sitemaps must list every page that was built, and nothing else"""
    S=[f for f in os.listdir(O) if re.fullmatch(r'sitemap-[a-z]+\.xml',f)]; L=[re.sub(r'^https?://[^/]+','',u) for f in S for u in re.findall('<loc>(.*?)</loc>',open(f'{O}/{f}',encoding='utf8').read())]; idx=os.path.exists(O+'/sitemap.xml') and len(re.findall('<loc>',open(O+'/sitemap.xml').read()))==len(S)
    P_={'/'+os.path.relpath(os.path.dirname(f),O)+'/' if os.path.dirname(f)!=O else '/' for f in F if f.endswith('index.html')}-{'/404/','/_not-found/'}; L=[Q.unquote(u) for u in L]; bad=sorted(set(L)^P_)[:8]
    if len(L)!=len(set(L)): bad.append('a page is listed twice')
    print('sitemaps',len(S),'pages',len(L),'bad',bad); return bad or not idx
def seats_now():
    """nobody who left a seat may be shown as holding it, and everybody elected later can be found"""
    J=lambda f:json.load(open(f'{O}/data/{f}',encoding='utf8')); N=J('current.json'); S=json.dumps(J('search.json'),ensure_ascii=False); bad=[]
    for k,x in N['ls'].items():
        if x['k']=='member' and x['n'] not in S: bad.append(('not in search',k,x['n']))
    pages={}; 
    for d,_,fs in os.walk(O+'/constituencies'):
        for f in fs:
            if f=='index.html': pages[d]=open(os.path.join(d,f),encoding='utf8').read()
    told=lambda s:sum(s in re.sub(r'<!-- -->','',t) for t in pages.values())
    for k,x in N['ls'].items():
        if x.get('n') and not told(x['n']): bad.append(('no seat page names',k,x['n']))
    print('seats that changed',len(N['ac'])+len(N['ls']),'bad',bad); return bad
if __name__=='__main__':
    F=[os.path.join(d,x) for d,_,fs in os.walk(O) for x in fs if x.endswith('.html')]
    with P(6) as e: R=list(e.map(one,F,chunksize=40))
    b=[(f,x) for f,x,_ in R if x]; h=[f for f,_,n in R if n!=1]
    print(len(F),'pages;',len(b),'with problems;',len(h),'without exactly one h1',h[:5]); print(b[:12])
    # ADR's December 2026 report has 4,084 MLAs. A seat that fell empty after it moves to "vac" with the reason and a link, and still counts towards that total here.
    ml=0; ca=0; se=0; bad=0; ann=0
    for f in os.listdir(O+'/data/m'):
        d=json.load(open(f'{O}/data/m/{f}')); ids={x[0] for x in d['seats']}|{v[0] for v in d['vac']}; ml+=len(d['seats'])+sum(len(v)>5 for v in d['vac']); ca+=sum(x[9]>0 for x in d['seats']); se+=sum(x[10]>0 for x in d['seats']); bad+=sum(k not in ids for k in d['ann'])+(len(ids)!=len(d['seats'])+len(d['vac'])); ann+=sum(map(len,d['ann'].values()))
        bad+=sum(1 for x in d['seats'] if (x[12] or x[13]) and not x[9])   # nobody without a declared case may carry a charge or conviction
    print('MLAs',ml,ca,se,'announced',ann,'bad',bad); assert (ml,ca,se,bad)==(4084,1868,1264,0)
    n=[f for f in os.listdir(O+'/data/c')]; print(len(n),'seat files'); tot={y:0 for y in ('2009','2014','2019','2024')}; win=dict(tot); dup=0
    for f in n:
        d=json.load(open(f'{O}/data/c/{f}'))
        for y,L in d.items(): tot[y]+=len(L); win[y]+=sum(c[10] for c in L); dup+=any((c[6] or 0) and not c[4] for c in L)
    print('candidates',tot,'winners',win,'convicted without a case',dup); sys.exit(bool(sitemaps(F) or seats_now() or people() or courts() or b or h or len(n)!=543 or set(win.values())!={543} or dup))
