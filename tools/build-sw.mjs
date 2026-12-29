// Membuat daftar PRECACHE di service-worker.js dari seluruh berkas proyek yang dipakai game.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const skip = new Set(['node_modules', 'tools', 'tests', '.git', 'dist']);
const files = [];
(function walk(d) {
  for (const n of fs.readdirSync(d)) {
    if (skip.has(n) || n.startsWith('.')) continue;
    const p = path.join(d, n), rel = path.relative(root, p).split(path.sep).join('/');
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (!['service-worker.js', 'package.json', 'README.md'].includes(rel) && !rel.endsWith('.zip')) files.push(rel);
  }
})(root);
files.sort();
const h = crypto.createHash('sha1'); for (const f of files) { h.update(f); h.update(fs.readFileSync(path.join(root, f))); }
const ver = h.digest('hex').slice(0, 10);
let sw = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');
sw = sw.replace(/const VERSION = '[^']*';/, `const VERSION = '${ver}';`);
sw = sw.replace(/const PRECACHE = \[[\s\S]*?\];/, 'const PRECACHE = ' + JSON.stringify(['./', ...files], null, 1) + ';');
fs.writeFileSync(path.join(root, 'service-worker.js'), sw);
console.log('precache:', files.length, 'berkas, versi', ver);
