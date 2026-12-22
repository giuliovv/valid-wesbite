// Renders the four "What we solve" concept images from CC0 Kenney models (tools/assets) in the site's dark green style.
// usage (inside the plant-image container, which has Chromium and three): node render-cards.mjs <outdir>
import { chromium } from '/app/node_modules/playwright-core/index.mjs';
import fs from 'fs'; import http from 'http'; import path from 'path';
const out = process.argv[2] || 'out'; const here = path.dirname(new URL(import.meta.url).pathname);
const THREE_DIR = '/app/node_modules/three';
const html = `<!doctype html><body style="margin:0;background:#080b0a"><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><script type="module" src="/cards-page.mjs"></script>`;
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]); if (u === '/') { res.setHeader('content-type', 'text/html'); return res.end(html); }
  const root = u.startsWith('/three/') ? [THREE_DIR, u.slice(7)] : [here, u.slice(1)]; const f = path.resolve(root[0], root[1]);
  if (!f.startsWith(path.resolve(root[0])) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.statusCode = 404; return res.end(); }
  res.setHeader('content-type', f.endsWith('.js') || f.endsWith('.mjs') ? 'text/javascript' : f.endsWith('.glb') ? 'model/gltf-binary' : 'application/octet-stream'); res.end(fs.readFileSync(f));
}).listen(0);
const scenes = ['machine-tending', 'assembly', 'material-handling', 'quality-control'];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } }); page.on('pageerror', e => console.error('pageerror', String(e).slice(0, 200)));
await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.waitForFunction('window.__ready === true');
fs.mkdirSync(out, { recursive: true });
for (const name of scenes) { await page.evaluate(n => window.render(n), name); await page.screenshot({ path: path.join(out, name + '.jpg'), type: 'jpeg', quality: 86 }); console.log('rendered', name); }
await browser.close(); server.close();
