"""Reads the Election Commission's affidavit portal. Standard library only. One request at a time, with a pause."""
import re,html,time,urllib.request as U,urllib.parse as Q,http.cookiejar as K
UA='OpenYourEyesBot/1.0 (public election records; checks once a day)'; H='https://affidavit.eci.gov.in'; PAUSE=1.2
class Portal:
    def __init__(s): s.o=U.build_opener(U.HTTPCookieProcessor(K.CookieJar())); s.o.addheaders=[('User-Agent',UA)]; s.t=''; s.n=0
    def get(s,url,data=None):
        for i in range(3):
            try:
                time.sleep(PAUSE if s.n else 0); s.n+=1
                return s.o.open(U.Request(url,data=Q.urlencode(data).encode() if data else None),timeout=40).read().decode('utf8','ignore')
            except Exception as e:
                if i==2: raise RuntimeError(f'ECI portal: {type(e).__name__} {e}') from e
                time.sleep(6*(i+1))
    def home(s):
        s.t=s.get(H+'/'); m=re.search(r'name="_token" value="([^"]+)"',s.t)
        if not m or 'electionType' not in s.t: raise RuntimeError('ECI portal: the search form is missing. The page has changed.')
        s.tok=m.group(1); return s
    def elections(s):
        b=re.search(r'<select id="electionType".*?</select>',s.t,re.S).group(0); return {a.strip():html.unescape(re.sub(r'\s+',' ',n)).strip() for a,n in re.findall(r'<option value="(\d[^"]*)"[^>]*>([^<]*)',b)}
    def all(s,election,state,name):
        """Every filing in one state, repeats included, and the total the portal prints. Another state's names mean the state is not in this election."""
        d={'_token':s.tok,'electionType':election,'election':election,'states':state,'phase':'','constId':'','submitName':'','search':''}; t=s.get(H+'/CandidateCustomFilter',d)
        m=re.search(r'<span>\s*([\d,]+)\s*</span>\s*</p>\s*<h4>All</h4>',t); total=int(m.group(1).replace(',','')) if m else -1; out=[]; p=1
        while True:
            c=cards(t)
            if any(x[4]!=name for x in c): return [],0
            out+=c; m=re.search(r'href="([^"]*[?&](?:amp;)?page=%d(?:&[^"]*)?)"'%(p+1),t)
            if not m or not c or p>1500: return out,total
            p+=1; u=html.unescape(m.group(1)).replace('http://','https://'); t=s.get(u if u.startswith('http') else H+u)
def cards(t):
    o=[]; f=lambda b,k:html.unescape(re.sub(r'\s+',' ',re.sub(r'<[^>]+>','',(re.search(k+r'\s*:\s*</strong>(.*?)</p>',b,re.S) or ['',''])[1]))).strip()
    for b in re.split(r'<div class="details-name">',t)[1:]:
        n=re.search(r'<h4[^>]*>(.*?)</h4>',b,re.S)
        if n: o.append((f(b,'Constituency'),html.unescape(re.sub(r'\s+',' ',re.sub('<[^>]+>','',n.group(1)))).strip(),f(b,'Party'),f(b,'Status'),f(b,'State')))
    return o
