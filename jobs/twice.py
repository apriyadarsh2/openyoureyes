"""One person, two constituencies. The law lets one person stand in two seats at the same election, and no more than two (section 33(7), Representation of the People Act, 1951).
Each seat has its own sworn paper, so the figures should agree. This finds such pairs among the people who have filed, in any of the states:
  pairs()   the same full name and party in exactly two seats: taken as one person who filed twice
  many()    the same full name and party in three seats or more: they cannot all be one person, so a person must look
  clash()   the case count already read for the other seat, if it differs from the new one. Then even a zero waits for approval (approve.py)
Independents share common names and have no party to compare, so they are never paired here."""
import re
DROP={'shri','smt','dr','prof','adv','sri','kumari','mr','mrs'}; GONE={'rejected','withdrawn'}
nm=lambda s:' '.join(sorted(w for w in re.findall('[a-z]+',re.sub(r'\(.*?\)',' ',s.lower())) if w not in DROP))
def groups(filed):
    """filed: {state slug: rows of data/filed/STATE.json}. -> {(name, party): [(state, seat, row)]}"""
    G={}
    for st,rows in filed.items():
        for seat,L in rows.items():
            for r in L:
                k=nm(r[0])
                if r[1]!='IND' and r[1].lower()!='independent' and len(k.split())>1 and r[2].lower() not in GONE: G.setdefault((k,r[1]),{}).setdefault((st,seat),r)      # several papers for one seat are one filing
    return {k:[(st,seat,r) for (st,seat),r in v.items()] for k,v in G.items() if len(v)>1}
pairs=lambda filed:{k:v for k,v in groups(filed).items() if len(v)==2}
many=lambda filed:{k:v for k,v in groups(filed).items() if len(v)>2}
def other(filed,st,seat,n,p):
    """the same person's filing in the other seat, or None"""
    v=pairs(filed).get((nm(n),p),[]); return next(((s,i,r) for s,i,r in v if (s,i)!=(st,seat)),None) if any((s,i)==(st,seat) for s,i,_ in v) else None
def clash(filed,held,st,seat,n,p,fig):
    """-> (state, seat, figures) of the other paper if it says something else, live or still waiting. held: state['held']"""
    o=other(filed,st,seat,n,p)
    if not o: return None
    s,i,r=o; f=r[3] if len(r)>3 else held.get('|'.join((s,i,r[0],r[1])))
    return (s,i,f) if f and (f['c'],f.get('v') or 0)!=(fig['c'],fig.get('v') or 0) else None
