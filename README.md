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

`scripts/build-single.mjs` generatorul (`index.html` + pagini-ghid) · `assets/` stil, script, hero animat · `content/posts` articole · `content/pages` pagini · `content/media` imagini · `admin/` panoul local.

Licență: Apache-2.0.

## Site-ul principal: `index.html` (single-file)

Tot conținutul (articole, pagini, 3 teme, coduri QR, afișe, căutare) este într-un singur fișier, `index.html`, cu câte un fundal fractal pentru fiecare secțiune (teatru imersiv). Imaginile articolelor rămân externe, la rezoluție maximă (originalele de pe cititin.wordpress.com), cu copii de rezervă din acest depozit.

```bash
node scripts/build-single.mjs      # regenerează index.html din content/
```

Fundalurile fractale: `single/fractals/` (randor în C `fractals.c`, `render.sh`, `export.py`). Codurile QR folosesc `vendor/qrcode.js` (qrcode-generator, MIT, Kazuhiko Arase).

Varianta multi-pagină veche (`node build.mjs` → `dist/`) rămâne doar ca alternativă; publicarea folosește `node scripts/build-single.mjs --site dist`.

## Verificări automate

- **Traduceri** (`scripts/i18n-check-all.mjs`): pentru fiecare limbă din `single/i18n/*.json` verifică interfața, paginile și articolele (imagini, linkuri, jetoane, HTML identice cu originalul românesc).
- **Securitate** (`scripts/verify-security.mjs dist`): verifică site-ul generat.
- **Scurgeri românești** (`scripts/check-no-ro-leak.mjs dist`): eșuează dacă paginile din alte limbi conțin texte de interfață în română.
- **Linkuri moarte** (`scripts/check-links.mjs`, workflow lunar `links.yml`): verifică linkurile externe din articole și pagini; la 404/410/DNS eșuat deschide sau actualizează issue-ul „Linkuri moarte”. Facebook/Instagram sunt ignorate.

Toate rulează în `pages.yml` înainte de publicare (în afară de linkuri); un eșec oprește publicarea.
