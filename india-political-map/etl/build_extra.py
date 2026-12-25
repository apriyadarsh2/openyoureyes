
def add(E,G,PC):
    X=[(2014,'Jamshedpur','Bidyut Baran Mahato','BJP'),(2019,'Akbarpur','Devendra Singh','BJP'),(2019,'Sasaram','Chhedi Paswan','BJP'),(2019,'Virudhunagar','Manickam Tagore, B.','INC'),(2019,'Vellore','Dm Kathir Anand','DMK')]
    import re
    for y,pc,n,p in X:
        pid=next(q['id'] for q in PC if q['n']==pc); e=dict(y=y,pid=pid,n=n,p=p,src='adr%d'%y,na=1); E.append(e)
        t=set(re.sub('[^a-z ]','',n.lower()).split())
        for k,v in G.items():
            if any(x['pid']==pid and len(t&set(re.sub('[^a-z ]',' ',x['n'].lower()).split()))>=2 for x in v): v.append(e); break
        else: G['x%s%s'%(y,pid)]=[e]
