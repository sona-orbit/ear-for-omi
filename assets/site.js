// Language: the root (English) follows the browser language once; a saved choice wins.
// A direct language URL stays where it is. The menu switches and remembers.
(() => {
  const supported = ['en', 'zh-Hant'];
  const current = window.SITE_LOCALE;
  // Folder-style URLs (no .html): page is '', 'privacy/' or 'support/'; root climbs back to the site root
  const page = window.SITE_PAGE || '';
  const root = window.SITE_ROOT || '';
  const urlFor = (lang) => (root + (lang === 'en' ? '' : lang + '/') + page) || './';
  let saved, stay;
  try { saved = localStorage.getItem('ear-for-omi-language'); stay = sessionStorage.getItem('ear-for-omi-stay'); } catch (_) {}

  if (current === 'en' && !stay) {
    const browser = ((navigator.languages && navigator.languages[0]) || navigator.language || '').toLowerCase();
    const guess = /^zh-(tw|hk|mo|hant)/.test(browser) ? 'zh-Hant' : 'en';
    const preferred = supported.includes(saved) ? saved : guess;
    if (preferred !== 'en') { location.replace(urlFor(preferred) + location.hash); return; }
  }

  const selector = document.getElementById('language');
  if (selector) selector.addEventListener('change', () => {
    const next = selector.value;
    if (!supported.includes(next)) return;
    try { localStorage.setItem('ear-for-omi-language', next); } catch (_) {}
    // Picking English on purpose: don't bounce back to the browser language.
    if (next === 'en') { try { sessionStorage.setItem('ear-for-omi-stay', '1'); } catch (_) {} }
    if (next !== current) location.href = urlFor(next);
  });
})();

// Architecture diagram: click a block to keep only its own connections; click it again or "show all" to go back.
(() => {
  const svg = document.querySelector('svg.arch-svg');
  if (!svg) return;
  const all = document.querySelector('.show-all');
  const nodes = [...svg.querySelectorAll('.node')], edges = [...svg.querySelectorAll('.edge')];
  let current = null;
  const show = (id) => {
    current = id;
    svg.classList.toggle('focus', !!id);
    if (all) all.hidden = !id;
    const keep = new Set(id ? [id] : []);
    edges.forEach(e => { const ends = e.dataset.ends.split(' '); const on = !!id && ends.includes(id); e.classList.toggle('on', on); if (on) ends.forEach(x => keep.add(x)); });
    nodes.forEach(n => n.classList.toggle('on', keep.has(n.dataset.id)));
  };
  nodes.forEach(n => {
    const pick = () => show(current === n.dataset.id ? null : n.dataset.id);
    n.addEventListener('click', pick);
    n.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(); } });
  });
  if (all) all.addEventListener('click', () => show(null));
})();

// Contact form (support page): goes to the same inbox as the app's 「回報問題」.
(() => {
  const f = document.getElementById('contact-form');
  if (!f) return;
  const status = f.querySelector('.form-status');
  const btn = f.querySelector('button[type=submit]');
  const rnd = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now());
  let install;
  try { install = localStorage.getItem('ear-for-omi-web-id') || rnd(); localStorage.setItem('ear-for-omi-web-id', install); } catch (_) { install = rnd(); }
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (f.website.value) return;                       // filled only by bots
    const mail = f.mail.value.trim(), text = f.text.value.trim();
    if (!text || !mail) return;
    btn.disabled = true; btn.textContent = f.dataset.sending; status.textContent = ''; status.className = 'form-status';
    const body = {
      token: f.dataset.token, app: f.dataset.app, report_id: 'WEB-' + rnd().slice(0, 8), install_id: 'web-' + install,
      platform: 'web', app_version: 'website', os: navigator.userAgent.slice(0, 64), device: '', locale: navigator.language || '',
      note: `【官網留言・${f.kind.value}】\n${text}`, contact: mail, extra: 'page ' + location.pathname,
    };
    let ok = false;
    try {
      const r = await fetch(f.dataset.url, { method: 'POST', body: JSON.stringify(body) });
      ok = !!(await r.json()).ok;
    } catch (_) {}
    if (ok) {
      status.textContent = f.dataset.ok.replace('{mail}', mail); status.classList.add('ok');
      f.text.value = '';
      if (window.gtag) gtag('event', 'contact_submit', { kind: f.kind.value });
    } else {
      status.textContent = f.dataset.err.replace('{mail}', f.dataset.mail); status.classList.add('err');
    }
    btn.disabled = false; btn.textContent = f.dataset.send;
  });
})();
