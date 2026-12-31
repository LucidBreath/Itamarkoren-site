const M = {
  sea: true,     // 1 real waves under the home hero, stirred by scrolling
  ripple: true,  // 2 buttons: three slow rings, then a slow fill
  tide: true,    // 3 home doors: tide rises to ~30% on hover, livelier arrow
  areas: true,   // 4 area cards: photo fades into an unrelated video on hover
  rise: true,    // 5a headings rise into view
  drain: true,   // 5b water drains off big photos when they enter
  rope: true,    // 6 rope on the freediving page
  breath: true,  // 7 breathing circle at the end of the home page
};
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(hover: none)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const html = document.documentElement;
for (const k in M) if (M[k]) html.classList.add('m-' + k);
const addWater = el => { for (const c of ['w back', 'w']) { const s = document.createElement('span'); s.className = c; s.setAttribute('aria-hidden', 'true'); el.append(s); } };
{
  const row = $('nav.bar .wrap'), cur = row && $('a.on', row);
  if (row) {
    const bar = row.closest('nav');
    const more = document.createElement('button');
    more.className = 'more'; more.type = 'button'; more.setAttribute('aria-label', 'עוד בתפריט');
    more.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
    bar.append(more);
    more.addEventListener('click', () => row.scrollBy({ left: -row.clientWidth * .6, behavior: 'smooth' }));
    const edge = () => { const end = Math.abs(row.scrollLeft) + row.clientWidth >= row.scrollWidth - 4; row.classList.toggle('end', end); bar.classList.toggle('atend', end || row.scrollWidth <= row.clientWidth); };
    const center = () => {
      if (cur && row.scrollWidth > row.clientWidth) {
        const r = row.getBoundingClientRect(), c = cur.getBoundingClientRect();
        row.scrollLeft += (c.left + c.width / 2) - (r.left + r.width / 2);
      }
      edge();
    };
    row.addEventListener('scroll', edge, { passive: true });
    center(); document.fonts && document.fonts.ready.then(center);
    if (!calm && !sessionStorage.getItem('navNudge') && row.scrollWidth > row.clientWidth && !bar.classList.contains('atend')) {
      sessionStorage.setItem('navNudge', '1');
      setTimeout(() => { row.scrollBy({ left: -60, behavior: 'smooth' }); setTimeout(() => row.scrollBy({ left: 60, behavior: 'smooth' }), 600); }, 900);
    } addEventListener('load', center); addEventListener('resize', center, { passive: true });
  }
}
const nav = $('nav.bar');
if (nav) addEventListener('scroll', () => nav.classList.toggle('lifted', scrollY > 60), { passive: true });
if (M.ripple) {
  const DROPS = [0, 1, 2], SPEED = 40, FILL = 5;
  $$('.wa:not(.fab)').forEach(b => {
    const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.className = 'rip'; cv.setAttribute('aria-hidden', 'true'); b.prepend(cv);
    const css = getComputedStyle(b), fill = css.getPropertyValue('--fill'), ring = css.getPropertyValue('--ring');
    let on = false, raf = 0, x = 0, y = 0, age = 0, level = 0, last = 0, off;
    const at = e => { const r = cv.getBoundingClientRect(); x = e.clientX - r.left; y = e.clientY - r.top; };
    function frame(now) {
      const dt = Math.min(.05, (now - last) / 1000), w = cv.clientWidth, h = cv.clientHeight, d = Math.min(devicePixelRatio, 2); last = now; age += dt;
      level = calm ? +on : clamp(level + (on ? dt / FILL : -dt / 2));
      if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
      const far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 6, R = far * level * level * (3 - 2 * level);
      g.fillStyle = fill; g.beginPath();
      for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, q = R + Math.sin(a * 5 + age * 3) * Math.min(2.5, R * .06); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
      g.fill();
      let live = false;
      if (!calm) for (const start of DROPS) {
        const t = age - start, r = t * SPEED * (1 - start * .1); if (t <= 0) { live = true; continue; }
        const fade = 1 - r / (far * 1.05); if (fade <= 0) continue; live = true;
        g.lineWidth = 2.4; g.strokeStyle = `rgba(${ring},${.75 * fade})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
        if (r > 5) { g.lineWidth = 1.4; g.strokeStyle = `rgba(4,40,48,${.3 * fade})`; g.beginPath(); g.arc(x, y, r - 3.5, 0, 7); g.stroke(); }
      }
      raf = live || (on ? level < 1 : level > 0) ? requestAnimationFrame(frame) : 0;
    }
    const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const drop = e => { if (e) at(e); else { x = cv.clientWidth / 2; y = cv.clientHeight / 2; } if (level < .05) level = 0; age = 0; on = true; run(); };
    const drain = () => { on = false; run(); };
    b.addEventListener('pointerenter', e => e.pointerType !== 'touch' && drop(e));
    b.addEventListener('pointerleave', e => e.pointerType !== 'touch' && drain());
    b.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { drop(e); clearTimeout(off); off = setTimeout(drain, 5200); } else { age = 0; at(e); run(); } });
    b.addEventListener('focus', () => b.matches(':focus-visible') && drop());
    b.addEventListener('blur', drain);
  });
}
let stopped = calm || sessionStorage.getItem('still') === '1';
{
  const b = $('.vpause'), vids = $$('video[autoplay]');
  const set = s => {
    stopped = s;
    vids.forEach(v => { if (s) { v.autoplay = false; v.pause(); } else v.play().catch(() => {}); });
    if (s) $$('.card[data-vid] video').forEach(v => v.pause());
    if (b) { b.classList.toggle('still', s); b.setAttribute('aria-label', s ? 'הפעלת הסרטונים' : 'עצירת הסרטונים'); }
  };
  if (stopped) set(true);
  if (b) b.addEventListener('click', () => { set(!stopped); sessionStorage.setItem('still', stopped ? '1' : '0'); });
}
$$('a.door').forEach(addWater);
const cards = [...(M.tide ? $$('a.door') : []), ...(M.areas ? $$('.card[data-vid]') : [])];
function setCard(c, on) {
  c.classList.toggle('wet', on);
  const v = $('video', c); if (!v) return;
  if (on && !stopped) { if (!v.src) v.src = c.dataset.vid; v.currentTime = 0; v.play().catch(() => {}); } else v.pause();
}
if (touch) {
  const mid = new IntersectionObserver(es => es.forEach(e => setCard(e.target, e.isIntersecting)), { rootMargin: '-42% 0px -42% 0px' });
  cards.forEach(c => mid.observe(c));
} else cards.forEach(c => { c.addEventListener('pointerenter', () => setCard(c, true)); c.addEventListener('pointerleave', () => setCard(c, false)); });
const hero = $('.hero');
const risers = [];
if (M.rise && !calm) {
  $$('main h1, main h2').forEach(h => {
    if (h.closest('.ropeband, .breathband') || h.querySelector('a')) return;
    const inner = h.innerHTML; h.innerHTML = `<span class="rise"><span>${inner}</span></span>`;
    risers.push(h.closest('.hero') || h);
  });
  if (hero && !risers.includes(hero)) risers.push(hero);
}
const drains = M.drain && !calm ? $$('.drain') : [];
drains.forEach(addWater);
const show = [...new Set([...risers, ...drains])];
if (show.length) {
  const come = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.remove('off'); come.unobserve(e.target); } }), { threshold: .3 });
  show.forEach(s => { s.classList.add('off'); requestAnimationFrame(() => requestAnimationFrame(() => come.observe(s))); });
}
const sea = $('.hero canvas.sea');
let paintSea = null;
if (M.sea && sea) {
  const sx = sea.getContext('2d');
  const layers = [
    { c: 'rgba(14,124,128,.55)', y: .42, w: [[.0052, 13, .55], [.0113, 6, -.8], [.021, 2.5, 1.3]] },
    { c: 'rgba(126,216,211,.6)', y: .56, w: [[.0064, 12, -.62], [.0137, 5, .95], [.025, 2, -1.5]] },
    { c: sea.dataset.c || '#D8F3F1', y: .74, w: [[.0058, 11, .75], [.0121, 5, 1.05], [.029, 1.6, 1.9]] }
  ];
  let sw = 0, sh = 0;
  paintSea = (t, stir) => {
    const d = Math.min(devicePixelRatio, 2);
    if (sw !== sea.clientWidth || sh !== sea.clientHeight) { sw = sea.clientWidth; sh = sea.clientHeight; sea.width = sw * d; sea.height = sh * d; }
    sx.setTransform(d, 0, 0, d, 0, 0); sx.clearRect(0, 0, sw, sh);
    const amp = (sw < 700 ? .7 : 1.15) * (1 + stir), fr = sw < 700 ? 1.7 : 1;
    layers.forEach((L, i) => {
      const pts = [];
      for (let x = -60; x <= sw + 60; x += 8) {
        let X = x, Y = L.y * sh;
        for (const [k, a, s] of L.w) { const f = x * k * fr + t * s; X += Math.cos(f) * a * amp * 1.35; Y -= Math.sin(f) * a * amp; }
        pts.push([X, Y]);
      }
      sx.beginPath(); sx.moveTo(-80, sh + 2); pts.forEach(p => sx.lineTo(...p)); sx.lineTo(sw + 80, sh + 2); sx.closePath();
      sx.fillStyle = L.c; sx.fill();
      if (i < 2) { sx.beginPath(); pts.forEach((p, j) => j ? sx.lineTo(...p) : sx.moveTo(...p)); sx.strokeStyle = `rgba(255,255,255,${.35 + i * .3})`; sx.lineWidth = 1.5 + i; sx.stroke(); }
    });
  };
}
const rw = $('.ropewrap');
let paintRope = null;
if (M.rope && rw) {
  const r0 = $('.r0', rw), r1 = $('.r1', rw), weight = $('.weight', rw), buoy = $('.buoy', rw), stops = $$('li', rw);
  let depth = 0;
  paintRope = t => {
    const r = rw.getBoundingClientRect(), H = r.height, want = 40 + clamp((innerHeight * .72 - r.top) / H) * (H - 70);
    depth += (want - depth) * .12; if (!t) depth = H - 40;
    const y = depth, bob = Math.sin(t * 1.3) * 2;
    const X = v => 35 + Math.sin(v * .011 + t * .9) * 5 * Math.sin(Math.PI * clamp(v / H));
    const path = to => { let s = ''; for (let v = bob; v < to; v += 12) s += `${s ? 'L' : 'M'}${X(v).toFixed(1)} ${v.toFixed(1)}`; return s + `L${X(to).toFixed(1)} ${to.toFixed(1)}`; };
    r0.setAttribute('d', path(H)); r1.setAttribute('d', path(y));
    weight.setAttribute('transform', `translate(${X(y)} ${y})`);
    buoy.setAttribute('transform', `translate(35 ${bob}) rotate(${Math.sin(t * 1.1) * 4})`);
    stops.forEach(li => li.classList.toggle('lit', y > li.offsetTop + 34));
  };
  if (calm) { document.fonts.ready.then(() => paintRope(0)); stops.forEach(l => l.classList.add('lit')); }
}
const seen = new Set(), watch = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
if (paintSea) watch.observe(hero); if (paintRope) watch.observe(rw);
if (calm) { if (paintSea) paintSea(1, 0); }
else if (paintSea || paintRope) {
  let stir = 0, lastY = scrollY;
  requestAnimationFrame(function loop(ms) {
    const t = ms / 1000; stir = clamp(stir * .96 + Math.abs(scrollY - lastY) * .0035, 0, 1.1); lastY = scrollY;
    if (paintSea && seen.has(hero)) paintSea(t, stir); if (paintRope && seen.has(rw)) paintRope(t);
    requestAnimationFrame(loop);
  });
}
const bowl = $('.bowl');
if (M.breath && bowl) {
  const lvl = $('.lvl', bowl); addWater(lvl); lvl.replaceWith(...lvl.childNodes);
  const word = $('.word', bowl); let busy = false;
  bowl.addEventListener('click', async () => {
    if (busy) return; busy = true; const wait = s => new Promise(r => setTimeout(r, s * 1000));
    for (let i = 0; i < 2; i++) { bowl.classList.remove('ex'); bowl.classList.add('in'); word.textContent = 'שאיפה'; await wait(4); bowl.classList.replace('in', 'ex'); word.textContent = 'נשיפה'; await wait(6); }
    bowl.classList.remove('ex'); word.textContent = 'עוד פעם'; busy = false;
  });
}
}
