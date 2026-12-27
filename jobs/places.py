"""Build a dated, offline directory from Ministry of Panchayati Raj LGD reports.
Run from the repository root with Python 3.12 and duckdb 2.0.1.
The public site only unpacks reviewed data. It never reads a moving 'latest' URL.
"""
from collections import defaultdict
import gzip, hashlib, json, os, re, sys, time
from pathlib import Path
from urllib.request import urlopen
import duckdb

ROOT = Path(__file__).resolve().parents[1] / "india-political-map"
OUT = ROOT / "data" / "directory"
CACHE = Path(sys.argv[1]) if len(sys.argv)>1 else Path(".lgd")
OUT.mkdir(parents=True, exist_ok=True)
CACHE.mkdir(parents=True, exist_ok=True)
GEN = "2026-12-27T074931Z.54c867ff76bf"
DATE = "2026-12-08"
BASE = "https://github.com/ramSeraph/opendata/releases/download/lgd-parquet-latest/"
INDEX_HASH = "dd44f493e58e60f310f3c5bc3825656be3c279eb9522ffd16faeb4c17faff39a"
DB = duckdb
DB.execute("SET threads=1; SET memory_limit='800MB'")
dig = lambda b: hashlib.sha256(b).hexdigest()
encode = lambda o: json.dumps(o, ensure_ascii=False, separators=(',',':')).encode()

def fetch(name, url, expected):
    assert url.startswith(BASE)
    f = CACHE / name
    if not f.exists():
        for attempt in range(4):
            try:
                with urlopen(url,timeout=90) as resp:
                    buf = resp.read()
                assert dig(buf)==expected, name
                f.write_bytes(buf)
                break
            except Exception:
                if attempt==3: raise
                time.sleep(2**attempt)
    if dig(f.read_bytes())!=expected: raise ValueError(name)
    return f

report = json.loads(fetch("metadata."+GEN+".json", BASE+"metadata."+GEN+".json", INDEX_HASH).read_bytes())
files = {}
def load(name):
    obj = report['datasets'][name]['daily']
    assert obj['observed_on']==DATE
    file = obj['file']
    path = fetch(name+'.'+file['sha256']+'.parquet',file['url'],file['sha256'])
    DB.read_parquet(str(path)).create_view(name)
    assert DB.execute(f'SELECT count(*) FROM {name}').fetchall()[0][0]==obj['rows']
    files[name] = dict(rows=obj['rows'],url=file['url'],sha256=file['sha256'])

for tab in ('states districts subdistricts villages blocks villages_by_blocks gp_mapping tlb_villages '
            'pri_local_bodies urban_local_bodies traditional_local_bodies pri_local_body_wards '
            'urban_local_body_wards statewise_ulbs_coverage').split(): load(tab)

def rows(sql): return DB.execute(sql).fetchall()
def slug(n): return n.lower().removeprefix('the ').replace(' ','-')
def clean(x): return ' '.join((x or '').split())
def code(x): return int(x or 0)
def local(n,alt): return clean(alt) if clean(alt).casefold()!=clean(n).casefold() else ''
def bycode(seq): return sorted(seq, key=lambda x:x[0])
def byname(seq): return sorted(seq,key=lambda x:(x[1].lower(),x[0]))
parts, stats = [], {}
def save(key, data):
    payload = encode([key,data])+b'\n'
    # Gzip members let the build decode one state at a time without extracting arbitrary paths.
    packed = gzip.compress(payload,compresslevel=6,mtime=0)
    parts.append(packed)
    return len(payload)

ns = {s['slug']:s['n'] for s in json.loads((ROOT/'data/states.json').read_text())}
for st, title, ut in rows('SELECT state_code,state_name,state_or_ut FROM states ORDER BY state_code::INTEGER'):
    key = slug(title)
    assert key in ns, title
    def select(tab, fields, tail=''):
        return rows(f"SELECT {fields} FROM {tab} WHERE state_code='{int(st)}' {tail}")
    districts = {int(i):[n,[],[],[]] for i,n in select('districts','district_code,district_name')}
    for i,n,d in select('subdistricts','subdistrict_code,subdistrict_name,district_code'):
        districts[int(d)][1].append([int(i),clean(n)])
    blocks = {}
    for i,n,d in select('blocks','block_code,block_name,district_code'):
        districts[int(d)][2].append([int(i),clean(n)])
        blocks[int(i)] = clean(n)
    # The same village may be served by more than one council or block.
    links, dev = defaultdict(set), defaultdict(set)
    bodies = {}
    for i,n,alt,t,p,l in select('pri_local_bodies','local_body_code,local_body_name,local_body_name_local,local_body_type_name,parent_local_body_code,local_body_type_code'):
        bodies[int(i)] = [int(i),clean(n),t.title(),code(p),int(l),local(n,alt)]
    for i,n,alt,d,m,l in select('traditional_local_bodies','local_body_code,local_body_name,local_body_name_local,district_panchayat_code,intermediate_panchayat_code,local_body_level'):
        bodies[int(i)] = [int(i),clean(n),'Traditional body · '+clean(l),code(m) or code(d),4,local(n,alt)]
    urban = {int(i):[int(i),clean(n),local(n,alt),[],[]] for i,n,alt in select('urban_local_bodies','local_body_code,local_body_name,local_body_name_local')}
    for i,d in rows(f"""SELECT DISTINCT local_body_code,district_code FROM statewise_ulbs_coverage
        WHERE local_body_code IN (SELECT local_body_code FROM urban_local_bodies WHERE state_code='{st}')"""):
        if code(d) in districts: urban[int(i)][3].append(int(d))
    for tab in ('villages_by_blocks','gp_mapping','tlb_villages'):
        for v,b,k in select(tab,"village_code,local_body_code,"+("block_code" if tab!='gp_mapping' else "'0'")):
            if code(b) in bodies or code(b) in urban: links[int(v)].add(code(b))
            if code(k) in blocks: dev[int(v)].add(code(k))
    for i,n,alt,d,s,status,category in select('villages','village_code,village_name,village_name_local,district_code,subdistrict_code,village_status,village_category'):
        i=int(i)
        districts[int(d)][3].append([i,clean(n),int(s),sorted(links[i]),sorted(dev[i]),local(n,alt),
            {'Inhabitant':0,'Un-Inhabitant':1,'Forest':2}[status],{'rural':0,'urban':1,'both':2,'unmapped':3}[category.lower()]])
    dist = []
    for d,(n,sd,bs,vs) in sorted(districts.items()):
        assert len(set(v[0] for v in vs))==len(vs)
        assert all(v[2] in {x[0] for x in sd} for v in vs)
        dist.append([d,clean(n),len(sd),len(bs),len(vs)])
        save(f'{key}/d{d}',[byname(sd),byname(bs),byname(vs)])
    # Directory ward IDs are distinct from election ward numbers. Do not infer occupants.
    # Do not publish PRI descriptions, which can mention houses, households or addresses.
    wards = defaultdict(list)
    for b,i,num in select('pri_local_body_wards','local_body_code,ward_code,ward_number'):
        assert int(b) in bodies
        wards[int(b)].append([int(i),clean(num)])
    for b,i,num,name in select('urban_local_body_wards','local_body_code,ward_code,ward_number,ward_name'):
        # The ward report still includes two bodies absent from the master report.
        if int(b) not in urban:
            assert int(b) in (264766,276403)
            continue
        name = clean(name)
        if re.search(r'@|\d{9}|\bhouse\b|\bh\.no',name,re.I): name=''
        urban[int(b)][4].append([int(i),clean(num),name])
    def wardkey(w):
        digits = re.search(r'[0-9]+',w[1])
        return (int(digits[0]) if digits else 100000,w[1],w[0])
    shards=defaultdict(dict)
    for b in sorted(wards):
        shards[b//1000][b] = sorted(wards[b],key=wardkey)
    for i,shard in shards.items(): save(f'{key}/w{i}',shard)
    for t in urban.values():
        t[3].sort()
        t[4].sort(key=wardkey)
    save(f'{key}/towns',byname(urban.values()))
    # Bodies link to their district or intermediate parent by code, including shared names.
    for b,l in bodies.items(): l.append(len(wards.get(b,[])))
    save(f'{key}/councils',byname(bodies.values()))
    save(f'{key}/blocks',byname([[i,n] for i,n in blocks.items()]))
    u=sum(len(t[4]) for t in urban.values())
    p=sum(map(len,wards.values()))
    stats[key] = dict(name=ns[key],code=int(st),ut=ut=='U',districts=byname(dist),subdistricts=sum(d[2] for d in dist),
                      blocks=len(blocks),villages=sum(d[4] for d in dist),towns=len(urban),urbanWards=u,
                      panchayats=sum(l[4]==3 for l in bodies.values()),traditional=sum(l[4]==4 for l in bodies.values()),
                      pri=sum(l[4]<4 for l in bodies.values()),priWards=p)
    print(key,len(dist),stats[key]['villages'],u,p,flush=True)
assert set(stats)==set(ns)
for k,t in [('villages','villages'),('subdistricts','subdistricts'),('towns','urban_local_bodies'),
            ('pri','pri_local_bodies'),('traditional','traditional_local_bodies'),('priWards','pri_local_body_wards'),
            ('urbanWards','urban_local_body_wards')]:
    assert sum(x[k] for x in stats.values())==files[t]['rows']-(16 if k=='urbanWards' else 0), k
assert sum(len(x['districts']) for x in stats.values())==files['districts']['rows']
blob=b''.join(parts)
chunks=[]
for i in range(0,len(blob),1500000):
    data=blob[i:i+1500000]
    f='places-%02d.gz.part'%len(chunks)
    (OUT/f).write_bytes(data)
    chunks.append([f,dig(data)])
(OUT/'states.json').write_bytes(encode(stats))
(OUT/'manifest.json').write_bytes(encode(dict(date=DATE,generation=GEN,files=files,chunks=chunks,summary=dig(encode(stats)),parts=len(parts))))
print(len(parts),'files',len(blob),'compressed bytes')
