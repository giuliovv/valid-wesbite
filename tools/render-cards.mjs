// Renders the poster images for "What we solve" from the live card scenes (src/cards.js, built to site/cards.js).
// usage (inside the plant-image container, which has Chromium): node /tools/render-cards.mjs <outdir> <valid-company dir>
import { chromium } from '/app/node_modules/playwright-core/index.mjs';
import fs from 'fs'; import http from 'http'; import path from 'path';
const out = process.argv[2] || 'out', root = path.resolve(process.argv[3] || '.');
const html = `<!doctype html><body style="margin:0;background:#080b0a"><canvas id="c" width="1200" height="800"></canvas><script type="module">import { renderPoster } from '/site/cards.js'; window.poster = n => renderPoster(n, document.getElementById('c')); window.__ready = true;</script>`;
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]); if (u === '/') { res.setHeader('content-type', 'text/html'); return res.end(html); }
  const f = path.resolve(root, u.slice(1)); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.statusCode = 404; return res.end(); }
  res.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream'); res.end(fs.readFileSync(f));
}).listen(0);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } }); page.on('pageerror', e => console.error('pageerror', String(e).slice(0, 200)));
await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'domcontentloaded' }); await page.waitForFunction('window.__ready === true');
fs.mkdirSync(out, { recursive: true });
for (const name of ['machine-tending', 'assembly', 'material-handling', 'quality-control']) { await page.evaluate(n => window.poster(n), name); await page.screenshot({ path: path.join(out, name + '.jpg'), type: 'jpeg', quality: 86 }); console.log('rendered', name); }
await browser.close(); server.close();
