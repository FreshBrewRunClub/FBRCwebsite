// After build: when the site is served from a sub-path (the GitHub Pages preview),
// prefix root-relative links/images inside post content (e.g. /blog/x/, /images/uploads/y.png).
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const prefix = (process.env.BASE_PATH || '/').replace(/\/$/, '');
if (!prefix) process.exit(0);

const walk = (dir) => readdirSync(dir).flatMap(f => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : [];
});
const re = new RegExp(`(href|src)="/(?!/|${prefix.slice(1)}/)`, 'g');
let n = 0;
for (const file of walk('dist')) {
  const html = readFileSync(file, 'utf8');
  const out = html.replace(re, `$1="${prefix}/`);
  if (out !== html) { writeFileSync(file, out); n++; }
}
console.log(`fix-base: updated ${n} files for ${prefix}/`);
