const dialog = document.getElementById('about');
for (const id of ['about-trigger', 'discover']) document.getElementById(id).addEventListener('click', () => dialog.showModal());
document.getElementById('close-about').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) { const bounds = dialog.getBoundingClientRect(); if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close(); } });
import('/scene.js?v=assembly').then(module => module.initScene()).catch(() => { document.getElementById('process-label').textContent = 'Concept study'; });
