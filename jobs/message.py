"""Turns result.json into one short Telegram message, or nothing. It does not repeat yesterday's news: only every third day if still waiting."""
import json,re,sys,hashlib,os,datetime
r=json.load(open(sys.argv[1])); desk=len(sys.argv)>4 and sys.argv[4]=='1'; mem=sys.argv[2]; pub=len(sys.argv)>3 and sys.argv[3]; old=json.load(open(mem)) if os.path.exists(mem) else {}
act=[x.replace('Needs a check.','Needs your decision.',1) for x in r['act'] if not (desk and x.startswith('**Needs a check.'))]; bad=r['problems']      # what is left out went to Claude's desk (desk.py)
k=hashlib.sha256(json.dumps([act,bad],ensure_ascii=False).encode()).hexdigest(); today=datetime.date.fromisoformat(r['date'])
quiet=old.get('key')==k and (today-datetime.date.fromisoformat(old['date'])).days<3
if not act and not bad:
    if today.weekday()==0 and old.get('ok')!=r['date']: print('OpenYourEyes: a quiet week. All sources read, nothing new.')
    json.dump({'ok':r['date']},open(mem,'w')); sys.exit()
if quiet: sys.exit()
plain=lambda s:re.sub(r'\[([^\]]+)\]\(([^)]+)\)',r'\1 \2',re.sub(r'\s*\n\s*-\s*',' ',s)).replace('**','').replace('`','')
L=['OpenYourEyes, '+today.strftime('%-d %B')]
ask=[x for x in act if re.match(r'\**(Needs your|Village list held back)',x)]; new=[x for x in act if x not in ask]; more=lambda A:[f'…and {len(A)-8} more'] if len(A)>8 else []
if new: L+=['','New, and now on the site:' if pub=='1' else f'New, saved, and on the site on {pub}:' if pub else 'Noticed:']+['• '+plain(x)[:260] for x in new[:8]]+more(new)
if ask: L+=['','Waiting for you, not on the site:']+['• '+plain(x)[:420] for x in ask[:8]]+more(ask)
if bad: L+=['','Could not be checked:']+['• '+plain(x)[:220] for x in bad[:5]]
print('\n'.join(L)); json.dump({'key':k,'date':r['date']},open(mem,'w'))
