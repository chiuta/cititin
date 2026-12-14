#!/bin/sh
# Pagini „ghid” (/pagina/…, /articol/…, /en/, /fr/) în rădăcina depozitului, pentru cazul în care
# GitHub Pages servește încă ramura main din rădăcină (nu „GitHub Actions”). Imaginile vin din /content/media.
set -e
cd "$(dirname "$0")/.."
rm -rf .rootbuild
LOCAL_BASE=/content OG_BASE=https://raw.githubusercontent.com/chiuta/cititin/main/content/og node scripts/build-single.mjs --site .rootbuild
rm -rf pagina articol en fr bg
cp -r .rootbuild/pagina .rootbuild/articol .rootbuild/en .rootbuild/fr .rootbuild/bg .
cp .rootbuild/404.html .rootbuild/sitemap.xml .rootbuild/rss.xml .rootbuild/robots.txt .rootbuild/apple-touch-icon.png .rootbuild/icon-512.png .rootbuild/og-default.jpg .
touch .nojekyll
rm -rf .rootbuild
