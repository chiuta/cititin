#!/usr/bin/env python3
"""Aplică tmp-i18n/alt/<l>.json ({ro: tradus}) peste alt-urile imaginilor rămase identice cu originalul. Uz: alt-apply.py <lang>"""
import re,glob,os,sys,json
l=sys.argv[1];m=json.load(open(f'tmp-i18n/alt/{l}.json'));rx=re.compile(r'!\[([^\]]*)\]\(')
n=0
for f in glob.glob('content/posts/*.md')+glob.glob('content/pages/*.md'):
  k='posts' if '/posts/' in f else 'pages';p=f'content/i18n/{l}/{k}/{os.path.basename(f)}'
  if not os.path.exists(p): continue
  a0=rx.findall(open(f,encoding='utf8').read());s=open(p,encoding='utf8').read();ms=list(rx.finditer(s))
  if len(ms)!=len(a0): continue
  out=[];last=0
  for mt,x in zip(ms,a0):
    y=mt.group(1);t=m.get(x)
    if t and y==x and t!=x and '[' not in t and ']' not in t and '\n' not in t:
      out.append(s[last:mt.start(1)]+t);last=mt.end(1);n+=1
  out.append(s[last:]);open(p,'w',encoding='utf8').write(''.join(out))
print(l,n)
