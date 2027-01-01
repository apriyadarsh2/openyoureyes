"""Reads Hindi tables from PDFs printed by Microsoft Print To PDF, in which many letters come out as codes such as 'Æ' for a half न.
Each code stands for one shape of the font (its number in the font is the code), so the text can be restored exactly. Nothing is guessed: a cell with a code that is not in the list comes back as None.
rows(path) -> list of rows, each a list of cells"""
import re,unicodedata
R='\ue000'      # a र् that is printed above the letter, after its syllable
CODE={'å':'ि','ì':'ी','ñ':'ू','ª':R,'ê':'ी'+R,'¥':'े'+R,'¦':'ें'+R,'ō':'ो'+R,'é':'ीं','¤':'ें','§':'ैं','Ō':'ों',
 '³':'क्','´':'ख्','µ':'ग्','¶':'घ्','¸':'च्','º':'ज्','Á':'ण्','Â':'त्','Å':'ध्','Æ':'न्','È':'प्','Ê':'ब्','Ì':'म्','Í':'य्','Ð':'ल्','Ó':'व्','Ô':'श्','Õ':'ष्','Ö':'स्','×':'ह्','à':'क्ष्',
 '±':'क्ष','°':'त्त','²':'ज्ञ','®':'श्र','ø':'क्र','ú':'ग्र','ý':'त्र','þ':'द्र','ÿ':'प्र','ā':'ब्र','Ă':'भ्र','ă':'म्र','Ą':'व्र','ĉ':'क्त','ň':'ध्र','ů':'ट्र','ű':'ड्र','ľ':'स्त्र',
 'Ħ':'द्ध','ĥ':'द्द','Ī':'द्म','ī':'द्य','Ĭ':'द्व','Ĳ':'श्च','ĳ':'ष्ण','ĵ':'श्व','Ķ':'ष्ट','Ę':'ट्ट','ę':'ट्ठ','Į':'प्त','Ł':'रु','ł':'रू','ò':'ु','ó':'ू','‘':"'",'’':"'",'◌':''}
C='[\u0915-\u0939\u0958-\u095f]\u093c?'; CL=f'(?:{C}\u094d)*{C}'; M='[\u093e-\u094c\u0962\u0963\u0901-\u0903]*'
HALF=''.join(k for k,v in CODE.items() if v.endswith('\u094d'))
def decode(t):
    t=re.sub('(['+HALF+']) +',r'\1',t); o=''      # no word ends in a half letter: the gap after it is only the way it was typed
    for c in t:
        if c in CODE: o+=CODE[c]
        elif c.isascii() or '\u0900'<=c<='\u097f': o+=c
        else: return None
    o=re.sub(f'ि({CL})',r'\1ि',o)                         # the short i is printed before its letters and written after them
    o=re.sub(f'({CL}{M}){R}([ंँ]?)',r'र्\1\2',o)           # the र् above is printed after its syllable and written before it
    o=o.replace('ाॅ','ॉ').replace('ाे','ो').replace('ाै','ौ')
    return None if R in o or re.search('(^|[\\s(])[\u093e-\u094d]',o) else unicodedata.normalize('NFC',re.sub(r'\s+',' ',o).strip())
def rows(path):
    import pymupdf
    d=pymupdf.open(path) if isinstance(path,str) else pymupdf.open(stream=path,filetype='pdf'); out=[]
    for p in d:
        Q=[]; last=None      # get_text() loses a mark without width at the end of a word, such as the र् of शर्मा. The record of what was drawn keeps it
        for s in p.get_texttrace():
            for u,g,(x,y),b in s['chars']:
                w=b[2]-b[0]; c=chr(u) if u not in(0xfffd,0) else chr(g) if g<0x250 else '?'
                gap=last is not None and abs(last[1]-y)<1 and w>.5 and x-last[0]>1.5 and c!=' '; Q.append((c,x+w/2,y,gap)); last=(x+w,y) if last is None or abs(last[1]-y)>=1 or w>.5 else last
        for t in p.find_tables().tables:
            for r in t.rows:
                row=[]
                for b in r.cells:
                    if not b: row.append(''); continue
                    G=[]
                    for q in Q:      # lines of the cell, from top to bottom; inside a line the order in which it was drawn
                        if b[0]-.5<=q[1]<=b[2]+.5 and b[1]<=q[2]<=b[3]+1:
                            g=next((g for g in G if abs(g[0]-q[2])<4),None)
                            if not g: g=[q[2],'']; G.append(g)
                            g[1]+=(' ' if q[3] and g[1] else '')+q[0]
                    row.append(decode(' '.join(g[1] for g in sorted(G,key=lambda g:g[0]))))
                out.append(row)
    return out
