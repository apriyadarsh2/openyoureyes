import pickle,re,json,collections,pandas as pd
I=lambda s:int(re.sub(r'[^\d]','',s) or 0)
def money(s):
    s=(s or '').strip()
    if s.lower() in('nil','0',''): return 0
    m=re.match(r'^(?:Rs\.?\s*)?((?:\d{1,3}(?:,\s*\d{2,3})*|\d+))',s); return I(m.group(1)) if m else None
def assets(k,pmin,cols):
    R=[]
    for p,rows in pickle.load(open(f'txt/{k}.pkl','rb')):
        if p+1<pmin: continue
        for r in rows:
            r2=[c for c in r]
            if re.match(r'^\d+\.?$',r2[0]) and len([c for c in r2 if c])>=len(cols)-1:
                if len(r2)!=len(cols): r2=[c for c in r2 if c!='']
                if len(r2)<len(cols)-1: print('short',k,p+1,r2); continue
                d=dict(zip(cols,r2)); d['pg']=p+1; R.append(d)
    return R
C=['sn','n','st','pc','p','mov','imm','tot','pan']
def crim(k,pmin):
    out=[];cur=None
    for p,rows in pickle.load(open(f'txt/{k}.pkl','rb')):
        if p+1<pmin: continue
        for r in rows:
            txt=[c for c in r if c]
            if not txt or txt[0].startswith('S.No'): 
                continue
            info=next((c for c in r if re.search(r'Name\s*:',c) and 'Total Cases' in c),None)
            if info:
                g=lambda a,b:(lambda m:m.group(1).strip() if m else '')(re.search(a+r'\s*:\s*(.*?)\s*'+b,info))
                cur=dict(n=g('Name','State'),st=g(r'State(?:/UT)?','(?:Constituency|Term)'),pc=g('Constituency','Party'),p=g('Party','Total Cases'),cases=I(g('Total Cases','Serious')),ser=I(g('Serious IPC','(?:Other|Serious BNS|Cases)')),oth=I((re.search(r'Other IPC\s*:\s*(\d+)',info) or [0,'0'])[1]),pend=len(re.findall(r'IPC Sections? -',(info.split('Cases (Convicted)')[0]))),pg=p+1,txt=info)
                out.append(cur)
            elif cur: cur['txt']+=' '+' '.join(txt)
    return out
if __name__=='__main__':
    A={'w2014':assets('w2014',89,C),'w2019':assets('w2019',359,C)}
    pk=pickle.load(open('txt/w2024.pkl','rb'))
    for p,rows in pk:
        if any('Movable Assets' in c for r in rows[:2] for c in r): print('2024 asset page',p+1,rows[0][:9])
        if len(rows[0])>6 and p+1>45 and p+1<75: print(p+1,rows[0][:10],rows[1][:10]) if p%5==0 else None
    A['w2024']=[r for r in assets('w2024',48,C) if r['pg']<100 and 'mov' in r]
    for k,v in A.items():
        print(k,len(v),v[0],v[-1]); print(collections.Counter(r['p'] for r in v).most_common(6)); print('dups',[x for x,c in collections.Counter((r['st'].lower(),r['pc'].lower()) for r in v).items() if c>1][:5])
    for k,p0 in(('w2014',123),('w2019',75),('w2024',150)):
        c=crim(k,p0); print(k,'crim',len(c),'serious',sum(1 for x in c if x['ser']>0),{x:c[0][x] for x in c[0] if x!='txt'},'sum cases',sum(x['cases'] for x in c)); json.dump(c,open(f'txt/{k}_crim.json','w'))
    json.dump(A,open('txt/assets.json','w'))
