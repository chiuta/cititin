# ORB.ro

Blog static, găzduit pe GitHub Pages (ca `curs.asfan.online`), fără cookie-uri și fără urmărire. Generator propriu, fără dependențe. Necesită **Node.js 24 sau mai nou**.

## Administrare (pe calculatorul tău)

```bash
npm run admin        # → http://127.0.0.1:4321
```

Din panou: articol nou, editare Markdown, ciorne, programare (dată în viitor), încărcare imagini, ștergere și butonul **Publică pe GitHub** (construiește, face commit cu identitatea `alexio@trom.tf` și trimite).

Fără panou: editezi fișierele din `content/posts/*.md`, apoi `git push`.

## Format articol

```
---
title: Titlu
date: 2026-12-13
tags: etichetă1, etichetă2
summary: Rezumat scurt
cover: /media/poza.jpg
draft: false
---
Text în Markdown…
```

## Publicare

1. Creează depozitul GitHub (`chiuta/cititin`), împinge codul pe `main`.
2. Settings → Pages → Source: **GitHub Actions**.
3. Pentru domeniu: pune domeniul într-un fișier `CNAME` la rădăcină și setează DNS-ul.
4. Reconstruirea zilnică (workflow) publică automat articolele programate.

## Structură

`build.mjs` generatorul · `assets/` stil, script, hero animat · `content/posts` articole · `content/pages` pagini · `content/media` imagini · `admin/` panoul local.

Licență: Apache-2.0.

## Varianta single-file (`orb-single.html`)

Tot conținutul (146 articole, pagini, 3 teme, coduri QR, afișe, căutare) într-un singur HTML. Imaginile rămân externe, la rezoluție maximă (originalele de pe cititin.wordpress.com), cu copii de rezervă din acest depozit.

```bash
node scripts/build-single.mjs     # regenerează orb-single.html
```

Codurile QR folosesc `vendor/qrcode.js` (qrcode-generator, MIT, Kazuhiko Arase).
