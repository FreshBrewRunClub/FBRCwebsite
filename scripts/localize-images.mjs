// One-time: download images hosted on freshbrewrunclub.wordpress.com into public/images/wp/
// and rewrite posts to use the local copies. Also points leftover links to old WordPress
// pages (categories, about, home) at the new site. Run by .github/workflows/localize-images.yml.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

const POSTS = 'src/content/posts';
const OUT = 'public/images/wp';
const IMG = /https?:\/\/freshbrewrunclub\.(?:wordpress\.)?com\/wp-content\/uploads\/([^\s)"'<>?]+)(\?[^\s)"'<>]*)?/g;
const PAGE = /https?:\/\/freshbrewrunclub\.wordpress\.com(\/[^\s)"'<>]*)?/g;

const files = readdirSync(POSTS).filter(f => f.endsWith('.md'));
const wanted = new Set();
for (const f of files) for (const m of readFileSync(join(POSTS, f), 'utf8').matchAll(IMG)) wanted.add(m[1]);
console.log(`${wanted.size} images to fetch`);

let ok = 0, failed = [];
for (const path of wanted) {
  const dest = join(OUT, path);
  if (existsSync(dest)) { ok++; continue; }
  // ?w=1600 asks WordPress for a web-sized copy instead of the multi-MB camera original.
  const url = `https://freshbrewrunclub.wordpress.com/wp-content/uploads/${path}?w=1600`;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
    ok++;
  } catch (e) {
    failed.push(`${path} (${e.message})`);
  }
}
console.log(`downloaded ${ok}/${wanted.size}`);
if (failed.length) console.log('failed:\n' + failed.join('\n'));
const failedSet = new Set(failed.map(f => f.split(' ')[0]));

let changed = 0;
for (const f of files) {
  const p = join(POSTS, f);
  const src = readFileSync(p, 'utf8');
  let out = src.replace(IMG, (m, path) => failedSet.has(path) ? m : `/images/wp/${path}`);
  out = out.replace(PAGE, (m, rest = '/') => {
    if (rest.startsWith('/wp-content/')) return m; // failed image, leave as is
    const post = rest.match(/^\/\d{4}\/\d{2}\/\d{2}\/([\w-]+)/);
    if (post) return `/blog/${post[1]}/`;
    if (rest === '/' || rest === '') return '/';
    return '/blog/';
  });
  if (out !== src) { writeFileSync(p, out); changed++; }
}
console.log(`updated ${changed} posts`);
if (failed.length) process.exitCode = 0;
