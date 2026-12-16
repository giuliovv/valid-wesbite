document.documentElement.classList.remove('no-js');
// Scroll owns the story: one number (0..1) through the pinned section drives the 3D scene, the chapter text, the rail and the ghost word.
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const story = document.getElementById('story');
const bar = document.getElementById('bar');
let scene = null;

// headline words enter one by one (CSS animation reads --i)
document.querySelectorAll('h1 .w').forEach((word, i) => word.style.setProperty('--i', i));

// manifesto words: wrap each word so the reader's position can fill them in
const manifesto = [...document.querySelectorAll('.reveal-words')];
for (const el of manifesto) {
  el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="rw">${w}</span>`).join(' ');
}
const words = [...document.querySelectorAll('.rw')];

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
let ticking = false;

function update() {
  ticking = false;
  const y = window.scrollY;
  bar.classList.toggle('stuck', y > 60);

  if (!reduced.matches) {
    const range = story.offsetHeight - window.innerHeight;
    const p = clamp((y - story.offsetTop) / range);
    story.style.setProperty('--p', p.toFixed(4));
    // chapters: 0 = intro, then three equal steps (the last holds a little, so the finished mechanism has a moment)
    const step = p < 0.035 ? 0 : p < 0.36 ? 1 : p < 0.68 ? 2 : 3;
    if (story.dataset.step !== String(step)) story.dataset.step = String(step);
    if (scene) scene.setProgress(p);
  }

  // manifesto: words fill from dim to full as the section crosses the middle of the screen
  if (words.length) {
    const first = manifesto[0].getBoundingClientRect(), last = manifesto[manifesto.length - 1].getBoundingClientRect();
    const from = first.top - window.innerHeight * 0.55, to = last.bottom - window.innerHeight * 0.45;
    const progress = clamp((0 - from) / (to - from));
    words.forEach((w, i) => {
      const o = clamp(progress * words.length * 1.15 - i + 1);
      w.style.setProperty('--o', (0.16 + 0.84 * o).toFixed(3));
    });
  }
}
function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll);
reduced.addEventListener('change', () => location.reload());

// team cards appear one after another
const cards = [...document.querySelectorAll('.founder')];
cards.forEach((c, i) => c.style.setProperty('--k', i));
if ('IntersectionObserver' in window && !reduced.matches) {
  const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.25 });
  cards.forEach((c) => io.observe(c));
} else cards.forEach((c) => c.classList.add('in'));

story.dataset.step = '0';
update();
import('/scene.js?v=shape-1').then((m) => { scene = m.initScene(); window.__scene = scene; update(); })
  .catch(() => { document.getElementById('process-label').textContent = 'Concept study'; });
