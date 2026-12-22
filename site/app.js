const dialog = document.getElementById('about');
for (const id of ['about-trigger']) document.getElementById(id).addEventListener('click', () => dialog.showModal());
document.getElementById('close-about').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) { const bounds = dialog.getBoundingClientRect(); if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close(); } });
import('/scene.js?v=i18n-5').then(module => module.initScene()).catch(() => { document.getElementById('process-label').textContent = window.validI18n ? window.validI18n.t('concept') : 'Concept study'; });

// a language switch re-labels the pause button too (the scene updates the process caption itself on its next frame)
window.addEventListener('langchange', () => { const b = document.getElementById('motion-button'); if (b) b.setAttribute('aria-label', window.validI18n.t(b.getAttribute('aria-pressed') === 'true' ? 'play' : 'pause')); });

// contact form: posts to /api/contact (same origin). The hidden `website` field and the load time are the cheap bot checks the server also enforces.
const form = document.getElementById('contact-form'), status = document.getElementById('form-status'), loadedAt = Date.now();
form.addEventListener('submit', async event => {
  event.preventDefault();
  const t = key => window.validI18n.t(key), data = Object.fromEntries(new FormData(form));
  if (!data.name.trim() || !data.message.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email.trim())) { status.textContent = t('fInvalid'); return; }
  const fd = new FormData(form), extra = { ops: fd.getAll('ops'), improve: fd.get('improve'), staff: fd.get('staff'), tried: fd.get('tried'), parts: fd.get('parts'), idle: fd.get('idle'), visit: fd.get('visit') };
  for (const key of ['ops', 'improve', 'staff', 'tried', 'parts', 'idle', 'visit']) delete data[key];
  const button = form.querySelector('button[type=submit]'); button.disabled = true; status.textContent = t('fSending');
  try {
    const response = await fetch('/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...data, extra, path: more.dataset.path, lang: window.validI18n.lang, t: loadedAt }) });
    const body = await response.json().catch(() => ({}));
    if (response.ok && body.ok) { form.reset(); status.textContent = t('fOk'); }
    else { status.textContent = response.status === 429 ? t('fBusy') : response.status === 400 ? t('fInvalid') : t('fErr'); button.disabled = false; }
  } catch { status.textContent = t('fErr'); button.disabled = false; }
});

// two ways in: a short conversation request, or the longer questionnaire (the optional block opens). Both go through the same form.
const more = document.getElementById('more'), pathTalk = document.getElementById('path-talk'), pathQuest = document.getElementById('path-quest');
function setPath(path) { more.open = path === 'questionnaire'; more.dataset.path = path; pathTalk.setAttribute('aria-pressed', String(path === 'talk')); pathQuest.setAttribute('aria-pressed', String(path === 'questionnaire')); }
pathTalk.addEventListener('click', () => setPath('talk')); pathQuest.addEventListener('click', () => setPath('questionnaire'));

// the four 'What we solve' cards come alive when the section is about to be seen (one shared WebGL context, paused off screen)
const solve = document.getElementById('solve');
if (solve && 'IntersectionObserver' in window) {
  const watcher = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) { watcher.disconnect(); import('/cards.js?v=i18n-10').then(m => m.initCards()).catch(() => {}); } }, { rootMargin: '400px' });
  watcher.observe(solve);
}

// "What we solve": one large live scene, switched by tabs (auto-advances until the visitor takes over)
{
  const tabsEl = document.querySelector('.solve-tabs'), cardsEl = document.querySelector('.cards');
  if (tabsEl && cardsEl) {
    const tabs = [...tabsEl.querySelectorAll('[role=tab]')], panels = [...cardsEl.querySelectorAll('[data-card]')];
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; let current = 0, timer = 0, manual = false;
    tabsEl.hidden = false; cardsEl.classList.add('tabbed'); tabsEl.parentElement.classList.add('tabbed-wrap');
    const show = (i, focus) => { current = i; tabs.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; }); panels.forEach((p, k) => p.classList.toggle('on', k === i)); if (focus) tabs[i].focus(); };
    const stop = () => { clearInterval(timer); timer = 0; };
    const start = () => { if (!reduce && !manual && !timer) timer = setInterval(() => show((current + 1) % tabs.length), 8000); };
    tabs.forEach((b, i) => { b.addEventListener('click', () => { manual = true; stop(); show(i); }); b.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); manual = true; stop(); show((i + d + tabs.length) % tabs.length, true); } }); });
    tabsEl.parentElement.addEventListener('mouseenter', stop); tabsEl.parentElement.addEventListener('mouseleave', start); tabsEl.addEventListener('focusin', stop);
    show(0);
    if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? start() : stop())).observe(tabsEl.parentElement); 
  }
}

// "Our approach": the three steps light up one after another as they scroll into view
{
  const steps = document.querySelector('.steps');
  if (steps && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const items = [...steps.children]; steps.classList.add('scrolly'); let raf = 0;
    const update = () => { raf = 0; const r = steps.getBoundingClientRect(), vh = innerHeight; const p = Math.min(1, Math.max(0, (vh * .85 - r.top) / (vh * .4 + r.height)));
      items.forEach((li, i) => { const f = Math.min(1, Math.max(0, p * items.length * 1.05 - i)); li.style.setProperty('--f', f.toFixed(3)); li.classList.toggle('on', f > 0); }); };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true }); addEventListener('resize', update); update();
  }
}
