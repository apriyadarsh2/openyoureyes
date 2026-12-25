import re,glob,json,collections
F={1951:'1st',1957:'2nd',1962:'3rd',1967:'4th',1971:'5th',1977:'6th',1980:'7th',1984:'8th',1989:'9th',1992:'10th',1996:'11th',1998:'12th',1999:'13th',2004:'14th'}
SUM={1967,1984,1989,1996}
I=lambda s:int(re.sub(r'[^\d]','',s) or 0)
def summ(y,t):
    out=[]
    for b in re.split(r'CONSTITUENCY DATA - SUMMARY',t)[2 if y!=0 else 1:]:
        st=re.search(r'STATE/UT\s*:\s*(.+?)\s{2,}',b); c=re.search(r'CONSTITUENCY\s*:\s*(.+?)\s{2,}NO\s*:\s*(\d+)',b)
        if not c: continue
        el=re.search(r'II\. ELECTORS.*?3\. TOTAL\s+(.*?)\n',b,re.S); vo=re.search(r'III\. ELECTORS WHO.*?3\. TOTAL\s+(.*?)\n',b,re.S)
        va=re.search(r'2\. VALID\s+(\d+)',b); co=re.search(r'4\. CONTESTED\s+(.*?)\n',b)
        w=re.search(r'Winner\s*:?\s+(\S+(?: \S+)*)\s{2,}(\S.*?)\s{2,}(\d+)',b); r=re.search(r'Runner up\s*:?\s+(\S+(?: \S+)*)\s{2,}(\S.*?)\s{2,}(\d+)',b)
        m=re.search(r'MARGIN\s*:?\s+(\d+)',b)
        last=lambda g:I(g.group(1).split()[-1]) if g and g.group(1).split() else None
        cands=[]
        for z in (w,r):
            if z: cands.append(dict(n=z.group(2).strip(),p=z.group(1),v=I(z.group(3))))
        d=re.search(r'POLLING\s+COUNTING.*?\n\s+(\d\d-\d\d-\d{4})',b,re.S)
        out.append(dict(year=y,state=st.group(1).strip() if st else '',no=int(c.group(2)),pc=c.group(1).strip(),seats=1,electors=last(el),voters=last(vo),valid=I(va.group(1)) if va else None,contested=last(co),cands=cands,margin=I(m.group(1)) if m else None,raw=None if w else re.search(r'VII\. RESULT.*',b,re.S).group(0)[:300] if 'VII. RESULT' in b else b[-300:]))
    return out
def det(y,t):
    i=[m.start() for m in re.finditer(r'DETAILED RESULTS',t)]
    s=re.search(r'\n[^\n]*DETAILED RESULTS\s*\n\s*(No\.|VALID)|VALID VOTES POLLED\s*\n\s*No\.',t); t=t[s.start():]
    out=[];state='';cur=None;prev=''
    for L in t.split('\n'):
        if not L.strip(): continue
        m=re.match(r'\s*Constituency\s*:?\s*(\d+)\s*\.?\s+(.+?)(?:\s{2,}NUMBER OF SEATS\s+(\d+))?\s*$',L)
        if m:
            cur=dict(year=y,state=state,no=int(m.group(1)),pc=m.group(2).strip(),seats=int(m.group(3) or 1),electors=None,voters=None,valid=None,cands=[]); 
            # page-continued header
            if out and out[-1]['no']==cur['no'] and out[-1]['state']==state and out[-1]['valid'] is None: cur=out[-1]
            else: out.append(cur)
            continue
        m=re.match(r'\s*ELECTORS\s*:\s*(\d*)\s+VOTERS\s*:\s*(\d*)\s+POLL PERCENTAGE\s*:\s*([\d.]*)%?\s+VALID VOTES\s*:?\s*(\d*)',L)
        if m and cur: cur.update(electors=I(m.group(1)) or None,voters=I(m.group(2)) or None,poll=float(m.group(3) or 0),valid=I(m.group(4)) or 0); continue
        m=re.match(r'\s*(\d+)\s*\.\s+(.+?)\s{2,}(?:([MFO])\s+)?([A-Z][\w()&.-]*)\s+(?:RETURNED UNCONTESTED|0\s+#Num!)',L)
        if m and cur:
            if 'RETURNED' in L or not cur['cands']: cur['cands'].append(dict(n=m.group(2).strip(),s=m.group(3),p=m.group(4),v=0,unc=1))
            continue
        if y==2004:
            m=re.match(r'\s*(\d+)\s*\.\s+(.+?)\s+([MFO])\s+(\d+)?\s+(GEN|SC|ST)?\s+(\S+)\s+(\d+)\s+(\d+)\s+(\d+)\s*$',L)
            if m and cur: cur['cands'].append(dict(n=m.group(2).strip(),s=m.group(3),a=int(m.group(4) or 0),p=m.group(6),v=int(m.group(9)))); continue
            m=re.match(r'\s*TOTAL:\s+(\d+)\s+(\d+)\s+(\d+)',L)
            if m and cur: cur['valid']=int(m.group(3)); continue
        else:
            m=re.match(r'\s*(\d+)\s*\.\s+(.+?)\s+(?:([MFO])\s+)?(\S+(?: ?\([A-Z .&-]+\))?)\s+(\d+)\s+([\d.]+)%\s*$',L)
            if m and cur: cur['cands'].append(dict(n=m.group(2).strip(),s=m.group(3),p=m.group(4),v=int(m.group(5)))); continue
        s=L.strip()
        if re.match(r'^[A-Za-z&.\s-]+$',s) and not re.search(r'GENERAL ELECTION|DETAILED|Election Commission|CANDIDATE|VALID VOTES',s) and (re.match(r'^\S',L) if y==2004 else re.match(r'^\s{30,}',L)):
            state=s; continue
        prev=L
        und.setdefault(y,[]).append(L)
    return out
def success(t):
    i=[m.start() for m in re.finditer('LIST OF SUCCESSFUL CANDIDATES',t)]
    out=[];st='';no=None
    for k in i:
        for L in t[k:t.find('rptListSuccessful',k)].split('\n')[1:]:
            m=re.match(r'^\s{3,}(\d+)\.\s+(\S.*?)\s{2,}(\S.*?)\s{2,}(\S+)\s*$',L)
            if m: no=int(m[1]); out.append([st,no,m[3],m[4]]); continue
            m=re.match(r'^\s{36,}(\S.*?)\s{2,}(\S+)\s*$',L)
            if m and 'WINNER' not in L: out.append([st,no,m[1],m[2]]); continue
            if re.match(r'^[A-Z][A-Za-z &.]+$',L.rstrip()): st=L.strip()
    return out
und={};ALL=[]
if __name__=='__main__':
    for y,p in F.items():
        t=open(glob.glob(p+'_GE*.txt')[0]).read()
        o=summ(y,t) if y in SUM else det(y,t); ALL+=o
        seats=sum(c['seats'] for c in o); empt=[c for c in o if len(c['cands'])<1]
        bad=[c for c in o if y not in SUM and c['valid'] and sum(k['v'] for k in c['cands'])!=c['valid']]
        w=collections.Counter(k['p'] for c in o for k in sorted(c['cands'],key=lambda k:-k['v'])[:c['seats']])
        print(y,'PCs',len(o),'seats',seats,'states',len({c['state'] for c in o}),'empty',[(c['state'],c['pc']) for c in empt][:6],'sum!=valid',len(bad),[(c['pc'],sum(k['v'] for k in c['cands'])-c['valid']) for c in bad][:4],w.most_common(7))
        u=[l.strip() for l in und.get(y,[]) if not re.search(r'rptDet|GENERAL ELECTIONS - INDIA|No\.|Election Commission|DETAILED',l)]
        if u: print('   unparsed',len(u),u[:7])
        if y in SUM and empt: print(empt[0]['raw'])
    json.dump(ALL,open('ge_hist.json','w'))
