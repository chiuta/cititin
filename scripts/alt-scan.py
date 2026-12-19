#!/usr/bin/env python3
"""Listează alt-urile de imagine rămase identice cu originalul român (netraduse). Uz: python3 scripts/alt-scan.py <lang> [--json]"""
import re,glob,os,sys,json
l=sys.argv[1];out=[]
rx=re.compile(r'!\[([^\]]*)\]\(')
for f in sorted(glob.glob('content/posts/*.md')+glob.glob('content/pages/*.md')):
  k='posts' if '/posts/' in f else 'pages';n=os.path.basename(f);p=f'content/i18n/{l}/{k}/{n}'
  if not os.path.exists(p): continue
  a0=rx.findall(open(f,encoding='utf8').read());a=rx.findall(open(p,encoding='utf8').read())
  for x,y in zip(a0,a):
    if x==y and x.strip() and not re.match(r'^[\w\-. ]+\.(jpg|jpeg|png|webp|gif)$',x) and (re.search(r'[ăîâșțĂÎÂȘȚ]',x) or len(x.split())>=2) and not re.fullmatch(r'[A-Z][\w\-]+( [A-Z][\w\-]+)?',x):
      out.append((p,x))
if '--json' in sys.argv: print(json.dumps(out,ensure_ascii=False))
else:
  for p,x in out: print(p,'|',x)
  print(len(out),'candidate',file=sys.stderr)
