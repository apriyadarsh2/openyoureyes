import pymupdf,sys,re,json,glob
def tables(path,pages=None):
    d=pymupdf.open(path)
    for i in (pages or range(len(d))):
        for t in d[i].find_tables().tables:
            yield i,[[re.sub(r'\s+',' ',(c or '')).strip() for c in r] for r in t.extract()]
P={'w2014':glob.glob('data/2014 Loksabha/Winners*')[0],'w2019':glob.glob('data/2019 Loksabha/*Winners*')[0],'w2024':glob.glob('data/2024 Loksabha/*Winning*')[0],'rs2026':glob.glob('data/rajyasabha/*')[0],'perf2019':glob.glob('data/2019 Loksabha/*Performance*')[0],'perf2014':glob.glob('data/2014 Loksabha/Performance*')[0],'com2024':glob.glob('data/2024 Loksabha/*Council*')[0]}
if __name__=='__main__':
    import pickle
    k=sys.argv[1]; out=list(tables(P[k])); pickle.dump(out,open(f'txt/{k}.pkl','wb'))
    last=None
    for i,r in out:
        h=tuple(r[0]); 
        if h!=last and (not last or len(h)!=len(last) or not h[0][:2].strip('.').isdigit()): print(k,i+1,len(r),h,'|',r[1] if len(r)>1 else '')
        last=h
