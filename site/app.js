const dialog = document.getElementById('about');
for (const id of ['about-trigger', 'discover']) document.getElementById(id).addEventListener('click', () => dialog.showModal());
document.getElementById('close-about').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) { const bounds = dialog.getBoundingClientRect(); if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close(); } });
import('/scene.js?v=i18n-1').then(module => module.initScene()).catch(() => { document.getElementById('process-label').textContent = window.validI18n ? window.validI18n.t('concept') : 'Concept study'; });

// a language switch re-labels the pause button too (the scene updates the process caption itself on its next frame)
window.addEventListener('langchange', () => { const b = document.getElementById('motion-button'); if (b) b.setAttribute('aria-label', window.validI18n.t(b.getAttribute('aria-pressed') === 'true' ? 'play' : 'pause')); });
