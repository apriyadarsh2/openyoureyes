import pickle,re,json,collections
from mps import I,money,assets,C
def crim(k,a,b=999):
    parts=[]
    for p,rows in pickle.load(open(f'txt/{k}.pkl','rb')):
        if p+1<a or p+1>b: continue
        for r in rows:
            for c in r[:-1] if len(r)>=3 else r:
                if c and not re.fullmatch(r'\d+\.?',c) and c not in('S.No.','Winner Information'): parts.append(f'\x01{p+1}\x02'+c)
    t=' '.join(parts); out=[]
    ms=list(re.finditer(r'Name\s*:',t))
    for i,m in enumerate(ms):
        seg=t[m.start():ms[i+1].start() if i+1<len(ms) else m.start()+3000]; pg=re.findall('\x01(\\d+)\x02',t[max(0,m.start()-12):m.start()+1])
        s=re.sub('\x01\\d+\x02','',seg); s=re.sub(r'\s+',' ',s)
        g=re.search(r'Name\s*:\s*(.*?)\s*State\s*:\s*(.*?)\s*Constituency\s*:\s*(.*?)\s*Party\s*:\s*(.*?)\s*Total Cases\s*:\s*(\d+)\s*Serious IPC\s*:\s*(\d+)\s*Other IPC\s*:\s*(\d+)',s)
        if not g: print('  nomatch',k,pg,s[:160]); continue
        out.append(dict(n=g[1],st=g[2],pc=g[3],p=g[4],cases=int(g[5]),ser=int(g[6]),oth=int(g[7]),pg=int(pg[-1]) if pg else None))
    return out
if __name__=='__main__':
    A=json.load(open('txt/assets.json'))
    C24=['sn','n','st','pc','p','age','mov','imm','tot','pan']
    A['w2024']=[r for r in assets('w2024',43,C24) if r['pg']<=77 and re.fullmatch(r'\d+',r.get('age','x'))]
    print('2024 assets',len(A['w2024']),collections.Counter(r['p'] for r in A['w2024']).most_common(8))
    miss=set(range(1,544))-{int(r['sn'].strip('.')) for r in A['w2024']}; print('missing sn',miss)
    for k in A:
        t=[money(r['tot']) for r in A[k]]; print(k,'crorepati',sum(1 for x in t if x and x>=1e7),'avg cr',round(sum(x or 0 for x in t)/len(t)/1e7,2),'none',sum(x is None for x in t))
        bad=[(r['n'],r['mov'],r['imm'],r['tot']) for r in A[k] if None not in(money(r['mov']),money(r['imm']),money(r['tot'])) and abs(money(r['mov'])+money(r['imm'])-money(r['tot']))>2]; print('  mov+imm!=tot',len(bad),bad[:3])
    K={}
    for k,a,b,exp in(('w2014',123,237,(185,112)),('w2019',75,358,(233,159)),('w2024',110,475,(251,170))):
        K[k]=crim(k,a,b); print(k,len(K[k]),sum(x['ser']>0 for x in K[k]),'expected',exp)
    json.dump(A,open('txt/assets.json','w')); json.dump(K,open('txt/crim.json','w'))
