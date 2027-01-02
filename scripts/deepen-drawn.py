"""Deepens chapters drawn in site/assets/lessons.js: deepen-drawn.py FILE.json  {id: [[2 lines for each of 6 parts], [[title, board, 6 lines], x2]]}"""
import json,re,sys
from pathlib import Path
p=Path(__file__).resolve().parents[1]/'site/assets/lessons.js';t=open(p,encoding='utf8').read()
A=json.load(open(sys.argv[1],encoding='utf8'))
J=lambda x:json.dumps(x,ensure_ascii=False)
for id,(add,new) in A.items():
    s=t.index('{id:"%s"'%id);e=t.index(' points:[',s);b=t[s:e];i=iter(add)
    def f(m):
        ls=json.loads('['+m[1]+']');assert len(ls)==4;return 'lines:'+J(ls+next(i))+','
    b,n=re.subn(r'lines:\[(.*?)\],(?=\n)',f,b);assert n==6,(id,n)
    k=b.rindex(']');b=b[:k].rstrip()+''.join(',\n {title:%s,board:%s,lines:%s}'%(J(a),J(c),J(l)) for a,c,l in new)+b[k:]
    for a,c,l in new: assert len(l)==6
    t=t[:s]+b+t[e:]
open(p,'w',encoding='utf8').write(t)
