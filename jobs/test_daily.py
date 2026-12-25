"""python3 jobs/test_daily.py [--site DIR]   Offline checks, including broken pages."""
import sys,os,json,shutil,tempfile
H=os.path.dirname(os.path.abspath(__file__)); src=sys.argv[sys.argv.index('--site')+1] if '--site' in sys.argv else H+'/../india-political-map'
T=tempfile.mkdtemp(); shutil.copytree(src+'/public/data/m',T+'/public/data/m'); shutil.copytree(src+'/public/data/filed',T+'/public/data/filed'); shutil.copy(src+'/public/data/lookup.json',T+'/public/data/'); os.makedirs(T+'/data'); shutil.copy(src+'/data/mlastates.json',T+'/data/')
sys.argv=['x','--site',T]; sys.path.insert(0,H); import daily as d,eci
ok=lambda n,c:(print('ok  ' if c else 'FAIL',n),BAD.append(n) if not c else None); BAD=[]
read=lambda p:json.load(open(T+'/public/data/'+p)); reset=lambda:(d.act.clear(),d.info.clear(),d.err.clear())
# names
ok('same person, extra words',d.strong('Dr. Baljit Kaur','Baljit Kaur')); ok('shared surname is not a match',not d.strong('Virendra Singh Rana','Rakesh Singh Rana')); ok('shared surname is not a match (2)',not d.strong('Dilip Singh Rawat','Kuldeep Singh Rawat')); ok('common words alone never match',not d.strong('Singh Kumar','Kumar Singh'))
# announced names
row=lambda s,p,n:f'|[[{s} Assembly constituency|{s}]]\n|{{{{Party name with color|{p}}}}}\n|{n}\n|-\n'
f=read('m/punjab.json'); sn={s[0]:s[1] for s in f['seats']}; base=[(sn[k],'Aam Aadmi Party',a[0]) for k,X in f['ann'].items() for a in X]
wiki=lambda R:'==Candidates==\n{|\n'+''.join(row(*r) for r in R)+'|}\n==Polls==\n'
def go(w): 
    reset(); d.ST={'punjab':('Punjab','S19')}; d.get=lambda u:json.dumps({'parse':{'wikitext':w}}); d.parties()
go(wiki(base)); ok('no change, nothing proposed',not d.act and not d.err)
go(wiki([(a,b,'Test Person Xyz' if a=='Dhuri' else n) for a,b,n in base])); ok('a changed name is proposed',len(d.act)==1 and 'Test Person Xyz' in d.act[0]); ok('a new name never inherits the MLA’s record',[a for a in read('m/punjab.json')['ann']['dhuri']][0][3]==0)
go(wiki(base[:20])); ok('mass disappearance is refused',d.err and len(read('m/punjab.json')['ann'])>=116)
go('==Candidates==\nnothing here\n==Polls=='); ok('an empty page changes nothing',not d.act and len(read('m/punjab.json')['ann'])>=116)
go(wiki(base+[('Nowhere Nagar','Aam Aadmi Party','Some One')])); ok('an unknown seat is reported',any('Nowhere' in e for e in d.err))
# filings
class P:
    def __init__(s,rows,total,el): s.r,s.t,s.e=rows,total,el
    def home(s): return s
    def elections(s): return s.e
    def all(s,k,c,n): return s.r,s.t
def file(rows,total,el={'40-AC-GENERAL-3-70':'General Election JAN-MAR-2027'}): reset(); d.state['elections']=['1']; d.eci.Portal=lambda:P(rows,total,el); d.filings()
R=[('DHURI','BHAGWANT MANN','Aam Aadmi Party','Accepted','Punjab'),('JALANDHAR CANTT','A B C','Independent','Applied','Punjab')]
file(R,3); ok('an incomplete read is not saved',d.err and not read('filed/punjab.json')['rows'])
file(R,2); q=read('filed/punjab.json')['rows']; ok('filings are saved by seat',q.get('dhuri')==[['Bhagwant Mann','AAP','Accepted']] and len(q)==2); ok('a new election is announced',any('New election' in a for a in d.act))
file(R,2,{'1':'x'}); ok('no 2027 election, no action',not d.act)
file(R+[('ATLANTIS','X Y Z','Independent','Applied','Punjab')],3); ok('an unknown seat in a filing is reported',any('ATLANTIS' in e for e in d.err))
# the job may never touch cases, convictions or money
a=json.load(open(src+'/public/data/m/punjab.json'))['seats']; ok('MLA records are untouched',a==read('m/punjab.json')['seats'])
import importlib; E=importlib.reload(eci)
class Q(E.Portal):
    def get(s,u,data=None): return s.page
def raises(page):
    q=Q(); q.page=page
    try: q.home(); return False
    except RuntimeError: return True
ok('a changed portal page is an error, not silence',raises('<html>under maintenance</html>'))
good='<input name="_token" value="t"><select id="electionType"><option value="40-AC-GENERAL-3-70">Assembly 2027</option></select>'
ok('a normal portal page is read',not raises(good) and (lambda q:(setattr(q,'page',good),q.home().elections())[1])(Q())=={'40-AC-GENERAL-3-70':'Assembly 2027'})
shutil.rmtree(T); print('\n%d failed'%len(BAD)); sys.exit(bool(BAD))
