// App tour: real screenshots of every screen; glowing spots sit where the real buttons are.
// Data (screens, hotspots in % of the screen, texts) is in <script id="tour-data">, made by tools/tour.py.
(() => {
  const el = document.getElementById('tour-data');
  if (!el) return;
  const { states, chapters, cfg } = JSON.parse(el.textContent);
  const byId = Object.fromEntries(states.map((s, i) => [s.id, i]));
  const $ = (id) => document.getElementById(id);
  const img = $('tour-img'), hot = $('tour-hot'), phone = $('tour-phone');
  const count = $('tour-count'), title = $('tour-title'), text = $('tour-text'), taps = $('tour-taps'), tip = $('tour-tip');
  const prev = $('tour-prev'), next = $('tour-next');
  const chips = [...document.querySelectorAll('.tour-chapters button')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur = 0;
  const trail = [];
  const cache = {};
  const preload = (s) => { if (s && !cache[s.img]) { cache[s.img] = new Image(); cache[s.img].src = cfg.img + s.img + '.webp'; } };

  const go = (target, push = true) => {
    if (target === '@back') { target = trail.length ? trail.pop() : cur - 1; push = false; }
    const i = typeof target === 'number' ? target : byId[target];
    if (i == null || i < 0 || i >= states.length) return;
    if (push && i !== cur) trail.push(cur);
    if (trail.length > 50) trail.shift();
    cur = i;
    render(true);
  };

  const showTip = (label) => {
    tip.hidden = false;
    tip.textContent = cfg.tip + '：' + label;
    tip.classList.remove('flash'); void tip.offsetWidth; tip.classList.add('flash');
  };

  const act = (h) => {
    if (h.to) { if (window.gtag) gtag('event', 'tour_tap', { from: states[cur].id, to: h.to }); go(h.to); }
    else showTip(h.label);
  };

  const render = (animate) => {
    const s = states[cur];
    const swap = () => {
      img.src = cfg.img + s.img + '.webp';
      img.alt = cfg.alt.replace('{t}', s.title);
      hot.innerHTML = '';
      taps.innerHTML = '';
      s.hot.forEach((h) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'hs' + (h.kind ? ' ' + h.kind : '') + (h.to ? '' : ' note');
        b.style.cssText = `left:${h.x}%;top:${h.y}%;width:${h.w}%;height:${h.h}%`;
        b.setAttribute('aria-label', h.label);
        b.title = h.label;
        if (h.kind === 'scroll' || h.kind === 'scroll-up') b.innerHTML = `<span>${h.kind === 'scroll' ? '↓' : '↑'} ${h.label}</span>`;
        b.addEventListener('click', (e) => { e.stopPropagation(); act(h); });
        hot.appendChild(b);
        if (h.kind === 'quiet') return;
        const li = document.createElement('li');
        const lb = document.createElement('button');
        lb.type = 'button';
        lb.className = h.to ? 'goes' : 'notes';
        lb.textContent = h.label;
        lb.addEventListener('mouseenter', () => b.classList.add('lit'));
        lb.addEventListener('mouseleave', () => b.classList.remove('lit'));
        lb.addEventListener('click', () => act(h));
        li.appendChild(lb);
        taps.appendChild(li);
      });
      s.hot.forEach((h) => h.to && h.to[0] !== '@' && preload(states[byId[h.to]]));
      preload(states[cur + 1]);
    };
    if (animate && !reduce) {
      phone.classList.add('switching');
      setTimeout(() => { swap(); phone.classList.remove('switching'); }, 140);
    } else swap();
    count.textContent = cfg.step.replace('{n}', cur + 1).replace('{total}', states.length) + ' · ' + chapters.find((c) => c.id === s.ch).name;
    title.textContent = s.title;
    text.textContent = s.text;
    tip.hidden = true;
    prev.disabled = cur === 0;
    next.disabled = cur === states.length - 1;
    chips.forEach((c) => c.setAttribute('aria-current', c.dataset.ch === s.ch ? 'true' : 'false'));
    const active = chips.find((c) => c.dataset.ch === s.ch);
    if (active) { const ol = active.closest('ol'); if (ol.scrollWidth > ol.clientWidth) ol.scrollTo({ left: active.offsetLeft - (ol.clientWidth - active.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' }); }
    if (location.hash !== '#' + s.id) window.history.replaceState(null, '', '#' + s.id);
  };

  prev.addEventListener('click', () => go(cur - 1));
  next.addEventListener('click', () => go(cur + 1));
  chips.forEach((c) => c.addEventListener('click', () => go(states.findIndex((s) => s.ch === c.dataset.ch))));

  // Tapping a part of the screen that does nothing: make the glowing spots blink.
  phone.addEventListener('click', () => { hot.classList.remove('blink'); void hot.offsetWidth; hot.classList.add('blink'); });

  // Scrolling on the phone follows the screen's scroll spots.
  const scrollTo = (dir) => {
    const h = states[cur].hot.find((x) => x.kind === (dir > 0 ? 'scroll' : 'scroll-up'));
    if (h) { act(h); return true; }
    return false;
  };
  let wheelLock = 0;
  phone.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) < 12) return;
    const now = Date.now();
    if (now < wheelLock) { e.preventDefault(); return; }
    if (scrollTo(e.deltaY > 0 ? 1 : -1)) { e.preventDefault(); wheelLock = now + 700; }
  }, { passive: false });
  let y0 = null;
  phone.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; }, { passive: true });
  phone.addEventListener('touchend', (e) => {
    if (y0 == null) return;
    const dy = y0 - e.changedTouches[0].clientY;
    y0 = null;
    if (Math.abs(dy) > 50) scrollTo(dy > 0 ? 1 : -1);
  });

  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, select')) return;
    if (e.key === 'ArrowRight') go(cur + 1);
    else if (e.key === 'ArrowLeft') go(cur - 1);
  });

  const start = byId[location.hash.slice(1)];
  cur = typeof start === 'number' ? start : 0;
  render(false);
  document.querySelector('.tour').dataset.ready = '1';
})();
