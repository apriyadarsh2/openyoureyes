import re,unicodedata
def sl(s):
    s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower().replace('&',' and ')
    return re.sub(r'[^a-z0-9]+','-',s).strip('-')
