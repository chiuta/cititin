import re,glob,os,sys,unicodedata,collections,json
F=sys.argv[1]; apply='--apply' in sys.argv
def norm(s): return unicodedata.normalize('NFKD',s.lower()).encode('ascii','ignore').decode()
STOP=set('citit bine gasit spectacol teatru despre pentru seara noaptea dintre orb voyager sonete'.split())
lines=open(F,encoding='utf8').read().split('\n')
imgs=[];n=0
for i,l in enumerate(lines):
    m=re.match(r'⟦IMG (.*?) \| (.*?)⟧',l)
    if m:
        n+=1
        # fisiere: ordinea in zip = ordinea cheilor unice in prima aparitie; refacem din images.tsv
        imgs.append((i,m.group(1).split('?')[0]))
tsv=[l.split('\t') for l in open('content/media/fb/images.tsv',encoding='utf8').read().split('\n')[1:]]
keymap={r[1]:r[0].split('/')[1] for r in tsv}  # cheie->fisier
posts={}
for f in glob.glob('content/posts/*.md'):
    t=open(f,encoding='utf8').read()
    m=re.search(r'^title: (.*)$',t,re.M);d=re.search(r'^date: (.*)$',t,re.M)
    toks={w for w in re.findall(r'[a-z0-9]{4,}',norm(m.group(1))) if w not in STOP}
    posts[f]=(m.group(1),toks,t)
df=collections.Counter(w for _,(a,tk,_) in posts.items() for w in tk)
res=collections.defaultdict(list)
for idx,(i,key) in enumerate(imgs):
    if key not in keymap: continue
    end=imgs[idx+1][0] if idx+1<len(imgs) else i+12
    win=norm(' '.join(lines[i+1:min(end,i+14)]))
    best=None;bs=0
    for f,(ti,tk,_) in posts.items():
        sc=sum(1.0/df[w] for w in tk if w in win)
        hits=sum(1 for w in tk if w in win)
        if hits>=2 or (hits==1 and len(tk)<=2 and sc>=0.34):
            if sc>bs:best,bs=f,sc
    if best: res[best].append(keymap[key])
for f,v in sorted(res.items()): print(posts[f][0][:60],len(v),v[:4])
print(len(res),'posturi',sum(len(v) for v in res.values()),'imagini')
json.dump(res,open('/tmp/fbmap.json','w'))
if apply:
    CAP=8; done=0; nimg=0
    for f,v in res.items():
        v=list(dict.fromkeys(v))
        if len(v)>CAP: continue
        title=posts[f][0].strip('"“”')
        slug=os.path.basename(f)[:-3]
        gal='\n\n'+'\n\n'.join(f'![{title}](/media/fb/{x})' for x in v)+'\n'
        for p in [f]+[f'content/i18n/{l}/posts/{slug}.md' for l in('en','fr')]:
            if not os.path.exists(p): continue
            t=open(p,encoding='utf8').read()
            if '/media/fb/' in t: continue
            if p==f and not re.search(r'^cover:',t,re.M):
                t=re.sub(r'^(title: .*)$',r'\1\ncover: /media/fb/'+v[0],t,1,flags=re.M) if False else t.replace('\n---\n','\ncover: /media/fb/'+v[0]+'\n---\n',1)
            t=t.rstrip('\n')+gal
            open(p,'w',encoding='utf8').write(t)
        done+=1;nimg+=len(v)
    print('aplicat',done,'posturi',nimg,'imagini')
if '--rest' in sys.argv:
    have=set(re.findall(r'/media/fb/(\d+\.\w+)',' '.join(open(f,encoding='utf8').read() for f in glob.glob('content/posts/*.md'))))
    pos={keymap[k]:i for i,k in imgs if k in keymap}
    # asignate (din map) pe linie
    assigned={}
    for f,v in res.items():
        for x in set(v):
            if x in have: assigned[x]=f
    rest=[x for x in pos if x not in have]
    left=[];add=collections.defaultdict(list)
    for x in rest:
        near=[(abs(pos[y]-pos[x]),y) for y in assigned if y in pos]
        d,y=min(near) if near else (999,None)
        if d<=6: add[assigned[y]].append(x)
        else: left.append(x)
    for f,v in add.items():
        title=posts[f][0].strip('"“”');slug=os.path.basename(f)[:-3]
        gal='\n\n'+'\n\n'.join(f'![{title}](/media/fb/{x})' for x in v)+'\n'
        for p in [f]+[f'content/i18n/{l}/posts/{slug}.md' for l in('en','fr')]:
            if os.path.exists(p):
                open(p,'a',encoding='utf8').write(gal)
    alt={r[0].split('/')[1]:r[2] for r in tsv if len(r)>2}
    json.dump(sorted(left),open('/tmp/left.json','w'))
    print('adaugate la articole',sum(len(v) for v in add.values()),'; rămase pentru galerie',len(left))
