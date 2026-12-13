// ORB.ro — fără dependențe, fără urmărire.
(() => {
  // Meniu mobil
  const burger = document.querySelector('.burger'), menu = document.getElementById('menu');
  burger?.addEventListener('click', () => {
    const o = menu.classList.toggle('open'); burger.setAttribute('aria-expanded', o);
  });

  // Copiază link
  document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); const t = b.textContent; b.textContent = 'Copiat ✓'; setTimeout(() => b.textContent = t, 1800); } catch { }
  }));

  // Videoclipuri YouTube: se încarcă doar la click (fără cookie-uri înainte de consimțământul tău)
  document.querySelectorAll('.video[data-yt]').forEach(v => v.querySelector('a').addEventListener('click', e => {
    e.preventDefault();
    v.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${v.dataset.yt}?autoplay=1" title="Videoclip" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  }));

  // Căutare locală în /articole/
  const q = document.getElementById('cauta');
  if (q) {
    const list = document.getElementById('lista'), rez = document.getElementById('rez');
    const all = list.innerHTML; let idx = null;
    const run = async () => {
      const v = q.value.trim().toLowerCase();
      if (!v) { list.innerHTML = all; rez.textContent = ''; return; }
      idx ??= await (await fetch('/search.json')).json();
      const hit = idx.filter(p => (p.t + ' ' + p.d + ' ' + p.g.join(' ') + ' ' + p.x).toLowerCase().includes(v));
      rez.textContent = hit.length + (hit.length === 1 ? ' rezultat' : ' rezultate');
      const doc = new DOMParser().parseFromString(all, 'text/html');
      list.innerHTML = hit.map(p => doc.querySelector(`a[href="/articol/${p.s}/"]`)?.closest('article')?.outerHTML || '').join('');
    };
    q.addEventListener('input', run);
    if (location.hash === '#cauta') q.focus();
  }

  // Orbite animate în hero
  const c = document.getElementById('orb');
  if (!c) return;
  const ctx = c.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W, H, t = 0, raf;
  const rings = Array.from({ length: 9 }, (_, i) => ({
    r: .18 + i * .085, tilt: .35 + (i % 4) * .12, rot: (i * 0.7) % 6.28, speed: (.18 + i * .03) * (i % 2 ? 1 : -1),
    n: 3 + (i % 4), hue: 190 + i * 14
  }));
  const stars = Array.from({ length: 120 }, () => ({ x: Math.random(), y: Math.random(), s: Math.random() * 1.4 + .3, p: Math.random() * 6.28 }));
  function size() { const d = Math.min(devicePixelRatio || 1, 2); W = c.clientWidth; H = c.clientHeight; c.width = W * d; c.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); }
  function frame() {
    ctx.clearRect(0, 0, W, H);
    for (const s of stars) { ctx.globalAlpha = .35 + .35 * Math.sin(t * .8 + s.p); ctx.fillStyle = '#fff'; ctx.fillRect(s.x * W, s.y * H, s.s, s.s); }
    ctx.globalAlpha = 1;
    const cx = W * (W > 800 ? .72 : .5), cy = H * (W > 800 ? .5 : .28), R = Math.min(W, H) * (W > 800 ? .8 : .55);
    const g = ctx.createRadialGradient(cx - R * .02, cy - R * .02, 2, cx, cy, R * .09);
    g.addColorStop(0, '#fff'); g.addColorStop(.4, '#9be7ff'); g.addColorStop(1, 'rgba(106,60,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * .09, 0, 6.283); ctx.fill();
    for (const o of rings) {
      const a = R * o.r, b = a * o.tilt, ang = o.rot + t * .05;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
      ctx.strokeStyle = `hsla(${o.hue},90%,70%,.22)`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(0, 0, a, b, 0, 0, 6.283); ctx.stroke();
      for (let k = 0; k < o.n; k++) {
        const p = t * o.speed + k * 6.283 / o.n;
        const x = Math.cos(p) * a, y = Math.sin(p) * b;
        for (let j = 1; j < 14; j++) { // coadă
          const pp = p - j * .035 * Math.sign(o.speed);
          ctx.fillStyle = `hsla(${o.hue},95%,75%,${.5 * (1 - j / 14)})`;
          ctx.beginPath(); ctx.arc(Math.cos(pp) * a, Math.sin(pp) * b, 3.2 * (1 - j / 16), 0, 6.283); ctx.fill();
        }
        ctx.fillStyle = `hsl(${o.hue},95%,82%)`; ctx.beginPath(); ctx.arc(x, y, 3.4, 0, 6.283); ctx.fill();
      }
      ctx.restore();
    }
  }
  function loop(ms) { t = ms / 1000; frame(); raf = requestAnimationFrame(loop); }
  size(); addEventListener('resize', size);
  if (reduce) { t = 4; frame(); } else {
    raf = requestAnimationFrame(loop);
    document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAnimationFrame(raf); else raf = requestAnimationFrame(loop); });
  }
})();
