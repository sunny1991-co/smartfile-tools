# deep.py ADD FILES...: merges added lines ("+" groups), two new parts and two questions into the lessons of FILES
import re,sys
add={};c=None
for l in open(sys.argv[1],encoding='utf8').read().split('\n'):
    l=l.strip()
    if not l:continue
    if l[0]=='@':c=add[l[1:]]={'g':[],'p':[],'q':[]}
    elif l=='+':c['g'].append([])
    elif l[0]=='#':c['p'].append([l])
    elif l[0]=='?':c['q'].append(l)
    elif c['p']:c['p'][-1].append(l)
    else:c['g'][-1].append(l)
done=set()
for f in sys.argv[2:]:
    L=open(f,encoding='utf8').read().split('\n');out=[];a=None;n=-1
    def close():
        global n
        if a and 0<=n<len(a['g']):out.extend(a['g'][n])
    for l in L:
        if l.startswith('@'):
            if a:out.extend(a['q'])
            a=add.get(l[1:].split('|')[0]);n=-1
            if a:done.add(l[1:].split('|')[0]);assert len(a['g'])+len(a['p'])==8 and len(a['q'])==2,l
        elif a and l.startswith('#'):close();n+=1
        elif a and l.startswith('~'):
            close();n=99
            for p in a['p']:out.extend(p)
        elif a and not l.strip():continue
        out.append(l)
    if a:out.extend(a['q'])
    open(f,'w',encoding='utf8').write('\n'.join(out).rstrip('\n')+'\n')
print('merged',len(done),'left',set(add)-done)
