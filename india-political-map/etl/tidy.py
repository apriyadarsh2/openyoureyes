"""Last step: small spacing fixes in people's names (Dr.Murli -> Dr. Murli)."""
import json,glob,re
O='/home/claude/oye/'
f=lambda s:re.sub(r'\b(Dr|Adv|Smt|Prof|Shri|Col|Gen)\.(?=[A-Z])',r'\1. ',s)
n=0
for p in glob.glob(O+'data/*.json')+glob.glob(O+'public/data/**/*.json',recursive=True):
    s=open(p).read(); t=f(s)
    if t!=s: n+=1; json.loads(t); open(p,'w').write(t)
print('tidied files',n)
