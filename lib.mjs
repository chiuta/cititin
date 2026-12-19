// Funcții comune (Markdown, front matter) pentru build.mjs și scripts/build-single.mjs
/* ---------- utilitare ---------- */
export const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const slugify = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
export const fmtDate = d => new Date(d).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const isoDate = d => new Date(d).toISOString().slice(0, 10);

export function parseFront(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { meta: {}, body: raw };
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i < 0) continue;
    const k = line.slice(0, i).trim();
    let v = line.slice(i + 1).trim();
    if (k === 'tags') v = v.split(',').map(t => t.trim()).filter(Boolean);
    else if (k === 'draft') v = v === 'true';
    else v = v.replace(/^["']|["']$/g, '');
    meta[k] = v;
  }
  return { meta, body: m[2] };
}

/* ---------- Markdown minimal ---------- */
function inline(t) {
  t = esc(t);
  t = t.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img src="$2" alt="$1" loading="lazy">');
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, a, h) => `<a href="${h}"${/^https?:/.test(h) ? ' rel="noopener" target="_blank"' : ''}>${a}${/^https?:/.test(h) ? '<span class="sr"> ' + LS.ext + '</span>' : ''}</a>`);
  t = t.replace(/`([^`]+)`/g, '<code>$1</code>');
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(])\*([^*]+)\*/g, '$1<em>$2</em>');
  return t;
}
const MD_T = {
  ro: { ext: '(se deschide într-o filă nouă)', play: '▶ Redă videoclipul', playAria: 'Redă videoclipul YouTube (se încarcă la click)' },
  en: { ext: '(opens in a new tab)', play: '▶ Play the video', playAria: 'Play the YouTube video (loads on click)' },
  fr: { ext: '(s’ouvre dans un nouvel onglet)', play: '▶ Lire la vidéo', playAria: 'Lire la vidéo YouTube (se charge au clic)' },
  it: { ext: '(si apre in una nuova scheda)', play: '▶ Riproduci il video', playAria: 'Riproduci il video YouTube (si carica al clic)' },
  es: { ext: '(se abre en una pestaña nueva)', play: '▶ Reproducir el vídeo', playAria: 'Reproducir el vídeo de YouTube (se carga al hacer clic)' },
  pt: { ext: '(abre num novo separador)', play: '▶ Reproduzir o vídeo', playAria: 'Reproduzir o vídeo do YouTube (carrega ao clicar)' },
  de: { ext: '(öffnet in einem neuen Tab)', play: '▶ Video abspielen', playAria: 'YouTube-Video abspielen (wird erst beim Klick geladen)' },
  hu: { ext: '(új lapon nyílik meg)', play: '▶ Videó lejátszása', playAria: 'A YouTube-videó lejátszása (kattintásra töltődik be)' },
  uk: { ext: '(відкривається в новій вкладці)', play: '▶ Відтворити відео', playAria: 'Відтворити відео з YouTube (завантажується після кліку)' },
  ru: { ext: '(открывается в новой вкладке)', play: '▶ Воспроизвести видео', playAria: 'Воспроизвести видео YouTube (загружается по клику)' },
  bg: { ext: '(отваря се в нов подпрозорец)', play: '▶ Пусни видеото', playAria: 'Пусни видеото от YouTube (зарежда се при щракване)' },
  sr: { ext: '(отвара се у новој картици)', play: '▶ Пусти видео', playAria: 'Пусти YouTube видео (учитава се при клику)' },
  mk: { ext: '(се отвора во нов таб)', play: '▶ Пушти го видеото', playAria: 'Пушти го видеото од YouTube (се вчитува при клик)' },
  pl: { ext: '(otwiera się w nowej karcie)', play: '▶ Odtwórz wideo', playAria: 'Odtwórz wideo z YouTube (ładuje się po kliknięciu)' },
  cs: { ext: '(otevře se na nové kartě)', play: '▶ Přehrát video', playAria: 'Přehrát video z YouTube (načte se po kliknutí)' },
  sk: { ext: '(otvorí sa na novej karte)', play: '▶ Prehrať video', playAria: 'Prehrať video z YouTube (načíta sa po kliknutí)' },
  hr: { ext: '(otvara se u novoj kartici)', play: '▶ Reproduciraj video', playAria: 'Reproduciraj YouTube video (učitava se klikom)' },
  sq: { ext: '(hapet në një skedë të re)', play: '▶ Luaj videon', playAria: 'Luaj videon e YouTube (ngarkohet me klikim)' },
  el: { ext: '(ανοίγει σε νέα καρτέλα)', play: '▶ Αναπαραγωγή βίντεο', playAria: 'Αναπαραγωγή βίντεο YouTube (φορτώνεται με κλικ)' },
  hy: { ext: '(բացվում է նոր ներդիրում)', play: '▶ Նվագարկել տեսանյութը', playAria: 'Նվագարկել YouTube-ի տեսանյութը (բեռնվում է սեղմելիս)' },
  tr: { ext: '(yeni sekmede açılır)', play: '▶ Videoyu oynat', playAria: 'YouTube videosunu oynat (tıklayınca yüklenir)' },
  crh: { ext: '(yañı sekmede açıla)', play: '▶ Videoyı oynat', playAria: 'YouTube videosını oynat (basqanda yüklenir)' },
  rmy: { ext: '(putrel pe ek nevo sekmento)', play: '▶ Zumav o video', playAria: 'Zumav o YouTube video (ladinel pe kana klikines)' },
  rue: { ext: '(отворює ся в новій вкладці)', play: '▶ Пустити відео', playAria: 'Пустити відео з YouTube (загружат ся по клику)' },
  yi: { ext: '(עפֿנט זיך אין אַ נײַעם טאַב)', play: '▶ שפּילן דעם ווידעאָ', playAria: 'שפּילן דעם יוטובּ־ווידעאָ (לאָדט זיך בײַם קליק)' },
  eo: { ext: '(malfermiĝas en nova langeto)', play: '▶ Ludi la videon', playAria: 'Ludi la YouTube-videon (ŝarĝiĝas per klako)' },
  la: { ext: '(in nova tabella aperitur)', play: '▶ Video ludere', playAria: 'Video YouTube ludere (ad clic oneratur)' },
  ja: { ext: '(新しいタブで開きます)', play: '▶ 動画を再生', playAria: 'YouTube動画を再生(クリックで読み込み)' },
  ko: { ext: '(새 탭에서 열림)', play: '▶ 동영상 재생', playAria: 'YouTube 동영상 재생 (클릭 시 로드)' },
  zh: { ext: '(在新标签页中打开)', play: '▶ 播放视频', playAria: '播放 YouTube 视频(点击后加载)' }
};
let LS = MD_T.ro;
export function md(src, lang = 'ro') {
  LS = MD_T[lang] || MD_T.ro;
  const lines = src.replace(/\r/g, '').split('\n');
  const out = []; let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if (l.startsWith('```')) {
      const buf = []; i++;
      while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++]);
      i++; out.push(`<pre><code>${esc(buf.join('\n'))}</code></pre>`); continue;
    }
    if ((m = l.match(/^(#{1,4})\s+(.*)$/))) {
      const n = Math.max(2, m[1].length); // # și ## => h2 (h1 e titlul paginii)
      out.push(`<h${n} id="${slugify(m[2])}">${inline(m[2])}</h${n}>`); i++; continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(l.trim())) { out.push('<hr>'); i++; continue; }
    if (l.startsWith('>')) {
      const buf = [];
      while (i < lines.length && lines[i].startsWith('>')) buf.push(lines[i++].replace(/^>\s?/, ''));
      out.push(`<blockquote>${md(buf.join('\n'), lang)}</blockquote>`); continue;
    }
    if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
      const ordered = /^\s*\d+\./.test(l); const buf = [];
      while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) buf.push(`<li>${inline(lines[i++].replace(/^\s*([-*]|\d+\.)\s+/, ''))}</li>`);
      out.push(`<${ordered ? 'ol' : 'ul'}>${buf.join('')}</${ordered ? 'ol' : 'ul'}>`); continue;
    }
    const buf = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|>|\s*([-*]|\d+\.)\s+)/.test(lines[i])) buf.push(lines[i++]);
    const yt = buf.length === 1 && buf[0].trim().match(/^\[[^\]]*\]\(https?:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{11})[^)]*\)$/);
    if (yt) { out.push(`<div class="video" data-yt="${yt[1]}"><a href="https://www.youtube.com/watch?v=${yt[1]}" rel="noopener" target="_blank" role="button" aria-label="${LS.playAria}"><img src="https://i.ytimg.com/vi/${yt[1]}/hqdefault.jpg" alt="" loading="lazy"><span>${LS.play}</span></a></div>`); continue; }
    out.push(`<p>${inline(buf.map(x => x.endsWith('  ') ? x.trimEnd() + '⏎' : x).join(' ')).replace(/⏎ ?/g, '<br>')}</p>`);
  }
  return out.join('\n');
}

